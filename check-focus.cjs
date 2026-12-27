const assert=require('node:assert/strict'),fs=require('node:fs')
function lib(path){
 const js=require('esbuild').buildSync({entryPoints:[path],format:'cjs',bundle:true,write:false}).outputFiles[0].text
 const module={exports:{}};new Function('module',js)(module);return module.exports
}
const {entry,shift,initBook,remember,listFor,settle,post,reverse,realLimit,begin,left,logTime}=lib('journal.js')
const {extraState,hydrate,count,habits}=lib('habits.js')
const k='2026-12-26',fri=shift(k,-1)
const s={tasks:habits(),coins:35,days:{},confirm:[],owned:[],items:[],places:{}}
entry(s,k);initBook(s,k)
assert.equal(realLimit(s),0)
assert.ok(!post(s,k,-1,'测试','real'))
assert.equal(listFor(s,k).length,5)
assert.equal(settle(s,k,[0,0],'quick').value,5)
assert.equal(settle(s,k,[0],'quick'),null)
assert.equal(settle(s,k,[1,2,3,4],'batch').value,25)
assert.equal(s.coins,65)
assert.equal(count(s),5)
assert.equal(realLimit(s),30)
const task=s.book.records[1]
assert.ok(reverse(s,task));assert.equal(s.coins,55)
assert.ok(!reverse(s,task))
assert.equal(settle(s,k,[0],'quick').bonus,5)
assert.equal(s.coins,65)
const exchange=post(s,k,-20,'绘本','real')
assert.equal(s.coins,45)
assert.ok(reverse(s,exchange));assert.equal(s.coins,65)
assert.ok(!post(s,k,-90,'积分','sub'))
assert.equal(post(s,k,-10,'小黄鸭','shop').used,10)
assert.equal(realLimit(s),30)
s.book.settings.opening=true
assert.equal(realLimit(s),55)
assert.equal(settle(s,fri,[0,1,2,3,4],'batch',true).value,30)
assert.equal(s.days[fri].done.length,5)
const sun=shift(k,1)
s.tasks[0]={id:0,times:2,week:[0],name:'自定义',pay:8,min:5,icon:'📖'}
s.confirm=[0];s.tasks.splice(1)
remember(s,sun)
assert.equal(listFor(s,sun).length,2)
assert.equal(listFor(s,shift(sun,1)).length,0)
assert.equal(listFor(s,fri)[0].name,'认真刷牙')
assert.equal(settle(s,sun,[0,-1],'quick'),null)
assert.equal(settle(s,sun,[0,-1],'batch',true).value,21)
assert.equal(count(s),12)
assert.ok(begin(s,null,5,100))
assert.ok(!begin(s,null,5,200))
assert.equal(left(s.timer,60100),240000)
s.timer.pause=240000
assert.equal(left(s.timer,5000000),240000)
logTime(s,k,5000000);logTime(s,k,6000000)
assert.equal(s.book.focus.length,1)
assert.equal(s.book.focus[0].sec,60)
assert.equal(s.book.records.reduce((v,r)=>v+r.delta,0),s.coins)
const copy=JSON.parse(JSON.stringify(s));delete copy.book
hydrate(copy,JSON.parse(JSON.stringify(extraState(s))))
assert.deepEqual(copy.book,s.book)
assert.equal(copy.tasks[0].times,2)
assert.equal(shift('2028-03-01',-1),'2028-02-29')
console.log('PASS daily slots, backfill, full day, ledger, reversal, adult, timers, save roundtrip')
const {planned}=lib('journal.js')
const fresh={coins:35,days:{},tasks:habits(),confirm:[]}
initBook(fresh,k)
fresh.tasks.push({id:10,name:'新任务',times:2,pay:2})
remember(fresh,k)
assert.equal(planned(fresh,fri),0)
assert.equal(listFor(fresh,fri).length,5)
assert.equal(planned(fresh,k),7)
assert.equal(settle(fresh,fri,[0],'batch',true).value,5)
assert.equal(planned(fresh,fri),5)
assert.equal(planned(fresh,shift(fri,-1)),0)
const next=structuredClone(fresh)
next.tasks[0].name='改后的任务'
remember(next,sun)
assert.equal(listFor(next,fri)[0].name,'认真刷牙')
assert.equal(listFor(next,sun)[0].name,'改后的任务')
console.log('PASS reporting start date and unchanged historical plans')

