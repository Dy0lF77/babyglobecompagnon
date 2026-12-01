"""Baby Globe pixel companion - procedural pixel-art sprite generator.
Derivative of "Baby Globe" (original design by BaduFerreira, Wikimedia Foundation
adaptation), CC BY-SA 4.0. This pixel version is also released under CC BY-SA 4.0.
"""
import math
from PIL import Image

W = H = 64

# palette
T = (0, 0, 0, 0)
OUT = (24, 24, 32, 255)        # outline
G0 = (250, 250, 252, 255)      # globe highlight
G1 = (226, 230, 238, 255)      # globe light
G2 = (190, 198, 214, 255)      # globe shade
G3 = (150, 160, 182, 255)      # deep shade
GRID = (70, 74, 90, 255)       # grid lines
HOLE = (16, 16, 22, 255)       # missing puzzle area
B0 = (120, 196, 255, 255)      # blue highlight
B1 = (40, 140, 240, 255)       # blue
B2 = (20, 90, 190, 255)        # blue shade
WHITE = (255, 255, 255, 255)
PINK = (255, 150, 170, 255)


class Canvas:
    def __init__(self):
        self.img = Image.new("RGBA", (W, H), T)
        self.px = self.img.load()

    def set(self, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < W and 0 <= y < H:
            self.px[x, y] = c

    def get(self, x, y):
        if 0 <= x < W and 0 <= y < H:
            return self.px[x, y]
        return T

    def ellipse(self, cx, cy, rx, ry, fill, outline=OUT):
        for y in range(H):
            for x in range(W):
                dx = (x + 0.5 - cx) / rx
                dy = (y + 0.5 - cy) / ry
                d = dx * dx + dy * dy
                if d <= 1.0:
                    self.px[x, y] = fill
        if outline:
            self.outline_of(lambda x, y: ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1.0, outline)

    def outline_of(self, inside, c):
        pts = []
        for y in range(H):
            for x in range(W):
                if inside(x, y):
                    for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                        if not inside(nx, ny):
                            pts.append((x, y))
                            break
        for x, y in pts:
            self.px[x, y] = c

    def line(self, x0, y0, x1, y1, c, mask=None):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n + 1):
            t = i / max(n, 1)
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            if mask is None or mask(int(round(x)), int(round(y))):
                self.set(x, y, c)

    def blob(self, pts, fill, outline=OUT, r=2.2):
        """Thick rubber-hose limb along a polyline, with outline."""
        def inside(x, y):
            px, py = x + 0.5, y + 0.5
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                vx, vy = bx - ax, by - ay
                L = vx * vx + vy * vy or 1
                t = max(0, min(1, ((px - ax) * vx + (py - ay) * vy) / L))
                qx, qy = ax + vx * t, ay + vy * t
                if (px - qx) ** 2 + (py - qy) ** 2 <= r * r:
                    return True
            return False
        cells = [(x, y) for y in range(H) for x in range(W) if inside(x, y)]
        for x, y in cells:
            self.px[x, y] = fill
        # shading: lower-right pixels darker
        for x, y in cells:
            if not inside(x + 1, y + 1):
                self.px[x, y] = B2
            elif not inside(x - 1, y - 1):
                self.px[x, y] = B0
        # outline outside the shape
        ring = set()
        for x, y in cells:
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if not inside(nx, ny):
                    ring.add((nx, ny))
        for x, y in ring:
            if self.get(x, y)[3] == 0 or self.get(x, y) in (G0, G1, G2, G3):
                self.set(x, y, outline)
        return inside


