# Yaratıkların yürüyüş karelerini tek pozdan üretir → art/walk0..3.webp. python3 terrain/gait.py [önizleme klasörü]
# L: bacak (kalça, diz, ayak), A: tek parça sallanan kol, W: kanat, F: dalgalanan yumuşak bölge. Ölçüler 248 piksellik karededir.
import sys, os, math, numpy as np, cv2
from PIL import Image
S, OUT, N = 248, 200, 12
STRIDE, LIFT = 1.45, 1.2
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
L = lambda ph, j, r, a=1, h=1, back=0: dict(k='L', ph=ph, j=j, r=r, a=a, h=h, back=back)
A = lambda ph, j, r, deg, back=0: dict(k='A', ph=ph, j=j, r=r, deg=deg, back=back)
W = lambda piv, poly, up=16, sq=.3, ph=0, back=1: dict(k='W', piv=piv, poly=poly, up=up, sq=sq, ph=ph, back=back)
F = lambda c, r, amp, ph=0, wave=(0, 0), cyc=1: dict(k='F', c=c, r=r, amp=amp, ph=ph, wave=wave, cyc=cyc)
# (ad, adım genişliği, adım yüksekliği, gövde iniş çıkışı, gövde yalpası derece, parçalar)
RIG = {
 0: ('wolf', 25, 15, 3.2, 1.7, [L(0, [(142,106),(160,146),(118,212)], [23,15,18]), L(.5, [(92,160),(72,188),(48,212)], [15,13,17], .8, .8, 1), L(.5, [(176,86),(188,128),(200,160)], [21,13,15], .9, .8), L(0, [(130,146),(120,164),(112,178)], [11,9,11], .6, .5, 1), F((70,140), (55,55), (1,4), .1), F((215,105), (34,42), (4,7), .3, (.006,0))]),
 1: ('stag', 25, 16, 3, 1.3, [L(0, [(128,130),(113,168),(104,230)], [16,11,13]), L(.5, [(96,150),(93,176),(94,204)], [13,9,10], .8, .8, 1), L(.5, [(192,104),(203,142),(217,184)], [20,11,11]), L(0, [(166,120),(160,150),(148,182)], [13,9,11], .8, .8, 1), F((60,90), (70,85), (1,4), .15)]),
 2: ('crab', 15, 11, 2.2, 1.2, [L(0, [(178,98),(212,92),(234,142)], [9,9,9]), L(.5, [(180,116),(214,126),(224,196)], [9,10,9]), L(0, [(176,128),(199,150),(184,226)], [10,11,9]), L(.5, [(72,88),(34,98),(8,146)], [9,10,8], 1, 1, 1), L(0, [(92,58),(62,60),(38,82)], [8,9,8], .8, .8, 1), F((50,175), (42,50), (2,4), 0), F((130,190), (48,48), (2,4), .5)]),
 3: ('boar', 22, 12, 3.4, 1.6, [L(0, [(150,140),(143,190),(132,226)], [30,21,17]), L(.5, [(62,196),(56,212),(48,226)], [15,14,14], .7, .7, 1), L(.5, [(200,100),(209,142),(213,178)], [22,14,13]), F((75,150), (60,65), (1,4.500), .1)]),
 4: ('straw', 21, 13, 3, 1.6, [L(0, [(130,128),(117,168),(104,224)], [21,16,25]), L(.5, [(168,160),(182,188),(198,202)], [16,12,14], .9, .8, 1), A(.5, [(116,86),(92,125),(60,128),(20,160),(32,212)], [13,13,11,11,11], 8), A(0, [(176,48),(204,76),(224,134)], [13,12,17], 8), F((160,175), (42,48), (4,1.500), .2, (0,.004)), F((108,35), (30,30), (2,1), .25)]),
 5: ('rat', 21, 11, 3.2, 1.9, [L(0, [(112,138),(106,170),(90,208)], [20,14,15]), L(.5, [(180,108),(182,140),(172,162)], [21,13,13], .9), F((60,150), (45,48), (1,4), .1), F((200,165), (55,65), (7,5), .2, (.006,.004))]),
 6: ('spider', 17, 15, 2.6, 1.2, [L(0, [(100,106),(68,108),(28,222)], [10,11,9]), L(.5, [(96,86),(62,72),(14,166)], [9,11,9], 1, 1, 1), L(0, [(102,70),(80,52),(46,106)], [8,10,8], .8, .8, 1), L(.5, [(140,104),(154,110),(172,230)], [10,12,9]), L(0, [(160,86),(182,82),(234,192)], [10,12,9]), L(.5, [(176,62),(206,60),(228,120)], [9,10,8], .8, .8, 1), L(.5, [(94,126),(84,146),(78,172)], [9,9,8], .6, .6), L(0, [(130,126),(128,150),(122,182)], [9,9,8], .6, .6)]),
 7: ('moth', 0, 0, 5, 1.5, [W((80,116), [(8,12),(42,10),(98,56),(116,82),(106,108),(76,120),(48,108),(16,46)], 20, .34), W((92,126), [(92,118),(168,16),(240,10),(242,44),(206,120),(140,127),(98,134)], -20, .34), W((94,138), [(94,134),(200,118),(240,134),(234,194),(190,216),(146,218),(104,164)], -15, .26, .06), F((75,185), (40,35), (2,3), .4)]),
 8: ('mantis', 20, 14, 2.6, 1.3, [L(0, [(98,152),(62,134),(28,220)], [6,8,9]), L(.5, [(156,154),(200,82),(236,202)], [8,8,9]), L(0, [(178,138),(192,165),(226,232)], [6,7,9], 1, .8), L(.5, [(134,124),(136,150),(140,182)], [5,6,6], .7, .7, 1), F((50,125), (45,70), (3,4), 0), F((105,180), (30,60), (3,4), .5), F((78,55), (34,40), (2,3), .2)]),
 9: ('bat', 0, 0, 6, 1.5, [W((90,116), [(0,26),(82,20),(84,78),(100,112),(62,122),(28,160),(0,86)], 22, .36), W((116,126), [(112,128),(128,34),(214,0),(248,18),(242,84),(222,134),(186,170),(142,170)], -22, .36), F((110,205), (45,34), (3,4), .4)]),
 10: ('gnoll', 23, 13, 3.4, 1.7, [L(0, [(116,122),(97,156),(90,216)], [20,15,25]), L(.5, [(166,124),(181,166),(206,212)], [19,14,19], .9, .8, 1), A(.5, [(96,84),(78,140),(50,170),(22,204)], [15,14,19,27], 7), A(0, [(182,60),(201,96),(201,140)], [15,14,17], 9), F((145,175), (26,42), (4,1), .2, (0,.004)), F((85,45), (45,45), (1,3), .1)]),
 11: ('bear', 20, 11, 3.6, 1.7, [L(.25, [(136,146),(141,180),(124,212)], [34,27,27]), L(.75, [(46,156),(40,190),(38,214)], [27,23,23], .9, .9, 1), L(0, [(204,112),(216,152),(215,178)], [28,19,19]), F((75,110), (60,60), (1,4), .1)]),
 12: ('alpha', 25, 15, 3.6, 1.7, [L(0, [(132,116),(126,164),(98,226)], [24,17,19]), L(.5, [(76,168),(62,190),(48,212)], [15,13,17], .8, .8, 1), L(.5, [(186,88),(195,132),(207,180)], [23,14,14]), F((70,125), (55,60), (1,4), .1), F((225,100), (30,60), (5,6), .3, (.005,.003))]),
 13: ('scarab', 16, 10, 2, 1.2, [L(0, [(142,138),(156,164),(126,230)], [14,12,10]), L(.5, [(184,124),(200,150),(225,206)], [13,11,9]), L(0, [(206,114),(226,122),(238,152)], [8,8,8], .8), L(.5, [(46,150),(22,180),(25,212)], [10,10,9]), L(0, [(60,92),(50,108),(46,124)], [8,8,8], .6, .6, 1), F((60,110), (50,60), (1,3), .1)]),
 14: ('cobra', 0, 0, 0, 0, [F((105,70), (75,95), (12,5), 0, (0,.003)), F((110,195), (120,52), (9,3), .1, (.008,0)), F((205,130), (45,50), (7,6), .4, (.008,.004))]),
 15: ('vulture', 0, 0, 6, 1.5, [W((112,76), [(0,18),(28,2),(78,14),(128,62),(98,82),(72,96),(40,126),(12,136)], 18, .32), W((124,88), [(118,88),(134,18),(182,4),(238,54),(248,132),(218,224),(188,132),(162,96)], -20, .34), F((55,140), (42,38), (2,4), .3), F((95,205), (45,35), (3,4), .45), F((165,190), (50,45), (3,4), .3)]),
 16: ('frog', 0, 0, 0, 0, [L(0, [(152,138),(168,166),(144,214)], [28,23,29], 1, 1), L(0, [(46,128),(28,155),(32,190)], [19,17,23], 1, 1, 1), L(0, [(214,112),(226,150),(226,182)], [19,17,21], 1, 1, 1)]),
 17: ('leech', 0, 0, 0, 0, [F((105,65), (90,85), (13,7), 0, (0,.003)), F((130,190), (110,50), (10,3), .1, (.008,0)), F((205,165), (45,45), (6,5), .4, (.007,.004))]),
 18: ('cap', 19, 13, 3, 1.8, [L(0, [(180,98),(162,145),(142,218)], [16,14,26]), L(.5, [(170,158),(186,186),(198,220)], [13,14,26]), L(.5, [(116,138),(116,165),(110,190)], [14,12,23], .8, .8, 1), A(.5, [(92,112),(56,140),(48,184)], [12,14,25], 9, 1), F((100,50), (90,50), (4,2), .25)]),
 19: ('skeleton', 23, 13, 2.8, 1.7, [L(0, [(118,120),(90,150),(86,224)], [18,14,24]), L(.5, [(168,160),(190,190),(204,220)], [13,12,16], .9, .8, 1), A(.5, [(86,68),(72,125),(45,175),(18,228)], [13,13,10,9], 7), A(0, [(166,58),(185,122)], [14,47], 4), F((140,170), (28,45), (5,1), .2, (0,.004)), F((103,35), (26,28), (2,1), .2)]),
 20: ('gargoyle', 20, 13, 3.4, 1.7, [W((100,70), [(4,74),(36,8),(88,4),(116,58),(82,86),(50,102),(24,184)], 6, .12), W((130,84), [(106,18),(150,2),(236,56),(246,122),(236,200),(194,122),(148,92)], -6, .12, .04), L(0, [(136,116),(152,156),(114,214)], [21,18,26]), L(.5, [(62,126),(58,165),(45,208)], [15,13,24], .9, .9, 1), L(.5, [(170,126),(172,165),(172,206)], [17,16,24], .9, .9), F((78,130), (34,36), (1,4), .1)]),
 21: ('ghost', 0, 0, 0, 0, [F((190,170), (95,95), (8,7), 0, (.008,.005)), F((150,215), (90,55), (7,5), .3, (.008,.004)), F((60,115), (45,40), (3,6), .2), F((95,140), (30,45), (3,5), .6), F((75,45), (45,45), (3,2), .1)]),
 22: ('frost', 19, 13, 3.8, 1.8, [L(0, [(96,142),(88,180),(82,234)], [21,18,28]), L(.5, [(208,170),(214,186),(224,202)], [10,12,14], .7, .6, 1), A(.5, [(62,72),(46,130),(35,190)], [22,23,29], 7, 1), A(0, [(166,72),(200,130),(186,205)], [30,31,36], 7), F((75,65), (45,50), (1,3), .1), F((140,165), (28,35), (4,1), .2)]),
 23: ('owl', 0, 0, 6, 1.5, [W((116,84), [(0,62),(14,2),(62,8),(118,50),(124,86),(92,98),(60,120),(20,84)], 18, .32), W((122,104), [(116,88),(148,40),(240,0),(244,54),(214,136),(170,144),(128,118)], -20, .34), F((80,210), (55,32), (3,4), .4), F((170,185), (45,30), (3,4), .3)]),
 24: ('ram', 23, 14, 3, 1.4, [L(0, [(130,138),(116,166),(100,224)], [18,13,16]), L(.5, [(82,152),(78,175),(68,195)], [12,11,15], .8, .8, 1), L(.5, [(212,116),(219,150),(217,182)], [17,12,12]), L(0, [(180,138),(172,165),(158,186)], [12,11,14], .8, .8, 1), F((80,90), (75,65), (1,4), .15)]),
 25: ('scorpion', 15, 11, 2.2, 1.2, [L(0, [(174,104),(204,88),(236,136)], [8,9,8]), L(.5, [(168,114),(206,104),(220,172)], [8,9,8]), L(0, [(158,124),(186,140),(184,186)], [8,9,8]), L(.5, [(92,108),(70,88),(44,120)], [8,10,8], 1, 1, 1), F((145,40), (65,55), (5,4), 0, (.002,.004)), F((40,170), (45,50), (2,4), .1), F((120,190), (60,45), (2,4), .6)]),
 26: ('salamander', 23, 11, 2.2, 1.8, [L(0, [(142,132),(153,162),(125,210)], [19,15,22]), L(.5, [(78,170),(66,184),(55,200)], [11,11,20], .8, .7, 1), L(.5, [(182,102),(202,130),(212,148)], [19,14,20], .9, .8), F((40,155), (45,45), (3,3), .1), F((165,45), (90,45), (6,6), .3, (.006,.002))]),
 27: ('imp', 22, 14, 3.4, 2, [W((102,58), [(4,84),(40,2),(80,0),(108,48),(72,62),(26,150)], 8, .16), W((134,58), [(128,56),(142,0),(214,14),(246,58),(236,164),(204,98),(164,62)], -8, .16, .04), L(0, [(166,122),(189,162),(206,216)], [17,13,24]), L(.5, [(132,120),(92,150),(118,198)], [14,12,22], .9, .9, 1), A(.5, [(86,92),(66,150),(48,214)], [12,12,20], 9), A(0, [(172,84),(180,106),(150,188)], [14,13,21], 8), F((60,85), (40,45), (1,3), .1)]),
 28: ('axe', 20, 12, 3.6, 1.8, [L(0, [(106,146),(101,186),(92,228)], [18,17,23]), L(.5, [(174,146),(186,186),(200,218)], [17,15,20], .9, .8, 1), F((130,85), (100,80), (3,3), .25), F((150,175), (28,40), (4,1), .2)]),
 29: ('lancer', 22, 12, 2.8, 1.5, [L(0, [(108,126),(92,166),(86,224)], [16,13,19]), L(.5, [(150,140),(152,174),(155,206)], [12,11,11], .9, .8, 1), A(.5, [(96,58),(70,105),(35,170),(8,228)], [11,11,9,12], 5), F((185,160), (55,75), (7,3), .1, (.006,.004)), F((200,60), (50,55), (6,4), .3, (.008,.002))]),
 30: ('eye', 0, 0, 0, 0, [F((110,205), (75,50), (5,5), 0, (.008,.004)), F((30,90), (45,70), (3,5), .2), F((220,90), (45,70), (3,5), .7), F((120,20), (90,35), (4,3), .45)]),
 31: ('emperor', 20, 10, 2.8, 1.3, [L(0, [(98,138),(90,176),(82,228)], [17,15,20]), A(.5, [(80,68),(72,130),(40,180),(6,230)], [12,18,13,9], 4), F((185,165), (75,85), (7,3), .1, (.006,.003)), F((60,205), (30,30), (4,1), .4)]),
}
YY, XX = np.mgrid[0:S, 0:S].astype(np.float32)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def chain(j, r, X=XX, Y=YY):
    """En yakın kemik: uzaklık/yarıçap ve zincir üzerindeki yer (0..n-1)."""
    best = np.full(X.shape, 1e9, np.float32); at = np.zeros(X.shape, np.float32); ds = []
    for i in range(len(j) - 1):
        a, b = np.array(j[i], float), np.array(j[i + 1], float); v = b - a; q = max(1e-6, v @ v)
        t0 = ((X - a[0]) * v[0] + (Y - a[1]) * v[1]) / q; t = np.clip(t0, 0, 1)
        d = np.hypot(X - a[0] - v[0] * t, Y - a[1] - v[1] * t) / (r[i] + (r[i + 1] - r[i]) * t)
        ds.append(d); m = d < best; best[m] = d[m]; at[m] = (i + t)[m]
    return best, at, ds
