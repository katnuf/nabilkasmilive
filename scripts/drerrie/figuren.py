from klei import *
INKT = '#0a1a3c'; CREME = '#fff0d8'; ORANJE = '#ff5e14'; GOUD = '#ffbf3a'
W = '#ffffff'; TR = lambda f=1: (f, f, f)
# ---------------- hoofd ----------------
RX, RY, RZ, CY = .62, .64, .57, .6
def ei(x, y, z):  # onderaan iets boller
    t = (y / RY); k = 1 + .07 * -t - .03 * t * t; return x * k, y + CY, z * k
def diepte(x, y):
    t = (y - CY) / RY; k = 1 + .07 * -t - .03 * t * t; q = 1 - (x / (RX * k)) ** 2 - t * t; return RZ * k * math.sqrt(max(0, q))
OOG = (0, .69, .40, .205)   # midden en halve maten van de opening van de muts
def stadion(x, y): cx, cy, a, b = OOG; dx = max(0, abs(x - cx) - (a - b)); return math.hypot(dx, (y - cy)) - b
def rand_pad(uit=0, n=64):
    cx, cy, a, b = OOG; a += uit; b += uit; p = []
    for i in range(n):
        t = tau * i / n; x = (a - b) * (1 if cos(t) > 0 else -1) * min(1, abs(cos(t)) * 3) + b * cos(t); y = cy + b * sin(t); p.append((cx + x, y, diepte(cx + x, y)))
    return p
def ribbel(x, y, z):
    a = math.atan2(x, z); k = 1 + .011 * cos(44 * a) * min(1, math.hypot(x, z) * 3); return x * k, y, z * k
m = Model('hoofd_muts', ver=.5)
m(bol(RX, RY, RZ, 176, 62, lambda *p: ei(*ribbel(*p))), lambda x, y, z: ((1, 1, 1), 'huid') if False else (('#ffffff', 'huid') if z > 0 and stadion(x, y) < 0 else ('#ffffff', 'trui')))
m(buis([(*p, .05) for p in rand_pad(.012)], n=12, dicht=True), TR(.74), 'trui')
m(buis([(.3 * sin(a), .02, .29 * cos(a), .1) for a in np.linspace(0, tau, 13)[:-1]], n=12, dicht=True), TR(.74), 'trui')   # boord bij de nek
m = Model('hoofd_kaal', ver=.5)
m(bol(RX * .97, RY * .98, RZ * .97, 48, 30, ei), W, 'huid')
for s in (1, -1): m(bol(.09, .14, .1, 18, 12).draai(0, 0, 8 * s).zet(.6 * s, .6, -.02), '#ffe6de', 'huid'); m(bol(.05, .09, .06, 14, 8).zet(.655 * s, .6, .025), '#e9b3a4', 'huid')
Model('neus', (0, .5, .62), ver=.3)(bol(.155, .14, .15, 28, 18), '#ffd9cf', 'huid')
EY, EX, EZ = .7, .185, .375
Model('oog', ver=.12, ao=.25)(bol(.178, .205, .19, 36, 24), '#ffffff', 'lak')
BO = lambda x, y, z: (x, y, z - (x * x + y * y) / .38)   # volgt de bolle oogbal, anders prikt hij door het ooglid
m = Model('pupil', ao=0); m(bol(.098, .118, .016, 28, 14, BO), '#0b0f1e', 'lak'); m(bol(.034, .04, .008, 16, 10).zet(-.035, .045, .014).buig(BO), '#ffffff', 'gloei'); m(bol(.016, .018, .006, 10, 8).zet(.036, -.042, .014).buig(BO), '#cfe0ff', 'gloei')
def lid_vorm():
    n, r = 32, 12; v, f = [], []
    for i in range(r + 1):
        a = pi / 2 * i / r
        for j in range(n): b = tau * j / n; v.append((.195 * sin(a) * sin(b), .22 * cos(a), .214 * sin(a) * cos(b)))
    for i in range(r):
        for j in range(n): f.append((i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n))
    q = Vorm(v, f); return q + buis([(.195 * sin(b), 0, .214 * cos(b), .014) for b in np.linspace(0, tau, 25)[:-1]], n=8, dicht=True)
