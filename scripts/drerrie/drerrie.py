"""Modellen voor De Slimste Drerrie: professor Drerrie, drie spelers en de denkzaal. Zelfde klei als De Snitch (klei.py en figuren.py)."""
import sys, os
from klei import *
import figuren as F
from figuren import pr, ROMP, HEUP, PP, hoed, snor, TR, W, GOUD, CREME, ei, lijf
HIER = os.path.dirname(os.path.abspath(__file__)); tekst('A', pad=os.path.join(HIER, 'lilita.ttf'))
R = np.random.default_rng(11)
OR, OR2, NACHT, BLAUW, LUCHT, GEEL = '#ff6a14', '#ff9a2a', '#1a2a6e', '#2f56dd', '#4aa8ff', '#ffc93a'
HOUT, HOUT2, HOUT3 = '#b86a34', '#9a5128', '#d98a48'
tint = lambda k, d=.07: tuple(min(1, max(0, x * (1 + R.uniform(-d, d)))) for x in hex3(k))
def snorvorm(b=1, h=1):
    r = []
    for x, y in [(0, .16), (.18, .24), (.42, .2), (.62, .02), (.8, -.02), (1.0, .2), (.92, -.12), (.7, -.26), (.44, -.24), (.2, -.12), (0, -.06)]: r.append((x * b, y * h))
    v = vloei(r, 40); v = [(max(0, x), y) for x, y in v]; return [tuple(p) for p in v] + [(-x, y) for x, y in v[::-1]][1:-1]
# ---------------- professor ----------------
snor('snor_prof', dict(p=[(-.02, .02, .05, .075), (.13, .015, .085, .125), (.31, -.05, .055, .14), (.51, -.05, -.03, .112), (.68, .08, -.1, .072), (.76, .32, -.13, .04), (.775, .62, -.13, .008)], n=20, s=52, k=8, g=.06))
m = Model('lijf_prof', (0, HEUP, 0)); JAS = lambda x, y, z: ('#16245c', 'mat') if y < -.01 else ('#fff8ea', 'mat') if z > 0 and abs(x) < .155 * (y - .06) * 1.55 else (BLAUW, 'mat')
m(draaibank([(.02, -.121)] + [(float(np.interp(y, PP[:, 1], PP[:, 0])), y) for y in np.arange(-.12, .85, .018)], 140).schaal(1, 1, .86), JAS)
for s in (1, -1):
    m(buis([(.03 * s, .08, .462, .02), (.13 * s, .42, .445, .056), (.2 * s, .69, .33, .06), (.16 * s, .82, .2, .03)], n=10, stap=22, plat=.45), '#4a72f5')
    m(buis([(.02 * s, .78, .3, .03), (.1 * s, .8, .3, .085), (.2 * s, .785, .27, .1), (.225 * s, .78, .26, .06)], n=14, stap=14, plat=.55), OR, 'lak')
m(bol(.052, .055, .05).zet(0, .785, .325), OR2, 'lak')
for y in (.1, .24): m(cil(.03, .02, .008, 16).draai(90).zet(.0, y, .462 - .02 * (y > .2)), GOUD, 'goud')
m(plak([(-.07, 0), (.07, 0), (.075, .06), (.03, .1), (0, .06), (-.03, .11), (-.075, .05)], .03, .008).draai(-8, 24).zet(.27, .43, .37), OR, 'lak')
def bril(naam, r, kl, soort, z=.6, dik=.034):
    m = Model(naam, ver=.2, ao=.3)
    for s in (1, -1):
        m(buis([(.205 * s + r * sin(a), .7 + r * cos(a), z - .1 * abs(.205 * s + r * sin(a)), dik) for a in np.linspace(0, tau, 41)[:-1]], n=10, dicht=True), kl, soort); m(buis([((.205 + r) * s, .74, z - .04, .022), (.6 * s, .74, .3, .022), (.63 * s, .7, 0, .022)], n=8, stap=16), kl, soort)
    m(buis([(-.03, .75, z + .01, .026), (0, .772, z + .02, .028), (.03, .75, z + .01, .026)], n=8, stap=8), kl, soort)