def draw(dy=0, eyes="open", mouth="dash", larm="down", rarm="down", legs="stand",
         squash=0, blush=False, piece_dy=0):
    c = Canvas()
    cx, cy = 31.5, 33.5 + dy
    rx, ry = 18.5 + squash * 0.6, 18.5 - squash

    # ---- legs (behind body) ----
    lx, rxl = 26, 37
    base = int(cy + ry - 4)
    foot = base + 7
    if legs == "stand":
        L = [[(lx, base), (lx, foot)], [(rxl, base), (rxl, foot)]]
    elif legs == "walk1":
        L = [[(lx, base), (lx - 3, foot)], [(rxl, base), (rxl + 2, foot - 2)]]
    elif legs == "walk2":
        L = [[(lx, base), (lx - 1, foot - 2)], [(rxl, base), (rxl + 3, foot)]]
    elif legs == "jump":
        L = [[(lx, base), (lx - 2, base + 4)], [(rxl, base), (rxl + 2, base + 4)]]
    for p in L:
        c.blob(p, B1, r=2.6)
        # little foot
        fx, fy = p[-1]
        c.blob([(fx - 1.5, fy), (fx + 1.5, fy)], B1, r=2.4)

    # ---- body (globe) ----
    def inside(x, y):
        return ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1.0

    for y in range(H):
        for x in range(W):
            if inside(x, y):
                # light from upper-left
                nx = (x + 0.5 - cx) / rx
                ny = (y + 0.5 - cy) / ry
                l = -0.55 * nx - 0.65 * ny + 0.45 * math.sqrt(max(0, 1 - nx * nx - ny * ny))
                col = G0 if l > 0.55 else G1 if l > 0.15 else G2 if l > -0.35 else G3
                # pencil-hatching dither in shade
                if col == G2 and (x + y) % 4 == 0:
                    col = G3
                c.px[x, y] = col

    # grid: latitude lines (ellipse arcs) and meridians
    for lat in (-0.55, -0.1, 0.38, 0.78):
        yy = cy + lat * ry
        half = rx * math.sqrt(max(0, 1 - lat * lat))
        for xi in range(int(cx - half), int(cx + half) + 1):
            t = (xi + 0.5 - cx) / max(half, 1)
            yb = yy + 2.2 * (1 - t * t) * (1 if lat > 0 else 0.6)
            if inside(xi, int(round(yb))):
                c.set(xi, yb, GRID)
    for mer in (-0.72, -0.25, 0.25, 0.68):
        for yi in range(int(cy - ry), int(cy + ry) + 1):
            v = (yi + 0.5 - cy) / ry
            if abs(v) >= 1:
                continue
            xb = cx + rx * mer * math.sqrt(1 - v * v) + 1.2 * mer
            if inside(int(round(xb)), yi):
                c.set(xb, yi, GRID)

    # missing puzzle pieces: dark hole top-left
    def hole(x, y):
        px, py = x + 0.5, y + 0.5
        top = cy - ry
        a = (px - (cx - 6)) ** 2 / 36 + (py - (top + 5)) ** 2 / 16 <= 1
        b = (px - (cx - 2)) ** 2 / 9 + (py - (top + 9)) ** 2 / 9 <= 1
        return inside(x, y) and (a or b) and px < cx + 1
    for y in range(H):
        for x in range(W):
            if hole(x, y):
                c.px[x, y] = HOLE
    # body outline (2px thick look on bottom/right)
    c.outline_of(inside, OUT)
    for y in range(H):
        for x in range(W):
            if inside(x, y) and not inside(x + 1, y + 1) and (x + 0.5 > cx or y + 0.5 > cy):
                c.px[x, y] = OUT

    # glyphs: W on the right side, small marks elsewhere
    wx, wy = int(cx + 8), int(cy - 1)
    for x, y in [(0, 0), (0, 1), (1, 2), (2, 1), (3, 2), (4, 1), (4, 0), (1, 3), (3, 3)]:
        c.set(wx + x, wy + y, OUT)
    for x, y in [(0, 0), (1, 0), (2, 0), (0, 1), (2, 1), (1, 2)]:   # omega-ish
        c.set(int(cx + 3) + x, int(cy - 10) + y, GRID)
    for x, y in [(0, 0), (1, 1), (2, 0), (1, 2)]:
        c.set(int(cx + 2) + x, int(cy + 9) + y, GRID)
    for x, y in [(0, 0), (0, 1), (1, 1), (2, 0), (2, 1)]:
        c.set(int(cx - 13) + x, int(cy + 5) + y, GRID)

    # ---- face ----
    ex = [int(cx - 10), int(cx - 1)]
    ey = int(cy - 3)
    for i, e in enumerate(ex):
        if eyes == "closed":
            c.line(e - 2, ey + 1, e + 2, ey + 1, OUT)
        elif eyes == "happy":
            for x, y in [(-3, 2), (-2, 1), (-1, 0), (0, 0), (1, 0), (2, 1), (3, 2),
                         (-2, 0), (2, 0), (-1, -1), (0, -1), (1, -1)]:
                c.set(e + x, ey + y, OUT)
        else:
            def eye(x, y, e=e):
                return ((x + 0.5 - e) / 3.9) ** 2 + ((y + 0.5 - ey) / 5.6) ** 2 <= 1
            for y in range(H):
                for x in range(W):
                    if eye(x, y):
                        c.px[x, y] = WHITE
            c.outline_of(eye, OUT)
            if eyes == "open":       # sleepy horizontal pupil like the original
                c.line(e - 1, ey + 1, e + 1, ey + 1, OUT); c.set(e - 2, ey + 1, OUT)
            elif eyes == "wide":
                c.set(e, ey, OUT); c.set(e, ey + 1, OUT)
    # mouth (on the left, under the eyes, like the original)
    mx, my = cx - 6, cy + 7
    if mouth == "dash":
        c.line(mx - 1, my, mx + 1, my, OUT)
    elif mouth == "smile":
        for x, y in [(-2, 0), (-1, 1), (0, 1), (1, 1), (2, 0)]:
            c.set(mx + x, my + y, OUT)
    elif mouth == "open":
        for x in range(-1, 2):
            for y in range(0, 3):
                c.set(mx + x, my + y, OUT)
        c.set(mx, my + 2, PINK)
    elif mouth == "o":
        for x, y in [(0, 0), (-1, 1), (1, 1), (0, 2)]:
            c.set(mx + x, my + y, OUT)
    if blush:
        for e in ex:
            c.set(e - 1, ey + 5, PINK); c.set(e, ey + 5, PINK)

    # ---- arms (in front) ----
    sl = (cx - rx + 3, cy + 5)
    sr = (cx + rx - 3, cy + 5)
    arms = {
        "down": lambda s, d: [s, (s[0] + 4 * d, s[1] + 3), (s[0] + 6 * d, s[1] + 6)],
        "up": lambda s, d: [s, (s[0] + 5 * d, s[1] - 6), (s[0] + 6 * d, s[1] - 12)],
        "wave1": lambda s, d: [s, (s[0] + 5 * d, s[1] - 5), (s[0] + 9 * d, s[1] - 10)],
        "wave2": lambda s, d: [s, (s[0] + 5 * d, s[1] - 5), (s[0] + 4 * d, s[1] - 12)],
        "point": lambda s, d: [s, (s[0] + 6 * d, s[1] - 1), (s[0] + 11 * d, s[1] - 3)],
        "hip": lambda s, d: [s, (s[0] + 5 * d, s[1] + 1), (s[0] + 2 * d, s[1] + 4)],
    }
    c.blob(arms[larm](sl, -1), B1, r=2.4)
    c.blob(arms[rarm](sr, +1), B1, r=2.4)
    return c.img