Model('lid', ao=.1, ver=.1)(lid_vorm(), TR(.93), 'huid')
Model('wenk', ver=.2)(buis([(-.17, -.03, -.02, .035), (-.08, .025, .01, .062), (.05, .03, .01, .066), (.17, -.035, -.03, .034)], n=14, stap=18, groef=.05, groeven=6), W, 'trui')
m = Model('mond', (0, .19, .545), ao=.5, ver=.2); m(bol(.165, .12, .05, 32, 16), '#4a0d1c', 'mat'); m(bol(.1, .06, .04, 20, 12).zet(0, -.055, .025), '#ff6f7d', 'lak'); m(doos(.17, .045, .04, .015).zet(0, .075, .035), '#ffffff', 'lak')
m(buis([(.17 * sin(a), .125 * cos(a), .012, .022) for a in np.linspace(0, tau, 25)[:-1]], n=8, dicht=True), '#26101c', 'mat')
# ---------------- snorren: rechterhelft, de linkerhelft is het spiegelbeeld ----------------
def snor(naam, *lokken):
    m = Model(naam, (0, .385, .60), ver=.28, ao=.7)
    for l in lokken: m(buis(l['p'], n=l.get('n', 16), stap=l.get('s', 40), groef=l.get('g', .07), groeven=l.get('k', 7), draaiing=l.get('d', 2), plat=l.get('plat', 1)), W, 'trui')
snor('snor_logo', dict(p=[(-.02, .03, .04, .06), (.12, .035, .07, .115), (.28, -.03, .04, .135), (.46, -.085, -.04, .115), (.64, -.03, -.14, .08), (.75, .1, -.19, .045), (.78, .23, -.2, .014)], n=20))
snor('snor_krul', dict(p=[(-.02, .02, .05, .06), (.14, .02, .07, .1), (.32, -.06, .03, .115), (.52, -.06, -.06, .1), (.68, .07, -.13, .08), (.70, .25, -.15, .064), (.58, .33, -.13, .052), (.48, .25, -.09, .043), (.53, .16, -.07, .034), (.6, .2, -.07, .022)], s=60, n=18))
snor('snor_dali', dict(p=[(-.02, 0, .05, .045), (.1, .0, .07, .065), (.26, -.035, .04, .06), (.42, 0, -.04, .046), (.53, .13, -.1, .034), (.58, .32, -.12, .022), (.585, .5, -.11, .008)], g=.04))
snor('snor_borstel', *[dict(p=[(.02 + .062 * i, .06 - .004 * i * i, .06 - .012 * i * i * .9, .05), (.03 + .078 * i, -.02 - .005 * i * i, .075 - .013 * i * i * .9, .064), (.035 + .092 * i, -.13 - .004 * i * i + .02 * (i % 2), .05 - .013 * i * i * .9, .012)], s=12, n=10, k=5) for i in range(7)])
snor('snor_walrus', dict(p=[(-.03, .05, .05, .08), (.12, .03, .07, .14), (.27, -.06, .045, .155), (.4, -.2, -.02, .125), (.47, -.36, -.07, .075), (.49, -.47, -.08, .018)], n=20, k=9), dict(p=[(.0, .0, .08, .06), (.1, -.08, .1, .085), (.2, -.2, .07, .05), (.24, -.28, .04, .012)], n=14))
snor('snor_potlood', dict(p=[(.03, .015, .05, .02), (.12, .02, .06, .036), (.26, -.02, .035, .036), (.38, -.05, -.02, .025), (.45, -.03, -.05, .008)], g=.03, n=12))
# ---------------- lijven ----------------
HEUP = .6
def pr(L, k=1): return [(r * k, y) for r, y in vloei(L, 44)]
def lijf(naam, prof, kleur, soort='mat', z=.86, n=64, **kw): m = Model(naam, (0, HEUP, 0), **kw); m(draaibank(pr(prof), n).schaal(1, 1, z), kleur, soort); return m
ROMP = [(.02, -.12), (.2, -.12), (.36, -.06), (.47, .06), (.51, .22), (.48, .42), (.41, .6), (.33, .73), (.24, .82), (.05, .85)]
STREEP = .125
def strepen(x, y, z): return (INKT, 'mat') if int((y + 1.02) / STREEP) % 2 else ('#ffffff', 'trui')
# rijen precies op de streepgrens
def romp_rij():
    P = vloei(ROMP, 200); ys = sorted(set([round(y, 4) for y in np.arange(-.12, .85, STREEP / 4) + 0] + [round(-1.02 + STREEP * i, 4) for i in range(7, 16) if -.12 < -1.02 + STREEP * i < .85])); return [(.02, -.121)] + [(float(np.interp(y, P[:, 1], P[:, 0])), y) for y in ys]
