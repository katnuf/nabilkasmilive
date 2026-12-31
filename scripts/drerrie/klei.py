"""Gereedschap om de modellen van De Snitch te maken met Blender (pip install bpy).
Assen zijn meteen die van het spel: x rechts, y omhoog, z naar de kijker. Kleur zit in de hoekpunten, geen plaatjes nodig.
Soorten verf: mat, trui (krijgt de spelerskleur), huid (krijgt de huidskleur), lak, goud, gloei (geeft licht)."""
import bpy, bmesh, math, numpy as np, json, base64, sys
from mathutils import Vector, Matrix, Euler, noise
SOORT = dict(mat=255, trui=220, huid=190, lak=150, goud=100, gloei=30)
sin, cos, pi, tau = math.sin, math.cos, math.pi, math.tau
def hex3(h):
    if not isinstance(h, str): return tuple(h)
    h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) / 255 for i in (0, 2, 4))
def meng(a, b, t): a, b = hex3(a), hex3(b); return tuple(x + (y - x) * t for x, y in zip(a, b))
def leeg():
    bpy.ops.wm.read_factory_settings(use_empty=True)
leeg()

# ---------- vormen: allemaal (punten, vlakken) ----------
class Vorm:
    def __init__(s, v, f): s.v = np.asarray(v, float).reshape(-1, 3); s.f = [tuple(q) for q in f]
    def kopie(s): return Vorm(s.v.copy(), list(s.f))
    def zet(s, x=0, y=0, z=0): s.v = s.v + np.array([x, y, z]); return s
    def schaal(s, x=1, y=None, z=None):
        y = x if y is None else y; z = x if z is None else z; s.v = s.v * np.array([x, y, z])
        if x * y * z < 0: s.f = [q[::-1] for q in s.f]
        return s
    def draai(s, x=0, y=0, z=0, graden=True):
        k = pi / 180 if graden else 1; m = np.array(Euler((x * k, y * k, z * k), 'XYZ').to_matrix()); s.v = s.v @ m.T; return s
    def buig(s, fn): s.v = np.array([fn(*p) for p in s.v], float); return s
    def __add__(s, o): n = len(s.v); return Vorm(np.vstack([s.v, o.v]), s.f + [tuple(i + n for i in q) for q in o.f])
    def rond(s, stap=1, scherp=None):
        """Catmull-Clark via Blender"""
        me = bpy.data.meshes.new('t'); me.from_pydata([tuple(p) for p in s.v], [], s.f); return _mod(me, [('SUBSURF', dict(levels=stap, render_levels=stap))])
def _mod(me, mods):
    o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o)
    for t, kw in mods:
        m = o.modifiers.new(t, t)
        for k, w in kw.items(): setattr(m, k, w)
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = o.evaluated_get(dg); q = e.to_mesh()
    r = Vorm([tuple(p.co) for p in q.vertices], [tuple(p.vertices) for p in q.polygons]); e.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return r

def bol(rx=1, ry=None, rz=None, n=28, r=18, fn=None):
    ry = rx if ry is None else ry; rz = rx if rz is None else rz; v = [(0, ry, 0)]; f = []
    for i in range(1, r):
        a = pi * i / r
        for j in range(n): b = tau * j / n; v.append((rx * sin(a) * sin(b), ry * cos(a), rz * sin(a) * cos(b)))
    v.append((0, -ry, 0)); L = len(v) - 1; k = lambda i, j: 1 + (i - 1) * n + j % n
    for j in range(n): f.append((0, k(1, j), k(1, j + 1))); f.append((L, k(r - 1, j + 1), k(r - 1, j)))
    for i in range(1, r - 1):
        for j in range(n): f.append((k(i, j), k(i + 1, j), k(i + 1, j + 1), k(i, j + 1)))
    q = Vorm(v, f); return q.buig(fn) if fn else q
def doos(x, y, z, rand=.03, seg=2, waar=(0, 0, 0)):
    a, b, c = x / 2, y / 2, z / 2; v = [(-a, -b, -c), (a, -b, -c), (a, b, -c), (-a, b, -c), (-a, -b, c), (a, -b, c), (a, b, c), (-a, b, c)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (0, 4, 7, 3)]
    if rand <= 0: q = Vorm(v, f)
    else: me = bpy.data.meshes.new('t'); me.from_pydata(v, [], f); q = _mod(me, [('BEVEL', dict(width=min(rand, min(a, b, c) * .98), segments=seg, limit_method='NONE'))])
    return q.zet(*waar)
