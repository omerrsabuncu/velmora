// All monsters in these controlled cases have enough health to survive the cast.
let seed97=73
Math.random=()=>((seed97=(Math.imul(1664525,seed97)+1013904223)>>>0)/4294967296)
const stub=spawn.find(o=>o.species==='ram')
const near=(x,y=0,active=false)=>{let q=monster({...stub,x:G.x+x,y:G.y+y},monsters.length);q.active=active;q.maxhp=q.hp=100000;monsters.push(q);return q}
function setup(){
 resetState(fresh())
 G.level=35;G.points=112;G.branches[3]=35;G.main=3;G.talents=30
 updateStats();G.hp=st.hp;G.mp=st.mp
 enter(2,areas[2].x,areas[2].y,true);now+=10
 monsters=[];st.crit=0
}
setup()
const one=near(90),idle=near(100),att=near(245,0,true),rare=near(196),boss=near(262)
rare.elite=true;boss.kind=3
launch(23,one,G)
assert.deepEqual(network.nodes,[one,att]);assert.equal(network.end,now+5)
assert(!idle.active&&!rare.active&&!boss.active)
assert(att.hp<att.maxhp&&one.hp<one.maxhp)
att.active=false;launch(23,one,G);assert.deepEqual(network.nodes,[one])
for(let k=0;k<6;k++)near(170+35*k,30,true)
launch(23,one,G);assert.equal(network.nodes.length,4)
setup()
const pass=near(120),hostile=near(222,0,true),outside=near(562,0,true)
webUntil=now+5;const mana=G.mp
arm(37);arm(37);assert(aiming==null&&cd[37]<=now&&webUntil>now&&G.mp===mana)
const start=pos(G.x,G.y)
skill(37,pos(G.x+800,G.y))
assert(cast&&cast.i===37);assert.equal(G.mp,mana-18);assert.equal(cd[37]-now,7)
assert(webUntil>now)
release(cast)
assert(Math.abs(dst(start,G)-420)<.01)
assert.equal(webUntil,0);assert.equal(movementRate(),1)
assert(!pass.active&&pass.hp===pass.maxhp&&hostile.hp<hostile.maxhp&&outside.hp===outside.maxhp)
setup()
const a=near(80),b=near(110),c=near(124)
b.elite=true;c.kind=3
launch(24,null,G)
for(const [q,k] of [[a,1],[b,.62],[c,.22]])assert(Math.abs(q.stun-now-1.2*k)<.00001)
now+=1.4;launch(24,null,G)
assert(Math.abs(a.stun-now-1.2*.55)<.00001)
console.log('PASS · aggro filter, passive elite/boss, chain stops, 4 targets, blink slow removal, cancellation, range, mana, cooldown, shock and resistances')
