# Koru'ya eklenen tek tek parçalar → art/koru_ek.webp. Yeni parça gerekirse N'ye ekle.
import json,re
from PIL import Image,ImageFilter,ImageEnhance
K='/home/claude/koru/Velmora/';N='agkapi kozaagaci yumurta in_ devrik iskelet kervan kutuk mantar dikilitas kamp kuyu duvar mezarlar acikmezar lahit turbe sutunlar dikili kemikyigin parmaklik fenerli yikikkule'.split()+['tas%d'%i for i in range(7)]+['buz%d'%i for i in range(5)]+['koz%d'%i for i in range(5)];S,G,C=400,4,8;o=Image.new('RGBA',(C*(S+G)+G,-(-len(N)//C)*(S+G)+G));J={}
for i,n in enumerate(N):
    a=Image.open('/home/claude/koru/orman/out/%s.png'%n).convert('RGBA');j=json.load(open('/home/claude/koru/orman/out/%s.json'%n));bb=a.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox();W=a.width
    r=a.convert('RGBa').resize((S,S),Image.LANCZOS).convert('RGBA');al=r.getchannel('A');r=ImageEnhance.Color(r.filter(ImageFilter.UnsharpMask(1,60,1))).enhance(.85);r=ImageEnhance.Brightness(r).enhance(.82 if n[:3]=='buz' or n in('yumurta','turbe','dikili','sutunlar','lahit','yikikkule','parmaklik','mezarlar','acikmezar') else 1.08);r.putalpha(al);x=G+i%C*(S+G);y=G+i//C*(S+G);o.paste(r,(x,y))
    J[n]=['koru_ek',x,y,S,S,round(j['root'][0],5),round(j['root'][1],5),round((bb[2]-bb[0])/W,5),round((j['root'][1]*W-bb[1])/W,5)]
o.save(K+'art/koru_ek.webp',quality=90,method=6)
p=K+'koru.js';s=open(p).read()
if '/*EK*/' not in s:
    def r(a,b):
        global s
        assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b)
    r("  const {coords,drift}=atlas,","  /*EK*/{}/*SON*/\n  const {coords,drift}=atlas,")
    r("'koru_cark','koru_orumcek']","'koru_cark','koru_orumcek','koru_ek']")
    r("(x===4890||x===6835?'cocoons':'snare')","(x===4890||x===6835?'kozaagaci':'agkapi')")
    r("[3,'snare',4090,2694,161,1]","[3,'agkapi',4090,2694,190,1]");r("[3,'cocoons',5390,3005,176]","[3,'kozaagaci',5390,3005,190]")
    r("cocoons:.808,","kozaagaci:.95,agkapi:1.02,")
s=re.sub(r"/\*EK\*/.*?/\*SON\*/",lambda m:"/*EK*/Object.assign(atlas.coords,"+json.dumps(J,separators=(',',':'))+")/*SON*/",s,flags=re.S);open(p,'w').write(s)
