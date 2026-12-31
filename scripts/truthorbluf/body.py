goud=mat('goud',(1.0,.68,.2),.22,1); T=.82
_p=goud.node_tree.nodes['Principled BSDF']; _p.inputs['Emission Color'].default_value=(1,.5,.08,1); _p.inputs['Emission Strength'].default_value=.16
sc.render.use_persistent_data=True; sc.view_settings.look='AgX - Medium High Contrast'
cam=bpy.data.cameras.new('c'); cam.sensor_fit='HORIZONTAL'; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); co.location=(0,-4.0,2.05); co.rotation_euler=(Vector((0,.3,1.4))-co.location).to_track_quat('-Z','Y').to_euler(); sc.camera=co
if VORM=='lig': sc.render.resolution_x=W; sc.render.resolution_y=W*9//16; cam.lens=34
else: sc.render.resolution_x=W; sc.render.resolution_y=W*2; cam.lens=47; cam.shift_y=.02
cam.dof.use_dof=SOORT=='still'; cam.dof.focus_distance=4.1; cam.dof.aperture_fstop=2.8
MIST=SOORT=='still'
def mist(*a):
    if MIST: nevel(*a)

def set_west():
    wereld(hx('#ffb469'),.12); h1=hout('plank','#5b3216','#8f5629',.62,'z'); h2=hout('tafel','#6a3a1a','#a86a34',.38,'x',.3); d_=hout('donker','#2c170b','#4a2912',.55,'x')
    blok((9,9,.1),hout('vloer','#4a2912','#7a4a24',.6,'y'),(0,-.5,-.05))
    for i in range(38):
        x=-4.625+i*.25
        if abs(x)>.78: blok((.24,.08,5.6),h1,(x,2.6,2.8),b=.012)
        else: blok((.24,.08,3.1),h1,(x,2.6,4.1),b=.012)
    for z in(4.35,): blok((9,.3,.26),d_,(0,2.45,z),b=.03)
    for s in(-1,1):
        blok((.12,.16,2.7),d_,(s*.84,2.55,1.35),b=.02); e=leeg((s*.77,2.52,0),s*-.42)
        for k in(-1,1): blok((.09,.05,1.25),h2,(-s*(.36+k*.31),0,1.5),b=.012,ouder=e)
        for k in(-1,1): blok((.7,.05,.1),h2,(-s*.36,0,1.5+k*.57),b=.012,ouder=e)
        for k in range(9): blok((.55,.02,.09),h1,(-s*.36,0,1.06+k*.11),(.6,0,0),b=.004,ouder=e)
        blok((1.5,.3,.05),h2,(s*3.1,2.4,1.35)); blok((1.5,.3,.05),h2,(s*3.1,2.4,2.05))
        for i in range(8):
            for zz in(1.375,2.075): k=random.choice(['#5a1d10','#2c4a24','#8a4a12','#6a5a2a']); g=mat('fles',k,.12,coat=.5); a=s*3.1-.62+i*.18; cil(.05,.3,g,(a,2.38,zz+.15),b=.02); cil(.018,.14,g,(a,2.38,zz+.36),b=.004)
        for (X,Z) in((2.62,3.15),(1.55,3.55)):
            ring(.46,.045,d_,(s*X,2.48,Z),(1.57,0,0)); cil(.09,.12,d_,(s*X,2.48,Z),(1.57,0,0))
            for i in range(5): blok((.9,.04,.05),d_,(s*X,2.48,Z),(0,i*math.pi/5,0),b=.006)
        lm=mat('lamp','#ffb050',.4,emit=22)
        for x,y,z in((s*1.62,.2,T),):
            cil(.05,.13,lm,(x,y,z+.13),b=.03); cil(.075,.05,goud,(x,y,z+.03)); cil(.07,.04,goud,(x,y,z+.24),r2=.03); licht('POINT',(x,y,z+.2),(0,0,0),'#ff9a3c',14,.05)
    blok((1.9,.18,.16),d_,(0,2.55,2.62),b=.02); vlak(9,6,mat('lucht','#ffab4a',1,emit=2.2),(0,6.5,2.4)); bol(.62,mat('zon','#ffd070',1,emit=7),(0,6.2,2.0))
    blok((9,4,.1),mat('zand','#d08a4a',.9),(0,5,-.04)); cac=mat('cactus','#33401f',.8)
    x,s=.38,.8; cil(.09*s,1.7*s,cac,(x,4.6,.85*s),b=.06); cil(.06*s,.5*s,cac,(x+.24*s,4.6,1.1*s),b=.04); cil(.05*s,.24*s,cac,(x+.12*s,4.6,.88*s),(0,1.57,0),b=.03)
    blok((5.4,1.35,.09),h2,(0,-.05,T-.045),b=.02); 
    for i in range(22): blok((.24,.05,T-.14),h1,(-2.62+i*.25,-.5,(T-.14)/2),b=.01)
    blok((5.5,.09,.09),d_,(0,-.54,.07),b=.02); blok((5.5,.07,.07),d_,(0,-.54,T-.13),b=.015)
    for i,(x,r) in enumerate(((-.14,.3),(0.0,.03),(.14,-.25))): blok((.125,.18,.002),mat('kaart','#f1e6cc',.5),(x,-.5+abs(x)*.12,T+.003+i*.002),(0,0,r),b=0)
    licht('AREA',(0,5.2,2.6),(0,0,1),'#ffa850',420,1.6); licht('AREA',(-2.3,-2.8,3.6),(0,0,.9),'#ffe6c4',165,1.3); licht('AREA',(2.3,-2.8,3.6),(0,0,.9),'#ffddb4',165,1.3); licht('AREA',(0,.6,4.4),(0,2.4,3),'#ffb060',50,1.5); mist(.009,'#ffd9a8',.6)
    return dict(mb=leer('leer','#5a2c12','#8a4a20'),mi=mat('voer','#7a1c18',.9,sheen=.5),mm=mat('brons','#c08a3c',.3,1),stijl='zacht',riem=leer('riem','#2a140a','#46240f'))
