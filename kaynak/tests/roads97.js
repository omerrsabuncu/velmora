console.log('zone, nav, destination distance, path length, monsters')
for(const dest of [...areas,...citizens]){
 const r=route(G,dest,true),p=r.at(-1)||G
 console.log(dest.name,zoneAt(dest.x,dest.y),onFloor(null,dest.x,dest.y),round(dst(p,dest)),r.length,spawn.filter(s=>s.zone===areas.indexOf(dest)).length)
}
console.log('elite',spawn.filter(o=>o.elite).length,'valid',valid(G))
for(const z of areas)for(const q of areas){
 let u=z
 for(let v of route(z,q,true)){assert(walkLine(u,v));u=v}
 assert(dst(u,q)<1,q.name)
}
console.log("121 roads OK")
console.log('drops',Object.keys(bestiary).map(k=>Object.keys(fieldDrops[k]).length+3+extras(k,false).length),'elites',Object.values(eliteDrops).map(p=>Object.keys(p).length+5))
