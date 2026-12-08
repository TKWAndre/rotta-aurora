from PIL import Image, ImageDraw, ImageFilter
import math, random
S=1024
im=Image.new('RGB',(S,S))
d=ImageDraw.Draw(im)
top=(10,14,40); mid=(60,40,110); bot=(255,150,110)
for y in range(S):
    t=y/S
    if t<.6: a,b,k=top,mid,t/.6
    else: a,b,k=mid,bot,(t-.6)/.4
    d.line([(0,y),(S,y)],fill=tuple(int(a[i]+(b[i]-a[i])*k) for i in range(3)))
random.seed(3)
for _ in range(160):
    x,y=random.random()*S,random.random()*S*.55; r=random.random()*2.5+.5
    d.ellipse([x-r,y-r,x+r,y+r],fill=(255,255,240))
glow=Image.new('RGBA',(S,S),(0,0,0,0)); g=ImageDraw.Draw(glow)
cx,cy=S//2,int(S*.80)
for r in range(520,0,-8):
    a=int(140*(1-r/520)**2)
    g.ellipse([cx-r,cy-r,cx+r,cy+r],fill=(255,210,140,a))
g.ellipse([cx-150,cy-150,cx+150,cy+150],fill=(255,240,200,255))
im.paste(glow,(0,0),glow)
d=ImageDraw.Draw(im)
# clouds band
cl=Image.new('RGBA',(S,S),(0,0,0,0)); c=ImageDraw.Draw(cl)
for i in range(14):
    x=random.random()*S; y=S*.8+random.random()*S*.15; r=80+random.random()*120
    c.ellipse([x-r*1.6,y-r*.5,x+r*1.6,y+r*.5],fill=(40,24,70,235))
cl=cl.filter(ImageFilter.GaussianBlur(6)); im.paste(cl,(0,0),cl)
d=ImageDraw.Draw(im)
# dragonfly-ship silhouette
sx,sy=S//2,int(S*.47)
ink=(12,8,26)
d.polygon([(sx-230,sy+30),(sx+230,sy+30),(sx+170,sy+95),(sx-170,sy+95)],fill=ink)
d.rectangle([sx-8,sy-260,sx+8,sy+30],fill=ink)
d.rectangle([sx+110,sy-180,sx+122,sy+30],fill=ink)
for side in (-1,1):
    d.ellipse([sx+side*20-(0 if side>0 else 300),sy-230,sx+side*20+(300 if side>0 else 0),sy-120],fill=(235,225,255))
    d.ellipse([sx+side*20-(0 if side>0 else 240),sy-120,sx+side*20+(240 if side>0 else 0),sy-30],fill=(205,195,240))
d.ellipse([sx+190,sy+20,sx+260,sy+60],fill=(255,210,120))
im=im.resize((S,S))
for n in (180,192,512):
    im.resize((n,n),Image.LANCZOS).save(f'icons/icon-{n}.png')
print('ok')
