# Arayüz dokuları: yıpranmış kara deri, is gibi dağılan kızıl, içe çökük yuvalar. python3 terrain/kara.py
# Gereken paketler: numpy, scipy, pillow. Çıktı art/kara altına yazılır, 2x çözünürlüktedir.
import colorsys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
R = np.random.default_rng(41)
def noise(h, w, s):
    n = G(R.normal(size=(h, w)), s, mode='wrap'); return n / (n.std() + 1e-9)
def cloud(h, w, s, oct=4):
    o = 0; a = 1; t = 0
    for i in range(oct): o = o + noise(h, w, max(.6, s / 2 ** i)) * a; t += a * a; a *= .55
    return o / np.sqrt(t)
def save(rgb, a, f):
    im = np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 1) * 255]).astype('uint8')
    Image.fromarray(im).save('art/kara/' + f + '.webp', quality=88, method=6); return im
def looks(rgb, a, f):
    save(rgb, a, f)
    c = np.clip(rgb, 0, 255); L = (c * [.3, .59, .11]).sum(2, keepdims=True); red = np.clip((c[..., :1] - c[..., 1:2]) / 60, 0, 1)
    for name, tint in (('raven', (1.55, .92, .42)), ('slate', (.62, 1.0, 1.75)), ('blend', (1.12, 1.0, .92))):
        save(c * (1 - red) + (L * 1.55 * np.array(tint)) * red, a, f + '-' + name)
def frame(name, P, b, rough, margin, level, alpha, rim):
    # Gürültü P aralığıyla yinelenir. Bu sayede kenar ve orta parçalar dikişsiz döşenir.
    n = P + 2 * b; ix = (np.arange(n) - b) % P; T = lambda q: q[np.ix_(ix, ix)]
    y, x = np.mgrid[0:n, 0:n]; d = np.minimum.reduce([x, y, n - 1 - x, n - 1 - y]).astype(float)
    e = d - margin + T(cloud(P, P, 15, 5)) * rough + T(cloud(P, P, 2.2, 2)) * rough * .42
    s = np.zeros((P, P))
    for _ in range(int(P * P / 5200)):
        px, py, an, l, v = R.uniform(0, P), R.uniform(0, P), R.normal(-.5, .5), R.uniform(15, 120), R.uniform(-1, 1)
        for t in np.arange(0, l, .6): s[int(py + np.sin(an) * t) % P, int(px + np.cos(an) * t + np.sin(t * .06) * 2) % P] += v * np.sin(np.pi * t / l)
    L = level + T(cloud(P, P, 56, 5)) * 3.4 + T(cloud(P, P, 9, 3)) * 1.6 + T(noise(P, P, .8)) * 1.7 + T(G(s, .7, mode='wrap')) * 12
    L = L * (.66 + .34 * np.clip(d / (b * .95), 0, 1))
    rgb = np.dstack([L * 1.1, L * .95, L * .86])
    r1 = np.exp(-((e - 5) / 1.5) ** 2) * np.clip(.42 + T(cloud(P, P, 24, 4)) * .5, 0, 1) * rim
    rgb += r1[..., None] * np.array([104, 74, 50]); rgb *= (1 - .75 * np.exp(-((e - 10.5) / 3.1) ** 2))[..., None]
    r2 = np.exp(-((e - 15) / 1.1) ** 2) * np.clip(.25 + T(cloud(P, P, 20, 3)) * .4, 0, 1) * rim
    rgb += r2[..., None] * np.array([52, 38, 28]); save(rgb, np.clip(e / 2.4 + .5, 0, 1) * alpha, name)
frame('panel', 512, 80, 2.5, 12, 17, .955, 1)
frame('thin', 256, 32, 1.25, 5, 14, .9, .8)
def brush(w, h, f, col, base, rim=1, alt=True):
    w *= 2; h *= 2; y, x = np.mgrid[0:h, 0:w]; d = np.minimum.reduce([x, y, w - 1 - x, h - 1 - y]).astype(float)
    e = d - 4 + cloud(h, w, 14, 4) * 1.15; st = G(R.normal(size=(h, w)), (1, 26)); st /= st.std(); c = cloud(h, w, 22, 4)
    k = np.clip(.72 + st * .16 + c * .15 + noise(h, w, 1) * .07, 0, 1.6) * (.6 + .5 * np.exp(-((x - w / 2) / (w * .42)) ** 2)) * (1.12 - .42 * y / h)
    rgb = np.dstack([base[i] + col[i] * k for i in range(3)]) + (np.exp(-((e - 3) / 1.3) ** 2) * np.clip(.55 + c * .4, 0, 1) * rim)[..., None] * np.array([66, 42, 30])
    (looks if alt else save)(rgb, np.clip(e / 2 + .5, 0, 1), f)
