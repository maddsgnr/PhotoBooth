from lib import *
import os
s=reset();s.view_settings.exposure=.25;world('#171310','#fff2e4',.55,1.4,4)
from PIL import Image,ImageOps,ImageFilter
def bw(src,box,out,size=(420,300)):
    im=Image.open(D+'r/'+src);
    if im.mode=='RGBA':b=Image.new('RGB',im.size,'#cfc7bb');b.paste(im,(0,0),im);im=b
    w,h=im.size;im=im.convert('RGB').crop(tuple(int(b*(w if i%2==0 else h)) for i,b in enumerate(box)));im=ImageOps.autocontrast(ImageOps.fit(im,size).convert('L'),cutoff=1);im=ImageOps.colorize(im,'#1c1512','#f3eadb')
    W,H=size;f=Image.new('RGB',(W+44,H+44),'#f7f1e4');f.paste(im,(22,22));f.save(D+'r/'+out)
bw('hero.png',(.02,.17,.98,.6),'p1.png');bw('polar.png',(.05,.05,.95,.5),'p2.png',(320,320));bw('comp_front.png',(0,.33,1,.67),'p3.png');bw('st_cherry.png',(0,0,1,1),'p4.png',(300,300));bw('hero.png',(.55,.3,.98,.95),'p5.png',(280,400));bw('st_disco.png',(0,0,1,1),'p6.png',(300,300))
plaster=mat('pl','#a7a39b',.9);t=plaster.node_tree;n=nd(plaster,'ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.2;n.inputs['Detail'].default_value=9;r=nd(plaster,'ShaderNodeValToRGB');r.color_ramp.elements[0].color=srgb('#8b8780');r.color_ramp.elements[1].color=srgb('#bdb9b0');r.color_ramp.elements[0].position=.35;r.color_ramp.elements[1].position=.68
t.links.new(n.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],t.nodes['Principled BSDF'].inputs[0]);bp=nd(plaster,'ShaderNodeBump');bp.inputs['Distance'].default_value=.02;bp.inputs['Strength'].default_value=.4;t.links.new(n.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],t.nodes['Principled BSDF'].inputs['Normal'])
quad(8,8,plaster,0,.1,0)
page=grain(mat('page','#7a0d18',.75,sheen=.15),700,.0008,.5);cloth=grain(mat('cloth','#6a0913',.8,sheen=.4),420,.002,.8);cream=mat('cr','#efe6d3',.8);chrome=mat('chrome','#e6d3a0',.18,1)
PW,PH=1.26,1.86;X=.04
def phot(f,w,h,x,z,a,y=-.012):
    q=quad(w,h,imgmat(f,D+'r/'+f,.35,coat=.4,coatr=.15),x,y,z);q.rotation_euler=(0,math.radians(a),0);m=q.modifiers.new('s','SOLIDIFY');m.thickness=.006;return q
mode=sys.argv[1]
rbox(PW+.05,PH+.05,.05,.02,cloth,X,.02,0,.006)
if mode=='open':
    rbox(PW+.05,PH+.05,.05,.02,cloth,X-PW-.09,.02,0,.006);rbox(PW,PH,.03,.008,page,X-PW-.07,-.005,0,.002)
    for i in range(5):rbox(PW-.004*i,PH-.004*i,.004,.008,cream if i%2 else page,X+.004*i,.016-.004*i,0,.0005)
    rbox(PW,PH,.004,.008,page,X,-.004,0,.0008)
    phot('p1.png',.50,.37,X-.37,.27,-7);phot('p2.png',.40,.40,X+.40,.335,6);phot('p3.png',.5,.37,X+.33,-.70,-5,-.014);phot('p5.png',.34,.47,X-.42,-.60,6,-.013);L=X-PW-.07;phot('p4.png',.42,.42,L-.28,.42,5,-.03);phot('p6.png',.36,.36,L+.3,-.05,-6,-.03);phot('p2.png',.46,.46,L-.22,-.45,-4,-.031)
else:
    rbox(PW+.05,PH+.05,.03,.02,cloth,X,-.02,0,.008);box(.012,.004,PH+.03,mat('gr','#3d050b',.9),X-PW/2+.09,-.0205,0)
    rbox(.62,.3,.004,.01,cream,X+.03,-.024,.32,.0012)
    for z in(-.6,.6):rbox(.07,.07,.01,.012,chrome,X+PW/2-.0,-.028,z,.003)
area((-2.2,-3,2.6),(0,0,0),1.2,1.2,120,'#fff1dd');area((2.4,-2,-.6),(0,0,0),.5,2,16,'#ffe6d2')
c=cam((0,-8,0),(0,0,0),36*8/1.5);print('PAGE',project((X-PW/2,0,PH/2)),project((X+PW/2,0,-PH/2)),flush=True)
render('album_'+mode,864,1536,48)
