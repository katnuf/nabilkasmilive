from muziek import *
import sys
def ak(m,inst,s,t,d,g,rev=.4,sp=.5):
    for j,x in enumerate(n(s)): m(inst(x,d) if d else inst(x),t+j*.004,g,-sp+2*sp*j/max(1,len(s.split())-1),rev)
def munten(m,t,k,span,g=.3):
    for i in range(k): m(munt(),t+span*rng.random()**1.6,g*rng.uniform(.4,1),rng.uniform(-.8,.8),.25)
def slot(m,t,g=.8): m(anvz[:int(.09*SR)]*np.linspace(1,0,int(.09*SR)),t,.35*g,-.2,.1); m(wb[2],t,.4*g,.1,.1); m(stick,t+.012,.4*g,0,.1)
def F_cut(): m=Mix(1.1); m(ruis(.3,500,3500),0,.25,0,.1); m(bdm,.02,.9,0,.3); m(kick(.4,42),.02,.8,0,.1); ak(m,tbn,'D2 A2 D3',.02,.35,.35); m(slap,.02,.3,0,.3); los(m,'cut',.95,1.0,.7)
def F_truth(): m=Mix(3); m(ruis(.4,300,5000),0,.35,0,.1); t=.33; m(crash,t,.25,.2,.4); m(tim[1],t,.5,0,.3); ak(m,trs,'D5 F#5 A5',t,1.3,.26,.5); ak(m,hoorn,'D4 F#4 A4',t,1.5,.3,.5); [m(harp(x,1.6),t+.05+i*.035,.24,-.6+i*.08,.6) for i,x in enumerate(n('D4 F#4 A4 D5 F#5 A5 D6 F#6 A6 D7'))]; ak(m,glock,'A5 D6 F#6',t+.1,1.6,.12,.6); m(boom,t+.1,.12,.3,.6); los(m,'truth',2.6,2.2,.8)
def F_bluf(): m=Mix(3); m(ruis(.4,2500,200),0,.4,0,.1); t=.33; m(gongz,t,.35,0,.5); m(bd,t,.8,0,.3); m(kick(.7,34),t,.9,0,.1); m(tim[0],t,.7,0,.4); ak(m,tbs,'D2 Ab2 D3 F3',t,1.3,.42,.5); ak(m,hoorn,'D3 Ab3',t,1.4,.3,.5); m(ctrem(N['Ab2'],1.5,.4),t,.35,-.3,.5); m(cbs(N['D1'] if N['D1']>=min(cbs.n)-3 else N['D2'],1.6,.4),t,.5); m(anv,t,.22,.2,.5); m(vsl,t+.5,.25,.3,.5); los(m,'bluf',2.6,2.4,.85)
def F_intro():      # het bed onder de intro: spanning, dan het logo, dan een staartje
    m=Mix(10); [m(cel(N['D3']+(0,0,1,0,3,0,1,0)[i%8],.16),i*.2375,.3*(1.2 if i%4==0 else 1),-.3,.2) for i in range(17)]; [m(clv,i*.475,.12,.4,.3) for i in range(9)]; m(trem(N['D5'],3.4,.4),.2,.16,0,.5); m(trem(N['Ab5'] if 0 else N['F5'],1.6,.4),2.2,.16,.2,.5); m(sus[:int(2.4*SR)],1.75,.4,0,.4); [m(tim[0],t,.4,0,.3) for t in(0,.95,1.9,2.85)]; m(ruis(.9,200,6000,1.2,lambda q:q**2),3.1,.25,0,.2)
    k=kick()
    for i in range(8): t=6.2+i*.4; m(k,t,.4,0,.05); m(hh,t+.2,.12,.3,.1); m(cbp(n('D2 A2 D3 A2 G2 D3 A2 A1')[i],.38),t,.55); (m(snap,t,.3,-.2,.3) if i%2 else None)
    [ak(m,s,'D4 F#4 A4',t,.25,.22) for t in(6.2,6.8,7.8,8.4) for s in(trp,)]; ak(m,trp,'D5 F#5 A5',9.4,.5,.3); ak(m,tbn,'D3 A3 D4',9.4,.5,.35); m(crash,9.4,.25,0,.4); m(bd,9.4,.6); los(m,'intro',10.8,1.6,.72)