m = Model('lijf_boef', (0, HEUP, 0)); m(draaibank(romp_rij(), 64).schaal(1, 1, .86), lambda x, y, z: ('#2b3a63', 'mat') if y < -.0 else strepen(x, y, z))
m(buis([(.475 * sin(a), .035, .475 * .86 * cos(a), .045) for a in np.linspace(0, tau, 33)[:-1]], n=10, dicht=True), TR(.72), 'trui')
m = lijf('lijf_effen', ROMP, lambda x, y, z: ('#2b3a63', 'mat') if y < 0 else (W, 'trui')); m(buis([(.475 * sin(a), .035, .475 * .86 * cos(a), .045) for a in np.linspace(0, tau, 33)[:-1]], n=10, dicht=True), TR(.72), 'trui')
# toga van de advocaat, met bef
TOGA = [(.6, -.5), (.6, -.44), (.57, -.2), (.53, .05), (.5, .25), (.47, .42), (.41, .6), (.33, .73), (.24, .82), (.05, .85)]
def plooi(x, y, z): a = math.atan2(x, z); k = 1 + max(0, (.25 - y)) * .1 * cos(13 * a); return x * k, y, z * k
m = Model('lijf_toga', (0, HEUP, 0), ver=.7); m(draaibank([(.02, -.5)] + pr(TOGA), 104).buig(plooi).schaal(1, 1, .86), '#20263c'); 
for i in range(5): m(cil(.026, .02, .008, 14).draai(90).zet(0, .33 - .13 * i, .462 + .012 * i), '#0c1020', 'lak')
m(buis([(-.02, .42, .45, .012), (-.02, .0, .5, .012), (-.02, -.46, .55, .012)], n=8, stap=20), '#0c1020')
m(buis([(.27 * sin(a), .77, .25 * cos(a), .055) for a in np.linspace(0, tau, 25)[:-1]], n=10, dicht=True), CREME)
for s in (1, -1):
    def bef(x, y, z, s=s): return x, y, .33 + (.74 - y) * .3 + .014 * cos(x * 95)
    n = 16; q = Vorm([(s * (.012 + (.05 + .075 * j / 14) * i / n * 1.25), .74 - .44 * j / 14, 0) for j in range(15) for i in range(n + 1)], [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1)[::s] for j in range(14) for i in range(n)]).buig(bef); d = q.kopie().zet(0, 0, -.02); d.f = [t[::-1] for t in d.f]; m(q + d, '#ffffff', hoek=70)
# regenjas van de rechercheur
JAS = [(.57, -.42), (.565, -.38), (.53, -.15), (.49, .05), (.465, .16), (.49, .28), (.48, .42), (.42, .6), (.34, .73), (.25, .82), (.05, .85)]
m = Model('lijf_jas', (0, HEUP, 0), ver=.7); m(draaibank([(.02, -.42)] + pr(JAS), 72).buig(lambda x, y, z: (x * (1 + max(0, .1 - y) * .07 * cos(6 * math.atan2(x, z))), y, z * (1 + max(0, .1 - y) * .07 * cos(6 * math.atan2(x, z))))).schaal(1, 1, .86), W, 'trui')
m(buis([(.475 * sin(a), .16, .475 * .87 * cos(a), .05) for a in np.linspace(0, tau, 33)[:-1]], n=10, dicht=True, plat=.5), TR(.62), 'trui'); m(doos(.17, .15, .05, .02).zet(.05, .16, .43), GOUD, 'goud'); m(doos(.1, .08, .06, .01).zet(.05, .16, .432), TR(.62), 'trui')
m(buis([(.1, .72, .33, .013), (.12, .45, .42, .013), (.1, .0, .46, .013), (.13, -.4, .5, .013)], n=8, stap=24), TR(.6), 'trui')
for s in (1, -1):
    for j, y in enumerate((.45, .3, .02)): m(cil(.034, .025, .01, 16).draai(90).zet(.02 + .13 * s, y, .425 - .012 * (j == 0) + .03 * (j == 2)), '#5a3518', 'lak')
    m(plak([(.03 * s, .5), (.02 * s, .78), (.2 * s, .82), (.27 * s, .66), (.17 * s, .62)][::s], .05, .015).draai(-20).zet(0, .13, .6), TR(.88), 'trui')
    m(buis([(.3 * s, .8, -.2, .06), (.34 * s, .86, .0, .075), (.24 * s, .84, .2, .06), (.1 * s, .74, .33, .03)], n=10, stap=18, plat=.5), TR(.8), 'trui')
    m(doos(.2, .06, .05, .02).draai(0, 28 * s).zet(.33 * s, .0, .37), TR(.7), 'trui')
