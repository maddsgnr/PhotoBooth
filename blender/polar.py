from lib import *
INT='inter-cyrillic-400-normal.ttf'
s=reset();world('#14100e','#fff3e4',.6,1.4,1.7)
cream=grain(mat('cr','#efe5cf',.42,coat=.15,coatr=.3),900,.0006,.4);blk=grain(mat('blk','#0d0c0c',.45,coat=.2),900,.0008,.5);gl=mat('gl','#08080a',.05,coat=1,coatr=.02);chrome=mat('chrome','#ececec',.08,1);red=mat('red','#c8121c',.2,coat=1,coatr=.05);dark=mat('d','#020202',1);ink=mat('i','#7a0b12',.6)
q=quad(12,12,tiled('dots',D+'r/dots.png',44),0,1.0,0)
Z=.62
# корпус: нижний блок + верх
rbox(1.34,.52,.95,.1,cream,0,.1,Z-.36,.035,seg=8);rbox(1.26,.98,.8,.17,cream,0,.18,Z+.12,.05,seg=8)
rbox(1.265,.27,.82,.1,blk,0,.165,Z+.475,.04,seg=8)
rbox(.5,.17,.06,.03,mat('fl','#f4f6fb',.12,em=.25,emc='#ffffff',coat=1,coatr=.02),-.3,-.24,Z+.475,.012)
for i in range(11):box(.006,.004,.14,chrome,-.51+i*.042,-.243,Z+.475)
rbox(.2,.15,.05,.03,gl,.4,-.24,Z+.475,.01);rbox(.14,.095,.02,.02,mat('vf','#1a2238',.02,coat=1),.4,-.27,Z+.475,.004)
# объектив
cyl(.405,.1,blk,0,-.25,Z+.02,bev=.03);lens(.30,0,-.3,Z+.02,chrome,mat('lb','#050505',.35))
cyl(.075,.07,chrome,.5,-.25,Z-.02,bev=.015);cyl(.058,.09,red,.5,-.27,Z-.02,bev=.02)
cyl(.03,.02,mat('led','#ffb000',.3,em=2,emc='#ff9a00'),-.5,-.235,Z-.02,bev=.006)
# щель
rbox(1.06,.075,.03,.03,blk,0,-.385,Z-.5,.008);box(.96,.03,.026,dark,0,-.397,Z-.5)
text('МОМЕНТАЛЬНАЯ',INT,.05,ink,-.42,.0985,Z-.355,.0004,track=.95)
for i in range(6):box(.02,.01,.05,mat('v','#c9bda4',.6),.38+i*.03,.097,Z-.355,.004)
area((-2,-3,3),(0,0,.4),1.6,1.6,95,'#fff2e0');area((2.2,-2.4,.6),(0,0,.4),.3,2.2,30,'#ffe6d2');area((0,-2.6,-2.4),(0,0,0),2,.6,14,'#ffffff')
c=cam((0,-8,.35),(0,0,0),36*8/1.7);c.location.z=0;aim(c,(0,-8,.0),(0,0,0))
print('SLOT',project((-.44,-.4,Z-.5)),project((.44,-.4,Z-.5)),'LENS',project((-.21,-.35,Z+.02)),project((.21,-.35,Z+.02)),flush=True)
render(*(('polar_t',360,640,24) if 'test' in sys.argv else ('polar',864,1536,48)))
