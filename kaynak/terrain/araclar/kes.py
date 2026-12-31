# uc_*.png sayfalarını tek tek objelere keser → art/uc0..N.webp ve terrain/uc.json
# json: ad: [sayfa,x,y,w,h, kökx,köky (0-1), dünyaGenişliği, tür(a ağaç,k kaya,b eşya,s süs), ayakGenişliği(0-1)]
import json,os,sys
from PIL import Image,ImageEnhance
import numpy as np
from scipy import ndimage as n
K='/home/claude/koru/';D=K+'boyama/'
S={
'uc_yel':(1,'yeldegirmeni:300b'),
'uc_mezarlik':(4,'mzcit:197b mzyan:42b mzdirek:62b mzkapi:205b mz1:92b mz2:90b mz3:94b mz4:148b mz5:80b mz6:132b mz7:118b mz8:132b mz9:108b mz10:94b mz11:116b mzfener:100b'),
'uc_agac':(3,'mese:330a hus:250a cam:230a akcaagac:330a karlicam:240a sogut:330a kuruagac:310a yanikagac:240a palmiye:240a'),
'uc_kurt':(3,'kule:190b kurttasi:150b ates:170b odun:170b avcicadir:235b kurkaraba:200b cam2:225a camyasli:320a yosunkaya:200k'),
'uc_kurt_kucuk':(4,'cali:105s egrelti:105s ardic:110s mavicicek:80s kutuk:115b dal:120b mantarlar:85s kozalak:85s tekkaya:120k uctas:90k fenerdirek:75b tabela:85b sandik:75b fici:62b hedef:80b cit:125b'),
'uc_koz':(3,'yanardag:360b cuceocak:320b obsidyen:250b ejder:230b lavkemer:320b maden:230b yanik2:260a yanik3:300a bazalt:270k'),
'uc_koz_kucuk':(4,'lavgol:150s lavkaya:135k bazaltkaya:110k karatas:95k kucukobsid:120b kucukbazalt:125k korkutuk:120b kordal:125b korcali:105s kulot:95s bakirates:85b runtas:105b demirsandik:85b bakirfici:68b cevher:110b ray:140s'),
'uc_col':(3,'tapinak:620b kralbasi:360b dikilitas_:150b colkapi:330b lahit_:250b kervan_:270b palmiyeler:330a akasya:350a kizilkaya:290k'),
'uc_col_kucuk':(4,'kaktus:100b uzunkaktus:90b colcali:105s palmiyecik:120s kumkaya:125k coltas:95k oymatas:135b altinkup:110b yesilates:95b cakal:100b bokbocegi:125b kupler:100b colsandik:110b halilar:110b colcadir:170b colot:95s'),
'uc_kara':(3,'mancinik_:290b dikenli:250b karakule:270b silahlik:230b demirates:135b karakapi:360b dikenagac:290a bezagac:300a sleyt:260k'),
'uc_kara_kucuk':(4,'dikencali:115s kizilot:100s olucali:105s gelincik:85s sleytkaya:125k karataslar:95k surparca:170b gulleler:110b kilic:85b kalkan:95b mizraklar:75b yirtikbayrak:95b silahsandik:85b karafici:66b kafesfener:80b tekerlek:95b'),
'uc_sehir':(3,'cesme_:360b heykel_:185b kuyu_:165b tezgah:255b kulube:330b demirci_:340b tasbank:180b bosagac:240b egreltikaya:190k'),
'uc_avlu_b':(3,'porsuk2:320a yosunagac:310a yasheykel:140b sovalyelahit:250b ucmezar:220b mezararaba:190b mezarkulube:310b acikmezar:240b avlukaya:200k'),
'uc_avlu_k':(4,'mezar1:85b mezar2:78b mezar3:84b mezar4:120b demircit:145b mavifener:72b mumlar:90b vazo:72b avlubank:120b kova:62b solgun:55s avluodun:100b avlucali:110s avluegrelti:105s avluot:95s solukmantar:75s'),
'uc_orumcek_b':(3,'agliagac:310a kozaagac:290a kovukagac:310a agliaraba:300b yumurtayuva:250b aglikutuk:240b cam3:240a aglikaya:220k aglikok:230b'),
'uc_orumcek_k':(4,'yumurta:110b koza:70b agsirik:140b agkutuk:110b agsandik:85b agfici:72b agcanta:72b sonmusates:100b mavimantar:90b kahvemantar:85s orumkaya:110k agtabela:85b orumcali:115s orumegrelti:105s orumot:100s orumdal:110s'),
'uc_kehribar_b':(3,'kizilakca:340a altinhus:250a kizilmese:330a kehribarkaya:290b kehribararaba:200b madenciev:340b yontmatezgah:230b samanyigin:230b yaprakkaya:220k'),
'uc_kehribar_k':(4,'kehribar1:105b kehribarsandik:88b elmasepeti:74b kabaklar:98b kehfici:72b kazma:98b kehfener:80b kehtabela:84b yaprakyigin:115s baltakutuk:105b kehodun:112b kehmantar:85s turuncucali:115s altinot:105s kizilegrelti:105s kehkaya:105k'),
'uc_sis_b':(3,'sogut2:330a bataklikservi:320a kizilagac:290a cadikulube:360b kazan:150b kayik:220b kurutma:200b mantarkutuk:230b sazkaya:200k'),
'uc_sis_k':(4,'otkupu:78b iksirmasa:118b baliksepet:76b baliktuzak:105b yesilfener:85b yosunfici:74b halatdirek:68b kavanozsandik:92b yesilmantar:88b nilufer:105s saz:105s yosunkutuk:105b karasaz:108s genisyaprak:92s siscali:105s sistas:105k'),
'uc_kar_b':(3,'karcam1:250a buzagac:290a karcam2:240a karkule:320b buzkristal:210b kurkcadir:270b kizak:230b runtasi:160b karkaya:210k'),
'uc_kar_k':(4,'buz1:105b buz2:90b kartas:110k karyigin:105k karates:118b karodun:108b karsandik:88b karfici:72b karfener:80b kartabela:82b karraket:110b postlar:130b karcali:108s karot:98s karkuru:108s kartumsek:108s'),
'uc_kopru_b':(3,'mese2:340a ihlamur:270a yabanelma:300a balikciev:340b iskeletekne:330b agkurutma:210b cobanaraba:250b duyuru:180b derekaya:200k'),
'uc_kopru_k':(4,'balikkova:72b oltatabure:92b ekmeksepet:74b filesandik:90b miltasi:62b koybank:122b koycit:125b koyfener:74b papatya:84s mavicice:84s gelincik2:84s derekamis:92s yuvarlakcali:108s yesilot:95s acikegrelti:98s deretas:98k'),
'uc_degirmen_b':(3,'eskiyel:120b ciftlikev:380b ahir:370b kavak:185a hus2:310a zeytin:300a bugdayaraba:270b bugdaytarla:300b korkuluk_:130b'),
'uc_degirmen_k':(4,'uncuvali:105b bugdaycuvali:80b basak:80b degirmentasi:98b elarabasi:112b saban:118b tirmik:88b yemlik:112b samanbalya:105b ciftcit:125b kovan_:88b sutgugum:84b aycicegi:90s saricali:108s bugdayot:95s ciftkaya:105k'),
'uc_sehir_b':(3,'ev1:360b ev2:360b firin_:380b kulesi:265b taverna:380b tezgah2:255b cardak:250b kiraz:300a servi:120a'),
'uc_sehir_k':(4,'saksicali:95b ciceklik:165b lavanta:62b citcali:135b sokaklamba:62b bayrak:85b pano:115b tahtabank:120b ficilar:110b sandiklar:115b cuvallar:95b samanaraba_:140b silahtezgah:105b yalak:115b elmasepet:75b bahceduvar:150b'),
}
YENI={k for k in S if k.split('_')[1] in('avlu','orumcek','kehribar','sis','kar','kopru','degirmen','yel','mezarlik')}
ISIK='mzfener yeldegirmeni mezarkulube mezararaba mavifener mumlar mavimantar kehribarkaya kehribararaba madenciev yontmatezgah kehribar1 kehfener cadikulube kazan kayik yesilfener yesilmantar mantarkutuk karkule kizak karates karfener balikciev iskeletekne koyfener cobanaraba duyuru yeldegirmeni ciftlikev runtasi'.split()
J={};sheets=[];cur=None;PW=2048;PH=2048
def yeni():
    global cur;cur=[Image.new('RGBA',(PW,PH)),4,4,0];sheets.append(cur)