def sample(img, x, y): return cv2.remap(img, x.astype(np.float32), y.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
def over(dst, src):
    a = np.clip(src[..., 3:4], 0, 1); return src + dst * (1 - a)
def rot(p, c, deg): t = math.radians(deg); s, k = math.sin(t), math.cos(t); x, y = p[0] - c[0], p[1] - c[1]; return (c[0] + x * k - y * s, c[1] + x * s + y * k)
def split(img, parts):
    al = img[..., 3]; lim = [p for p in parts if p['k'] in 'LA']; wings = [p for p in parts if p['k'] == 'W']
    own = np.zeros((len(parts), S, S), np.float32); cut = np.zeros_like(own); dist = [chain(p['j'], p['r']) for p in lim]
    if lim:
        D = np.stack([d[0] for d in dist]); near = np.argmin(D, 0)
        for i, p in enumerate(lim):
            d, at, _ = dist[i]; n = parts.index(p)
            m = cv2.GaussianBlur(((1 - smooth(.92, 1.2, d)) * (near == i)).astype(np.float32), (0, 0), .8) * (al > .02)
            own[n] = m * smooth(0, .16, at); cut[n] = m * smooth(.12, .34, at)
    legcut = cut.max(0) if len(parts) else 0
    for p in wings:
        n = parts.index(p); m = np.zeros((S, S), np.uint8); cv2.fillPoly(m, [np.array(p['poly'], np.int32)], 255)
        m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 1.6) * (1 - legcut); own[n] = m; cut[n] = m * smooth(3, 15, np.hypot(XX - p['piv'][0], YY - p['piv'][1]))
    # Gövdeden kopan kırıntılar en yakın uzva verilir, yerde ya da havada kalmaz.
    for turn in range(2):
        left = al * (1 - cut.max(0)); solid = (left > .06).astype(np.uint8)
        if turn == 0: core = cv2.morphologyEx((left > .3).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
        else: core = solid
        cnt, lab, st, _ = cv2.connectedComponentsWithStats(core)
        if cnt < 2: break
        big = lab == 1 + np.argmax(st[1:, 4])
        if turn == 0: big = cv2.dilate(big.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
        stray = (solid > 0) & ~big
        if turn == 0 and lim: stray &= (D.min(0) < 1.9) & (np.take_along_axis(np.stack([d[1] for d in dist]), near[None], 0)[0] > .45)
        elif turn == 0: continue
        if not stray.any(): continue
        score = np.stack([chain(p['j'], p['r'])[0] if p['k'] in 'LA' else cv2.distanceTransform((own[k] < .5).astype(np.uint8), cv2.DIST_L2, 3) / 12 if p['k'] == 'W' else np.full((S, S), 1e8, np.float32) for k, p in enumerate(parts)])
        who = np.argmin(score, 0)
        for k, p in enumerate(parts):
            if p['k'] == 'F': continue
            q = (stray & (who == k)).astype(np.float32); own[k] = np.maximum(own[k], q); cut[k] = np.maximum(cut[k], q)
    taken = cut.max(0); keep = img * (1 - taken)[..., None]
    layers = [(p, img * own[k][..., None]) for k, p in enumerate(parts) if p['k'] != 'F']
    # Kalçanın altında kalan gövde boş kalmasın. Yalnız gövdenin kendi hattı içinde doldurulur.
    core = cv2.morphologyEx((keep[..., 3] > .5).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    pad = cv2.copyMakeBorder(core, 50, 50, 50, 50, cv2.BORDER_CONSTANT)
    closed = cv2.morphologyEx(pad, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (33, 33)))[50:-50, 50:-50]
    hole = (closed > 0) & (keep[..., 3] < .9) & (al > .5)
    if lim:
        at = np.take_along_axis(np.stack([d[1] for d in dist]), near[None], 0)[0]; hole &= (at < .75) | (D.min(0) > 1.2)
    if hole.any():
        a = keep[..., 3]; w = (a > .9).astype(np.float32); rgb = keep[..., :3] / np.maximum(a, .02)[..., None]
        fill = np.zeros_like(rgb); done = np.zeros((S, S), np.float32)
        for sig in (3, 7, 16):           # en yakın gövde renginden dışa doğru
            wb = cv2.GaussianBlur(w, (0, 0), sig); c = cv2.GaussianBlur(rgb * w[..., None], (0, 0), sig) / np.maximum(wb, 1e-4)[..., None]
            k = np.clip(wb * 6, 0, 1) * (1 - done); fill += c * k[..., None]; done += k
        fill /= np.maximum(done, 1e-3)[..., None]
        rng = np.random.default_rng(3); grain = cv2.GaussianBlur(rng.normal(0, 1, (S, S)).astype(np.float32), (0, 0), 1.2) * .16
        ha = (cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 1) * np.minimum(1, al) * np.clip(done * 2, 0, 1))[..., None]
        keep = over(np.concatenate([np.clip(fill * (.72 + grain[..., None]), 0, 1) * ha, ha], -1), keep)
    return keep, layers
def ik(h, f, l1, l2, side):
    d = np.array(f) - np.array(h); D = min(np.hypot(*d), (l1 + l2) * .998); D = max(D, abs(l1 - l2) + .5)
    a = math.atan2(d[1], d[0]); c = math.acos(max(-1, min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D))))
    k = (h[0] + l1 * math.cos(a + side * c), h[1] + l1 * math.sin(a + side * c)); e = (h[0] + D * math.cos(a), h[1] + D * math.sin(a))
    return k, e
