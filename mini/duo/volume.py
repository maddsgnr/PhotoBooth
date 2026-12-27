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
from scipy.ndimage import distance_transform_edt
from matplotlib.path import Path
from art import polys,lemon
def shape(k,x,y,z):
 X=abs(x);a1=a2=1
 if k=='lemon':
  if x.ndim==1:return 0,1,1
  if not hasattr(shape,'distance'):
   U,V=np.broadcast_arrays(x,y)
   pts=np.c_[U.ravel(),V.ravel()]
   outline=np.array(polys(lemon())[0][0])
   inside=Path(outline).contains_points(pts)
   dist=np.full(len(pts),np.inf)
   for a,b in zip(outline,outline[1:]):
    v=b-a;w=pts-a
    t=clip((w[:,0]*v[0]+w[:,1]*v[1])/(v@v),0,1)
    dist=mn(dist,(w[:,0]-t*v[0])**2+(w[:,1]-t*v[1])**2)
   d=gaussian_filter(np.where(inside,-sqrt(dist),sqrt(dist)).reshape(U.shape),1.43).astype('f')
   # Smooth continuous crown with a thin, flat metal-ring seat.
   h=gaussian_filter(3.41+7.86*sqrt(mx(.001,1-(1+mn(d,0)/10.53)**2)),(0,7.8,7.8))
   t=1/(1+np.exp(-(y-8.98)/1.04))
   shape.distance=(d,3.23+(h-3.23)*(1-t))
  d,h=shape.distance
  a=sub(bevel(d,z,h,1.39),circle(x,y-12.68,1.58),.46)
 elif k=='tomato':
  r2=(x/12.3)**2+((y+1.68)/10.68)**2
  h=4.65+7.82*sqrt(mx(.001,1-.963*r2))-.25*cos(6*np.arctan2(x,mx(1,12-y)))**2
  a=eye(bevel((sqrt(r2)-1)*11,z,h,2.1),x,y,z,0,10.45,3)
  leaf=100
  for angle,l,w in [(0,7.36,1.46),(.79,8.52,1.42),(-.79,8.52,1.42),(1.41,9.24,1.49),(-1.41,9.24,1.49)]:
   u=x*cos(angle)+(y-9.08)*sin(angle);v=x*sin(angle)-(y-9.08)*cos(angle)
   leaf=join(leaf,el(u,v-l*.44,w*clip(1-.42*v/l,.42,1.3),l*.59),.31)
  leaf=mx(leaf,-circle(x,y-10.45,1.98))
  a=join(a,bevel(leaf,z,h+1.4,.89),.37)
  a1=mx(leaf-.11,h+.09-z)
 elif k=='kitty':
  d=((abs(x)/13.68)**2.4+(abs(y+2.18)/9.43)**2.4)**(1/2.4)*10-10
  ear=el(X-8.19,y-5.96,4.99,6.52,.13)
  head=join(d,ear,1.82)
  h=8.15-3.45*((x/14)**2+((y+2.18)/10.47)**2)
  h=-join(-h,-(5.62-1.18*((ear+4.99)/5)**2),1.08)
  h=-join(-h,-4.25,.78)
  a=eye(bevel(head,z,h,2.04),x,y,z,0,9.06,2.9)
  eyes=el(X-5.89,y+3.68,1.33,1.67)
  a=sub(a,mx(eyes,h-.65-z),.52)
  nose=el(x,y+5.25,1.23,.84)
  a=join(a,mx(bevel(nose,z,h+.68,.59),h-1-z),.28)
  for yy,y2 in [(-2.66,-2.36),(-4.42,-4.88),(-5.84,-7.08)]:
   whisk=pill(X,y,9.35,yy,11.86 if yy>-5 else 11.16,y2,.36)
   a=join(a,mx(bevel(whisk,z,h+.42,.32),h-.82-z),.23)
  u=x-8.65;v=y-3.85;U=abs(.932*u-.362*v);V=.362*u+.932*v
  lobes=el(U-3.13,V,2.62,3.21,.06)
  bh=7.94+.9*mx(0,1-((U-3.13)/2.62)**2-(V/3.21)**2)
  bow=bevel(lobes,z,bh,1.64)
  bow=sub(bow,mx(circle(U-2.67,V,.83),bh-.61-z),.46)
  bow=join(bow,bevel(circle(U,V,2.04),z,9.9,1.48),.37)
  a=join(a,bow,.51)
  a1=mx(bow-.27,h+.08-z)
 elif k=='cray':
  # domed carapace, tail segments and curved pincers
  main=el(x,y-.22,3.73,5.14)
  a=bevel(main,z,3.74+2.8*mx(0,1-(x/3.8)**2-(y/5.33)**2),1.45)
  for i in range(4):
   seg=box(x,y+4.24+i*1.94,3.23-.23*i,1.22,.92)
   a=join(a,bevel(seg,z,4.63-i*.19+.52*mx(0,1-(x/3.4)**2),.86),.25)
  for i in (2,1,0):
   a=join(a,bevel(el(X-i*2.08,y+13.18+i*.47,1.89,3.1,-.38*i),z,4.27-i*.33,1.14),.31)
  for i in range(3):
   leg=join(pill(X,y,2.55,-2.62+i*1.08,6.88-i*.29,-2.44+i*1.32,.68),pill(X,y,6.88-i*.29,-2.44+i*1.32,8.55-i*.45,-3.96+i*1.48,.63),.33)
   a=join(a,bevel(leg,z,3.33,.68),.15)
  arm=join(el(X-4.18,y-1.23,1.31,1.84,-.83),el(X-5.78,y-2.81,1.25,1.73,-.51),.31)
  a=join(a,bevel(arm,z,4.12,1),.43)
  # Pincers on the arms only. Maintain a gap to the central bail.
  claw=stack(el(X-7.87,y-6.57,2.71,3.37,.13),
   el(X-9.14,y-8.98,1.42,3.37,.20),
   pill(X,y,9.11,10.41,7.94,12.35,.97),
   pill(X,y,7.94,12.35,6.32,13.61,.64),
   pill(X,y,6.31,7.57,5.03,11.86,.79),k=.75)
  claw=sub(claw,pill(X,y,6.97,9.07,6.19,11.34,.71),.37)
  h=3.24+2.52*mx(0,1-((X-7.75)/3.12)**2-((y-6.66)/4.21)**2)
  a=join(a,bevel(claw,z,h,1.27),.49)
  a=join(a,bevel(circle(X-1.22,y-5.75,.93),z,4.04,.84),.61)
  ant=join(pill(X,y,.77,5.49,1.31,9.63,.79),pill(X,y,1.31,9.63,1.83,11.93,.84),.63)
  a=join(a,bevel(ant,z,2.82,.64),.33)
  a=join(a,bevel(circle(x,y-14.01,3.4),z,3.36,.63),.45)
  a=sub(a,circle(x,y-14.01,1.76),.42)
 return a,a1,a2
