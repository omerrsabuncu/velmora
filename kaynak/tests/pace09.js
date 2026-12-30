const worth=i=>[29,30].includes(i)?spells[i].f/4:spells[i].f
// Seeded combat trials. Same game functions for cast, collision, control, mitigation, mana and damage.
// The dummy is stationary; hero is stationary too. A second series uses live enemies.
;console.log(JSON.stringify((() => {
  const failure = []
  let seed = 82081
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // This test owns the last page in the process. Skip audiovisual output, persistence and loot rolls.
  save = record = effect = burst = toast = floating = impactFeedback = tone = () => {}
  kill = (m) => {
    m.dead = true
    m.active = false
    m.pending = null
    if (target === m) target = null
  }
  defeat = () => {
    gameOver = true
  }
  let trials = 0
  function run(l, branch, type = 'normal', n = 1, live = false, gear = 'mid', build = 'mixed', kite=false) {
    trials++
    G = fresh()
    G.bag=potions.map(id=>({id,n:250}))
    const [hpId,mpId]=supplies(l<=7?1:l<=18?5:10)
    clearMagic()
    G.level = l
    G.main=l>=5?branch:0
    const pts=statBudget(l)
    const paper=build==='paper'
    const mind=paper?(pts>=90?10:pts>=60?5:0):min(45,Math.floor(pts/2))
    G.base[3]+=mind
    G.base[4]+=pts-mind
    const weapon=paper?'soul':'lens'
    const top=paper?'raven':'astral'
    const ids=Array.isArray(gear)?gear:gear==='starter'?[]:[
       ...(l>=5?['oak~3']:[]),
       ...(l>=15?['branch']:[]),
       ...(l>=22?[weapon+'~3']:[]),
       ...(l>=22&&gear==='high'?[top+'~6']:[])
    ]
    for(const id of ids)if(meets(items[id]))G.worn[items[id].slot]=id
    const order=[...chapters[branch],0,1,2].filter(i=>learnable(i)&&spells[i].f&&i!==37)
      .sort((a,b)=>worth(b)-worth(a))
    order.push(5)
    G.x = areas[8].x
    G.y = areas[8].y
    G.zone = 8
    st = totals()
    G.hp = st.hp
    G.mp = st.mp
    now = 100
    trap = 999
    due = []
    cast = intention = go = target = venom = null
    player = { d: 0, step: 0 }
    webUntil = shield = charge = guardEnd = 0
    locks = 0
    cd.fill(0)
    gameOver = false
    stopPath()
    const species =
      type === 'boss'
        ? l === 10
          ? 'alpha'
          : 'emperor'
        : type === 'heavy'
          ? 'frost'
          : type === 'weak'
            ? 'moth'
            : 'ram'
    monsters = Array.from({ length: n }, (_, j) =>
      monster(
        {
          x: G.x + (n > 1 ? 196 : 244),
          y: G.y + (j - (n - 1) / 2) * 48,
          zone: 8,
          species,
          level: l,
          elite: type === 'elite',
        },
        j,
      ),
    )
    for (const m of monsters) {
      m.roam = 999
      if (live && n > 1) {
        m.active = true
        m.specialAt = now + 2
      }
    }
    let pot = 0,
      hpot = 0,
      casts = 0,
      mp = 0,
      hurtTaken = 0
    for (let step = 0; step < 15000 && !gameOver && monsters.some((m) => !m.dead); step++) {
      now += 0.04
      if (!target || target.dead) target = monsters.filter((m) => !m.dead).sort((a, b) => a.hp - b.hp)[0]
      if(kite && target && dst(G,target)<208 && dst(G,monsters[0].home)<1410){
        move(G,Math.PI,300*(cast?.42:1),.04)
      }
      if (!cast && !voltage && !breath && now >= locks && target) {
        const mix = n > 1 ? [...order.filter((i) => spells[i].rad || i === 23 || [10, 29, 30].includes(i)), ...order] : order
        if(n>1 && G.hp<st.hp*.96 && learnable(3) && guardEnd<now)mix.unshift(3)
        const i = mix.find((i) => cd[i] <= now && G.mp >= spells[i].mp && (spells[i].range||spells[i].rad>=dst(G,target)) && (spells[i].mode!=='unit'||spells[i].range>=dst(G,target)))
        if (i != null) {
          skill(i, target)
          if (cast||voltage) {
            casts++
            mp += spells[i].mp
          }
        }
      }
      if (cast && now >= cast.end) release(cast)
      breathStep(0.04)
      while (due.some((p) => p.at <= now))
        due
          .splice(
            due.findIndex((p) => p.at <= now),
            1,
          )[0]
          .run()
      if (target && target.dead) target = null
      for (const m of monsters)
        if (!m.dead) {
          if (live) think(m, 0.04)
          else if (m.active && m.fire > now && now >= m.tick) {
            m.tick++
            hurt(m, m.burn, colors[1])
          }
        }
      G.mp = min(st.mp, G.mp + 0.04 * (st.regen))
      if (!gameOver && now >= cd[6]) {
        if (live && G.hp < st.hp * 0.69) {
          potion(hpId)
          hpot++
        } else if (G.mp < st.mp * 0.26) {
          potion(mpId)
          pot++
        }
      }
    }
    return {
      sec: now - 100,
      mp,
      casts,
      pot,
      hpot,
      dead: gameOver,
      hp: G.hp,
      hpUse: hpot + (st.hp - G.hp) / items[hpId].value,
      mpUse: pot + (st.mp - G.mp) / items[mpId].value,
    }
  }
  function mean(args, repeats = 12) {
    const a = Array.from({ length: repeats }, () => run(...args))
    const avg = (k) => +(a.reduce((sum, r) => sum + Number(r[k]), 0) / repeats).toFixed(2)
    return ['sec', 'mp', 'casts', 'pot', 'hpot', 'dead'].map(avg)
  }
  const statsReport=[]
  for(const build of ['normal','paper']){
   for(const b of [1,2,3]){
     const times=[], checkpoints=[]
     let secs=0
     for(let l=1;l<=35;l++){
       const r=mean([l,b,'normal',1,true,'mid',build],8)
       if([1,5,10,15,20,24,25,30,34,35].includes(l))times.push(r[0])
       if([5,10,15,20,25,30,35].includes(l))checkpoints.push(round(secs/60))
       secs+=targetKills(l)*(r[0]+3.5)
     }
     const gearTests=['starter','mid','high'].map(g=>mean([30,b,'normal',1,true,g,build],12))
     const packs=[1,3,5].map(n=>mean([24,b,'normal',n,true,'mid',build],12))
     const moving=[3,5].map(n=>mean([24,b,'normal',n,true,'mid',build,true],12))
     const bosses=[mean([10,b,'boss',1,true,'mid',build],4),mean([35,b,'boss',1,true,'mid',build],4)]
     statsReport.push({build,b,times,checkpoints,gearTests,packs,moving,bosses})
   }
  }
  // Only random gear obtained during progression. No free weapons at level checkpoints.
  const dropRuns=[]
  for(const branch of [1,2,3]){
    const found=new Set(), acquisition=[]
    let sec=0,mid=0
    for(let l=1;l<=34;l++){
      const z=areas.findLastIndex(a=>a.low<=l)
      const kills=targetKills(l)
      for(let k=0;k<kills;k++){
        const before=G.worn[0]
        const r=run(l,branch,'normal',1,true,[...found].sort((a,b)=>items[a].bonus.atk-items[b].bonus.atk))
        sec+=r.sec+3.5
        if(G.worn[0]!==before)acquisition.push([l,k,G.worn[0]])
        const species=habitats[z][k%3][0]
        const id=equipmentRoll({species})
        if(id&&items[id].slot===0)found.add(id)
      }
      if(l===24)mid=round(sec/60)
    }
    dropRuns.push({branch,mid,end:round(sec/60),acquisition})
  }
  return {trials,statsReport,dropRuns}
})()))
