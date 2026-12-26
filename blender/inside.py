from lib import *
DELA='dela-gothic-one-cyrillic-400-normal.ttf';INT='inter-cyrillic-400-normal.ttf'
s=reset();world('#0c0a09','#ffe9d2',.5,1.5,2.2)
steel=brushed('steel','#c9c5be',.24,(1,1,90),smudge=.06,band=(.4,.4,1.6),bs=2.35);chrome=mat('chrome','#ececec',.07,1);blk=mat('blk','#0b0a0a',.28,coat=1,coatr=.04);dark=mat('d','#030303',.9)
lampm=mat('lamp','#ffffff',.5,em=5.5,emc='#fff1dd');ink=mat('ink','#17110f',.6);red=mat('red','#c4121b',.18,coat=1,coatr=.03);inner=mat('inner','#cfc6b7',.75)
# кадр: ширина .9, высота 1.6, плоскость панели y=0
box(1.9,.03,1.9,steel,0,.015,0)
vel=mat('velvet','#7d0710',.85,sheen=.9,sheenr=.35,sheenc='#ff5a5a');grain(vel,900,.0006,.35)
for x in(-.93,.93):box(.03,.09,1.9,chrome,x,-.03,0,.01)
for x in(-.69,.69):
    for z in(-.72,-.24,.24,.72):cyl(.009,.006,chrome,x*1.27,-.003,z,bev=.002,seg=32);cyl(.009,.006,chrome,x*.74,-.003,z,bev=.002,seg=32)
curtain(.72,1.9,7,.045,vel,-1.66,-.06,.95,5);curtain(.72,1.9,7,.045,vel,.94,-.06,.95,8)
for x in(-.445,.445):box(.02,.05,1.9,chrome,x,-.01,0,.006)
# экран
SW,SH,SZ=.60,.458,-.0
rbox(SW+.075,SH+.075,.045,.05,chrome,0,-.0225,SZ,.014,[rrpts(SW+.02,SH+.02,.026)]);rbox(SW+.03,SH+.03,.01,.028,blk,0,-.004,SZ,.001)
# объектив
rbox(.30,.2,.03,.03,blk,0,-.015,.42,.008);lathe([(.078,0),(.078,.03),(.07,.04),(.058,.04),(.054,.02),(.045,.012),(.0,.012)],chrome,0,-.028,.42);cyl(.05,.004,dark,0,-.041,.42);lathe([(.047,.0),(.04,.012),(.022,.02),(0,.022)],mat('gl','#0a0d18',.02,coat=1,coatr=.01,spec=1),0,-.042,.42)
cyl(.009,.012,mat('led','#ff2a1c',.3,em=5,emc='#ff2010'),.115,-.034,.47,bev=.003);cyl(.013,.01,chrome,.115,-.031,.47,bev=.003)
# трубки
for sx in(-1,1):
    x=sx*.392
    box(.06,.012,1.0,mat('refl','#e9e4da',.35),x,-.006,.1,.004)
    cyl(.017,.9,lampm,x,-.045,.1,'Z')
    for z in(-.37,.57):cyl(.023,.05,chrome,x,-.045,z,'Z',.006);box(.026,.045,.03,chrome,x,-.022,z,.004)
# надписи и кнопка
text('СМОТРИТЕ В ОБЪЕКТИВ',INT,.036,ink,0,-.001,.595,.0004,track=.97)
text('ПУСК',DELA,.05,ink,0,-.001,-.365,.0004,track=1.05)
cyl(.088,.024,chrome,0,-.012,-.5,bev=.007);cyl(.066,.04,red,0,-.034,-.5,bev=.014)
for x in(-.415,.415):
    for z in(-.72,.72):cyl(.009,.006,chrome,x,-.003,z,bev=.002,seg=32)
area((0,-2.6,1.7),(-1.3,0,0),1,1,26,'#fff0dc');area((0,-2.6,1.7),(1.3,0,0),1,1,26,'#fff0dc');area((0,-2.4,1.9),(0,0,0),2.2,.8,26,'#fff0dc');area((-1.8,-1.6,.2),(0,0,0),.4,2,12,'#ffd9c0');area((1.9,-1.9,-.3),(0,0,0),.3,2,9,'#ff9a90')
c=cam((0,-4,0),(0,0,0),36*4/.9)
print('SCREEN',project((-SW/2,-.01,SZ+SH/2)),project((SW/2,-.01,SZ-SH/2)),'BTN',project((-.088,-.05,-.412)),project((.088,-.05,-.588)),flush=True)
if 'test' in sys.argv:render('inside_t',360,640,24)
else:render('inside',864,1536,48)
