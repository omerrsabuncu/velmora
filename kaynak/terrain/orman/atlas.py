import json
from PIL import Image,ImageFilter,ImageEnhance
K='/home/claude/koru/Velmora/'
N=['ladin%d'%i for i in range(6)]+['kadim%d'%i for i in range(9)]+'agkapi kozaagaci yumurta in_ devrik iskelet kervan kutuk mantar dikilitas kamp kokkemer kuyu duvar tas0 tas1 tas2 tas3'.split()
S,G,C=448,4,7;R=-(-len(N)//C);o=Image.new('RGBA',(C*(S+G)+G,R*(S+G)+G));J={}
for i,n in enumerate(N):
    a=Image.open('out/%s.png'%n).convert('RGBA');j=json.load(open('out/%s.json'%n));bb=a.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox();W=a.width
    r=a.convert('RGBa').resize((S,S),Image.LANCZOS).convert('RGBA');al=r.getchannel('A');r=ImageEnhance.Brightness(r.filter(ImageFilter.UnsharpMask(1,60,1))).enhance(1.16 if n[:5] in('ladin','kadim') else 1.05);r=ImageEnhance.Color(r).enhance(.62 if n[:5]in('ladin','kadim') else .8);r=ImageEnhance.Brightness(r).enhance({'yumurta':.72}.get(n,.94 if n[:5]in('ladin','kadim') else 1));r.putalpha(al)
    x,y=G+i%C*(S+G),G+i//C*(S+G);o.paste(r,(x,y));J[n]=['koru_orman',x,y,S,S,round(j['root'][0],5),round(j['root'][1],5),round((bb[2]-bb[0])/W,5),round((j['root'][1]*W-bb[1])/W,5)]
o.save(K+'art/koru_orman.webp',quality=86,method=6);json.dump(J,open('yer.json','w'));print(o.size)
