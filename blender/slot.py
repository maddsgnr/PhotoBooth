from lib import *
DELA='dela-gothic-one-cyrillic-400-normal.ttf';INT='inter-cyrillic-400-normal.ttf'
s=reset();world('#0b0908','#fff2e2',.6,1.5,7.7)
steel=brushed('steel','#cbc8c3',.2,(1,1,90),smudge=.05);back=brushed('back','#8f877c',.38,(80,1,1),smudge=.1);chrome=mat('chrome','#eeeeee',.06,1);dark=mat('d','#050404',.8);ink=mat('ink','#17110f',.6)
redp=grain(mat('redp','#b8121a',.36,coat=.35,coatr=.25),500,.0004,.5)
# единицы: 1 = 10 см. кадр 1.35 x 2.4
PW,PH,CZ=.72,1.78,-.16
extr(rrpts(4,4,.01),[rrpts(PW,PH,.02,8,0,CZ)],.03,redp,0,.015,0,.001,2)
extr(rrpts(PW+.2,PH+.2,.035,10,0,CZ),[rrpts(PW,PH,.02,8,0,CZ)],.05,chrome,0,-.022,0,.02,8)
extr(rrpts(PW+.03,PH+.03,.022,8,0,CZ),[rrpts(PW-.012,PH-.012,.018,8,0,CZ)],.012,chrome,0,-.012,0,.004,4)
box(PW+.1,.02,PH+.1,back,0,.42,CZ)
for sx in(-1,1):box(.02,.42,PH+.04,back,sx*(PW/2+.012),.21,CZ)
box(PW+.04,.42,.02,brushed('sh','#bdb7ad',.26,(1,90,1)),0,.21,CZ-PH/2-.01);box(PW+.04,.42,.02,dark,0,.21,CZ+PH/2+.01)
# табличка
box(.92,.012,.27,steel,0,-.006,.945,.004)
text('ВАШИ ФОТО ЗДЕСЬ',INT,.079,ink,0,-.0125,.985,.0005,track=.95)
extr([(-.03,.075),(.03,.075),(.03,.02),(.07,.02),(0,-.045),(-.07,.02),(-.03,.02)],[],.001,ink,0,-.0125,.878,0)
for sx in(-1,1):cyl(.013,.01,chrome,sx*.425,-.013,.945,bev=.004,seg=32)
area((-1.6,-3,2.6),(0,0,0),1.2,1.6,60,'#fff1de');area((1.9,-2.2,.4),(0,0,0),.25,2.4,24,'#ffe0c4');area((0,-1.6,3),(0,0,-.4),1.6,.5,26);area((0,-1.5,-2.2),(0,0,-.5),1.4,.4,8,'#ffcfa8')
c=cam((0,-7,0),(0,0,0),36*7/1.35)
print('OPEN',project((-PW/2,-.02,CZ+PH/2)),project((PW/2,-.02,CZ-PH/2)),'SHELF',project((0,.2,CZ-PH/2)),flush=True)
if 'test' in sys.argv:render('slot_t',360,640,24)
else:render('slot',864,1536,48)
