# python3 decor.py still west lig 1600 40 | koffer west lig 720 24 | film deur lig 1280 16 | lijst west lig 1000 48 | munt - lig 128 32 | klep - lig 1400 48
exec(open('/home/claude/tob/decor/kop.py').read()); exec(open('/home/claude/tob/decor/body.py').read())
import json, os
from mathutils import Matrix
from bpy_extras.object_utils import world_to_camera_view as wcv
SETS=dict(west=set_west,show=set_show,maffia=set_maffia,kluis=set_kluis); UIT='/home/claude/tob/decor/uit/'; os.makedirs(UIT,exist_ok=True)
sc.render.image_settings.file_format='PNG'
def maak(naam): sc.render.filepath=UIT+naam; bpy.ops.render.render(write_still=True)
KX,KY=.95,-.02
def vak():
    bpy.context.view_layer.update()   # waar de rechter koffer (open, met rand) in beeld staat
    e=Matrix.Translation((KX*.82,KY-.06,T))@Matrix.Rotation(-.13,4,'Z')@Matrix.Scale(1.16,4); P=[]
    for x in(-.56,.56):
        for y,z in((-.5,-.0),(.45,0),(.29,.8),(.62,.72),(-.5,.2)): P.append(wcv(sc,co,e@Vector((x,y,z))))
    return min(p.x for p in P),max(p.x for p in P),min(p.y for p in P),max(p.y for p in P)
from mathutils import Matrix
if SOORT=='maat':
    r={}
    for v,l,sh,a in(('lig',34,0,9/16),('sta',47,.02,2)):
        cam.lens=l; cam.shift_y=sh; sc.render.resolution_x=1000; sc.render.resolution_y=int(1000*a); bpy.context.view_layer.update(); x0,x1,y0,y1=vak(); r[v]=dict(x=x0,y=1-y1,b=x1-x0,h=y1-y0)
    print('MAAT',json.dumps(r)); json.dump(r,open(UIT+'maat.json','w'))
elif SOORT=='still':
    SETS[S](); sc.cycles.samples=N; maak(f'{S}_{VORM}{"" if W>=900 else "_proef"}.png')
elif SOORT=='koffer':
    mt=SETS[S]()
    for o in sc.objects:
        if o.type not in('CAMERA','LIGHT'): o.visible_camera=False; o.visible_shadow=False
    if S=='show':      # neutraal licht, want de koffer wisselt van kant
        for m in bpy.data.materials:
            if m.name in('blauw','oranje'): m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(.55,.68,1,1); m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=2.5
        for l in bpy.data.lights: l.color=(.86,.9,1) if l.type!='AREA' else (.5,.62,1)
    sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'
    vl=blok((8,3,.002),mat('vang','#808080',.6),(0,0,T-.0005),b=0); vl.is_shadow_catcher=True
    koffer(KX,KY,T,-.13,True,goud=goud,**mt); alle=set(GROEP); lijstje=[]
    def kids(e):
        for c in e.children: yield c; yield from kids(c)
    root=GROEP[0].parent; geld=[o for o in root.children if o.name.startswith(('blok','v')) and o.location.z>.04 and abs(o.location.x)<.32 and abs(o.location.y)<.2 and o.data.materials and o.data.materials[0].name.split('.')[0] in('papier','biljet','band')]; munt=list(kids(GROEP[0]))
    g=bpy.data.lights.new('g','POINT'); g.color=hx('#ffc050'); g.shadow_soft_size=.12; go=bpy.data.objects.new('g',g); sc.collection.objects.link(go); go.parent=root; go.location=(0,-.05,.42)
    x0,x1,y0,y1=vak(); f=W/((x1-x0)*1000); sc.render.resolution_x=int(1000*f); sc.render.resolution_y=int(562.5*f); sc.render.use_border=True; sc.render.use_crop_to_border=True; sc.render.border_min_x,sc.render.border_max_x,sc.render.border_min_y,sc.render.border_max_y=x0,x1,y0,y1; K=11
    for soort in('goud','leeg'):
        for o in geld+munt: o.hide_render=soort=='leeg'
        for i in range(K+1):
            if i==0 and soort=='goud': continue
            t=i/K; u=1-(1-t)**2.2; a=104*u+(5*math.sin(t*math.pi) if t>.6 else 0); DEKSEL[0].rotation_euler=(math.radians(-a),0,0); GROEP[0].scale=(1,1,.25+.75*min(1,u*1.3)); GROEP[0].location.z=.03+.0*u
            g.energy=(16*u if soort=='goud' else 0); maak(f'koffer_{S}_{soort}_{i:02d}.png')