m(plak([(-.12, .48), (0, .34), (.12, .48)], .02, .005).draai(-14).zet(0, .24, .46), '#ffffff'); m(plak([(-.035, .7), (.035, .7), (.05, .5), (0, .42), (-.05, .5)], .03, .008).draai(-16).zet(0, .06, .535), '#c8321e')
# uniform van de agent
AG = lambda x, y, z: ('#101a34', 'mat') if y < 0 else ('#ffe04a', 'mat') if .27 < y < .36 else ('#1c4fb8', 'mat')
yy = sorted(set([round(v, 4) for v in list(np.arange(-.12, .85, .035)) + [0, .27, .36]])); PP = vloei(ROMP, 200)
m = Model('lijf_agent', (0, HEUP, 0)); m(draaibank([(.02, -.121)] + [(float(np.interp(y, PP[:, 1], PP[:, 0])), y) for y in yy], 64).schaal(1, 1, .86), AG)
m(buis([(.485 * sin(a), .02, .485 * .86 * cos(a), .05) for a in np.linspace(0, tau, 33)[:-1]], n=10, dicht=True, plat=.6), '#0b0f1e', 'lak'); m(doos(.16, .12, .05, .02).zet(0, .02, .43), GOUD, 'goud')
m(plak([(.075 * sin(tau * i / 16) * (1 if i % 2 else .62), .075 * cos(tau * i / 16) * (1 if i % 2 else .62)) for i in range(16)][::-1], .03, .008).draai(-16, 22).zet(.2, .5, .385), GOUD, 'goud')
m(buis([(-.02, .72, .335, .03), (0, .55, .41, .045), (0, .4, .45, .03), (0, .34, .455, .008)], n=10, stap=14, plat=.5), '#0b0f1e'); m(doos(.12, .17, .07, .02).draai(0, 38).zet(.36, .04, .3), '#0b0f1e', 'lak')
# ---------------- armen en benen: hangen recht naar beneden, het spel buigt ze ----------------
AL, BL = .7, .5
def mouw(naam, prof, kleur, soort='mat', n=20, extra=None):
    m = Model(naam, ver=.35, ao=.5); L = prof[-1][1]; ys = np.linspace(prof[0][1], L, 45); R = [np.interp(y, *zip(*[(b, a) for a, b in sorted(prof, key=lambda t: t[1])])) for y in ys]; q = draaibank([(r, y) for r, y in zip(R, ys)][::-1] if ys[0] > ys[-1] else list(zip(R, ys)), n); m(q, kleur, soort)
    if extra: extra(m)
    return m
