# Altı zırh setinin (30 parça) simgeleri. Bütün parçalar burada formülle modellenir, Cycles ile çizilir.
# Kullanım: pip install bpy; python terrain/armor.py [çıktı klasörü] [satır,sütun ...]   → art/armor.webp (6×5, 256 px)
# Sütunlar: Keten, İpek, Gölge (Paper Mage) · Çırak, Bilge, Başbüyücü (Normal Mage). Satırlar: baş, gövde, bacak, el, ayak.
import bpy, sys, os, random
from math import *
from mathutils import Vector as V, Matrix, noise
PI2 = 2*pi
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/armor'
os.makedirs(OUT, exist_ok=True)
n1 = lambda x, y=0, z=0: noise.noise(V((x, y, z)))

# ---------- malzemeler
def mat(name, col, rough=.7, metal=0, bump=.25, scale=30, edge=None, dirt=.55, weave=False, emit=None, sheen=0, vary=.35):
    m = bpy.data.materials.new(name); m.use_nodes = True
    t = m.node_tree; N = t.nodes; L = t.links; b = N['Principled BSDF']
    co = N.new('ShaderNodeTexCoord').outputs['Object']
    def noi(s, d=6, r=.6):
        k = N.new('ShaderNodeTexNoise'); k.inputs['Scale'].default_value = s; k.inputs['Detail'].default_value = d; k.inputs['Roughness'].default_value = r
        L.new(co, k.inputs['Vector']); return k.outputs['Fac']
    def ramp(f, a, b_, ca, cb):
        r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = a; r.color_ramp.elements[1].position = b_
        r.color_ramp.elements[0].color = (*ca, 1); r.color_ramp.elements[1].color = (*cb, 1); L.new(f, r.inputs[0]); return r.outputs[0]
    def mix(f, a, c, mode='MIX'):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode
        if isinstance(f, float): x.inputs[0].default_value = f
        else: L.new(f, x.inputs[0])
        L.new(a, x.inputs[6])
        if isinstance(c, tuple): x.inputs[7].default_value = (*c, 1)
        else: L.new(c, x.inputs[7])
        return x.outputs[2]
    dark = tuple(c*(1-vary)*.75 for c in col); lite = tuple(min(1, c*(1+vary)) for c in col)
    c = ramp(noi(4.5), .32, .68, dark, lite)
    pt = N.new('ShaderNodeNewGeometry').outputs['Pointiness']
    c = mix(ramp(pt, .40, .50, (dirt,)*3, (0, 0, 0)), c, tuple(x*.18 for x in col))
    if edge: c = mix(ramp(pt, .515, .60, (0, 0, 0), (.9,)*3), c, edge)
    L.new(c, b.inputs['Base Color'])
    # Kir ve aşınma: iri lekeler hem rengi hem parlaklığı bozar, hiçbir yüzey vitrin gibi parlamaz.
    if dirt:
        g = ramp(noi(2.6, 9, .72), .36, .64, (0, 0, 0), (1, 1, 1)); c = mix(ramp(noi(7, 8, .75), .5, .72, (0, 0, 0), (.75,)*3), c, tuple(x*.28+.004 for x in col)); L.new(c, b.inputs['Base Color'])
        q = N.new('ShaderNodeMapRange'); q.inputs[3].default_value = min(1, rough+(.34 if metal else .2)); q.inputs[4].default_value = rough+(.1 if metal else 0); L.new(g, q.inputs[0]); L.new(q.outputs[0], b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if sheen: b.inputs['Sheen Weight'].default_value = sheen
    bm = N.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = bump; bm.inputs['Distance'].default_value = .02
    if weave:
        w = N.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 26; w.inputs['Distortion'].default_value = 2.5; w.bands_direction = 'Z'
        L.new(co, w.inputs['Vector']); L.new(mix(.5, w.outputs['Color'], noi(60)), bm.inputs['Height'])
    else: L.new(noi(scale), bm.inputs['Height'])
    L.new(bm.outputs[0], b.inputs['Normal'])
    if emit: b.inputs['Emission Color'].default_value = (*emit[:3], 1); b.inputs['Emission Strength'].default_value = emit[3]
    return m

# ---------- geometri
OBJ = []
def mesh(name, vs, fs, m, solid=0, sub=1, bevel=0, offset=0):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in vs], [], fs); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    if solid: s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = solid; s.offset = offset
    if bevel: s = o.modifiers.new('b', 'BEVEL'); s.width = bevel; s.segments = 2
    if sub: s = o.modifiers.new('d', 'SUBSURF'); s.levels = s.render_levels = sub
    OBJ.append(o); return o
def cr(p, t):
    n = len(p)-1; x = min(max(t, 0), 1)*n; i = min(int(x), n-1); f = x-i
    a, b, c, d = p[max(i-1, 0)], p[i], p[i+1], p[min(i+2, n)]
    return b + (c-a)*(.5*f) + (a*2-b*5+c*4-d)*(.5*f*f) + ((b-c)*3+d-a)*(.5*f*f*f)
class Tube:
    """Yol boyunca elips kesitler. pts: (x,y,z, yan yarıçap, ön yarıçap). th=-pi/2 ön yüzdür."""
    def __init__(s, pts, fold=None, hem=None, pw=2):
        s.c = [V(p[:3]) for p in pts]; s.a = [V((p[3], p[4], 0)) for p in pts]; s.fold = fold; s.hem = hem; s.pw = pw
    def frame(s, t):
        e = .004; T = (cr(s.c, min(t+e, 1))-cr(s.c, max(t-e, 0))).normalized()
        S = V((1, 0, 0)); S = S-T*S.dot(T)
        if S.length < .35: S = V((0, 0, -1)); S = S-T*S.dot(T)
        S.normalize(); N = T.cross(S)
        if N.y < 0 or (abs(N.y) < .3 and N.z < 0): N = -N
        return T, S, N
    def at(s, th, t, lift=0):
        c = cr(s.c, t); r = cr(s.a, t); T, S, N = s.frame(t)
        k = 1+(s.fold(th, t) if s.fold else 0); q = 2/s.pw
        cx, sy = cos(th), sin(th); cx = copysign(abs(cx)**q, cx); sy = copysign(abs(sy)**q, sy)
        p = c+S*((r.x*k+lift)*cx)+N*((r.y*k+lift)*sy)
        if s.hem: p = p+T*s.hem(th, t)
        return p
    def normal(s, th, t):
        e = .02; a = s.at(th+e, t)-s.at(th-e, t); b = s.at(th, min(t+e, 1))-s.at(th, max(t-e, 0)); n = a.cross(b)
        if n.length < 1e-9: return V((0, -1, 0))
        n.normalize(); return n if n.dot(s.at(th, t)-cr(s.c, t)) > 0 else -n
    def build(s, m, seg=96, rows=60, solid=.02, hole=None, t0=0, t1=1, th0=0, th1=PI2, cap=False, sub=1):
        full = abs(th1-th0-PI2) < 1e-6; cols = seg if full else seg+1; vs = []; fs = []
        for j in range(rows+1):
            for i in range(cols): vs.append(s.at(th0+(th1-th0)*i/seg, t0+(t1-t0)*j/rows))
        for j in range(rows):
            for i in range(seg):
                if hole and hole(th0+(th1-th0)*(i+.5)/seg, t0+(t1-t0)*(j+.5)/rows): continue
                k = (i+1) % cols; fs.append((j*cols+i, j*cols+k, (j+1)*cols+k, (j+1)*cols+i))
        if cap:
            for j in (0, rows):
                vs.append(sum((vs[j*cols+i] for i in range(cols)), V())/cols); c = len(vs)-1
                for i in range(seg): fs.append((j*cols+i, j*cols+(i+1) % cols, c))
        return mesh('tube', vs, fs, m, solid, sub)
    def band(s, path, w, m, h=.02, lift=.012, n=90, closed=False, sub=0):
        """Yüzeye oturan şerit. path(u) -> (th,t)."""
        P = [path(i/n) for i in range(n+1)]; vs = []; fs = []
        for i, (a, t) in enumerate(P):
            p = s.at(a, t); nn = s.normal(a, t); q = s.at(*P[min(i+1, n)])-s.at(*P[max(i-1, 0)])
            if q.length < 1e-9: q = V((0, 0, 1))
            sd = q.normalized().cross(nn).normalized()*(w(i/n) if callable(w) else w)*.5
            for d, l in ((-1, 0), (-.8, h), (.8, h), (1, 0)): vs.append(p+sd*d+nn*(lift+l))
        for i in range(n):
            for k in range(4): a = i*4+k; b = i*4+(k+1) % 4; fs.append((a, b, b+4, a+4))
        return mesh('band', vs, fs, m, 0, sub, 0)
    def ring(s, t, w, m, h=.02, lift=.012, tilt=0, wob=0, th0=0, th1=PI2):
        return s.band(lambda u: (th0+(th1-th0)*u, t+tilt*cos(th0+(th1-th0)*u)+wob*n1(u*9, t*7)), w, m, h, lift)
    def plate(s, th0, th1, t0, t1, m, lift=.03, thick=.028, shape=None, bulge=.03, n=26, ridge=0):
        """Yüzeyden kabaran levha. shape(v) her satırda genişlik çarpanı."""
        vs = []; fs = []; mid = (th0+th1)/2; hw = (th1-th0)/2
        for j in range(n+1):
            v = j/n; k = shape(v) if shape else 1
            for i in range(n+1):
                u = i/n*2-1; a = mid+hw*u*k; t = t0+(t1-t0)*v
                l = lift+bulge*(1-u*u)*(1-(2*v-1)**2)**.5+ridge*max(0, 1-abs(u)*5)
                vs.append(s.at(a, t)+s.normal(a, t)*l)
        for j in range(n):
            for i in range(n): a = j*(n+1)+i; fs.append((a, a+1, a+n+2, a+n+1))
        return mesh('plate', vs, fs, m, thick, 1, .006, 1)
