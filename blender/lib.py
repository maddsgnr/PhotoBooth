import bpy,math,random,sys,time
from mathutils import Vector
D='/home/claude/fb/'
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.use_denoising=True;s.cycles.denoiser='OPENIMAGEDENOISE'
    s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.03;s.cycles.max_bounces=6;s.cycles.caustics_reflective=False;s.cycles.caustics_refractive=False
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.35;s.render.use_persistent_data=True
    return s
def srgb(h):
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in(0,2,4)];return tuple((x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4) for x in c)+(1,)
def mat(name,col='#ffffff',rough=.5,metal=0,**k):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];i=b.inputs
    i['Base Color'].default_value=srgb(col);i['Roughness'].default_value=rough;i['Metallic'].default_value=metal
    for a,v in k.items():
        n={'coat':'Coat Weight','coatr':'Coat Roughness','trans':'Transmission Weight','ior':'IOR','sheen':'Sheen Weight','sheenr':'Sheen Roughness','sheenc':'Sheen Tint','em':'Emission Strength','emc':'Emission Color','alpha':'Alpha','aniso':'Anisotropic','sss':'Subsurface Weight','spec':'Specular IOR Level'}[a]
        i[n].default_value=srgb(v) if isinstance(v,str) else v
    m.diffuse_color=srgb(col);return m
def nd(m,t,**k):
    n=m.node_tree.nodes.new(t)
    for a,v in k.items():setattr(n,a,v)
    return n
