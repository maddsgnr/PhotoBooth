from PIL import Image
import glob,os,re
def go(s,d,q,**k):
    if os.path.exists(s) and(not os.path.exists(d) or os.path.getmtime(d)<os.path.getmtime(s)):Image.open(s).save(d,'WEBP',quality=q,method=5,**k)
for n in 'hero inside slot polar comp_front comp_back album_open album_closed polar_lens comp_lens curtain'.split():go(f'r/{n}.png',f'site/img/{n}.webp',86)
for f in glob.glob('r/seq*.png')+[f for f in glob.glob('r/comp*.png') if re.search(r'comp\d\d\.png',f)]:go(f,f'site/img/{os.path.basename(f)[:-4]}.webp',76)
for f in glob.glob('r/st_*.png'):go(f,f'site/st/{os.path.basename(f)[3:-4]}.webp',90)