def curve(pts, r, m, taper=None, n=60, seg=10, flat=1):
    P = [V(p) for p in pts]; vs = []; fs = []; prev = None
    for i in range(n+1):
        t = i/n; c = cr(P, t); T = (cr(P, min(1, t+.01))-cr(P, max(0, t-.01))).normalized()
        S = T.cross(V((0, 1, 0)) if prev is None else prev)
        if S.length < .05: S = T.cross(V((1, 0, 0)))
        S.normalize(); prev = S.cross(T).normalized(); k = r*(taper(t) if taper else 1)
        for j in range(seg): a = PI2*j/seg; vs.append(c+S*(cos(a)*k)+prev*(sin(a)*k*flat))
    for i in range(n):
        for j in range(seg): a = i*seg+j; b = i*seg+(j+1) % seg; fs.append((a, b, b+seg, a+seg))
    fs += [tuple(range(seg)), tuple(range(n*seg, (n+1)*seg))]
    return mesh('curve', vs, fs, m, 0, 0)
def ball(p, r, m, sc=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=r, location=p); o = bpy.context.object; o.scale = sc
    o.data.materials.append(m); [setattr(f, 'use_smooth', True) for f in o.data.polygons]; OBJ.append(o); return o
def gem(p, r, m, sc=(1, .6, 1.3)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=p); o = bpy.context.object; o.scale = sc; o.data.materials.append(m); OBJ.append(o); return o
def leaf(p, d, L, w, m, bend=.2, nrm=(0, -1, 0), thick=.014, curl=.12, tip=1.4, base=.35):
    """Yaprak, tüy veya bıçak biçimli levha."""
    d = V(d).normalized(); nn = V(nrm); nn = (nn-d*nn.dot(d)).normalized(); sd = d.cross(nn); vs = []; fs = []; n = 16; k = 6
    for i in range(n+1):
        t = i/n; ww = w*(base+(1-base)*sin(min(1, t*1.6)*pi/2))*max(0, 1-t**(tip*2.2))**.7+.001
        for j in range(k+1):
            u = j/k*2-1; vs.append(V(p)+d*(L*t)+nn*(bend*L*t*t-curl*w*u*u+.02*(1-abs(u)))+sd*(ww*u))
    for i in range(n):
        for j in range(k): a = i*(k+1)+j; fs.append((a, a+1, a+k+2, a+k+1))
    return mesh('leaf', vs, fs, m, thick, 1, 0)
def dome(p, r, m, rot=(0, 0, 0), t1=.62, solid=.03, seg=40, rows=18, flare=.0):
    vs = []; fs = []; R = Matrix.Rotation(rot[2], 3, 'Z') @ Matrix.Rotation(rot[1], 3, 'Y') @ Matrix.Rotation(rot[0], 3, 'X')
    for j in range(rows+1):
        a = pi*t1*(j+.02)/rows
        for i in range(seg):
            b = PI2*i/seg; k = 1+flare*max(0, j/rows-.75)*4
            vs.append(V(p)+R @ V((r[0]*sin(a)*cos(b)*k, r[1]*sin(a)*sin(b)*k, r[2]*cos(a))))
    for j in range(rows):
        for i in range(seg): fs.append((j*seg+i, j*seg+(i+1) % seg, (j+1)*seg+(i+1) % seg, (j+1)*seg+i))
    fs.append(tuple(range(seg)))
    return mesh('dome', vs, fs, m, solid, 1, .006, 1)
def rim(p, r, m, rot=(0, 0, 0), t1=.62, w=.022):
    R = Matrix.Rotation(rot[2], 3, 'Z') @ Matrix.Rotation(rot[1], 3, 'Y') @ Matrix.Rotation(rot[0], 3, 'X'); a = pi*t1
    curve([V(p)+R @ V((r[0]*sin(a)*cos(b)*1.02, r[1]*sin(a)*sin(b)*1.02, r[2]*cos(a))) for b in [PI2*i/28 for i in range(29)]], w, m, n=84, seg=8)
folds = lambda k, amp, seed=0, up=1.0: (lambda th, t: amp*(1-t*up)*(sin(k*th+seed+1.4*n1(cos(th)*1.7+seed, sin(th)*1.7, t*1.5)*2)+.6*n1(cos(th)*3+seed, sin(th)*3, t*2))+.02*n1(cos(th)*5, sin(th)*5+seed, t*9))
rag = lambda amp, k=9, seed=0: (lambda th, t: -amp*max(0, 1-t*6)*(.5+abs(n1(cos(th)*k*.5+seed, sin(th)*k*.5, 3.3))*1.6+.5*abs(sin(th*k))))
F = -pi/2
def mirror(n0, dx=0):
    for o in list(OBJ[n0:]):
        c = o.copy(); bpy.context.collection.objects.link(c); c.matrix_world = Matrix.Scale(-1, 4, V((1, 0, 0))) @ o.matrix_basis; OBJ.append(c)
def shift(n0, M):
    for o in OBJ[n0:]: o.matrix_basis = M @ o.matrix_basis

# ---------- set malzemeleri
def kit(k):
    A = dict
    if k == 0: return A(c=mat('keten', (.36, .27, .165), .95, bump=.5, weave=True, edge=(.55, .45, .3), dirt=.75), c2=mat('ket2', (.17, .115, .065), .95, bump=.5, weave=True, dirt=.7), tr=mat('ip', (.42, .31, .17), .9, bump=.6, scale=70), le=mat('d', (.12, .065, .035), .7, edge=(.3, .18, .1)), me=mat('kemik', (.5, .44, .33), .5, bump=.2), ge=mat('tas', (.25, .24, .2), .5))
    if k == 1: return A(c=mat('ipek', (.008, .115, .115), .4, bump=.05, scale=12, dirt=.6, sheen=.5, vary=.45), c2=mat('ipek2', (.32, .36, .33), .45, bump=.05, scale=12, dirt=.6, sheen=.4), tr=mat('gumus', (.5, .52, .5), .36, 1, bump=.1, edge=(.9, .92, .9)), le=mat('ds', (.01, .05, .055), .4, bump=.05), me=mat('gumus2', (.5, .52, .5), .36, 1, bump=.1), ge=mat('zumrut', (.02, .5, .33), .08, emit=(.0, .3, .2, .12), bump=0, dirt=0))
    if k == 2: return A(c=mat('golge', (.032, .02, .052), .72, bump=.35, scale=40, edge=(.13, .09, .2), dirt=.8, sheen=.4, vary=.5), c2=mat('golge2', (.15, .055, .23), .5, bump=.2, dirt=.75, sheen=.6), tr=mat('kursun', (.3, .29, .36), .35, 1, bump=.3, edge=(.7, .68, .8)), le=mat('dg', (.025, .02, .032), .4, bump=.4, edge=(.14, .11, .19)), me=mat('kara', (.06, .055, .08), .3, bump=.2, edge=(.36, .32, .46)), ge=mat('mor', (.4, .08, .8), .08, emit=(.3, .03, .8, .55), bump=0, dirt=0))
    if k == 3: return A(c=mat('kaba', (.16, .1, .05), .9, bump=.5, weave=True, dirt=.7), c2=mat('kaba2', (.2, .045, .025), .9, bump=.5, weave=True, dirt=.7), tr=mat('dikis', (.4, .28, .15), .8, bump=.4), le=mat('deri', (.17, .075, .032), .52, bump=.55, scale=22, edge=(.46, .27, .14), dirt=.8), me=mat('demir', (.3, .28, .26), .45, 1, bump=.55, scale=16, edge=(.75, .72, .68), dirt=.85), ge=mat('tunc', (.5, .29, .11), .35, 1, bump=.3, edge=(.9, .62, .3)))
    if k == 4: return A(c=mat('mavi', (.022, .06, .19), .8, bump=.35, weave=True, dirt=.7, sheen=.3), c2=mat('beyaz', (.42, .43, .46), .8, bump=.3, weave=True), tr=mat('gumusk', (.62, .61, .57), .34, 1, bump=.12, edge=(1, 1, .96)), le=mat('dm', (.03, .035, .06), .5, bump=.4), me=mat('celik', (.2, .24, .31), .36, 1, bump=.18, scale=14, edge=(.86, .9, .96), dirt=.8), ge=mat('safir', (.03, .22, .9), .07, emit=(.02, .14, .8, .4), bump=0, dirt=0))
    return A(c=mat('kizil', (.2, .006, .01), .62, bump=.25, scale=36, dirt=.75, sheen=.5), c2=mat('kizil2', (.075, .004, .01), .7, bump=.3, dirt=.7), tr=mat('altin', (.72, .4, .09), .33, 1, bump=.2, scale=18, edge=(1, .84, .42), dirt=.85), le=mat('dk', (.03, .02, .02), .45, bump=.4), me=mat('karacelik', (.06, .055, .065), .36, 1, bump=.22, scale=14, edge=(.62, .52, .42), dirt=.8), ge=mat('yakut', (.85, .03, .015), .07, emit=(.9, .03, .01, .5), bump=0, dirt=0))

