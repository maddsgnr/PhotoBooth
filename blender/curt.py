from lib import *
s=reset();s.view_settings.exposure=.1;world('#0c0a09','#ffe9d2',.5,1.5,2.2)
vel=mat('velvet','#7d0710',.85,sheen=.9,sheenr=.35,sheenc='#ff5a5a');grain(vel,900,.0006,.35)
curtain(3.3,1.75,29,.05,vel,-1.65,0,.87,3)
area((-1.2,-2.4,1.6),(0,0,0),1.2,1.2,34,'#fff3e2');area((1.6,-1.6,.2),(0,0,0),.3,1.6,8,'#ffe6d0')
cam((0,-4,0),(0,0,0),36*4/.9);render('curtain',648,1152,40,True)
