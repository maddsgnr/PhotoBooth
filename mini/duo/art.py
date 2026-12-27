# Units: mm. Requires GEOS >= 3.11 and numpy.
import ctypes as c,json,numpy as np,math,itertools
from functools import reduce
L=c.CDLL('libgeos_c.so.1')
P,D,I,S=c.c_void_p,c.c_double,c.c_int,c.c_char_p
def fn(n,r,*args):
 f=getattr(L,n);f.argtypes=args;f.restype=r;return f
fn('initGEOS',None,P,P)(None,None)
read=fn('GEOSGeomFromWKT',P,S)
writer=fn('GEOSGeoJSONWriter_create',P)()
write=fn('GEOSGeoJSONWriter_writeGeometry',S,P,P,I)
def geo(g):return json.loads(write(writer,g,0))
def op(n):return fn('GEOS'+n,P,P,P)
union,sub,clip=map(op,['Union','Difference','Intersection'])
buf0=fn('GEOSBuffer',P,P,D,I)
cdt=fn('GEOSConstrainedDelaunayTriangulation',P,P)
simp=fn('GEOSTopologyPreserveSimplify',P,P,D)
def buf(g,r):return buf0(g,r,12)
def plus(*gs):return reduce(union,gs)
def merge(gs):return reduce(union,gs)
def soften(g,r=.32):return simp(buf(buf(g,r),-r),.012)
def path(a,closed=True):
 a=list(a)
 if closed:a.append(a[0])
 s=','.join('%.7f %.7f'%tuple(pt) for pt in a)
 return read((('POLYGON(('+s+'))') if closed else 'LINESTRING('+s+')').encode())
def poly(a):return simp(buf(path(a),0),.009)
def oval(x,y,a,b=None,t=0):
 u=np.arange(80)*math.pi/40
 X=a*np.cos(u);Y=(b or a)*np.sin(u)
 return poly(zip(x+X*np.cos(t)-Y*np.sin(t),y+X*np.sin(t)+Y*np.cos(t)))
def cubic(*c):
 p=np.array(c).reshape(-1,2); t=np.linspace(0,1,29)[:,None]
 return np.vstack([(1-t)**3*u+3*t*(1-t)**2*v+3*t*t*(1-t)*w+t**3*q for u,v,w,q in zip(p[::3],p[1::3],p[2::3],p[3::3])])
def stroke(r,*c):return simp(buf(path(cubic(*c),False),r),.009)
def curve(*c):return poly(cubic(*c))
def dog(k):
 beret=k=='beret'
 scale=0.073 if beret else .052
 def tr(a):return (a-([309,219] if beret else [602,598]))*[scale,-scale]
 def curve(*c):return poly(tr(cubic(*c)))
 def line(r,*c):return simp(buf(path(tr(cubic(*c)),False),r),.009)
 def disk(a,b,r):return oval(*tr(np.array([a,b])),r)
 if beret:
  body=curve(115,219, 171,186,225,230,326,192, 340,120,400,44,469,102, 493,121,502,146,539,156, 553,190,515,235,445,204, 440,243,449,262,422,301, 386,346,413,360,394,382, 382,396,350,393,338,354, 334,345,334,345,332,357, 329,394,293,405,282,360, 276,339,269,346,228,341, 187,336,195,356,182,381, 172,404,141,397,140,359, 139,345,136,343,132,357, 124,405,80,403,78,364, 74,296,80,240,115,219)
  tail=curve(102,238, 88,209,71,166,65,141, 60,117,91,117,96,145, 102,178,109,203,125,225, 125,239,111,245,102,238)
  ear=curve(369,107, 401,85,430,89,431,131, 438,188,416,251,365,236, 312,221,329,156,369,107)
  hat=curve(365,111, 349,79,398,72,413,60, 433,50,495,88,483,107, 474,126,376,132,365,111)
  hat=union(hat,line(.68,424,77,422,63,419,53,415,46))
  scarf=curve(324,191, 367,199,409,226,444,239, 443,262,435,284,422,301, 377,301,344,244,324,191)
  knot=curve(342,207, 316,201,294,190,279,181, 275,170,295,149,306,160, 314,167,313,151,326,157, 336,161,328,179,342,207)
  scarf=union(scarf,knot)
  nose=disk(541,162,.91)
  face=line(.345,464,154,470,157,475,154,479,148)
  return body,tail,ear,nose,hat,scarf,face
 body=curve(275,482, 358,490,402,420,453,434, 513,447,490,507,540,555, 647,564,764,547,860,566, 911,577,943,656,943,728, 942,755,875,787,869,742, 866,718,912,688,847,693, 820,692,819,733,763,727, 740,723,749,699,776,686, 696,694,621,711,549,709, 537,732,550,765,519,767, 502,768,459,774,468,750, 473,736,497,747,488,712, 476,704,457,702,443,699, 424,724,431,753,385,734, 365,727,370,700,390,698, 415,677,412,588,379,569, 349,554,286,544,272,526, 252,507,252,486,275,482)
 tail=curve(836,567, 921,561,882,469,919,467, 975,462,936,580,894,603, 870,600,850,590,836,567)
 ear=curve(478,450, 505,446,507,505,536,544, 564,590,470,614,447,578, 431,552,436,459,478,450)
 nose=curve(281,483, 252,476,252,511,276,525, 299,537,297,490,281,483)
 face=union(disk(387,487,.62),line(.32,298,533,312,541,327,538,335,524))
 shirt=curve(395,628, 399,607,444,631,512,556, 555,548,720,548,767,549, 798,550,795,688,784,703, 672,698,605,733,465,720, 429,714,384,668,395,628)
 stripes=merge([line(.412,*p) for p in [(457,593,455,626,417,635,381,646),(487,576,473,637,447,653,393,677),(513,548,511,606,482,678,441,720),(553,530,561,595,543,674,499,733),(588,534,600,596,589,664,557,740),(630,530,638,598,640,675,619,729),(677,533,685,588,685,660,676,722),(720,535,732,603,729,652,723,718),(758,535,774,614,769,664,761,715)]])
 return body,tail,ear,nose,shirt,stripes,face
