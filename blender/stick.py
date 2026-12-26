from lib import *
import numpy as np
s=reset();s.view_settings.exposure=.1
chrome=None
def gem(cols,shape='round',R=1):
    """гранёный страз с фольгой"""
    if shape=='round':ol=lambda t:R
    if shape=='heart':
        def ol(t):
            a=t-math.pi/2;x=math.sin;  # полярное сердце
            best=0
            return 0
    n=16;rn=random.Random(3)
    if shape=='heart':
        G=[]
        for i in range(24):
            t=2*math.pi*i/24;G.append((16*math.sin(t)**3/17,(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/17+.12))
    elif shape=='drop':
        G=[]
        for i in range(20):
            t=2*math.pi*i/20;G.append((.62*math.sin(t)*math.sin(t/2)**1.2,-(math.cos(t))*.95 if False else .95*math.cos(t)))
    else:G=[(math.sin(2*math.pi*i/n),math.cos(2*math.pi*i/n)) for i in range(n)]
    N=len(G);v=[];f=[]
    def ring(k,y,off=0):
        a=len(v)
        for i in range(N):
            j=(i+off)%N;x0,z0=G[i];x1,z1=G[(i+1)%N]
            x,z=((x0+x1)/2,(z0+z1)/2) if off else(x0,z0);v.append((x*k,y+rn.uniform(-.012,.012),z*k))
        return a
    a=ring(1,-.0);b=ring(.98,-.12);c=ring(.8,-.3,1);d=ring(.55,-.43)
    for i in range(N):
        j=(i+1)%N;f+=[(a+i,a+j,b+j,b+i),(b+i,b+j,c+i),(c+i,b+j,c+j),(c+i,c+j,d+j),(d+i,c+i,d+j)]
    f.append(tuple(d+i for i in range(N)));me=bpy.data.meshes.new('g');me.from_pydata(v,[],f)
    # каждая грань чуть своего тона
    for q,col in enumerate(cols):me.materials.append(mat(f'g{q}',col,.045,.92,coat=1,coatr=.0))
    for p in me.polygons:p.material_index=rn.randrange(len(cols))
    o=bpy.data.objects.new('g',me);bpy.context.scene.collection.objects.link(o)
    import bmesh;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    return o
def sphere(r,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,fn=None):
    n=96;k=48;v=[];f=[]
    for j in range(k+1):
        ph=math.pi*j/k
        for i in range(n):
            t=2*math.pi*i/n;q=[math.sin(ph)*math.cos(t),math.sin(ph)*math.sin(t),math.cos(ph)]
            if fn:q=fn(q,t,ph)
            v.append((q[0]*r*sx,q[1]*r*sy,q[2]*r*sz))
    for j in range(k):
        for i in range(n):a=j*n+i;b=j*n+(i+1)%n;f.append((a,a+n,b+n,b))
    me=bpy.data.meshes.new('s');me.from_pydata(v,[],f);o=link(me,'s',m,(x,y,z));smooth(o,3);return o
def puffy(pts,m,h=.35,x=0,z=0,seam=False,y=0):
    """надутая фигура: контур сжимается к центру, высота по корню"""
    P=np.array(pts,float);c=P.mean(0);v=[];f=[];K=22;N=len(P)
    for j in range(K+1):
        t=j/K;k=1-t;hh=h*math.sqrt(max(0,1-(1-t)**2.2))
        for q in P:v.append((c[0]+(q[0]-c[0])*k,-hh,c[1]+(q[1]-c[1])*k))
    for j in range(K):
        for i in range(N):a=j*N+i;b=j*N+(i+1)%N;f.append((a,b,b+N,a+N))
    me=bpy.data.meshes.new('p');me.from_pydata(v,[],f);o=link(me,'p',m,(x,y,z));smooth(o,3)
    import bmesh;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();return o
def heart(k=1,n=140):return[(16*math.sin(t)**3/17*k,((13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/17+.12)*k) for t in[2*math.pi*i/n for i in range(n)]]
def starp(n=5,r=.45,k=1,rot=0):return[((1 if i%2==0 else r)*k*math.sin(math.pi*i/n+rot),(1 if i%2==0 else r)*k*math.cos(math.pi*i/n+rot)) for i in range(2*n)]
def dense(P,m=10):
    o=[]
    for i in range(len(P)):
        a,b=P[i],P[(i+1)%len(P)]
        for j in range(m):o.append((a[0]+(b[0]-a[0])*j/m,a[1]+(b[1]-a[1])*j/m))
    return o
def star3d(m,n=5,r=.42,h=.3):
    P=starp(n,r);v=[(0,-h,0)]+[(x,0,z) for x,z in P];N=len(P);me=bpy.data.meshes.new('st');me.from_pydata(v,[],[(0,1+i,1+(i+1)%N) for i in range(N)]);return link(me,'st',m)
def tube(P,r,m):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=6;sp=c.splines.new('NURBS');sp.points.add(len(P)-1);sp.use_endpoint_u=True;sp.order_u=3
    for i,p in enumerate(P):sp.points[i].co=(*p,1)
    c.use_fill_caps=True;o=bpy.data.objects.new('t',c);bpy.context.scene.collection.objects.link(o);c.materials.append(m);return o
def leafm():return grain(mat('leaf','#2f7a2c',.4,coat=.2),40,.01,.4)
def calyx(m,y,z,k=1,n=6):
    for i in range(n):
        a=2*math.pi*i/n+.25;L=k*(.62+.1*math.sin(i*2.3));V=[];F=[]
        for j in range(13):
            t=j/12;w=.15*k*math.sin(math.pi*min(1,t*1.02+.06))**.8*(1-t*.35);r=L*t
            for q in(-1,0,1):V.append((r*math.sin(a)+q*w*math.cos(a),-(.12*math.sin(t*math.pi)*k)+(.04 if q==0 else 0)-.02+.25*t*t*k,r*math.cos(a)*.8-q*w*math.sin(a)*.8))
        for j in range(12):
            for q in(0,1):b=j*3+q;F.append((b,b+1,b+4,b+3))
        me=bpy.data.meshes.new('l');me.from_pydata(V,[],F);o=link(me,'l',m,(0,y,z));mo=o.modifiers.new('s','SOLIDIFY');mo.thickness=.03;ss=o.modifiers.new('ss','SUBSURF');ss.levels=1;ss.render_levels=2;smooth(o,3)
def k_gem_clear():gem(['#ffffff','#dfe9ff','#fff1f8','#f4fffb','#cfd6e6'])
def k_gem_pink():gem(['#ff9ac4','#ff6fae','#ffc4de','#f7549a'])
def k_gem_heart():gem(['#e3122a','#ff3a50','#b90820','#ff6a78'],'heart')
def k_gem_blue():gem(['#58a8ff','#2f7cf0','#a5d3ff','#7bbcff'])
def k_pearl():sphere(1,mat('p','#f6ece4',.16,coat=1,coatr=.04,sss=.2,sheen=.3,sheenc='#ffd0e4'))
def k_star_gold():star3d(mat('g','#ffc23d',.2,1),h=.34)
def k_star_silver():
    P=dense(starp(5,.5),8);puffy(P,mat('s','#eef0f4',.05,1),.4)
def k_heart_red():puffy(heart(),mat('h','#d00d1c',.08,coat=1,coatr=.0),.5)
def k_heart_chrome():puffy(heart(),mat('h','#ffb5d0',.05,1),.5)
def k_spark():
    P=[];
    for i in range(80):
        t=2*math.pi*i/80;c,q=math.cos(t),math.sin(t);P.append((abs(c)**3.2*(1 if c>0 else -1)*.8,abs(q)**3.2*(1 if q>0 else -1)))
    puffy(P,mat('s','#f4f2ff',.05,1),.22)
def k_bow():
    m=mat('b','#c30f1e',.33,sheen=.6,sheenr=.3,sheenc='#ff8a8a',coat=.25,coatr=.25);grain(m,7,.05,.35)
    for sx in(-1,1):
        def fn(q,t,ph,sx=sx):
            u=(q[0]*sx+1)/2;h=.16+.84*min(1,u*1.5)**.8;cr=1+.09*math.sin(9*math.atan2(q[2],q[1]+1e-6))*(1.15-u)
            return[q[0],q[1]*h*cr,q[2]*h*cr]
        o=sphere(1,m,sx*.55,-.1,.18,.53,.3,.43,fn);o.rotation_euler=(0,sx*-.16,0)
        V=[];F=[]
        for j in range(25):
            t=j/24;w=.1+.13*t
            for q in range(9):
                p=q/8*2-1;V.append((sx*(.05+.5*t+p*w),-.06-.1*math.sin(t*2.6)-.05*math.cos(p*4.5),.05-1.0*t+(.13*abs(p)*(-1) if j==24 else 0)-.06*p*sx))
        for j in range(24):
            for q in range(8):a=j*9+q;F.append((a,a+1,a+10,a+9))
        me=bpy.data.meshes.new('l');me.from_pydata(V,[],F);o=link(me,'l',m);mo=o.modifiers.new('s','SOLIDIFY');mo.thickness=.02;smooth(o,3)
    sphere(1,m,0,-.28,.16,.17,.17,.21)
def k_cherry():
    r=mat('c','#a3051a',.08,coat=1,sss=.05)
    fn=lambda q,t,ph:[q[0],q[1],q[2]-.22*math.exp(-((q[0]**2+q[1]**2)/.08)) if q[2]>0 else q[2]]
    sphere(.44,r,-.45,0,-.5,fn=fn);sphere(.44,r,.42,-.1,-.55,fn=fn);st=mat('st','#5d7a2a',.5)
    tube([(-.45,0,-.16),(-.38,0,.3),(.02,0,.72),(.2,0,.92)],.03,st);tube([(.42,-.1,-.2),(.4,-.05,.3),(.28,0,.7),(.2,0,.92)],.03,st)
    lf=leafm();V=[];F=[]
    for j in range(17):
        t=j/16;w=.2*math.sin(math.pi*t)**.8
        for q in(-1,0,1):V.append((.2+.75*t,-.05-.1*math.sin(t*3)+(.05 if q==0 else 0),.9-.1*t-.25*t*t+q*w))
    for j in range(16):
        for q in(0,1):b=j*3+q;F.append((b,b+1,b+4,b+3))
    me=bpy.data.meshes.new('l');me.from_pydata(V,[],F);o=link(me,'l',lf);mo=o.modifiers.new('s','SOLIDIFY');mo.thickness=.02;ss=o.modifiers.new('ss','SUBSURF');ss.render_levels=2;smooth(o,3)
def k_tomato():
    fn=lambda q,t,ph:[q[0]*(1+.035*math.cos(5*t)*math.sin(ph)),q[1]*(1+.035*math.cos(5*t)*math.sin(ph)),q[2]*.84-.2*math.exp(-((q[0]**2+q[1]**2)/.12))*(1 if q[2]>0 else 0)]
    o=sphere(1,mat('t','#d81a10',.12,coat=1,coatr=.02,sss=.06),0,0,-.08,fn=fn);o.rotation_euler=(.55,0,0)
    lf=leafm();calyx(lf,-.62,.5,.95);tube([(0,-.62,.48),(.02,-.72,.72),(.1,-.75,.95)],.06,lf)
def k_daisy():
    w=mat('w','#fbf8f0',.6,sheen=.3)
    for L,n,y,of in((1,12,0,0),(.88,12,-.1,.26)):
        for i in range(n):
            a=2*math.pi*i/n+of;o=sphere(1,w,math.sin(a)*L*.58,y,math.cos(a)*L*.58,.155,.05,L*.42);o.rotation_euler=(0,a,0)
    c=mat('y','#f5b417',.7);grain(c,9,.12,1);sphere(.27,c,0,-.16,0,1,.6,1)
def k_smile():
    y=mat('y','#ffc917',.1,coat=1);sphere(1,y,0,0,0,1,.42,1);b=mat('b','#120d0a',.08,coat=1)
    for x in(-.3,.3):sphere(1,b,x,-.36,.24,.085,.06,.16)
    tube([(-.5,-.31,-.14),(-.36,-.33,-.4),(0,-.36,-.56),(.36,-.33,-.4),(.5,-.31,-.14)],.045,b)
def k_disco():
    n=26;k=15;ms=[mat(f'd{i}',c,.05,1) for i,c in enumerate(['#ffffff','#dfe6ff','#ffe2ee','#e9fff4'])];R=random.Random(5);sphere(.97,mat('dd','#22222a',.5))
    V=[];F=[];M=[]
    for j in range(k):
        p0,p1=math.pi*(j+.06)/k,math.pi*(j+.94)/k;nn=max(4,round(n*math.sin((p0+p1)/2)))
        for i in range(nn):
            t0,t1=2*math.pi*(i+.05)/nn,2*math.pi*(i+.95)/nn;b=len(V);tl=[R.uniform(-.018,.018) for _ in range(4)]
            for e,(p,t) in enumerate(((p0,t0),(p1,t0),(p1,t1),(p0,t1))):V.append(((1+tl[e]*.6)*math.sin(p)*math.cos(t),(1+tl[e]*.6)*math.sin(p)*math.sin(t),(1+tl[e]*.6)*math.cos(p)))
            F.append((b,b+1,b+2,b+3));M.append(R.randrange(4))
    me=bpy.data.meshes.new('di');me.from_pydata(V,[],F);[me.materials.append(m) for m in ms];o=bpy.data.objects.new('di',me);s.collection.objects.link(o)
    for p,m in zip(me.polygons,M):p.material_index=m
def k_butter():
    m=mat('bf','#8fb9ff',.06,.85,coat=1);d=mat('bd','#16131c',.2,coat=1)
    for sx in(-1,1):
        A=[];B=[]
        for i in range(70):
            t=2*math.pi*i/70;r=1+.12*math.sin(3*t+.5);A.append((sx*(.5+.47*r*math.cos(t)),.38+.42*r*math.sin(t)+.18*math.cos(t)));B.append((sx*(.36+.32*math.cos(t)),-.42+.38*math.sin(t)-.1*math.cos(t)))
        puffy(A,m,.16,y=0);puffy(B,m,.14,y=.02)
        for P in((sx*.62,.5,.1),(sx*.42,-.5,.07)):sphere(P[2],mat('pp','#ffffff',.05,1),P[0],-.15,P[1],1,.4,1)
    sphere(1,d,0,-.08,0,.07,.1,.55);tube([(0,-.1,.5),(-.08,-.1,.75),(-.22,-.1,.88)],.02,d);tube([(0,-.1,.5),(.08,-.1,.75),(.22,-.1,.88)],.02,d)
names=[k[2:] for k in list(globals()) if k.startswith('k_')];print(names)
want=[a for a in sys.argv[1:] if a in names] or names
for n in want:
    for o in list(bpy.data.objects):bpy.data.objects.remove(o)
    gloss=n in('heart_red','cherry','tomato','smile','bow','pearl','daisy');s.view_settings.view_transform='Standard' if gloss else 'AgX';s.view_settings.look='None' if gloss else 'AgX - Medium High Contrast';s.view_settings.exposure=.15 if gloss else .7
    world('#120f12','#ffffff',.22 if gloss else .9,3.2 if 'gem' in n or n in('disco','spark') else 1.8,2.4)
    globals()['k_'+n]()
    area((-2.4,-4,3.6),(0,0,0),1.2,1.2,(120 if gloss else 260),'#fff6ea');area((2.8,-2.5,.5),(0,0,0),.3,2.4,60,'#e8f0ff');area((0,-3,-3),(0,0,0),2,.5,30,'#ffe8f0')
    c=cam((0,-10,.0),(0,0,0),36*10/2.24);render('st_'+n,360,360,64,True)
