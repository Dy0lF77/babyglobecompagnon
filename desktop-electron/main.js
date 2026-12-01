const { app, BrowserWindow, screen, ipcMain, Tray, Menu, shell, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { Answerer } = require('./answer');
const { tr, UI_LANGS, WIKI_LANGS, RTL } = require('./i18n');
const answerer = new Answerer();

// Sous Wayland, une fenêtre ne peut pas se déplacer elle-même : on passe par XWayland.
const DBG_OPAQUE = !!process.env.BG_OPAQUE, DBG_WAYLAND = !!process.env.BG_WAYLAND;
const log = (...a) => console.log('[BabyGlobe]', ...a);
if (process.platform === 'linux') {
  if (!DBG_WAYLAND) app.commandLine.appendSwitch('ozone-platform', 'x11');
  app.commandLine.appendSwitch('enable-transparent-visuals');
  // Le processus GPU plante avec certaines puces Intel récentes sous XWayland :
  // rendu logiciel par défaut (largement suffisant pour un sprite). Option --use-gpu pour réactiver.
  if (!process.argv.includes('--use-gpu')) {
    app.disableHardwareAcceleration();
    app.commandLine.appendSwitch('disable-gpu');
  }
}

const WIN_W = 340, WIN_H = 420;
const DEFAULTS = {
  uiLang: 'fr', lang: 'fr', provider: 'gemini',
  geminiApiKey: '', geminiModel: 'gemini-flash-latest',
  deepseekApiKey: '', deepseekModel: 'deepseek-flash',
  anthropicApiKey: '', anthropicModel: 'claude-haiku-5-5',
  wander: true, tipsEveryMin: 4, sound: true, sleepAfterMin: 5
};
let win, tray, settings;
let state = { mode: 'idle', targetX: null, busy: false, dragging: false, paused: false, rects: [] };

function settingsPath() { return path.join(app.getPath('userData'), 'settings.json'); }
function loadSettings() {
  try { settings = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(settingsPath(), 'utf8')) }; }
  catch { settings = { ...DEFAULTS }; }
  if (!fs.existsSync(settingsPath())) {
    fs.mkdirSync(path.dirname(settingsPath()), { recursive: true });
    // le fichier contient des clés API : lisible par toi seul (sans effet sous Windows)
    fs.writeFileSync(settingsPath(), JSON.stringify(settings, null, 2), { mode: 0o600 });
  }
  if (process.env.ANTHROPIC_API_KEY && !settings.anthropicApiKey) settings.anthropicApiKey = process.env.ANTHROPIC_API_KEY;
}

// Enregistre les réglages changés depuis le menu, sans toucher aux autres clés du fichier.
function saveSettings(changes) {
  Object.assign(settings, changes);
  let current = {};
  try { current = JSON.parse(fs.readFileSync(settingsPath(), 'utf8')); } catch { current = { ...settings }; }
  Object.assign(current, changes);
  try { fs.writeFileSync(settingsPath(), JSON.stringify(current, null, 2), { mode: 0o600 }); }
  catch (e) { log('écriture des paramètres impossible', e.message); }
}

// Textes de l'interface envoyés à la fenêtre (les fonctions ne passent pas par IPC).
function sendUi() {
  if (!win) return;
  const t = tr(settings.uiLang);
  win.webContents.send('ui', {
    lang: settings.uiLang, rtl: RTL.has(settings.uiLang), hint: t.hint, chatWelcome: t.chatWelcome,
    woke: t.woke, tips: t.tips, searching: t.searching, readArticle: t.readArticle('%s'), oops: t.oops('%s')
  });
}

function area() { return screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea; }
function groundY(wa) { return wa.y + wa.height - WIN_H; }

