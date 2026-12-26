from PIL import Image,ImageDraw,ImageFont,ImageFilter
import random
R=random.Random(4)
def F(n,s):return ImageFont.truetype(f'fonts/{n}-cyrillic-400-normal.ttf',s)
def FL(n,s):return ImageFont.truetype(f'fonts/{n}-latin-400-normal.ttf',s)
def head(w,h,n,pose):
    im=Image.new('L',(w*2,h*2),R.randint(165,205));d=ImageDraw.Draw(im)
    for q in range(n):
        cx=w+(0 if n==1 else(-.42 if q==0 else .42)*w)+R.uniform(-.1,.1)*w;cy=h*(.85+R.uniform(-.1,.1));r=w*.34
        hc=R.choice([20,28,45,70]);d.ellipse((cx-r*1.25,cy-r*1.5,cx+r*1.25,cy+r*(1.2 if R.random()<.5 else 2.3)),fill=hc)
        d.rounded_rectangle((cx-r*2,cy+r*1.6,cx+r*2,cy+r*5),r*.9,fill=R.choice([25,60,225]));d.rectangle((cx-r*.38,cy+r*.7,cx+r*.38,cy+r*1.8),fill=170)
        d.ellipse((cx-r*.85,cy-r,cx+r*.85,cy+r*1.15),fill=218);d.pieslice((cx-r*.95,cy-r*1.2,cx+r*.95,cy+r*.6),180,360,fill=hc)
        for s in(-1,1):d.ellipse((cx+s*r*.36-r*.1,cy+r*.02,cx+s*r*.36+r*.1,cy+r*.18),fill=30)
        d.chord((cx-r*.28,cy+r*.45,cx+r*.28,cy+r*.8),0,180,fill=70)
    return im.resize((w,h)).filter(ImageFilter.GaussianBlur(1.1))
W,H=1400,1000;im=Image.new('RGB',(W,H),'#f1eadc');d=ImageDraw.Draw(im)
d.text((W/2,120),'ФОТОАВТОМАТ',font=F('dela-gothic-one',128),fill='#17120f',anchor='mm')
xs=[60,215,370,890,1045,1200]
for x in xs:
    d.rectangle((x,240,x+135,880),fill='#171310')
    for j in range(4):im.paste(head(115,144,R.choice([1,1,2]),j).convert('RGB'),(x+10,250+j*156))
d.text((700,400),'4',font=FL('dela-gothic-one',300),fill='#b3141c',anchor='mm');d.text((700,600),'КАДРА',font=F('dela-gothic-one',74),fill='#17120f',anchor='mm')
d.text((700,700),'одна полоска',font=F('inter',46),fill='#17120f',anchor='mm');d.text((W/2,940),'задёрните штору и смотрите в объектив',font=F('inter',44),fill='#17120f',anchor='mm')
im.save('r/poster.png')