// Exercise the actual intro code without a network, including a broken illustration.
async function checkStory(){
 const source=require('node:fs').readFileSync('app.js','utf8')
 const code=source.slice(source.indexOf('const storyPages='),source.indexOf('function bindStoryForm('))
 const test=require('node:assert/strict')
 for(const broken of [false,true]){
  let bound=false,ready,scene={classList:{contains:()=>true}},intro={
   isConnected:true,dataset:{},setAttribute(){},querySelector(q){
    if(q==='.story-login')return null
    if(q==='.story-first')return scene
    if(q==='.story-scene')return {...scene,prepend(){ready=true}}
    return {focus(){}}
   }
  }
  const context={Image:class{set src(url){queueMicrotask(()=>broken?this.onerror():this.onload())}},
   Audio:class{pause(){}},s:{sound:false},document:{createElement:()=>intro,body:{append(){}}},
   user:null,authAvailable:false,$:()=>null,matchMedia:()=>({matches:true}),setTimeout,clearTimeout,
   stopVoice(){},speak(){},iconHTML:()=>'<img>',bindStoryForm(){bound=true}}
  require('node:vm').runInNewContext(code+'\nshowStory()',context)
  for(const line of ['嗨，你来啦','来接球吧','给我取个名字吧']){
   ready=false
   await intro.onclick()
   test.ok(intro.innerHTML.includes(line))
   test.equal(ready,!broken)
   test.equal(intro.innerHTML.includes('story-placeholder'),broken)
  }
  test.ok(bound)
 }
 console.log('PASS story navigation with loaded and failed illustrations')
}
checkStory().catch(e=>{console.error(e);process.exitCode=1})

// Exercise the production camera and pointer handlers with a renderer-free canvas.
function checkOrbit(){
 const assert=require('node:assert/strict')
 const src=require('node:fs').readFileSync('scene.js','utf8')
 const camera=src.slice(src.indexOf('let yaw='),src.indexOf('function petPart('))
  .replace("import {picture} from './pictures.js'",'').replaceAll('export function','function')
 const handlers=src.slice(src.indexOf('canvas.onpointerdown'),src.indexOf('const heartCanvas'))
 const noop=()=>{},canvas={setPointerCapture:noop},dataset={}
 const ctx={window:{pat:noop},performance,PI:Math.PI,canvas,viewportWidth:390,viewportHeight:844,portrait:1,finger:null,roomNight:false,
  T:{DirectionalLight:class{position={copy:noop}},MathUtils:{clamp:(v,l,h)=>Math.max(l,Math.min(v,h))}},
  scene:{add:noop},sides:[],smooth:()=>0,cam:{position:{set:noop},lookAt:noop,updateProjectionMatrix:noop},
  document:{body:{dataset},querySelectorAll:()=>[],querySelector:()=>null},
  toysRoom:{down:noop,pickUp:noop,move:noop,up:noop},petPart:()=>'',pick:noop,stroke:noop}
 const api=require('node:vm').runInNewContext(camera+handlers+'\n;({orbit,turnRoom,goRoom,angle:()=>destination/turn})',ctx)
 const check=index=>{api.orbit(5);assert.equal(dataset.view,index)}
 function swipe(dx){
  const e={isPrimary:true,button:0,pointerId:1,clientX:190,clientY:280}
  canvas.onpointerdown(e)
  e.clientX+=dx
  canvas.onpointermove(e);api.orbit(.01)
  canvas.onpointerup(e);canvas.onlostpointercapture(e)
 }
 check(0)
 for(const d of [-1,1]){
  for(let i=1;i<=12;i++){swipe(d*132);check((i*d+12)%4)}
  for(let i=1;i<=8;i++){api.turnRoom(d);check((8-i*d)%4)}
 }
 swipe(18);check(0)
 swipe(-86);check(3)
 const before=api.angle()
 api.goRoom(0);assert.ok(Math.abs(api.angle()-before)<=1.01);check(0)
 for(let i=0;i<4;i++)api.turnRoom(-1)
 check(0)
 ctx.petPart=()=> 'head'
 swipe(162);check(1)
 dataset.guide=1;swipe(-155);check(1)
 console.log('PASS continuous left/right rotation, short drags, home, fast taps, kitten and guide')
}
checkOrbit()
