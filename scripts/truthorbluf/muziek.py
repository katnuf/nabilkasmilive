from synth import *
I=lambda p,okt=None,r=r'_([A-G]#?-?\d)[_.]': Inst(p,r,okt)
strum=I(V+'Chordophones/Composite Chordophones/Strumstick/Finger',12); harm=I(V+'Aerophones/Free Aerophones/Harmonica-Hohner-Super64/Sustains/Vib',12); sax=I(V+'Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato',12); piano=I(V+'Chordophones/Zithers/Upright Piano, Knight/Sustains',12); fm=I(V+'Electrophones/TX81Z/FM Piano',0); clav=I(V+'Electrophones/TX81Z/Clavisynth',24)
glock=I(V+'Idiophones/Struck Idiophones/Glockenspiel',12); mar=I(V+'Idiophones/Struck Idiophones/Marimba',12); bel=I(V+'Idiophones/Struck Idiophones/Tubular Bells 1',12); vib=I(V+'Idiophones/Struck Idiophones/Vibraphone/Soft Mallets',12)
cbp=I(O+'Strings/Solo Contrabass/Pizz',12); cbs=I(O+'Strings/Solo Contrabass/SusVib',12); cel=I(O+'Strings/Cello Section/spic',12); vla=I(O+'Strings/Viola Section/spic',12); vln=I(O+'Strings/Violin Section/Spic',12); piz=I(O+'Strings/Violin Section/Pizz',12); trem=I(O+'Strings/Violin Section/Trem',12); ctrem=I(O+'Strings/Cello Section/trem',12); harp=I(O+'Strings/Harp',0); hoorn=I(O+'Brass/F Horn/sus',12); trp=I(O+'Brass/Trumpet/stac',12); trs=I(O+'Brass/Trumpet/sus',12); tbn=I(O+'Brass/Tenor Trombone/stac',12); tbs=I(O+'Brass/Tenor Trombone/sus',12); harmon=I(O+'Brass/Trumpet/harmonM-sus',12)
ID=V+'Idiophones/Struck Idiophones/'; ME=V+'Membranophones/Struck Membranophones/'; SN=ME+'Snare Drum, Modern 1/Snare2_'; P1=O+'VSCO 1 Percussion/'
shD,shU=sl(ID+'Shaker, Small/Mid_ShakerDouble_Down_rr1.wav'),sl(ID+'Shaker, Small/Mid_ShakerDouble_Up_rr1.wav'); wb=[sl(ID+'Woodblock/wood_click_mp.wav'),sl(ID+'Woodblock/wood_click2_mp.wav'),sl(ID+'Woodblock/wood_click_f_rr1.wav')]; hh=sl(ID+'Hi-Hat Cymbal/HiHat_HitC_v2_rr1_Mid.wav'); hhc=sl(ID+'Hi-Hat Cymbal/HiHat_Close_rr1_Mid.wav'); hho=sl(ID+'Hi-Hat Cymbal/HiHat_HitOC_rr5_Mid.wav'); clap=[sl(ID+f'Claps/Clap_rr{i}.wav') for i in(1,2,3)]; snap=sl(ID+'Claps/SoloClap_vl1.wav')
clv=sl(ID+'Claves/Claves1_Hit_v2_rr1_Mid.wav'); tamb=sl(glob.glob(glob.escape(ID)+'Tambourine 1/*.wav')[0]); rat=sl(ID+'Ratchet/Ratchet1_Crank_rr1_Mid.wav'); rats=sl(ID+'Ratchet/Ratchet2_Slow_rr1_Mid.wav'); anv=sl(ID+'Anvil/Anvil_Hit2_v3_rr1_Mid.wav'); anvz=sl(ID+'Anvil/Anvil_Hit1_v1_rr1_Mid.wav'); gong=sl(ID+'Gong 1/gong_fff.wav'); gongz=sl(ID+'Gong 1/gong_mf.wav'); vsl=sl(ID+'Vibraslap/Legacy/vibraslap_rr1.wav'); slap=sl(glob.glob(glob.escape(ID)+'Slapstick/*.wav')[0]); tri=sl(glob.glob(glob.escape(ID)+'Triangles/Legacy/1/*.wav')[0])
sns=[sl(SN+f'HitSN_v6_rr{i}_Mid.wav') for i in(1,2)]; snz=[sl(SN+f'HitSN_v3_rr{i}_Mid.wav') for i in(1,2)]; tik=[sl(SN+f'taps_v4_rr{i}_Mid.wav') for i in(1,2)]; stick=sl(SN+'stick_v1_rr1_Mid.wav'); rol=sl(SN+'rollSN_v5_rr2_Mid.wav'); tim=[sl(O+f'Percussion/Timpani/Timpani{i}_Hit_v3_rr1_Sum.wav') for i in(1,2,3,4,5)]; timr=[sl(O+f'Percussion/Timpani/Rolls/Timpani{i}_Roll_v5_rr1_Sum.wav') for i in(1,2)]; bd=sl(P1+'drums/bass/bdrum_ff_1.wav'); bdz=sl(P1+'drums/bass/bdrum_mp_1.wav'); bdm=sl(P1+'drums/bass/bdrum_muted_ff_1.wav'); sus=sl(P1+'varMetal/Cymbals/susp/susp_hit_softmall_roll2_cresc.wav'); crash=sl(P1+'varMetal/Cymbals/susp/susp_hit_hardmall_fff.wav'); boom=sl(P1+'varMetal/various/bell_tree_scrape1.wav')
N={k:midi(k) for k in [n+a+str(o) for n in 'CDEFGAB' for a in('','#','b') for o in range(0,8)]}; n=lambda s:[N[x] for x in s.split()]
G=lambda x,g=.01: x
hum=lambda: rng.uniform(-.006,.006)