def bone_inverse(q, a0, b0, a1, b1):
    t = math.atan2(b1[1] - a1[1], b1[0] - a1[0]) - math.atan2(b0[1] - a0[1], b0[0] - a0[0]); s, k = math.sin(-t), math.cos(-t)
    x, y = q[0] - a1[0], q[1] - a1[1]; return a0[0] + x * k - y * s, a0[1] + x * s + y * k
def clean(a, share, edge=False):
    cnt, lab, st, _ = cv2.connectedComponentsWithStats((a[..., 3] > .08).astype(np.uint8), connectivity=8); area = max(1, st[1:, 4].sum() if cnt > 1 else 1)
    for k in range(1, cnt):
        x, y, w, h, n = st[k]; rim = x == 0 or y == 0 or x + w >= a.shape[1] or y + h >= a.shape[0]
        if n < area * share and (rim or not edge): a[lab == k] = 0
    return a
def make(i, img):
    name, step, lift, bob, tilt, parts = RIG[i]; step *= STRIDE; lift *= LIFT; g = PAD.get(i, 0)
    body, layers = split(img, parts); soft = [p for p in parts if p['k'] == 'F']; legs = [p for p in parts if p['k'] == 'L']
    pivot = (124, 150); frames = []
    YY, XX = np.mgrid[-g:S + g, -g:S + g].astype(np.float32)
    for n in range(N):
        u = n / N; tau = 2 * math.pi
        dy, deg, sx, sy = -bob * abs(math.sin(tau * u)) + bob * .5, tilt * math.sin(tau * u + .6), 1, 1
        air = 0
        if name == 'frog':
            # Zıplama: çömel, uzan, topla, in. Yükselmeyi oyun verir.
            crouch = max(0, math.cos(tau * u)) if u < .25 or u > .75 else 0; air = math.sin(math.pi * (u - .25) / .5) if .25 <= u <= .75 else 0
            dy = 9 * crouch - 3 * air; sy = 1 - .07 * crouch + .05 * air; sx = 1 + .05 * crouch - .03 * air; deg = 5 * math.sin(tau * (u - .25)) * (air > 0)
        def B(p):
            x, y = rot((pivot[0] + (p[0] - pivot[0]) * sx, 235 + (p[1] - 235) * sy), pivot, deg); return x, y + dy
        ux, uy = rot((XX, YY - dy), pivot, -deg); bx = pivot[0] + (ux - pivot[0]) / sx; by = 235 + (uy - 235) / sy
        ox = np.zeros_like(XX); oy = np.zeros_like(XX)
        for f in soft:
            g = np.exp(-(((bx - f['c'][0]) / f['r'][0]) ** 2 + ((by - f['c'][1]) / f['r'][1]) ** 2) * 1.4)
            th = tau * (f['cyc'] * u - f['ph'] - f['wave'][0] * (bx - f['c'][0]) - f['wave'][1] * (by - f['c'][1]))
            ox += f['amp'][0] * g * np.sin(th); oy += f['amp'][1] * g * np.cos(th)
        out = np.zeros(XX.shape + (4,), np.float32); back, front = [], []
        for p, lay in layers:
            if p['k'] == 'L':
                h, k, e = p['j']; q = (u + p['ph']) % 1
                if name == 'frog': tx, ty = (0 if not air else 7 * air * (1 if e[0] > 100 else -.5), 14 * air)
                elif q < .58: s = q / .58; tx, ty = -step * p['a'] * (1 - 2 * s), 0
                else: s = (q - .58) / .42; tx, ty = step * p['a'] * (1 - 2 * (s * s * (3 - 2 * s))), -lift * p['h'] * math.sin(math.pi * s)
                tx *= .5 if name != 'frog' else 1
                h1 = B(h); foot = (e[0] + tx, e[1] + ty + (.12 * -tx if name != 'frog' else 0))
                l1, l2 = math.dist(h, k), math.dist(k, e); side = 1 if (e[0] - h[0]) * (k[1] - h[1]) - (e[1] - h[1]) * (k[0] - h[0]) > 0 else -1
                k1, e1 = ik(h1, foot, l1, l2, side); _, _, ds = chain([h1, k1, e1], p['r'], XX, YY)
                w = smooth(-.55, .55, ds[0] - ds[1]); s1, s2 = bone_inverse((XX, YY), h, k, h1, k1), bone_inverse((XX, YY), k, e, k1, e1)
                im = sample(lay, s1[0] * (1 - w) + s2[0] * w, s1[1] * (1 - w) + s2[1] * w)
            elif p['k'] == 'A':
                c, d = p['j'][0], p['deg'] * math.sin(tau * (u + p['ph'])); c1 = B(c); x, y = rot((XX, YY), c1, -d - deg); im = sample(lay, x - c1[0] + c[0], y - c1[1] + c[1])
            else:
                c = p['piv']; c1 = B(c); f = math.sin(tau * (u - p['ph'])); d = p['up'] * f; sc = 1 - p['sq'] * (.5 - .5 * f) ; x, y = rot((XX, YY), c1, -d - deg)
                # Kanat ucu kökten biraz geç gelir.
                far = np.hypot(XX - c1[0], YY - c1[1]) / 130; lag = math.cos(tau * (u - p['ph'])) * p['up'] * .16; x, y = rot((x, y), c1, 0) if False else (x + (YY - c1[1]) * math.radians(lag) * far, y - (XX - c1[0]) * math.radians(lag) * far)
                im = sample(lay, x - c1[0] + c[0], (y - c1[1]) / sc + c[1])
            (back if p['back'] else front).append(im)
        for im in back: out = over(out, im * np.array([.93, .93, .93, 1], np.float32) if name not in ('moth', 'bat', 'vulture', 'owl') else im)
        out = over(out, sample(body, bx - ox, by - oy))
        for im in front: out = over(out, im)
        frames.append(np.clip(clean(out, .02 if n < 0 else .004), 0, 1))
    return frames