for f,(c,names) in S.items():
    p=D+f+'.png'
    if not os.path.exists(p):print('yok',f);continue
    im=Image.open(p).convert('RGBA');a=np.asarray(im).copy();W=a.shape[1];L,k=n.label(n.binary_dilation(a[...,3]>40,iterations=1));sl=n.find_objects(L);cell=W/c;own={}
    big=n.sum(np.ones(L.shape),L,range(1,k+1));com=n.center_of_mass(np.ones(L.shape),L,range(1,k+1))
    for i in range(k):
        if big[i]<25:continue
        own.setdefault((min(c-1,int(com[i][0]/cell)),min(c-1,int(com[i][1]/cell))),[]).append(i+1)
    # iki hücreye taşan parçayı hücre sınırından böl
    for i in range(k):
        s=sl[i]
        if (s[1].stop-s[1].start)>cell*1.25 or (s[0].stop-s[0].start)>cell*1.25:
            print('bölündü',f,s);
            for r in range(c):
                for q in range(c):
                    own.setdefault((r,q),[]).append((i+1,r,q))
            for v in own.values():
                while i+1 in v:v.remove(i+1)
    for i,t in enumerate(names.split()):
        ad,w=t.split(':');tur=w[-1];w=int(w[:-1]);r,q=divmod(i,c);m=np.zeros(L.shape,bool)
        for v in own.get((r,q),[]):
            if isinstance(v,tuple):
                g=np.zeros(L.shape,bool);g[int(r*cell):int((r+1)*cell),int(q*cell):int((q+1)*cell)]=1;m|=(L==v[0])&g
            else:m|=L==v
        # yarı saydam ışık da kalsın, tek tük benek gitsin
        b=a.copy();b[...,3]=np.where(n.binary_dilation(m,iterations=2),b[...,3],0);b[b[...,3]<8]=0;ys,xs=np.where(b[...,3]>30)
        x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;t=Image.fromarray(b[y0:y1,x0:x1],'RGBA')
        t=ImageEnhance.Brightness(ImageEnhance.Color(t).enhance({'uc_kehribar_b':.84,'uc_kehribar_k':.84}.get(f,.95))).enhance(.93) if f in YENI else ImageEnhance.Brightness(ImageEnhance.Color(t).enhance(.95)).enhance(.93)
        al=np.asarray(t)[...,3]>120;h,wi=al.shape;band=al[int(h*.9):];cols=np.where(band.any(0))[0];bw=(cols.max()-cols.min())/wi;kx=(cols.max()+cols.min())/2/wi
        if tur=='a':
            band=al[int(h*.94):];cols=np.where(band.any(0))[0];bw=min(bw,.5)
        else:
            band=al[int(h*.72):];cols=np.where(band.any(0))[0];bw=(cols.max()-cols.min())/wi;kx=(cols.max()+cols.min())/2/wi
        derin=min(.3*bw*wi,.32*h)*(.45 if tur=='a' else .66);ky=.52 if ad in('lavgol','ray') else 1-derin/h
        # ışık veren yer: parlak sıcak, yeşil ya da mavi noktaların ortası
        q=np.asarray(t).astype(int);R,G,B=q[...,0],q[...,1],q[...,2];op=q[...,3]>150;isik=None
        for ren,mk in(('#ffa548',op&(R>222)&(G>110)&(B<115)&(R-B>120)),('#62f08a',op&(G>200)&(R<150)&(B<150)),('#7cb8ff',op&(B>215)&(R<150))):
            mk=n.binary_opening(mk);say=mk.sum()
            if say>max(60,.0022*wi*h) and (isik is None or say>isik[3]):
                yy,xx=np.where(mk);isik=[round(float(np.median(xx)/wi),3),round(float(np.median(yy)/h),3),ren,int(say)]
        if f in YENI and ad not in ISIK:isik=None
        if ad in('akcaagac','altinkup','colsandik','dikilitas_','tezgah','tezgah2','kaktus','yirtikbayrak','ciceklik','bayrak','samanaraba_','tapinak','colkapi','kralbasi','colot'):isik=None
        if cur is None:yeni()
        if cur[1]+wi+4>PW:cur[1]=4;cur[2]+=cur[3]+6;cur[3]=0
        if cur[2]+h+4>PH:yeni()
        cur[0].paste(t,(cur[1],cur[2]));J[ad]=[len(sheets)-1,cur[1],cur[2],wi,h,round(float(kx),4),round(float(ky),4),w,tur,round(float(bw),3)]+([isik[:3]] if isik else []);cur[1]+=wi+6;cur[3]=max(cur[3],h)
for i in range(12):
    p=K+'Velmora/art/uc%d.webp'%i
    if os.path.exists(p):os.remove(p)
for i,s in enumerate(sheets):s[0].crop((0,0,PW,min(PH,s[2]+s[3]+4))).save(K+'Velmora/art/uc%d.webp'%i,quality=91,method=5)
json.dump(J,open(K+'Velmora/terrain/uc.json','w'));print(len(J),'obje',len(sheets),'sayfa')
