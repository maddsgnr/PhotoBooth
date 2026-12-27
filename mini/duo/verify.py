import glob,zipfile,xml.etree.ElementTree as ET,numpy as np,collections
for f in glob.glob('flat/*.3mf'):
 with zipfile.ZipFile(f) as z:
  assert z.testzip()==None
  root=ET.fromstring(z.read('3D/3dmodel.model'))
  for o in root.findall('.//{*}mesh'):
   p=[tuple(float(v.get(a)) for a in 'xyz') for v in o.findall('.//{*}vertex')]
   t=[tuple(int(v.get('v'+a)) for a in '123') for v in o.findall('.//{*}triangle')]
   E=collections.Counter((a,b) for tri in t for a,b in zip(tri,tri[1:]+tri[:1]))
   assert all(v==1 and E[b,a]==1 for (a,b),v in E.items())
   lev=set(v[2] for v in p)
   assert lev in [{0.,3.},{.4,2.6},{0.,.4,2.6,3.}]
   if len(lev)==4:assert set((x,y,round(3-z,1)) for x,y,z in p)==set(p)
 print(f,'ok')
for f in glob.glob('**/*.stl',recursive=True):
 d=np.fromfile(f,dtype=[('n','<f4',3),('p','<f4',(3,3)),('attr','<u2')],offset=84)
 p,t=np.unique(d['p'].reshape(-1,3),axis=0,return_inverse=True)
 e=t.reshape(-1,3)[:,[0,1,1,2,2,0]].reshape(-1,2)
 edges,cnt=np.unique(np.sort(e,axis=1),axis=0,return_counts=True)
 assert max(cnt)==min(cnt)==2 and len(np.unique(e,axis=0))==len(e)
 print(f,np.round(np.ptp(p,axis=0),2))
