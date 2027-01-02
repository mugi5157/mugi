import sys,glob
from PIL import Image
fs=sys.argv[3:] or sorted(glob.glob('st/*.jpg'));c=int(sys.argv[2]);w=int(1500/c);h=w*16//9
s=Image.new('RGB',(w*c,h*(-(-len(fs)//c))))
for i,f in enumerate(fs): s.paste(Image.open(f).resize((w-4,h-4)),((i%c)*w,(i//c)*h))
s.save(sys.argv[1],quality=88)
