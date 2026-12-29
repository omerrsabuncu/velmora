const sharp=require('sharp'),fs=require('fs')
;(async()=>{
const rect=require('./layout.json'),tiles=[]
for(let s=0;s<2;s++){
const {data,info}=await sharp('terrain/source/set'+s+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true})
const size=info.width
for(let i=0;i<16;i++){
 const x=i%4*314,y=Math.floor(i/4)*314,k=s*16+i
 const buf=Buffer.alloc(314*314*4)
 let x0=314,x1=0,y0=314,y1=0
 for(let j=0;j<314;j++)for(let a=0;a<314;a++){
 const u=Math.round((i%4)*size/4)+a,v=Math.round(Math.floor(i/4)*size/4)+j
 if(u>=size||v>=size)continue
 const b=(u+v*size)*4,z=(j*314+a)*4
 let alpha=data[b+3]
 // Remove faint matte from translucent margin during packing.
 if(s)alpha=Math.round(Math.min(255,Math.max(0,(alpha-217)*7.1)))
 else alpha=Math.min(255,Math.max(0,(alpha-39)*1.25))
 if(!alpha)continue
 if(k===19&&v<83&&data[b+1]-data[b]<22)continue
 if(k===19&&v>160&&(a<23||a>290))continue
 if(s&&k!==19&&a<6)continue
 data.copy(buf,z,b,b+3);buf[z+3]=alpha
 if(alpha>125){x0=Math.min(a,x0);x1=Math.max(a,x1);y0=Math.min(j,y0);y1=Math.max(j,y1)}
 }
 rect[24+k]=[x+x0,y+s*1256+y0,x1-x0+1,y1-y0+1]
 tiles.push({input:buf,raw:{width:314,height:314,channels:4},top:y+s*1256,left:x})
}
}
const full=await sharp({create:{width:1256,height:2512,channels:4,background:'#0000'}}).composite(tiles).png().toBuffer()
await sharp(full).webp({quality:93}).toFile('art/realm.webp')
await sharp(full).extract({left:0,top:2198,width:1256,height:314}).resize(512).webp({quality:94}).toFile('art/seals.webp')
fs.writeFileSync('terrain/rect.json',JSON.stringify(rect))
console.log(rect.slice(40))
})()
