// Baby Globe : compagnon de bureau pour GNOME Shell (Wayland et X11).
// Sprite dérivé de Baby Globe (BaduFerreira / Wikimedia Foundation), CC BY-SA 4.0.
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {Answerer} from './answer.js';
import {tr, UI_LANGS, WIKI_LANGS, RTL} from './i18n.js';

const SIZE = 192;          // taille logique du sprite (64 px x 3)
const BUBBLE_W = 320;
const HEAD_OFFSET = 42;    // le haut du globe est à ~42 px du haut du sprite
const DEFAULTS = {uiLang: 'fr', lang: 'fr', provider: 'gemini',
    geminiApiKey: '', geminiModel: 'gemini-flash-latest',
    deepseekApiKey: '', deepseekModel: 'deepseek-flash',
    anthropicApiKey: '', anthropicModel: 'claude-haiku-5-5',
    wander: true, tipsEveryMin: 4, speed: 2, sound: true, sleepAfterMin: 5};
// lecteurs audio essayés dans l'ordre ; le lecteur de GNOME (sons d'alerte) vient en dernier
const AUDIO_PLAYERS = ['pw-play', 'paplay', 'aplay'];


class Companion {
    constructor(ext) {
        this._ext = ext;
        this._dir = ext.path;
        this._timeouts = new Set();
        this._meta = JSON.parse(new TextDecoder().decode(
            GLib.file_get_contents(GLib.build_filenamev([this._dir, 'sprite.json']))[1]));
        this._icons = {};
        this._answerer = new Answerer();
        this._loadSettings();

        this._anim = null;
        this._frame = 0;
        this._mode = 'idle';
        this._targetX = null;
        this._facing = 1;
        this._busy = false;
        this._bubbleMode = null;
        this._modalGrab = null;
        this._dragGrab = null;
        this._lastActive = Date.now();   // dernière interaction : sert à l'endormissement

        this._buildSprite();
        this._buildBubble();
        this._buildIndicator();

        const wa = this._workArea();
        this._x = wa.x + wa.width - SIZE - 40;
        this._y = this._ground();
        this._place();
        this._play('idle');

        this._addTimeout(4000, () => {
            this._behave();
            return GLib.SOURCE_CONTINUE;
        });
        this._addTimeout(33, () => {
            this._walkStep();
            return GLib.SOURCE_CONTINUE;
        });
        this._scheduleTips();
        this._addTimeout(1500, () => {
            this._showTip(this._t().tips[0]);
            return GLib.SOURCE_REMOVE;
        });
        this._monitorsId = Main.layoutManager.connect('monitors-changed', () => {
            this._y = this._ground();
            this._place();
        });
    }