sch = [(.1 * i / 1, .0) for i in range(0)]
ARM = [(.03, .13), (.09, .11), (.125, .07), (.142, 0), (.138, -.12), (.128, -.4), (.122, -AL)]
AS = .117
mouw('arm_streep', ARM, lambda x, y, z: (INKT, 'mat') if int((-y + .2) / AS) % 2 else (W, 'trui'), extra=lambda m: m(buis([(.12 * sin(a), -AL + .02, .12 * cos(a), .038) for a in np.linspace(0, tau, 17)[:-1]], n=8, dicht=True), TR(.72), 'trui'))
mouw('arm_effen', ARM, W, 'trui', extra=lambda m: m(buis([(.12 * sin(a), -AL + .02, .12 * cos(a), .038) for a in np.linspace(0, tau, 17)[:-1]], n=8, dicht=True), TR(.72), 'trui'))
mouw('arm_toga', [(.03, .14), (.1, .11), (.15, .06), (.17, 0), (.17, -.15), (.2, -.4), (.27, -AL + .06), (.285, -AL + .03), (.27, -AL + .02), (.12, -AL + .04), (.09, -AL - .02)], '#20263c', n=28)
mouw('been', [(.03, .14), (.12, .1), (.19, .0), (.18, -.12), (.155, -.35), (.15, -BL + .02), (.165, -BL)], W, 'trui', n=22)
m = Model('schoen', ver=.3)
def neusje(x, y, z): t = max(0, (z + .1) / .4); return x * (1 + .1 * t), y * (1 - .28 * t) if y > 0 else y, z
m(bol(.145, .13, .25, 28, 18, neusje).zet(0, -.02, .09), lambda x, y, z: ('#ffffff', 'trui') if z < .2 else ('#fff4e2', 'mat')); m(draaibank([(.0, 0), (.9, 0), (1, .2), (1, .8), (.93, 1), (0, 1)], 36).schaal(.158, .075, .262).zet(0, -.13, .095), CREME)
m(buis([(.11 * sin(a), .07, .11 * cos(a) - .02, .035) for a in np.linspace(0, tau, 17)[:-1]], n=8, dicht=True), TR(.8), 'trui')
for i in range(3): m(buis([(-.07, .085 - .022 * i, .1 + .05 * i, .013), (0, .105 - .022 * i, .11 + .05 * i, .013), (.07, .085 - .022 * i, .1 + .05 * i, .013)], n=6, stap=8), '#ffffff')
# ---------------- handen (kant van +x: palm naar binnen, duim naar voren) ----------------
G = '#fff6e6'
def hand(naam, vingers, duim, kleur=G, soort='mat'):
    m = Model(naam, ver=.25, ao=.75); m(buis([(.095 * sin(a), 0, .095 * cos(a), .034) for a in np.linspace(0, tau, 17)[:-1]], n=8, dicht=True).zet(0, -.02), kleur, soort)
    m(bol(.082, .135, .13, 24, 16).zet(0, -.13, 0), kleur, soort)
    for v in vingers: m(buis(v, n=12, stap=12), kleur, soort)
    m(buis(duim, n=12, stap=12), kleur, soort)
    for i in (-1, 0, 1): m(buis([(.082, -.09, .055 * i, .008), (.088, -.13, .058 * i, .009), (.08, -.17, .06 * i, .007)], n=6, stap=6), '#d9c6ab' if soort == 'mat' else TR(.8), soort)