def raster(b, h, nx, ny, waar=(0, 0, 0)):
    """vlak naar de kijker, fijn verdeeld zodat de schaduw in de hoekjes mooi verloopt"""
    return Vorm([((i / nx - .5) * b, (j / ny - .5) * h, 0) for j in range(ny + 1) for i in range(nx + 1)], [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]).zet(*waar)
def draaibank(prof, n=32, dicht=False, fn=None, kap=True):
    """prof: [(straal, hoogte)...] van onder naar boven, draait om y"""
    v = []; f = []; m = len(prof)
    for r, y in prof:
        for j in range(n): b = tau * j / n; v.append((r * sin(b), y, r * cos(b)))
    k = lambda i, j: (i % m) * n + j % n
    for i in range(m if dicht else m - 1):
        for j in range(n): f.append((k(i, j), k(i, j + 1), k(i + 1, j + 1), k(i + 1, j)))
    if not dicht and kap:
        if prof[0][0] > 1e-4: f.append(tuple(k(0, j) for j in range(n))[::-1])
        if prof[-1][0] > 1e-4: f.append(tuple(k(m - 1, j) for j in range(n)))
    q = Vorm(v, f); return q.buig(fn) if fn else q
def cil(r, h, rand=.03, n=28, r2=None, seg=3, waar=(0, 0, 0)):
    r2 = r if r2 is None else r2; p = [(0, 0)]; b = min(rand, h / 2.05, r * .9, r2 * .9)
    for i in range(seg + 1): a = pi / 2 * i / seg; p.append((r - b + b * sin(a), b - b * cos(a)))
    for i in range(seg + 1): a = pi / 2 * i / seg; p.append((r2 - b + b * cos(a), h - b + b * sin(a)))
    p.append((0, h)); return draaibank(p[1:-1], n).zet(*waar)
def vloei(pts, n):
    """Catmull-Rom door punten (elke rij ook met extra waarden, zoals de straal)"""
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); u = np.linspace(0, len(pts) - 1 - 1e-9, n); r = []
    for t in u:
        i = int(t); t -= i; a, b, c, d = P[i:i + 4]; r.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(r)