# ---------- baş
def head(k, M):
    if k in (0, 2):  # kumaş başlıklar
        sharp = [.0, 0, .30][k]
        pts = [(0, .1, -.92, .86, .56), (0, .06, -.62, .66, .5), (0, .04, -.42, .5, .46), (0, .02, -.1, .6, .58), (0, .02, .3, .62, .64), (0, .12, .66, .46, .52), (0, .3+sharp, .88+sharp*.45, .2, .24), (0, .5+sharp, .9+sharp*.7, .02, .02)]
        T = Tube(pts, folds(7 if k == 0 else 9, .05 if k == 0 else .06, k, .75), rag(.05 if k == 0 else .16, 9, k))
        face = lambda th, t: ((th-(PI2+F))/(.86 if k == 0 else .74))**2+((t-.50)/(.17 if k == 0 else .185))**2*(1 if t < .5 else (1 if k == 0 else 1.0)) < 1
        T.build(M['c'], 128, 90, .035, hole=face)
        ew, eh = (.86, .17) if k == 0 else (.74, .185)
        T.band(lambda u: (F+ew*cos(u*PI2), .50+eh*sin(u*PI2)), .085 if k == 0 else .07, M['c2'] if k == 0 else M['tr'], .035, .0, 130)
        if k == 0:
            T.band(lambda u: (F+1.02*ew*cos(u*PI2)*1.18, .50+eh*1.24*sin(u*PI2)), .02, M['tr'], .015, .01, 130)
            T.ring(.27, .07, M['tr'], .045, .0, .012); T.ring(.30, .05, M['tr'], .04, .0, -.01)
            for a, b in ((.5, .8), (1.3, .72)): T.plate(F+a, F+a+.42, b-.07, b+.05, M['c2'], .012, .012, None, .0)
            for s in (-1, 1): curve([(s*.05, -.5, -.42), (s*.14, -.62, -.58), (s*.1, -.6, -.84)], .028, M['tr']); ball((s*.1, -.6, -.87), .05, M['tr'])
        else:
            # gaga maske ve kırık tüyler
            curve([(0, -.46, .14), (0, -.78, .02), (0, -.98, -.26), (0, -.96, -.46)], .23, M['me'], lambda t: (1-t)**.75+.03, flat=.8)
            for s in (-1, 1):
                ball((s*.215, -.5, .2), .085, M['ge'], (1.2, .5, .62)); curve([(s*.07, -.62, .27), (s*.24, -.62, .33), (s*.42, -.48, .24)], .035, M['tr'], lambda t: 1-t*.6)
            for i in range(9):
                a = -1+i/4; leaf((a*.5, -.2+.2*abs(a), -.5), (a*1.0, -.45, -.62), .5, .1, M['me'], .1, (0, -1, .3))
            gem((0, -.62, .56), .085, M['ge'])
        return
    if k == 1:  # ipek sarık, taş ve tül
        T = Tube([(0, .02, -.12, .56, .56), (0, .02, .1, .6, .62), (0, .03, .34, .5, .52), (0, .06, .52, .22, .24), (0, .06, .56, .02, .02)], folds(4, .02))
        T.build(M['c2'], 72, 30, .03)
        for i, (z, r, w, y) in enumerate([(-.08, .64, .155, 0), (.09, .71, .17, .02), (.27, .69, .165, .05), (.43, .55, .15, .1), (.56, .36, .125, .14)]):
            tl = (.24 if i % 2 else -.2)*(1-i*.12); p = [(r*cos(a), y+r*sin(a), z+tl*cos(a)*.55+.02*sin(3*a+i)) for a in [PI2*q/22 for q in range(23)]]
            curve(p, w, M['c'], lambda t, i=i: 1+.09*sin(t*40+i), 120, 16)
        curve([(-.52, -.44, .46), (-.2, -.68, .3), (.12, -.74, .06), (.44, -.6, -.1)], .1, M['c2'], n=60)
        ball((0, -.84, .16), .17, M['tr'], (1, .5, 1.1)); gem((0, -.93, .16), .125, M['ge'])
        for i, (a, L) in enumerate(((-.42, .72), (-.12, .92), (.16, .8), (.42, .58))): leaf((a*.3, -.7, .32), (a, .08, 1), L, .1, M['c'] if i % 2 else M['tr'], -.16)
        V1 = Tube([(.12, .3, -1.02, .62, .1), (.1, .28, -.6, .56, .12), (.02, .3, -.1, .5, .16)], folds(9, .16, 4, .5), rag(.04, 7)); V1.build(M['c2'], 90, 40, .015)
        for s in (-1, 1):
            for j in range(4): ball((s*(.62-.01*j), -.2, -.2-j*.115), .042, M['tr'])
            gem((s*.59, -.2, -.7), .07, M['ge'])
        return
    # metal miğferler
    base = {3: [(0, .02, -.34, .6, .64), (0, .02, -.05, .63, .68), (0, .02, .3, .58, .64), (0, .04, .56, .34, .38), (0, .05, .66, .02, .02)],
            4: [(0, .04, -.72, .56, .58), (0, .03, -.35, .55, .62), (0, .02, 0, .62, .68), (0, .03, .34, .56, .64), (0, .08, .62, .3, .38), (0, .1, .74, .02, .02)],
            5: [(0, .04, -.78, .6, .58), (0, .03, -.36, .54, .6), (0, .02, 0, .6, .68), (0, .03, .34, .54, .62), (0, .06, .6, .28, .34), (0, .08, .7, .02, .02)]}[k]
    T = Tube(base)
    if k == 3:  # deri astarlı, demir kaburgalı kasket
        T.build(M['le'], 96, 44, .05)
        T.ring(.10, .16, M['me'], .04)
        for a in (F, F+pi/2, F-pi/2, F+pi): T.band(lambda u, a=a: (a, .12+.86*u), .12, M['me'], .04)
        for i in range(22): p = T.at(PI2*i/22, .10); q = T.normal(PI2*i/22, .10); ball(p+q*.055, .026, M['ge'])
        dome((0, .05, .64), (.13, .13, .12), M['me']); curve([(0, .05, .7), (0, .05, .9)], .05, M['ge'], lambda t: 1.1-t)
        T.plate(F-.13, F+.13, .1, -.0, M['me'], .05, .04); curve([(0, -.72, -.16), (0, -.78, -.4), (0, -.74, -.62)], .085, M['me'], lambda t: 1+.25*t, flat=.45)
        N = Tube([(0, .12, -1.0, .72, .56), (0, .08, -.66, .6, .56), (0, .05, -.3, .58, .6)], folds(9, .05, 2, .6), rag(.05))
        N.build(M['c'], 110, 40, .03, hole=lambda th, t: abs((th-F+pi) % PI2-pi) < .72 and t > .28)
        for s in (-1, 1): N.plate(F+s*1.18-.3, F+s*1.18+.3, .34, .98, M['le'], .03, .04, lambda v: .75+.3*v); 
        curve([(-.42, -.44, -.62), (0, -.6, -.76), (.42, -.44, -.62)], .04, M['le'])
        return
    vis = (lambda th, t: abs((th-F+pi) % PI2-pi) < .60-.42*max(0, (.42-t)*2.2) and .02 < t < .52) if k == 4 else (lambda th, t: abs((th-F+pi) % PI2-pi) < .13+(.42 if .36 < t < .50 else 0) and t < .50)
    T.build(M['me'], 128, 64, .05, hole=vis)
    ball((0, .06, -.15), .5, M['le'], (1, 1, 1.15))
    if k == 4:
        for s in (-1, 1):
            T.band(lambda u, s=s: (F+s*(.60-.42*max(0, (.42-(.02+.5*u))*2.2)), .02+.5*u), .07, M['tr'], .035)
            T.plate(F+s*.98-.32, F+s*.98+.32, .04, .5, M['me'], .035, .03, lambda v: .6+.45*sin(v*pi*.8))
            ball(T.at(F+s*1.42, .5)+T.normal(F+s*1.42, .5)*.07, .13, M['tr'], (.6, 1, 1)); gem(T.at(F+s*1.42, .5)+T.normal(F+s*1.42, .5)*.15, .07, M['ge'])
            for j in range(4): p = T.at(F+s*1.5, .56+.03*j)+V((s*.05, 0, .03)); leaf(p, (s*(.62-.1*j), .35, .75+.14*j), .78-.09*j, .12, M['tr'] if j % 2 else M['me'], -.18, (s*.3, -1, 0))
        T.ring(.53, .12, M['tr'], .04); T.band(lambda u: (F, .54+.44*u), lambda u: .15*(1-u*.4), M['tr'], .06)
        gem(T.at(F, .60)+V((0, -.11, 0)), .115, M['ge'])
        for j in range(3): T.ring(.05+.075*j, .03, M['tr'], .02, th0=F+.9, th1=F+PI2-.9)
    else:
        for s in (-1, 1):
            T.band(lambda u, s=s: (F+s*(.13+(.42*max(0, sin((u-.72)/.28*pi))**.4 if u > .72 else 0)), .5*u), .05, M['tr'], .03)
            curve([(s*.5, -.08, .3), (s*.86, -.1, .46), (s*1.02, -.14, .86), (s*.8, -.2, 1.2)], .16, M['me'], lambda t: (1-t)**.8+.03)
            for j in range(5): q = cr([V((s*.5, -.08, .3)), V((s*.86, -.1, .46)), V((s*1.02, -.14, .86)), V((s*.8, -.2, 1.2))], .12+j*.13); ball(q, .165*(1-(.12+j*.13))**.8+.012, M['tr'], (1, 1, .28))
            T.plate(F+s*.52-.32, F+s*.52+.32, .02, .34, M['me'], .035, .035, lambda v: .45+.6*v)
        for i in range(7):
            a = (i-3)/3; leaf((a*.42, -.56+.28*a*a, .30), (a*.62, -.16, 1), .62-.26*abs(a)+(.16 if i == 3 else 0), .1, M['tr'], -.08)
        T.ring(.62, .11, M['tr'], .05); gem((0, -.76, .36), .13, M['ge']); T.band(lambda u: (F, .0+.49*u), .001, M['tr'])
        for j in range(4): T.ring(.05+.075*j, .02, M['tr'], .02, th0=F+.75, th1=F+PI2-.75)