def F_finale():     # gelijk met het filmpje van de kluisdeur: wiel 0,25-1,5, bouten 1,15-1,6, open 1,7-3,5, naar binnen 3,95
    m=Mix(6); m(ctrem(N['D2'],3.6,.5),0,.3,-.2,.5); m(cbs(N['D2'],3.7,.4),0,.35,0,.4); [m(rats[:int(.1*SR)],.25+i*.09,.18+.012*i,-.2+.03*i,.35) for i in range(14)]; [m(anvz[:int(.35*SR)]*np.linspace(1,0,int(.35*SR))**2,1.15+i*.11,.26,(-1)**i*.4,.45) for i in range(4)]; m(bd,1.62,.8,0,.4); m(anv,1.62,.3,0,.5); m(gong[:int(3*SR)],1.68,.3,0,.4)
    t=T(1.9); kr=np.sin(2*np.pi*np.cumsum(70+34*np.sin(t*5)+20*rng.standard_normal(len(t)).cumsum()/900)/SR); kr=sosfilt(butter(2,[180,1500],'band',fs=SR,output='sos'),np.sign(kr)); m((kr*np.sin(np.linspace(0,np.pi,len(t)))*.4).astype(np.float32),1.75,.3,-.4,.5); m(timr[0][:int(2.2*SR)],1.75,.5,0,.3); m(sus,1.45,.5,0,.4); [m(trem(x,1.9,.2),2.0,.16+.03*i,.2*i-.2,.5) for i,x in enumerate(n('D4 A4 D5 F5'))]; ak(m,hoorn,'D3 A3 D4',2.4,1.5,.22,.5)
    t=3.95; m(crash,t,.4,0,.5); m(bd,t,1,0,.4); m(kick(.8,36),t,.8); m(tim[1],t,.7,0,.4); ak(m,trs,'D5 F#5 A5 D5',t,1.3,.3,.5); ak(m,tbs,'D3 A3 D4 F#4',t,1.3,.4,.5); ak(m,hoorn,'D4 F#4 A4',t,1.4,.3,.5); [m(harp(x,1.6),t+.05+i*.04,.2,-.6+i*.1,.6) for i,x in enumerate(n('D4 A4 D5 F#5 A5 D6 F#6 A6'))]; munten(m,t+.1,40,1.6,.3); los(m,'finale',6.6,2.4,.88)