def lemon():
 return curve(-3.9,11.86,-2.78,12.9,-3.78,16.07,0,16.07,3.54,16.07,2.85,13.66,3.75,12.46,7,10.03,9.81,5.04,10.24,-.65,10.81,-7.53,7.44,-10.51,3.8,-12.52,2.5,-13.21,2.57,-15.58,.69,-15.7,-1.48,-15.78,-1.25,-13.26,-2.83,-12.97,-7.74,-11.99,-10.57,-7.93,-10.36,-1.02,-10.22,5.87,-7.2,9.54,-3.9,11.86)
def designs():
 yield "citron",sub(lemon(),oval(0,12.68,1.58)),[],"FFE06A",(0,12.68)
 for name in ['beret']:
  b,t,e,n,h,s,f=dog(name)
  B=name=='beret'
  x,y=(0,4.35) if B else (-.75,5.52)
  base=soften(plus(b,t,e,n,h,oval(x,y,3.66),*([s] if B else [])),.48)
  base=sub(poly(polys(base)[0][0]),oval(x,y,1.8))
  if B:yield name,base,[plus(h,s,f,n),sub(e,h)],'A36345 301715 582A1D',(x,y)
  else:yield name,base,[plus(e,n,f),clip(s,h),h],'AC704A 43241A 76B9DE FFF0D7',(x,y)
 # Strawberry seeds are real holes, so the background shows on either side.
 body=curve(0,8.6, -6.5,9.3,-12,9.3,-12,3, -12,-4,-4.3,-13,0,-13, 4.3,-13,12,-4,12,3, 12,9.3,6.5,9.3,0,8.6)
 leaves=merge([oval(0,10.15,3.7,3.6),oval(0,12.7,1.65,3.54)]+[oval(j*x,y,a,b,j*t) for j in [-1,1] for x,y,a,b,t in [(3.9,11.4,3.94,1.68,.78),(6.1,9.2,4.85,1.49,.18)]])
 base=sub(soften(union(body,leaves),.33),oval(0,10.5,1.65))
 for y,n,w in [(5.7,4,14.4),(2.3,5,18),(-1.1,4,14.1),(-4.5,3,10),(-7.8,2,4.5)]:
  for x in np.linspace(-w/2,w/2,n):base=sub(base,oval(x,y,.72,1.02,x*.026))
 for name,col in [('strawberry','C1182A')]:
  yield name,base,[sub(base,body)],col+' 114C39',(0,10.5)
 # Pink five-petal charm
 # Hand-drawn lobes, from the top clockwise. The two bottom petals
 # have different lengths and the left petal leans down.
 flower=curve(-3.34,5.25,
  -4.25,10.33,1.57,14.61,4.67,11.33,
  6.36,9.54,5.52,6.63,3.85,5.07,
  9.17,6.18,15.61,3.27,14.08,-1.16,
  12.77,-4.23,7.44,-4.29,4.55,-3.39,
  8.67,-7.12,8.07,-13.21,3.82,-13.26,
  .52,-13.29,-1.04,-10.07,-1.62,-7.94,
  -3.2,-11.33,-7.57,-13.41,-10.44,-10.88,
  -13.27,-8.34,-10.14,-5.24,-6.47,-3.17,
  -11.31,-3.11,-15.52,.38,-13.75,4.12,
  -12.64,7.47,-6.87,7.47,-3.34,5.25)
 yield 'bloom',sub(sub(soften(flower,.22),oval(0,-.19,2.14)),oval(0,8.36,1.46)),[],'F498C5',(0,8.36)
 # Tail up. Cream-pink margin around a continuous red graphic.
 fan=curve(-5.3,16, -5.7,18.3,5.7,18.3,5.3,16, 5,14.2,2.55,13.2,2.26,11.55, 1,11,-1,11,-2.26,11.55, -2.55,13.2,-5,14.2,-5.3,16)
 core=[fan,oval(0,10.4,2.8,2.66),oval(0,6.3,3.68,2.96),oval(0,.35,5.1,5.4),oval(0,-5,3.22,2.12)]
 holes=[oval(0,10.62,1.78,1.43),oval(0,6.55,2.55,1.93),buf(poly([(-3.1,-2.15),(-3.1,2.64),(3.1,2.64),(3.1,-2.15)]),.89),oval(0,-5.41,2.05,.86)]
 for j in [-1,1]:
  def mirror(*c):return curve(*[v*j if i%2==0 else v for i,v in enumerate(c)])
  claw=mirror(7,-9, 5.3,-10.9,5.1,-14.5,6.77,-16.65, 7.5,-17.32,8.6,-14.08,9,-13.02, 9.54,-13.82,9.33,-17.2,10.52,-16.72, 14.1,-14.64,13.7,-8.7,10,-8.08, 8.67,-7.8,8.16,-8.25,7,-9)
  core.extend([claw,oval(j*5.08,-4.6,1.93,2.89,j*.47),oval(j*7.3,-7.2,1.68,2.6,j*.68),oval(j*1.52,-6.8,1.37),oval(j*3.13,14.94,1.1,1.87,-j*.6)])
  holes.extend([buf(claw,-.96),oval(j*5.01,-4.38,.79,1.6,j*.42),oval(j*7.28,-7.3,.7,1.4,j*.68),oval(j*1.52,-6.83,.5),oval(j*3.16,15.2,.51,1.31,-j*.6)])
  for i in range(3):
   X=j*(4.4+i*.86);Y=4.64-i*2.35
   core.append(oval(X,Y,2.32,1.1,j*.48))
   holes.append(oval(X+j*.68,Y+.28,1.07,.42,j*.48))
 red=soften(merge(core),.39)
 yield 'coral',sub(buf(red,.65),oval(0,15,1.52)),[sub(red,merge(holes))],'FF9FB5 D20A28',(0,15)
 smile=soften(union(oval(0,0,11.4),oval(0,11.8,3.38)))
 yield 'sun',sub(smile,oval(0,11.8,1.67)),[plus(oval(-3.46,2.75,1.08,2.34),oval(3.46,2.75,1.08,2.34),stroke(.77,-6.6,-1.7,-4.52,-7.74,4.52,-7.74,6.6,-1.7))],'FFD021 291D18',(0,11.8)
 heart=curve(0,6.1,-5.6,14.1,-16.1,7.35,-10.64,-1.53,-8.5,-5.1,-1.38,-11.33,0,-11.33,1.38,-11.33,8.5,-5.1,10.64,-1.53,16.1,7.35,5.6,14.1,0,6.1)
 yield 'love',sub(soften(union(heart,oval(0,9.52,3.45)),.51),oval(0,9.52,1.67)),[],'D51A3C',(0,9.52)