def west():
    b=60/88; m=Mix(32*b); ak=[('D2','D3 A3 D4 F4'),('D2','D3 A3 D4 F4'),('Bb1','D3 Bb3 D4 F4'),('A1','C#3 A3 E4 G4'),('D2','D3 A3 D4 F4'),('F2','C3 A3 C4 F4'),('G2','D3 Bb3 D4 G4'),('A1','C#3 A3 E4 G4')]
    for i,(ba,ar) in enumerate(ak):
        t=i*4*b; m(cbp(N[ba]+0,1.6*b),t,.62,-.1); m(cbp(N[ba]+7,.9*b),t+2*b,.45,-.1); m(cbp(N[ba],.4*b),t+3.5*b,.36,-.1); a=n(ar)
        for q in range(4):      # galop
            for k,(o,g) in enumerate(((0,.34),(.5,.2),(.75,.26))): m(strum(a[(q+k)%4] if k else a[q%2],.5*b),t+(q+o)*b+hum(),g*(1.15 if q==0 else 1),.35,.22)
            m(wb[0],t+q*b,.10,-.45); m(wb[1],t+(q+.5)*b,.06,-.3); m(wb[0],t+(q+.75)*b,.08,-.45); m(shD,t+q*b,.10,.5); m(shU,t+(q+.5)*b,.06,.5)
        if i%2==0: m(tim[1 if ba!='Bb1' else 0],t,.30,.1,.3)
        m(stick,t+b,.10,.1); m(stick,t+3*b,.12,.1)
    for t,d,x in((0,2.6,'A4'),(3,.9,'C5'),(4,3.2,'D5'),(8,1.4,'D5'),(9.5,.45,'C5'),(10,1.8,'Bb4'),(12,2.9,'A4'),(16,1.4,'F5'),(17.5,.45,'E5'),(18,1.8,'D5'),(20,2.4,'C5'),(22.5,.45,'A4'),(23,.9,'C5'),(24,1.8,'Bb4'),(26,1.8,'G4'),(28,2.8,'A4')): m(harm(N[x],d*b,.2),t*b,.23,-.2,.5)
    for t in(0,16): m(bel(N['D4'],5),t*b,.16,.25,.6)
    m(vsl,31*b,.14,.3,.4); lus(m,'west',2.0)
def show():
    b=60/112; m=Mix(32*b); ak=[('A1','A3 C4 E4'),('A1','A3 C4 E4'),('F1','A3 C4 F4'),('G1','B3 D4 G4'),('A1','A3 C4 E4'),('A1','A3 C4 E4'),('D2','A3 D4 F4'),('E1','G#3 B3 E4')]; k=kick()
    for i,(ba,ar) in enumerate(ak):
        t=i*4*b; a=n(ar); r=N[ba]+12
        for q in range(16): o=(0,0,12,0,7,0,12,10)[q%8]; m(clav(r+12+o,.2*b),t+q*b/4,.19*(1.25 if q%4==0 else 1),.3 if q%2 else -.3,.12)
        for q in range(4): m(k,t+q*b,.55,0,.03); m(hh,t+(q+.5)*b,.10,.25); m(hhc,t+q*b,.07,.25); m(bas(r,.42*b),t+q*b,.42); m(bas(r,.3*b),t+(q+.5)*b,.34)
        m(clap[i%3],t+b,.2,.05,.25); m(clap[(i+1)%3],t+3*b,.2,.05,.25)
        for o in(.75,2.25): [m(fm(x+12,.35*b),t+o*b,.10,-.15,.35) for x in a]
        [m(fm(x,3.6*b,.4),t,.05,.2,.5) for x in a]
        if i%4==3: [m(tik[q%2],t+(3+q/4)*b,.10+.03*q,.1) for q in range(4)]
    for i,x in enumerate(n('E5 D5 C5 E5 A5 G5 F5 E5')): m(glock(x,1.5),(i*4+2.5)*b,.07,.4,.5)
    lus(m,'show',1.3)