# ---------- gövde
def body(k, M):
    W = [(.62, .3), (.66, .3), (.74, .3), (.6, .32), (.62, .34), (.7, .34)][k]; hemz = [-.86, -1.28, -1.15, -.72, -.98, -1.02][k]
    pts = [(0, .02, hemz, W[0], .4), (0, .02, -.5, W[0]*.84, .37), (0, 0, -.12, .375, .27), (0, -.01, .2, .44, .3), (0, 0, .48, .5, .3), (0, .02, .66, .38, .25), (0, .03, .78, .19, .18)]
    T = Tube(pts, folds([8, 11, 10, 7, 9, 10][k], [.085, .11, .12, .06, .085, .1][k], k, 1.9), rag([.05, .015, .26, .03, .015, .05][k], [7, 5, 10, 8, 6, 8][k], k))
    slit = {2: .20, 1: .1, 5: .26}.get(k, 0)
    T.build(M['c'], 140, 84, .03, hole=(lambda th, t: abs((th-F+pi) % PI2-pi) < slit*(1-t/.4) and t < .4) if slit else None)
    if slit: Tube([(p[0], p[1]+.03, p[2]+.06, p[3]*.9, p[4]*.8) for p in pts[:4]], folds(9, .07, 5)).build(M['c2'], 90, 40, .02)
    # kollar
    n0 = len(OBJ)
    sl = {0: [(.4, 0, .56, .2, .17), (.66, -.02, .34, .2, .16), (.86, -.06, .08, .26, .2)],
          1: [(.38, 0, .56, .2, .17), (.6, -.02, .28, .23, .2), (.74, -.05, -.08, .33, .22), (.82, -.08, -.5, .47, .25)],
          2: [(.4, 0, .56, .19, .17), (.66, -.02, .26, .19, .16), (.82, -.05, -.1, .26, .18), (.92, -.08, -.5, .38, .2)],
          3: [(.38, 0, .54, .19, .17), (.62, -.02, .3, .18, .16), (.78, -.06, .04, .17, .15)],
          4: [(.38, 0, .54, .2, .18), (.66, -.02, .26, .2, .17), (.84, -.06, -.06, .27, .2)],
          5: [(.38, 0, .54, .2, .18), (.68, -.02, .22, .22, .18), (.86, -.06, -.16, .34, .22)]}[k][::-1]
    S = Tube(sl, folds(6, [.07, .1, .1, .05, .07, .08][k], k+3, .8), rag([.04, .01, .22, .02, .01, .03][k], 7, k)); S.build(M['c'], 80, 40, .028)
    if k == 0: S.ring(.12, .1, M['c2'], .02, .01, 0, .03); S.ring(.48, .05, M['tr'], .03, .0, .03); S.ring(.53, .05, M['tr'], .03, .0, -.03)
    if k == 1: S.ring(.035, .1, M['c2'], .025); S.ring(.09, .025, M['tr'], .025); Tube([(p[0]-.0, p[1], p[2]+.05, p[3]*.8, p[4]*.8) for p in sl]).build(M['c2'], 60, 24, .01)
    if k == 2: S.ring(.62, .05, M['tr'], .025); S.ring(.52, .03, M['tr'], .02)
    if k == 3: S.plate(F-1.5, F+1.5, .02, .42, M['le'], .02, .035); S.ring(.12, .04, M['tr'], .035, .04); S.ring(.34, .04, M['tr'], .035, .04)
    if k == 4: S.ring(.04, .08, M['tr'], .025); [S.plate(F-1.2, F+1.4, .42+.13*j, .56+.13*j, M['me'], .035+.012*j, .03) for j in range(3)]
    if k == 5: S.ring(.05, .1, M['tr'], .03); [S.plate(F-1.2, F+1.4, .4+.14*j, .55+.14*j, M['me'], .035+.012*j, .03) for j in range(3)]
    # omuzlar
    if k == 3: dome((.46, 0, .56), (.25, .27, .22), M['le'], (0, .55, 0), .5); rim((.46, 0, .56), (.25, .27, .22), M['tr'], (0, .55, 0), .5, .016); [ball((.42+.2*cos(a), -.24*sin(a)-.02, .6-.18*cos(a)), .025, M['ge']) for a in (.5, 1.1, 1.7)]
    if k == 4:
        for j in range(3): r = (.3-.02*j, .33-.02*j, .24); dome((.45+.09*j, 0, .62-.1*j), r, M['me'], (0, .62+.1*j, 0), .47); rim((.45+.09*j, 0, .62-.1*j), r, M['tr'], (0, .62+.1*j, 0), .47, .018)
        gem((.55, -.3, .64), .08, M['ge'])
    if k == 5:
        for j in range(3): r = (.36-.03*j, .36-.02*j, .26); dome((.46+.11*j, 0, .64-.12*j), r, M['me'], (0, .5+.14*j, 0), .47); rim((.46+.11*j, 0, .64-.12*j), r, M['tr'], (0, .5+.14*j, 0), .47, .024)
        for j in range(4): leaf((.5+.1*j, -.04, .8-.1*j), (.85+.1*j, -.05, 1.0-.3*j), .62-.08*j, .1, M['tr'] if j % 2 == 0 else M['me'], -.12)
        gem((.58, -.36, .62), .1, M['ge'])
    if k == 2:
        for j in range(3):
            for i in range(6): a = i/5; leaf((.2+.36*a, -.24+.1*a+.03*j, .7-.16*a-.05*j), (.35+.8*a, -.5+.25*a, -.65+.25*a), .42-.05*j, .085, M['me'] if (i+j) % 3 else M['c2'], .1, (0, -1, .4))
    mirror(n0)
    # ön süsler
    if k == 0:
        T.band(lambda u: (F-.5+1.0*u, .985-.32*sin(min(u, 1)*pi)), .1, M['c2'], .03)
        for j in range(3): curve([(-.09, -.32, .5-.09*j), (.09, -.34, .45-.09*j)], .016, M['tr']); curve([(.09, -.32, .5-.09*j), (-.09, -.34, .45-.09*j)], .016, M['tr'])
        T.ring(.375, .07, M['tr'], .05, .01, .01); T.ring(.40, .06, M['tr'], .05, .01, -.01)
        curve([(.1, -.34, -.16), (.17, -.45, -.4), (.13, -.5, -.68)], .032, M['tr']); curve([(.06, -.34, -.16), (.03, -.46, -.36), (.05, -.49, -.56)], .032, M['tr']); ball((.13, -.5, -.7), .055, M['tr']); ball((.05, -.49, -.58), .055, M['tr'])
        T.plate(F+.45, F+.95, .12, .27, M['c2'], .015, .012, None, .0); T.plate(F-1.0, F-.6, .55, .66, M['c2'], .015, .012, None, 0)
        n = Tube([(0, .02, .7, .3, .24), (0, .04, .86, .25, .22)], folds(6, .08)); n.build(M['c2'], 60, 12, .04)
    if k == 1:
        for s in (1, -1): T.band(lambda u, s=s: (F+s*(1.05-1.45*u), .97-.57*u), .15, M['c2'], .03, .012+.012*(s > 0)); T.band(lambda u, s=s: (F+s*(1.12-1.45*u), .94-.56*u), .025, M['tr'], .04, .012+.012*(s > 0))
        T.ring(.40, .24, M['c2'], .035, .01); T.ring(.355, .03, M['tr'], .05, .01); T.ring(.445, .03, M['tr'], .05, .01)
        ball((0, -.35, -.09), .13, M['tr'], (1.1, .45, 1)); gem((0, -.42, -.09), .09, M['ge'])
        for s in (-1, 1): leaf((s*.04, -.36, -.16), (s*.12, -.2, -1), .66, .085, M['c2'], .02); T.band(lambda u, s=s: (F+s*(slit*(1-u)+.03), .4*u), .05, M['tr'], .03)
        T.ring(.02, .06, M['tr'], .025)
    if k == 2:
        for s in (-1, 1):
            T.band(lambda u, s=s: (F+s*(slit*(1-u)+.05), .4*u), .06, M['tr'], .03); T.band(lambda u, s=s: (F+s*(.06+.5*u), .4+.5*u), .07, M['c2'], .03)
            leaf((s*.2, -.04, .62), (s*.75, -.05, 1), .62, .2, M['c'], -.12, (-s*.7, -1, 0), .035, .25, .75, .9); leaf((s*.1, .1, .62), (s*.4, .1, 1), .56, .2, M['le'], -.05, (-s*.4, -1, 0), .035, .2, .75, .9)
        for j in range(5): T.ring(.345+.028*j, .045, M['le'], .03, .01, .008*(-1)**j)
        for j in range(4): curve([(-.13, -.33, .42-.11*j), (0, -.38, .39-.11*j), (.13, -.33, .42-.11*j)], .018, M['tr'])
        gem((0, -.38, .55), .11, M['ge']); gem((0, -.36, -.12), .09, M['ge'])
        for i in range(6): a = -1.1+i*.44; p = T.at(F+a, .33); leaf(p+V((0, -.03, 0)), (a*.3, -.12, -1), .75+.12*sin(i*5), .07, M['c2'] if i % 2 else M['c'], .03)
    if k == 3:
        T.plate(F-1.25, F+1.25, .37, .84, M['le'], .02, .05, lambda v: 1-.25*v*v, .02)
        for a in (-.75, .75): T.band(lambda u, a=a: (F+a, .38+.46*u), .09, M['le'], .05, .05); [ball(T.at(F+a, .42+.13*j)+T.normal(F+a, .5)*.115, .026, M['ge']) for j in range(4)]
        T.band(lambda u: (F, .4+.4*u), .02, M['tr'], .02, .075)
        for j in range(4): curve([(-.1, -.4, .42-.12*j), (.1, -.4, .36-.12*j)], .015, M['tr'])
        T.ring(.385, .13, M['le'], .06, .04); ball((0, -.42, -.12), .1, M['me'], (1.1, .4, 1)); ball((0, -.45, -.12), .055, M['le'], (1, .4, 1))
        for i in range(7): a = -1.35+i*.45; T.plate(F+a-.2, F+a+.2, .33, .1, M['le'], .025, .035, lambda v: 1-.25*max(0, v-.6)); ball(T.at(F+a, .15)+T.normal(F+a, .15)*.08, .026, M['ge'])
        Tube([(0, .02, .68, .28, .23), (0, .04, .84, .23, .2)]).build(M['le'], 60, 10, .05)
    if k == 4:
        T.plate(F-1.35, F+1.35, .42, .86, M['me'], .02, .05, lambda v: 1-.3*v*v, .05, 36, .05)
        T.ring(.40, .11, M['le'], .04, .03); ball((0, -.4, -.11), .1, M['tr'], (1, .5, 1)); gem((0, -.46, -.11), .07, M['ge'])
        for s in (-1, 1): T.band(lambda u, s=s: (F+s*(.95-.93*u), .84-.36*u), .05, M['tr'], .03, .085); T.plate(F+s*.62-.4, F+s*.62+.4, .37, .13, M['me'], .03, .035, lambda v: 1-.55*max(0, v-.35)); T.band(lambda u, s=s: (F+s*.62+.4*(1-2*u), .135+.03*abs(1-2*u)), .03, M['tr'], .03, .06)
        gem((0, -.45, .37), .1, M['ge']); T.ring(.03, .08, M['tr'], .025); T.band(lambda u: (F, .02+.34*u), .2, M['c2'], .02, .02)
        T.band(lambda u: (F, .05+.3*u), .03, M['tr'], .02, .045)
        n = Tube([(0, .02, .68, .27, .23), (0, .04, .88, .25, .22)]); n.build(M['me'], 60, 10, .04); n.ring(.95, .04, M['tr'], .03)
    if k == 5:
        T.plate(F-1.3, F+1.3, .42, .86, M['me'], .02, .05, lambda v: 1-.3*v*v, .05, 36, .02)
        for j in range(3): T.band(lambda u, j=j: (F-(1.0-.2*j)+(2.0-.4*j)*u, .80-.07*j-.2*sin(u*pi)), .04, M['tr'], .035, .08)
        ball((0, -.41, .36), .17, M['tr'], (1, .45, 1)); gem((0, -.5, .36), .125, M['ge'])
        for i in range(10): a = PI2*i/10+.3; leaf((.12*cos(a), -.42, .36+.12*sin(a)), (cos(a), -.05, sin(a)), .19, .04, M['tr'], 0)
        T.ring(.40, .13, M['tr'], .05, .03); gem((0, -.44, -.11), .09, M['ge'])
        for s in (-1, 1):
            for j in range(3): T.plate(F+s*.72-.42, F+s*.72+.42, .38-.085*j, .27-.085*j, M['me'], .05-.008*j, .03, lambda v: 1-.2*max(0, v-.5)); T.band(lambda u, s=s, j=j: (F+s*.72+.42*(1-2*u), .275-.085*j), .03, M['tr'], .03, .06)
            T.band(lambda u, s=s: (F+s*(slit*(1-u)+.04), .4*u), .07, M['tr'], .03)
            leaf((s*.17, .04, .66), (s*.5, .05, 1), .42, .2, M['me'], -.05, (-s*.6, -1, 0), .035, .22, .75, .95); leaf((s*.03, .16, .66), (s*.12, .1, 1), .46, .16, M['tr'], 0, (0, -1, 0), .03, .1, .75, .9)
        T.ring(.02, .08, M['tr'], .03)

