"""Hornea el personaje de Mundo Libre (assets/yo.glb) con Blender como módulo (pip install bpy pillow numpy).
En una carpeta de trabajo, con av/<avatar>/ (Export y Textures) y an/*.fbx bajados de github.com/microsoft/Microsoft-Rocketbox (MIT):
  python3 texturas.py Male_Adult_07 m013 && python3 hornea.py Male_Adult_07 m013
Deja out/yo.glb con ocho movimientos: quieto, mira, camina, trota, corre, sentado, salta y aterriza (los dos últimos, hechos aquí a mano).
Para cambiar de persona basta otro avatar, o las mismas mallas con otras texturas."""
import bpy,os,sys,math,json
from mathutils import Matrix,Vector,Quaternion
OUT=os.path.abspath('out'); os.makedirs(OUT,exist_ok=True)
AV=sys.argv[1]; PRE=sys.argv[2]
def imp(f):
    a=set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=f); return [o for o in bpy.data.objects if o not in a]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.fps=30
new=imp(f'av/{AV}/Export/{AV}.fbx')
arm=[o for o in new if o.type=='ARMATURE'][0]; me=[o for o in new if o.type=='MESH'][0]
for o in new:
    o.animation_data_clear()
for o in new:
    if o.type=='EMPTY': bpy.data.objects.remove(o)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
for pb in arm.pose.bones: pb.matrix_basis=Matrix()
bpy.context.view_layer.update()
mw=me.matrix_world.copy(); me.parent=None; me.matrix_world=mw
bpy.ops.object.select_all(action='DESELECT')
for o in (arm,me): o.select_set(True)
bpy.context.view_layer.objects.active=arm
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
arm.name='yo'; me.name='cuerpo'
me.parent=arm
print('mesh z',min(v.co.z for v in me.data.vertices),max(v.co.z for v in me.data.vertices))
rest={b.name:b.matrix_local.to_quaternion() for b in arm.data.bones}
order=[]
def walk(b):
    order.append(b.name)
    for c in b.children: walk(c)
for b in arm.data.bones:
    if not b.parent: walk(b)
info={}
CARA=('Eye','Jaw','Lip','Tongue','Mouth','Masseter','Caninus','Cheek','brow','Nose','Upperlip')
def key_pose(world,ploc,fr):
    """world: rotacion absoluta por hueso; ploc: posicion de la pelvis"""
    for n in order:
        if any(c in n for c in CARA): continue
        pb=arm.pose.bones[n]; b=pb.bone; pb.rotation_mode='QUATERNION'
        if b.parent:
            loc=rest[b.parent.name].inverted()@rest[n]; q=loc.inverted()@(world[b.parent.name].inverted()@world[n])
        else: q=rest[n].inverted()@world[n]
        if n in last and last[n].dot(q)<0: q=-q
        last[n]=q; pb.rotation_quaternion=q; pb.keyframe_insert('rotation_quaternion',frame=fr)
        if not b.parent:
            pb.location=rest[n].inverted()@(ploc-b.head_local); pb.keyframe_insert('location',frame=fr)
def action(name):
    global last; last={}; arm.animation_data_create(); a=bpy.data.actions.new(name); a.use_fake_user=True; arm.animation_data.action=a; return a
def sample(f):
    new=imp(f); src=[o for o in new if o.type=='ARMATURE'][0]; f0,f1=[int(x) for x in src.animation_data.action.frame_range]
    out=[]
    for fr in range(f0,f1+1):
        sc.frame_set(fr); W={}
        for n in order:
            pb=src.pose.bones.get(n); W[n]=(src.matrix_world@pb.matrix).to_quaternion() if pb else None
        out.append((W,(src.matrix_world@src.pose.bones['Bip01 Pelvis'].matrix).translation.copy(), {k:(src.matrix_world@src.pose.bones[k].matrix).translation.copy() for k in ('Bip01 L Toe0','Bip01 R Toe0','Bip01 L Foot','Bip01 R Foot','Bip01 Head')}))
    for o in new: bpy.data.objects.remove(o)
    for a in list(bpy.data.actions):
        if not a.use_fake_user: bpy.data.actions.remove(a)
    return out
KP=bpy.context.preferences.edit; KP.keyframe_new_interpolation_type='LINEAR'
hrest=arm.data.bones['Bip01 Pelvis'].head_local.z
def bake(name,f,loop=True,cut=None,mezcla=0,quieto=False):
    S=sample(f)
    if cut: S=S[cut[0]:cut[1]]
    N=len(S); p0,p1=S[0][1],S[-1][1]; d=p1-p0; d.z=0; T=(N-1)/30
    if d.length<.3: d=Vector((0,0,0))
    if mezcla:  # cierra el bucle fundiendo la cola con el principio
        m=mezcla; K=N-m; R=[]
        for i in range(K+1):
            if i<m and i<=K:
                pass
            R.append(S[i])
        for i in range(m):
            t=(i+1)/m; t=t*t*(3-2*t); A=S[K-m+i+0]; B=S[0]
            W={n:A[0][n].slerp(B[0][n],t) if A[0][n].dot(B[0][n])>=0 else A[0][n].slerp(-B[0][n],t) for n in order}
            R[K-m+i+1]=(W,A[1].lerp(B[1],t),A[2])
        S=R; N=len(S)
    action(name); mid=Vector((0,0,0))
    for i in range(N): mid+=S[i][1]-d*(i/(N-1))
    mid/=N
    for i,(W,p,_) in enumerate(S):
        q=p-d*(i/(N-1)); q=Vector((q.x-mid.x,q.y-mid.y,q.z)); key_pose(W,q,i)
    info[name]=dict(dur=(N-1)/30,vel=d.length/T,dir=[round(x,3) for x in d.normalized()] if d.length else None,pelvis=round(S[0][1].z,3),toes=[round(S[0][2][k].z,3) for k in S[0][2]])
    return S