krom = lambda z, r=.047: [(.015, -.2, z, r), (.02, -.275, z, r), (-.05, -.31, z, r), (-.1, -.26, z, r * .95), (-.085, -.2, z, r * .8)]
recht = lambda z, a, l=.2, r=.046: [(.0, -.2, z, r), (-.005, -.2 - l * .5, z + a * .5, r), (-.02, -.2 - l, z + a, r * .92)]
hand('hand_open', [recht(-.075, -.06, .17), recht(0, 0, .205), recht(.075, .05, .185)], [(-.02, -.08, .09, .05), (-.04, -.12, .19, .048), (-.05, -.18, .24, .042)])
hand('hand_vuist', [krom(-.078), krom(0, .05), krom(.078)], [(-.03, -.09, .09, .05), (-.08, -.15, .13, .048), (-.115, -.215, .08, .044), (-.125, -.23, .01, .038)])
hand('hand_wijs', [krom(-.078), krom(0, .05), recht(.075, .0, .27, .05)], [(-.03, -.09, .09, .05), (-.08, -.15, .11, .048), (-.12, -.22, .05, .044), (-.125, -.23, -.02, .038)])
hand('hand_schaar', [krom(-.078), recht(0, -.10, .25, .05), recht(.075, .13, .25, .05)], [(-.03, -.09, .09, .05), (-.08, -.15, .11, .048), (-.12, -.22, .03, .044), (-.125, -.23, -.05, .038)])
hand('hand_houd', [[(.0, -.2, z, .047), (-.012, -.29, z, .047), (-.06, -.355, z, .043)] for z in (-.075, 0, .075)], [(-.02, -.08, .09, .05), (-.05, -.13, .17, .048), (-.1, -.18, .19, .042)])
# pak van de host
HP = lambda x, y, z: ('#101a34', 'mat') if y < 0 else ('#ffffff', 'mat') if z > 0 and abs(x) < .13 * (y - .1) * 1.5 else ('#1b2f6b', 'mat')
m = Model('lijf_pak', (0, HEUP, 0)); m(draaibank([(.02, -.121)] + [(float(np.interp(y, PP[:, 1], PP[:, 0])), y) for y in np.arange(-.12, .85, .022)], 120).schaal(1, 1, .86), HP)
m(buis([(.485 * sin(a), .02, .485 * .86 * cos(a), .035) for a in np.linspace(0, tau, 33)[:-1]], n=10, dicht=True, plat=.6), '#0b0f1e', 'lak')
for s_ in (1, -1): m(buis([(.04 * s_, .12, .455, .02), (.12 * s_, .45, .43, .05), (.17 * s_, .7, .33, .05), (.14 * s_, .82, .2, .03)], n=10, stap=20, plat=.45), '#24408f')
m(buis([(-.02, .74, .33, .035), (0, .6, .40, .05), (0, .42, .455, .06), (0, .28, .475, .01)], n=10, stap=14, plat=.45), ORANJE); m(bol(.05, .04, .04).zet(0, .75, .32), ORANJE)
for y in (.12, .24): m(cil(.028, .02, .008, 14).draai(90).zet(.035, y, .455), GOUD, 'goud')
# ---------------- hoeden, brillen, haar (nulpunt = nek, net als het hoofd) ----------------
def hoed(naam, *a, **k): return Model(naam, **{'ver': .4, **k})
m = hoed('h_pet'); m(bol(.68, .3, .66, 48, 24, lambda x, y, z: (x * 1.02, max(y, -.05) + .02 * z, z * 1.02 + .02)).zet(0, 1.0, 0), W, 'trui')
m(bol(.44, .05, .3, 36, 12, lambda x, y, z: (x, y - .35 * max(0, z) ** 2 - .16 * x * x, z)).zet(0, .985, .55), TR(.8), 'trui'); m(bol(.06, .035, .06).zet(0, 1.31, .02), TR(.8), 'trui')
for i in range(6): a = tau * i / 6 + .5; m(buis([(.69 * sin(a) * q, 1.0 + .298 * math.sqrt(max(0, 1 - q * q)) + .013 * q * cos(a), .67 * cos(a) * q + .02, .008) for q in np.linspace(.05, .97, 9)], n=6, stap=20), TR(.7), 'trui')
m = hoed('h_bolhoed'); m(draaibank(pr([(.0, .0), (.86, .0), (.9, .03), (.86, .06), (.6, .05), (.575, .12), (.565, .3), (.47, .47), (.25, .56), (.01, .575)][1:]), 56).buig(lambda x, y, z: (x, y + (.22 * (abs(x) / .9) ** 3 if y < .1 else 0), z * .95)).draai(-6).zet(0, .98, 0), '#1a2140'); m(draaibank([(.585, .07), (.6, .08), (.594, .19), (.575, .2)], 56).schaal(1, 1, .95).draai(-6).zet(0, .98, 0), W, 'trui')
m = hoed('h_kop'); m(buis([(.67 * sin(a), .62 + .72 * cos(a), -.02, .045) for a in np.linspace(-1.55, 1.55, 11)], n=12, stap=40), '#1c2340', 'lak')
for s in (1, -1): m(cil(.19, .13, .05).draai(0, 0, -90 * s).zet(.6 * s, .6, -.02), '#1c2340', 'lak'); m(cil(.13, .03, .01).draai(0, 0, -90 * s).zet(.725 * s, .6, -.02), W, 'trui')
m(buis([(-.68, .5, .06, .02), (-.62, .28, .36, .02), (-.34, .16, .62, .02)], n=8, stap=18), '#1c2340', 'lak'); m(bol(.055, .045, .045).zet(-.32, .16, .63), ORANJE, 'lak')
m = hoed('h_lamp'); m(buis([(.52 * sin(a), 1.0 - .03 * cos(a), .485 * cos(a), .05) for a in np.linspace(0, tau, 33)[:-1]], n=10, dicht=True, plat=1), '#1c2340'); m(cil(.13, .12, .03).draai(76).zet(0, .97, .47), '#aab6cf', 'goud'); m(cil(.1, .03, .012).draai(76).zet(0, .99, .585), '#ffe9a8', 'gloei')
m = hoed('h_pom'); m(buis([(.55 * sin(a), 1.0, .51 * cos(a), .095) for a in np.linspace(0, tau, 33)[:-1]], n=12, dicht=True), TR(.72), 'trui')
rng = np.random.default_rng(3)
for i in range(60): d = rng.normal(size=3); d /= np.linalg.norm(d); m(bol(.062, n=8, r=6).zet(*(d * .13 + (0, 1.36, 0))), CREME)
m = hoed('h_fedora'); m(draaibank(pr([(.98, .0), (1.0, .02), (.98, .045), (.68, .035), (.625, .09), (.61, .28), (.55, .5), (.42, .56), (.2, .53), (.01, .5)]), 64).buig(lambda x, y, z: (x * (1 - .22 * (y > .3) * max(0, z) * (y - .3) * 4), y + (.16 * (abs(x) / 1.0) ** 3 - .13 * max(0, z) ** 3 if y < .08 else 0), z * .95)).draai(-3).zet(0, .97, 0), W, 'trui')
m(draaibank([(.64, .08), (.65, .09), (.637, .22), (.62, .23)], 64).schaal(1, 1, .95).draai(-3).zet(0, .97, 0), '#3a1f14')
m = hoed('h_politie'); m(draaibank(pr([(.6, .0), (.62, .02), (.625, .18), (.64, .2), (.84, .36), (.85, .42), (.7, .5), (.3, .53), (.01, .53)]), 56).buig(lambda x, y, z: (x, y + (.1 * z if y > .25 else 0), z * .97)).zet(0, .93, 0), lambda x, y, z: ('#ffe04a', 'mat') if False else ('#122a66', 'mat'))
m(draaibank([(.628, .03), (.64, .04), (.645, .15), (.632, .16)], 56).schaal(1, 1, .97).zet(0, .93, 0), '#ffe04a'); m(bol(.43, .035, .24, 36, 10, lambda x, y, z: (x, y - .5 * max(0, z) ** 1.5 - .2 * x * x, z)).zet(0, .97, .56), '#0a0e1c', 'lak'); m(plak([(.1 * sin(tau * i / 16) * (1 if i % 2 else .62), .1 * cos(tau * i / 16) * (1 if i % 2 else .62)) for i in range(16)][::-1], .04, .01).draai(-8).zet(0, 1.17, .655), GOUD, 'goud')
# haar van de advocaat: strak opzij gekamd, zilver
m = hoed('haar_advocaat', ao=.7)
for i in range(15):
    t = (i / 14 - .5); a = t * 2.3
    m(buis([(.36 - .02 * i / 14, 1.13 + .0 * i, .36 - i * .055, .07), (.12, 1.27 + .03 * cos(a), .40 - i * .062, .095), (-.25, 1.2, .37 - i * .062, .1), (-.52, .97, .26 - i * .055, .09), (-.63, .72, .1 - i * .042, .06), (-.64, .58, .02 - i * .04, .02)], n=12, stap=24, groef=.07, groeven=5), '#e9edf6')
    m(buis([(.34, 1.14, .36 - i * .055, .06), (.5, 1.02, .28 - i * .055, .085), (.61, .8, .12 - i * .045, .07), (.63, .6, .02 - i * .04, .02)], n=12, stap=18, groef=.07, groeven=5), '#e9edf6')