PAD = {7: 26, 9: 26, 15: 26, 23: 26, 16: 14}
def load(i):
    im = Image.open(f'{ART}/pack{i // 16}.webp').convert('RGBA'); k = i % 16
    a = np.asarray(im.crop((k % 4 * S, k // 4 * S, k % 4 * S + S, k // 4 * S + S)), np.float32) / 255; a = a.copy(); a[..., :3] *= a[..., 3:4]; return clean(a, .025, True)
def image(f, size=OUT):
    a = f[..., 3:4]; rgb = np.where(a > .004, f[..., :3] / np.maximum(a, .004), 0); im = Image.fromarray((np.clip(np.concatenate([rgb, a], -1), 0, 1) * 255).astype(np.uint8), 'RGBA')
    return im.resize((size, size), Image.LANCZOS)
if __name__ == '__main__':
    prev = sys.argv[1] if len(sys.argv) > 1 else None; only = [int(v) for v in sys.argv[2].split(',')] if len(sys.argv) > 2 else range(32)
    for a in range(4):
        sheet = Image.new('RGBA', (N * OUT, 8 * OUT))
        for r in range(8):
            i = a * 8 + r
            if i not in only: continue
            fr = make(i, load(i))
            for n, f in enumerate(fr): sheet.paste(image(f), (n * OUT, r * OUT))
            if prev:
                o = Image.new('RGB', (6 * 240, 240), '#66734f')
                for q in range(6): t = image(fr[q * 2], 240); o.paste(t, (q * 240, 0), t)
                o.save(f'{prev}/r{i:02d}.png')
        if not prev or len(sys.argv) < 3: sheet.save(f'{ART}/walk{a}.webp', quality=82, method=6, alpha_quality=85)