def brushed(name,col='#b9b7b2',rough=.3,scale=(1,1,120),bump=.02,var=.18,smudge=.12,band=None,bs=0):
    m=mat(name,col,rough,1);t=m.node_tree;L=t.links.new;b=t.nodes['Principled BSDF']
    tc=nd(m,'ShaderNodeTexCoord');mp=nd(m,'ShaderNodeMapping');mp.inputs['Scale'].default_value=scale;L(tc.outputs['Object'],mp.inputs[0])
    n=nd(m,'ShaderNodeTexNoise');n.inputs['Scale'].default_value=6;n.inputs['Detail'].default_value=6;L(mp.outputs[0],n.inputs[0])
    n2=nd(m,'ShaderNodeTexNoise');n2.inputs['Scale'].default_value=2.2;n2.inputs['Detail'].default_value=5;L(tc.outputs['Object'],n2.inputs[0])
    r=nd(m,'ShaderNodeMapRange');r.inputs[3].default_value=rough-var*.5;r.inputs[4].default_value=rough+var*.5;L(n.outputs[0],r.inputs[0])
    r2=nd(m,'ShaderNodeMapRange');r2.inputs[1].default_value=.35;r2.inputs[2].default_value=.7;r2.inputs[3].default_value=0;r2.inputs[4].default_value=smudge;L(n2.outputs[0],r2.inputs[0])
    a=nd(m,'ShaderNodeMath');a.operation='ADD';L(r.outputs[0],a.inputs[0]);L(r2.outputs[0],a.inputs[1]);L(a.outputs[0],b.inputs['Roughness'])
    if band:
        mg=nd(m,'ShaderNodeMapping');mg.inputs['Scale'].default_value=band;mg.inputs['Location'].default_value=(bs,0,bs);L(tc.outputs['Object'],mg.inputs[0]);n3=nd(m,'ShaderNodeTexNoise');n3.inputs['Scale'].default_value=1;n3.inputs['Detail'].default_value=2.5;L(mg.outputs[0],n3.inputs[0])
        cr=nd(m,'ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].position=.36;e[1].position=.62;e[0].color=srgb('#5a5551');e[1].color=srgb('#ffffff');L(n3.outputs[0],cr.inputs[0])
        mx=nd(m,'ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;mx.inputs[6].default_value=srgb(col);L(cr.outputs[0],mx.inputs[7]);L(mx.outputs[2],b.inputs['Base Color'])
    bp=nd(m,'ShaderNodeBump');bp.inputs['Strength'].default_value=.25;bp.inputs['Distance'].default_value=bump*.02;L(n.outputs[0],bp.inputs['Height']);L(bp.outputs[0],b.inputs['Normal'])
    return m
def grain(m,scale=300,dist=.0004,strength=.4):
    t=m.node_tree;tc=nd(m,'ShaderNodeTexCoord');n=nd(m,'ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=3;t.links.new(tc.outputs['Object'],n.inputs[0])
    b=nd(m,'ShaderNodeBump');b.inputs['Strength'].default_value=strength;b.inputs['Distance'].default_value=dist;t.links.new(n.outputs[0],b.inputs['Height']);t.links.new(b.outputs[0],t.nodes['Principled BSDF'].inputs['Normal']);return m
def imgmat(name,path,rough=.5,em=0,**k):
    m=mat(name,'#ffffff',rough,**k);n=nd(m,'ShaderNodeTexImage');n.image=bpy.data.images.load(path);b=m.node_tree.nodes['Principled BSDF'];m.node_tree.links.new(n.outputs[0],b.inputs['Base Color'])
    if em:m.node_tree.links.new(n.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=em
    return m
def smooth(o,ang=.6):
    for p in o.data.polygons:p.use_smooth=True
    try:o.data.set_sharp_from_angle(angle=ang)
    except Exception as e:print(e)
def link(me,name,m,loc=(0,0,0)):
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);o.location=loc
    if m:me.materials.append(m)
    return o
def bevel(o,w,seg=3):
    if w:
        b=o.modifiers.new('b','BEVEL');b.width=w;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=.7;b.harden_normals=False;smooth(o,.8)
def box(w,d,h,m,x=0,y=0,z=0,bev=0,seg=3):
    a,b,c=w/2,d/2,h/2;v=[(-a,-b,-c),(a,-b,-c),(a,b,-c),(-a,b,-c),(-a,-b,c),(a,-b,c),(a,b,c),(-a,b,c)]
    f=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)];me=bpy.data.meshes.new('b');me.from_pydata(v,[],f);o=link(me,'box',m,(x,y,z));bevel(o,bev,seg);return o
def rrpts(w,h,r,n=10,cx=0,cz=0):
    p=[]
    for sx,sz,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for i in range(n+1):
            t=math.radians(a0+90*i/n);p.append((cx+sx*(w/2-r)+r*math.cos(t),cz+sz*(h/2-r)+r*math.sin(t)))
    return p
def extr(pts,holes,depth,m,x=0,y=0,z=0,bev=0,seg=4,name='e'):
    """контур в плоскости XZ, толщина по Y; y = перед"""
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='2D';cu.fill_mode='BOTH'
    for P in [pts]+list(holes):
        s=cu.splines.new('POLY');s.points.add(len(P)-1);s.use_cyclic_u=True
        for i,q in enumerate(P):s.points[i].co=(q[0],q[1],0,1)
    cu.extrude=max(1e-5,depth/2-bev);cu.bevel_depth=bev;cu.bevel_resolution=seg
    if bev:cu.offset=-bev
    o=bpy.data.objects.new(name,cu);bpy.context.scene.collection.objects.link(o);o.data.materials.append(m);o.rotation_euler=(math.pi/2,0,0);o.location=(x,y+depth/2,z);return o
def rbox(w,h,d,r,m,x=0,y=0,z=0,bev=.003,holes=(),seg=4):return extr(rrpts(w,h,r),holes,d,m,x,y,z,bev,seg)
def cyl(r,d,m,x=0,y=0,z=0,axis='Y',bev=0,seg=96,r2=None):
    me=bpy.data.meshes.new('c');r2=r if r2 is None else r2;v=[];f=[]
    for i in range(seg):
        t=2*math.pi*i/seg;v+=[(r*math.cos(t),r*math.sin(t),-d/2),(r2*math.cos(t),r2*math.sin(t),d/2)]
    for i in range(seg):
        a=2*i;b=2*((i+1)%seg);f.append((a,b,b+1,a+1))
    f.append(tuple(2*i for i in range(seg))[::-1]);f.append(tuple(2*i+1 for i in range(seg)));me.from_pydata(v,[],f);o=link(me,'cyl',m,(x,y,z))
    o.rotation_euler={'Y':(math.pi/2,0,0),'X':(0,math.pi/2,0),'Z':(0,0,0)}[axis];bevel(o,bev);smooth(o,.6);return o
def lathe(prof,m,x=0,y=0,z=0,axis='Y',seg=96):
    """prof: (r, вдоль оси к зрителю)"""
    me=bpy.data.meshes.new('l');v=[];f=[];n=len(prof)
    for i in range(seg):
        t=2*math.pi*i/seg
        for r,h in prof:v.append((r*math.cos(t),r*math.sin(t),h))
    for i in range(seg):
        for j in range(n-1):
            a=i*n+j;b=((i+1)%seg)*n+j;f.append((a,b,b+1,a+1))
    me.from_pydata(v,[],f);o=link(me,'l',m,(x,y,z));o.rotation_euler=(math.pi/2,0,0) if axis=='Y' else(0,0,0);smooth(o,.7);return o
def quad(w,h,m,x,y,z):
    me=bpy.data.meshes.new('q');a,b=w/2,h/2;me.from_pydata([(-a,0,-b),(a,0,-b),(a,0,b),(-a,0,b)],[],[(0,1,2,3)]);u=me.uv_layers.new()
    for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]):u.data[i].uv=c
    return link(me,'quad',m,(x,y,z))
def text(s,font,size,m,x,y,z,ext=.001,align='CENTER',track=1,bev=0):
    c=bpy.data.curves.new('t','FONT');c.body=s;c.font=bpy.data.fonts.load(D+'fonts/'+font);c.size=size;c.align_x=align;c.align_y='CENTER';c.extrude=ext;c.space_character=track;c.bevel_depth=bev
    o=bpy.data.objects.new('t',c);bpy.context.scene.collection.objects.link(o);c.materials.append(m);o.rotation_euler=(math.pi/2,0,0);o.location=(x,y,z);return o
