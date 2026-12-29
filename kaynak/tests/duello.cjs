const {chromium}=require('/opt/npm-tools/node_modules/playwright'),fs=require('fs'),net=require('net'),http=require('http'),zlib=require('zlib')
process.env.VELMORA_DUELLO=process.argv[3]||'60000'
const LAG=+process.argv[2]||50,nap=t=>new Promise(r=>setTimeout(r,t)),K='/tmp/k6'+process.pid,html=zlib.gunzipSync(fs.readFileSync('/tmp/o2/oyun.gz'));let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'  tamam':'  HATA ',n,x)}
const core=require('/home/claude/velmora/Velmora/ortak/sunucu.js')({kayitlar:K,surum:()=>({no:9}),parca:()=>null,gerek:n=>require('/home/claude/app/stage/node_modules/'+n),port:4390})
const post=(u,o)=>fetch('http://127.0.0.1:4390'+u,{method:'POST',body:JSON.stringify({bicim:2,...o})}).then(async r=>[r.status,await r.json()])
const h=http.createServer((q,r)=>{if(q.url.startsWith('/t')){r.setHeader('content-type','text/html');return r.end('<script>window.createImageBitmap=undefined;window.VELMORA_NO=9;window.VELMORA_NET='+decodeURIComponent(q.url.split('?')[1])+';fetch("/g").then(r=>r.text()).then(t=>{document.open();document.write(t);document.close()})</script>')}if(q.url==='/g'){r.setHeader('content-type','text/plain;charset=utf-8');return r.end(html)}r.end()})
h.on('upgrade',(q,s)=>{const c=net.connect(4390,'127.0.0.1');c.write('GET /bag HTTP/1.1\r\n'+Object.entries(q.headers).map(([a,b])=>a+': '+b).join('\r\n')+'\r\n\r\n');const d=(a,b)=>{a.on('data',x=>setTimeout(()=>b.writable&&b.write(x),LAG));a.on('close',()=>b.destroy());a.on('error',()=>{})};d(s,c);d(c,s)})
;(async()=>{await core.basla();h.listen(4391);const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--renderer-process-limit=6','--js-flags=--max-old-space-size=700']});let errs=0
const enter1=async(ad,yeni=true)=>{const [st,j]=await post(yeni?'/kayitol':'/giris',{ad,sifre:'abcdef'});if(!j.sid)throw Error(ad+JSON.stringify(j));const c=await b.newContext({viewport:['Ali','Buse'].includes(ad)?{width:1280,height:740}:{width:640,height:480}}),p=await c.newPage();p.on('pageerror',e=>{errs++;console.log('ERR',ad,e.message,(e.stack||'').split('\n').slice(1,3).join('|'))});p.on('console',m=>m.type()==='error'&&(errs++,console.log('CON',ad,m.text().slice(0,300))));await p.goto('http://localhost:4391/t?'+encodeURIComponent(JSON.stringify(j)));await p.waitForFunction(()=>typeof session!=='undefined'&&session===1&&linked&&worldKnown,null,{timeout:120000});if(!['Ali','Buse'].includes(ad))await p.evaluate(()=>{drawWorld=()=>{movePeers()};mapDraw=()=>{}});return p}

const Ali=await enter1('Ali'),Buse=await enter1('Buse'),Can=await enter1('Can'),ev=(p,f,a)=>p.evaluate(f,a),all=[Ali,Buse,Can]
for(const [p,lv] of [[Ali,20],[Buse,20],[Can,18]])await ev(p,lv=>{const g=fresh();g.level=lv;g.main=2;g.opts.quality=0;g.points=0;g.points=statBudget(lv);g.bag=[{id:'hp2',n:5}];resetState(g);closePanel();branchAt=0;updateStats();G.hp=st.hp;G.mp=st.mp},lv)
ok('karakterler geçerli başladı',(await Promise.all(all.map(p=>ev(p,()=>valid(JSON.parse(JSON.stringify(G))))))).every(Boolean));console.log('    nova yarıçapı',await ev(Ali,()=>spells[16].rad))
// şehirde olmaz
await nap(600);await ev(Ali,()=>askDuel('Buse'));await nap(200+LAG*3);ok('şehirde reddedildi',await ev(Ali,()=>!duel)&&await Buse.locator('.yankart').count()===0)
const spot=await ev(Ali,()=>{let b=null,bd=0;const a=areas[1];for(let i=0;i<4000;i++){const q=pos(a.x+rnd(-1500,1500),a.y+rnd(-1500,1500));if([[0,0],[700,0],[-400,0],[0,500],[0,-500]].some(([x,y])=>zoneAt(q.x+x,q.y+y)!==1)||!onFloor(null,q.x,q.y)||!walkLine(q,pos(q.x+240,q.y)))continue;const d=Math.min(...monsters.map(m=>dst(m,q)));if(d>bd){bd=d;b=q}}return{...b,bd}});console.log('    boş yer',spot.bd|0)
const place=()=>Promise.all([[Ali,0],[Buse,240],[Can,120]].map(([p,dx])=>ev(p,([s,dx,c])=>{enter(1,s.x+dx,s.y+c,true);closePanel()},[spot,dx,p===Can?200:0])))
await place();await nap(1500+LAG*3)
const start0=async(a,b,adB)=>{await ev(a,ad=>{combatUntil=0;askDuel(ad)},adB);await nap(300+LAG*4);await b.click('.yankart .kgo',{timeout:4000});await nap(4600+LAG*4)}
if(process.argv[3]){await start0(Ali,Buse,'Buse');await nap(+process.argv[3]+1200);ok('süre dolunca berabere',await ev(Ali,()=>!duel&&/berabere/.test(logLines.filter(l=>l.bit===16).at(-1).s)));console.log('hata',errs);process.exit()}
// menüden davet
const q=await ev(Ali,()=>{const p=[...peers.values()].find(p=>p.ad==='Buse'),s=screenPoint(p.look);return{x:s.x,y:s.y-camera.k*60}});await Ali.mouse.click(q.x,q.y,{button:'right'});await nap(200);await Ali.click('#kisimenu .btn >> text=Düelloya davet et');await nap(300+LAG*4)
console.log('   ',await ev(Ali,()=>[G.zone,G.x|0,G.y|0,now<combatUntil,logLines.slice(-3).map(l=>l.s),[...peers.values()].map(p=>[p.ad,p.look.x|0,p.look.y|0,p.look.zone])].map(v=>JSON.stringify(v)).join(' ')));await Ali.screenshot({path:'/tmp/d0.png'});ok('davet kartı',await Buse.locator('.yankart .kgo').count()===1);await Buse.screenshot({path:'/tmp/d1.png'})
await ev(Ali,()=>{G.hp=st.hp*.5|0;window.h0=G.hp;window.xp0=G.xp});await Buse.click('.yankart .kgo');await nap(1800);await Ali.screenshot({path:'/tmp/d2.png'});ok('geri sayımda vurulamaz',await ev(Ali,()=>duel?.step==='hazir'&&!foes().length))
await nap(3000+LAG*3);ok('dövüş başladı, canlar tam',(await Promise.all([Ali,Buse].map(p=>ev(p,()=>duel?.step==='dovus'&&G.hp===st.hp&&target===rival)))).every(Boolean))
ok('üçüncü kişi hedef alamaz',await ev(Can,()=>!duel&&!foes().some(m=>m.rival)))
const shot=(p,i)=>ev(p,i=>{cd.fill(0);locks=0;G.mp=st.mp;target=rival;skill(i,aimMode(i)==='unit'?null:pos(rival.x,rival.y))},i)
// tek tek büyüler
for(const i of [5,0,1,2,8,15,16,17,18,20,22,23,28,30,33,35].filter(Boolean)){const r=await ev(Ali,i=>!spells[i]||spells[i].passive?null:(()=>{const e=eligible,l=learnable;learnable=()=>true;window._l=l;return spells[i].n+' '+aimMode(i)})(),i);if(!r)continue;await ev(Buse,()=>{st.hp=G.hp=5000;dazed=rooted=chilled=0});const b0=5000;await shot(Ali,i);await nap(1500+LAG*3);const x=await ev(Buse,()=>[st.hp-G.hp|0,dazed>now-2&&dazed?1:0,rooted?1:0,chilled?1:0].join('/'));await ev(Ali,()=>{learnable=_l});if(!(parseInt(x)>0))console.log('    vurmadı:',i,r,x);else process.stdout.write('    '+i+' '+r+' '+x+'\n')}
{await ev(Buse,()=>{window.x0=G.x;G.x-=140});await nap(400);await ev(Buse,()=>{st.hp=G.hp=5000});await shot(Ali,16);await nap(900);ok('Buz Novası yakında vurur',await ev(Buse,()=>G.hp<5000&&dazed>0));await ev(Buse,()=>{G.x=x0});await nap(400)}
await shot(Ali,15);await nap(350+LAG*3);await Ali.screenshot({path:'/tmp/d3.png'});await Buse.screenshot({path:'/tmp/d4.png'})
ok('rakip canı iki ekranda aynı',await (async()=>{await nap(1600);const a=await ev(Ali,()=>rival.hp/rival.maxhp),b=await ev(Buse,()=>G.hp/st.hp);return Math.abs(a-b)<.03})())
ok('iksir ve Town kapalı',await ev(Buse,()=>{const n=G.bag[0]?.n;G.hp=10;potion('hp2');town();return G.bag[0]?.n===n&&!townTime}))
// yaratık karışamaz
ok('yaratık vuramaz',await ev(Buse,()=>{G.hp=500;hitPlayer(400,monsters[0]);return G.hp===500}))
await Can.waitForTimeout(10);await ev(Buse,()=>{updateStats();G.hp=6});await nap(200+LAG*2);await shot(Ali,0);await nap(1500+LAG*5)
const e=await Promise.all([Ali,Buse].map(p=>ev(p,()=>({duel:!!duel,over:gameOver,hp:G.hp,max:st.hp,xp:G.xp,last:logLines.filter(l=>l.bit===16).at(-1).s,box:!!document.querySelector('#duello'),v:valid(JSON.parse(JSON.stringify(G)))}))));console.log('   ',JSON.stringify(e));ok('biri kazandı, ölüm yok',e.every(v=>!v.duel&&!v.over&&!v.box&&v.v)&&/kazandın/.test(e[0].last)&&/Ali düelloyu/.test(e[1].last));ok('önceki can geri geldi',Math.abs(e[0].hp-await ev(Ali,()=>h0))<15&&e[1].hp>e[1].max*.95&&e[0].xp===0);await Ali.screenshot({path:'/tmp/d5.png'})
ok('çevredekine haber',await ev(Can,()=>logLines.some(l=>/Ali düelloda Buse/.test(l.s))))
const start=async(a,b,adB)=>{await ev(a,ad=>{combatUntil=0;askDuel(ad)},adB);await nap(300+LAG*4);await b.click('.yankart .kgo',{timeout:4000});await nap(4600+LAG*4)}
await nap(500)
// alan dışı
await start(Buse,Ali,'Ali');ok('ikinci düello',await ev(Ali,()=>duel?.step==='dovus'));await ev(Buse,()=>{G.x=duel.x+900});await nap(1200);await Buse.screenshot({path:'/tmp/d6.png'});await nap(5200);ok('alandan çıkan kaybetti',await ev(Ali,()=>!duel&&/alandan/.test(logLines.filter(l=>l.bit===16).at(-1).s))&&await ev(Buse,()=>!duel))
// pes
await place();await nap(1500);await start(Ali,Buse,'Buse');await Buse.click('#duello .btn');await nap(400+LAG*4);ok('pes etme',await ev(Ali,()=>!duel&&/pes/.test(logLines.filter(l=>l.bit===16).at(-1).s)))
ok('düello sonrası yaratıklar yeniden vurulur',await ev(Ali,()=>foes()===monsters))
// süre: 60 sn yerine kısa
if(process.argv[3]){await start(Ali,Buse,'Buse');await nap(+process.argv[3]+1500);ok('süre dolunca berabere',await ev(Ali,()=>!duel&&/berabere/.test(logLines.filter(l=>l.bit===16).at(-1).s)))}
else{await start(Ali,Buse,'Buse');await Buse.close();await nap(900);ok('ayrılınca biter',await ev(Ali,()=>!duel&&/ayrıldı/.test(logLines.filter(l=>l.bit===16).at(-1).s)))}
console.log('hata',errs,'başarısız',bad);process.exit()})().catch(e=>{console.log(e);process.exit(1)})
