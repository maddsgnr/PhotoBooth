from art import *
import struct,zipfile,collections,os
os.makedirs('flat',exist_ok=True)
os.makedirs('solid',exist_ok=True)
prec=fn('GEOSGeom_setPrecision',P,P,D,I)
def tris(g):
 d=geo(cdt(prec(g,.002,0)))
 tr=[]
 for feat in d['geometries']:
  a,b,c=[tuple(round(v,4) for v in q) for q in feat['coordinates'][0][:3]]
  cross=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
  assert abs(cross)>1e-10
  tr.append((a,b,c) if cross>0 else (a,c,b))
 return tr
def sides(tr):
 e=set()
 for a,b,c in tr:
  for x,y in [(a,b),(b,c),(c,a)]:
   if (y,x) in e:e.remove((y,x))
   else:e.add((x,y))
 return sorted(e)
def extrude(tr,lo,hi):
 for a,b,c in tr:
  yield (a+(hi,),b+(hi,),c+(hi,))
  yield (a+(lo,),c+(lo,),b+(lo,))
 for a,b in sides(tr):
  yield (a+(lo,),b+(lo,),b+(hi,))
  yield (a+(lo,),b+(hi,),a+(hi,))
def indexed(faces):
 p={};t=[]
 for face in faces:t.append(tuple(p.setdefault(q,len(p)) for q in face))
 edges=collections.Counter((a,b) for tri in t for a,b in zip(tri,tri[1:]+tri[:1]))
 assert t and all(v==1 and edges[b,a]==1 for (a,b),v in edges.items())
 return list(p),t
def volume(p,t):
 a,b,c=np.array(p)[np.array(t)].transpose(1,0,2)
 return np.sum(a*np.cross(b,c))/6
def mf(name,parts,colors):
 xml=['<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><basematerials id="1">']
 xml.extend(f'<base name="PLA-{col}" displaycolor="#{col}"/>' for col in dict.fromkeys(colors))
 xml.append('</basematerials>')
 for i,(p,t) in enumerate(parts):
  xml.append(f'<object id="{i+2}" type="model" pid="1" pindex="{colors.index(colors[i]) if len(colors)==1 else max(0,i-1)}" name="{name}-{"core" if i==0 else "faces"}-{colors[i]}"><mesh><vertices>')
  xml.extend('<vertex x="%g" y="%g" z="%g"/>'%v for v in p)
  xml.append('</vertices><triangles>')
  xml.extend('<triangle v1="%d" v2="%d" v3="%d"/>'%q for q in t)
  xml.append('</triangles></mesh></object>')
 xml.append('<object id="10" type="model" name="'+name+'"><components>')
 xml.extend(f'<component objectid="{i+2}"/>' for i in range(len(parts)))
 xml.append('</components></object></resources><build><item objectid="10"/></build></model>')
 with zipfile.ZipFile('flat/'+name+'.3mf','w',8) as z:
  z.writestr('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>')
  z.writestr('_rels/.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>')
  z.writestr('3D/3dmodel.model',''.join(xml))
def stl(file,p,t):
 a,b,c=np.asarray(p)[np.asarray(t)].transpose(1,0,2)
 n=np.cross(b-a,c-a);n/=np.linalg.norm(n,axis=1)[:,None]
 assert np.isfinite(n).all()
 with open(file,'wb') as out:
  out.write(struct.pack('<80sI',b'Photo Booth mm',len(t)))
  for v in np.hstack((n,a,b,c)):out.write(struct.pack('<12fH',*v,0))
for name,g,inks,colors,pin in variants():
 print(name,flush=True)
 tr=tris(g)
 full=indexed(extrude(tr,0.,3.))
 stl('flat/'+name+'.stl',*full)
 parts=[indexed(extrude(tr,.4,2.6))] if len(inks)>1 else []
 preview=[];P0={};T=[]
 def face(a,b,c,col,which):
  T.append([P0.setdefault(q+(col,which),len(P0)) for q in (a,b,c)])
 for i,m in enumerate(inks):
  ts=tris(m)
  if len(inks)>1:parts.append(indexed(itertools.chain(extrude(ts,0.,.4),extrude(ts,2.6,3.))))
  else:parts.append(full)
  for a,b,c in ts:
   face(a+(3,),b+(3,),c+(3,),i,1)
   face(a+(0,),c+(0,),b+(0,),i,-1)
 for a,b in sides(tr):
  face(a+(0,),b+(0,),b+(3,),0,0)
  face(a+(0,),b+(3,),a+(3,),0,0)
 if len(inks)>1:
  colors=[colors[0]]+colors
 err=sum(volume(*q) for q in parts)-volume(*full)
 print(len(P0),len(T),err)
 assert abs(err)<.05
 mf(name,parts,colors)
 # Web preview uses same triangulated 2D partitions, separate normals at the rim.
 with open(name+'.mesh','wb') as f:
  f.write(struct.pack('<II',len(P0),len(T)))
  f.write(np.round(np.array(list(P0))[:,:3]*750).astype('<i2').tobytes());f.write(np.array(T,dtype='<u2').tobytes());f.write(bytes(q[3] for q in P0))
for name in ['kitty','cray','tomato','lemon']:
 d=np.load(name+'.npz');stl('solid/'+name+'.stl',d['p'],d['t'])