def area(loc,at,w,h,p,col='#ffffff',vis=True):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=w;l.size_y=h;l.energy=p;l.color=srgb(col)[:3];o=bpy.data.objects.new('a',l);bpy.context.scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False;return o
def world(dark='#1a1614',light='#fff4e6',k=1,scale=1.4,seed=0):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;t=w.node_tree;L=t.links.new
    tc=t.nodes.new('ShaderNodeTexCoord');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Location'].default_value=(seed,seed*.3,0);n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=1
    r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.36;r.color_ramp.elements[1].position=.66;r.color_ramp.elements[0].color=srgb(dark);r.color_ramp.elements[1].color=srgb(light)
    L(tc.outputs['Generated'],mp.inputs[0]);L(mp.outputs[0],n.inputs[0]);L(n.outputs[0],r.inputs[0]);bg=t.nodes['Background'] if 'Background' in t.nodes else t.nodes.new('ShaderNodeBackground')
    L(r.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=k
    if 'World Output' not in t.nodes:
        o=t.nodes.new('ShaderNodeOutputWorld');L(bg.outputs[0],o.inputs[0])
def cam(loc,at,lens=50,ortho=None):
    bpy.context.scene.render.resolution_x=900;bpy.context.scene.render.resolution_y=1600
    c=bpy.data.cameras.new('c');c.sensor_fit='HORIZONTAL';c.lens=lens;c.clip_start=.01
    if ortho:c.type='ORTHO';c.ortho_scale=ortho;c.sensor_fit='HORIZONTAL'
    o=bpy.data.objects.new('cam',c);bpy.context.scene.collection.objects.link(o);aim(o,loc,at);bpy.context.scene.camera=o;return o
def aim(o,loc,at):o.location=loc;o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
import os
WIDE=os.environ.get('WIDE')
def render(name,w,h,spp,alpha=False,q=None):
    s=bpy.context.scene
    if WIDE:
        c=s.camera
        if not c.get('w'):c.data.lens*=(9/16)/(16/9);c['w']=1
        big=h>1000;h=int((1440 if big else 800)*float(WIDE));w=round(h*16/9/2)*2;name='w_'+name;spp=max(12,int(spp*float(os.environ.get('SPP','1'))));s.cycles.adaptive_threshold=.05
    s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.cycles.samples=spp;s.render.film_transparent=alpha
    f=s.render.image_settings;f.file_format='PNG';f.color_mode='RGBA' if alpha else 'RGB';s.render.filepath=D+'r/'+name+'.png';t=time.time();bpy.ops.render.render(write_still=True);print('##',name,round(time.time()-t,1),flush=True)
def project(p):
    from bpy_extras.object_utils import world_to_camera_view as f
    bpy.context.view_layer.update();v=f(bpy.context.scene,bpy.context.scene.camera,Vector(p));return round(v.x*100,3),round((1-v.y)*100,3)
def curtain(w,h,folds,amp,m,x,y,z,seed=1,wide=0):
    """верх в z, левый край в x"""
    nx,nz=folds*14,60;v=[];f=[];R=random.Random(seed);ph=[R.uniform(-.5,.5) for _ in range(folds+3)]
    for j in range(nz+1):
        t=j/nz
        for i in range(nx+1):
            u=i/nx;k=u*folds;a=k*2*math.pi+ph[int(k)]*(1-(k%1))+ph[int(k)+1]*(k%1);A=amp*(.55+.55*t)*(1+.35*math.sin(k*1.7+seed))
            v.append((x+w*u+math.cos(a)*A*.45+(u-.5)*wide*t,y+math.sin(a)*A+math.sin(a*.5+t*2.5)*A*.3*t,z-h*t+math.sin(a)*.004))
    for j in range(nz):
        for i in range(nx):
            a=j*(nx+1)+i;f.append((a,a+nx+1,a+nx+2,a+1))
    me=bpy.data.meshes.new('cu');me.from_pydata(v,[],f);o=link(me,'cu',m);s=o.modifiers.new('s','SOLIDIFY');s.thickness=.004;smooth(o,3);return o
def tiled(name,path,rep,rough=.9):
    m=imgmat(name,path,rough);t=m.node_tree;im=[n for n in t.nodes if n.type=='TEX_IMAGE'][0];tc=nd(m,'ShaderNodeTexCoord');mp=nd(m,'ShaderNodeMapping');mp.inputs['Scale'].default_value=(rep,rep,1);t.links.new(tc.outputs['UV'],mp.inputs[0]);t.links.new(mp.outputs[0],im.inputs[0]);return m
def lens(r,x,y,z,chrome,blk):
    """объектив со стеклом, плоскость y, наружу -y"""
    lathe([(r*1.16,0),(r*1.16,.1),(r*1.1,.13),(r*1.04,.13),(r*1.0,.11)],chrome,x,y,z);lathe([(r*1.0,.11),(r*.98,.03),(r*.8,.0),(r*.72,-.03),(0,-.03)],blk,x,y,z)
    lathe([(r*.7,-.02),(r*.55,.03),(r*.3,.055),(0,.062)],mat('gls','#0b0f20',.02,coat=1,coatr=.0,spec=1),x,y,z)
