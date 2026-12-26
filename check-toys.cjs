// Use the real room meshes, raycaster and camera without starting WebGL.
const fs=require('node:fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('scene.js','utf8')
 .replace(/r=new T.WebGLRenderer\(.*$/m,'r=renderer')+
 '\nexport {scene,cam,garland,orbit,resize,calendar,right,left,head,toysRoom,fridge,machine,studyRoom,shelf,arms,base,scalp,tube,furParts}'
const js=require('esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},format:'cjs',bundle:true,write:false}).outputFiles[0].text
const noop=()=>{},ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop})
const canvas={style:{},clientWidth:390,clientHeight:844,setPointerCapture:noop,getBoundingClientRect(){return {width:this.clientWidth,height:this.clientHeight,left:0,top:0}}}
const document={createElement:()=>({getContext:()=>ctx}),body:{dataset:{}},querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop}
const renderer={domElement:canvas,shadowMap:{},setPixelRatio:noop,setSize:noop}
const mod={exports:{}},win={}
new Function('matchMedia','module','renderer','document','window','Image','requestAnimationFrame','devicePixelRatio',js)(()=>({matches:true}),mod,renderer,document,win,class{addEventListener(){}},noop,1)
const api=mod.exports,{scene,cam,left,right,calendar,head}=api
let state={owned:[],equipped:[],places:{},medals:{},hooks:[],guide:0},event=''
function paint(){api.resize();api.orbit(2);scene.updateMatrixWorld();cam.updateMatrixWorld()}
function sync(){api.homeState(state);paint()}
function pos(model,x=0,y=0,z=0){
 const p=model.localToWorld(model.position.clone().set(x,y,z)).project(cam)
 return [(1+p.x)*canvas.clientWidth/2,(1-p.y)*canvas.clientHeight/2]
}
win.roomTap=code=>{event=code;if(code.startsWith('pickup:'))api.playWith(code.split(':')[1])}
function store(id,loc){state.places[id]=loc;api.putAway();sync()}
win.placeToy=(id,loc)=>{event='place';store(id,loc)}
win.used=(id,loc)=>{event='used';store(id,loc)}
win.tidy=id=>{event='tidy';store(id,'box')}
win.cancelToy=()=>{event='cancel';api.putAway();sync()}
win.pat=()=>{event='pat'}
win.hang=(id,slot)=>{event='hang:'+id+':'+slot}
function reachable(model,x=0,y=0,z=0,edge=22){
 const [px,py]=pos(model,x,y,z)
 const {clientWidth:w,clientHeight:h}=canvas
 assert.ok(px>=edge&&px<=w-edge&&py>=edge&&py<=h-edge,'outside '+w+'x'+h+' at '+px+', '+py)
 if(h/w>1.25)assert.ok(py>=92&&py<=h*.73,'under controls '+w+'x'+h+' at '+px+', '+py)
 return [px,py]
}
function drag(start,end=start,cancel=false){
 event=''
 const e={pointerId:1,button:0,isPrimary:true,clientX:start[0],clientY:start[1],timeStamp:1}
 canvas.onpointerdown(e)
 Object.assign(e,{clientX:end[0],clientY:end[1],timeStamp:320})
 canvas.onpointermove(e)
 if(!cancel)canvas.onpointerup(e)
 canvas.onlostpointercapture(e)
 paint()
 return event
}
const toy=()=>scene.children.find(o=>o.isGroup&&o.visible&&o.children[0]?.geometry===api.toysRoom.models.comb.children[0].geometry)
for(const [width,height] of [[390,844],[320,568],[375,667],[360,800],[430,932],[768,1024],[1280,720],[844,390]]){
 canvas.clientWidth=width;canvas.clientHeight=height
 state.places={};state.open=[];state.equipped=[];sync()
 api.dress(false,false,1)
 const {desk,bookcase,tent,badges}=api.studyRoom
 const {dial,bottle,honors,frame,models}=api.toysRoom
 assert.ok(api.machine.visible&&!api.shelf.visible)
 assert.ok(Object.values(api.studyRoom.badges).every(o=>o.visible))
 api.goRoom(1);paint()
 assert.equal(desk.parent,bookcase.parent)
 assert.equal(api.shelf.parent,desk.parent)
 assert.equal(frame.parent,desk.parent)
 assert.equal(drag(reachable(bookcase,0,3,.78)),'library')
 assert.equal(drag(reachable(badges.library)),'library')
 assert.equal(drag(reachable(desk,0,2.04,.3)),'tasks')
 reachable(bookcase,-1.99,4.11,0,3);reachable(desk,1.83,1.8,0,3)
 api.goRoom(2);paint()
 assert.equal(drag(reachable(api.fridge,0,3,.94)),'feed')
 assert.equal(drag(reachable(api.machine,0,3,.6)),'surprise')
 assert.equal(drag(reachable(badges.feed)),'feed')
 assert.equal(drag(reachable(badges.surprise)),'surprise')
 reachable(api.fridge,-1.58,3,0,3);reachable(api.machine,1.66,2,0,3)
 api.goRoom(3);paint()
 assert.equal(honors.parent,tent.parent)
 assert.equal(drag(reachable(tent,0,2,1.4)),'tent')
 assert.equal(drag(reachable(badges.tent)),'tent')
 assert.equal(drag(reachable(honors)),'history')
 reachable(tent,-2.16,.05,1.27,3);reachable(honors,3.79,0,0,3)
 state.hooks=[0];state.medals={0:true};sync()
 assert.equal(drag(reachable(models.medal0,0,-.85,.13),reachable(honors,2.43,-1.23,.44)),'hang:0:7')
 state.hooks=[];state.medals={};sync()
 state.open=['library','feed','tent','surprise'];state.equipped=['books'];sync()
 assert.ok(Object.values(api.studyRoom.badges).every(o=>!o.visible))
 assert.equal(drag(pos(api.studyRoom.tent,0,2,1.4)),'tent')
 const orange=api.scalp.geometry.attributes.color.array.slice()
 const tail=api.tube.attributes.color.array.slice()
 state.blue=true;sync()
 assert.ok(api.furParts.length>5)
 assert.notDeepEqual(api.scalp.geometry.attributes.color.array,orange)
 assert.notDeepEqual(api.tube.attributes.color.array,tail)
 state.blue=false;sync()
 assert.deepEqual(api.scalp.geometry.attributes.color.array,orange)
 assert.deepEqual(api.tube.attributes.color.array,tail)
 assert.ok(api.shelf.visible)
 state.equipped=[];sync();assert.ok(!api.shelf.visible)
 api.goRoom(0);paint()
 api.updateRoom([{id:1}],[1])
 assert.equal(drag(reachable(calendar)),'tasks')
 assert.equal(drag(reachable(dial)),'clock')
 assert.equal(drag(reachable(bottle,0,.65,0)),'wish')
 if(api.garland.visible)assert.ok(pos(api.garland,4.6,.51)[1]>height*.024+55)
 const guide=api.guideTargets()
 for(const [model,spot] of [[calendar,guide.calendar],[head,guide.head]]){
  const [x,y]=pos(model)
  assert.ok(Math.hypot(x-spot.x,y-spot.y)<1)
 }
 if(height/width>2){
  assert.ok(width/(cam.right*2)>1.25*width/10.9)
  assert.ok(guide.head.r>width*.22)
  assert.ok(pos(dial)[0]>width*.1)
  assert.ok(pos(calendar,.96,0,0)[0]<width)
 }
 assert.equal(drag(pos(right,-.72,2.25,.5)),'care')
 const table=pos(left,0,1.42,.04),near=pos(scene,-2.52,.53,2.6)
 assert.equal(drag(table,near),'place')
 assert.equal(state.places.comb.surface,'floor')
 assert.ok(Math.abs(state.places.comb.x+2.52)<.1)
 const first=pos(toy())
 assert.equal(drag(first,pos(scene,2.86,.53,3.1)),'place')
 assert.ok(state.places.comb.x>2.6)
 const before=pos(toy())
 for(let i=1;i<=4;i++){api.goRoom(i%4);paint()}
 state=JSON.parse(JSON.stringify(state));sync()
 assert.ok(Math.hypot(...pos(toy()).map((n,i)=>n-before[i]))<.01)
 for(const [surface,target] of [['table',pos(left,.74,1.16,0)],['upper',pos(right,.72,2.21,.25)],['lower',pos(right,-.72,.77,.25)],['top',pos(right,.45,3.27,0)]]){
  assert.equal(drag(pos(toy()),target),'place',surface)
  assert.equal(state.places.comb.surface,surface)
 }
 assert.equal(drag(pos(toy()),near,true),'cancel')
 assert.equal(state.places.comb.surface,'top')
 assert.equal(drag(pos(toy())),'tidy')
 assert.equal(state.places.comb,'box')
 api.playWith('comb');assert.equal(drag(near),'place')
 assert.equal(drag(pos(toy()),pos(head)),'used')
 assert.equal(state.places.comb.surface,'floor')
 const meshes=[]
 scene.traverseVisible(o=>{if(o.geometry===api.toysRoom.models.comb.children[0].geometry)meshes.push(o)})
 assert.equal(meshes.length,1)
 const brush=toy()
 for(let i=0;i<80;i++){
  api.toysRoom.animate(i/30,1/30,false,0,api.arms,api.base)
  paint()
  let n=0
  scene.traverseVisible(o=>{if(o.geometry===api.toysRoom.models.comb.children[0].geometry)n++})
  assert.equal(n,1)
  if(i===25){
   const center=head.getWorldPosition(head.position.clone())
   const heightAboveHead=(brush.position.y-center.y)/api.base.scale.y
   assert.ok(heightAboveHead>1.42&&heightAboveHead<1.53)
  }
 }
 assert.ok(brush.position.y<1)
 assert.equal(drag(pos(toy()),pos(right,-.72,2.25,.5)),'tidy')
 state.places.comb='floor';sync();assert.equal(drag(pos(toy())),'tidy')
 if(width<=.8*height){
  for(const sign of [-1,1]){
   state.places.comb={surface:'floor',x:sign*5.2,z:5.5};sync()
   const x=pos(toy())[0]
   assert.ok(Math.min(x,width-x)>width*.02+58)
   assert.equal(drag(pos(toy())),'tidy')
  }
 }
 console.log('PASS',width,height,'lock tags, desk, medals, clock, guide, fridge, single comb, machine, bookcase, tent, coats, shelf, calendar, cabinet, floor, furniture, cancel, cat, tidy and rotation')
}
