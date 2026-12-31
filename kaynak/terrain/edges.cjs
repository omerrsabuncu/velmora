// Ground ornaments follow the same collision footprint as the landscape.
module.exports = function(c,{bog,BOARDS,clump,forest,roadAt,zoneAt,oval,shade,rnd,span,pick,poly,dec,realm,brick,open,wet,reeds=[9500,12700,7050,9000]}){
 const {PI,cos,sin}=Math
 const stone=(x,y)=>{const r=span(3,13)
  oval(c,x,y+1,r,r*.48,'#17161270')
  oval(c,x,y-1,r*.9,r*.49,pick(['#8e8566','#77715e','#877957','#5d5848']))
  oval(c,x-1,y-3,r*.67,r*.19,'#ffe5b350')}
 // Cracked masonry, roots and tiny flowers break up the foot of each standing object.
 for(const [t,x,y,w] of forest){
   if(t>=40&&t<48||zoneAt(x,y)===0)continue
   const z=zoneAt(x,y),dry=z>=8
   const d=w*.52
   for(let i=0;i<33;i++){
     const a=span(0,PI*2),v=span(.55,1.34)
     const u=x+cos(a)*v*d,b=y-28+sin(a)*v*d*.42
     if(roadAt(u,b)||wet(u,b))continue
     if(i%4===0){stone(u,b);continue}
     for(let k=0;k<5;k++){
       let dx=u+span(-16,16),dy=b+span(-9,9),s=span(3,12)
       oval(c,dx,dy,s,s*.44,dry?(z===8?'#f6fcff5e':'#1f151260'):z===5?'#c26c237e':'#393e1c93')
       if(k<3&&!dry){
        const stem=span(-7,7)
        poly(c,[[dx-3,dy],[dx+stem,dy-14],[dx+1,dy]],pick(['#767138','#767d39','#687539','#42492c']))
        if(k===0&&i%3===1)oval(c,dx+stem,dy-13,3.7,3,pick(['#efe3af','#e9b43a','#baa0cc']))
       }
     }
   }
 }
 // Heavy broken paving gives each set of ruins a common foundation.
 for(const [t,x,y,w] of forest){
  if(![24,25,38,39,51,48,32].includes(t)||!open(x,y))continue
  c.save();c.globalAlpha=.34
  for(let i=0;i<4;i++)for(let j=-4;j<=4;j++){
    const a=x+j*38+i%2*17,b=y-w*.2+i*19
    if(roadAt(a,b)||rnd()<i*.15)continue
    brick(c,a,b,39,23,span(69,117))
  }
  c.restore()
 }
 // Sazlık ve nilüferler su çizgisini izler.
 for(let i=0,n=0;i<150000&&n<1500;i++){
  const x=span(reeds[0],reeds[1]),y=span(reeds[2],reeds[3]),k=bog(x,y)
  if(k<-.1||roadAt(x,y)||roadAt(x,y+44)||roadAt(x,y-22)||BOARDS.some(l=>l.some(([a,b])=>Math.abs(a-x)<60&&Math.abs(b-y)<88)))continue
  if(k<.1){
   if(clump(x,y)<-.02&&rnd()<.88)continue
   n++
   const q=3+Math.floor(rnd()*5)
   for(let j=0;j<q;j++){
    const u=x+span(-17,17),v=y+span(-6,6),h=span(16,52),l=span(-12,14),g=pick(['#56622f','#6b7438','#43522b','#7c7a3e','#38462a'])
    c.beginPath();c.moveTo(u-2,v);c.quadraticCurveTo(u+l*.2,v-h*.6,u+l,v-h);c.quadraticCurveTo(u+l*.3+2,v-h*.5,u+2,v);c.fillStyle=g;c.fill()
    if(h>41&&rnd()<.5){c.save();c.translate(u+l*.8,v-h*.9);c.rotate(l*.02);oval(c,0,0,2.6,7.5,'#4a2f1d');c.restore()}
   }
  }else if(k>.17&&k<.62&&rnd()<.05){
   for(let j=0;j<4;j++){
    const u=x+span(-34,34),v=y+span(-16,16),r=span(6,14)
    c.beginPath();c.moveTo(u,v);c.ellipse(u,v,r,r*.52,span(0,6),.35,PI*2);c.closePath();c.fillStyle=pick(['#4d6a38','#5d7a3f','#3f5932']);c.fill()
    c.strokeStyle='#1c2d1f99';c.lineWidth=1.2;c.stroke()
    if(rnd()<.12){oval(c,u,v-3,4.5,3.4,'#e6cfd8');oval(c,u,v-4,1.8,1.5,'#e9c04f')}
   }
  }
 }
 // İskele: yolun eğrisini izler, suyun üstünde alçak durur, iki ucu toprağa gömülür.
 const wood=(k)=>'rgb('+[k*1.1,k*.95,k*.74].map(Math.round).join()+')'
 for(const line of BOARDS){
  const seg=[];let len=0
  for(let i=1;i<line.length;i++){const [p,q]=[line[i-1],line[i]],l=Math.hypot(q[0]-p[0],q[1]-p[1]);seg.push([len,l,p,q]);len+=l}
  // a: iskele boyunca, b: enine, z: yükseklik
  const at=(a,b,z=0)=>{
   const [s,l,p,q]=seg.find(([s,l])=>a<=s+l)||seg.at(-1),t=(a-s)/l
   // Kalaslar yola dik durur. Enine yön komşu parçalarla yumuşatılır.
   const m=Math.max(0,Math.min(1,a/len))*(line.length-1),i0=Math.max(0,Math.floor(m)-3),i1=Math.min(line.length-1,Math.ceil(m)+3)
   const dx=line[i1][0]-line[i0][0],dy=line[i1][1]-line[i0][1],d=Math.hypot(dx,dy)*Math.sign(dx)
   return [p[0]+(q[0]-p[0])*t-dy/d*b*.8,p[1]+(q[1]-p[1])*t+Math.abs(dx/d)*b-z]
  }
  const HW=57,strip=(b0,b1,z0,z1,col,from=0,to=len)=>{const P=[];for(let a=from;a<=to;a+=12)P.push(at(a,b0,z0));for(let a=to;a>=from;a-=12)P.push(at(a,b1,z1));poly(c,P,col)}
  // Sudaki yumuşak gölge, yalnız suyun üstünde
  for(let a=0;a<len;a+=17){const p=at(a,HW+13);if(bog(...p)>0)shade(c,p[0]+13,p[1],36,24,.5)}
  for(let a=26;a<len-10;a+=74){
   const p=at(a,HW-1,2),q=at(a,HW-1,-23),deep=bog(q[0],q[1])>0
   if(!deep)continue
   poly(c,[[p[0]-6,p[1]],[p[0]+6,p[1]],[q[0]+6,q[1]],[q[0]-6,q[1]]],wood(46),'#15100a',1.4)
   poly(c,[[p[0]-6,p[1]],[p[0]-2,p[1]],[q[0]-2,q[1]],[q[0]-6,q[1]]],wood(74))
   for(const r of [11,17]){c.beginPath();c.ellipse(q[0],q[1],r,r*.38,0,0,PI*2);c.strokeStyle='#9fbfa838';c.lineWidth=1.4;c.stroke()}
  }
  strip(HW-5,HW-3,9,-3,wood(38))
  for(let a=0;a<len-6;){
   const s=span(13,20),e=Math.min(a,len-a),end=e<34
   const b0=-HW-span(0,7)+(end?span(0,16):0),b1=HW+span(-2,6)-(end?span(0,16):0),k=span(74,108)*(end?.86:1),z=9*Math.min(1,e/60)
   if(!end&&rnd()<.05){a+=6;continue}
   const w=Math.max(4,s-1.8),A=at(a,b0,z),B=at(a+w,b0+span(-2,2),z),C=at(a+w,b1,z),D=at(a,b1+span(-2,2),z)
   poly(c,[A,B,C,D],wood(k),'#1a130c',1.4)
   c.beginPath();c.moveTo(A[0]+1.6,A[1]+2);c.lineTo(D[0]+1.6,D[1]-2);c.strokeStyle=wood(k+34);c.lineWidth=1.7;c.stroke()
   if(z>4)poly(c,[D,C,[C[0],C[1]+6],[D[0],D[1]+6]],wood(k*.5))
   for(let i=0;i<3;i++){const g=a+span(4,w-2),h=span(b0+4,b1-34),l=span(14,40),u=at(g,h,z),v=at(g,h+l,z);c.beginPath();c.moveTo(...u);c.lineTo(...v);c.strokeStyle='#20170e5c';c.lineWidth=1.1;c.stroke()}
   for(const h of [-HW+12,HW-12])oval(c,...at(a+w/2,h,z),1.7,1.4,'#120d09cc')
   // Kenarlarda yosun, ortada ayak aşınması
   if(rnd()<.6)for(let i=0;i<3;i++)oval(c,...at(a+span(2,w),(rnd()<.5?-1:1)*span(37,HW),z),span(2,6),span(1.4,3.2),pick(['#56683a9c','#4a5c3390','#6d7a458c']))
   const M=at(a+w/2,span(-12,12),z);oval(c,M[0],M[1],w*.42,21,'#cdb98a16')
   a+=s
  }
  // Uçlar: kalasların üstüne taşan toprak, çakıl ve ot
  for(const [a0,d] of [[0,1],[len,-1]])for(let i=0;i<70;i++){
   const p=at(Math.max(0,Math.min(len,a0+d*Math.abs(span(-1,1)*span(0,30)))),span(-HW-10,HW+10)),r=span(2,8),side=rnd()
   oval(c,p[0]-d*span(-4,16),p[1],r*1.5,r*.6,pick(['#6d614a88','#7c705690','#57503d90','#8a7d6280']))
   if(side<.3){const q=at(a0,(rnd()<.5?-1:1)*span(HW-8,HW+14));for(let j=0;j<3;j++){const u=q[0]+span(-9,9),h=span(9,24);poly(c,[[u-2,q[1]],[u+span(-6,6),q[1]-h],[u+2,q[1]]],pick(['#5c6b36','#6f7a40','#46542c']))}}
  }
  // Seyrek babalar ve gevşek halat
  for(const b of [-HW+1,HW-1]){let last=null
   for(let a=44;a<len-30;a+=(len-88)/5){const p=at(a,b,9),t=[p[0],p[1]-37]
    if(last){for(const [w,col] of [[3.6,'#1d160e'],[1.8,'#8c7a55']]){c.beginPath();c.moveTo(last[0],last[1]+6);c.quadraticCurveTo((last[0]+t[0])/2,(last[1]+t[1])/2+30,t[0],t[1]+6);c.strokeStyle=col;c.lineWidth=w;c.stroke()}}
    poly(c,[[p[0]-5,p[1]],[p[0]+5,p[1]],[t[0]+4,t[1]],[t[0]-4,t[1]]],wood(58),'#17100a',1.4)
    poly(c,[[p[0]-5,p[1]],[p[0]-1.5,p[1]],[t[0]-1.5,t[1]],[t[0]-4,t[1]]],wood(98))
    oval(c,t[0],t[1],4.6,2.4,wood(122))
    last=t}}
 }
 // Wheat furrows at the watermill and amber leaf drifts along the southern pass.
 for(let i=0;i<0;i++){
   const x=span(11330,12330),y=span(4260,4770)
   if(roadAt(x,y)||Math.floor((x+y*.23)/42)%4===0)continue
   let k=span(4,19)
   oval(c,x,y,3,k*.66,pick(['#98762c','#ba9539','#634519']))
   oval(c,x+2,y-k*.55,2,6,pick(['#b39e56','#e1ba5a','#f7cc75']))
 }
 for(let i=0;i<12000;i++){
   const x=span(3420,6030),y=span(6760,9040)
   if(wet(x,y)||zoneAt(x,y)!==5||(roadAt(x,y)&&rnd()>.12))continue
   oval(c,x,y,span(1.6,5),span(1,3),pick(['#d77728aa','#f4a63590','#78361677','#ffc55788']))
 }
 // Volcanic fissures join the lava outcrops.
 for(let [t,x,y,w] of forest)if(t===50&&open(x,y)){
   for(let j=0;j<3;j++){
     let u=x,b=y,dx=span(-35,35)
     c.beginPath();c.moveTo(u,b-32)
     for(let k=0;k<12;k++){
       u+=dx+span(-47,47);b+=span(-4,41)
       if(roadAt(u,b))break
       c.lineTo(u,b)
     }
     for(const [s,col] of [[23,'#341611ac'],[9,'#96270f'],[3,'#ff7835']]){c.strokeStyle=col;c.lineWidth=s;c.stroke()}
   }
 }
 // Sunken rings of stone near the courtyard and bastion.
 for(const [x,y] of []){
   c.save();c.translate(x,y);c.scale(1,.61)
   for(let i=0;i<52;i++){c.rotate(PI/26);if(rnd()>.32){c.globalAlpha=span(.3,.75);brick(c,419,-27,61,55,span(45,92))}}
   c.restore()
 }
}