def F_klep(): m=Mix(1); m(ruis(.25,900,200),0,.3); m(bdm,.02,1,0,.3); m(kick(.35,46),.02,.8); m(slap,.02,.45,0,.25); m(lees(V+'Idiophones/Struck Idiophones/Woodblock/wood_click_ff.wav'),.03,.4,0,.2); los(m,'klep',.9,.8,.85)
def F_klik(): m=Mix(1); slot(m,.0); slot(m,.13,.8); m(ruis(.3,600,2200),.16,.12); los(m,'klik',.6,.5,.6)
def F_open(): m=Mix(1); slot(m,0); slot(m,.05); m(ruis(.55,300,2600),.08,.35,0,.2); t=T(.4); m((np.sin(2*np.pi*(180*t+260*t*t))*np.sin(np.linspace(0,np.pi,len(t)))*.25).astype(np.float32),.1,.25); los(m,'open',.95,.8,.75)
def F_goud(): m=Mix(3.4); munten(m,0,70,1.9,.34); m(boom,0,.16,.2,.4); b=.13; [ak(m,trp,a,t*b,d,.3,.4) for a,t,d in(('D5 F#5 A5',0,.1),('D5 F#5 A5',1,.1),('D5 F#5 A5',2,.1),('F#5 A5 D5',3,.9))]; ak(m,tbn,'D3 A3 D4',0,.2,.35); ak(m,tbs,'D3 A3 D4',3*b,.9,.3); m(tim[1],0,.5); m(tim[1],3*b,.6); m(crash,3*b,.25,0,.5); ak(m,glock,'D6 F#6',3*b,1.4,.12,.5); los(m,'goud',3.2,1.6,.82)
def F_trom(): m=Mix(2.2); x=rol[:int(1.7*SR)]; m(x*np.linspace(.25,1,len(x)),0,.7,0,.2); m(timr[1][:int(1.7*SR)]*np.linspace(.3,1,min(len(timr[1]),int(1.7*SR))),0,.4,0,.2); m(trem(N['A4'],1.6,.05),0,.12,0,.3); los(m,'trom',1.78,.5,.72)
def F_ruilA(): m=Mix(1.4); m(tim[0],0,.6); ak(m,tbn,'D3 F3 Ab3',0,.3,.4); ak(m,trp,'D5 F5 Ab5',0,.3,.25); m(bd,0,.6); m(vsl,.1,.2,.2,.4); los(m,'ruilA',1.3,1.2,.78)
def F_houA(): m=Mix(1.4); m(tim[1],0,.6); ak(m,tbn,'D3 A3 D4',0,.3,.4); ak(m,trp,'D5 A5',0,.3,.22); m(bd,0,.6); los(m,'houA',1.2,1.2,.75)
def F_zoef(): m=Mix(.8); m(ruis(.55,350,2800),0,.6,-.4,.1); m(ruis(.5,2200,300),.12,.5,.4,.1); los(m,'zoef',.8,.5,.6)
def F_dreun(): m=Mix(.9); m(bdm,0,1); m(kick(.3,52),0,.6); m(wb[2],0,.25); los(m,'dreun',.7,.6,.72)
def F_vs(): m=Mix(2); m(bd,0,1,0,.4); m(kick(.6,38),0,.9); m(crash,0,.35,0,.4); ak(m,tbn,'D2 A2 D3',0,.4,.45); ak(m,trp,'D5 A4 F5',0,.35,.28); m(anv,0,.28,0,.5); m(slap,0,.4,0,.3); los(m,'vs',1.7,1.6,.88)
def F_tik(): m=Mix(.3); m(wb[2],0,.6,0,.1); m(clv,0,.25,0,.1); los(m,'tik',.2,.3,.5)
def F_tel(): m=Mix(.8); m(piz(N['D5'],.4),0,.5,0,.3); m(mar(N['D4'],.6),0,.5,0,.3); m(piz(N['A5'],.4),.11,.5,.2,.3); m(mar(N['A4'],.6),.11,.5,.2,.3); los(m,'tel',.7,.8,.5)
def F_gong(): m=Mix(2.4); m(gongz,0,.6,0,.3); m(bd,0,.7); m(tim[0],0,.5); ak(m,tbs,'D2 D3 Ab2',0,.7,.3); los(m,'gong',2.0,1.4,.82)
def F_kling(): m=Mix(1.2); ak(m,glock,'A5 D6 F#6',0,1.1,.3,.4); [m(munt(3200+400*i),i*.06,.4,.3*i-.3,.3) for i in range(3)]; los(m,'kling',1.0,1.0,.55)
def F_knop(): m=Mix(.3); m(stick,0,.4,0,.05); m(mar(N['D5'],.15),0,.4,0,.1); los(m,'knop',.2,.3,.42)
def F_plop():
    for i,x in enumerate(('D4','F#4','A4')): m=Mix(.6); m(mar(N[x],.4),0,.7,0,.25); m(piz(N[x]+12,.3),0,.4,0,.25); m(bdz,0,.3); los(m,f'plop{i+1}',.5,.6,.55)
def F_door(): m=Mix(2); b=.14; [ak(m,trp,a,t*b,d,.3,.4) for a,t,d in(('A4 D5',0,.1),('A4 D5',1,.1),('D5 F#5 A5',2,.7))]; ak(m,tbn,'D3 A3 D4',2*b,.6,.35); m(crash,2*b,.2,0,.4); m(tim[1],2*b,.5); m(snz[0],0,.3); m(snz[1],b,.3); los(m,'door',1.6,1.3,.75)
def F_win(): 
    m=Mix(6); b=.17; [ak(m,trp,a,t*b,d,.3,.4) for a,t,d in(('D5 F#5 A5',0,.12),('D5 F#5 A5',2,.12),('D5 F#5 A5',3,.12),('E5 G5 B4',4,.25),('F#5 A5 D5',6,.25),('G5 B5 D5',8,.25))]; ak(m,trs,'A5 F#5 D5',11*b,2.2,.32,.5); ak(m,tbs,'D3 A3 D4 F#4',11*b,2.2,.36,.5); ak(m,hoorn,'D4 F#4 A4',11*b,2.4,.28,.5); [m(tim[1] if t<11 else tim[0],t*b,.5,0,.35) for t in(0,4,6,8,11)]; x=rol[:int(1.8*SR)]; m(x*np.linspace(.3,1,len(x)),0,.25); m(crash,11*b,.4,0,.5); m(bd,11*b,.8); [m(harp(x,1.8),11*b+.1+i*.05,.2,-.7+i*.12,.6) for i,x in enumerate(n('D4 F#4 A4 D5 F#5 A5 D6 F#6 A6 D7'))]; munten(m,11*b,60,2.4,.3); los(m,'win',5.4,2.0,.88)
for k in (['F_'+a for a in sys.argv[1:]] or [k for k in dict(globals()) if k.startswith('F_')]): globals()[k]()
