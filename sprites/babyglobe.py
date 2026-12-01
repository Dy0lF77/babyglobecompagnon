"""Baby Globe pixel v2 : animations construites à partir du sprite de base dessiné par Habib Mhenni (base64.png).
Dérivé de Baby Globe (BaduFerreira / Wikimedia Foundation), CC BY-SA 4.0.
"""
import math
from PIL import Image

HERE = __file__.rsplit('/', 1)[0] if '/' in __file__ else '.'
BASE = Image.open(f"{HERE}/babyglobe_base.png").convert('RGBA')
S = 64

T = (0, 0, 0, 0)
O = (24, 24, 32, 255)
W = (255, 255, 255, 255)
H = (16, 16, 22, 255)
G1 = (226, 230, 238, 255)
G2 = (190, 198, 214, 255)
GR = (70, 74, 90, 255)
B0, B1, B2 = (120, 196, 255, 255), (40, 140, 240, 255), (20, 90, 190, 255)
BLUES = {B0, B1, B2}
PINK = (255, 150, 170, 255)
RED, RED2 = (196, 64, 52, 255), (140, 40, 36, 255)
PAPER, PAPER2 = (250, 246, 232, 255), (214, 206, 186, 255)
CAM, CAM2 = (70, 72, 84, 255), (44, 46, 56, 255)
LENS, GLINT = (60, 120, 200, 255), (200, 230, 255, 255)
SCREEN, SCREEN2 = (70, 150, 230, 255), (150, 210, 255, 255)
YEL = (255, 214, 64, 255)

CX, CY, R = 31.0, 32.5, 18.2          # sphère (repérée sur le sprite de base)
SHOULDER_L, SHOULDER_R = (16, 38), (46, 38)
MOUTH = (24, 40)                      # trait de bouche d origine (3 px)


def in_globe(x, y, m=0.0):
    return (x + 0.5 - CX) ** 2 + (y + 0.5 - CY) ** 2 <= (R + m) ** 2