A='an/'
idle=bake('quieto',A+'m_idle_breathe_01.fbx')
bake('mira',A+'m_idle_look_around_01.fbx')
bake('camina',A+'m_walk_neutral.fbx')
bake('trota',A+'m_run_neutral.fbx')
bake('corre',A+'m_run_fast_01.fbx')
bake('sentado',A+'m_sit_chair_idle_neutral_01.fbx',cut=(0,300),mezcla=24)
# salto: poses hechas a mano sobre la de reposo, girando huesos alrededor del eje transversal (mira hacia -Y)
base=idle[0]
LAT=Vector((1,0,0)); FR=Vector((0,-1,0)); ABD=-26
def pose(g,dz):
    """g: grados por hueso (positivo = flexion hacia delante del segmento, en el mundo, arrastra a sus hijos)"""
    W={}; acc={}
    for n in order:
        b=arm.data.bones[n]; pa=acc[b.parent.name] if b.parent else Quaternion()
        q=pa
        k=n.replace('Bip01 ','')
        if k in g:
            q=Quaternion(LAT,math.radians(g[k]))@pa
            if k in ('L UpperArm','R UpperArm') and g[k]<0: q=Quaternion(FR,math.radians((1 if k[0]=='L' else -1)*ABD*min(1,-g[k]/40)))@q
        acc[n]=q; W[n]=q@base[0][n]
    return W,Vector((0,0,base[1].z+dz))
FR=Vector((0,-1,0))
def legs(lt,lc,lf,rt,rc,rf): return {'L Thigh':lt,'L Calf':lc,'L Foot':lf,'R Thigh':rt,'R Calf':rc,'R Foot':rf}
def arms(la,lf,ra,rf): return {'L UpperArm':la,'L Forearm':lf,'R UpperArm':ra,'R Forearm':rf}
AG=(dict(Spine=14,Spine1=8,Neck=-10,**legs(-48,82,-34,-48,82,-34),**arms(38,-20,38,-20)),-.17)
IM=(dict(Spine=2,Neck=-4,**legs(4,6,38,-14,30,30),**arms(-48,-50,-40,-52)),.02)
AI=(dict(Spine=10,Spine1=4,Neck=-8,**legs(-52,74,14,-14,52,22),**arms(-38,-46,-22,-48)),.0)
CA=(dict(Spine=7,Neck=-4,**legs(-26,30,6,-12,24,8),**arms(-24,-30,-20,-32)),.0)
AT=(dict(Spine=20,Spine1=10,Neck=-16,**legs(-56,92,-36,-50,88,-38),**arms(14,-34,20,-34)),-.2)
RE=(dict(Spine=5,**legs(-14,24,-10,-12,22,-10),**arms(6,-12,6,-12)),-.025)
NE=({},0)
def mano(name,keys):
    action(name)
    for (g,dz),fr in keys: W,p=pose(g,dz); key_pose(W,p,fr)
    info[name]=dict(dur=keys[-1][1]/30)
KP.keyframe_new_interpolation_type='BEZIER'
mano('salta',[(AG,0),(IM,4),(AI,11),(CA,22),(CA,30)])
mano('aterriza',[(CA,0),(AT,4),(RE,10),(NE,15)])
json.dump(info,open('out/info.json','w'),indent=1); print(json.dumps(info))
# materiales
def img(path,cs='sRGB'):
    i=bpy.data.images.load(path); i.colorspace_settings.name=cs; return i
import os
for m in me.data.materials:
    part=m.name.split('_')[1]; m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
    o=nt.nodes.new('ShaderNodeOutputMaterial'); b=nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0],o.inputs[0])
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=img(os.path.abspath(f'tx/{PRE}_{part}_color.png')); nt.links.new(t.outputs[0],b.inputs['Base Color'])
    b.inputs['Metallic'].default_value=0
    if part=='opacity': nt.links.new(t.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=.6
    else:
        r=nt.nodes.new('ShaderNodeTexImage'); r.image=img(os.path.abspath(f'tx/{PRE}_{part}_orm.png'),'Non-Color'); s=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(r.outputs[0],s.inputs[0]); nt.links.new(s.outputs[1],b.inputs['Roughness'])
        n=nt.nodes.new('ShaderNodeTexImage'); n.image=img(os.path.abspath(f'tx/{PRE}_{part}_normal.png'),'Non-Color'); nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(n.outputs[0],nm.inputs['Color']); nt.links.new(nm.outputs[0],b.inputs['Normal'])
    m.name={'body':'ropa','head':'cara','opacity':'pelo'}[part]
for a in list(bpy.data.actions):
    if a.name not in info: bpy.data.actions.remove(a); continue
    if a.name in ('salta','aterriza'): continue
    for l in a.layers:
        for st in l.strips:
            for cb in st.channelbags:
                for fc in cb.fcurves:
                    for k in fc.keyframe_points: k.interpolation='LINEAR'
arm.animation_data.action=bpy.data.actions['quieto']; sc.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/yo.blend')
bpy.ops.export_scene.gltf(filepath=OUT+'/yo.glb',export_format='GLB',export_animation_mode='ACTIONS',export_image_format='WEBP',export_image_quality=80,export_optimize_animation_size=True,export_force_sampling=False,export_yup=True,export_skins=True,export_morph=False,export_def_bones=False)
