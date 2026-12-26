from lib import *
DELA='dela-gothic-one-cyrillic-400-normal.ttf'
def build():
    s=reset();s.view_settings.exposure=.1;world('#1d1917','#fff6ec',.8,1.7,1.0)
    steel=brushed('steel','#cbc8c3',.2,(1,1,90),smudge=.05,band=(.5,.5,2.6),bs=3.4);chrome=mat('chrome','#e9e9ea',.07,1);alu=mat('alu','#cfcfcf',.22,1);dark=mat('dark','#080707',.6)
    wall=grain(mat('wall','#b3121a',.55,spec=.3),60,.002,.25);floor=mat('floor','#3c0a0d',.16,coat=.4);inner=mat('inner','#d6d0c4',.7);cream=mat('cream','#f3ecdd',.4,coat=.3)
    vel=mat('velvet','#7d0710',.85,sheen=.9,sheenr=.35,sheenc='#ff5a5a');grain(vel,900,.0006,.35)
    lampm=mat('lamp','#ffffff',.5,em=9,emc='#fff0d8')
    box(30,.1,8,wall,0,.52,3.9);box(30,8,.1,floor,0,-3.4,-.05);box(30,.03,.12,mat('pl','#5c080d',.4),0,.46,.06)
    W,H,Dp=1.56,1.96,.84;F=-Dp/2  # перед корпуса y=F
    # оболочка
    box(W,.02,H,steel,0,Dp/2-.01,H/2+.05);box(.02,Dp,H,steel,-W/2+.01,0,H/2+.05);box(.02,Dp,H,steel,W/2-.01,0,H/2+.05)
    box(W+.05,Dp+.05,.05,alu,0,0,H+.075,.008);box(W+.05,Dp+.05,.05,alu,0,0,.025,.006)
    L0,L1,R0=-W/2,.03,.56
    # левая панель с вырезом под кармашек
    cx,cz=-.375,.86;pw,ph=.135,.30
    rx=[(L0,.05),(L1,.05),(L1,H+.05),(L0,H+.05)][::1];hole=[(cx-pw/2,cz-ph/2),(cx+pw/2,cz-ph/2),(cx+pw/2,cz+ph/2),(cx-pw/2,cz+ph/2)]
    extr(rx,[hole],.02,steel,0,F+.01,0,.0015,2)
    box(W/2-R0,.02,H,steel,(W/2+R0)/2,F+.01,H/2+.05,.0015)
    for x in(L0+.012,L1,R0,W/2-.012):box(.024,.03,H,chrome,x,F-.006,H/2+.05,.006)
    box(R0-L1,.03,.03,chrome,(R0+L1)/2,F-.004,H+.03,.006)
    # кармашек
    extr(rrpts(pw+.055,ph+.055,.012,8,cx,cz),[rrpts(pw,ph,.006,6,cx,cz)],.016,chrome,0,F-.007,0,.005,5)
    box(pw+.02,.002,ph+.02,brushed('st2','#a9a39a',.35,(90,1,1)),cx,F+.07,cz)
    for sx in(-1,1):box(.004,.08,ph,alu,cx+sx*(pw/2+.003),F+.035,cz)
    box(pw,.08,.004,alu,cx,F+.035,cz-ph/2-.001);box(pw,.08,.004,dark,cx,F+.035,cz+ph/2)
    for sx in(-1,1):
        for sz in(-1,1):cyl(.005,.004,alu,cx+sx*(pw/2+.0145),F-.016,cz+sz*(ph/2+.0145),bev=.0015,seg=24)
    # лайтбокс
    P=(cx-.0,1.6);rbox(.62,.45,.05,.05,chrome,P[0],F-.02,P[1],.012,[rrpts(.565,.395,.03)]);quad(.57,.4,imgmat('poster',D+'r/poster.png',.35,.55,coat=1,coatr=.03),P[0],F-.028,P[1])
    # внутри
    box(.02,Dp-.05,H,inner,L1+.01,0,H/2+.05);box(R0-L1+.2,.01,H,inner,.35,Dp/2-.03,H/2+.05);box(.01,Dp-.05,H,inner,W/2-.03,0,H/2+.05);box(W/2,Dp,.01,mat('fl2','#3b3632',.5),.38,0,.056);box(W/2-.05,Dp-.04,.01,inner,.38,0,H+.02)
    box(.32,.2,.012,lampm,.32,.05,H+.005)
    area((.32,0,H-.03),(.32,.05,0),.4,.3,7,'#fff0dc')
    # табурет
    cyl(.17,.045,cream,.36,.1,.57,'Z',.015);cyl(.172,.014,chrome,.36,.1,.543,'Z',.004);cyl(.026,.42,chrome,.36,.1,.33,'Z');cyl(.05,.06,dark,.36,.1,.5,'Z',.006);lathe([(.0,.07),(.03,.07),(.05,.045),(.14,.022),(.15,.0)],chrome,.36,.1,.06,'Z')
    # штора
    curtain(.36,1.13,7,.026,vel,.205,F-.03,1.93,3)
    cyl(.011,R0-L1+.04,chrome,(R0+L1)/2,F-.03,1.945,'X')
    for x in(L1-.02,R0+.02):cyl(.02,.02,chrome,x,F-.03,1.945,'X',.005)
    for i in range(8):
        lathe([(.013,-.002),(.019,-.002),(.019,.002),(.013,.002),(.013,-.002)],chrome,.215+i*.048,F-.03,1.945,'Y',32)
    # вывеска
    z=H+.33;rbox(1.06,.33,.16,.02,cream,0,F+.14,z,.01);rbox(.99,.26,.02,.012,mat('sg','#120d0c',.25,coat=1,coatr=.05),0,F+.058,z,.004)
    text('ФОТО',DELA,.285,mat('ltr','#fff3dd',.4,em=1.3,emc='#ffe9c4'),0,F+.046,z+.003,.006,track=1.12)
    for x in(-.3,.3):cyl(.018,.12,chrome,x,F+.14,H+.13,'Z')
    # свет
    area((-2.2,-4,3.6),(0,0,1.1),1.6,2.6,150,'#fff3e2');area((2.6,-3,1.8),(0,0,1),.5,2.6,38,'#ffe6d0');area((0,-2.2,4.4),(0,.3,1.6),3,.8,45,'#ffffff')
    return s,dict(F=F,cx=cx,cz=cz,curt=(.385,F-.05,1.35))

if __name__=='__main__':
    s,k=build();c=cam((0,-7.4,1.45),(0,0,1.36),50);LN=36*(7.4+k['F'])/1.95;c.data.lens=LN;m=sys.argv[1]
    if m=='test':render('booth_test',360,640,24)
    if m=='hero':
        c.data.lens=36*(7.4+k['F'])/1.95;render('hero',864,1536,48)
        print('POCKET',project((k['cx'],k['F'],k['cz'])))
    if m=='home':
        c.data.shift_x=-.2;render('home',864,1536,48)
    if m=='seq':
        N=20;tx,ty,tz=k['curt']
        for i in range(int(sys.argv[2]),int(sys.argv[3])+1):
            t=i/N;w=1.95*(0.27/1.95)**t;d=LN*w/36;e=(1.95-w)/(1.95-.27)
            x=tx*e;z=1.36+(tz-1.36)*e;aim(c,(x,k['F']-d+(-.05)*e,z+.09*(1-e)),(x,k['F'],z));render(f'seq{i:02d}',504,896,20)
