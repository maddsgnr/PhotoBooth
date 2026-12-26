from lib import *
INT='inter-latin-400-normal.ttf'
s=reset();world('#12100f','#fff6ea',.7,1.4,6.1)
sil=brushed('sil','#cfd0d3',.24,(1,1,60),smudge=.03);chrome=mat('chrome','#efefef',.06,1);blk=mat('blk','#0c0b0c',.35,coat=.5);gl=mat('gl','#050506',.04,coat=1,coatr=.01);red=mat('red','#c4101a',.25,.6,coat=1);dark=mat('d','#040404',.8);ink=mat('i','#1d1a1a',.5)
before=set(bpy.data.objects)
W,H,T=1.72,1.02,.34
rbox(W,H,T,.13,sil,0,-T/2,0,.05,seg=8);rbox(W+.006,.05,T+.012,.02,chrome,0,-T/2-.006,.33,.008)
F=-T/2-.004
# перед
cyl(.4,.05,chrome,.16,F-.02,-.05,bev=.012);cyl(.345,.18,sil,.16,F-.1,-.05,bev=.01);cyl(.31,.2,sil,.16,F-.2,-.05,bev=.01);cyl(.27,.12,blk,.16,F-.27,-.05,bev=.01);lens(.215,.16,F-.33,-.05,chrome,mat('lb','#050505',.35))
rbox(.36,.13,.03,.025,mat('fl','#f4f6fb',.12,em=.2,emc='#ffffff',coat=1),.62,F-.012,.42,.008)
for i in range(9):box(.004,.004,.1,chrome,.48+i*.035,F-.03,.42)
rbox(.15,.1,.03,.02,gl,-.2,F-.01,.43,.006);rbox(.09,.72,.05,.04,red,-.68,F-.02,-.06,.015)
text('5.0 MEGA',INT,.06,ink,-.42,F-.002,.24,.0005,track=.95);cyl(.022,.02,mat('led','#ffcf6a',.3,em=1.5,emc='#ff9a00'),-.36,F-.008,.43,bev=.004)
cyl(.12,.05,chrome,-.5,0,H/2+.015,'Z',.01);cyl(.09,.07,red,-.5,0,H/2+.03,'Z',.015);cyl(.05,.04,chrome,-.22,0,H/2+.01,'Z',.01)
# спинка: строится как перед и разворачивается
n0=set(bpy.data.objects)
LW,LH,LX=1.14,.76,-.2
rbox(LW+.09,LH+.09,.03,.04,gl,LX,F-.01,-.02,.008);rbox(LW,LH,.006,.008,mat('lcd','#020203',.25),LX,F-.026,-.02,.001)
px=.62;cyl(.175,.03,chrome,px,F-.008,.0,bev=.008);cyl(.155,.04,sil,px,F-.014,.0,bev=.01);cyl(.062,.05,blk,px,F-.02,.0,bev=.008)
for a in range(4):
    t=a*math.pi/2;extr([(-.012,-.008),(.012,-.008),(0,.012)],[],.002,ink,px+.105*math.sin(t),F-.035,.105*math.cos(t),0).rotation_euler=(math.pi/2,t,0)
for x in(-.075,.075):cyl(.04,.03,chrome,px+x,F-.008,-.3,bev=.008)
rbox(.2,.07,.03,.034,sil,px,F-.01,.3,.008)
back=set(bpy.data.objects)-n0
piv=bpy.data.objects.new('p',None);bpy.context.scene.collection.objects.link(piv);bp=bpy.data.objects.new('bp',None);bpy.context.scene.collection.objects.link(bp)
for o in back:o.parent=bp
bp.rotation_euler=(0,0,math.pi);bp.parent=piv
for o in set(bpy.data.objects)-before-back-{piv,bp}:o.parent=piv
g=quad(9,9,tiled('ging',D+'r/ging.png',26),0,1.5,0)
area((-2,-3.4,3),(0,0,.1),1.8,1.4,120,'#fff4e4');area((2.4,-2.4,.4),(0,0,0),.3,2.4,34,'#ffe6d2');area((0,-2.6,-2.6),(0,0,0),2,.6,16)
c=cam((0,-9,0),(0,0,0),36*9/1.94);c.data.dof.use_dof=True;c.data.dof.focus_distance=8.7;c.data.dof.aperture_fstop=.9
print('LENS',project((.01,F-.38,-.05)),project((.31,F-.38,-.05)));print('LCD',project((LX-LW/2,F-.03,-.02+LH/2)),project((LX+LW/2,F-.03,-.02-LH/2)),flush=True)
def pose(t):
    e=t*t*(3-2*t);piv.rotation_euler=(.16*math.sin(math.pi*t),0,math.pi*e);piv.location=(0,.2*math.sin(math.pi*t),.12*math.sin(math.pi*t))
if 'test' in sys.argv:
    for t in(0,.4,1):pose(t);render(f'comp_t{int(t*10)}',360,640,20)
else:
    pose(0);render('comp_front',864,1536,48);pose(1);render('comp_back',864,1536,48)
    for i in range(1,14):pose(i/14);render(f'comp{i:02d}',504,896,20)
