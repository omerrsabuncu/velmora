# Tutuşturma ve Alev Sütunu simgeleri → art/alevsimge.webp (2 kare). Oyunun kendi alev dokusu ve yaratık çizimlerinden kurulur.
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
import math
S=256
fx=Image.open('art/fxfire.webp').convert('RGBA')
tongue=lambda n,r:fx.crop((n*96,r*144,n*96+96,r*144+144))
puff=lambda n,k:fx.crop((n%9*170,288+k*340+n//9*170,n%9*170+170,288+k*340+n//9*170+170))
def base(c):
    im=Image.new('RGB',(S,S),(7,4,3));g=Image.new('L',(S,S));ImageDraw.Draw(g).ellipse((18,30,238,250),fill=150)
    return Image.composite(Image.new('RGB',(S,S),c),im,g.filter(ImageFilter.GaussianBlur(34))).convert('RGBA')
def put(im,t,x,y,w,h,a=0):
    t=t.resize((w,h),Image.LANCZOS)
    if a:t=t.rotate(a,expand=True,resample=Image.BICUBIC)
    im.alpha_composite(t,(max(0,int(x-t.width/2)),max(0,int(y-t.height))))
def glow(im,x,y,r,c):
    l=Image.new('RGB',(S,S));ImageDraw.Draw(l).ellipse((x-r,y-r,x+r,y+r),fill=c);return ImageChops.add(im.convert('RGB'),l.filter(ImageFilter.GaussianBlur(r*.5))).convert('RGBA')
# Tutuşturma: içinden alev alan karaltı
a=base((96,26,8));pack=Image.open('art/pack0.webp').convert('RGBA');c=pack.width//4
for j,(x,w,h) in enumerate([(70,120,190),(186,120,196),(128,150,240)]):put(a,tongue(j*5,j%2),x,236,w,h)
m=pack.crop((2*c,2*c,3*c,3*c)).resize((206,206),Image.LANCZOS);dark=Image.new('RGBA',m.size,(24,9,6,255));dark.putalpha(m.getchannel('A'));a.alpha_composite(dark,(26,42))
hot=ImageEnhance.Brightness(m).enhance(.55);hot.putalpha(m.getchannel('A').point(lambda v:int(v*.45)));a.alpha_composite(hot,(26,42))
a=glow(a,128,140,34,(255,150,40));a=glow(a,128,140,15,(255,240,190))
for j,(x,y,w,h) in enumerate([(84,240,70,110),(172,242,74,120),(128,170,60,110),(128,248,84,96)]):put(a,tongue(j*4+2,(j+1)%2),x,y,w,h)
# Alev Sütunu
b=base((120,34,8));d=ImageDraw.Draw(b)
for r in range(3):d.ellipse((34+r*6,196+r*4,222-r*6,246-r*4),outline=(255,150-30*r,50,255),width=3)
for l in range(9):
    y=232-l*24;w=int(118-26*math.sin(l*.9)-l*3)
    put(b,tongue((l*5)%16,l%2),128+16*math.sin(l*1.7),y,w,130)
g=Image.new('RGB',(S,S));ImageDraw.Draw(g).rounded_rectangle((106,-20,150,226),22,fill=(255,214,140));b=ImageChops.add(b.convert('RGB'),g.filter(ImageFilter.GaussianBlur(12))).convert('RGBA')
put(b,puff(5,0),128,262,190,120)
for j in range(4):put(b,tongue(j*3+1,j%2),46+j*55,250,60,84)
o=Image.new('RGB',(S*2,S));o.paste(a.convert('RGB'),(0,0));o.paste(b.convert('RGB'),(S,0));o.save('art/alevsimge.webp',quality=88)
o.save('/tmp/icon.png')