def polys(g):
 d=geo(g)
 if d['type']=='Polygon':return [d['coordinates']]
 if d['type']=='MultiPolygon':return d['coordinates']
 raise ValueError(d['type'])
def variants():
 for name,g,inks,colors,pin in designs():
  assert len(polys(g))==1,name
  remaining=g;layers=[]
  for ii,ink in enumerate(inks):
   if name in ("beret","sailor") and not (name=="sailor" and ii==1):ink=buf(ink,.104)
   layers.append(buf(clip(remaining,ink),0))
   remaining=buf(sub(remaining,ink),0)
  yield name,g,[remaining]+layers,colors.split(),pin
if __name__=='__main__':
 svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="850" viewBox="0 0 160 85"><rect width="160" height="85" fill="#fff9ee"/>']
 for i,(name,g,parts,colors,pin) in enumerate(variants()):
  print(name,len(polys(g)[0]),[len(polys(p)) for p in parts])
  svg.append(f'<g transform="translate({20+i%4*40} {22+i//4*42}) scale(1 -1)">')
  for p,col in zip(parts,colors):
   d=' '.join('M'+' '.join('%.4f,%.4f'%tuple(pt) for pt in ring)+'Z' for obj in polys(p) for ring in obj)
   svg.append(f'<path fill="#{col}" fill-rule="evenodd" d="{d}"/>')
  svg.append('</g>')
 open('view.svg','w').write(''.join(svg)+'</svg>')