bril('bril_prof', .215, OR, 'lak')
m = hoed('h_prof', ao=.6); m(draaibank(pr([(.6, .0), (.625, .02), (.63, .2), (.6, .4), (.5, .47)][:]), 56, kap=False).schaal(1, 1, .96).zet(0, .86, 0), '#27348a'); m(draaibank([(.632, .02), (.645, .03), (.645, .09), (.634, .1)], 56).schaal(1, 1, .96).zet(0, .86, 0), '#3b55c8')
m(doos(1.62, .085, 1.62, .03, 3).buig(lambda x, y, z: (x, y - .05 * (abs(x) + abs(z)) ** 2 * .5, z)).draai(0, 45).draai(-7).zet(0, 1.36, -.02), '#2b3f9e'); m(doos(1.5, .012, 1.5, .004, 1).buig(lambda x, y, z: (x, y - .05 * (abs(x) + abs(z)) ** 2 * .5, z)).draai(0, 45).draai(-7).zet(0, 1.405, -.02), '#3a52c2')
m(bol(.07, .045, .07).zet(0, 1.42, -.02), OR, 'lak'); m(buis([(0, 1.43, -.02, .022), (.3, 1.43, .14, .022), (.62, 1.36, .34, .022), (.76, 1.29, .4, .022)], n=8, stap=20), OR, 'lak')
m = Model('kwast', ver=.3); m(buis([(0, .02, 0, .02), (.01, -.12, 0, .02), (0, -.24, 0, .02)], n=8, stap=10), OR, 'lak'); m(bol(.065, .06, .065).zet(0, -.27, 0), OR2, 'lak'); m(draaibank([(.05, 0), (.075, -.05), (.1, -.2), (.115, -.33), (.09, -.345), (0, -.33)][::-1], 28).buig(lambda x, y, z: (x * (1 + .07 * cos(9 * math.atan2(x, z))), y, z * (1 + .07 * cos(9 * math.atan2(x, z))))).zet(0, -.3, 0), OR)
# ---------------- haar van de spelers ----------------
m = hoed('haar_krul', ao=.75, ver=.25)
n = 150
for i in range(n):
    y = 1 - 1.12 * (i + .5) / n; r = math.sqrt(max(0, 1 - y * y)); a = i * 2.39996; x, z = r * sin(a), r * cos(a)
    if y < .52 and z > .34 - .1 * (y < .2): continue
    if y < .1 and z > -.05: continue
    q = R.uniform(.105, .135); m(bol(q, q, q, 12, 9).zet(x * .6, .62 + y * .64, z * .56 - .02), W, 'trui')
m = hoed('haar_kuif', ao=.7)
for i in range(13):
    t = i / 12 - .5; a = t * 2.2
    m(buis([(.02 + t * .16, .98, .5 - abs(t) * .1, .05), (.06 + t * .5, 1.2 + .06 * cos(a), .56 - abs(t) * .16, .12), (.1 + t * .95, 1.33 + .05 * cos(a), .28 - abs(t) * .1, .15), (.06 + t * 1.12, 1.2 - .1 * abs(t), -.12, .16), (t * 1.15, .9 - .1 * abs(t), -.46 + abs(t) * .2, .12), (t * 1.05, .6, -.5 + abs(t) * .3, .04)], n=14, stap=30, groef=.07, groeven=5), W, 'trui')
