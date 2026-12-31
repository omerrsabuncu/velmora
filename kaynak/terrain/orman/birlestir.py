from PIL import Image,ImageFilter
S=200;o=Image.new('RGBA',(S*15,S*8))
for d in range(8):
    for j in range(15):
        a=Image.open('/tmp/glb/o_%d_%02d.png'%(d,j)).convert('RGBa').resize((S,S),Image.LANCZOS).convert('RGBA');al=a.getchannel('A');r,g,b_,_=a.split();a=Image.merge('RGBA',(r.point(lambda v:min(255,int(v*1.12))),g.point(lambda v:int(v*.66)),b_.point(lambda v:int(v*.56)),al));a=a.filter(ImageFilter.UnsharpMask(.8,60,1));a.putalpha(al);o.paste(a,(j*S,d*S))
o.save('/home/claude/koru/Velmora/art/koru_orumcek.webp',quality=86,method=6)
b=Image.new('RGB',(1500,800),(48,46,36));b.paste(o.resize((1500,800)),(0,0),o.resize((1500,800)));b.save('/tmp/glb/hep.png')