# ---------- bacak
def legs(k, M):
    wide = [1.12, 1.45, .86, .9, .9, .95][k]
    H = Tube([(0, 0, .18, .44, .29), (0, 0, .5, .42, .28), (0, 0, .82, .39, .26)], folds(8, .02, k, .3)); H.build(M['c'], 100, 26, .04)
    n0 = len(OBJ)
    b = {0: [(.35, -.02, -.88, .17, .15), (.33, 0, -.7, .22, .19), (.29, 0, -.2, .25, .23), (.22, 0, .3, .24, .26)],
         1: [(.40, -.02, -.92, .12, .12), (.40, 0, -.74, .3, .25), (.36, 0, -.36, .33, .28), (.22, 0, .3, .23, .26)],
         2: [(.30, -.02, -.98, .11, .12), (.29, .02, -.6, .15, .16), (.26, -.02, -.2, .17, .19), (.21, 0, .3, .22, .25)]}.get(k, [(.31, -.02, -.96, .14, .14), (.30, .02, -.6, .17, .17), (.27, -.02, -.2, .19, .2), (.21, 0, .3, .23, .25)])
    T = Tube(b, folds([7, 9, 5, 5, 5, 5][k], [.06, .13, .03, .03, .03, .03][k], k, .7), rag(.05, 7) if k in (0, 2) else None); T.build(M['c'] if k != 5 else M['c2'], 72, 60, .028)
    if k == 0:
        for j in range(4): T.ring(.06+.045*j, .05, M['tr'], .025, .0, .012*(-1)**j)
        T.plate(F-.55, F+.5, .42, .6, M['c2'], .015, .012, None, 0); T.plate(F+.7, F+1.3, .68, .8, M['c2'], .015, .012, None, 0)
    if k == 1:
        T.ring(.06, .13, M['c2'], .03); T.ring(.03, .025, M['tr'], .045); T.ring(.10, .025, M['tr'], .045); gem(T.at(F, .065)+V((0, -.06, 0)), .05, M['ge']); T.band(lambda u: (F+1.0, .12+.8*u), .05, M['tr'], .02)
    if k == 2:
        for j in range(9): T.ring(.05+.052*j, .055, M['le'], .025, .0, .016*(-1)**j)
        T.plate(F-.6, F+.6, .50, .66, M['me'], .03, .03, lambda v: sin(v*pi)**.5*.9+.1); gem(T.at(F, .58)+V((0, -.09, 0)), .055, M['ge'])
        for i in range(4): a = -1.2+i*.8; p = T.at(F+a, .88); leaf(p+V((0, -.03, 0)), (a*.25+.1, -.1, -1), .85-.12*i, .07, M['c2'] if i % 2 else M['c'], .02)
    if k == 3:
        T.plate(F-1.1, F+1.1, .62, .92, M['le'], .02, .04, lambda v: .8+.2*v); T.plate(F-.85, F+.85, .47, .62, M['me'], .05, .04, lambda v: .75+.3*sin(v*pi), .06)
        T.plate(F-1.0, F+1.0, .12, .46, M['le'], .02, .04, lambda v: .85+.2*v); [T.ring(t, .05, M['tr'], .03, .045) for t in (.18, .38, .7, .84)]; [ball(T.at(F+s*.55, .545)+T.normal(F+s*.55, .545)*.12, .026, M['ge']) for s in (-1, 1)]
    if k == 4:
        T.plate(F-1.25, F+1.25, .63, .95, M['me'], .03, .04, lambda v: .8+.2*v, .03, 26, .03); T.plate(F-1.15, F+1.15, .1, .47, M['me'], .03, .04, lambda v: .8+.25*v, .04, 26, .05)
        for j in range(3): T.plate(F-(.95-.1*abs(j-1)), F+(.95-.1*abs(j-1)), .455+.065*j, .53+.065*j, M['me'], .06+.03*(j == 1), .035, None, .05)
        T.ring(.95, .035, M['tr'], .03, .06); T.ring(.12, .04, M['tr'], .03, .055, th0=F-1.0, th1=F+1.0); T.band(lambda u: (F, .14+.3*u), .03, M['tr'], .02, .11); gem(T.at(F, .56)+V((0, -.17, 0)), .06, M['ge'])
        leaf(T.at(F+1.4, .56)+V((.03, 0, 0)), (.75, -.1, .6), .27, .1, M['tr'], 0)
    if k == 5:
        for j in range(3): T.plate(F-1.25, F+1.25, .92-.1*j, .8-.1*j, M['me'], .07-.012*j, .035); T.band(lambda u, j=j: (F-1.2+2.4*u, .805-.1*j), .03, M['tr'], .03, .09-.012*j)
        T.plate(F-1.15, F+1.15, .06, .5, M['me'], .03, .04, lambda v: .75+.3*v, .04, 26, .07); T.plate(F-.8, F+.8, .47, .66, M['tr'], .07, .04, lambda v: sin(v*pi*.85+.3)**.7, .07)
        q = T.at(F, .56); leaf(q+V((0, -.13, .02)), (0, -.5, 1), .3, .09, M['tr'], -.1); gem(q+V((0, -.18, -.01)), .07, M['ge'])
        for s in (-1, 1): leaf(T.at(F+s*1.2, .5)+V((s*.03, -.02, 0)), (s*.85, -.05, .7), .32, .08, M['tr'], -.1); T.band(lambda u, s=s: (F+s*(.9-.85*u), .46-.34*u), .035, M['tr'], .025, .085)
    mirror(n0)
    if k == 0: H.ring(.84, .07, M['tr'], .04, .0, .012); H.ring(.78, .06, M['tr'], .04, .0, -.012); [curve([(s*.03, -.3, .72), (s*.1, -.38, .5), (s*.07, -.36, .22)], .028, M['tr']) for s in (-1, 1)]
    if k == 1: H.ring(.72, .24, M['c2'], .04, .01); H.ring(.9, .03, M['tr'], .055, .01); H.ring(.54, .03, M['tr'], .055, .01); ball((0, -.33, .66), .11, M['tr'], (1.1, .4, 1)); gem((0, -.38, .66), .075, M['ge']); leaf((0, -.32, .56), (.05, -.12, -1), .78, .13, M['c2'], .02)
    if k == 2: [H.ring(.62+.09*j, .06, M['le'], .035, .01, .02*(-1)**j) for j in range(4)]; gem((0, -.35, .64), .08, M['ge']); leaf((-.1, -.3, .55), (-.05, -.12, -1), .8, .14, M['c2'], .02); leaf((.1, -.3, .55), (.06, -.12, -1), .62, .12, M['c'], .03)
    if k == 3: H.ring(.78, .13, M['le'], .055, .01); ball((0, -.35, .69), .09, M['me'], (1.1, .4, 1)); ball((0, -.38, .69), .05, M['le'], (1, .4, 1)); [ball(H.at(F+a, .78)+H.normal(F+a, .78)*.075, .024, M['ge']) for a in (-1, -.7, .7, 1)]
    if k == 4: H.ring(.8, .13, M['le'], .05, .01); ball((0, -.34, .7), .1, M['tr'], (1, .5, 1)); gem((0, -.4, .7), .065, M['ge']); H.plate(F-.55, F+.55, .62, -.0, M['me'], .05, .035, lambda v: 1-.75*v*v)
    if k == 5: H.ring(.8, .15, M['tr'], .05, .01); gem((0, -.36, .7), .1, M['ge']); leaf((0, -.33, .6), (0, -.1, -1), 1.05, .17, M['c'], .02, thick=.02, tip=2.4); [leaf((s*.12, -.33, .7), (s*1, -.05, .25), .25, .06, M['tr'], 0) for s in (-1, 1)]