for s in (1, -1): m(bol(.09, .3, .34, 20, 14).zet(.56 * s, .8, -.12), W, 'trui')
m = hoed('haar_vlak', ao=.7); m(doos(1.16, .62, 1.0, .16, 4).buig(lambda x, y, z: (x * (1 + .16 * (y + .3)), y + .04 * cos(x * 3), z * (1 + .1 * (y + .3)))).zet(0, 1.17, -.06), W, 'trui')
for s in (1, -1): m(bol(.08, .26, .36, 20, 14).zet(.565 * s, .82, -.1), TR(.86), 'trui')
m(bol(.52, .4, .12, 28, 14).zet(0, .72, -.47), TR(.86), 'trui')
for i in range(26): a = R.uniform(0, tau); q = R.uniform(0, 1) ** .5; m(bol(.07, .05, .07, 10, 7).zet(.52 * q * sin(a), 1.49, -.06 + .44 * q * cos(a)), W, 'trui')
# ---------------- lessenaar met lamp ----------------
m = Model('lessenaar', ver=.6); B = lambda y: .86 + .1 * y
def taps(x, y, z): k = B(y + .56); return x * k, y, z * (.9 + .12 * (y + .56))
m(doos(2.1, 1.12, .86, .12, 4).buig(taps).zet(0, .58, 0), W, 'trui'); m(doos(2.24, .16, 1.06, .07, 3).zet(0, 1.2, 0), CREME); m(doos(2.1, .06, .92, .03, 2).zet(0, 1.3, 0), '#24357f', 'lak'); m(doos(2.0, .14, .98, .05, 3).zet(0, .08, 0), '#16245c', 'lak')
m(doos(1.5, .7, .06, .05, 3).zet(0, .62, .425), TR(.8), 'trui'); m(plak(snorvorm(.56, .8), .1, .03, 3).zet(0, .62, .475), CREME, 'lak')
for x in (-.86, .86): 
    for y in (.36, .84): m(bol(.045, .045, .03).zet(x * (.87 + .1 * y), y, .43), GOUD, 'goud')
m(cil(.2, .06, .02, 32).zet(-.62, 1.33, .12), GOUD, 'goud'); m(cil(.17, .1, .03, 32).zet(-.62, 1.33, .12), '#16245c', 'lak')
m = Model('knopje', ver=.1); m(draaibank(pr([(.15, 0), (.16, .02), (.15, .08), (.08, .125), (.01, .13)]), 32), '#ff3d2e', 'lak')
m = Model('lampvoet', ver=.2); m(cil(.13, .05, .02, 24), GOUD, 'goud'); m(cil(.035, .3, .01, 14).zet(0, .03), GOUD, 'goud')
for i in range(3): m(draaibank([(.095, 0), (.112, .02), (.112, .035), (.095, .055)], 28).zet(0, .3 + .05 * i, 0), '#aab4cf', 'goud')
PEER = [(.07, 0), (.085, .03), (.1, .09), (.16, .2), (.215, .32), (.225, .43), (.19, .55), (.11, .63), (.01, .655)]
m = Model('peer', ao=0); m(draaibank(pr(PEER), 36), '#ffd84a', 'gloei'); m(bol(.05, .09, .02).draai(0, 30, 18).zet(-.1, .47, .165), '#fff8dc', 'gloei')
m = Model('peer_uit', ao=.2, ver=.1); m(draaibank(pr(PEER), 36), '#8fa3d8', 'lak'); m(bol(.045, .08, .02).draai(0, 30, 18).zet(-.1, .47, .165), '#f0f4ff', 'gloei')
# ---------------- de grote snorlamp aan de muur ----------------
G = [(.42, 0), (.5, .16), (.62, .46), (.95, 1.0), (1.32, 1.6), (1.46, 2.25), (1.32, 2.95), (.9, 3.5), (.42, 3.75), (.01, 3.8)]
m = Model('snorlamp', ao=.12, ver=.5); m(draaibank(pr(G), 72).schaal(1, 1, .5), lambda x, y, z: meng('#ffb52a', '#ffe98a', min(1, max(0, (y - .2) / 2.4)) * (1 - .35 * min(1, abs(x) / 1.4))), 'gloei')
m(bol(.2, .5, .06).draai(0, -20, 20).zet(-.8, 2.75, .5), '#fff9e0', 'gloei')
m = Model('snorlamp_snor', ver=.4); m(plak(snorvorm(1.35, 1.7), .34, .12, 5).buig(lambda x, y, z: (x, y, z - .16 * x * x)).zet(0, 1.95, .98), '#3a1d10', 'lak')
m = Model('snorlamp_voet', ver=.4); 
for i in range(4): m(draaibank([(.42 - .03 * i, 0), (.5 - .035 * i, .05), (.5 - .035 * i, .13), (.42 - .03 * i, .19)][:], 40).zet(0, -.2 - .2 * i, 0), '#c3cce4', 'goud')
m(cil(.2, .16, .06, 28).zet(0, -1.02, 0), '#16245c', 'lak')
m = Model('straal', ao=0); m(buis([(0, 0, 0, .1), (0, .4, 0, .12), (0, .8, 0, .1)], n=14, stap=12), '#ffc93a', 'gloei')
# ---------------- boekenkast ----------------
BOEK = [OR, OR, OR2, '#fff0d2', '#fff0d2', LUCHT, LUCHT, '#2f56dd', '#3fc3b0', GEEL, '#f04a3a', '#7a5cf0']
def boekenrij(m, x0, x1, y, z, hmax, dicht=.96):
    x = x0
    while x < x1 - .1:
        d = R.uniform(.1, .2); h = hmax * R.uniform(.68, .95); k = tint(BOEK[R.integers(len(BOEK))]); g = R.uniform(.5, .64)
        if x + d > x1: break
        if R.random() < .06:
            n = R.integers(2, 4); L = R.uniform(.5, .64); y0 = y
            if x + L > x1: break
            for _ in range(n): q = R.uniform(.09, .14); m(doos(L, q, .5, .02, 1).zet(x + L / 2 + R.uniform(-.03, .03), y0 + q / 2, z), tint(BOEK[R.integers(len(BOEK))])); y0 += q
            x += L + .04; continue
        s = 9 if R.random() < .07 else 0; q = doos(d, h, g, .025, 1); 
        if s: q = q.zet(0, h / 2, 0).draai(0, 0, s).zet(0, -h / 2, 0); x += .1
        m(q.zet(x + d / 2, y + h / 2, z), k)
        if R.random() < .6: m(doos(d * 1.02, .035, g * 1.01, .004, 1).zet(x + d / 2, y + h * .8, z), GEEL if k[2] > .5 else CREME) if not s else None
        x += d + .012