# ---------- animations ----------
ANIMS = {
    "idle": [dict(dy=0), dict(dy=0), dict(dy=1, squash=0.5), dict(dy=1, squash=0.5),
             dict(dy=0), dict(dy=0, eyes="closed"), dict(dy=0), dict(dy=0)],
    "wave": [dict(rarm="wave1", mouth="smile"), dict(rarm="wave2", mouth="smile"),
             dict(rarm="wave1", mouth="smile"), dict(rarm="wave2", mouth="smile", eyes="happy")],
    "walk": [dict(legs="walk1", dy=0), dict(legs="stand", dy=-1),
             dict(legs="walk2", dy=0), dict(legs="stand", dy=-1)],
    "talk": [dict(mouth="open"), dict(mouth="dash"), dict(mouth="o"), dict(mouth="dash"),
             dict(mouth="open", rarm="point"), dict(mouth="smile", rarm="point")],
    "happy": [dict(dy=1, squash=1, eyes="happy", mouth="smile"),
              dict(dy=-3, larm="up", rarm="up", legs="jump", eyes="happy", mouth="open", blush=True, piece_dy=1),
              dict(dy=-4, larm="up", rarm="up", legs="jump", eyes="happy", mouth="open", blush=True, piece_dy=1),
              dict(dy=-3, larm="up", rarm="up", legs="jump", eyes="happy", mouth="open", blush=True, piece_dy=1),
              dict(dy=1, squash=1, eyes="happy", mouth="smile")],
    "point": [dict(rarm="point", larm="hip", mouth="smile"),
              dict(rarm="point", larm="hip", mouth="smile", dy=1),
              dict(rarm="point", larm="hip", mouth="open"),
              dict(rarm="point", larm="hip", mouth="smile", eyes="closed")],
    "surprised": [dict(eyes="wide", mouth="o", piece_dy=3, larm="up", rarm="up", dy=-1),
                  dict(eyes="wide", mouth="o", piece_dy=2, larm="up", rarm="up")],
}
DUR = {"idle": 160, "wave": 140, "walk": 130, "talk": 120, "happy": 110, "point": 220, "surprised": 260}