brush(236, 46, 'btn', (50, 11, 8), (11, 7, 6)); brush(236, 46, 'btnh', (86, 18, 12), (16, 8, 7), 1.4)
brush(120, 40, 'small', (58, 40, 29), (25, 19, 16), 1.3, False); brush(120, 40, 'smallh', (92, 62, 42), (30, 22, 18), 1.8, False)
def smear(w, h, f, p, gain):
    w *= 2; h *= 2; y, x = np.mgrid[0:h, 0:w]; u = x / w; v = y / h; st = G(R.normal(size=(h, w)), (2.2, 60)); st /= st.std()
    a = np.clip(np.sin(np.pi * u) ** .55 * np.exp(-((v - p) / .36) ** 2) * (.8 + st * .22) + cloud(h, w, 14, 3) * .04, 0, 1)
    a *= np.clip(np.minimum(u, 1 - u) * 14, 0, 1) * np.clip(np.minimum(v, 1 - v) * 8, 0, 1); o = np.ones((h, w))
    looks(np.dstack([o * 96, o * 18, o * 11]), a * gain, f)
smear(250, 64, 'row', .5, .74); smear(120, 40, 'tab', .86, .8)
w, h = 1100, 200; y, x = np.mgrid[0:h, 0:w]; u = (x - w / 2) / (w * .5)
a = np.exp(-(u * 1.35 + cloud(h, w, 70, 4) * .12) ** 2 * 1.5) * np.exp(-np.clip((y - 46) / 62 + cloud(h, w, 34, 5) * .24, 0, 9) ** 2) * np.clip(.9 + cloud(h, w, 9, 3) * .17, 0, 1.4)
a *= np.clip((h - y) / 50, 0, 1) * np.clip(np.minimum(x, w - x) / 60, 0, 1); o = np.ones((h, w)); looks(np.dstack([o * 118, o * 20, o * 14]), a * .6, 'smoke')
def slot(f, tint, n=104):
    y, x = np.mgrid[0:n, 0:n]; d = np.minimum.reduce([x, y, n - 1 - x, n - 1 - y]).astype(float); c = cloud(n, n, 12, 4); g = noise(n, n, .8)
    L = 11 + c * 2 + g * 1.5; t = np.clip(1 - np.hypot(x - n / 2, y - n / 2) / (n * .6), 0, 1) ** 1.2
    rgb = np.dstack([L * 1.05 + tint[0] * t, L * .97 + tint[1] * t, L * .9 + tint[2] * t]) * (.45 + .55 * np.clip(d / 16, 0, 1))[..., None]
    for i, v in enumerate((63, 54, 45)): rgb[..., i] = np.where(d < 4, v * (1 + .32 * c) * np.where((y < 4) | (x < 4), .62, 1.25) * np.clip(d + 1, 0, 2) / 2, rgb[..., i])
    rgb[(d >= 4) & (d < 6)] *= .25; save(rgb, np.ones((n, n)), f)
slot('slot', (0, 0, 0)); slot('slotr', (92, 16, 12)); slot('slotb', (12, 38, 86))
w, h = 960, 10; y, x = np.mgrid[0:h, 0:w]; u = abs(x - w / 2) / (w / 2)
a = np.exp(-(y - 5 + cloud(h, w, 8, 2) * .5) ** 2) * np.clip(1 - u ** 2, 0, 1) * np.clip(.75 + cloud(h, w, 10, 3) * .35, 0, 1); save(np.dstack([a * 0 + 128, a * 0 + 74, a * 0 + 50]), a, 'line')
def liquid(f, col):
    w, h = 720, 40; y, x = np.mgrid[0:h, 0:w]; st = G(R.normal(size=(h, w)), (1.3, 42), mode='wrap'); st /= st.std(); v = y / h
    k = (.62 + .5 * np.exp(-((v - .3) / .2) ** 2) - .34 * np.clip((v - .55) / .45, 0, 1)) * (1 + st * .13 + cloud(h, w, 18, 4) * .12)
    save(np.dstack([c * k for c in col]), np.ones((h, w)), f)
liquid('hp', (158, 32, 24)); liquid('mp', (28, 78, 156)); liquid('xp', (150, 104, 44)); liquid('elite', (112, 62, 150))