def set_show():
    wereld(hx('#101a3a'),.12); vl=mat('vloer','#06070d',.07,coat=1); blok((14,12,.1),vl,(0,0,-.05)); bl,orj,wit=mat('blauw','#0a5cff',.4,emit=5),mat('oranje','#ff3c06',.4,emit=5),mat('wit','#fff1da',.4,emit=4); don=mat('don','#0c0f1e',.35,.3,coat=.4)
    blok((14,.2,8),mat('achter','#080a16',.6),(0,4.2,4))
    for i in range(9):
        r=.7+i*.42
        for s in(-1,1):
            c=bpy.data.curves.new('b','CURVE'); c.dimensions='3D'; c.bevel_depth=.022; p=c.splines.new('POLY'); M=48; p.points.add(M)
            for k in range(M+1): a=math.pi/2+s*(.03+k/M*(math.pi-.06)); p.points[k].co=(math.cos(a)*r,3.9,2.3+math.sin(a)*r,1)
            ob('b',c,bl if s>0 else orj)
    for s in(-1,1):
        m=bl if s<0 else orj; blok((1.75,1.15,T-.1),don,(s*.98,0,(T-.1)/2),b=.05); blok((1.85,1.25,.08),mat('blad','#141a30',.15,coat=1),(s*.98,0,T-.04),b=.03)
        for zz in(.12,.34,.56): blok((1.78,.02,.03),m,(s*.98,-.585,zz),b=.004)
        blok((1.87,.02,.022),m,(s*.98,-.63,T-.045),b=.004)
        for i in range(3): licht('SPOT',(s*(1.2+i*1.3),2.6,5.4),(s*(.4+i*.75),-.6,0),'#4aa2ff' if s<0 else '#ff8a3c',650,.04,15,.3); cil(.12,.3,don,(s*(1.2+i*1.3),2.6,5.4),b=.02)
        licht('SPOT',(s*1.3,-2.9,4.6),(s*.85,0,.85),'#fff0dc',620,.1,32,.6); licht('AREA',(s*3.6,-1.2,2.2),(s*.8,0,1),'#1f6cff' if s<0 else '#ff5a18',90,1)
        for i in range(3): blok((.03,3.4,.02),m,(s*(2.4+i*.5),-1.6,.01),b=.004)
    ring(3.1,.02,wit,(0,.4,.01)); mist(.014,'#dfe8ff',.3)
    return dict(mb=mat('alu','#c9ced8',.24,1),mi=mat('voer','#1b2140',.9,sheen=.4),mm=mat('chr','#f0f2f6',.08,1))