# ---------- el
def hands(k, M):
    n0 = len(OBJ); fm = [M['c'], M['c'], M['le'], M['le'], M['le'], M['le']][k]
    cuff = {0: [(0, 0, -.95, .21, .18), (0, 0, -.5, .2, .17), (0, 0, -.12, .2, .15)], 1: [(0, 0, -1.0, .42, .3), (0, 0, -.72, .29, .22), (0, 0, -.4, .19, .16), (0, 0, -.12, .2, .15)],
            2: [(0, 0, -1.0, .26, .22), (0, 0, -.55, .2, .17), (0, 0, -.12, .2, .15)], 3: [(0, 0, -.95, .28, .25), (0, 0, -.5, .21, .19), (0, 0, -.12, .2, .16)],
            4: [(0, 0, -.98, .36, .31), (0, 0, -.6, .25, .22), (0, 0, -.14, .2, .16)], 5: [(0, 0, -1.02, .38, .32), (0, 0, -.6, .27, .23), (0, 0, -.14, .2, .16)]}[k]
    C = Tube(cuff, folds([5, 9, 6, 4, 4, 4][k], [.04, .12, .05, .02, .01, .01][k], k, .8), rag([.05, .01, .16, 0.01, 0, 0][k], 7)); C.build(M['c'] if k in (0, 1, 2) else M['le'], 72, 44, .03)
    P = Tube([(0, 0, -.16, .2, .15), (0, -.01, .05, .25, .15), (0, -.02, .28, .26, .13), (0, -.02, .4, .24, .1)], pw=2.4); P.build(fm, 60, 24, .02, cap=True)
    tips = []
    for i, (x, L, a) in enumerate(((-.185, .36, -.14), (-.065, .46, -.04), (.06, .43, .05), (.175, .32, .16))):
        cut = .5 if k in (0, 1) else 1
        p = [(x, -.02, .34, .068, .068), (x+a*L*.5, -.05, .34+L*.55, .063, .063), (x+a*L, -.12, .34+L, .05, .05)]
        if cut < 1: G = Tube([(q[0], q[1], .34+(q[2]-.34)*.62, q[3]*1.02, q[4]*1.02) for q in p]); G.build(fm, 24, 14, .02); Tube(p).build(M['skin'], 24, 14, .0, cap=True, t1=1); ball(p[2][:3], .05, M['skin']); G.ring(.96, .04, M['tr'], .012, .005)
        else: Tube(p).build(fm, 24, 16, .0, cap=True); ball(p[2][:3], .05, fm)
        tips.append(p)
    t = [(-.2, -.02, .0, .085, .08), (-.36, -.06, .16, .075, .07), (-.43, -.12, .36, .05, .05)]
    Tube(t).build(M['skin'] if k in (0, 1) else fm, 24, 16, 0, cap=True); ball(t[2][:3], .05, M['skin'] if k in (0, 1) else fm)
    if k in (0, 1): Tube([(q[0]*(.98 if i else 1), q[1], q[2]-.08*(i == 2), q[3]*1.12, q[4]*1.12) for i, q in enumerate(t[:2]+[(-.38, -.07, .2, .07, .07)])]).build(fm, 24, 12, .02)
    if k == 0:
        for j in range(8): C.ring(.1+.105*j, .075, M['c2'] if j % 3 == 0 else M['c'], .03, .0, .03*(-1)**j)
        for j in range(3): P.ring(.35+.2*j, .085, M['c2'] if j == 1 else M['c'], .025, .0, .06*(-1)**j)
        curve([(.18, -.14, -.42), (.3, -.18, -.55), (.27, -.18, -.76)], .022, M['tr'])
    if k == 1:
        C.ring(.03, .1, M['c2'], .025); C.ring(.075, .025, M['tr'], .03); C.ring(.86, .06, M['tr'], .03); C.band(lambda u: (F, .1+.75*u), .03, M['tr'], .02)
        ball((0, -.17, .16), .1, M['tr'], (1, .4, 1.2)); gem((0, -.21, .16), .075, M['ge'])
        for q in tips: curve([(q[0][0], -.1, .36), (q[0][0]*.5, -.16, .22)], .013, M['tr'])
    if k == 2:
        for j in range(5): C.ring(.3+.13*j, .06, M['le'], .03, .0, .025*(-1)**j)
        for q in tips+[t]: e = V(q[2][:3]); d = (e-V(q[1][:3])).normalized(); curve([e-d*.06, e+d*.12+V((0, -.02, 0)), e+d*.27+V((0, -.11, 0))], .06, M['me'], lambda u: (1-u)**.7+.03)
        P.plate(F-.75, F+.75, .22, .85, M['me'], .015, .025, lambda v: .4+.6*sin(v*pi)); gem((0, -.2, .16), .085, M['ge'])
        for i in range(5): a = -1.2+i*.6; leaf(C.at(F+a, .35)+V((0, -.02, 0)), (a*.3, -.15, -1), .55, .06, M['me'] if i % 2 else M['c2'], .05)
    if k >= 3:
        mm = M['me']
        C.plate(F-1.35, F+1.35, .04, .78, mm if k > 3 else M['le'], .025, .04, lambda v: .95, .02, 26, .04 if k > 3 else 0)
        P.plate(F-1.0, F+1.0, .15, .62, mm, .02, .03, lambda v: .8+.2*v)
        if k > 3: P.plate(F-1.0, F+1.0, .6, .95, mm, .03, .03)
        for q in tips+([t] if k > 3 else []):
            for a, b in (((.05, .42), (.5, .85)) if k > 3 else ()): Tube(q).plate(F-1.1, F+1.1, a, b, mm, .008, .016, lambda v: .9, .008, 10)
            if k == 3: ball((q[0][0], -.14, .36), .045, mm)
        if k == 3:
            for t_ in (.2, .6): C.ring(t_, .06, M['tr'], .035, .045); ball(C.at(F, t_)+V((0, -.09, 0)), .055, M['me'], (1.1, .5, 1))
            C.plate(F-.4, F+.4, .26, .54, mm, .06, .025); [ball(C.at(F+s*1.1, y)+C.normal(F+s*1.1, y)*.07, .024, M['ge']) for s in (-1, 1) for y in (.1, .4, .7)]
        if k == 4:
            for t_ in (.05, .77): C.ring(t_, .05, M['tr'], .035, .05)
            C.band(lambda u: (F, .1+.6*u), .035, M['tr'], .03, .09); gem((0, -.21, .13), .08, M['ge']); leaf((-.3, -.02, -.86), (-.8, -.05, .55), .36, .1, M['tr'], -.05); leaf((-.25, -.02, -.66), (-.7, -.05, .65), .3, .08, mm, -.05)
        if k == 5:
            for t_ in (.05, .4, .77): C.ring(t_, .055, M['tr'], .035, .05)
            gem(C.at(F, .58)+V((0, -.12, 0)), .1, M['ge']); gem((0, -.21, .14), .075, M['ge'])
            for j in range(3): leaf(C.at(F-1.45, .12+.2*j)+V((-.04, -.02, 0)), (-.9, -.05, .55+.1*j), .4-.07*j, .08, M['tr'], -.12)
            for q in tips+[t]: e = V(q[2][:3]); d = (e-V(q[1][:3])).normalized(); curve([e-d*.05, e+d*.08, e+d*.19+V((0, -.05, 0))], .055, M['tr'], lambda u: (1-u)**.7+.03)
    shift(n0, Matrix.Translation((-.44, 0, .02)) @ Matrix.Rotation(-.10, 4, 'Y') @ Matrix.Rotation(-.25, 4, 'Z'))
    mirror(n0)

