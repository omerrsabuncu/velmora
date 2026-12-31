import json,re
K='/home/claude/koru/Velmora/';J=json.dumps(json.load(open('/home/claude/koru/orman/yer.json')),separators=(',',':'))
s=open(K+'koru.js').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
if 'const orman=' not in s:
    r("  const {coords,drift}=atlas,","  /*ORMAN*/const orman={}/*SON*/\n  Object.assign(atlas.coords,orman)\n  const {coords,drift}=atlas,")
    r("['koru_tac','koru_iz','koru_esinti','koru_cark'])images","['koru_tac','koru_iz','koru_esinti','koru_cark','koru_orman','koru_zemin0','koru_zemin1'])images")
    r("r[0]==='koru_iz'?2:3)","r[0]==='koru_iz'?2:r[0]==='koru_esinti'?3:4)")
    r("fumarole:[0,.056,'#ff7019'],","fumarole:[0,.056,'#ff7019'],mantar:[0,.12,'#4fae98'],kutuk:[0,.1,'#4fae98'],")
    r("    for(const o of scenery){\n      const {t,x,y,w}=o,z=o.zone??zoneAt(x,y),rand=noise(x,y,3)\n","    for(const o of scenery){\n      const {t,x,y,w}=o,z=o.zone??zoneAt(x,y),rand=noise(x,y,3)\n      if(z===3&&t<60){grove(o,rand);continue}\n")
    r("""      [3,'snare',4090,2694,161,1],[3,'blight',4652,1820,113],[3,'cocoons',5390,3005,176],\n""","")
    r("  function bedding(z,x,y,w,n=1,force=''){\n","  function bedding(z,x,y,w,n=1,force=''){\n    if(z===3)return // zemine işlendi\n")
    r("  // Visual inserts are attached","""  // Örümcek Korusu: her yerin kendi eşyası vardır, aynı eşya yan yana gelmez.
  const grovePlan={5146:'dikilitas',5471:'devrik',4881:'mantar',5276:'yumurta',3656:'kuyu',3981:'kokkemer',3391:'kutuk',3786:'mantar',6959:'agkapi',7239:'iskelet',4625:'kervan',5150:'yumurta',4890:'agkapi',5540:'kozaagaci',4165:'kutuk',6835:'kuyu',7115:'devrik',3992:'duvar',4317:'kozaagaci',3727:'iskelet',4122:'mantar',4300:'devrik',5380:'yumurta',5620:'in_',5379:'kamp'}
  const groveSize={mantar:.8,yumurta:.95,kutuk:1.25,iskelet:1.35,devrik:1.2,in_:1.02,dikilitas:.85,kuyu:.8,kokkemer:1.05,agkapi:1.05,kozaagaci:1.12,kamp:1,duvar:1.05,kervan:1.05}
  function grove(o,rand){
    const {t,x,y,w}=o
    if(t<5||t===35){
      const f=rand<.52?'ladin':t===4||rand>.86?'kuru':'kadim',ids=f==='kuru'?['kadim5','kadim6','kadim7','kadim8']:f==='kadim'?families.kadim.slice(0,5):families.ladin
      assign(o,choose(o,ids),w*(f==='ladin'?.98:1.34)*(.9+.24*noise(x,y,4)),w*.03,true,f==='ladin'?1.95:1.62)
      if(noise(x,y,8)<.3)spot.push(o)
    }else if(t===5)assign(o,choose(o,families.tas),w*(.85+.3*noise(x,y,5)),w*.12,false,1.3)
    else if(grovePlan[x]&&!(x===4480)){const id=grovePlan[x];assign(o,id,w*groveSize[id],w*.1,false,1.5)}
  }
  // Dallar arasından süzülen ışık. Yerleri sabittir, ağaçların ve yolun dışına düşer.
  const shafts=[]
  function layShafts(){
    for(let j=0;j<90&&shafts.length<44;j++){
      const x=2500+noise(j,1,70)*5300,y=260+noise(j,2,70)*3500
      if(zoneAt(x,y)!==3||wet(x,y)||shafts.some(s=>hypot(s.x-x,s.y-y)<430))continue
      if(scenery.some(o=>o.t<40&&abs(o.x-x)<150&&o.y>y-40&&o.y<y+190))continue
      shafts.push({x,y,w:150+120*noise(j,3,70),h:620+260*noise(j,4,70),p:noise(j,5,70)*6.28})
    }
  }
  let beam
  function beams(){
    const day=(1-night())*(weather?.35:1)
    if(day<.05)return
    if(!beam){
      const c=document.createElement('canvas');c.width=128;c.height=256
      const b=c.getContext('2d'),d=b.createImageData(128,256)
      for(let y=0;y<256;y++)for(let x=0;x<128;x++){
        const u=(x-64)/64,v=y/255,e=Math.exp(-u*u*5.2),st=.62+.38*sin(x*.34+sin(x*.11)*3)*cos(x*.13+1)
        const i=(y*128+x)*4;d.data[i]=255;d.data[i+1]=236;d.data[i+2]=186;d.data[i+3]=255*e*st*sin(PI*min(1,v*1.12))**.8*(.35+.65*v)*.8
      }
      b.putImageData(d,0,0);beam=toTexture(c)
    }
    ctx.save();ctx.globalCompositeOperation='lighter'
    for(const s of shafts){
      if(!inView({x:s.x,y:s.y},s.h))continue
      const a=day*(.75+.25*sin(now*.31+s.p))
      ctx.globalAlpha=a*.2;ctx.drawImage(halo('#ffdf9c'),s.x-s.w*.95,s.y-s.w*.42,s.w*1.9,s.w*.84)
      ctx.save();ctx.translate(s.x,s.y+s.w*.12);ctx.transform(1,0,.46,1,0,0);ctx.globalAlpha=a*.34
      ctx.drawImage(beam,-s.w*.62,-s.h,s.w*1.24,s.h);ctx.restore()
      for(let i=0;i<5;i++){ // uçuşan toz
        const q=(now*.035+i*.2+s.p)%1,k=-s.h*.62*q,px=s.x+sin(now*.5+i*2.1+s.p)*s.w*.3-k*.46*0-k*-.46
        ctx.globalAlpha=a*.75*sin(PI*q);ctx.fillStyle='#ffe9b8';ctx.fillRect(px,s.y+k,2.2,2.2)
      }
    }
    ctx.restore()
  }
  // Visual inserts are attached""")
    r("    litter.sort((a,b)=>a.y-b.y)","    layShafts()\n    litter.sort((a,b)=>a.y-b.y)")
    r("  function air(){\n    if(!active())return\n","  function air(){\n    if(!active())return\n    if(G.zone===3&&G.opts.quality)beams()\n")
    r("  return {open,init,draw","  const soil=i=>active()&&i<2?images['koru_zemin'+i]:null\n  return {open,soil,init,draw")
    n=open(K+'nature.js').read();a="ctx.drawImage(images['valley' + (cj * 4 + ci)], 0"
    assert n.count(a)==1;open(K+'nature.js','w').write(n.replace(a,"ctx.drawImage(Koru.soil(cj * 4 + ci) || images['valley' + (cj * 4 + ci)], 0"))
s=re.sub(r'/\*ORMAN\*/.*?/\*SON\*/',lambda m:'/*ORMAN*/const orman='+J+'/*SON*/',s,flags=re.S)
open(K+'koru.js','w').write(s)