function createWindow() {
  const wa = screen.getPrimaryDisplay().workArea;
  log('platform', process.platform, 'ozone', DBG_WAYLAND ? 'wayland' : 'x11', 'opaque', DBG_OPAQUE);
  for (const d of screen.getAllDisplays()) log('display', JSON.stringify({ bounds: d.bounds, workArea: d.workArea, scale: d.scaleFactor }));
  win = new BrowserWindow({
    width: WIN_W, height: WIN_H,
    x: wa.x + wa.width - WIN_W - 40, y: groundY(wa),
    show: false,
    transparent: !DBG_OPAQUE, frame: DBG_OPAQUE, resizable: DBG_OPAQUE, hasShadow: false,
    alwaysOnTop: true, skipTaskbar: true, focusable: true,
    backgroundColor: DBG_OPAQUE ? '#4a7096' : '#00000000',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.setAlwaysOnTop(true, 'floating');
  win.setVisibleOnAllWorkspaces(true);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => {
    if (DBG_OPAQUE) win.center();
    win.show();
    log('window shown', JSON.stringify(win.getBounds()), 'visible', win.isVisible());
  });
  win.webContents.on('did-finish-load', () => { log('page loaded'); win.webContents.send('settings', settings); sendUi(); });
  win.webContents.on('render-process-gone', (_e, d) => log('renderer gone', JSON.stringify(d)));
  win.webContents.on('console-message', (_e, _lvl, m) => log('page:', m));
  setTimeout(() => log('bounds after 3s', JSON.stringify(win.getBounds()), 'visible', win.isVisible()), 3000);
  if (!DBG_OPAQUE) win.setIgnoreMouseEvents(true);
}

// ---- clic à travers les zones transparentes (marche sous Linux et Windows) ----
let ignoring = true;
setInterval(() => {
  if (!win || win.isDestroyed() || DBG_OPAQUE) return;
  const p = screen.getCursorScreenPoint(); const b = win.getBounds();
  const x = p.x - b.x, y = p.y - b.y;
  const over = state.dragging || state.rects.some(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  if (over === ignoring) { ignoring = !over; win.setIgnoreMouseEvents(ignoring); }
}, 50);

// ---- promenade ----
function setAnim(name) { if (win) win.webContents.send('anim', name); }
function setMode(m) { state.mode = m; setAnim(m); }

let lastActive = Date.now();
function doFor(mode, ms) {
  setMode(mode);
  setTimeout(() => { if (state.mode === mode && !state.busy) setMode('idle'); }, ms);
}
function behave() {
  if (!win || state.busy || state.dragging || state.mode === 'walk' || state.mode === 'sleep') return;
  const sleepMs = Math.max(1, Number(settings.sleepAfterMin) || 5) * 60000;
  if (Date.now() - lastActive > sleepMs) { state.targetX = null; setMode('sleep'); return; }
  if (['book', 'phone', 'photo', 'think', 'wave', 'happy'].includes(state.mode)) return;
  const r = Math.random();
  const wa = area();
  if (r < 0.30 && settings.wander) {
    state.targetX = Math.round(wa.x + Math.random() * (wa.width - WIN_W));
    setMode('walk');
  } else if (r < 0.38) doFor('wave', 1800);
  else if (r < 0.43) doFor('happy', 1500);
  else if (r < 0.53) doFor('book', 9000);
  else if (r < 0.62) doFor('phone', 7000);
  else if (r < 0.67) doFor('photo', 1400);
  else if (r < 0.72) doFor('think', 2200);
  else setMode('idle');
}

setInterval(() => {
  if (!win || state.mode !== 'walk' || state.targetX == null || state.dragging) return;
  const b = win.getBounds(); const dx = state.targetX - b.x;
  if (Math.abs(dx) <= 2) { state.targetX = null; setMode('idle'); return; }
  const step = Math.sign(dx) * 2;
  win.webContents.send('facing', step > 0 ? 1 : -1);
  win.setPosition(b.x + step, groundY(area()));
}, 33);

// ---- glisser-déposer, puis chute jusqu'au sol ----
let dragOff = null, dragTimer = null;
ipcMain.on('drag-start', (_e, off) => {
  state.dragging = true; dragOff = off; setMode('surprised');
  dragTimer = setInterval(() => {
    const p = screen.getCursorScreenPoint();
    win.setPosition(Math.round(p.x - dragOff.x), Math.round(p.y - dragOff.y));
  }, 16);
});
ipcMain.on('drag-end', () => {
  clearInterval(dragTimer); state.dragging = false;
  const fall = setInterval(() => {
    const b = win.getBounds(); const gy = groundY(area());
    if (b.y >= gy) { win.setPosition(b.x, gy); clearInterval(fall); setMode('happy'); setTimeout(() => setMode('idle'), 1200); return; }
    win.setPosition(b.x, Math.min(gy, b.y + 14));
  }, 16);
});

ipcMain.on('rects', (_e, rects) => { state.rects = rects; });
ipcMain.on('chat-open', (_e, open) => {
  state.busy = open;
  lastActive = Date.now();
  if (open) { state.targetX = null; setMode('wave'); win.focus(); }
  else { answerer.resetHistory(); setMode('idle'); }
});
ipcMain.handle('ask', async (_e, q) => {
  lastActive = Date.now();
  setMode('think');                       // il réfléchit pendant la recherche
  let res;
  try { res = await answerer.ask(q, settings, step => win && win.webContents.send('step', step)); }
  catch (e) { res = { text: `Oups, une erreur : ${e.message}`, link: null }; }
  setMode('talk');
  setTimeout(() => state.busy && setMode('point'), 2500);
  return res;
});
// clic sur Baby Globe : renvoie true s'il dormait (le clic le réveille au lieu d'ouvrir la bulle)
ipcMain.handle('activity', () => {
  lastActive = Date.now();
  if (state.mode !== 'sleep') return false;
  doFor('surprised', 900);
  return true;
});
ipcMain.on('open-link', (_e, url) => {
  try {
    const u = new URL(url);
    if (u.protocol === 'https:' && /(^|\.)(wikipedia|wikimedia|wikidata|wiktionary|wikisource|wikivoyage|wikiquote|wikibooks|wikinews|wikiversity|mediawiki)\.org$/.test(u.hostname)) shell.openExternal(url);
  } catch {}
});

function langMenu(langs, key) {
  return Object.entries(langs).map(([code, name]) => ({
    label: name, type: 'radio', checked: settings[key] === code,
    click: () => {
      saveSettings({ [key]: code });
      answerer.resetHistory();
      if (key === 'uiLang') { sendUi(); win.webContents.send('tip-first'); }
      rebuildTray();
    }
  }));
}

function rebuildTray() {
  const t = tr(settings.uiLang);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: t.ask, click: () => win.webContents.send('open-chat') },
    { label: t.wander, type: 'checkbox', checked: !!settings.wander, click: (item) => {
        saveSettings({ wander: item.checked });
        if (!item.checked) { state.targetX = null; setMode('idle'); }
      } },
    { type: 'separator' },
    { label: t.uiLang, submenu: langMenu(UI_LANGS, 'uiLang') },
    { label: t.wikiLang, submenu: langMenu(WIKI_LANGS, 'lang') },
    { type: 'separator' },
    { label: t.openSettings, click: () => shell.openPath(settingsPath()) },
    { label: t.reloadSettings, click: () => { loadSettings(); win.webContents.send('settings', settings); sendUi(); rebuildTray(); } },
    { type: 'separator' },
    { label: t.quit, click: () => app.quit() }
  ]));
}

