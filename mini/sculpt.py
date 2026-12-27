import os, numpy as np, vtk, sys
from scipy.ndimage import gaussian_filter
from vtk.util.numpy_support import numpy_to_vtk,vtk_to_numpy
from numpy import sqrt,abs,minimum as mn,maximum as mx,clip,cos,sin,pi
def join(a,b,k=.5):
 return mn(a,b)-.25/k*mx(0,k-abs(a-b))**2
def sub(a,b,k=.2):return -join(-a,b,k)
def stack(*shapes,k=.6):
 a=shapes[0]
 for b in shapes[1:]:a=join(a,b,k)
 return a
def circle(x,y,r):return sqrt(x*x+y*y)-r
def box(x,y,a,b,r):
 u=abs(x)-a+r;v=abs(y)-b+r
 return sqrt(mx(u,0)**2+mx(v,0)**2)+mn(mx(u,v),0)-r
def pill(x,y,a,b,c,d,r):
 t=clip(((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2),0,1)
 return circle(x-a-t*(c-a),y-b-t*(d-b),r)
def el(x,y,a,b,ang=0):
 u=x*cos(ang)+y*sin(ang);v=y*cos(ang)-x*sin(ang)
 return (sqrt((u/a)**2+(v/b)**2)-1)*mn(a,b)
def arc(x,y,r,limit,b):
 t=clip(np.arctan2(x,-y),-limit,limit)
 return circle(x-r*sin(t),y+r*cos(t),b)
def bevel(s,z,h,r=.72,bot=.32):
 d=mn(mx(h,r+.05)*.45,r)
 a=s+d;b=z-h+d
 top=mn(mx(a,b),0)+sqrt(mx(a,0)**2+mx(b,0)**2)-d
 a=s+bot;b=bot-z
 base=mn(mx(a,b),0)+sqrt(mx(a,0)**2+mx(b,0)**2)-bot
 return mx(top,base)
def eye(body,x,y,z,cx,cy,bridge=0):
 xx=x-cx; yy=y-cy
 rim=bevel(circle(xx,yy,3.8),z,3.45,.75)
 if bridge:rim=join(rim,bevel(box(xx,yy+bridge/2,3.35,bridge/2+.1,1.3),z,3.35,.72),.55)
 res=join(body,rim,.95)
 hole=circle(xx,yy,1.8)
 return sub(res,hole,.55)
def shape(k,x,y,z):
 accent=0; accent2=0
 if k in ('flat','puffy'):
  out=box(x,y,14,34,4.8)
  pocket=box(x,y,10.32,30.32,.42)
  base=bevel(out,z,1.65,.48)
  if k=='puffy':
   # elliptical roll with softly blended corners
   u=box(x,y,12.16,32.16,2.77)
   roll=sqrt((u/1.84)**2+(mx(z-2.32,0)/2.62)**2)-1
   face=mx(roll*1.84,.85-z)
  else:
   face=bevel(mx(out,-pocket),z,3.55,.88)
  a=eye(join(base,face,.33),x,y,z,0,36.4,3.3)
  a=sub(a,mx(pocket,1.65-z),.09)
  return a,accent,accent2
 if k=='smile':
  d=circle(x,y,11.2);r2=x*x+y*y
  h=4.2+2.35*mx(0,1-r2/126)
  a=eye(bevel(d,z,h,1.92),x,y,z,0,13.55,3.5)
  eyes=el(abs(x)-3.4,y-2.8,1.18,2.45)
  mouth=arc(x,y-1.0,7.15,1.25,.78)
  face=stack(eyes,mouth,circle(abs(x)-6.78,y+1.25,1.05),k=.3)
  a=sub(a,mx(face,z*0+h-.68-z),.28)
  accent=mx(face,z*0+h-1.1-z)
 elif k=='berry':
  # softly tapered berry, shallow creases and raised leafy calyx
  u=x/(10.25+.245*y);v=(y+.55)/11.6;r2=u*u+v*v
  d=(sqrt(r2)-1)*10
  h=3.35+5.9*sqrt(mx(.001,1-r2*.965))
  seeds=100
  for yy,n,w in [(4.0,4,12.5),(.55,5,16),(-3.15,4,12.3),(-6.65,3,7.6),(-9.45,2,3.1)]:
   for xx in np.linspace(-w/2,w/2,n):
    seeds=mn(seeds,el(x-xx,y-yy,.61,1.01,xx*.052))
  h=h-.68*np.exp(-((seeds+.61)/.72)**2)
  a=eye(bevel(d,z,h,2.1),x,y,z,0,12.55,4)
  leaf=100
  for ang,L,b in [(0,6.45,1.6),(.78,7.55,1.65),(-.78,7.55,1.65),(1.38,8.95,1.53),(-1.38,8.95,1.53)]:
   xx=x*cos(ang)+(y-9.36)*sin(ang);t=x*sin(ang)-(y-9.36)*cos(ang)
   leaf=join(leaf,el(xx,t-L*.44,b*clip(1-.23*t/L,.5,1.3),L*.59),.48)
  l=bevel(leaf,z,h+1.25,1.06)
  l=mx(l,2.15-z)
  accent=mx(leaf-.11,h+.16-z)
  a=join(a,l,.51)
  accent2=mx(seeds+.26,h-.16-z)
 elif k=='heart':
  # Perimeter follows a cubic Bézier half-heart with a soft notch
  d=100;inside=False
  X=abs(x)
  def cubic(t,p,q,r,s):return p*(1-t)**3+3*q*(1-t)**2*t+3*r*(1-t)*t*t+s*t**3
  p=(0.,7.14)
  for A,B in [([0,5.1,12.5,11.1],[7.14,13.9,8.7,2.5]),([11.1,10.4,2.1,0],[2.5,-2.5,-10.65,-10.65])]:
   for t in np.linspace(0,1,55)[1:]:
    q=(cubic(t,*A),cubic(t,*B))
    d=mn(d,pill(X,y,*p,*q,0))
    inside=inside^(((p[1]>y)!=(q[1]>y))&(X<((q[0]-p[0])*(y-p[1])/(q[1]-p[1])+p[0])))
    p=q
  d=np.where(inside,-d,d)
  a=eye(bevel(d,z,3.65+3.45*(1-np.exp(mn(0,d)*.33)),1.9),x,y,z,0,10.95,4)
 elif k=='dog':
  back=stack(el(x+.15,y,12.85,4.14,.02),el(x-9.85,y-4.95,4.85,4.94,-.24),el(x-13.72,y-4.05,4.55,2.35,.06),k=1.3)
  tail=stack(pill(x,y,-10.7,1,-14.5,4.35,1.34),pill(x,y,-14.5,4.35,-15.86,7.74,1.21),k=.96)
  back=join(back,tail,1.25)
  for xx in (-8.95,8.7):
   back=stack(back,pill(x,y,xx,-2.0,xx+.4,-7.0,1.96),pill(x,y,xx+.3,-7,xx+2.25,-7.1,1.71),k=.95)
  a=eye(bevel(back,z,4.11+.87*mx(0,1-(y/5)**2),1.24),x,y,z,-.75,6.6,3)
  ear=el(x-7.75,y-3.85,2.65,4.55,-.36)
  a=join(a,bevel(ear,z,6.25,1.17),.47)
  nose=circle(x-17.35,y-4.96,1.54)
  a=join(a,bevel(nose,z,4.91,.95),.39)
  spot=circle(x-12.14,y-6.57,.79)
  a=sub(a,mx(spot,3.52-z),.21)
  accent=mn(mx(ear-.08,4.94-z),mx(nose,3.48-z))
  accent2=mx(spot,3.12-z)
 elif k=='lobster':
  X=abs(x)
  body=el(x,y-1.3,4.67,7.35)
  for j in range(4):body=join(body,el(x,y+3.8+2.31*j,4.45-j*.43,2.04),.56)
  body=join(body,el(X-2.42,y+12.13,2.45,4,.83),.73)
  body=join(body,pill(X,y,3,3,9,6,1.7),.76)
  for j in range(3):
   leg=join(pill(X,y,3.1,1.3-j*3,7-j*.25,.3-j*3,.94),pill(X,y,7-j*.25,.3-j*3,8.8-j*.26,-1.04-j*3,.94),.61)
   body=join(body,leg,.28)
  claw=el(X-10.08,y-8.98,4.03,5.82,-.24)
  claw=sub(claw,pill(X,y,10.4,11.72,10.85,15.2,.95),.55)
  body=join(body,claw,.85)
  h=3.55+1.0*mx(0,1-((X-10)/4.2)**2-((y-9)/6)**2)
  h=h+1.36*mx(0,1-(x/4.7)**2)*mx(0,1-((y-.7)/14)**2)
  for j in range(4):h=h-.43*np.exp(-((y+3.2+j*2.28)/.52)**2)*mx(0,1-(x/5)**2)
  a=eye(bevel(body,z,h,1.01),x,y,z,0,10.99,4)
  dots=circle(X-2.12,y-4.76,.85)
  a=join(a,bevel(dots,z,5.54,.52),.28)
  accent=mx(dots,4.48-z)
 return a,accent,accent2
from dachshund import design
def pup(k,x,y,z,D):
 body,tail,ear,nose,clothes,trim,face=D
 B=k=='beret'
 core=join(body,tail,.45)
 a=bevel(core,z,3.8+.55*(1-np.exp(mn(core,0)*.6)),1.18)
 a=eye(a,x,y,z,-6.65 if B else -.75,3.53 if B else 5.52,3.2)
 a=join(a,bevel(clothes,z,5.24 if B else 4.85,.68),.22)
 if B:a=join(a,bevel(trim,z,4.71,.47),.26)
 else:a=join(a,bevel(mx(trim,clothes+.38),z,5.18,.32),.14)
 a=join(a,bevel(ear,z,5.1 if B else 5.37,.91),.22)
 a=join(a,bevel(nose,z,4.73,.54),.31)
 a=join(a,mx(bevel(face,z,4.66,.25),2.6-z),.15)
 c=np.zeros_like(a,dtype='u1')
 if B:
  c[(trim<.03)&(z>3.9)]=2
  c[(ear<.03)&(z>4.33)]=1
  c[(clothes<.03)&(z>4.75)]=2
 else:
  c[(clothes<.03)&(z>4.23)]=2
  c[(trim<.01)&(clothes<-.32)&(z>4.84)]=3
  c[(ear<.04)&(z>4.74)]=1
 c[((nose<.04)&(z>3.3))|((face<.01)&(z>4.21))]=1 if not B else 2
 return a,c
def make(k):
 frame=k in ('flat','puffy')
 X,Y=(15,42) if frame else (21,19)
 dog=k in ("beret","sailor")
 step=(.19 if k=="beret" else .18) if dog else .24 if frame else .26
 x=np.arange(-X+.016,X,step,dtype='f');y=np.arange(-Y+.021,Y,step,dtype='f');z=np.arange(-.535,11 if not frame else 5.5,step,dtype='f')
 if frame:
  y=y[abs(y)>22.8];y[abs(y)<27.8]=np.sign(y[abs(y)<27.8])*(abs(y[abs(y)<27.8])-22.8)*5.56
 f=np.empty((len(z),len(y),len(x)),dtype='f')
 if dog:D=design(k,x[None,:],y[:,None])
 for i in range(0,len(z),6):
  if dog:
   f[i:i+6]=pup(k,x[None,None,:],y[None,:,None],z[i:i+6,None,None],D)[0];continue
  f[i:i+6]=shape(k,x[None,None,:],y[None,:,None],z[i:i+6,None,None])[0]
 f=gaussian_filter(f,.49)
 v=vtk.vtkImageData();v.SetDimensions(len(x),len(y),len(z));v.SetSpacing(step,step,step);v.SetOrigin(x[0],y[0],z[0]);v.GetPointData().SetScalars(numpy_to_vtk(f.ravel()))
 g=vtk.vtkFlyingEdges3D();g.SetInputData(v);g.SetValue(0,0);g.ComputeNormalsOff();g.Update()
 sm=vtk.vtkWindowedSincPolyDataFilter();sm.SetInputConnection(g.GetOutputPort());sm.SetNumberOfIterations(16);sm.SetPassBand(.16);sm.NormalizeCoordinatesOn();sm.Update()
 norm=vtk.vtkPolyDataNormals();norm.SetInputConnection(sm.GetOutputPort());norm.SplittingOff();norm.ConsistencyOn();norm.AutoOrientNormalsOn();norm.Update()
 m=norm.GetOutput();p=vtk_to_numpy(m.GetPoints().GetData()).copy();t=vtk_to_numpy(m.GetPolys().GetConnectivityArray()).reshape(-1,3)
 if frame:
  p[:,0]=np.interp((p[:,0]-x[0])/step,np.arange(len(x)),x);p[:,1]=np.interp((p[:,1]-y[0])/step,np.arange(len(y)),y)
 p[p[:,2]<.018,2]=0
 if frame:p[(abs(p[:,0])<10.04)&(abs(p[:,1])<30.04)&(p[:,2]>1),2]=1.65
 p=(p*750).round().astype('<i2').astype('f')/750
 a,b,c=p[t].transpose(1,0,2);cross=np.cross(b-a,c-a);volume=(cross*a).sum()/6
 if volume<0:t=t[:,::-1]
 if dog:col=pup(k,*p.T,design(k,*p.T[:2]))[1]
 else:_,m1,m2=shape(k,*p.T);col=np.zeros(len(p),dtype='u1')
 if not frame and not dog:
  col[m1<0]=1
  if isinstance(m2,np.ndarray):col[m2<0]=2
 assert len(p)<65536
 f=open(k+'.mesh','wb'); f.write(np.array([len(p),len(t)],dtype='<u4').tobytes());f.write(np.round(p*750).astype('<i2').tobytes());f.write(t.astype('<u2').tobytes());f.write(col.tobytes());f.close()
 edges=np.sort(t[:,[0,1,1,2,2,0]].reshape(-1,2),axis=1);edges,cnt=np.unique(edges,axis=0,return_counts=True)
 print(k,len(p),len(t),'vol',volume,'euler',len(p)-len(edges)+len(t),'bad',sum(cnt!=2),'dup',len(p)-len(np.unique(p,axis=0)),'deg',sum(np.linalg.norm(cross,axis=1)<1e-8),p.min(0),p.max(0),flush=True)
 np.savez(k+'.npz',p=p,t=t,col=col)
if __name__=='__main__':make(sys.argv[1])
