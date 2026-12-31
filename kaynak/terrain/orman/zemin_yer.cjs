const fs=require('fs'),vm=require('vm');const src=fs.readFileSync('/home/claude/koru/Velmora/world.js','utf8')
const c={Math,console};vm.createContext(c);vm.runInContext(src+';globalThis.A={paths,river,bank,zoneAt,crossings,PIN,townDist}',c);const A=c.A
const X0=2100,X1=8000,Y0=0,Y1=4100,st=10,w=(X1-X0)/st,h=(Y1-Y0)/st
// yol eğrilerini örnekle (smoothTrack ile aynı)
const pts=[];for(const [d,p,...m] of A.paths){let a=p;m.forEach((q,i)=>{const n=m[i+1],e=n?[(q[0]+n[0])/2,(q[1]+n[1])/2]:q;for(let t=0;t<=1;t+=.02){const u=1-t;pts.push(n?[u*u*a[0]+2*u*t*q[0]+t*t*e[0],u*u*a[1]+2*u*t*q[1]+t*t*e[1],d/2]:[a[0]*u+e[0]*t,a[1]*u+e[1]*t,d/2])}a=e})}
const P=pts.filter(p=>p[0]>1700&&p[0]<8400&&p[1]<4500)
const o={w,h,road:[],zone:[],bank:[],bridge:[]}
for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=X0+(i+.5)*st,y=Y0+(j+.5)*st
 let r=-1e9;for(const p of P){const dx=p[0]-x,dy=p[1]-y;if(Math.abs(dx)>400||Math.abs(dy)>400)continue;r=Math.max(r,p[2]-Math.hypot(dx,dy))}
 o.road.push(Math.round(Math.max(-300,r)))
 // bölge ağırlığı: komşu bölgelerle yumuşak geçiş
 const d3=(x-A.PIN[3][0])**2+1.45*(y-A.PIN[3][1])**2;let lo=1e18;for(let k=1;k<11;k++)if(k!==3)lo=Math.min(lo,(x-A.PIN[k][0])**2+1.45*(y-A.PIN[k][1])**2)
 let z=.5+(lo-d3)/6e6*1.2;const t=A.townDist(x,y);if(t<1.5)z=Math.min(z,(t-1.1)*2.5);z=Math.min(z,(8000-x)/620);o.zone.push(+Math.max(0,Math.min(1,z)).toFixed(2))
 o.bank.push(Math.round(Math.max(-250,Math.min(400,Math.abs(x-A.river(y))-A.bank(y)))));o.bridge.push(((x>5972&&x<6640&&y>2150&&y<2440)||(y>=2448&&y<2556&&x>6085+(y-2448)*.55&&x<6500-(y-2448)*.55))?1:0)}
fs.writeFileSync('/tmp/koru3/geo.json',JSON.stringify(o));console.log(w,h)