def maffia():
    b=60/84; sw=.66; m=Mix(32*b); lijn=['C2 Eb2 G2 A2','F2 Ab2 C3 A2','C2 G2 Bb2 G2','C2 D2 Eb2 G2','Ab2 G2 Eb2 C2','D2 F2 Ab2 C3','G1 B1 D2 F2','C2 G2 G1 B1']; ak=['Eb4 G4 Bb4 D5','Ab3 C4 Eb4 G4','Eb4 G4 Bb4 D5','Eb4 G4 Bb4','G3 C4 Eb4 G4','F4 Ab4 C5 D5','F4 Ab4 B4 Eb5','Eb4 G4 Bb4']
    for i in range(8):
        t=i*4*b
        for q,x in enumerate(n(lijn[i])): m(cbp(x,.95*b),t+q*b+hum(),.62,-.12,.14); m(hho if q%2 else hhc,t+q*b,.055,.35); m(hhc,t+(q+sw)*b,.03,.35); m(tik[q%2],t+q*b,.05 if q%2 else .03,.2,.2)
        m(snap,t+b,.11,-.35,.35); m(snap,t+3*b,.11,-.35,.35); [m(vib(x,2.6*b,.5),t+(1+sw)*b+j*.012,.09,.4,.5) for j,x in enumerate(n(ak[i]))]
        if i in(3,7): [m(piano(x,.6*b),t+(2+sw)*b,.10,.15,.3) for x in n(ak[i])]
    for t,d,x in((.66,.9,'G4'),(1.66,.3,'Bb4'),(2,2.6,'C5'),(5.66,.3,'Bb4'),(6,.6,'Ab4'),(6.66,1.6,'G4'),(9,.6,'Eb4'),(9.66,.3,'F4'),(10,2.6,'G4'),(16.66,.6,'Eb5'),(17.66,.3,'D5'),(18,1.6,'C5'),(20.66,.3,'Bb4'),(21,.6,'C5'),(21.66,1.4,'Ab4'),(24.66,.6,'G4'),(25.66,.3,'F4'),(26,1.4,'D4'),(28,2.4,'Eb4')): m(sax(N[x]-(0 if N[x]<74 else 12)*0,d*b,.16),t*b+hum(),.24,-.05,.45)
    lus(m,'maffia',1.9)
def kluis():
    b=60/126; m=Mix(32*b); R=['D2','D2','Bb1','C2','D2','G1','Bb1','A1']; pat=[0,0,3,0,5,0,3,2]; ak=['D4 F4 A4','D4 F4 A4','D4 F4 Bb4','E4 G4 C5','F4 A4 D5','D4 G4 Bb4','D4 F4 Bb4','C#4 E4 A4']
    for i,ba in enumerate(R):
        t=i*4*b; r=N[ba]; m(cbs(r,4*b,.3),t,.30,-.1,.3); a=n(ak[i])
        for q in range(8): m(cel(N['D3']+pat[q] if ba=='D2' else r+12+pat[q],.4*b),t+q*b/2+hum(),.34*(1.2 if q%4==0 else 1),-.35,.2)
        for q in range(16): m(vla(a[(0,1,2,1)[q%4]],.22*b),t+q*b/4+hum(),.13*(1.2 if q%4==0 else 1),.35,.25)
        m(tim[2],t,.42,0,.35); m(tim[2],t+1.5*b,.24,0,.35); m(tim[0],t+3*b,.32,0,.35); [m(clv,t+q*b,.05,.5,.3) for q in range(4)]
        if i>=4: [m(hoorn(x-12,3.7*b,.4),t,.13,.15,.5) for x in a]
        else: m(hoorn(a[0]-12,3.6*b,.5),t,.15,.15,.5)
        if i%2: [m(harp(x+12,1.5),t+(2+j/3)*b,.12,.5,.5) for j,x in enumerate(a+[a[0]+12])]
    for t,d,x in((16,3,'A4'),(19,.9,'C5'),(20,2.8,'D5'),(23,.9,'Bb4'),(24,1.9,'D5'),(26,1.9,'F5'),(28,3.6,'E5')): m(trem(N[x],d*b,.3),t*b,.20,-.25,.5)
    m(sus,29*b,.22,.2,.4); lus(m,'kluis',2.2)