def set_maffia():
    wereld(hx('#20302a'),.06); muur=ruis(mat('muur','#1f2e28',.85),(1,1,1),'#18241f','#263a32',.2,6,3); lam=hout('lambr','#1d0f08','#371d0f',.35,'z',.4); taf=hout('tafel','#2a140a','#4f2a14',.22,'x',.7)
    blok((10,9,.1),hout('vloer','#1c100a','#35200f',.4,'y'),(0,-.5,-.05)); blok((10,.1,6),muur,(0,2.7,3)); 
    for i in range(21): blok((.44,.06,1.25),lam,(-4.65+i*.465,2.62,.62),b=.03)
    blok((10,.14,.09),lam,(0,2.6,1.29),b=.02)
    vlak(1.5,1.55,mat('nacht','#5f8fc0',1,emit=1.7),(0,2.62,2.55)); 
    for i in range(15): blok((1.5,.09,.012),mat('lamel','#1a1c1c',.5),(0,2.52,1.84+i*.102),(.75,0,0),b=.002)
    for s in(-1,1): blok((.1,.14,1.8),lam,(s*.8,2.55,2.55)); blok((1.7,.14,.1),lam,(0,2.55,2.55+s*.85))
    blok((5.0,1.4,.09),taf,(0,-.05,T-.045),b=.03); blok((3.8,.9,T-.1),taf,(0,.1,(T-.1)/2),b=.04)
    for i in range(8): blok((.4,.04,.5),lam,(-1.61+i*.46,-.36,.38),b=.02)
    cil(.012,3.4,mat('snoer','#0a0a0a',.6),(0,-.1,4.22),b=0); kap=cil(.34,.2,mat('kap','#123226',.25,coat=.8),(0,-.1,2.5),b=.0,r2=.09); kap.modifiers.clear(); bm=bmesh.new(); bm.from_mesh(kap.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.normal.z<-.9],context='FACES'); bm.to_mesh(kap.data); bm.free(); q=kap.modifiers.new('s','SOLIDIFY'); q.thickness=.008; bol(.07,mat('peer','#ffd08a',.4,emit=30),(0,-.1,2.43)); licht('SPOT',(0,-.1,2.33),(0,-.1,0),'#ffc88a',820,.05,140,.5)
    gl=mat('glas','#ffffff',.02); gl.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=1; wh=mat('whisky','#c8661a',.05); wh.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=.85
    for x in(-.16,.16): cil(.05,.12,gl,(x,-.3,T+.061),b=.006); cil(.043,.045,wh,(x,-.3,T+.034),b=.002)
    cil(.09,.03,mat('asbak','#2a2c2e',.2,.6),(0,-.46,T+.016),b=.008); cil(.014,.16,ruis(mat('sigaar','#4a2a16',.8),(1,1,1),None,None,.3,3,90),(.03,-.46,T+.045),(0,1.4,.5),b=.004); 
    for s in(-1,1): blok((.9,.7,1.5),leer('fauteuil','#2c0d0c','#451513',.35),(s*3.0,.9,.75),b=.16); licht('SPOT',(s*1.8,-1.6,3.6),(s*1.56,2.6,1.95),'#ffd2a0',150,.1,44,.8); licht('SPOT',(s*1.2,-2.6,3.4),(s*.8,0,.9),'#ffd9ac',110,.12,34,.7)
    licht('AREA',(-3.8,-1.5,2.8),(0,.4,1),'#8fc0e8',70,1.2); licht('AREA',(3.8,-1.5,2.8),(0,.4,1),'#8fc0e8',45,1.2); licht('AREA',(0,2.3,2.6),(0,-1,1),'#6a9ccc',50,1.2); mist(.02,'#ffe6c8',.35)
    return dict(mb=leer('zwl','#0c0b0c','#1c191a',.3),mi=mat('voer','#3a2a18',.9,sheen=.5),mm=mat('messing','#b98d48',.28,1))
def staven(loc,n,rz=0,m=goud):      # een stapel goudstaven
    me=bpy.data.meshes.new('staaf'); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: k=.8 if v.co.z>0 else 1; v.co=Vector((v.co.x*.3*(k*.5+.5),v.co.y*.13*k,v.co.z*.085))
    bm.to_mesh(me); bm.free(); me.materials.append(m); e=leeg(loc,rz)
    for lz in range(n):
        for i in range(n-lz):
            for j in range(2):
                o=bpy.data.objects.new('staaf',me); sc.collection.objects.link(o); o.parent=e; o.location=((j-.5)*.33+random.uniform(-.006,.006),(i-(n-lz-1)/2)*.15,.043+lz*.088); q=o.modifiers.new('b','BEVEL'); q.width=.008; q.segments=2