def bril(naam, r, gl, kl, soort, z=.6):
    m = Model(naam, ver=.2, ao=.3)
    for s in (1, -1):
        m(buis([(.2 * s + r * sin(a), .7 + r * cos(a) * .96, z - .1 * abs(.2 * s + r * sin(a)), .022) for a in np.linspace(0, tau, 33)[:-1]], n=8, dicht=True), kl, soort); m(buis([((.2 + r) * s, .74, z - .04, .018), (.58 * s, .74, .3, .018), (.62 * s, .7, 0, .018)], n=8, stap=16), kl, soort)
        if gl: m(bol(r * .98, r * .94, .02, 28, 10).draai(0, 6 * s).zet(.2 * s, .7, z - .02), gl, 'lak')
    m(buis([(-.05, .74, z, .02), (0, .765, z + .015, .02), (.05, .74, z, .02)], n=8, stap=8), kl, soort)
bril('bril_goud', .19, None, GOUD, 'goud'); bril('bril_zon', .2, '#0a0e1c', '#0a0e1c', 'lak')
m = Model('pleister', (0, .385, .6), ver=.2)   # het plakkertje dat de nepsnor van de rechercheur verraadt
m(doos(.2, .075, .02, .012).draai(0, 28, 24).zet(.33, .07, .135), '#f6d9b0'); m(doos(.07, .078, .024, .01).draai(0, 28, 24).zet(.33, .07, .137), '#e8bd8a')
if __name__ == '__main__':
    import time; t = time.time(); schrijf(sys.argv[1] if len(sys.argv) > 1 else '/tmp/figuren.js', monsters=32, info={'maten': dict(heup=HEUP, nek=.8, schouder=[.4, .66], arm=AL, been=BL, oog=[EX, EY, EZ])}); print(round(time.time() - t), 's')