def haast():
    b=60/140; m=Mix(32*b)
    for i in range(8):
        t=i*4*b; m(bd,t,.5,0,.2); m(bdz,t+.5*b,.36,0,.2); m(bd,t+2*b,.5,0,.2); m(bdz,t+2.5*b,.36,0,.2); x=N['D3']+(0,0,1,1,3,3,4,4)[i]
        for q in range(16): m(cel(x if q%4 else x-12,.2*b),t+q*b/4,.24*(1.3 if q%4==0 else 1),-.3,.15); 
        for q in range(8): m(vla(x+12,.2*b),t+(q+.5)*b/2,.14,.3,.2); m(wb[2 if q%2==0 else 0],t+q*b/2,.13,.1,.25)
        m(trem(x+24,3.9*b,.25),t,.20,-.1,.4); m(tim[(0,0,1,1,2,2,3,3)[i]],t,.36,0,.3); m(cbs(x-24,3.9*b,.2),t,.2)
        if i%2: m(tim[3],t+3*b,.3); m(tim[3],t+3.5*b,.36)
    m(sus,28*b,.26,0,.4); lus(m,'haast',1.6)
def wacht():
    b=60/100; sw=.64; m=Mix(32*b); R=['A1 E2 A2 G2','A1 C2 D2 D#2','E2 B1 E2 G2','A1 G1 A1 B1','D2 A2 D2 F2','A1 E2 C2 A1','F2 E2 D2 B1','E1 G#1 B1 E2']; mel={0:'A4 . C5 E5 . D#5 E5 .',1:'. C5 . A4 . . . .',2:'G4 . B4 E5 . D5 B4 .',3:'A4 . . . . E4 G4 G#4',4:'A4 . D5 F5 . E5 D5 .',5:'C5 . A4 . . . . .',6:'F5 . E5 D5 . C5 B4 .',7:'G#4 . B4 . E4 . . .'}
    for i in range(8):
        t=i*4*b
        for q,x in enumerate(n(R[i])): m(cbp(x,.8*b),t+q*b+hum(),.58,-.1,.15)
        for q in range(4): m(shD,t+q*b,.07,.5); m(shU,t+(q+sw)*b,.05,.5)
        m(snap,t+b,.17,-.3,.35); m(snap,t+3*b,.17,-.3,.35); m(tik[0],t+(3+sw)*b,.07,.2)
        for q,x in enumerate(mel[i].split()):
            if x!='.': tt=t+(q//2+(sw if q%2 else 0))*b; m(piz(N[x],.5*b),tt,.24,.25,.3); m(mar(N[x]-12,.6*b),tt,.16,.35,.3)
        if i in(1,3,5,7): [m(vib(x,2*b,.4),t+(2+sw)*b,.08,-.4,.5) for x in n(('A3 C4 E4 G4','A3 C4 E4','G3 C4 E4','G#3 D4 E4')[i//2])]
    for t,d,x in((6,1.5,'E5'),(14.66,1.2,'C5'),(22,1.6,'E5'),(30,1.4,'G#4')): m(harmon(N[x],d*b,.2),t*b,.13,-.3,.5)
    lus(m,'wacht',1.7)
def einde():
    b=60/118; m=Mix(32*b); ak=[('F2','A3 C4 F4'),('D2','A3 D4 F4'),('Bb1','Bb3 D4 F4'),('C2','Bb3 C4 E4'),('F2','A3 C4 F4'),('A1','A3 C#4 G4'),('Bb1','Bb3 D4 F4'),('C2','Bb3 C4 E4')]; k=kick()
    for i,(ba,ar) in enumerate(ak):
        t=i*4*b; a=n(ar)
        for q in range(4): m(k,t+q*b,.42,0,.05); m(hh,t+(q+.5)*b,.09,.3); m(tamb,t+(q+.5)*b,.08,-.4,.2); m(cbp(N[ba]+(0,7,12,7)[q],.7*b),t+q*b,.5,-.1)
        for c in(1,3): m(clap[i%3],t+c*b,.24,.1,.25); m(snz[0],t+c*b,.16,.05,.2)
        for o in(.5,1.5,2.5,3.5): [m(piano(x+12,.3*b),t+o*b,.12,.2,.2) for x in a]
        for o,g in((0,1),(1.5,.8)): [m(trp(x+12,.35*b),t+o*b,.12*g,.3,.35) for x in a]; [m(tbn(x,.35*b),t+o*b,.11*g,-.3,.35) for x in a]
    for i,x in enumerate('F5 . A5 . C6 . A5 . D6 . C6 . A5 . . . Bb5 . D6 . F6 . D6 . C6 . . . E5 G5 Bb5 C6 F5 . A5 . C6 . F6 . E6 . C#6 . A5 . . . Bb5 . D6 . F6 . D6 . E6 . C6 . . . . .'.split()):
        if x!='.': m(glock(N[x],.8),i*b/2,.09,.35,.4)
    lus(m,'einde',1.4)
if __name__=='__main__':
    import sys
    for f in (sys.argv[1:] or ['west','show','maffia','kluis','haast','wacht','einde']): globals()[f]()