def hoop(x,y,z,r,h,n):              # een berg munten
    pl=[]
    for _ in range(n): a=random.random()*6.283; q=random.random()**.55; pl.append(((x+math.cos(a)*q*r,y+math.sin(a)*q*r*.8,z+h*(1-q)**1.05+random.random()*.02),(random.gauss(0,.45),random.gauss(0,.45),random.random()*6)))
    e=leeg((x,y,z)); munten([((l[0]-x,l[1]-y,l[2]-z),q) for l,q in pl],goud,e)
    for c in e.children: c.scale=(1.7,1.7,1.7)
    c=cil(r*.93,h*.94,mat('hoopk','#8a5a14',.5,1),(x,y,z+h*.46),b=0,r2=.02); c.scale=(1,.8,1)
def tafel_kluis():
    zw=mat('zwart','#0a0a0c',.12,coat=1); vilt=ruis(mat('vilt','#7c0410',1),(1,1,1),None,None,.25,3,220); vilt.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.05
    blok((5.0,1.4,.1),zw,(0,-.05,T-.06),b=.04); blok((4.75,1.2,.012),vilt,(0,-.05,T-.004),b=.004); blok((5.06,1.46,.03),goud,(0,-.05,T-.115),b=.01); blok((3.6,.8,T-.1),zw,(0,.1,(T-.1)/2),b=.05)
    for i in range(5): blok((.62,.02,.44),goud,(-1.42+i*.71,-.305,.36),b=.02); blok((.58,.03,.4),zw,(-1.42+i*.71,-.31,.36),b=.02)
    return dict(mb=mat('aluzw','#101014',.25,coat=.8),mi=mat('voer','#7a0f1a',.9,sheen=.6),mm=goud)
def set_kluis():
    wereld(hx('#3a2410'),.25); blok((9,9,.1),ruis(mat('marmer','#0a0a0c',.08,coat=1),(1,1,1),'#070606','#1d1610',0,9,1.6),(0,-.5,-.05))
    st=ruis(mat('staal','#9a8a70',.3,1),(1,1,1),None,None,.05,3,60); R0=1.02; Z0=2.35
    # achterwand vol kluisjes, met een rond gat
    me=bpy.data.meshes.new('luik'); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(.37,.05,.235),verts=bm.verts); bm.to_mesh(me); bm.free(); me.materials.append(st)
    ml=bpy.data.meshes.new('slot'); bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=20,radius1=.028,radius2=.022,depth=.04); bm.to_mesh(ml); bm.free(); ml.materials.append(goud)
    def luikjes(mx,cond):
        for i in range(-12,13):
            for k in range(23):
                x,z=i*.39,.14+k*.255
                if cond(x,z):
                    o=bpy.data.objects.new('l',me); sc.collection.objects.link(o); o.matrix_world=mx@Matrix.Translation((x,0,z)); q=o.modifiers.new('b','BEVEL'); q.width=.012; q.segments=2
                    p=bpy.data.objects.new('s',ml); sc.collection.objects.link(p); p.matrix_world=mx@Matrix.Translation((x+.1,-.035,z))@Matrix.Rotation(1.5708,4,'X')
    from mathutils import Matrix
    luikjes(Matrix.Translation((0,2.9,0)),lambda x,z: max(0,abs(x)-.19)**2+max(0,abs(z-Z0)-.12)**2>(R0+.2)**2 and abs(x)<4.3)
    dk=mat('dkr','#1a120a',.5,.6); 
    # wand met gat
    m2=bpy.data.meshes.new('w'); bm=bmesh.new(); M=72; a=[bm.verts.new((math.cos(i*2*math.pi/M)*(R0+.02),0,math.sin(i*2*math.pi/M)*(R0+.02))) for i in range(M)]; b=[bm.verts.new((math.cos(i*2*math.pi/M)*7,0,math.sin(i*2*math.pi/M)*7)) for i in range(M)]
    for i in range(M): bm.faces.new((a[i],a[(i+1)%M],b[(i+1)%M],b[i]))
    bm.to_mesh(m2); bm.free(); ob('w',m2,dk,loc=(0,2.95,Z0))
    ring(R0+.07,.1,goud,(0,2.84,Z0),(1.57,0,0)); ring(R0-.05,.04,st,(0,2.8,Z0),(1.57,0,0))
    for i in range(20): an=i*math.pi/10; cil(.03,.05,st,(math.cos(an)*(R0+.07),2.73,Z0+math.sin(an)*(R0+.07)),(1.57,0,0),b=.01)
    for s in(-1,1): luikjes(Matrix.Translation((s*4.0,0,0))@Matrix.Rotation(-s*1.5708,4,'Z'),lambda x,z: abs(x)<2.9)
    # door het gat zie je het casino
    rood=ruis(mat('gordijn','#8a0f1a',.75,sheen=.6),(1,1,1),None,None,.1,3,40)
    for i in range(17): cil(.17,4.6,rood,(-1.8+i*.225,5.6+.1*(i%2),2.3),b=0,seg=24)
    licht('SPOT',(0,3.6,4.2),(0,5.6,2.2),'#ffb070',700,.2,80,.8); blok((4,3,.1),mat('vl2','#160606',.2,coat=1),(0,4.6,-.05))
    # goud
    zwm=mat('zwm','#0d0a0a',.2,coat=1)
    for s in(-1,1): blok((1.7,.9,.62),zwm,(s*2.6,1.6,.31),b=.03); staven((s*2.2,1.6,.62),6,.1*s); staven((s*3.0,1.5,.62),5,-.15*s); hoop(s*1.3,1.75,0,.85,1.12,460); hoop(s*1.62,-1.35,0,.5,.26,150); staven((s*.98,-1.15,0),2,.3*s)
    hoop(0,2.0,0,1.0,1.3,560)
    k=tafel_kluis()
    for s in(-1,1): licht('SPOT',(s*1.5,-2.6,4.6),(s*.85,0,.8),'#ffe2b0',620,.12,36,.6); licht('SPOT',(s*2.6,-.4,4.8),(s*2.0,1.9,.6),'#ffcf80',420,.2,60,.8); licht('POINT',(s*1.7,.9,2.6),(0,0,0),'#ffb860',45,.3)
    licht('SPOT',(0,.3,4.9),(0,2.1,.6),'#ffd694',420,.2,50,.8); licht('AREA',(0,-4.2,3.4),(0,0,1),'#ffd9b0',90,1.6); return k