function makeTray() {
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'assets', 'tray.png')));
  tray.setToolTip('Baby Globe');
  rebuildTray();
}

app.whenReady().then(() => {
  loadSettings();
  if (DBG_OPAQUE) settings.wander = false;
  setTimeout(() => {
    createWindow();
    makeTray();
  setInterval(behave, 4000);
  setInterval(() => { if (win && !state.busy && !state.dragging) win.webContents.send('tip'); }, Math.max(1, settings.tipsEveryMin) * 60000);
  }, process.platform === 'linux' ? 600 : 0);
});
app.on('window-all-closed', () => app.quit());

// ---- auto-test (uniquement si BG_SELFTEST est défini) ----
if (process.env.BG_SELFTEST) {
  app.whenReady().then(() => {
    const out = process.env.BG_SELFTEST;
    const shot = async (name) => fs.writeFileSync(path.join(out, name), (await win.webContents.capturePage()).toPNG());
    setTimeout(() => shot('1_tip.png'), 3200);
    setTimeout(() => win.webContents.send('open-chat'), 3500);
    setTimeout(() => win.webContents.executeJavaScript(`document.getElementById('q').value=${JSON.stringify(process.env.BG_Q || "Qu'est-ce que Wikimedia Commons ?")}; document.getElementById('form').requestSubmit();`), 4500);
    setTimeout(async () => { await shot('2_answer.png'); app.quit(); }, 11000);
  });
}
