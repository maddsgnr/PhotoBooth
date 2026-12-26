import cv2,numpy as np,potrace,glob
U='/mnt/user-data/uploads/'
def lab(im):return cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32)
def hx(h):return lab(np.uint8([[[int(h[i:i+2],16) for i in(5,3,1)]]]))[0,0]
def go(name,f,crop,cols,layers,blur=1.4,turd=60,up=2,opn={}):
    """cols: цвета рисунка, каждый пиксель относится к ближайшему. layers: какие номера цветов идут в какой слой"""
    im=cv2.imread(glob.glob(U+f+'*')[0]);x0,y0,x1,y1=crop;im=im[y0:y1,x0:x1];h,w=im.shape[:2]
    im=cv2.resize(im,None,fx=up,fy=up,interpolation=cv2.INTER_CUBIC);im=cv2.GaussianBlur(cv2.medianBlur(im,5),(0,0),blur*up);L=lab(im)
    k=np.argmin(np.stack([((L-hx(c))**2*np.array([.6,1,1],np.float32)).sum(-1) for c in cols]),0)
    for s,ids in layers.items():
        m=np.isin(k,ids);
        if opn.get(s):m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(opn[s]*up+1,)*2))>0
        p=potrace.Bitmap(~m).trace(turdsize=turd*up*up,alphamax=1.1,opttolerance=.5);q=lambda v:f'{v.x/up:.1f} {v.y/up:.1f}';d=''
        for c in p:
            d+='M'+q(c.start_point)
            for g in c.segments:d+=('L'+q(g.c)+'L'+q(g.end_point)) if g.is_corner else 'C'+q(g.c1)+' '+q(g.c2)+' '+q(g.end_point)
            d+='Z'
        open(f'site/pat/{name}{s}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><path fill-rule="evenodd" d="{d}"/></svg>');print(name+s,w,h,len(d)//1024,'KB',len(p))
A={'':[1]}
go('sparkle','82bc4aa1',(0,0,270,270),['#f1accb','#ff3b38'],A,.5,4,4)
go('cow','99530a0f',(0,60,880,1640),['#e9e4e1','#52331f'],A)
go('leopard','2a248e1e',(0,0,736,1308),['#feffe6','#52301c'],A)
go('zebra','7ba28993',(0,125,1080,1920),['#e9e3d6','#40221a','#f3a3b2'],{'':[1,2],'_2':[2]},2.2,200,opn={'':7,'_2':9})
go('leosoft','5883c2e5',(0,125,1080,1920),['#fef5e4','#eddecb'],A,1.6)
go('flame','3339d362',(0,125,1080,1920),['#d9d5ca','#232322'],A,1.8,200)
go('dots','8555afeb',(0,0,1080,1920),['#94b5ec','#df3324'],A,1.4,200)
go('stripes','ee6979f7',(14,125,1066,1920),['#f9f2e8','#bcdaf7','#c0402f'],{'':[1],'_2':[2]},1.6,250,opn={'':12})
go('daisy','83f84b62',(89,167,267,475),['#131313','#e5d6b4'],A,.5,4,4)
