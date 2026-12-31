# Vier sferen voor Truth or Bluf, steeds hetzelfde moment: twee koffers op tafel, twee spelers in beeld.
# python3 sfeer.py west|casino|show|maffia [breedte] [samples]
import bpy, bmesh, math, random, sys
from mathutils import Vector
HIER='/home/claude/tob/decor/'
SOORT,S,VORM=sys.argv[1:4]; W=int(sys.argv[4]); N=int(sys.argv[5])
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=N; sc.cycles.use_denoising=True
sc.cycles.max_bounces=6; sc.cycles.diffuse_bounces=3; sc.cycles.glossy_bounces=3; sc.cycles.volume_bounces=0; sc.cycles.sample_clamp_indirect=4
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True
def wereld(k,s): n=sc.world.node_tree.nodes['Background']; n.inputs[0].default_value=(*k,1); n.inputs[1].default_value=s
def hx(h): h=h.lstrip('#'); return tuple(((int(h[i:i+2],16)/255)**2.2) for i in(0,2,4))
# ---------- materialen ----------
def mat(naam,k,ruw=.5,met=0,coat=0,emit=0,sheen=0):
    m=bpy.data.materials.new(naam); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; k=hx(k) if isinstance(k,str) else k
    p.inputs['Base Color'].default_value=(*k,1); p.inputs['Roughness'].default_value=ruw; p.inputs['Metallic'].default_value=met; p.inputs['Coat Weight'].default_value=coat; p.inputs['Sheen Weight'].default_value=sheen
    if emit: p.inputs['Emission Color'].default_value=(*k,1); p.inputs['Emission Strength'].default_value=emit
    return m
def ruis(m,schaal=(1,1,1),k1=None,k2=None,bump=.0,det=6,freq=5,soort='noise'):
    t=m.node_tree; n=t.nodes; l=t.links; p=n['Principled BSDF']; c=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=schaal
    l.new(c.outputs['Object'],mp.inputs[0]); x=n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=freq; x.inputs['Detail'].default_value=det; l.new(mp.outputs[0],x.inputs['Vector'])
    f=x.outputs[0]
    if k1:
        r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.68; r.color_ramp.elements[0].color=(*hx(k1),1); r.color_ramp.elements[1].color=(*hx(k2),1); l.new(f,r.inputs[0]); l.new(r.outputs[0],p.inputs['Base Color'])
    if bump: b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.01; l.new(f,b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
    return m
def hout(naam,k1,k2,ruw=.5,as_='x',coat=0): return ruis(mat(naam,k1,ruw,coat=coat),{'x':(.6,9,9),'y':(9,.6,9),'z':(9,9,.6)}[as_],k1,k2,.35,8,4)
def leer(naam,k1,k2,ruw=.42): return ruis(mat(naam,k1,ruw,coat=.15),(1,1,1),k1,k2,.35,4,60)
def plaat(naam,bestand,emit=1.,ruw=.6):
    m=mat(naam,(.8,.8,.8),ruw); n=m.node_tree.nodes; l=m.node_tree.links; i=n.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(HIER+bestand); p=n['Principled BSDF']; l.new(i.outputs[0],p.inputs['Base Color']); l.new(i.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=emit; return m
# ---------- vormen ----------
def ob(naam,me,m=None,ouder=None,loc=(0,0,0),rot=(0,0,0)):
    o=bpy.data.objects.new(naam,me); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=rot
    if m: o.data.materials.append(m)
    if ouder: o.parent=ouder
    return o
def rond(o,b,seg=3):
    if b: x=o.modifiers.new('b','BEVEL'); x.width=b; x.segments=seg; x.limit_method='ANGLE'
    for f in o.data.polygons: f.use_smooth=True
    x=o.modifiers.new('n','WEIGHTED_NORMAL'); x.keep_sharp=True; return o
def blok(maat,m,loc=(0,0,0),rot=(0,0,0),b=.01,ouder=None):
    me=bpy.data.meshes.new('blok'); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=maat,verts=bm.verts); bm.to_mesh(me); bm.free(); return rond(ob('blok',me,m,ouder,loc,rot),b)
def cil(r,h,m,loc=(0,0,0),rot=(0,0,0),b=.004,ouder=None,r2=None,seg=48):
    me=bpy.data.meshes.new('cil'); bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h); bm.to_mesh(me); bm.free(); return rond(ob('cil',me,m,ouder,loc,rot),b)
def bol(r,m,loc,ouder=None,sch=(1,1,1)):
    me=bpy.data.meshes.new('bol'); bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=32,v_segments=16,radius=r); bm.to_mesh(me); bm.free(); o=ob('bol',me,m,ouder,loc); o.scale=sch
    for f in me.polygons: f.use_smooth=True
    return o
def ring(R,r,m,loc=(0,0,0),rot=(0,0,0),ouder=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=72,minor_segments=14,location=loc,rotation=rot); o=bpy.context.object; o.data.materials.append(m)
    for f in o.data.polygons: f.use_smooth=True
    if ouder: o.parent=ouder
    return o
def vlak(w,h,m,loc,rot=(math.pi/2,0,0),ouder=None):
    me=bpy.data.meshes.new('v'); me.from_pydata([(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[],[(0,1,2,3)]); u=me.uv_layers.new();
    for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]): u.data[i].uv=c
    return ob('v',me,m,ouder,loc,rot)