for v in range(3):
    m = Model('kast%d' % v, ver=.7, ao=.75); b, h, L = 3.0, 6.2, 5
    m(doos(b, h, .1, .02).zet(0, h / 2, -.4), '#6b3a22'); 
    for s in (1, -1): m(doos(.18, h + .1, .92, .04).zet(s * (b / 2 - .05), h / 2, 0), HOUT); m(doos(.24, .3, 1.0, .05).zet(s * (b / 2 - .05), .15, 0), HOUT2)
    for i in range(L + 1): m(doos(b - .1, .13, .88, .035).zet(0, .28 + i * (h - .42) / L, 0), HOUT3 if i else HOUT)
    m(doos(b + .26, .26, 1.1, .08, 3).zet(0, h + .1, 0), HOUT3); m(doos(b + .1, .14, 1.0, .05).zet(0, h - .09, 0), HOUT2)
    for i in range(L): boekenrij(m, -b / 2 + .1, b / 2 - .1, .345 + i * (h - .42) / L, .02, (h - .42) / L - .2)
# ---------------- muur, boog, vloer ----------------
m = Model('muur', ver=1.2, ao=.55); m(raster(30, 13, 60, 26, (0, 6.5, 0)), lambda x, y, z: meng('#24348c', '#16205e', min(1, y / 11)))
m(doos(30, .5, .3, .08).zet(0, .25, .14), '#8c4a24'); m(doos(30, .22, .4, .06).zet(0, 7.15, .2), HOUT); m(doos(30, .12, .55, .04).zet(0, 7.32, .26), HOUT3)
for i in range(-7, 8):
    if abs(i) < 1: continue
    m(doos(1.5, 3.4, .1, .05).zet(i * 2, 9.4, .05), '#2b3d9c'); m(doos(1.2, 3.1, .1, .05).zet(i * 2, 9.4, .08), '#1d2b78')