def make(k):
 frame=k in ('flat','puffy')
 X,Y=(15,42) if frame else (21,19)
 step=.225 if k=="tomato" else .193
 x=np.arange(-X+.016,X,step,dtype='f');y=np.arange(-Y+.021,Y,step,dtype='f');z=np.arange(-.535,15 if not frame else 5.5,step,dtype='f')
 if frame:
  y=y[abs(y)>22.8];y[abs(y)<27.8]=np.sign(y[abs(y)<27.8])*(abs(y[abs(y)<27.8])-22.8)*5.56
 f=np.empty((len(z),len(y),len(x)),dtype='f')
 for i in range(0,len(z),6):
  f[i:i+6]=shape(k,x[None,None,:],y[None,:,None],z[i:i+6,None,None])[0]
 f=gaussian_filter(f,.49 if k=="tomato" else .91)
 v=vtk.vtkImageData();v.SetDimensions(len(x),len(y),len(z));v.SetSpacing(step,step,step);v.SetOrigin(x[0],y[0],z[0]);v.GetPointData().SetScalars(numpy_to_vtk(f.ravel()))
 g=vtk.vtkFlyingEdges3D();g.SetInputData(v);g.SetValue(0,0);g.ComputeNormalsOff();g.Update()
 sm=vtk.vtkWindowedSincPolyDataFilter();sm.SetInputConnection(g.GetOutputPort());sm.SetNumberOfIterations(28);sm.SetPassBand(.092);sm.NormalizeCoordinatesOn();sm.Update()
 norm=vtk.vtkPolyDataNormals();norm.SetInputConnection(sm.GetOutputPort());norm.SplittingOff();norm.ConsistencyOn();norm.AutoOrientNormalsOn();norm.Update()
 m=norm.GetOutput();p=vtk_to_numpy(m.GetPoints().GetData()).copy();t=vtk_to_numpy(m.GetPolys().GetConnectivityArray()).reshape(-1,3)
 if frame:
  p[:,0]=np.interp((p[:,0]-x[0])/step,np.arange(len(x)),x);p[:,1]=np.interp((p[:,1]-y[0])/step,np.arange(len(y)),y)
 p[p[:,2]<.018,2]=0
 if frame:p[(abs(p[:,0])<10.04)&(abs(p[:,1])<30.04)&(p[:,2]>1),2]=1.65
 p=(p*750).round().astype('<i2').astype('f')/750
 a,b,c=p[t].transpose(1,0,2);cross=np.cross(b-a,c-a);volume=(cross*a).sum()/6
 if volume<0:t=t[:,::-1]
 _,m1,m2=shape(k,*p.T);col=np.zeros(len(p),dtype='u1')
 if not frame:
  col[m1<0]=1
  if isinstance(m2,np.ndarray):col[m2<0]=2
 assert len(p)<65536
 f=open(k+'.mesh','wb'); f.write(np.array([len(p),len(t)],dtype='<u4').tobytes());f.write(np.round(p*750).astype('<i2').tobytes());f.write(t.astype('<u2').tobytes());f.write(col.tobytes());f.close()
 edges=np.sort(t[:,[0,1,1,2,2,0]].reshape(-1,2),axis=1);edges,cnt=np.unique(edges,axis=0,return_counts=True)
 print(k,len(p),len(t),'vol',volume,'euler',len(p)-len(edges)+len(t),'bad',sum(cnt!=2),'dup',len(p)-len(np.unique(p,axis=0)),'deg',sum(np.linalg.norm(cross,axis=1)<1e-8),p.min(0),p.max(0),flush=True)
 np.savez(k+'.npz',p=p,t=t,col=col)
if __name__=='__main__':make(sys.argv[1])