# ---------- ayak
def feet(k, M):
    n0 = len(OBJ); top = [.0, -.1, .72, .25, .55, .78][k]; w = [.2, .2, .185, .21, .2, .2][k]
    up = {1: [(0, -.86, -.52, .06, .05), (0, -1.0, -.36, .03, .03), (0, -.94, -.2, .02, .02)]}.get(k, [])
    pts = [(0, .02, top, w*[1.15, 1.2, 1.3, 1.15, 1.25, 1.35][k], w*[1.2, 1.25, 1.35, 1.25, 1.3, 1.4][k]), (0, .02, (top-.35)*.5, w, w*1.12), (0, .03, -.36, w*.86, w*1.05), (0, -.06, -.62, w*.95, w*.98), (0, -.4, -.70, w*1.05, .14), (0, -.72, -.72, w*.86, .1)]
    pts += up or [(0, -.9, -.74, w*.4, .05), (0, -.93, -.74, .01, .01)]
    T = Tube(pts, folds(5, [.05, .03, .03, .03, .01, .01][k], k, .4), (lambda th, t: -rag(.07, 7)(th, t)) if k in (0, 2) else None); T.build(M['c'] if k in (0, 1, 2) else M['le'], 72, 84, .025)
    heel = lambda y, z, ry: None
    S = [[(x*w*1.12*((1-.55*max(0, (y-.08)/.2)**2) if y > -.6 else .95-.8*max(0, (-y-.6)/.36)**2), y) for x in (-1, 1)] for y in [.25-.0496*i for i in range(25)]]
    vs = []; fs = []
    for a, b in S:
        for z in (-.86, -.79): vs += [V((a[0], a[1], z)), V((b[0], b[1], z))]
    for i in range(24): q = i*4; fs += [(q, q+1, q+5, q+4), (q+2, q+6, q+7, q+3), (q, q+4, q+6, q+2), (q+1, q+3, q+7, q+5)]
    fs += [(0, 2, 3, 1), (96, 97, 99, 98)]; mesh('taban', vs, fs, M['le'] if k != 1 else M['tr'], 0, 0, .015)
    leg = lambda t: t  # t: 0 üst, ~.33 bilek, 1 burun
    if k == 0:
        for j in range(6): T.ring(.03+.058*j, .075, M['c2'] if j % 3 == 1 else M['c'], .03, .0, .012*(-1)**j)
        T.ring(.30, .05, M['tr'], .04, .01, .01); T.ring(.335, .05, M['tr'], .04, .01, -.01); [T.ring(t, .07, M['le'], .03, .01) for t in (.56, .69)]
        curve([(.05, -.2, -.34), (.16, -.32, -.42), (.14, -.34, -.6)], .02, M['tr'])
    if k == 1:
        T.ring(.02, .1, M['c2'], .03); T.ring(.07, .025, M['tr'], .035); T.band(lambda u: (F, .1+.5*u), .05, M['tr'], .02); gem((0, -.42, -.52), .07, M['ge']); T.ring(.58, .04, M['tr'], .03); ball((0, -.94, -.17), .055, M['tr'])
        for i in range(3): leaf((.18, .06+.03*i, -.1-.1*i), (.8, .5, .5-.25*i), .34, .07, M['tr'] if i % 2 else M['c2'], -.1)
    if k == 2:
        for j in range(8): T.ring(.07+.042*j, .06, M['le'], .03, .0, .01*(-1)**j)
        for j in range(3): ball((.0, -.285+.02*j, .42-.26*j), .06, M['tr'], (1.3, .5, .8))
        T.plate(F-1.2, F+1.2, .70, .93, M['me'], .015, .025, lambda v: 1-.5*v); gem((0, -.27, .62), .075, M['ge'])
        for i in range(5): a = -1.3+i*.65; leaf(T.at(F+a, .02), (a*.55, -.3+.1*abs(a), -.9), .5, .08, M['me'] if i % 2 else M['c2'], .1)
    if k == 3:
        T.plate(F-1.3, F+1.3, .66, .94, M['me'], .02, .035, lambda v: 1-.35*v); T.ring(.03, .13, M['c'], .05, .01, 0, .01)
        for t in (.12, .22): T.ring(t, .07, M['le'], .04, .02); ball(T.at(F+.5, t)+T.normal(F+.5, t)*.07, .055, M['me'], (1, .6, 1))
        T.ring(.44, .07, M['le'], .04, .02); [curve([(-.09, -.24-.06*j, -.2-.12*j), (.09, -.24-.06*j, -.24-.12*j)], .016, M['tr']) for j in range(3)]
        [ball(T.at(F+s*1.0, .72)+T.normal(F+s*1.0, .72)*.05, .024, M['ge']) for s in (-1, 1)]
    if k >= 4:
        T.plate(F-1.7, F+1.7, .03, .36, M['me'], .025, .04, lambda v: 1-.12*v, .03, 30, .05)
        for j in range(5): T.plate(F-1.35, F+1.35, .43+.105*j, .56+.105*j, M['me'], .045-.006*j, .03, lambda v: 1-.1*v, .015, 16)
        T.ring(.03, .07, M['tr'], .035, .045); T.ring(.36, .05, M['tr'], .035, .04)
    if k == 4:
        T.band(lambda u: (F, .06+.28*u), .035, M['tr'], .03, .09); ball(T.at(0, .40)+V((.05, 0, 0)), .08, M['tr'], (.5, 1, 1)); gem(T.at(F, .10)+V((0, -.13, 0)), .07, M['ge'])
        for i in range(3): leaf(T.at(.2, .34-.05*i)+V((.03, .02, 0)), (.55, .75, .55+.25*i), .42-.05*i, .08, M['tr'], -.1)
    if k == 5:
        leaf(T.at(F, .10)+V((0, -.07, 0)), (0, -.32, 1), .46, .16, M['tr'], -.08); gem(T.at(F, .10)+V((0, -.16, .04)), .09, M['ge'])
        for s in (-1, 1): T.band(lambda u, s=s: (F+s*(1.1-1.05*u), .06+.28*u), .04, M['tr'], .03, .06)
        for i in range(3): leaf(T.at(.1, .10+.08*i)+V((.03, .0, 0)), (.75, .5, .7), .36-.05*i, .08, M['tr'], -.1)
        curve([(0, -.86, -.7), (0, -1.02, -.66), (0, -1.14, -.52)], .08, M['tr'], lambda u: (1-u)**.8+.03); T.ring(.80, .05, M['tr'], .03, .03, th0=F-1.3, th1=F+1.3)
    shift(n0, Matrix.Translation((-.36, .1, .05)) @ Matrix.Rotation(-.42, 4, 'Z')); n1_ = len(OBJ)
    for o in list(OBJ[n0:]): c = o.copy(); bpy.context.collection.objects.link(c); c.matrix_basis = Matrix.Translation((.72, .32, .12)) @ o.matrix_basis; OBJ.append(c)

