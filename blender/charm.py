from lib import *
from PIL import Image
W=sys.argv[1];SPP=int(sys.argv[2]);RW=int(sys.argv[3])
s=reset();s.view_settings.exposure=.25;world('#6b5f58','#fff8ee',1.05,1.3,3)
area((-3,-4,5),(0,0,.5),2.4,2.4,190);area((3.6,-3,1.5),(0,0,.4),1.2,3,70,'#ffe9d6');area((0,3,4),(0,0,1),3,1,80)
steel=mat('st','#d9d8d6',.16,1);red=mat('red','#d3131d',.3,coat=.5,coatr=.12);pink=mat('pk','#f49ac0',.32,coat=.45,coatr=.15);green=mat('gr','#2d5a33',.45)
def wire(P,r,m,cyc=True,loc=(0,0,0),rot=(0,0,0)):
    c=bpy.data.curves.new('w','CURVE');c.dimensions='3D';sp=c.splines.new('BEZIER' if False else 'POLY');sp.points.add(len(P)-1);sp.use_cyclic_u=cyc
    for i,q in enumerate(P):sp.points[i].co=(*q,1)
    c.bevel_depth=r;c.bevel_resolution=6;c.use_fill_caps=True;o=bpy.data.objects.new('w',c);s.collection.objects.link(o);c.materials.append(m);o.location=loc;o.rotation_euler=rot
    for x in c.splines:x.use_smooth=True
    return o
circ=lambda R,n=96,k=1:[(R*math.cos(2*math.pi*i/n),0,R*k*math.sin(2*math.pi*i/n)) for i in range(n)]
def link1(z,turn,x=0,y=0):# звено 5x8 мм
    P=[];a,b=.022,.02
    for i in range(48):
        t=2*math.pi*i/48;P.append((a*math.cos(t),0,a*math.sin(t)+(b if math.sin(t)>0 else -b)))
    wire(P,.0062,steel,loc=(x,y,z),rot=(0,0,turn))
def chain(z0,n,x=0,y=0):
    for i in range(n):link1(z0+i*.062,.55+(math.pi/2)*(i%2),x,y)
    return z0+(n-1)*.062
def split(z):# двойное кольцо 25 мм
    for d in(-.011,.011):wire(circ(.125),.011,steel,loc=(0,d,z),rot=(0,0,.18))
def leafs(cx,y,cz,k,m):
    for i,(a,l) in enumerate(((-78,.2),(-38,.17),(4,.15),(44,.17),(80,.2),(150,.13),(-150,.12))):
        a=math.radians(a);v=[];f=[];n=14;L=l*k
        for j in range(n+1):
            t=j/n;w=.036*k*math.sin(math.pi*min(1,t*.92+.08))**.8*(1-t*.55);up=-.02*k-.045*k*math.sin(t*2.2)+.05*k*t*t;px,pz=math.sin(a)*L*t,math.cos(a)*L*t
            for q in(-1,0,1):v.append((cx+px+math.cos(a)*w*q,y+up-(0 if q else .008*k),cz+pz-math.sin(a)*w*q))
        for j in range(n):
            for q in(0,1):A=j*3+q;f.append((A,A+3,A+4,A+1))
        me=bpy.data.meshes.new('lf');me.from_pydata(v,[],f);o=link(me,'lf',m);so=o.modifiers.new('s','SOLIDIFY');so.thickness=.014*k;so.offset=0;b=o.modifiers.new('b','SUBSURF');b.levels=b.render_levels=2;smooth(o,3)
    wire([(cx,y-.03*k,cz),(cx+.006*k,y-.07*k,cz+.03*k),(cx+.02*k,y-.1*k,cz+.075*k)],.014*k,m,False)
def eye(z,m,r=.042,x=0):wire(circ(r),.016,m,loc=(x,0,z))
if W=='mirror':
    R,q=.315,.068;pr=[(R+q*math.cos(t),q*.95*math.sin(t)) for t in [2*math.pi*i/40 for i in range(41)]];lathe(pr,red,0,0,0)
    cyl(R,.03,red,0,.02,0);quad(.52,.52,imgmat('mir','r/mir.png',.06,coat=.6,coatr=.02),0,.002,0);leafs(0,-.05,R+.012,.78,green)
    e=R+q+.022;eye(e,red);t=chain(e+.062,5);split(t+.15);H=(-R-q,t+.15+.14)
else:
    # фотополоска 24x72 мм в пухлой рамке
    im=Image.open('r/ord_print.png').convert('RGB');im.save('r/strip.png');w,h=.25,.75
    fr=extr(rrpts(w+.13,h+.13,.075),[rrpts(w-.012,h-.012,.012)],.06,pink,0,-.03,0,.027,8);box(w+.08,.016,h+.08,pink,0,.03,0,.004)
    quad(w,h,imgmat('ph','r/strip.png',.28,coat=.35,coatr=.1),0,.012,0)
    e=h/2+.065+.022;eye(e,pink);t=chain(e+.062,4);split(t+.15)
    # маленький томат на отдельной цепочке
    x0,y0=.235,-.03;z=t+.05
    from mathutils import Matrix
    A=(.055,t+.045);dx,dz=.03,-.0545;ang=math.atan2(-dx,-dz)
    for i in range(6):
        link1(0,0);o=s.collection.objects[-1];o.rotation_mode='QUATERNION';o.rotation_quaternion=(Matrix.Rotation(ang,3,'Y')@Matrix.Rotation(.45+(math.pi/2)*(i%2),3,'Z')).to_quaternion();o.location=(A[0]+i*dx,y0+.01,A[1]+i*dz)
    r=.085;zz=A[1]+5*dz-.135;P=[(0.0001,-r*.84)]+[(r*1.12*math.cos(a)*(1-.0*a),r*.86*math.sin(a)) for a in [math.radians(-84+168*i/28) for i in range(29)]]+[(0.0001,r*.74)]
    o=lathe(P,red,A[0]+5*dx+.012,-.03,zz,axis='Z');leafs(A[0]+5*dx+.012,-.055,zz+.05,.42,green);eye(zz+r*.86+.02,red,.026,A[0]+5*dx+.012)
    H=(-h/2-.065,t+.15+.14)
mid=(H[0]+H[1])/2;ht=H[1]-H[0]+.1;asp=1.72;ow=max(ht/asp,.9)
c=cam((-.55,-6,mid+.35),(0.045 if W!='mirror' else 0,0,mid),50,ow);render('ch_'+W,RW,round(RW*asp),SPP,True)
