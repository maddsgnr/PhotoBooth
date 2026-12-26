import sys
src,name,px,py,k=sys.argv[1],sys.argv[2],float(sys.argv[3])/100,float(sys.argv[4])/100,float(sys.argv[5])
code=open(src).read()
cut="render(*((" if src=='polar.py' else "if 'test' in sys.argv"
code=code[:code.index(cut)]
sys.argv=['x'];exec(code)
if src=='compact.py':pose(0)
c.data.lens*=k;c.data.shift_x=(px-.5)*k;c.data.shift_y=(.5-py)*16/9*k
render(name,720,1280,40)