def bak(w,d,h,t,mb,mi,ouder,loc=(0,0,0),rot=(0,0,0)):
    me=bpy.data.meshes.new('bak'); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(w,d,h),verts=bm.verts); bmesh.ops.translate(bm,vec=(0,0,h/2),verts=bm.verts)
    top=max(bm.faces,key=lambda f:f.calc_center_median().z); bmesh.ops.inset_individual(bm,faces=[top],thickness=t); r=bmesh.ops.extrude_discrete_faces(bm,faces=[top]); f=r['faces'][0]
    bmesh.ops.translate(bm,vec=(0,0,-(h-t)),verts=f.verts); f.material_index=1
    for e in f.edges:
        for g in e.link_faces: g.material_index=1
    bm.to_mesh(me); bm.free(); o=ob('bak',me,mb,ouder,loc,rot); o.data.materials.append(mi); return rond(o,.012,4)
def leeg(loc,rz=0): o=bpy.data.objects.new('e',None); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(0,0,rz); return o
munt_me=None
def munten(plekken,m,ouder):
    global munt_me
    if not munt_me:
        munt_me=bpy.data.meshes.new('munt'); bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=28,radius1=.03,radius2=.03,depth=.006); fs=[f for f in bm.faces if abs(f.normal.z)>.9]; bmesh.ops.inset_individual(bm,faces=fs,thickness=.005,depth=-.0014); bm.to_mesh(munt_me); bm.free(); munt_me.materials.append(m)
    for loc,rot in plekken:
        o=bpy.data.objects.new('munt',munt_me); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.parent=ouder
# ---------- de koffer ----------
GROEP=[]; DEKSEL=[]
def koffer(x,y,z,rz,goud_,mb,mi,mm,goud,stijl='hard',riem=None):
    e=leeg((x*.82,y-.06,z),rz); e.scale=(1.16,)*3; w,d,h=.86,.58,.12; bak(w,d,h,.022,mb,mi,e)
    dk=leeg((0,d/2,h)); dk.parent=e; dk.rotation_euler=(0,0,0)
    bak(w,d,h*.72,.022,mb,mi,dk,(0,-d/2,h*.72),(math.pi,0,0))
    for sx in(-1,1):
        blok((.07,.016,.05),mm,(sx*.24,-d/2-.006,h-.022),b=.005,ouder=e); blok((.05,.014,.04),mm,(sx*.24,-d-.006,.022),b=.005,ouder=dk)
        for yy in(-1,1):
            for zz,ou in((.0,e),):
                blok((.075,.075,h+.006),mm,(sx*(w/2-.028),yy*(d/2-.028),h/2-.001),b=.02,ouder=ou) if stijl=='hard' else None
    # handvat
    for sx in(-1,1): blok((.026,.05,.028),mm,(sx*.095,-d/2-.02,h*.5),b=.006,ouder=e)
    blok((.2,.026,.03),mb,(0,-d/2-.046,h*.5),b=.012,ouder=e)
    if riem:
        for sx in(-1,1):
            blok((.055,d+.02,.0),riem,(sx*.24,0,0),b=0,ouder=e) if False else None
            blok((.05,.012,h),riem,(sx*.33,-d/2-.004,h/2),b=.003,ouder=e); blok((.05,d,.012),riem,(sx*.33,-d/2,h*.72+.004),b=.003,ouder=dk); blok((.05,.012,h*.72),riem,(sx*.33,-d-.004,h*.36),b=.003,ouder=dk)
            blok((.07,.014,.05),mm,(sx*.33,-d/2-.012,h*.62),b=.004,ouder=e)
    DEKSEL.append(dk)
    if goud_:
        bil=plaat('biljet','biljet.png',.0,.7); pap=mat('papier','#d9dcc4',.8); band=mat('band','#b98b3a',.6)
        for i in range(4):
            for j in range(3):
                for k in range(2 if (i+j)%3 else 3):
                    X=-.3+i*.2; Y=-.17+j*.17; Z=.045+k*.036; r=random.uniform(-.05,.05); blok((.178,.086,.032),pap,(X,Y,Z),(0,0,r),b=.002,ouder=e); vlak(.176,.084,bil,(X,Y,Z+.0168),(0,0,r),e); blok((.03,.0885,.0345),band,(X,Y,Z),(0,0,r),b=.001,ouder=e)
        pl=[]
        for _ in range(330):
            a=random.random()*6.283; q=random.random()**.6; X=math.cos(a)*q*.34; Y=math.sin(a)*q*.19-.03; pl.append(((X,Y,.115+.12*(1-q)**1.1+random.random()*.012),(random.gauss(0,.32),random.gauss(0,.32),random.random()*6)))
        g=leeg((0,0,.03)); g.parent=e; GROEP.append(g); munten([((l[0],l[1],l[2]-.03),r) for l,r in pl],goud,g)
    return e
def licht(soort,loc,naar,k,w,maat=1,spot=60,blend=.5):
    l=bpy.data.lights.new('l',soort); l.energy=w; l.color=hx(k)
    if soort=='AREA': l.size=maat
    elif soort=='SPOT': l.spot_size=math.radians(spot); l.spot_blend=blend; l.shadow_soft_size=maat
    else: l.shadow_soft_size=maat
    o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(naar)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def lijst(x,y,z,rz,w,h,m,foto,dik=.07,ouder=None,diep=.07):
    e=leeg((x,y,z),rz); vlak(w,h,foto,(0,0,0),ouder=e)
    for s in(-1,1): blok((w+dik*2,diep,dik),m,(0,-.01,s*(h/2+dik/2)),b=.014,ouder=e); blok((dik,diep,h),m,(s*(w/2+dik/2),-.01,0),b=.014,ouder=e)
    return e
def nevel(d,k='#ffffff',an=.4):
    me=blok((12,12,6),None,(0,1,3),b=0); m=bpy.data.materials.new('nevel'); m.use_nodes=True; n=m.node_tree.nodes; n.clear(); v=n.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value=d; v.inputs['Color'].default_value=(*hx(k),1); v.inputs['Anisotropy'].default_value=an; o=n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(v.outputs[0],o.inputs['Volume']); me.data.materials.append(m)
