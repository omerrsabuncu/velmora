# Büyü dokuları: alev, patlama, ateş topu, sis (sıvı benzetimi), buz kristali, şimşek, pençe izi, rün halkası.
# python3 terrain/fx.py → art/fxfire.webp, art/fxcold.webp. Yerleşim sorcery.js içindeki FX ile aynı olmalıdır.
import os, math, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
R = np.random.default_rng(11)
def remap(a, x, y): return cv2.remap(a, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
def noise(h, w, s, seed): r = np.random.default_rng(seed).normal(0, 1, (h // s + 3, w // s + 3)).astype(np.float32); return cv2.resize(r, (w + 2 * s, h + 2 * s), interpolation=cv2.INTER_CUBIC)[s:s + h, s:s + w]
class Fluid:
    def __init__(s, w, h, conf=.35, buoy=.09, cool=.012, wind=0, drag=.995):
        s.w, s.h, s.conf, s.buoy, s.cool, s.wind, s.drag = w, h, conf, buoy, cool, wind, drag
        s.Y, s.X = np.mgrid[0:h, 0:w].astype(np.float32); z = lambda: np.zeros((h, w), np.float32)
        s.u, s.v, s.T, s.S = z(), z(), z(), z(); kx = np.fft.rfftfreq(w) * 2 * np.pi; ky = np.fft.fftfreq(h) * 2 * np.pi
        s.kx, s.ky = np.meshgrid(kx, ky); s.k2 = s.kx ** 2 + s.ky ** 2; s.k2[0, 0] = 1; s.t = 0
    def step(s, src=None):
        if src: src(s)
        s.v -= s.buoy * s.T; s.u += s.wind * (s.T > .02)
        c = np.gradient(s.v, axis=1) - np.gradient(s.u, axis=0); gy, gx = np.gradient(np.abs(c)); n = np.hypot(gx, gy) + 1e-4
        s.u += s.conf * (gy / n) * c; s.v -= s.conf * (gx / n) * c
        U, V = np.fft.rfft2(s.u), np.fft.rfft2(s.v); d = (s.kx * U + s.ky * V) / s.k2
        s.u = np.fft.irfft2(U - s.kx * d, (s.h, s.w)).astype(np.float32) * s.drag; s.v = np.fft.irfft2(V - s.ky * d, (s.h, s.w)).astype(np.float32) * s.drag
        x, y = s.X - s.u, s.Y - s.v; s.u, s.v, T, S = [remap(q, x, y) for q in (s.u, s.v, s.T, s.S)]
        s.S = np.clip(S * .985 + np.clip(T - .02, 0, .3) * .05, 0, 1); s.T = np.clip(T - s.cool - T * s.cool * .8, 0, 1.4); s.t += 1
STOP = [(0, (70, 8, 2)), (.16, (150, 24, 5)), (.34, (228, 66, 10)), (.55, (255, 134, 24)), (.76, (255, 203, 76)), (1, (255, 246, 196)), (1.4, (255, 255, 244))]
def fire(T, S=None, smoke=.5):
    xs = [a for a, _ in STOP]; rgb = np.stack([np.interp(T, xs, [c[k] for _, c in STOP]) for k in range(3)], -1); a = np.clip((T - .05) / .3, 0, 1); a = a * a * (3 - 2 * a)
    if S is not None:
        sa = np.clip(S * smoke, 0, .8); dark = np.array([34, 26, 24], float); out = a + sa * (1 - a); rgb = (rgb * a[..., None] + dark * (sa * (1 - a))[..., None]) / np.maximum(out, 1e-3)[..., None]; a = out
    return np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)
def edge(h, w, m):  # kare sınırında yumuşak bitiş
    y, x = np.mgrid[0:h, 0:w]; d = np.minimum.reduce([x, w - 1 - x, y, h - 1 - y]) / m; return np.clip(d, 0, 1).astype(np.float32)
def put(sheet, img, x, y, w, h): sheet.paste(Image.fromarray(img, 'RGBA').resize((w, h), Image.LANCZOS) if isinstance(img, np.ndarray) else img.resize((w, h), Image.LANCZOS), (x, y))
def loop(frames, n, fade):
    out = []
    for i in range(n):
        f = [q.copy() for q in frames[i + fade]]
        if i >= n - fade: k = (i - (n - fade) + 1) / (fade + 1); g = frames[i + fade - n]; f = [a * (1 - k) + b * k for a, b in zip(f, g)]
        out.append(f)
    return out
# ---- 1) alevler
FW, FH = 96, 144
def flame(seed, wide):
    f = Fluid(FW, FH + 24, .2, .062, .0088, drag=.985)
    def src(s):
        n = noise(1, FW, 9, seed * 1000 + s.t // 4)[0]; n2 = noise(1, FW, 22, seed * 500 + s.t // 7)[0]; prof = np.clip(1.25 - (np.abs(np.arange(FW) - FW / 2 - n2 * 3) / wide) ** 2.4, 0, 1.2) * (1 + .32 * n)
        s.T[-30:-14] = np.maximum(s.T[-30:-14], np.clip(prof, 0, 1.25)[None]); s.u[-60:-14] += .1 * noise(46, FW, 14, seed * 77 + s.t // 5); s.u -= (.0022 * (s.X - FW / 2) * (s.T > .1)).astype(np.float32)
        s.u[:, :5] *= .7; s.u[:, -5:] *= .7
    raw = []
    for i in range(230):
        f.step(src)
        if i >= 104 and i % 3 == 0: raw.append([f.T.copy(), f.S.copy()])
    # Taban düz kesilmez, yuvarlak erir.
    y, x = np.mgrid[0:FH, 0:FW]; foot = np.clip((FH - 5 - y + 0. - (np.abs(x - FW / 2) / (wide * 1.35)) ** 2 * 13) / 13, 0, 1) ** .7
    return [fire(cv2.GaussianBlur(T, (0, 0), .7)[10:10 + FH] * edge(FH + 24, FW, 6)[12:12 + FH] * foot, S[10:10 + FH] * foot * edge(FH, FW, 9), .16) for T, S in loop(raw, 16, 6)]
# ---- 2) patlama
B = 192
def billow(n, blobs, seed, t, amp=.5):
    """Üst üste kabaran kürelerden yükseklik haritası; duman ve alev topunun gövdesi."""
    y, x = np.mgrid[0:n, 0:n].astype(np.float32); warp = noise(n, n, 15, seed) * 2.6 + noise(n, n, 6, seed + 1) * 1.3; warp2 = noise(n, n, 15, seed + 2) * 3.4; x = x + warp; y = y + warp2; z = np.zeros((n, n), np.float32); own = np.zeros((n, n), np.float32)
    for bx, by, br, h in blobs:
        if br < 1: continue
        d2 = br * br - (x - bx) ** 2 - (y - by) ** 2; q = np.sqrt(np.clip(d2, 0, None)) + h * 6 * (d2 > 0); m = q > z; z[m] = q[m]; own[m] = h
    g = cv2.GaussianBlur(z + (z > 0) * noise(n, n, 6, seed + 5) * amp, (0, 0), 1.2); gy, gx = np.gradient(g); lit = np.clip(.62 - gx * .2 - gy * .34, .12, 1.15)
    return z, lit, own
def blobset(seed, k, spread, flat=.62):
    g = np.random.default_rng(seed); out = [(0, 0, 1.15, .6)]
    for i in range(k): a = g.uniform(0, 2 * math.pi); d = g.uniform(.35, 1) ** .7; out.append((math.cos(a) * d * spread, math.sin(a) * d * spread * flat, g.uniform(.5, 1), g.uniform(0, 1)))
    return out
def boom(seed, smoke):
    out = []; bl = blobset(seed, 46, 1, .72)
    for i in range(18):
        t = i / 17; e = 1 - (1 - min(1, t * 1.55 + .1)) ** 3; rise = 26 * t ** 1.5
        z, lit, own = billow(B, [(B / 2 + x * 50 * e, B * .6 + y * 52 * e - rise * (.5 + h) , 20 * r * (e ** .55) * (1 + .3 * t), h) for x, y, r, h in bl], seed * 31, t)
        nz = noise(B, B, 13, seed + 3) * .24 + noise(B, B, 5, seed + 4) * .1; hot = 1.3 * (1 - t) ** 1.15 + .06; hgt = np.clip(z / 30, 0, 1)
        yy, xx = np.mgrid[0:B, 0:B]; core = np.exp(-(np.hypot(xx - B / 2, (yy - B * .6 + rise * .6) * 1.15) / (58 * e + 6)) ** 2); T = np.clip(hot * (.3 + .55 * lit + .42 * core) + nz * .5 * (.25 + t), 0, 1.4) * (z > 0); T = cv2.GaussianBlur(T.astype(np.float32), (0, 0), .8)
        body = np.clip(z / 4, 0, 1); hole = np.clip((nz + .3 + hgt * .7 - np.clip(t - .38, 0, 1) * 2.1) * 3.2, 0, 1); al = cv2.GaussianBlur((body * hole).astype(np.float32), (0, 0), .9)
        f = fire(T)[..., :3].astype(np.float32); k = np.clip((T - .1) / .34, 0, 1)[..., None]; grey = np.stack([lit * 92 + 12, lit * 80 + 10, lit * 74 + 10], -1); rgb = f * k + grey * (1 - k); fade = 1 if t < .6 else 1 - ((t - .6) / .4) ** 1.4
        gl = cv2.GaussianBlur((T * body).astype(np.float32), (0, 0), 9) * .8 * (1 - t); o = np.clip(al * (k[..., 0] + (1 - k[..., 0]) * smoke) * fade + gl * (1 - al), 0, 1); rgb = np.where(al[..., None] > .02, rgb, np.array([255, 96, 16])); out.append(np.dstack([rgb, o * 255 * edge(B, B, 10)]).clip(0, 255).astype(np.uint8))
    return out
# ---- 3) ateş topu (sağa gider, kuyruk solda)
BW, BH = 176, 88
def ball():
    f = Fluid(BW, BH, .62, .012, .0125)
    def src(s):
        r = np.hypot(s.X - (BW - 32), s.Y - BH / 2); q = np.clip(1.45 - r / 16, 0, 1.3); s.T = np.maximum(s.T, q.astype(np.float32)); s.u -= (.42 * np.exp(-(r / 24) ** 2)).astype(np.float32); s.v += (.42 * np.exp(-(r / 34) ** 2) * noise(BH, BW, 13, s.t // 3)).astype(np.float32); s.u = np.maximum(s.u, -5.2)
    raw = []
    for i in range(150):
        f.step(src)
        if i >= 78 and i % 3 == 0: raw.append([f.T.copy(), f.S.copy()])
    return [fire(T * edge(BH, BW, 8), S * edge(BH, BW, 10), .3) for T, S in loop(raw, 12, 5)]
# ---- 4) sis ve duman
M = 128
def puff(seed):
    out = []; bl = blobset(seed, 30, 1, .55)
    for i in range(11):
        t = i / 10; e = 1 - (1 - min(1, t + .16)) ** 2.4; z, lit, _ = billow(M, [(M / 2 + x * 40 * e, M * .6 + y * 40 * e - 14 * t * h, 19 * r * e ** .5 * (1 + .25 * t), h) for x, y, r, h in bl], seed * 17, t, .35)
        nz = noise(M, M, 12, seed + 3) * .2 + noise(M, M, 5, seed + 4) * .08; al = np.clip(z / 8, 0, 1) * np.clip((nz + .72 + np.clip(z / 26, 0, 1) * .5 - t * 1.12) * 1.5, 0, 1); al = cv2.GaussianBlur(al.astype(np.float32), (0, 0), 1.6 + 1.5 * t); v = np.clip(1.1 - lit * .5, 0, 1) * 255; out.append(np.dstack([v, v, v, al * 225 * edge(M, M, 10)]).clip(0, 255).astype(np.uint8))
    return out
# ---- 5) buz kristalleri
CW, CH = 96, 176
def ice(seed):
    g = np.random.default_rng(seed); s = 4; W, H = CW * s, CH * s; im = Image.new('RGBA', (W, H)); n = [1, 3, 5, 4, 1, 3][seed % 6]; spikes = []
    for k in range(n):
        side = (k - (n - 1) / 2); h = (.92 if abs(side) < .6 else g.uniform(.42, .7)) * H; lean = side * g.uniform(.15, .24) * W + g.uniform(-.03, .03) * W; w = (g.uniform(.11, .15) if abs(side) < .6 else g.uniform(.07, .11)) * W * (1.25 if n == 1 else 1); spikes.append((abs(side), W / 2 + side * W * .1, lean, h, w))
    for _, x, lean, h, w in sorted(spikes, reverse=True):
        base, tip, sh = H - 6 * s, H - h, H - h * g.uniform(.72, .8); X = lambda f: x + lean * f; lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay); fsh = (base - sh) / (base - tip); m = g.uniform(-.25, .3) * w
        L_, C_, R_ = (X(0) - w, base), (X(0) + m, base + 4 * s), (X(0) + w, base - 2 * s); l, c, r = (X(fsh) - w * .82, sh), (X(fsh) + m, sh + w * .5), (X(fsh) + w * .82, sh - w * .2); t = (X(1), tip)
        for p, col in (((L_, C_, c, l), (112, 190, 238, 226)), ((C_, R_, r, c), (38, 98, 176, 236)), ((l, c, t), (206, 243, 255, 240)), ((c, r, t), (84, 156, 220, 240))): d.polygon(p, fill=col)
        a = np.asarray(lay).astype(np.float32); yy, xx = np.mgrid[0:H, 0:W]; v = (base - yy) / (base - tip); tex = cv2.GaussianBlur(g.normal(0, 1, (H, W)).astype(np.float32), (0, 0), sigmaX=2, sigmaY=34); tex /= tex.std(); a[..., :3] += (tex * 15)[..., None]
        a[..., :3] = a[..., :3] * (.74 + .42 * np.clip(v, 0, 1))[..., None] + 26 * np.clip(v - .5, 0, 1)[..., None]; a[..., 3] *= np.clip(.62 + .5 * v, 0, 1); lay = Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA'); d = ImageDraw.Draw(lay)
        for p, q, al, wd in ((L_, l, 150, 3), (l, t, 235, 4), (c, t, 255, 5), (C_, c, 190, 4), (r, t, 130, 3), (l, c, 170, 3), (c, r, 120, 2)): d.line((*p, *q), fill=(236, 252, 255, al), width=wd)
        for _ in range(3): f = g.uniform(.15, .7); a0 = X(f) + g.uniform(-.5, .3) * w; y0 = base - f * (base - tip); d.line((a0, y0, a0 + g.uniform(-.2, .4) * w, y0 - g.uniform(.04, .1) * H), fill=(255, 255, 255, 90), width=3)
        im.alpha_composite(lay)
    return im
def shard(seed):
    g = np.random.default_rng(seed + 90); s = 4; im = Image.new('RGBA', (32 * s, 32 * s)); d = ImageDraw.Draw(im); a = np.sort(g.uniform(0, 6.28, 5)); p = [(64 + math.cos(t) * g.uniform(22, 56), 64 + math.sin(t) * g.uniform(22, 56)) for t in a]; c = (64 + g.uniform(-10, 10), 64 + g.uniform(-10, 10))
    for i in range(5): k = g.uniform(.45, 1); d.polygon((p[i], p[(i + 1) % 5], c), fill=(int(70 + 150 * k), int(140 + 110 * k), int(205 + 50 * k), 238)); d.line((*p[i], *c), fill=(240, 253, 255, 190), width=3)
    return im
# ---- 6) şimşek, soldan sağa
LW, LH = 384, 96
def bolt(seed):
    g = np.random.default_rng(seed + 40); s = 2; core = Image.new('L', (LW * s, LH * s)); thin = Image.new('L', core.size)
    def path(a, b, rough):
        pts = [a, b]
        while len(pts) < 70:
            q = [pts[0]]
            for p0, p1 in zip(pts, pts[1:]): dx, dy = p1[0] - p0[0], p1[1] - p0[1]; k = g.normal(0, rough); q += [((p0[0] + p1[0]) / 2 - dy * k, (p0[1] + p1[1]) / 2 + dx * k), p1]
            pts = q
        return pts
    def draw(im, pts, w0, w1, v):
        d = ImageDraw.Draw(im); n = len(pts)
        for i in range(n - 1): w = w0 + (w1 - w0) * i / n; d.line((*pts[i], *pts[i + 1]), fill=v, width=max(1, round(w))); d.ellipse((pts[i][0] - w / 2, pts[i][1] - w / 2, pts[i][0] + w / 2, pts[i][1] + w / 2), fill=v)
    main = path((0, LH), (LW * s, LH), .13); top = max(abs(y - LH) for _, y in main); main = [(x, LH + (y - LH) * min(1, 58 / top)) for x, y in main]; draw(core, main, 9, 6, 255)
    for _ in range(6): i = g.integers(6, len(main) - 14); x, y = main[i]; L = g.uniform(60, 150); a = g.choice([-1, 1]) * g.uniform(.35, .8); draw(thin, path((x, y), (min(x + L * math.cos(a), LW * s - 4), np.clip(y + L * math.sin(a), 6, LH * s - 6)), .16), 4, 1, 220)
    c, t = [np.asarray(q).astype(np.float32) / 255 for q in (core, thin)]; m = np.maximum(c, t * .85); hot = cv2.GaussianBlur(m, (0, 0), 1.1); mid = cv2.GaussianBlur(m, (0, 0), 5) * 2.4; far = cv2.GaussianBlur(m, (0, 0), 17) * 2.6; far *= edge(LH * s, LW * s, 26) * .9 + .1 * edge(LH * s, LW * s, 6)
    a = np.clip(hot + mid * .75 + far * .42, 0, 1); rgb = (np.array([255, 252, 255]) * hot[..., None] + np.array([196, 150, 255]) * (mid * .75)[..., None] + np.array([112, 60, 236]) * (far * .42)[..., None]) / np.maximum(hot + mid * .75 + far * .42, 1e-3)[..., None]
    return np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)
# ---- 7) pençe, kılıç, diş izi; halkalar
def slash(kind):
    n = 512; y, x = np.mgrid[0:n, 0:n].astype(np.float32); y -= n / 2; x -= n / 2; out = np.zeros((n, n), np.float32); br = noise(n, n, 5, 3 + kind) * .16
    if kind == 0:      # kılıç: hilal
        r = np.hypot(x + 60, y); a = np.arctan2(y, x + 60); w = 46 * np.clip(1 - (np.abs(a) / 1.15) ** 2, 0, 1); d = (228 - r) / np.maximum(w, 1); out = np.where((d > -.06) & (d < 1), np.clip((d + .06) * 12, 0, 1) * np.clip(1 - d, 0, 1) ** 1.3, 0) * (np.abs(a) < 1.15)
    elif kind == 1:    # pençe: üç yarık
        for k in (-1, 0, 1): c = k * 92 + 26 * np.sin(y / 170); w = (15 - abs(k) * 3) * np.clip(1 - (y / (222 - abs(k) * 26)) ** 2, 0, 1); d = np.abs(x + y * .28 - c) / np.maximum(w, .5); out = np.maximum(out, np.clip(1.25 - d, 0, 1))
    else:              # ısırık: karşılıklı dişler
        for s in (-1, 1):
            for k in range(-3, 4): h = 96 - abs(k) * 12; c = k * 50; top = s * (120 - 5 * k * k); f = (top - y) * s / h; w = 20 * np.clip(1 - f, 0, 1); out = np.maximum(out, np.where((f > 0) & (f < 1), np.clip((w - np.abs(x - c)) / 5, 0, 1), 0))
    m = np.clip(out + br * (out > .02), 0, 1); soft = cv2.GaussianBlur(m, (0, 0), 9) * .55; a = np.clip(m + soft, 0, 1); rgb = np.stack([np.full_like(m, 255), 214 + 40 * m, 150 + 100 * m], -1); return np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)
def rune():
    n = 1024; im = Image.new('L', (n, n)); d = ImageDraw.Draw(im); c = n / 2; e = lambda r, w, v=255: d.ellipse((c - r, c - r, c + r, c + r), outline=v, width=w)
    e(498, 7); e(478, 3, 170); e(392, 4, 220); e(268, 5); e(250, 2, 150)
    g = np.random.default_rng(5)
    for k in range(24):  # uydurma işaretler
        a = k * math.pi / 12; p = lambda u, r: (c + (435 + r) * math.cos(a) - u * math.sin(a), c + (435 + r) * math.sin(a) + u * math.cos(a)); d.line((*p(0, -24), *p(0, 24)), fill=235, width=6)
        for _ in range(3): u, r0, r1 = g.choice([-20, 20]), g.integers(-22, 22), g.integers(-22, 22); d.line((*p(0, int(r0)), *p(int(u), int(r1))), fill=235, width=5)
    for q in (0, math.pi / 7):
        P = [(c + 388 * math.cos(q + k * 6 * math.pi / 7), c + 388 * math.sin(q + k * 6 * math.pi / 7)) for k in range(8)]; d.line([v for p in P for v in p], fill=150 if q else 215, width=4)
    for k in range(7): a = k * 2 * math.pi / 7; x, y = c + 330 * math.cos(a), c + 330 * math.sin(a); d.ellipse((x - 26, y - 26, x + 26, y + 26), outline=230, width=4, fill=30)
    m = np.asarray(im).astype(np.float32) / 255; a = np.clip(m + cv2.GaussianBlur(m, (0, 0), 8) * .9, 0, 1); return np.dstack([np.full((n, n, 3), 255, np.uint8), (a * 255).astype(np.uint8)])
def wave():  # toz ve ışık halkası
    n = 512; y, x = np.mgrid[0:n, 0:n].astype(np.float32); r = np.hypot(x - 256, y - 256); a = np.arctan2(y - 256, x - 256); w = noise(n, n, 30, 71) * 5 + noise(n, n, 9, 72) * 1.5; d = r - 218 - w; dn = np.maximum(-d, 0); m = (np.where(d > 0, np.exp(-(d / 7) ** 2), np.exp(-(dn / 15) ** 1.2) * .85 + np.exp(-(dn / 60) ** 1.4) * .3)) * np.clip(.82 + .16 * noise(n, n, 26, 73), 0, 1); return np.dstack([np.full((n, n, 3), 255, np.uint8), (np.clip(m, 0, 1) * 255).astype(np.uint8)])
def star():
    n = 384; y, x = np.mgrid[0:n, 0:n].astype(np.float32); x -= 192; y -= 192; r = np.hypot(x, y); a = np.arctan2(y, x); g = np.random.default_rng(8); ray = np.zeros_like(r)
    for _ in range(17): t, L, w = g.uniform(-math.pi, math.pi), g.uniform(70, 185), g.uniform(.03, .075); q = np.abs((a - t + math.pi) % (2 * math.pi) - math.pi) / w; ray = np.maximum(ray, np.clip(1 - q, 0, 1) * np.clip(1 - r / L, 0, 1) ** .8)
    m = np.clip(ray * 1.2 + np.exp(-(r / 30) ** 2) * 1.3 + np.exp(-(r / 74) ** 2) * .4, 0, 1); return np.dstack([np.full((n, n, 3), 255, np.uint8), (m * 255).astype(np.uint8)])
def rock():
    n = 256; y, x = np.mgrid[0:n, 0:n].astype(np.float32); x = (x - 128) / 104; y = (y - 128) / 104; a = np.arctan2(y, x); r = np.hypot(x, y) / (1 + .1 * np.sin(a * 5 + 1) + .07 * np.sin(a * 11)); z = np.sqrt(np.clip(1 - r * r, 0, 1)); nz = noise(n, n, 18, 4) * .2 + noise(n, n, 6, 5) * .1; lit = np.clip(.3 + .7 * (z * .5 - x * .45 - y * .5) + nz * .7, .06, 1); crack = np.exp(-(noise(n, n, 26, 9) / .1) ** 2) * (r < .97)
    rgb = np.stack([lit * 96, lit * 70, lit * 60], -1) + crack[..., None] * np.array([255, 120, 24]); return np.dstack([rgb, (np.clip((1 - r) * 30, 0, 1)) * 255]).clip(0, 255).astype(np.uint8)
def clouds():
    n = 256; m = np.zeros((n, n), np.float32)
    for s, k in ((4, 1), (8, .55), (16, .28)): q = R.normal(0, 1, (s, s)).astype(np.float32); q = np.tile(q, (3, 3)); m += k * cv2.resize(q, (3 * n, 3 * n), interpolation=cv2.INTER_CUBIC)[n:2 * n, n:2 * n]
    m = np.clip((m - .1) * .9, 0, 1); return np.dstack([np.zeros((n, n, 3), np.uint8), (m * 255).astype(np.uint8)])
hot = Image.new('RGBA', (1536, 1200))
for r, (sd, wd) in enumerate(((1, 20), (2, 28))):
    for i, f in enumerate(flame(sd, wd)): put(hot, f, i * 96, r * 144, 96, 144)
for r in range(2):
    for i, f in enumerate(boom(3 + r * 5, .75)): put(hot, f, i % 9 * 170, 288 + r * 2 * 170 + i // 9 * 170, 170, 170)
for i, f in enumerate(ball()): put(hot, f, i % 8 * 176, 968 + i // 8 * 88, 176, 88)
cold = Image.new('RGBA', (1536, 1136))
for r in range(2):
    for i, f in enumerate(puff(21 + r)): put(cold, f, i * 128, r * 128, 128, 128)
for i in range(6): put(cold, ice(i), i * 96, 256, 96, 176)
for i in range(8): put(cold, shard(i), 576 + i * 48, 256, 48, 48)
for i in range(3): put(cold, slash(i), 576 + i * 128, 304, 128, 128)
put(cold, rock(), 960, 304, 128, 128); put(cold, star(), 1088, 256, 176, 176); put(cold, wave(), 1280, 256, 256, 256)
for i in range(8): put(cold, bolt(i), i % 2 * 384, 432 + i // 2 * 96, 384, 96)
put(cold, rune(), 768, 512, 512, 512); put(cold, clouds(), 1280, 512, 256, 256)
hot.save(f'{ART}/fxfire.webp', quality=84, method=6, alpha_quality=88); cold.save(f'{ART}/fxcold.webp', quality=86, method=6, alpha_quality=90)