# ---------- sahne
PARTS = [head, body, legs, hands, feet]
VIEW = [(1.12, (0, 0, .02)), (1.16, (0, 0, -.08)), (1.05, (0, 0, -.04)), (1.06, (0, 0, -.08)), (1.0, (0, 0, -.02))]
def light(loc, e, size, col):
    d = bpy.data.lights.new('l', 'AREA'); d.energy = e; d.size = size; d.color = col; o = bpy.data.objects.new('l', d); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (-V(loc)).to_track_quat('-Z', 'Y').to_euler()
def shot(r, c, path, px=512, spp=48):
    OBJ.clear(); random.seed(r*7+c); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .115, .15, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .32
    M = kit(c); M['skin'] = mat('ten', (.045, .035, .032), .7, bump=.2)
    PARTS[r](c, M)
    bpy.context.view_layer.update(); lo = V((9,)*3); hi = -lo; dg = bpy.context.evaluated_depsgraph_get()
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); s.camera = co
    el = [.10, .10, .06, .10, .30][r]; d = V((.16 if r < 3 else 0, -cos(el), sin(el))).normalized(); co.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); R = co.rotation_euler.to_matrix(); X, Y = R @ V((1, 0, 0)), R @ V((0, 1, 0))
    xs = []; ys = []
    for o in OBJ:
        e = o.evaluated_get(dg)
        for b in e.bound_box: p = o.matrix_world @ V(b); xs.append(p.dot(X)); ys.append(p.dot(Y))
    sz = max(max(xs)-min(xs), max(ys)-min(ys)); mx, my = (max(xs)+min(xs))/2, (max(ys)+min(ys))/2
    cam.ortho_scale = sz*1.03; co.location = X*mx+Y*my+d*8
    light((-2.8, -3.0, 3.8), 300, 1.1, (1, .84, .64)); light((3.2, 1.8, 1.6), 230, 1.0, (.42, .58, 1)); light((2.4, -3.6, -.4), 20, 2.5, (.7, .78, 1)); light((-3, 2.2, .3), 110, 1.2, (1, .5, .26))
    s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.render.resolution_x = s.render.resolution_y = px; s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = path; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    want = [tuple(map(int, a.split(','))) for a in sys.argv[2:]] or [(r, c) for r in range(5) for c in range(6)]
    px, spp = int(os.environ.get('PX', 512)), int(os.environ.get('SPP', 48))
    for r, c in want: shot(r, c, f'{OUT}/{r}_{c}.png', px, spp)
    if len(want) == 30 or os.environ.get('SHEET'):
        from PIL import Image
        a = Image.new('RGB', (1536, 1280), (5, 4, 4))
        for r in range(5):
            for c in range(6):
                if os.path.exists(f'{OUT}/{r}_{c}.png'):
                    from PIL import ImageEnhance, ImageFilter
                    i = Image.open(f'{OUT}/{r}_{c}.png').resize((244, 244), Image.LANCZOS); m = i.getchannel('A'); q = i.convert('RGB').filter(ImageFilter.UnsharpMask(2, 55, 2))
                    q = ImageEnhance.Contrast(ImageEnhance.Color(q).enhance(.92)).enhance(1.12)
                    # Koyu parçalar siyah yuvada kaybolmasın: kademenin renginde çok hafif bir hale
                    h = Image.new('L', (256, 256), 0); h.paste(m, (6, 6)); h = h.filter(ImageFilter.GaussianBlur(11)).point(lambda v: int(v*.34))
                    a.paste(Image.new('RGB', (256, 256), [(46, 38, 28), (16, 44, 44), (44, 26, 62), (48, 32, 20), (26, 38, 62), (66, 20, 14)][c]), (c*256, r*256), h); a.paste(q, (c*256+6, r*256+6), m)
        a.save(OUT+'/sheet.png'); a.save(os.path.join(os.path.dirname(__file__), '../art/armor.webp'), quality=92)