m = Model('nis', ver=.8, ao=.6)   # boog waar de snorlamp in hangt
BB, BH = 2.75, 3.9; boog = [(-BB, 0)] + [(-BB * cos(a), BH + BB * sin(a)) for a in np.linspace(0, pi, 41)] + [(BB, 0)]
m(plak([(x, y) for x, y in boog][::-1], .12, .02).zet(0, 0, .1), lambda x, y, z: meng('#3350c8', '#1b2a7a', min(1, math.hypot(x, y - 3.9) / 3.2)))
bg = [(x * 1.0, y, .32, .26) for x, y in boog]; m(buis(bg, n=16, stap=110, glad=True, plat=1), HOUT3); m(buis([(x * 1.085, y * 1.0 + .16 * (y > 3), .22, .16) for x, y in boog], n=12, stap=110), OR)
m = Model('bolletje', ao=0); m(bol(.105, .105, .08, 16, 10), '#ffe08a', 'gloei')
m = Model('vloer', ver=.8, ao=.5); ring = [(0.02, 0), (1.5, 0), (3.1, 0), (3.6, 0), (5.2, 0), (5.6, 0), (8.6, 0), (9.0, 0), (9.05, -.02), (9.1, -.1), (9.1, -.5)]
def vk(x, y, z):
    r = math.hypot(x, z)
    if r > 9.0: return (OR, 'lak')
    if 3.1 < r < 3.6 or 8.6 < r: return (OR, 'mat')
    if 5.2 < r < 5.6: return ('#fff0d2', 'mat')
    a = int((math.atan2(x, z) / tau * 24 + 24.5)) % 2; return ('#22348e' if a else '#1c2c7c') if r > 5.6 else ('#2c44b4' if a else '#2740a6') if r > 3.6 else '#22348e'
prof = []
for (a, y0), (b_, y1) in zip(ring, ring[1:]):
    n = max(1, int((b_ - a) / .4)); prof += [(a + (b_ - a) * i / n, y0 + (y1 - y0) * i / n) for i in range(n)]
m(draaibank((prof + [ring[-1]])[::-1], 144, kap=False), vk); m(cil(.5, .02, .008, 48).zet(0, -.008, 0), '#22348e')
m = Model('grond', ver=.5, ao=0); m(raster(60, 40, 6, 4).draai(-90).zet(0, -.45, 6), '#141f5a')
m = Model('embleem', ao=.2); m(plak(snorvorm(1.25, 1.8), .05, .015, 2).draai(-90).zet(0, .02, 0), CREME)
# ---------------- spullen ----------------
def stapel(naam, n, seed):
    global R; R = np.random.default_rng(seed); m = Model(naam, ver=.5); y = 0
    for i in range(n):
        b, d, h = R.uniform(1.0, 1.35), R.uniform(.75, .95), R.uniform(.17, .28); r = R.uniform(-22, 22); k = tint(BOEK[R.integers(len(BOEK))]); q = lambda v: v.draai(0, r).zet(R0, y + h / 2, 0); R0 = R.uniform(-.07, .07)
        m(q(doos(b, h, d, .05, 2)), k); m(q(doos(b * .97, h * .66, d * .98, .02, 1).zet(.035, 0, .025)), '#fff6e0'); y += h
    return y
stapel('stapel1', 5, 3); stapel('stapel2', 8, 5); stapel('stapel3', 3, 9)
R = np.random.default_rng(21)
m = Model('wereldbol', ver=.4); m(cil(.42, .1, .04, 32), HOUT, 'lak'); m(cil(.07, .45, .02, 16).zet(0, .08), GOUD, 'goud')
def land(x, y, z):
    p = noise.noise(Vector((x * 1.9 + 3.1, y * 1.9 + .4, z * 1.9 + 7.7))) + .35 * noise.noise(Vector((x * 5, y * 5, z * 5))); return ('#48c06a' if p > .08 else '#3f8dff', 'lak') if abs(y) < .72 else ('#ffffff', 'lak')