def buis(pts, r=None, n=12, stap=24, glad=True, groef=0, groeven=7, draaiing=0, plat=1, dicht=False, kap=True):
    """pts: [(x,y,z,straal)...] of [(x,y,z)...] met r"""
    P = np.array([tuple(p) + ((r,) if len(p) == 3 else ()) for p in pts], float)
    if glad and len(P) > 2 or glad and stap > 2: 
        if dicht:
            k = max(1, round(56 / len(P))); P = np.vstack([P[-1:], P, P[:2]]); q = vloei(P, (len(P) - 1) * k + 1); P = q[k:-k][:-1]
        else: P = vloei(P, stap)
    m = len(P); C, R = P[:, :3], P[:, 3]; T = np.gradient(C, axis=0) if not dicht else np.roll(C, -1, 0) - np.roll(C, 1, 0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
    a = np.array([0, 0, 1.]) if abs(T[0][2]) < .9 else np.array([1., 0, 0]); N = np.cross(np.cross(T[0], a), T[0]); v = []; f = []
    for i in range(m):
        N = N - T[i] * (N @ T[i]); N /= np.linalg.norm(N) + 1e-9; B = np.cross(T[i], N)
        for j in range(n): b = tau * j / n; g = 1 + groef * cos(groeven * b + draaiing * i / m); v.append(C[i] + R[i] * g * (N * cos(b) * plat + B * sin(b)))
    k = lambda i, j: (i % m) * n + j % n
    for i in range(m if dicht else m - 1):
        for j in range(n): f.append((k(i, j), k(i, j + 1), k(i + 1, j + 1), k(i + 1, j)))
    q = Vorm(np.array(v), f)
    if kap and not dicht: # ronde uiteinden
        for i, s in ((0, -1), (m - 1, 1)):
            L = len(q.v); c = C[i] + s * T[i] * R[i] * .75; ring = q.v[i * n:(i + 1) * n]; mid = C[i] + (ring - C[i]) * .72 + s * T[i] * R[i] * .5
            q.v = np.vstack([q.v, mid, c]); w = lambda j: L + j % n
            for j in range(n):
                a = (k(i, j), k(i, j + 1), w(j + 1), w(j)); b = (w(j), w(j + 1), L + n)
                q.f += [a, b] if s > 0 else [a[::-1], b[::-1]]
    return q
def plak(poly, diep, rand=.02, seg=2):
    """platte vorm [(x,y)...] uitgetrokken in z, met afgeronde rand"""
    cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; ls = poly if isinstance(poly[0][0], (tuple, list, np.ndarray)) else [poly]
    for l in ls:
        s = cu.splines.new('POLY'); s.points.add(len(l) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, l): p.co = (q[0], q[1], 0, 1)
    cu.extrude = max(0, diep / 2 - rand); cu.bevel_depth = rand; cu.bevel_resolution = seg; cu.offset = -rand; return _curve(cu)
def _curve(cu):
    o = bpy.data.objects.new('p', cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = o.evaluated_get(dg); m = e.to_mesh()
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.index_update()
    r = Vorm([tuple(p.co) for p in bm.verts], [tuple(p.index for p in q.verts) for q in bm.faces]); bm.free(); e.to_mesh_clear(); bpy.data.objects.remove(o); return r
LETTER = None
def tekst(t, maat=1, diep=.1, rand=.015, pad=None, breed=1, spatie=1.08):
    global LETTER
    if pad: LETTER = bpy.data.fonts.load(pad)
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = t; cu.size = maat; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    if LETTER: cu.font = LETTER
    cu.space_character = spatie; cu.offset = -rand; cu.extrude = max(0, diep / 2 - rand); cu.bevel_depth = rand; cu.bevel_resolution = 1; cu.resolution_u = 3; q = _curve(cu); return q.schaal(breed, 1, 1)

# ---------- een model: vormen met verf, daarna schaduw in de hoekjes bakken ----------
MODELLEN = {}
class Model:
    def __init__(s, naam, p=(0, 0, 0), ao=.62, ver=.6, hoek=42, buren=None): s.naam, s.p, s.ao, s.ver, s.hoek, s.buren = naam, p, ao, ver, hoek, buren or []; s.d = []; MODELLEN[naam] = s
    def __call__(s, vorm, kleur='#ffffff', soort='mat', hoek=None):
        """kleur: '#hex' of functie (midden van het vlak) -> '#hex' of ('#hex', soort)"""
        s.d.append((vorm, kleur, soort, hoek or s.hoek)); return s
def _bereken(m):
    V, F, K, H, nv = [], [], [], [], 0
    for vorm, kleur, soort, hoek in m.d:
        c0 = None if callable(kleur) else hex3(kleur)
        for q in vorm.f:
            if callable(kleur):
                r = kleur(*vorm.v[list(q)].mean(0)); c, so = (r[0], r[1]) if isinstance(r, tuple) and isinstance(r[1], str) else (r, soort); c = hex3(c)
            else: c, so = c0, soort
            F.append([i + nv for i in q]); K.append((*c, SOORT[so] / 255)); H.append(hoek)
        V.append(vorm.v); nv += len(vorm.v)
    return np.vstack(V), F, np.array(K), np.array(H)
def _normalen(V, F, H):
    """hoeknormalen: vlakken gewogen naar grootte, met harde kanten boven de hoek"""
    nf = len(F); vn = np.zeros((nf, 3)); 
    for i, q in enumerate(F):
        p = V[q]; vn[i] = np.cross(p - p[0], np.roll(p, -1, 0) - p[0]).sum(0)
    A = np.linalg.norm(vn, axis=1); N = vn / (A[:, None] + 1e-12)
    cf = np.concatenate([[i] * len(q) for i, q in enumerate(F)]); cv = np.concatenate(F); orde = np.argsort(cv, kind='stable'); sv = cv[orde]; begin = np.searchsorted(sv, np.arange(len(V))); eind = np.searchsorted(sv, np.arange(len(V)), 'right')
    val = (eind - begin)[cv]; ci = np.repeat(np.arange(len(cv)), val); start = np.repeat(begin[cv], val); off = np.arange(len(ci)) - np.repeat(np.cumsum(val) - val, val)
    g = cf[orde[start + off]]; f = cf[ci]; goed = (N[f] * N[g]).sum(1) > np.cos(np.radians(H[f])); w = vn[g] * goed[:, None]
    out = np.zeros((len(cv), 3)); np.add.at(out, ci, w); out /= np.linalg.norm(out, axis=1)[:, None] + 1e-12; return out, cf, cv, N
def _ao(V, F, m, monsters):
    sc = bpy.context.scene; me = bpy.data.meshes.new(m.naam); me.from_pydata(V.tolist(), [], F); o = bpy.data.objects.new(m.naam, me); sc.collection.objects.link(o); extra = []
    for b in m.buren:
        bm = bpy.data.meshes.new('b'); bm.from_pydata(b.v.tolist(), [], b.f); bo = bpy.data.objects.new('b', bm); sc.collection.objects.link(bo); extra.append(bo)
    me.polygons.foreach_set('use_smooth', [True] * len(F)); at = me.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = at; me.color_attributes.render_color_index = 0
    mat = bpy.data.materials.new('m'); me.materials.append(mat); sc.render.engine = 'CYCLES'; sc.cycles.samples = monsters; sc.cycles.device = 'CPU'
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = m.ver; sc.render.bake.target = 'VERTEX_COLORS'
    for q in sc.collection.objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO')
    a = np.empty(len(at.data) * 4, np.float32); at.data.foreach_get('color', a); a = a.reshape(-1, 4)[:, 0].copy()
    for q in [o, *extra]: bpy.data.objects.remove(q)
    return a
def bak(m, monsters=48):
    V, F, K, H = _bereken(m); N, cf, cv, _ = _normalen(V, F, H); ao = _ao(V, F, m, monsters) if m.ao > 0 else np.ones(len(cv))
    # per hoekpunt middelen, dan geeft het geen vlekken
    som = np.zeros(len(V)); tel = np.zeros(len(V)); np.add.at(som, cv, ao); np.add.at(tel, cv, 1); ao = (som / np.maximum(tel, 1))[cv]; ao = np.clip(ao, 0, 1); f = 1 - m.ao * (1 - ao)
    C = K[cf].copy(); C[:, :3] *= f[:, None]; C[C[:, 3] < .2, :3] = K[cf][C[:, 3] < .2, :3]
    # driehoeken
    n0 = np.cumsum([0] + [len(q) for q in F]); tri = []
    for i, q in enumerate(F):
        b = n0[i]; L = len(q)
        if L <= 4: tri += [(b, b + j, b + j + 1) for j in range(1, L - 1)]
        else:
            from mathutils.geometry import tessellate_polygon
            t = tessellate_polygon([[Vector(V[k]) for k in q]]); nn = np.cross(*(np.array(V[q[t[0][j]]]) - V[q[t[0][0]]] for j in (1, 2))) if t else 0
            nq = np.cross(V[q] - V[q[0]], np.roll(V[q], -1, 0) - V[q[0]]).sum(0); s = 1 if t and nn @ nq > 0 else -1; tri += [(b + x, b + y, b + z)[::s] for x, y, z in t]
    s = float(np.abs(V).max()) or 1; pos = np.round(V[cv] / s * 32767).astype(np.int16); nor = np.round(N * 127).astype(np.int8); col = np.round(np.clip(C, 0, 1) * 255).astype(np.uint8)
    rij = np.hstack([pos.astype(np.int32), nor.astype(np.int32), col.astype(np.int32)]); u, inv = np.unique(rij, axis=0, return_inverse=True); idx = inv.reshape(-1)[np.array(tri).reshape(-1)]
    return dict(v=len(u), i=len(idx), s=round(s, 5), p=[round(float(x), 4) for x in m.p], pos=u[:, :3].astype(np.int16), nor=u[:, 3:6].astype(np.int8), col=u[:, 6:].astype(np.uint8), idx=idx)
def schrijf(pad, namen=None, monsters=48, info=None):
    lijst = {}; buf = bytearray()
    for n, m in MODELLEN.items():
        if namen and n not in namen: continue
        r = bak(m, monsters); e = dict(o=len(buf), v=r['v'], i=r['i'], s=r['s'], p=r['p'], b=int(r['v'] > 65535)); lijst[n] = e
        buf += np.hstack([r['pos'], np.zeros((r['v'], 1), np.int16)]).tobytes(); buf += np.hstack([r['nor'], np.zeros((r['v'], 1), np.int8)]).tobytes(); buf += r['col'].tobytes(); buf += r['idx'].astype(np.uint32 if e['b'] else np.uint16).tobytes()
        while len(buf) % 4: buf += b'\0'
    if info: lijst.update(info)
    open(pad, 'w').write('// 3D-modellen van De Snitch, gemaakt in Blender met blender/*.py. Niet met de hand aanpassen.\nexport const lijst=' + json.dumps(lijst, separators=(',', ':')) + ';\nexport const data="' + base64.b64encode(bytes(buf)).decode() + '";\n')
    print(pad, len(lijst), 'modellen', sum(e.get('v', 0) for e in lijst.values()), 'punten', round(len(buf) / 1e6, 2), 'MB')
