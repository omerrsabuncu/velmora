// Run the delivered inline bundle offline with native Canvas. No DOM layout claims.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const file=fs.readFileSync(path.join(__dirname,'../Velmora_0_9_7.html'),'utf8')
const code=file.slice(file.indexOf('<script>')+8,file.lastIndexOf('</script>'))
const elem=()=>({dataset:{},classList:{add(){},toggle(){},remove(){},contains(){return false}},style:{setProperty(){}},addEventListener(){},append(){},after(){},replaceChildren(){},insertAdjacentHTML(){},querySelector(){return elem()},querySelectorAll(){return []},remove(){},children:Array.from({length:5},()=>({classList:{toggle(){}},querySelector(){return elem()}})),firstElementChild:{style:{}},lastChild:{},getBoundingClientRect(){return {width:980,height:460}},hidden:false})
const canvas=()=>Object.assign(createCanvas(960,540),{addEventListener(){},style:{},dataset:{},classList:{toggle(){}}})
const elements=new Map()
const document={body:elem(),fonts:{load:async()=>{}},createElement:n=>n==='canvas'?canvas():elem(),addEventListener(){},hidden:false,getElementById(id){if(['pouchDetail','deal'].includes(id))return null;
 if(!elements.has(id))elements.set(id,['world','mini','mapcanvas'].includes(id)?canvas():elem())
 return elements.get(id)
}}
const localStorage={data:{'Velmora:slot:87':'old87'},getItem(k){return this.data[k]},setItem(k,v){this.data[k]=v}}
const window={addEventListener(){},devicePixelRatio:1}
const root=path.join(__dirname,'..')
const args={window,document,devicePixelRatio:1,localStorage,innerHeight:770,innerWidth:1366,requestAnimationFrame(){},assert,loadImage,fs}
const body=code.slice(0,code.lastIndexOf('init().catch'))
const main=fs.readFileSync(path.join(__dirname,process.argv[2]||'logic09.js'),'utf8')
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor
new AsyncFunction(...Object.keys(args),body+`
await Promise.all(Object.entries(DATA).map(async ([k,s])=>images[k]=await loadImage(Buffer.from(s.split(',')[1],'base64'))))
makeGrids()
assignHabitats()
seedCamps()
buildAtlas()
resize()
session=1
enter(G.zone,G.x,G.y,true)
console.log('Loaded',Object.keys(images).length,'textures,', monsters.length,'enemies.')
`+main)(...Object.values(args)).catch(e=>{console.error(e.stack);process.exitCode=1})