m(bol(.8, n=96, r=64).zet(0, 1.3, 0), lambda x, y, z: land(x, y - 1.3, z))
m(buis([(.93 * sin(a), 1.3 + .93 * cos(a), 0, .04) for a in np.linspace(.35, pi + .35, 30)], n=10, stap=60).draai(0, 0, 0), GOUD, 'goud')
m = Model('ladder', ver=.4)
for s in (1, -1): m(doos(.12, 6.4, .14, .04).zet(.42 * s, 3.2, 0), HOUT3)
for i in range(11): m(cil(.045, .84, .01, 12).draai(0, 0, 90).zet(.42, .45 + .55 * i, 0), HOUT)
m = Model('krijtbord', ver=.5); m(doos(3.7, 2.4, .16, .07, 3).zet(0, 2.5, 0), HOUT3); m(doos(3.34, 2.04, .1, .03).zet(0, 2.5, .06), '#17433c')
for s in (1, -1): m(doos(.13, 3.7, .13, .04).zet(1.62 * s, 1.75, -.14), HOUT); m(doos(.13, .13, 1.1, .04).zet(1.62 * s, .18, -.1), HOUT); [m(cil(.1, .07, .02, 16).draai(0, 0, 90).zet(1.62 * s + .035, .1, -.1 + .45 * q), '#16205e', 'lak') for q in (1, -1)]
m(doos(3.0, .06, .2, .02).zet(0, 1.24, .16), HOUT); m(doos(.32, .1, .13, .03).zet(.8, 1.32, .18), OR); m(cil(.03, .22, .01, 10).draai(0, 0, 90).zet(-.3, 1.3, .18), '#ffffff')
KR = '#f4f7ec'; m(tekst('E = snor', .56, .012, .003).zet(-.35, 3.05, .118), KR); m(tekst('2', .28, .012, .003).zet(.52, 3.24, .118), KR); m(plak(snorvorm(.5, .7), .012, .003).zet(-.72, 2.12, .118), KR); m(tekst('+', .4, .012, .003).zet(0, 2.12, .118), KR)
m(buis([(.75 + .2 * sin(a), 2.2 + .22 * cos(a), .118, .018) for a in np.linspace(-2.6, 2.6, 16)], n=6, stap=30), KR); m(buis([(.66, 1.98, .118, .018), (.67, 1.86, .118, .018), (.83, 1.86, .118, .018), (.84, 1.98, .118, .018)], n=6, stap=12), KR); m(tekst('= !', .4, .012, .003).zet(1.28, 2.12, .118), KR)
m = Model('bordlijst')  # leeg
MODELLEN.pop('bordlijst')
m = Model('hanglamp', ao=.2, ver=.3); m(cil(.015, 5, .004, 8).zet(0, .36), '#0e1640'); m(cil(.075, .2, .03, 20).zet(0, .2), '#c98a2a', 'goud')
m = Model('hangpeer', ao=0); m(draaibank(pr([(r, -y) for r, y in PEER][::-1]), 28).zet(0, .24), '#ffc85a', 'gloei')
# ---------------- grote dingen voor de filmpjes ----------------
m = Model('boek_kaft', ver=.5); m(doos(4.4, .14, 3.0, .06, 2), BLAUW); m(doos(.34, .2, 3.02, .08, 3).zet(0, -.02, 0), OR)
for s in (1, -1):
    for q in (1, -1): m(doos(.42, .16, .42, .05).zet(2.02 * s, 0, 1.32 * q), GOUD, 'goud')
def blz(s):
    def f(x, y, z): t = abs(x) / 2.05; return x, y + .5 * math.sin(pi * min(1, t * 1.02)) ** .7 * (1 - .35 * t) * (y > -.02 or 1) * (.35 if y < 0 else 1), z
    n = 20; top = Vorm([(s * 2.05 * i / n, .1, (j / 6 - .5) * 2.8) for j in range(7) for i in range(n + 1)], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i)[::-s] for j in range(6) for i in range(n)]).buig(f); return top