class Spr:
    def __init__(self, img=None):
        self.img = (img or BASE).copy()
        self.px = self.img.load()

    def get(self, x, y):
        return self.px[x, y] if 0 <= x < S and 0 <= y < S else T

    def set(self, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < S and 0 <= y < S:
            self.px[x, y] = c

    def rect(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.set(x, y, c)


# ---------- analyse du sprite de base ----------
def _flood(spr, seed, ok):
    seen, st = set(), [seed]
    while st:
        p = st.pop()
        if p in seen:
            continue
        x, y = p
        if not (0 <= x < S and 0 <= y < S) or not ok(spr.get(x, y)):
            continue
        seen.add(p)
        st += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    return seen

_b = Spr()
PUPILS = [(x, y) for y in range(29, 33) for x in range(S) if _b.get(x, y) == H]
EYES = []
for p in PUPILS:
    if not any(p in e for e in EYES):
        EYES.append(_flood(_b, p, lambda c: c in (W, H)))
EYES.sort(key=lambda e: min(x for x, _ in e))
ARM_L = {(x, y) for y in range(33, 50) for x in range(S) if x < 31 and _b.get(x, y) in BLUES}
ARM_R = {(x, y) for y in range(33, 50) for x in range(S) if x >= 31 and _b.get(x, y) in BLUES}


def erase_arm(spr, arm):
    """Retire un bras d'origine : hors du globe -> transparent ; sur le globe -> couleur du globe voisine."""
    near = set()
    for x, y in arm:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                near.add((x + dx, y + dy))
    for x, y in sorted(near):
        c = spr.get(x, y)
        if (x, y) in arm or c == O:
            if in_globe(x, y, -0.6):
                # pixel intérieur : on recopie la couleur du globe en allant vers le centre
                step = 1 if x < CX else -1
                k = x + step
                while spr.get(k, y) in BLUES or spr.get(k, y) == O and k != int(CX):
                    k += step
                spr.set(x, y, spr.get(k, y) if spr.get(k, y)[3] else G1)
            elif in_globe(x, y, 0.6) and (x, y) not in arm:
                pass   # contour du globe : on le garde
            elif in_globe(x, y, 0.6):
                spr.set(x, y, O)
            else:
                spr.set(x, y, T)


def blob(spr, pts, r=2.3, hand=2.6):
    """Bras « tuyau » bleu le long d'une polyligne, main ronde au bout, contour noir."""
    def inside(x, y):
        px_, py_ = x + 0.5, y + 0.5
        hx, hy = pts[-1]
        if (px_ - hx) ** 2 + (py_ - hy) ** 2 <= hand * hand:
            return True
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            vx, vy = bx - ax, by - ay
            L = vx * vx + vy * vy or 1
            t = max(0, min(1, ((px_ - ax) * vx + (py_ - ay) * vy) / L))
            if (px_ - ax - vx * t) ** 2 + (py_ - ay - vy * t) ** 2 <= r * r:
                return True
        return False
    cells = [(x, y) for y in range(S) for x in range(S) if inside(x, y)]
    ring = set()
    for x, y in cells:
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if not inside(nx, ny):
                ring.add((nx, ny))
    for x, y in ring:
        spr.set(x, y, O)
    for x, y in cells:
        c = B1
        if not inside(x + 1, y + 1):
            c = B2
        elif not inside(x - 1, y - 1):
            c = B0
        spr.set(x, y, c)


ARMS = {
    'up':     lambda s, d: [s, (s[0] + 4 * d, s[1] - 6), (s[0] + 5 * d, s[1] - 13)],
    'wave1':  lambda s, d: [s, (s[0] + 5 * d, s[1] - 5), (s[0] + 9 * d, s[1] - 11)],
    'wave2':  lambda s, d: [s, (s[0] + 5 * d, s[1] - 6), (s[0] + 4 * d, s[1] - 13)],
    'point':  lambda s, d: [s, (s[0] + 6 * d, s[1] - 1), (s[0] + 12 * d, s[1] - 3)],
    'chin':   lambda s, d: [s, (s[0] - 2 * d, s[1] + 7), (s[0] - 8 * d, s[1] + 5)],
    'book':   lambda s, d: [s, (s[0] - 1 * d, s[1] + 5), (s[0] - 6 * d, s[1] + 7)],
    'phone':  lambda s, d: [s, (s[0] - 1 * d, s[1] + 6), (s[0] - 6 * d, s[1] + 6)],
    'camera': lambda s, d: [s, (s[0] - 2 * d, s[1] - 1), (s[0] - 8 * d, s[1] - 6)],
}


def arm(spr, side, pose):
    if side == 'L':
        erase_arm(spr, ARM_L)
        blob(spr, ARMS[pose](SHOULDER_L, -1))
    else:
        erase_arm(spr, ARM_R)
        blob(spr, ARMS[pose](SHOULDER_R, 1))


# ---------- visage ----------
def pupils(spr, dx=0, dy=0, small=False):
    for p in PUPILS:
        spr.set(*p, W)
    for e in EYES:
        own = [p for p in PUPILS if p in e]
        if small:
            mx = round(sum(x for x, _ in own) / len(own)); my = round(sum(y for _, y in own) / len(own))
            own = [(mx, my), (mx - 1, my), (mx, my - 1), (mx - 1, my - 1)]
        for x, y in own:
            if (x + dx, y + dy) in e:
                spr.set(x + dx, y + dy, H)


def eyes_closed(spr, style='line'):
    for e in EYES:
        for p in e:
            spr.set(*p, G1)
        xs = sorted({x for x, _ in e}); x0, x1 = xs[0], xs[-1]
        ymid = 31
        if style == 'line':
            for x in range(x0, x1 + 1):
                spr.set(x, ymid, O)
        elif style == 'sleep':       # paupière courbée vers le bas
            for i, x in enumerate(range(x0, x1 + 1)):
                spr.set(x, ymid + (1 if 0 < i < x1 - x0 else 0), O)
        elif style == 'happy':       # yeux en ^
            mid = (x0 + x1) / 2
            for x in range(x0, x1 + 1):
                spr.set(x, ymid + round(abs(x - mid) * 0.8) - 1, O)


def mouth(spr, kind):
    mx, my = MOUTH
    for x in range(mx - 1, mx + 4):
        for y in range(my - 1, my + 3):
            if spr.get(x, y) in (O, H, PINK):
                spr.set(x, y, G1)
    if kind == 'dash':
        for x in range(mx, mx + 3):
            spr.set(x, my, O)
    elif kind == 'smile':
        for x, y in ((0, 0), (1, 1), (2, 1), (3, 0)):
            spr.set(mx - 1 + x + 1, my + y, O)
        spr.set(mx - 1, my - 1, O)
    elif kind == 'open':
        spr.rect(mx, my, mx + 2, my + 2, O)
        spr.set(mx + 1, my + 1, PINK); spr.set(mx + 1, my + 2, PINK)
    elif kind == 'o':
        for x, y in ((1, 0), (0, 1), (2, 1), (1, 2)):
            spr.set(mx + x, my + y, O)


# ---------- accessoires ----------
def book(spr, flip=0):
    x0, y0 = 22, 41                      # livre ouvert, 18 x 9
    spr.rect(x0, y0 + 1, x0 + 17, y0 + 8, RED)
    spr.rect(x0, y0 + 8, x0 + 17, y0 + 8, RED2)
    spr.rect(x0 + 1, y0, x0 + 8, y0 + 7, PAPER)
    spr.rect(x0 + 9, y0, x0 + 16, y0 + 7, PAPER)
    spr.rect(x0 + 8, y0, x0 + 9, y0 + 7, PAPER2)
    for i, yy in enumerate(range(y0 + 2, y0 + 7, 2)):
        spr.rect(x0 + 2, yy, x0 + 6 - (i == 2) * 2, yy, GR)
        spr.rect(x0 + 11, yy, x0 + 15 - (i == 1) * 2, yy, GR)
    if flip:                             # page qui tourne
        fx = x0 + 9 + (4 if flip == 1 else -4)
        spr.rect(min(fx, x0 + 9), y0 - 1, max(fx, x0 + 9), y0 + 6, PAPER)
        spr.rect(fx, y0 - 1, fx, y0 + 6, PAPER2)
    for x in range(x0 - 1, x0 + 19):
        if spr.get(x, y0 - 1) not in (PAPER, PAPER2):
            spr.set(x, y0 - 1, O) if spr.get(x, y0) == PAPER or x in (x0 - 1, x0 + 18) else None
    for y in range(y0, y0 + 10):
        spr.set(x0 - 1, y, O); spr.set(x0 + 18, y, O)
    spr.rect(x0 - 1, y0 + 9, x0 + 18, y0 + 9, O)


def phone(spr, scroll=0):
    x0, y0 = 37, 33                      # smartphone 5 x 10, tenu par le bas
    spr.rect(x0 - 1, y0 - 1, x0 + 5, y0 + 10, O)
    spr.rect(x0, y0, x0 + 4, y0 + 9, CAM2)
    spr.rect(x0 + 1, y0 + 1, x0 + 3, y0 + 7, SCREEN)
    for i in range(3):
        yy = y0 + 2 + ((i * 2 + scroll) % 6)
        spr.rect(x0 + 1, yy, x0 + 3 - (i % 2), yy, SCREEN2)


def camera(spr, flash=False):
    x0, y0 = 27, 24                      # appareil photo 14 x 10, devant l'œil droit
    spr.rect(x0 - 1, y0 - 1, x0 + 14, y0 + 10, O)
    spr.rect(x0, y0, x0 + 13, y0 + 9, CAM)
    spr.rect(x0, y0 + 7, x0 + 13, y0 + 9, CAM2)
    spr.rect(x0 + 2, y0 - 3, x0 + 4, y0 - 1, O); spr.rect(x0 + 3, y0 - 2, x0 + 3, y0 - 1, CAM2)
    spr.rect(x0 + 10, y0 - 2, x0 + 12, y0 - 1, O)
    cx, cy = x0 + 6.5, y0 + 4.5
    for y in range(y0, y0 + 10):
        for x in range(x0, x0 + 14):
            d = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2
            if d <= 13:
                spr.set(x, y, O)
            if d <= 8:
                spr.set(x, y, LENS)
    spr.set(int(cx) - 1, int(cy) - 1, GLINT); spr.set(int(cx), int(cy) - 1, GLINT)
    spr.rect(x0 + 11, y0 + 1, x0 + 12, y0 + 2, YEL if flash else W)
    if flash:                            # éclair du flash
        fx, fy = x0 + 12, y0 - 4
        for i in range(1, 6):
            for dx, dy in ((i, 0), (-i, 0), (0, -i), (i - 1, -(i - 1)), (-(i - 1), -(i - 1))):
                if i <= 4 or dx == 0:
                    spr.set(fx + dx, fy + dy, YEL if i <= 2 else W)


def thought(spr, step):
    pts = [(44, 19, 1), (48, 14, 1.6)]
    for i, (x, y, r) in enumerate(pts[:step]):
        for yy in range(int(y - r - 1), int(y + r + 2)):
            for xx in range(int(x - r - 1), int(x + r + 2)):
                d = (xx + 0.5 - x) ** 2 + (yy + 0.5 - y) ** 2
                if d <= (r + 1) ** 2:
                    spr.set(xx, yy, O)
                if d <= r * r + 0.3:
                    spr.set(xx, yy, W)
    if step >= 3:                        # bulle avec « ? »
        x0, y0, x1, y1 = 49, 1, 61, 11
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                edge = x in (x0, x1) or y in (y0, y1)
                corner = (x in (x0, x1)) and (y in (y0, y1))
                if corner:
                    continue
                spr.set(x, y, O if edge else W)
        q = ["..###..", ".#...#.", ".....#.", "....#..", "...#...", ".......", "...#..."]
        for j, row in enumerate(q[:7]):
            for i, ch in enumerate(row):
                if ch == '#':
                    spr.set(x0 + 3 + i, y0 + 2 + j, B2 if step == 4 else O)


def zzz(spr, t):
    letters = [(45, 20, 3), (50, 13, 4), (56, 5, 5)]
    for i, (x, y, n) in enumerate(letters):
        if i > t % 4 or (t % 4) == 0 and i > 0:
            continue
        y -= (t % 2)
        for k in range(n):
            spr.set(x + k, y, B2); spr.set(x + k, y + n - 1, B2)
            spr.set(x + n - 1 - k, y + k, B2)


def shift(img, dx, dy):
    out = Image.new('RGBA', (S, S), T)
    out.alpha_composite(img, (dx, dy)) if dx >= 0 and dy >= 0 else out.paste(img, (dx, dy), img)
    return out


def legs_step(spr, phase):
    """Lève une jambe (phase 1 : gauche, 2 : droite) pour la marche."""
    if phase == 0:
        return
    xs = range(18, 32) if phase == 1 else range(32, 46)
    snap = {(x, y): spr.get(x, y) for x in xs for y in range(52, S)}
    for (x, y) in snap:
        spr.set(x, y, T)
    for (x, y), c in snap.items():
        if c[3]:
            spr.set(x, y - 2, c)


# ---------- frames ----------
def frame(dy=0, eyes=None, look=(0, 0), small=False, mouth_k=None, armL=None, armR=None,
          legs=0, prop=None, prop_arg=0, think=0, z=None):
    s = Spr()
    if look != (0, 0) or small:
        pupils(s, *look, small=small)
    if eyes:
        eyes_closed(s, eyes)
    if mouth_k:
        mouth(s, mouth_k)
    if think:
        thought(s, think)
    if z is not None:
        zzz(s, z)
    legs_step(s, legs)
    if prop == 'book':
        book(s, prop_arg)
    if prop == 'phone':
        phone(s, prop_arg)
    if armL:
        arm(s, 'L', armL)
    if armR:
        arm(s, 'R', armR)
    if prop == 'camera':
        camera(s, prop_arg)
    img = s.img
    if dy:
        moved = Image.new('RGBA', (S, S), T)
        moved.paste(img, (0, dy), img)
        img = moved
    return img


ANIMS = {
    'idle': [dict(), dict(), dict(dy=1), dict(dy=1), dict(), dict(eyes='line'), dict(), dict()],
    'wave': [dict(armR='wave1', mouth_k='smile'), dict(armR='wave2', mouth_k='smile'),
             dict(armR='wave1', mouth_k='smile'), dict(armR='wave2', mouth_k='smile', eyes='happy')],
    'walk': [dict(legs=1), dict(dy=-1), dict(legs=2), dict(dy=-1)],
    'talk': [dict(mouth_k='open'), dict(mouth_k='dash'), dict(mouth_k='o'), dict(mouth_k='dash'),
             dict(mouth_k='open', armR='point'), dict(mouth_k='smile', armR='point')],
    'happy': [dict(dy=1, eyes='happy', mouth_k='smile'),
              dict(dy=-3, eyes='happy', mouth_k='open', armL='up', armR='up'),
              dict(dy=-5, eyes='happy', mouth_k='open', armL='up', armR='up'),
              dict(dy=-3, eyes='happy', mouth_k='open', armL='up', armR='up'),
              dict(dy=1, eyes='happy', mouth_k='smile')],
    'point': [dict(armR='point', mouth_k='smile'), dict(armR='point', mouth_k='smile', dy=1),
              dict(armR='point', mouth_k='open'), dict(armR='point', mouth_k='smile', eyes='line')],
    'surprised': [dict(small=True, mouth_k='o', armL='up', armR='up', dy=-1),
                  dict(small=True, mouth_k='o', armL='up', armR='up')],
    # --- nouvelles animations ---
    'think': [dict(armL='chin', look=(1, -1)), dict(armL='chin', look=(1, -1), think=1),
              dict(armL='chin', look=(1, -1), think=2), dict(armL='chin', look=(1, -1), think=3),
              dict(armL='chin', look=(1, -1), think=4), dict(armL='chin', look=(0, -1), think=3)],
    'sleep': [dict(eyes='sleep', mouth_k='dash', z=1), dict(eyes='sleep', mouth_k='o', z=2, dy=1),
              dict(eyes='sleep', mouth_k='o', z=3, dy=1), dict(eyes='sleep', mouth_k='dash', z=0)],
    'phone': [dict(armR='phone', prop='phone', prop_arg=i, look=(1, 1), mouth_k='dash' if i % 3 else 'smile')
              for i in range(6)],
    'book': [dict(armL='book', armR='book', prop='book', look=(0, 1)),
             dict(armL='book', armR='book', prop='book', look=(-1, 1)),
             dict(armL='book', armR='book', prop='book', look=(1, 1)),
             dict(armL='book', armR='book', prop='book', prop_arg=1, look=(0, 1)),
             dict(armL='book', armR='book', prop='book', prop_arg=2, look=(0, 1)),
             dict(armL='book', armR='book', prop='book', look=(-1, 1))],
    'photo': [dict(armL='camera', armR='camera', prop='camera', eyes='line'),
              dict(armL='camera', armR='camera', prop='camera', eyes='line', dy=1),
              dict(armL='camera', armR='camera', prop='camera', eyes='line', prop_arg=True),
              dict(armL='camera', armR='camera', prop='camera', eyes='line'),
              dict(mouth_k='smile', eyes='happy')],
}
DUR = {'idle': 160, 'wave': 140, 'walk': 130, 'talk': 120, 'happy': 110, 'point': 220, 'surprised': 260,
       'think': 320, 'sleep': 420, 'phone': 260, 'book': 380, 'photo': 260}