elif SOORT=='film':
    sp,w,gr,bk,Z0,Y=deur(); FPS,DUUR=12,4.4; n=int(FPS*DUUR); sc.view_settings.look='AgX - Medium High Contrast'; os.makedirs(UIT+'film_'+VORM,exist_ok=True); cam.shift_y=0; cam.lens=37 if VORM=='lig' else 70
    stap=lambda a,b,t: (lambda x:x*x*(3-2*x))(max(0,min(1,(t-a)/(b-a))))
    keuze=[int(x) for x in sys.argv[6].split(',')] if len(sys.argv)>6 else range(n)
    for i in keuze:
        if os.path.exists(UIT+f'film_{VORM}/{i:03d}.png') and len(sys.argv)<=6: continue
        t=i/FPS; w.rotation_euler=(0,-stap(.25,1.5,t)*math.pi*2.6,0); k=stap(1.15,1.6,t)
        for g,an in gr: r=1.16-.2*k; g.location=(1.36+math.cos(an)*r,.2,math.sin(an)*r)
        sp.rotation_euler=(0,0,-stap(1.7,3.5,t)*1.95); bk.data.energy=420*stap(1.7,3.2,t)
        d0,d1=(-3.6,1.2) if VORM=='lig' else (-4.6,1.0); y=d0+.5*stap(0,1.7,t)+(d1-d0-.5)*stap(2.5,4.4,t)**1.3; co.location=(0,y,Z0+.12-.1*stap(2.4,4,t)); co.rotation_euler=(math.pi/2-.02,0,0)
        sc.view_settings.exposure=.5*stap(3.0,4.4,t); sc.render.filepath=UIT+f'film_{VORM}/{"p" if len(sys.argv)>6 else ""}{i:03d}.png'; bpy.ops.render.render(write_still=True)
else:
    sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'; cam.type='ORTHO'; co.rotation_euler=(math.pi/2,0,0); co.location=(0,-6,0); wereld(hx('#8a7a6a'),.5)
    licht('AREA',(-3,-4,4),(0,0,0),'#fff0dc',420,2); licht('AREA',(3.5,-3,1.5),(0,0,0),'#ffd9b0',160,1.6); licht('AREA',(0,-4,-4),(0,0,0),'#c0d0ff',60,2)
    if SOORT=='lijst':
        cam.ortho_scale=2.36; sc.render.resolution_x=W; sc.render.resolution_y=int(W*1.86/2.36); w,h=2.0,1.5
        def rand(m,dik,diep,y=0,off=0,b=.02,ver=True):
            for s in(-1,1): blok((w+dik*2+off*2,diep,dik),m,(0,y,s*(h/2+dik/2+off)),b=b); blok((dik,diep,h+off*2),m,(s*(w/2+dik/2+off),y,0),b=b)
        if S=='west':
            rand(hout('l','#5a3014','#9a5e2c',.55,'x',.2),.15,.12,b=.03); rand(mat('m','#b98a3c',.3,1),.02,.05,-.05,0,.006)
            for x in(-1,1):
                for z in(-1,1): cil(.035,.05,mat('m','#c9a24a',.25,1),(x*(w/2+.075),-.08,z*(h/2+.075)),(1.57,0,0),b=.012)
        if S in('showl','showr'):
            k='#2a7bff' if S=='showl' else '#ff5a1a'; rand(mat('l','#1a1e30',.3,.7,coat=.5),.12,.1,b=.03); rand(mat('b',k,.4,emit=2.2),.028,.04,-.06,.045,.01)
        if S=='maffia': rand(hout('l','#22110a','#46241270'[:7],.25,'x',.7),.15,.12,b=.045); rand(mat('m','#b98d48',.28,1),.025,.05,-.05,0,.008)
        if S=='kluis':
            rand(goud,.14,.12,b=.05); rand(goud,.03,.06,-.07,.055,.012); rand(mat('z','#14080a',.3,coat=.6),.02,.06,-.03,0,.006)
            for x in(-1,1):
                for z in(-1,1): bol(.06,goud,(x*(w/2+.07),-.08,z*(h/2+.07)))
        maak(f'lijst_{S}.png')
    if SOORT=='munt':
        cam.ortho_scale=2.1; sc.render.resolution_x=sc.render.resolution_y=W; m=mat('munt',(1.0,.62,.18),.22,1); n=m.node_tree.nodes; l=m.node_tree.links; tx=n.new('ShaderNodeTexImage'); tx.image=bpy.data.images.load('/home/claude/tob/decor/muntrel.png'); tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(.5,.5,0); mp.inputs['Scale'].default_value=(.5,.5,.5); l.new(tc.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],tx.inputs[0]); bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=.06; l.new(tx.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],n['Principled BSDF'].inputs['Normal'])
        o=cil(1,.16,m,b=.03,seg=96)
        for i in range(12): o.rotation_euler=(math.pi/2,0,0); o.rotation_euler=(Matrix.Rotation(i/12*math.pi+.001,4,'Z')@Matrix.Rotation(math.pi/2,4,'X')).to_euler(); maak(f'munt_{i:02d}.png')
    if SOORT=='klep':
        sc.render.film_transparent=False; cam.ortho_scale=3; sc.render.resolution_x=sc.render.resolution_y=W; lr=leer('l','#0f0c0d','#221c1d',.34)
        for s in(-1,1): blok((3.6,.4,1.8),lr,(0,.2,s*.91),b=.03); blok((3.6,.05,.05),goud,(0,-.02,s*.035),b=.012)
        for s in(-1,1):
            blok((.26,.06,.3),goud,(s*.62,-.05,.0),b=.03); blok((.18,.05,.13),mat('g2',(1,.7,.3),.12,1),(s*.62,-.1,.06),b=.02); cil(.028,.05,mat('z','#120a06',.4),(s*.62,-.1,-.08),(1.57,0,0))
        for s in(-1,1): blok((.09,.12,.12),goud,(s*.3,-.05,-.3),b=.02)
        blok((.66,.1,.11),lr,(0,-.14,-.3),b=.045)
        for s in(-1,1):
            for x in(-1.32,1.32): blok((.05,.03,1.1),goud,(x,-.01,s*.95),b=.01)
        maak('klep.png')