    // ---------- utilitaires ----------
    _addTimeout(ms, fn) {
        const id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
            const r = fn();
            if (r === GLib.SOURCE_REMOVE)
                this._timeouts.delete(id);
            return r;
        });
        this._timeouts.add(id);
        return id;
    }

    _removeTimeout(id) {
        if (id && this._timeouts.has(id)) {
            GLib.source_remove(id);
            this._timeouts.delete(id);
        }
    }

    _scheduleTips() {
        this._removeTimeout(this._tipSource);
        this._tipSource = this._addTimeout(Math.max(1, Number(this._settings.tipsEveryMin) || 4) * 60000, () => {
            if (!this._busy)
                this._showTip(this._randomTip());
            return GLib.SOURCE_CONTINUE;
        });
    }

    _t() {
        return tr(this._settings?.uiLang);
    }

    _randomTip() {
        const tips = this._t().tips;
        return tips[1 + Math.floor(Math.random() * (tips.length - 1))];
    }

    // Enregistre quelques réglages modifiés depuis le menu, sans toucher aux autres clés du fichier.
    _saveSettings(changes) {
        Object.assign(this._settings, changes);
        const path = this._settingsFile();
        let current = {};
        try {
            current = JSON.parse(new TextDecoder().decode(GLib.file_get_contents(path)[1]));
        } catch (_e) {
            current = {...this._settings};
        }
        Object.assign(current, changes);
        try {
            GLib.mkdir_with_parents(GLib.path_get_dirname(path), 0o700);
            GLib.file_set_contents_full(path, JSON.stringify(current, null, 2),
                GLib.FileSetContentsFlags.CONSISTENT, 0o600);
        } catch (e) {
            logError(e, 'BabyGlobe: enregistrement des paramètres');
        }
    }

    // Langue de l'interface : textes de la bulle, sens d'écriture (arabe de droite à gauche), menu.
    _applyLanguage() {
        // Seul le texte change de sens : la bulle garde « × » et « ➤ » à droite, le texte arabe est calé à droite.
        const rtl = RTL.has(this._settings.uiLang);
        const dir = rtl ? Clutter.TextDirection.RTL : Clutter.TextDirection.LTR;
        this._bubble?.set_text_direction(Clutter.TextDirection.LTR);
        for (const a of [this._label, this._entry, this._link])
            a?.set_text_direction(dir);
        this._label?.clutter_text.set_line_alignment(rtl ? Pango.Alignment.RIGHT : Pango.Alignment.LEFT);
        this._entry?.clutter_text.set_line_alignment?.(rtl ? Pango.Alignment.RIGHT : Pango.Alignment.LEFT);
        if (this._link)
            this._link.x_align = rtl ? Clutter.ActorAlign.END : Clutter.ActorAlign.START;
        if (this._entry)
            this._entry.hint_text = this._t().hint;
        if (this._indicator)
            this._buildMenu();
    }

    _settingsFile() {
        return GLib.build_filenamev([GLib.get_user_config_dir(), 'babyglobe', 'settings.json']);
    }

    _loadSettings() {
        const path = this._settingsFile();
        try {
            const [, data] = GLib.file_get_contents(path);
            this._settings = {...DEFAULTS, ...JSON.parse(new TextDecoder().decode(data))};
        } catch (e) {
            this._settings = {...DEFAULTS};
            try {
                GLib.mkdir_with_parents(GLib.path_get_dirname(path), 0o700);
                // le fichier contient des clés API : lisible par toi seul
                GLib.file_set_contents_full(path, JSON.stringify(this._settings, null, 2),
                    GLib.FileSetContentsFlags.CONSISTENT, 0o600);
            } catch (e2) {
                logError(e2, 'BabyGlobe: écriture des paramètres');
            }
        }
    }

    _workArea() {
        return Main.layoutManager.getWorkAreaForMonitor(Main.layoutManager.primaryIndex);
    }

    _ground() {
        const wa = this._workArea();
        return wa.y + wa.height - SIZE;
    }

    _icon(name, i) {
        const key = `${name}_${i}`;
        if (!this._icons[key]) {
            const file = Gio.File.new_for_path(GLib.build_filenamev([this._dir, 'frames', `${key}.png`]));
            this._icons[key] = new Gio.FileIcon({file});
        }
        return this._icons[key];
    }

    // ---------- sprite ----------
    _buildSprite() {
        this._sprite = new St.Icon({
            gicon: this._icon('idle', 0),
            icon_size: SIZE,
            reactive: true,
            track_hover: true,
            style_class: 'babyglobe-sprite',
        });
        this._sprite.set_pivot_point(0.5, 0.5);
        Main.layoutManager.addTopChrome(this._sprite);
        this._sprite.connect('button-press-event', (_a, ev) => this._onPress(ev));
        this._sprite.connect('motion-event', (_a, ev) => this._onMotion(ev));
        this._sprite.connect('button-release-event', (_a, ev) => this._onRelease(ev));
    }

    _place() {
        this._sprite.set_position(Math.round(this._x), Math.round(this._y));
        this._placeBubble();
    }

    _play(name) {
        if (!this._meta.animations[name] || name === this._anim)
            return;
        this._anim = name;
        this._frame = 0;
        this._removeTimeout(this._animSource);
        this._tick();
    }

    _tick() {
        const a = this._meta.animations[this._anim];
        this._sprite.gicon = this._icon(this._anim, this._frame);
        this._frame = (this._frame + 1) % a.frames;
        this._animSource = this._addTimeout(a.frameDurationMs, () => {
            this._tick();
            return GLib.SOURCE_REMOVE;
        });
    }

    _setMode(m) {
        this._mode = m;
        this._play(m);
    }

    _face(dir) {
        if (dir === this._facing)
            return;
        this._facing = dir;
        this._sprite.scale_x = dir;
    }

    // ---------- comportement ----------
    // Joue une animation pendant un temps donné, puis revient au repos (si rien d'autre n'a pris la main).
    _doFor(mode, ms) {
        this._setMode(mode);
        this._addTimeout(ms, () => {
            if (this._mode === mode && !this._busy)
                this._setMode('idle');
            return GLib.SOURCE_REMOVE;
        });
    }

    _behave() {
        if (this._busy || this._dragGrab || this._mode === 'walk' || this._mode === 'sleep')
            return;
        const sleepMs = Math.max(1, Number(this._settings.sleepAfterMin) || 5) * 60000;
        if (Date.now() - this._lastActive > sleepMs) {
            this._targetX = null;
            this._setMode('sleep');
            return;
        }
        if (['book', 'phone', 'photo', 'think', 'wave', 'happy'].includes(this._mode))
            return;   // laisse finir l'activité en cours
        const r = Math.random();
        const wa = this._workArea();
        if (r < 0.30 && this._settings.wander) {
            this._targetX = Math.round(wa.x + Math.random() * (wa.width - SIZE));
            this._setMode('walk');
        } else if (r < 0.38) {
            this._doFor('wave', 1800);
        } else if (r < 0.43) {
            this._doFor('happy', 1500);
        } else if (r < 0.53) {
            this._doFor('book', 9000);
        } else if (r < 0.62) {
            this._doFor('phone', 7000);
        } else if (r < 0.67) {
            this._doFor('photo', 1400);
        } else if (r < 0.72) {
            this._doFor('think', 2200);
        } else {
            this._setMode('idle');
        }
    }

    _walkStep() {
        if (this._mode !== 'walk' || this._targetX === null || this._dragGrab)
            return;
        const dx = this._targetX - this._x;
        const speed = Math.max(1, this._settings.speed);
        if (Math.abs(dx) <= speed) {
            this._targetX = null;
            this._setMode('idle');
            return;
        }
        this._face(dx > 0 ? 1 : -1);
        this._x += Math.sign(dx) * speed;
        this._y = this._ground();
        this._place();
    }

    // ---------- clic et glisser ----------
    _onPress(ev) {
        if (ev.get_button() !== 1)
            return Clutter.EVENT_PROPAGATE;
        const [px, py] = ev.get_coords();
        this._lastActive = Date.now();
        if (this._mode === 'sleep') {      // réveil en sursaut
            this._doFor('surprised', 900);
            this._wokeUp = true;
        }
        this._press = {px, py, ox: px - this._x, oy: py - this._y, moved: false};
        this._dragGrab = global.stage.grab(this._sprite);
        return Clutter.EVENT_STOP;
    }

    _onMotion(ev) {
        if (!this._press)
            return Clutter.EVENT_PROPAGATE;
        const [px, py] = ev.get_coords();
        if (!this._press.moved && Math.abs(px - this._press.px) + Math.abs(py - this._press.py) > 5) {
            this._press.moved = true;
            this._targetX = null;
            this._setMode('surprised');
        }
        if (this._press.moved) {
            this._x = px - this._press.ox;
            this._y = py - this._press.oy;
            this._place();
        }
        return Clutter.EVENT_STOP;
    }

    _onRelease(ev) {
        if (!this._press || ev.get_button() !== 1)
            return Clutter.EVENT_PROPAGATE;
        const moved = this._press.moved;
        this._press = null;
        this._dragGrab?.dismiss();
        this._dragGrab = null;
        const woke = this._wokeUp;
        this._wokeUp = false;
        if (moved)
            this._fall();
        else if (woke)
            this._showTip(this._t().woke);
        else if (this._bubbleMode === 'chat')
            this._closeBubble();
        else
            this._openChat();
        return Clutter.EVENT_STOP;
    }

    _fall() {
        const wa = this._workArea();
        this._x = Math.min(Math.max(this._x, wa.x), wa.x + wa.width - SIZE);
        this._addTimeout(16, () => {
            const g = this._ground();
            this._y = Math.min(g, this._y + 14);
            this._place();
            if (this._y >= g) {
                this._setMode('happy');
                this._addTimeout(1200, () => {
                    if (!this._busy)
                        this._setMode('idle');
                    return GLib.SOURCE_REMOVE;
                });
                return GLib.SOURCE_REMOVE;
            }
            return GLib.SOURCE_CONTINUE;
        });
    }

    // ---------- bulle ----------
    _buildBubble() {
        this._bubble = new St.BoxLayout({
            vertical: true, reactive: true, visible: false,
            style_class: 'babyglobe-bubble', width: BUBBLE_W,
        });
        const head = new St.BoxLayout({x_expand: true});
        head.add_child(new St.Widget({x_expand: true}));
        const close = new St.Button({label: '×', style_class: 'babyglobe-close', can_focus: true});
        close.connect('clicked', () => this._closeBubble());
        head.add_child(close);

        this._label = new St.Label({style_class: 'babyglobe-text', x_expand: true});
        this._label.clutter_text.line_wrap = true;
        this._label.clutter_text.line_wrap_mode = Pango.WrapMode.WORD_CHAR;
        this._label.clutter_text.ellipsize = Pango.EllipsizeMode.NONE;
        this._label.clutter_text.selectable = true;

        const inner = new St.BoxLayout({vertical: true, x_expand: true});
        inner.add_child(this._label);
        this._link = new St.Button({style_class: 'babyglobe-link', x_align: Clutter.ActorAlign.START, visible: false, can_focus: true});
        this._link.connect('clicked', () => {
            if (!this._linkUrl)
                return;
            const url = this._linkUrl;
            this._closeBubble();   // libère le clavier, sinon le navigateur reste bloqué derrière la bulle
            Gio.AppInfo.launch_default_for_uri(url, null);
        });
        inner.add_child(this._link);

        this._scroll = new St.ScrollView({
            style_class: 'babyglobe-scroll',
            hscrollbar_policy: St.PolicyType.NEVER,
            vscrollbar_policy: St.PolicyType.AUTOMATIC,
            overlay_scrollbars: true,
            x_expand: true,
        });
        this._scroll.child = inner;

        this._form = new St.BoxLayout({style_class: 'babyglobe-form', visible: false, x_expand: true});
        this._entry = new St.Entry({
            hint_text: this._t().hint,
            can_focus: true, x_expand: true, style_class: 'babyglobe-entry',
        });
        this._entry.clutter_text.max_length = 300;
        this._entry.clutter_text.connect('activate', () => this._submit());
        this._entry.clutter_text.connect('key-press-event', (_a, ev) => {
            if (ev.get_key_symbol() === Clutter.KEY_Escape) {
                this._closeBubble();
                return Clutter.EVENT_STOP;
            }
            return Clutter.EVENT_PROPAGATE;
        });
        const send = new St.Button({label: '➤', style_class: 'babyglobe-send', can_focus: true});
        send.connect('clicked', () => this._submit());
        this._form.add_child(this._entry);
        this._form.add_child(send);

        this._bubble.add_child(head);
        this._bubble.add_child(this._scroll);
        this._bubble.add_child(this._form);
        Main.layoutManager.addTopChrome(this._bubble);
        this._bubble.connect('notify::height', () => this._placeBubble());
    }

    _placeBubble() {
        if (!this._bubble?.visible)
            return;
        const wa = this._workArea();
        const [, h] = this._bubble.get_preferred_height(BUBBLE_W);
        let bx = this._x + SIZE / 2 - BUBBLE_W / 2;
        bx = Math.min(Math.max(bx, wa.x + 4), wa.x + wa.width - BUBBLE_W - 4);
        let by = this._y + HEAD_OFFSET - h - 6;
        by = Math.max(by, wa.y + 4);
        this._bubble.set_position(Math.round(bx), Math.round(by));
    }

    _setLink(res) {
        if (res?.link) {
            this._linkUrl = res.link;
            this._link.label = this._t().readArticle(res.linkTitle);
            this._link.show();
        } else {
            this._linkUrl = null;
            this._link.hide();
        }
    }

    _showBubble(kind) {
        this._bubbleMode = kind;
        this._form.visible = kind === 'chat';
        this._bubble.show();
        this._placeBubble();
    }

    _showTip(text) {
        if (this._bubbleMode === 'chat')
            return;
        this._removeTimeout(this._tipHide);
        this._label.text = text;
        this._setLink(null);
        this._showBubble('tip');
        this._tipHide = this._addTimeout(8000, () => {
            if (this._bubbleMode === 'tip')
                this._closeBubble();
            return GLib.SOURCE_REMOVE;
        });
    }

    _openChat() {
        this._lastActive = Date.now();
        this._removeTimeout(this._tipHide);
        if (this._bubbleMode !== 'chat') {
            this._label.text = this._t().chatWelcome;
            this._setLink(null);
        }
        this._busy = true;
        this._targetX = null;
        this._setMode('wave');
        this._showBubble('chat');
        if (!this._modalGrab) {
            this._modalGrab = Main.pushModal(this._bubble, {actionMode: Shell.ActionMode.NORMAL});
            this._stageCapture = global.stage.connect('captured-event', (_s, ev) => this._onStageEvent(ev));
        }
        this._entry.grab_key_focus();
    }

    _onStageEvent(ev) {
        if (ev.type() !== Clutter.EventType.BUTTON_PRESS)
            return Clutter.EVENT_PROPAGATE;
        const [x, y] = ev.get_coords();
        const inside = a => {
            const [ax, ay] = a.get_transformed_position();
            const [aw, ah] = a.get_transformed_size();
            return x >= ax && x <= ax + aw && y >= ay && y <= ay + ah;
        };
        if (inside(this._bubble) || inside(this._sprite))
            return Clutter.EVENT_PROPAGATE;
        this._closeBubble();
        return Clutter.EVENT_PROPAGATE;
    }

    _releaseModal() {
        if (this._stageCapture) {
            global.stage.disconnect(this._stageCapture);
            this._stageCapture = null;
        }
        if (this._modalGrab) {
            Main.popModal(this._modalGrab);
            this._modalGrab = null;
        }
    }

    _closeBubble() {
        const wasChat = this._bubbleMode === 'chat';
        this._bubbleMode = null;
        this._bubble.hide();
        this._releaseModal();
        if (wasChat) {
            this._busy = false;
            this._answerer.resetHistory();
            this._setMode('idle');
        }
    }

    async _submit() {
        const q = this._entry.text.trim();
        if (!q || this._asking)
            return;
        this._asking = true;
        this._entry.text = '';
        this._label.text = `« ${q} »\nJe cherche dans Wikipédia…`;
        this._setLink(null);
        this._lastActive = Date.now();
        this._setMode('think');           // il réfléchit pendant la recherche
        let res;
        try {
            res = await this._answerer.ask(q, this._settings, step => {
                if (this._label)
                    this._label.text = `« ${q} »\n${step}`;
            });
        } catch (e) {
            res = {text: this._t().oops(e.message), link: null};
        }
        this._asking = false;
        if (!this._bubble)
            return;   // extension désactivée pendant la requête
        this._label.text = `« ${q} »\n${res.text}`;
        this._setLink(res);
        this._setMode('talk');
        this._playSoundLogo(res);
        this._scroll.vadjustment.value = 0;
        this._placeBubble();
        this._addTimeout(2500, () => {
            if (this._busy)
                this._setMode('point');
            return GLib.SOURCE_REMOVE;
        });
    }

    // Logo sonore Wikimedia (1 s), joué seul après la réponse, 300 ms de silence avant, fichier non modifié.
    // On passe d'abord par PipeWire (pw-play) : le lecteur de GNOME ne joue que si les sons d'alerte sont actifs,
    // et il échoue sans rien dire.
    _playSoundLogo(_res, force = false) {
        if (!force && !this._settings?.sound)
            return;
        this._removeTimeout(this._soundSource);
        this._soundSource = this._addTimeout(300, () => {
            this._soundSource = null;
            const wav = GLib.build_filenamev([this._dir, 'soundlogo.wav']);
            if (!GLib.file_test(wav, GLib.FileTest.EXISTS)) {
                log(`BabyGlobe: logo sonore introuvable : ${wav}`);
                return GLib.SOURCE_REMOVE;
            }
            this._soundProc?.force_exit();
            this._soundProc = null;
            for (const name of AUDIO_PLAYERS) {
                const bin = GLib.find_program_in_path(name);
                if (!bin)
                    continue;
                try {
                    const proc = Gio.Subprocess.new([bin, wav],
                        Gio.SubprocessFlags.STDOUT_SILENCE | Gio.SubprocessFlags.STDERR_PIPE);
                    this._soundProc = proc;
                    proc.communicate_utf8_async(null, null, (p, res) => {
                        try {
                            const [, , stderr] = p.communicate_utf8_finish(res);
                            if (!p.get_successful())
                                log(`BabyGlobe: ${name} a échoué (code ${p.get_exit_status()}) ${stderr ?? ''}`);
                        } catch (e) {
                            logError(e, `BabyGlobe: ${name}`);
                        }
                        if (this._soundProc === p)
                            this._soundProc = null;
                    });
                    log(`BabyGlobe: logo sonore joué avec ${bin}`);
                    return GLib.SOURCE_REMOVE;
                } catch (e) {
                    logError(e, `BabyGlobe: lancement de ${name}`);
                }
            }
            try {
                global.display.get_sound_player().play_from_file(
                    Gio.File.new_for_path(wav), 'Wikimedia sound logo', null);
                log('BabyGlobe: logo sonore confié au lecteur de GNOME (sons d\u2019alerte)');
            } catch (e) {
                logError(e, 'BabyGlobe: logo sonore');
            }
            return GLib.SOURCE_REMOVE;
        });
    }

    // ---------- icône de la barre du haut ----------
    _buildIndicator() {
        this._indicator = new PanelMenu.Button(0.0, 'Baby Globe', false);
        this._indicator.add_child(new St.Icon({
            gicon: Gio.icon_new_for_string(GLib.build_filenamev([this._dir, 'icon.png'])),
            style_class: 'system-status-icon',
        }));
        Main.panel.addToStatusArea(this._ext.uuid, this._indicator);
        this._applyLanguage();   // construit aussi le menu
    }

    // Sous-menu de choix de langue, coche sur la langue active.
    _langSubmenu(title, langs, key) {
        const sep = this._settings.uiLang === 'fr' ? ' : ' : ': ';
        const sub = new PopupMenu.PopupSubMenuMenuItem(`${title}${sep}${langs[this._settings[key]] ?? this._settings[key]}`);
        for (const [code, name] of Object.entries(langs)) {
            const item = new PopupMenu.PopupMenuItem(name);
            item.setOrnament(this._settings[key] === code ? PopupMenu.Ornament.CHECK : PopupMenu.Ornament.NONE);
            item.connect('activate', () => {
                this._saveSettings({[key]: code});
                this._answerer.resetHistory();
                if (key === 'uiLang') {
                    this._applyLanguage();
                    this._showTip(this._t().tips[0]);
                } else {
                    this._buildMenu();
                }
            });
            sub.menu.addMenuItem(item);
        }
        return sub;
    }

    _buildMenu() {
        const t = this._t();
        const menu = this._indicator.menu;
        menu.removeAll();
        const ask = new PopupMenu.PopupMenuItem(t.ask);
        ask.connect('activate', () => this._openChat());
        menu.addMenuItem(ask);
        this._wanderItem = new PopupMenu.PopupSwitchMenuItem(t.wander, !!this._settings.wander);
        this._wanderItem.connect('toggled', (_i, state) => {
            this._saveSettings({wander: state});
            if (!state) {
                this._targetX = null;
                this._setMode('idle');
            }
        });
        menu.addMenuItem(this._wanderItem);
        menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        menu.addMenuItem(this._langSubmenu(t.uiLang, UI_LANGS, 'uiLang'));
        menu.addMenuItem(this._langSubmenu(t.wikiLang, WIKI_LANGS, 'lang'));
        menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        const prefs = new PopupMenu.PopupMenuItem(t.openSettings);
        prefs.connect('activate', () => Gio.AppInfo.launch_default_for_uri(
            Gio.File.new_for_path(this._settingsFile()).get_uri(), null));
        menu.addMenuItem(prefs);
        const reload = new PopupMenu.PopupMenuItem(t.reloadSettings);
        reload.connect('activate', () => {
            this._loadSettings();
            this._scheduleTips();
            this._applyLanguage();
        });
        menu.addMenuItem(reload);
        const testSound = new PopupMenu.PopupMenuItem(t.testSound);
        testSound.connect('activate', () => this._playSoundLogo(null, true));
        menu.addMenuItem(testSound);
    }

    destroy() {
        for (const id of this._timeouts)
            GLib.source_remove(id);
        this._timeouts.clear();
        this._dragGrab?.dismiss();
        this._dragGrab = null;
        this._releaseModal();
        this._soundProc?.force_exit();
        this._soundProc = null;
        if (this._monitorsId)
            Main.layoutManager.disconnect(this._monitorsId);
        this._answerer.destroy();
        this._indicator.destroy();
        Main.layoutManager.removeChrome(this._bubble);
        Main.layoutManager.removeChrome(this._sprite);
        this._bubble.destroy();
        this._sprite.destroy();
        this._bubble = null;
        this._sprite = null;
    }
}

export default class BabyGlobeExtension extends Extension {
    enable() {
        this._companion = new Companion(this);
    }

    disable() {
        this._companion?.destroy();
        this._companion = null;
    }
}