m = Model('boek_blad', ver=.4)
for s in (1, -1):
    t = blz(s); rand = []; n = 20; idx = [i for i in range(n + 1)] + [j * (n + 1) + n for j in range(1, 7)] + [6 * (n + 1) + i for i in range(n - 1, -1, -1)]; L = len(t.v); q = t.kopie(); q.v = np.vstack([t.v, [(t.v[i][0], .02, t.v[i][2]) for i in idx]]); q.f = list(t.f) + [((idx[a], idx[a + 1], L + a + 1, L + a))[::s] for a in range(len(idx) - 1)]
    m(q, '#fff4dc')
    for i in range(6):
        z = -1.0 + .38 * i; a, b_ = .35, 1.75 - .5 * (i == 5); pts = [(s * x, .1 + .5 * math.sin(pi * min(1, x / 2.05 * 1.02)) ** .7 * (1 - .35 * x / 2.05) + .012, z, .02) for x in np.linspace(a, b_, 12)]; m(buis(pts, n=6, stap=20, plat=1), '#c9b48c')
from klei import _mod
import bpy
def buitenom(q):   # losse delen (de punt van het vraagteken) allemaal met de buitenkant naar buiten
    par = list(range(len(q.v)))
    def top(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for f in q.f:
        for j in f[1:]: par[top(j)] = top(f[0])
    vol = {}
    for f in q.f:
        a = q.v[f[0]]; vol[top(f[0])] = vol.get(top(f[0]), 0) + sum(np.dot(a, np.cross(q.v[f[k]], q.v[f[k + 1]])) for k in range(1, len(f) - 1))
    q.f = [f if vol[top(f[0])] > 0 else f[::-1] for f in q.f]; return q
def delen(q):
    par = list(range(len(q.v)))
    def top(i):
        while par[i] != i: i = par[i]
        return i
    for f in q.f:
        for j in f[1:]: par[top(j)] = top(f[0])
    return [top(i) for i in range(len(par))]
def klei_letter(t):   # opnieuw opbouwen uit blokjes en gladstrijken: ronde klei zonder rare vouwen
    q = buitenom(tekst(t, 2.4, .62, .02));
    par = delen(q); laag = min(set(par), key=lambda g: np.mean([q.v[i][1] for i in range(len(par)) if par[i] == g]))
    for i, g in enumerate(par):
        if g == laag: q.v[i][1] -= .2   # de punt los van de rest
    me = bpy.data.meshes.new('t'); me.from_pydata([tuple(p) for p in q.v], [], q.f)
    return _mod(me, [('REMESH', dict(mode='VOXEL', voxel_size=.05, use_smooth_shade=True)), ('SMOOTH', dict(factor=.5, iterations=9))])
m = Model('vraag', ver=.4, ao=.5, hoek=89); m(klei_letter('?'), W, 'trui')
m = Model('uitroep', ver=.4, ao=.5, hoek=89); m(klei_letter('!'), W, 'trui')
def puzzel(kant):   # kant: boven, rechts, onder, links: 1 = knobbel, -1 = gat, 0 = recht
    P = [(-1, 1), (1, 1), (1, -1), (-1, -1)]; r = []
    for k, (a, b) in zip(kant, zip(P, P[1:] + P[:1])):
        a, b = np.array(a, float), np.array(b, float); d = (b - a) / 2; nrm = np.array([-d[1], d[0]])
        if not k: r += [tuple(a), tuple((a + b) / 2)]; continue
        M = (a + b) / 2; r += [tuple(a), tuple(M - d * .3), tuple(M - d * .2 + nrm * .06 * k)]
        for t in np.linspace(-2.45, 2.45, 17): r.append(tuple(M + d * .34 * sin(t) + nrm * k * (.36 + .3 * cos(t))))
        r += [tuple(M + d * .2 + nrm * .06 * k), tuple(M + d * .3)]
    return r
for i, k in enumerate([(0, 1, 1, 0), (0, 0, -1, -1), (-1, 1, 0, 0), (1, 0, 0, -1)]): m = Model('puzzel%d' % i, ver=.5, ao=.5); m(plak(puzzel(k)[::-1], .5, .1, 4), W, 'trui')
m = Model('puzzelsnor', ver=.3); m(plak(snorvorm(1.5, 2.2), .16, .06, 4), '#16205e', 'lak')
# luik
m = Model('luik_rand', ver=.4); o = 1.02
for s in (1, -1): m(doos(.16, .1, 2 * o + .3, .03).zet(s * (o + .07), .02, 0), GOUD, 'goud'); m(doos(2 * o + .3, .1, .16, .03).zet(0, .02, s * (o + .07)), GOUD, 'goud')
m = Model('luik_gat', ao=0); m(raster(2 * o, 2 * o, 2, 2).draai(-90).zet(0, .012, 0), '#050924')
def streep(x, y, z): return (GEEL if int((x + z + 10) / .27) % 2 else '#16205e', 'lak')
m = Model('luik_deur', ver=.3); m(doos(1.0, .07, 2.0, .015, 1).zet(.5, 0, 0) , HOUT); 
for i in range(4): m(doos(.235, .05, 1.96, .015).zet(.13 + .247 * i, .035, 0), tint(HOUT3))
for q in (1, -1): m(doos(.98, .03, .2, .01).zet(.5, .062, .72 * q), OR, 'lak')
m(cil(.07, .04, .015, 16).zet(.86, .06, 0), GOUD, 'goud')
# beker: gouden peertje met snor
m = Model('beker', ver=.3); m(cil(.42, .16, .05, 36), '#16205e', 'lak'); m(cil(.3, .1, .04, 36).zet(0, .15), GOUD, 'goud'); m(cil(.06, .3, .01, 18).zet(0, .22), GOUD, 'goud')
for i in range(3): m(draaibank([(.12, 0), (.15, .025), (.15, .05), (.12, .08)], 30).zet(0, .48 + .07 * i, 0), '#dfe6f7', 'goud')
m(draaibank(pr([(r * 1.75, y * 1.6) for r, y in PEER]), 44).zet(0, .69, 0), '#ffd23a', 'goud'); m(plak(snorvorm(.42, .75), .1, .035, 3).zet(0, 1.32, .37), '#3a1d10', 'lak')
m = Model('potlood', ver=.3); m(draaibank([(.0, -1.75), (.05, -1.62), (.17, -1.3), (.2, -1.28), (.2, 1.2)], 6), lambda x, y, z: ('#16205e', 'mat') if y < -1.6 else ('#ffdfae', 'mat') if y < -1.29 else (GEEL, 'mat'), hoek=20); m(cil(.215, .24, .03, 24).zet(0, 1.15), '#cfd6ea', 'goud'); m(cil(.19, .26, .08, 24).zet(0, 1.36), '#ff7f9c')
if __name__ == '__main__':
    nodig = 'hoofd_kaal neus oog pupil lid wenk mond snor_logo snor_krul snor_borstel snor_walrus lijf_effen arm_effen been schoen hand_open hand_vuist hand_wijs hand_houd'.split()
    uit = sys.argv[1]; alleen = sys.argv[3].split(',') if len(sys.argv) > 3 else None
    eigen = [n for n in MODELLEN if n not in F.MODELLEN or n in ()] if False else None
    fig = set('hoofd_muts lijf_boef lijf_toga lijf_jas lijf_agent lijf_pak arm_streep arm_toga hand_schaar h_pet h_bolhoed h_kop h_lamp h_pom h_fedora h_politie haar_advocaat bril_goud bril_zon pleister snor_dali snor_potlood'.split())
    namen = [n for n in MODELLEN if n not in fig]
    schrijf(uit, alleen or namen, int(sys.argv[2]) if len(sys.argv) > 2 else 24, info={'maten': dict(heup=HEUP, nek=.8, schouder=[.4, .66], arm=F.AL, been=F.BL, oog=[F.EX, F.EY, F.EZ])})
    for n in namen: pass