def deur():                          # de kluisdeur van buiten. Geeft de delen terug die bewegen
    wereld(hx('#3a1014'),.2); zw=mat('zwart','#0a0a0c',.12,coat=1); rood=ruis(mat('gordijn','#5a0a12',.75,sheen=.6),(1,1,1),None,None,.1,3,40); st=ruis(mat('staal','#8d8f96',.28,1),(1,1,1),None,None,.05,3,60); st2=mat('st2','#3c3d43',.3,1)
    blok((11,10,.1),ruis(mat('marmer','#0a0a0c',.08,coat=1),(1,1,1),'#050506','#1a1512',0,9,1.6),(0,-1,-.05)); Z0=1.75; Y=2.75
    m2=bpy.data.meshes.new('w'); bm=bmesh.new(); M=96; a=[bm.verts.new((math.cos(i*2*math.pi/M)*1.3,0,math.sin(i*2*math.pi/M)*1.3)) for i in range(M)]; b=[bm.verts.new((math.cos(i*2*math.pi/M)*8,0,math.sin(i*2*math.pi/M)*8)) for i in range(M)]
    for i in range(M): bm.faces.new((a[i],a[(i+1)%M],b[(i+1)%M],b[i]))
    bm.to_mesh(m2); bm.free(); ob('w',m2,mat('wand','#1c0a0d',.75),loc=(0,Y,Z0))
    for s in(-1,1):
        for i in range(15): cil(.16,6,rood,(s*(1.95+i*.21),2.55+.1*(i%2),3),b=0,seg=24)
        blok((.14,.2,6),goud,(s*1.8,2.45,3),b=.03)
    ring(1.42,.11,goud,(0,Y-.05,Z0),(1.57,0,0)); ring(1.32,.05,st,(0,Y-.08,Z0),(1.57,0,0))
    for i in range(24): an=i*math.pi/12; cil(.035,.06,st,(math.cos(an)*1.42,Y-.16,Z0+math.sin(an)*1.42),(1.57,0,0),b=.01)
    # de tunnel en het goud erachter
    me=bpy.data.meshes.new('tun'); bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=False,segments=96,radius1=1.3,radius2=1.3,depth=1.0); bm.to_mesh(me); bm.free(); t=ob('tun',me,st2,loc=(0,Y+.5,Z0),rot=(1.57,0,0))
    for f in me.polygons: f.use_smooth=True
    for i in range(3): ring(1.29,.025,goud,(0,Y+.25+i*.3,Z0),(1.57,0,0))
    kastwand((0,7.2,0)); staven((-1.05,5.9,1.0),7,.1); staven((1.05,5.9,1.0),7,-.1); blok((6,1.6,1.0),goud,(0,5.9,.5),b=.03); blok((8,4,.1),goud,(0,5.6,.35)); hoop(0,5.4,.4,1.5,1.55,1100); hoop(-1.3,4.9,.4,.75,.85,420); hoop(1.3,4.9,.4,.75,.85,420)
    for s in(-1,1): staven((s*.95,4.35,.4),4,.2*s)
    licht('AREA',(0,4.0,3.4),(0,6.2,1.2),'#ffcf80',330,1.2); licht('SPOT',(0,4.2,4.6),(0,7.2,2.4),'#ffc870',900,.3,95,.7); bak_=licht('AREA',(0,6.6,2.4),(0,0,1.4),'#ffc060',0,2.2)
    # de deur zelf, aan een scharnier links
    sp=leeg((-1.36,Y-.12,Z0)); C=(1.36,0,0); cil(1.27,.16,st,(1.36,-.04,0),(1.57,0,0),b=.04,ouder=sp,seg=96); cil(1.14,.34,st2,(1.36,.18,0),(1.57,0,0),b=.03,ouder=sp,seg=96); cil(.95,.06,st2,(1.36,-.14,0),(1.57,0,0),b=.02,ouder=sp,seg=96); ring(.95,.035,goud,(1.36,-.17,0),(1.57,0,0),ouder=sp); ring(1.18,.03,goud,(1.36,-.13,0),(1.57,0,0),ouder=sp)
    gr=[]
    for i in range(16):
        an=i*math.pi/8; cil(.045,.07,goud,(1.36+math.cos(an)*1.07,-.15,math.sin(an)*1.07),(1.57,0,0),b=.014,ouder=sp)
        g=cil(.05,.26,mat('chr','#e8e8ec',.1,1),(1.36+math.cos(an)*1.16,.2,math.sin(an)*1.16),(0,1.5708-an,0),b=.012,ouder=sp); gr.append((g,an))
    w=leeg((1.36,-.32,0)); w.parent=sp; ring(.46,.04,goud,(0,0,0),(1.57,0,0),ouder=w); cil(.13,.2,goud,(0,.05,0),(1.57,0,0),b=.03,ouder=w); cil(.06,.3,st,(0,.12,0),(1.57,0,0),ouder=w)
    for i in range(3): blok((1.1,.045,.055),goud,(0,0,0),(0,i*math.pi/3,0),b=.014,ouder=w)
    for i in range(6): an=i*math.pi/3; bol(.05,goud,(math.cos(an)*.56,0,math.sin(an)*.56),ouder=w)
    for s in(-1,1): cil(.09,.3,goud,(0,-.05,s*.7),b=.02,ouder=sp)
    licht('SPOT',(-1.4,-3.2,4.6),(0,2.7,Z0),'#ffd694',900,.2,50,.7); licht('SPOT',(1.8,-3.2,3.8),(0,2.7,Z0),'#ffb070',520,.25,50,.7)
    for s in(-1,1): licht('SPOT',(s*3.4,.4,4.8),(s*2.6,2.6,1.2),'#ff9a5a',300,.2,50,.8)
    licht('AREA',(0,-3.4,.8),(0,2.7,1.6),'#ff8a70',40,1.6); return sp,w,gr,bak_,Z0,Y

def kastwand(loc):
    st=mat('kluisjes','#a88a50',.28,1); me=bpy.data.meshes.new('luik'); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(.37,.05,.235),verts=bm.verts); bm.to_mesh(me); bm.free(); me.materials.append(st); vlak(9,7,mat('kwz','#1a0f06',.6),(loc[0],loc[1]+.05,3))
    for i in range(-9,10):
        for k in range(18): o=bpy.data.objects.new('l',me); sc.collection.objects.link(o); o.location=(loc[0]+i*.39,loc[1],.14+k*.255); q=o.modifiers.new('b','BEVEL'); q.width=.012; q.segments=2; o.rotation_euler=(random.uniform(-.02,.02),0,random.uniform(-.02,.02)); cil(.026,.05,goud,(loc[0]+i*.39+.1,loc[1]-.04,.14+k*.255),(1.57,0,0),b=.005,seg=16)
