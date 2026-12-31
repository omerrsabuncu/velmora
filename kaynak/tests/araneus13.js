// Run via node tests/core09.cjs araneus13.js in a staged S13 tree.
{
 const A=Araneus
 now=45
 enter(3,7270,2070,true)
 const list=monsters.filter(m=>m.species==='spider')
 assert(list.length>0 && A.ready())
 const m=list[0], keys=Object.keys(m).sort().join()
 const refresh=()=>{Object.assign(m,monster(spawn[m.key],m.key),{active:true,cool:0,specialAt:Infinity,x:G.x+95,y:G.y,d:4,freeze:0,resistUntil:0,pending:null,dead:false});m.home=pos(m.x,m.y);m.hp=m.maxhp;G.hp=st.hp;shield=0;target=m}
 const viewPose=()=>A.sample(m)
 for(let d=0;d<8;d++){
  m.d=d;m.walk=true
  for(let i=0;i<16;i++){
   m.step=(i+.35)/16/cadence.claw;m.seed=0
   let a=viewPose()
   assert.deepEqual([a.key,a.row,a.d],['walk',i,d])
   now+=.017;assert.equal(viewPose().row,a.row)
  }
 }
 assert.equal(Object.keys(m).sort().join(),keys)
 console.log('PASS · 8 × 16 walk frames, travelled distance only, no new mob keys')
 refresh()
 let hp=G.hp
 think(m,.014);assert.equal(m.pending.duration,.31)
 const end=m.pending.end
 now=end-.0002
 assert.equal(viewPose().row,7)
 assert.equal(G.hp,hp)
 now=end;think(m,.012)
 assert.equal(viewPose().key,'attack');assert.equal(viewPose().row,8);assert(G.hp<hp)
 const after=G.hp
 for(let j=0;j<8;j++){drawUnit(m);castShadows([m])}
 assert.equal(G.hp,after)
 now+=.345;assert.equal(viewPose().key,'idle')
 console.log('PASS · normal bite contact row 8, no repeated hits')
 refresh()
 m.specialAt=0;think(m,.01)
 assert(m.pending?.type==='web' && m.pending.duration===.91)
 const t=m.pending.end;assert.equal(viewPose().key,'web');now=t-.0001;assert.equal(viewPose().row,5)
 now=t;think(m,.01);assert.equal(viewPose().row,6);assert.equal(viewPose().key,'web');assert(webUntil>now)
 now+=.35;assert.equal(viewPose().key,'idle')
 m.pending={type:'web',duration:.62,end:now+.31,heavy:true,x:G.x,y:G.y}
 assert(Math.abs(viewPose().row-3)<=1)
 console.log('PASS · web preparation, variable duration, resolveSpecial, recovery')
 for(const kind of ['freeze','stun']){
  refresh();m.specialAt=kind==='freeze'?Infinity:0;think(m,.01)
  assert(m.pending);let before=G.hp
  now+=.15;assert(['attack','web'].includes(viewPose().key))
  incapacitate(m,kind,2)
  assert(!m.pending);assert.equal(viewPose().key,'idle')
  now+=1;think(m,.01);assert.equal(G.hp,before);assert.equal(m.hit,0);drawUnit(m)
  now+=2
 }
 refresh();think(m,.01);const h=G.hp;shield=9000;guardEnd=now+3;now=m.pending.end;think(m,.01)
 assert.equal(G.hp,h);assert(shield<9000);assert.equal(viewPose().row,8)
 refresh();think(m,.01);m.x+=300;now=m.pending.end;think(m,.01);assert.equal(G.hp,h)
 console.log('PASS · freeze, stun, shield, out-of-range bite')
 refresh()
 const before=JSON.stringify([m,G.hp,G.xp,G.gold,G.boxes,cd])
 for(const k of [1,3,6,8,11]){
  G.zone=k;drawCreature(m,m.x,m.y);castShadows([m])
 }
 assert.equal(JSON.stringify([m,G.hp,G.xp,G.gold,G.boxes,cd]),before)
 G.zone=3
 for(let el=0;el<=3;el++){
  refresh();m.lastEl=el;target=m;const money=G.gold
  slay(m);assert(m.dead&&!target)
  assert.equal(endOf(m,'claw',artIndex.spider.frame),['','yan','buz','simsek'][el])
  const t=now
  for(let time of [0,.12,.28,.4,.58,1.8,2.09]){
   now=t+time;let a=viewPose()
   assert.equal(a.key,'death')
   if(time>=.4)assert.equal(a.row,10)
   drawUnit(m);castShadows([m])
  }
  assert.equal(G.gold,money)
  now=t+2.11;G.resp[m.key]=0;m.home.x=G.x+460;think(m,.01)
  assert(!m.dead && !m.pending && m.hp===m.maxhp)
  assert.equal(viewPose().key,'idle')
 }
 console.log('PASS · death, burn, frost shatter, lightning, last frame hold, respawn')
 const other=monsters.find(q=>q.species!=='spider')
 for(const name of ['idle','walk','attack','web','death','shade']){
  const k='ara_'+name,prev=images[k];delete images[k]
  assert(!A.ready());assert.equal(A.draw(m,m.x,m.y),false);drawUnit(m);castShadows([m])
  images[k]=prev
 }
 assert(A.ready());drawUnit(other)
 console.log('PASS · fallback for all six missing sheets, non-spider draw, inert render state')
}
