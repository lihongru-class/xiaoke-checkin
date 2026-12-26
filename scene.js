import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const scene=new T.Scene,cam=new T.OrthographicCamera(-8,8,5,-5,.1,80),r=new T.WebGLRenderer({antialias:true,canvas:document.querySelector('canvas')})
scene.background=new T.Color('#b6e4d6')
cam.position.set(0,8,20);cam.lookAt(0,1,0)
scene.add(new T.HemisphereLight(0xfff9ed,0xffd6c5,1.92))
let sun=new T.DirectionalLight(0xfff2db,2.05);sun.position.set(-5,9,5);scene.add(sun)
function put(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
function group(p,x=0,y=0,z=0){return put(p,new T.Group,x,y,z)}
const unit=new T.SphereGeometry(1,24,16), mats={}
function mesh(p,g,c,x,y,z){return put(p,new T.Mesh(g,typeof c=='string'?mats[c]??=new T.MeshStandardMaterial({color:c}):c),x,y,z)}
function ball(p,c,x,y,z,a,b=a,d=a){let o=mesh(p,unit,c,x,y,z);o.scale.set(a,b,d);return o}
function box(p,c,x,y,z,a,b,d,s=.08){return mesh(p,new RoundedBoxGeometry(a,b,d,3,s),c,x,y,z)}
const ivory='#fff4db',wood='#d69360',mint='#85cdc0',pink='#fa918f',gold='#ffc154',brown='#562c29'
let cv=document.createElement('canvas');cv.width=cv.height=128;let ctx=cv.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#66281088');g.addColorStop(.5,'#79351948');g.addColorStop(1,'#90301900');ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
let sm=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false})
function shadow(p,x,y,z,w,h){let o=mesh(p,new T.PlaneGeometry(w,h),sm,x,y,z);o.rotation.x=-Math.PI/2;return o}
const room=group(scene),panel=group(room)
const wallWidth=16.2
const windowOpening={width:4.64,bottom:1.38,top:5.46}
const wallSections=[]
function buildWall(parent,hasWindow=false){
 const {width,bottom,top}=windowOpening
 const edge=(wallWidth-width)/2
 const sections=hasWindow?[
  [-(width+edge)/2,0,edge,16.5],[(width+edge)/2,0,edge,16.5],
  [0,0,width,bottom],[0,top,width,16.5-top]
 ]:[[0,0,wallWidth,16.5]]
 wallSections.push({parent,sections})
 for(const [x,y,w,h] of sections){
  box(parent,'#a2ded6',x,y+h/2,-6.3,w,h,.5,.012)
  for(let stripeX=-7.7;stripeX<8;stripeX+=.7){
   const start=Math.max(stripeX-.095,x-w/2),end=Math.min(stripeX+.095,x+w/2)
   if(end>start)box(parent,'#b4e6db',(start+end)/2,y+h/2,-6.047,end-start,h,.008,.003)
  }
 }
 box(parent,ivory,0,.29,-5.95,wallWidth,.58,.21)
}
buildWall(panel,true)
// Wall wings cover the edge on landscape phones.
for(const side of [-1,1]){
 box(panel,'#a2ded6',side*12.1,8.25,-6.3,8,16.5,.5)
 box(panel,ivory,side*12.1,.29,-5.95,8,.58,.21)
 for(let j=12;j<23;j++)box(panel,'#b4e6db',side*j*.7,8.25,-6.047,.19,16.5,.008,.003)
}
const plank=new RoundedBoxGeometry(6,.28,1.45,1,.026)
// One draw call for the whole wooden floor, including the edges on tall phones.
const floorboards=new T.InstancedMesh(plank,new T.MeshStandardMaterial(),35*9)
let plankIndex=0
for(let i=-8;i<27;i++)for(let j=-4;j<=4;j++){
 floorboards.setMatrixAt(plankIndex,new T.Matrix4().makeTranslation(j*6+i%2*3,-.14,i*1.45-5.4))
 floorboards.setColorAt(plankIndex++,new T.Color(['#f4c38f','#f9cf9e','#f7c897'][(i+j+15)%3]))
}
scene.add(floorboards)
let win=group(panel,0,3.42,-6.24)
box(win,wood,0,0,0,4.94,4.42,.32,.3)
box(win,ivory,0,0,.12,4.8,4.3,.34,.25)
const sky=box(win,new T.MeshBasicMaterial({color:'#92dcfa'}),0,0,.31,4.36,3.86,.1)
for(let x of [-1.3,.8])for(let i=-1;i<=1;i++)ball(win,'white',x+i*.39,x*.47,.39,.48,i?.25:.48,.05)
for(let i=-2;i<=2;i++)ball(win,i%2?'#9ad87b':'#bde687',i*.83,-1.6,.42,.62,i%2?.67:.5,.08)
const nightSky=group(win)
const moonMaterial=new T.MeshBasicMaterial({color:'#ffe0a1'})
ball(nightSky,moonMaterial,1.02,1.25,.47,.32,.32,.035)
for(const [x,y] of [[-1.65,1.35],[-.87,1.53],[-.31,.63],[.38,1.08],[1.72,.64],[1.77,1.63]]){
 ball(nightSky,moonMaterial,x,y,.47,.051,.051,.019)
}
nightSky.visible=false
for(let i of [-1,1])box(win,ivory,0,i*.98,.53,4.45,.13,.13)
box(win,ivory,0,0,.54,.15,4,.15)
box(win,ivory,0,-2.08,.5,5.32,.22,1)
// Gather the curtains under a wooden rail, leaving the clock clear.
box(win,wood,0,2.47,.73,5.56,.13,.13,.06)
for(const side of [-1,1]){
 ball(win,gold,side*2.78,2.47,.73,.14)
 for(let i=0;i<4;i++){
  const c=i%2?'#ffac82':'#ffc193'
  const x=1.64+i*.208
  box(win,c,side*x,2.39,.78,.153,.32,.13,.065)
  const pleat=box(win,c,side*(x+.215),.85,.73,.32,3.15,.35,.155)
  pleat.rotation.z=side*.141
  ball(win,c,side*(2.04+i*.161),-1.23,.72,.21,.86,.242).rotation.z=-side*(i-1.5)*.05
 }
 ball(win,gold,side*2.34,-.62,.8,.49,.131,.24)
}
let rug=group(scene)
for(let [w,h,c,y] of [[5,4.18,'#e48c75',.04],[4.94,4.13,'#ffb4a0',.085],[4.54,3.74,ivory,.12],[4.42,3.63,'#ffe6be',.15]])ball(rug,c,0,y,0,w,.07,h)
for(let i=0;i<62;i++){let a=i*Math.PI/31;ball(rug,ivory,4.73*Math.sin(a),.15,3.94*Math.cos(a),.072,.035,.072)}
let left=group(room,-5,0,-3.7),right=group(room,5,0,-4.5)
shadow(left,0,.02,0,5,4)
function flower(p,x,y,z){for(let i=0;i<5;i++)ball(p,ivory,x+.24*Math.sin(i*1.257),y+.24*Math.cos(i*1.257),z,.19);ball(p,gold,x,y,z+.12,.19)}
shadow(right,0,.02,0,5,3)
for(let i=0;i<6;i++)ball(left,i%2?'#e7a568':'#d69054',0,.14+i*.145,0,1.85+i*.04,.34,1.38+i*.04)
// Keep the original furniture footprint and turn it into an open care basket.
ball(left,'#b87546',0,.89,0,1.74,.25,1.29)
ball(left,'#e8ac71',0,.97,0,1.91,.17,1.44)
ball(left,'#9d603e',0,1.04,0,1.62,.13,1.15)
for(let i=0;i<34;i++){
 const a=i*Math.PI/17
 ball(left,i%2?'#f2c18c':'#dc9b61',1.79*Math.sin(a),.98,1.31*Math.cos(a),.149,.136,.135)
}
// Two open shelves, with a basket in each diagonal corner.
box(right,'#ac6948',0,1.61,-.55,3.28,3.1,.2)
for(const sign of [-1,1])box(right,wood,sign*1.56,1.6,0,.26,3.15,1.36,.09)
for(const y of [.14,1.61,3.14])box(right,y>3?'#ffcf93':wood,0,y,0,y>3?3.58:3.38,.24,1.56,.11)

// Each side has its own furniture group and a cutaway wall facing the room.
const sides=[room,group(scene),group(scene),group(scene)]
for(let j=1;j<4;j++){
 const side=sides[j]
 side.rotation.y=j*Math.PI/2
 const sidePanel=group(side,0,0,j%2?-1.8:0)
 buildWall(sidePanel)
}
const entry=group(sides[2],0,0,-5.7)
function star(p,x,y,z,size){
 const shape=new T.Shape()
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,r=size*(i%2?.54:1)
  shape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)
 }
 shape.closePath()
 mesh(p,new T.ExtrudeGeometry(shape,{depth:.05,bevelThickness:.04,bevelSize:.035,bevelSegments:3}),gold,x,y,z)
}
function plant(p,x,z){
 shadow(p,x,.03,z,2.4,2)
 box(p,ivory,x,.55,z,1.18,1.1,1.18,.27)
 box(p,pink,x,1.04,z,1.25,.19,1.25)
 for(let i=-2;i<=2;i++){
  const h=1.03-.1*Math.abs(i)
  ball(p,i%2?'#439c81':'#82c76b',x+i*.33,1.83-Math.abs(i)*.18,z+i*.095,.355,h,.25).rotation.z=-i*.48
 }
}
// Small physical keepsakes frame the play space. They stay clear of the clock and window.
const garland=group(panel,0,6.83,-5.67)
const cordPath=new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>new T.Vector3((i-6)*.92,.73*((i-6)/6)**2,0)))
mesh(garland,new T.TubeGeometry(cordPath,36,.025,5,false),ivory,0,0,0)
for(let i=-5;i<=5;i++){
 const x=i*.92,y=.73*(i/6)**2
 if(i%2===0){
  box(garland,ivory,x,y-.16,0,.029,.32,.03)
  star(garland,x,y-.44,0,.176)
 }else{
  const cloth=mesh(garland,new T.ConeGeometry(.33,.52,3),[mint,'#fc9b78','#ffe6ac'][Math.abs(i)%3],x,y-.24,.01)
  cloth.rotation.z=PI+i*.042
 }
}
const keepsake=group(panel,3.94,4.78,-5.84)
box(keepsake,wood,0,0,0,1.48,1.56,.14)
box(keepsake,ivory,0,0,.08,1.33,1.42,.09)
box(keepsake,'#a9dfdf',0,0,.14,1.08,1.16,.06)
ball(keepsake,gold,.17,.2,.19,.185,.185,.04)
ball(keepsake,'#81bc87',-.15,-.36,.19,.38,.21,.04)
ball(keepsake,'#58a69c',.19,-.43,.22,.33,.14,.045)
keepsake.rotation.z=-.07
const sill=group(panel,-1.21,1.52,-5.4)
box(sill,'#ef9877',0,.25,0,.46,.43,.44)
box(sill,'#ffd2a1',0,.42,0,.55,.12,.55)
for(let i=-1;i<=1;i++)ball(sill,'#68ae75',i*.145,.56,0,.085,.2,.076).rotation.z=-i*.66
flower(sill,0,.89,0)
sill.scale.setScalar(.8)
for(const side of [-1,1]){
 const rail=group(panel,side*6.53,3.85,-5.72)
 box(rail,wood,0,0,0,2.06,.15,.67)
 box(rail,ivory,0,.06,0,2.16,.1,.71)
 for(let i=-1;i<=1;i++){
  const book=box(rail,[mint,'#ffca76','#f59b81'][i+1],i*.31,.57,0,.255,.79+.12*i,.45)
  book.rotation.z=i===1?-.17:0
  box(book,ivory,0,.19,.23,.22,.065,.025)
 }
}
plant(sides[1],-4.45,-6.55)
const hits=[]
function target(model,code){
 model.traverse(o=>{if(o.isMesh&&o.material!==sm){o.userData.click=code;hits.push(o)}})
}
const taskWall=sides[2].children[0]
const board=group(taskWall,0,3.98,-5.944)
box(board,wood,0,0,0,6.74,4.56,.23,.11)
box(board,'#ffc590',0,0,.11,6.61,4.46,.14)
box(board,wood,0,-2.2,.28,6.97,.2,.61)
box(board,ivory,-2.08,-2.04,.42,.58,.094,.11)
const sheet=document.createElement('canvas')
sheet.width=1280;sheet.height=840
const pen=sheet.getContext('2d'),map=new T.CanvasTexture(sheet)
map.colorSpace=T.SRGBColorSpace
const slate=mesh(board,new T.PlaneGeometry(6.36,4.2),new T.MeshBasicMaterial({map}),0,0,.196)
target(slate,'board')
let list=[],pageIndex=0,running=null,done=[],areas=[]
function chalk(){
 const count=Math.max(1,Math.ceil(list.length/6))
 pageIndex=Math.min(pageIndex,count-1)
 areas=[]
 const text=(v,x,y,size,color=ivory)=>{pen.fillStyle=color;pen.font='bold '+size+'px "PingFang SC",sans-serif';pen.textAlign='center';pen.textBaseline='middle';pen.fillText(v,x,y)}
 pen.fillStyle='#225952';pen.fillRect(0,0,1280,840)
 text('今日任务   '+list.filter(t=>done.includes(t.id)).length+' / '+list.length,640,87,69)
 if(count>1){
  text('◀',93,90,71);text('▶',1187,90,71)
  areas.push([0,0,240,165,-1],[1040,0,240,165,1])
 }
 if(!list.length)text('请家长添加任务',640,480,65)
 list.slice(pageIndex*6,pageIndex*6+6).forEach((task,i)=>{
  const x=43+i%3*403+(i>=3&&list.length%6===5?200:0),y=175+Math.floor(i/3)*325
  const checked=done.includes(task.id),active=running===task.id
  pen.beginPath();pen.roundRect(x,y,383,295,42)
  pen.fillStyle=checked?'#bde6cc':active?'#ffd574':['#ffefd1','#dbf5eb','#ffe1dc','#deedff','#fff1ac','#f1e4ff'][i]
  pen.fill()
  const art=picture(checked?'✅':task.icon)
  if(art?.naturalWidth)pen.drawImage(art,x+103,y+9,176,167)
  else if(art)art.onload=chalk
  text(task.name.length>6?task.name.slice(0,5)+'…':task.name,x+192,y+227,56,'#44372e')
  areas.push([x,y,383,295,'task:'+(i+6*pageIndex)])
 })
 map.needsUpdate=true
}
export function updateRoom(tasks,completed,timer){
 list=tasks;done=completed;running=timer?.id
 chalk()
}
function pick(e){
 const ray=new T.Raycaster()
 const bounds=canvas.getBoundingClientRect()
 ray.setFromCamera({x:(e.clientX-bounds.left)/bounds.width*2-1,y:1-(e.clientY-bounds.top)/bounds.height*2},cam)
 const hit=ray.intersectObjects(hits,false).find(h=>{
  for(let n=h.object;n;n=n.parent)if(!n.visible)return false
  return true
 })
 if(!hit)return
 let code=hit.object.userData.click
 if(code==='board'){
  const x=1280*hit.uv.x,y=840*(1-hit.uv.y)
  const area=areas.find(([l,b,w,h])=>x>=l&&x<=l+w&&y>=b&&y<=b+h)
  if(!area)return window.roomTap('tasks')
  code=area[4]
  if(typeof code==='number'){
   const n=Math.ceil(list.length/6)
   pageIndex=(pageIndex+code+n)%n;chalk();return
  }
 }
 window.roomTap(code)
}

const base=group(scene,0,.23,0),pet=group(base),head=group(pet,0,2.37,.13),orange='#ffa842',stripe='#c4661f',milk='#fff3dc',eye='#361f23'
shadow(base,0,.01,0,3.5,2.6)
// The head and every tabby marking share the same curved surface.
const V=(...v)=>new T.Vector3(...v), {sin,cos,sqrt,abs,PI}=Math
function surface(parent,color,nu,nv,point){
 const geo=new T.PlaneGeometry(1,1,nu,nv),pos=geo.attributes.position
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const p=point(i/nu,j/nv)
  pos.setXYZ(j*(nu+1)+i,p.x,p.y,p.z)
 }
 geo.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({color,side:T.DoubleSide})
 return mesh(parent,geo,mat,0,0,0)
}
function face(a,y,offset=0){
 const q=y/1.22,k=sqrt(Math.max(0,1-q*q)),front=Math.max(0,cos(a))
 const cheek=Math.exp(-((q+.29)**2)*7)
 return V((1.458-.048*q+.036*(1-q*q))*sin(a)*k,y,1.18*cos(a)*k+.15*cheek*front**5-.075*q*front**3*k).addScaledVector(V(sin(a)*k,q,cos(a)*k),offset)
}
head.scale.set(.928,.985,.94)
const blush=new T.Color('#ff877f'),ginger=new T.Color(orange),cream=new T.Color(milk),rust=new T.Color(stripe)
const smooth=T.MathUtils.smoothstep
function coat(a,y){
 const q=abs(a),col=ginger.clone()
 const mask=(x,r)=>1-smooth(abs(x),r*.28,r*1.55)
 const brow=Math.max(mask(q,.098),mask(q-.20-.24*(1-y),.089)*smooth(y,.41,.81))*smooth(y,.24,.65)
 const cheek=Math.max(mask(y-.12*q+.046,.087),mask(y-.13*q+.326,.089))*smooth(q,.68,1.32)*(1-smooth(q,1.61,2.05))
 const back=Math.max(mask(PI-q,.16),mask(PI-q-.48,.12))*smooth(y,.02,.68)
 const bib=1-smooth(y+.41*Math.min(q,1.7)-.38*Math.exp(-q*q*38),-.5,.013)
 return col.lerp(rust,.91*Math.max(brow,cheek,back)).lerp(cream,bib).lerp(blush,.65*Math.exp(-(((q-.724)/.167)**2+((y+.261)/.089)**2)))
}
const scalp=surface(head,'white',220,112,(u,v)=>face((u-.5)*2*PI,1.22*cos(PI*v)))
let pigment=[]
for(let j=0;j<=112;j++)for(let i=0;i<=220;i++)pigment.push(...coat((i/220-.5)*2*PI,1.22*cos(PI*j/112)).toArray())
scalp.geometry.setAttribute('color',new T.Float32BufferAttribute(pigment,3))
scalp.material.vertexColors=true
function cord(p,c,points,radius){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>V(...a))),20,radius,8,false),c,0,0,0)
}
let eyes=[],feet=[],arms=[],ears=[]
const torso=group(pet)
ball(torso,orange,0,.94,-.124,.956,1.02,.905)
for(let i=0;i<2;i++)surface(torso,stripe,40,12,(u,v)=>{
 const a=PI+(u-.5)*2.33,h=.24-i*.26+.14*cos(a)+(v-.5)*.19*sin(u*PI)**.65
 const k=sqrt(1-h*h)
 return V(.969*k*sin(a),.94+1.02*h,-.124+.92*k*cos(a))
})
ball(torso,milk,0,.9,.398,.65,.81,.466)
for(let s of [-1,1]){
 // A continuous tapered, cupped ear with a recessed pink lining.
 let ear=group(head,s*.875,.755,-.17);ears.push(ear)
 ear.rotation.z=-s*.345;ear.rotation.y=s*.42;ear.rotation.x=.09
 function earPoint(a,v,inset){
  let k=sqrt(1-v)*(1.03-.04*v),f=Math.max(0,cos(a))
  return V(.61*k*sin(a),1.18*v-.29,.47*k*cos(a)-.25*k*f**4+.135*v*v+inset)
 }
 surface(ear,orange,60,36,(u,v)=>earPoint(2*PI*u,v,0))
 surface(ear,'#ed9073',36,32,(u,v)=>earPoint((u*2-1)*.91*sin(v*PI)**.34,.16+.699*v,.01))
 const socket=group(head,s*.535,.034,1.145)
 socket.scale.set(.818,.77,.64)
 socket.rotation.y=s*.346;socket.rotation.x=.12;socket.rotation.z=s*.08
 const e=group(socket);eyes.push(e)
 // One smooth eye surface keeps the iris and pupil flush in profile.
 const lens=ball(e,new T.MeshStandardMaterial({vertexColors:true,roughness:.39}),0,0,.018,.293,.322,.18)
 lens.geometry=new T.SphereGeometry(1,72,48)
 const pos=lens.geometry.attributes.position,tints=[]
 for(let j=0;j<pos.count;j++){
  const x=pos.getX(j),y=pos.getY(j),d=Math.hypot(x,y-.1)
  const iris=new T.Color('#22181a').lerp(new T.Color('#b17b36'),smooth(d,.68,.77)*(.56-.43*y))
  iris.lerp(new T.Color('#452622'),smooth(Math.hypot(x,y),.87,.96))
  tints.push(...iris.toArray())
 }
 lens.geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 ball(e,new T.MeshBasicMaterial({color:0xfffef3}),-.076,.105,.185,.05)
 ball(e,'#ffe7cc',.106,-.122,.175,.025)
 const whisker=new T.MeshBasicMaterial({color:'#fff6da',transparent:true,opacity:.6,depthWrite:false})
 for(let i=0;i<2;i++){
  const y=-.383-.094*i
  const line=cord(head,whisker,[[s*.637,y,1.137],[s*.819,y+.016-i*.038,1.036],[s*.977,y+.028-i*.089,.898]],.011)
  line.userData.noShadow=true
 }
 ball(head,milk,s*.19,-.395,1.17,.347,.27,.24)
 cord(head,brown,[[0,-.303,1.415],[s*.084,-.389,1.413],[s*.171,-.39,1.406],[s*.235,-.331,1.398]],.015)
 // Folded haunches behind the paws keep a feline silhouette in profile.
 ball(pet,orange,s*.557,.47,-.355,.45,.456,.56)
 let foot=group(pet,s*.397,.219,.34);feet.push(foot)
 ball(foot,milk,0,0,0,.37,.232,.52)
 for(let j=-1;j<=1;j++)ball(foot,milk,.149*j,-.038,.326-.034*abs(j),.136,.154,.192)
 let arm=group(pet,s*.716,1.275,.409);arms.push(arm)
 ball(arm,orange,0,-.293,.023,.309,.541,.334)
 ball(arm,milk,0,-.68,.134,.247,.236,.27)
 for(let j=-1;j<=1;j++)ball(arm,milk,.102*j,-.741,.268,.098,.119,.137)
}
ball(head,milk,0,-.42,1.079,.44,.233,.261)
const nose=ball(head,'#e57464',0,-.264,1.398,.125,.082,.065)
nose.geometry=unit.clone()
const vertices=nose.geometry.attributes.position
for(let j=0;j<vertices.count;j++)vertices.setX(j,vertices.getX(j)*(1+.53*vertices.getY(j)))
nose.geometry.computeVertexNormals()
ball(head,'#ffafa2',-.026,-.235,1.457,.029,.012,.009)
// A single curved tail, with color bands following the length of the spine.
let tail=group(pet,0,.505,-.64)
const spine=new T.CatmullRomCurve3([[0,0,0],[.35,-.16,-.53],[1.1,-.15,-.92],[1.57,.204,-1.06],[1.67,.77,-1.085],[1.44,1.094,-1.02]].map(a=>V(...a)))
const tube=new T.TubeGeometry(spine,100,.191,20,false),colors=[]
for(let i=0;i<=100;i++){
 const color=new T.Color(i>=83?milk:i%23<9?stripe:orange)
 for(let j=0;j<=20;j++)colors.push(color.r,color.g,color.b)
}
tube.setAttribute('color',new T.Float32BufferAttribute(colors,3))
mesh(tail,tube,new T.MeshStandardMaterial({vertexColors:true}),0,0,0)
ball(tail,milk,...spine.getPoint(1).toArray(),.191)
let bow=group(pet,0,1.14,.89)
for(let s of [-1,1])ball(bow,'#48bab5',s*.19,0,0,.208,.164,.088)
ball(bow,gold,0,0,.09,.119)
let hat=group(head,0,1.15,0);ball(hat,'#ffc066',0,.08,0,.78,.43,.74);ball(hat,gold,0,0,.32,.99,.08,.61);flower(hat,0,.21,.73)
import {products,symbols} from './props.js'
const kit={T,ball,box,group,ivory,pink,mint,wood,gold,brown,star}
const {apple,milk:milkBottle,cake,paper}=products(kit)
const food=[apple,milkBottle,cake]
scene.add(...food)
let meal=-1
const wallpaper=[]
const tileImage=picture('🌸')
if(tileImage){
 const swatch=document.createElement('canvas')
 swatch.width=swatch.height=256
 const tex=new T.CanvasTexture(swatch);tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(12,4)
 const paintPaper=()=>{
  const ctx=swatch.getContext('2d')
  ctx.fillStyle='#f2bcd7';ctx.fillRect(0,0,256,256)
  ctx.drawImage(tileImage,13,14,166,164,0,0,256,256)
  tex.needsUpdate=true
 }
 if(tileImage.complete)paintPaper()
 else tileImage.addEventListener('load',paintPaper)
 const material=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false})
 for(const {parent,sections} of wallSections){
  for(const [x,y,w,h] of sections){
   const geometry=new T.PlaneGeometry(w,h)
   const uv=geometry.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,((uv.getX(i)-.5)*w+x+wallWidth/2)/wallWidth,(uv.getY(i)*h+y)/16.5)
   wallpaper.push(mesh(parent,geometry,material,x,y+h/2,-6.035))
  }
 }
}
let bubbles=Array.from({length:24},()=>ball(scene,new T.MeshStandardMaterial({color:'#c1faff',transparent:true,opacity:.68}),0,0,0,.16))
const canvas=r.domElement
import {furniture} from './playroom.js'
const toysRoom=furniture(kit,{scene,cam,room,panel,left,right,sides,head,pet,target,shadow,flower,plant,bow,hat,canvas,action})
export const homeState=state=>{keepsake.visible=!state.equipped.includes('painting');toysRoom.sync(state)},playWith=toysRoom.take,putAway=toysRoom.away,companion=toysRoom.focus

let W,start=0,act=''
let viewportWidth=0,viewportHeight=0,pixelRatio=0
function resize(){
 const width=canvas.clientWidth,height=canvas.clientHeight
 const ratio=Math.min(devicePixelRatio,2)
 if(!width||!height||(width===viewportWidth&&height===viewportHeight&&ratio===pixelRatio))return
 viewportWidth=width;viewportHeight=height;pixelRatio=ratio
 const aspect=width/height,heightInRoom=Math.max(11.6,10.9/aspect)
 W=heightInRoom*aspect
 board.scale.setScalar(Math.min(1.22,W/7.04))
 Object.assign(cam,{left:-W/2,right:W/2,top:heightInRoom/2,bottom:-heightInRoom/2})
 cam.updateProjectionMatrix()
 r.setPixelRatio(ratio)
 r.setSize(width,height,false)
 const furnitureScale=Math.max(.72,Math.min(1,W/11.7))
 left.position.x=-Math.min(5.8,Math.max(2.34,W*.329))
 right.position.x=-left.position.x
 left.scale.set(furnitureScale*.94,furnitureScale,furnitureScale)
 right.scale.copy(left.scale)
 toysRoom.dial.position.y=toysRoom.frame.position.y=4.57
 garland.visible=heightInRoom>13.7
 keepsake.position.x=Math.min(4.52,W*.374)
 toysRoom.dial.position.x=-Math.min(4.55,W*.394)
 toysRoom.dial.scale.setScalar(Math.min(1.16,W/10.8))
 toysRoom.frame.scale.setScalar(Math.min(.86,W/12.6))
 toysRoom.frame.position.x=-toysRoom.dial.position.x
 rug.scale.x=Math.min(1,W/8)
}
resize()
export function action(a,foodId=-1){meal=foodId;resetIdle();act=a;start=performance.now()/1000;until=-1}
export function dress(h,b,l){base.scale.setScalar(.93+l*.054);hat.visible=!!h;wallpaper.forEach(o=>o.visible=!!b);const color=b?'#f1bbd7':'#a2ded6';const wallMaterial=mats['#a2ded6'];wallMaterial.color.set(color);cutawayMaterials.get(wallMaterial).color.set(color)}
// All resting postures share the same joints. Blend from the current pose on interruption.
const closed=eyes.map(e=>cord(e.parent,brown,[[-.235,.012,.126],[0,-.067,.174],[.235,.012,.126]],.029))
const tile=document.createElement('canvas')
tile.width=tile.height=128
const ink=tile.getContext('2d')
ink.font='900 94px Arial';ink.textAlign='center';ink.lineJoin='round'
ink.lineWidth=14;ink.strokeStyle='#fff9e6';ink.strokeText('Z',64,98)
ink.fillStyle='#506391';ink.fillText('Z',64,98)
const glyph=new T.CanvasTexture(tile);glyph.colorSpace=T.SRGBColorSpace
const dreams=[0,1,2].map(()=>{
 const z=new T.Sprite(new T.SpriteMaterial({map:glyph,depthTest:false,depthWrite:false}))
 z.renderOrder=10;pet.add(z);return z
})
let idleSince=performance.now()/1000,sit=0,lie=0,sleep=0
function resetIdle(){
 idleSince=performance.now()/1000

}
document.addEventListener('click',e=>{if(e.target.closest('button'))resetIdle()})
function rest(t,dt,a,u){
 const elapsed=toysRoom.awake()?0:roomNight?33:Math.min(23,(t-idleSince)%56)
 const blend=(x,target,k)=>T.MathUtils.lerp(x,target,1-Math.exp(-dt*k))
 const free=!a
 const stretch=a==='wake'?Math.sin(Math.PI*u/2.6):free?smooth(elapsed,49,50)*(1-smooth(elapsed,50,52)):0
 sit=blend(sit,free&&elapsed>=12&&elapsed<52?1:0,4)
 lie=blend(lie,free&&elapsed>=19&&elapsed<51?1:0,3.5)
 sleep=blend(sleep,free&&elapsed>=26&&elapsed<49?1:0,5)
 const breath=Math.sin(t*2.1),soft=1-sleep
 torso.scale.set(1+.065*sit,1-.14*sit-.21*lie+.019*breath*lie,1+.28*lie)
 torso.position.z=-.39*lie
 head.position.y+=-.30*sit-.739*lie+.24*stretch-.13*sleep-.25*lie*smooth(elapsed,22,25)*soft
 head.position.z=.13+.15*sit+.42*lie
 head.rotation.x+=.095*lie+.073*sleep-.21*stretch
 head.rotation.z+=.125*sleep+.08*sit*soft
 head.rotation.y*=soft
 bow.position.set(0,1.14-.25*sit-.4*lie,.89+.09*sit-.28*lie)
 bow.scale.setScalar(1-.9*lie)
 tail.rotation.z*=1-.76*lie
 tail.rotation.y-=.31*lie
 tail.position.y=.505+.05*lie
 eyes.forEach((e,i)=>{
  const side=i?1:-1
  closed[i].visible=sleep>.55||a==='wash'||stretch>.7
  e.visible=!closed[i].visible
  e.scale.y*=1-.89*sleep
  feet[i].position.x=side*(.397+.46*sit)
  feet[i].position.z-=.48*sit+.34*lie
  feet[i].rotation.y=side*.52*sit
  arms[i].position.set(side*(.716-.18*sit),1.275-.37*sit-.416*lie,.409+.23*sit+.17*lie+.18*stretch)
  arms[i].rotation.x=-.18*sit-.81*lie-.26*stretch
  arms[i].rotation.z+=side*(.06*sit+.14*lie+.58*stretch)
 })
 const hint=document.querySelector('#hint')
 if(hint&&pleasure<=.25){
   const note=sleep>.55?'嘘，小橘睡着啦':a==='wake'?'伸个懒腰～':lie>.85?'趴一会儿～':''
   if(hint.dataset.rest!==note)hint.dataset.rest=note
 }
 dreams.forEach((z,i)=>{
  const f=(i+(t*.81)%1)/3,size=.32+.36*f
  z.visible=sleep>.12
  z.position.set(.79+.73*f+.053*Math.sin(f*9),2.63+1.18*f,1.13)
  z.scale.setScalar(size)
  z.material.opacity=sleep*Math.min(1,7*f,7*(1-f))
  z.material.rotation=.16*Math.sin(f*7)
 })
}

let last=0
function frame(ms){
requestAnimationFrame(frame);if(document.hidden||ms-last<30||document.getElementById('story-intro'))return
let dt=Math.min(.1,(ms-last)/1000);last=ms
let t=ms/1000,u=t-start,a=u<2.6?act:'',s=Math.sin,m=Math.min(1,u*4,Math.max(0,(2.6-u)*4))
pet.rotation.y=a=='wiggle'?m*(Math.PI+.44*s(u*13)):0
pet.position.y=a=='joy'?m*.48*Math.abs(s(u*6)):0
head.position.y=2.37+.038*s(t*2)-(a=='eat'?.16*m*Math.abs(s(u*9)):0)
head.rotation.z=.046*s(t*1.8)+(a=='hi'?.19*m:0)
head.rotation.x=a=='eat'?.32*m*Math.abs(s(u*9)):-.08
tail.rotation.z=.11+.115*s(t*2.25)
tail.rotation.y=.15*s(t*1.74)
ears.forEach((e,i)=>e.rotation.x=.09+.2*Math.pow(Math.max(0,s(t*1.87+i*.77)),24))
head.rotation.y=.07*s(t*1.4)
eyes.forEach((e,i)=>{e.scale.y=a=='wash'?.1:Math.min(1,.07+Math.abs(s(t*.91))*13);feet[i].position.y=.219;feet[i].position.z=.34;arms[i].rotation.z=(i?1:-1)*(a=='hi'&&i?m*(2+.46*s(t*14)):-.146)})
rest(t,dt,a,u)
enjoy(t,dt)
if(a==='nuzzle')head.rotation.z+=m*.28*s(u*6)
if(a==='cheek'){head.rotation.y+=lean*m*.4;head.rotation.x-=m*.16}
if(a==='earL'||a==='earR'){
 const side=a==='earL'?-1:1
 ears[side<0?0:1].rotation.z-=side*m*(.34+.25*s(16*u))
 head.rotation.z+=side*m*.2
}
if(a==='pawL'||a==='pawR'){
 const side=a==='pawL'?-1:1
 const paw=arms[side<0?0:1]
 paw.rotation.x-=.74*m
 paw.rotation.z+=side*m*(1.82+.35*s(11*u))
 head.rotation.z+=side*.155*m
}
if(a==='tail'){
 tail.rotation.z+=m*(.26+.23*s(9*u))
 tail.rotation.y+=m*.42*s(6*u)
 head.rotation.y+=.68*m
}
if(a==='belly'){
 pet.position.y+=.165*m*Math.abs(s(u*9))
 head.rotation.z+=m*.21*s(u*8)
 arms.forEach((o,i)=>o.rotation.z+=(i?1:-1)*m*(.78+.28*s(10*u)))
}
toysRoom.animate(t,dt,roomNight,current,arms,base)
food.forEach((o,i)=>{
 o.visible=a==='eat'&&i===meal
 if(!o.visible)return
 const f=smooth(u,.12,1.25)
 o.position.set((1-f)*.96,1.12+f*.77,1.96)
 o.rotation.z=i===1?f*.84:.12*s(u*5)
 o.scale.setScalar(.93*smooth(u,0,.37)*(1-smooth(u,1.34,2.22)))
})
bubbles.forEach((b,i)=>{b.visible=a=='wash';if(b.visible)b.position.set(1.35*s(i*21+u),((u+i*.31)%2)*2,1.53)})
resize();orbit(dt);r.render(scene,cam)}
requestAnimationFrame(frame)
// Track strokes in the projected head ellipse, including when lying down.
canvas.style.touchAction='none'
let finger=null,lean=0,targetLean=0,pleasure=0,until=-1
// The guide uses the same orthographic projection as the front room.
export function guideTargets(){
 const {width,height}=canvas.getBoundingClientRect()
 const k=width/Math.max(8.55,10.65*width/height)
 const spot=(x,y,z,r)=>({x:width/2+x*k,y:height/2+(1.85-y+.3*z)*k/Math.hypot(1,.3),r:r*k})
 return {head:spot(0,2.72,.15,1.69),comb:spot(-1.7,1,2.5,.81)}
}
function touchPoint(e){
 const point=head.getWorldPosition(new T.Vector3()).project(cam)
 const bounds=canvas.getBoundingClientRect()
 const unit=bounds.width/W*base.scale.x*cam.zoom
 return {x:(e.clientX-bounds.left-(point.x+1)*bounds.width/2)/unit,y:(e.clientY-bounds.top-(1-point.y)*bounds.height/2)/unit}
}
function stroke(e){
 const {x}=touchPoint(e)
 targetLean=T.MathUtils.clamp(x,-1,1)
 until=performance.now()/1000+1.65
}
let yaw=0,destination=0,drag=null
const turn=PI/2
import {picture} from './pictures.js'
const roomNames=['小屋','荣誉墙','任务板','玩具柜']
const roomAt=step=>((step%4)+4)%4
let current=-1
const fill=new T.DirectionalLight(0xfff9ed,0)
scene.add(fill)
// Keep the camera angle continuous. Only wrap the index used to choose a wall.
export function goRoom(n){
 const here=yaw/turn
 destination=(n+4*Math.round((here-n)/4))*turn
}
export function turnRoom(side){
 if(drag||finger!==null)return
 destination=(Math.round(destination/turn)-side)*turn
}
function orbit(dt){
 yaw+=(destination-yaw)*(drag?.moving?1:1-Math.exp(-dt*9))
 const near=Math.round(yaw/turn)
 const idx=roomAt(near)
 const focus=smooth(1-Math.cos(yaw),0,.95)
 const height=(viewportHeight>viewportWidth*1.48?2.15:2.62)+(viewportHeight>viewportWidth*1.48?2.49:2.02)*focus
 const elevation=.30+.24*focus
 const cx=0,cz=0
 cam.position.set(cx+42*Math.sin(yaw),height+42*elevation,cz+42*Math.cos(yaw))
 cam.lookAt(cx,height,cz)
 fill.position.copy(cam.position)
 fill.intensity=roomNight?.18:focus*(.68+.43*Math.sin(yaw))
 cam.zoom=1-.085*focus
 cam.updateProjectionMatrix()
 sides.forEach((side,i)=>{
  const facing=Math.cos(i*turn-yaw)
  if(i!==0&&i!==2){side.visible=facing>.001;return}
  // Lower the window and its wall as a single cutaway before they can block the room.
  const reveal=smooth(facing,-.10,.28)
  const wallPanel=side.children[0]
  wallPanel.visible=reveal>.001
  wallPanel.position.y=-16.5*(1-reveal)
  side.visible=facing>-.10
  if(i===0)left.visible=right.visible=facing>.25
  else entry.visible=facing>0
 })
 if(current!==idx){
  current=idx
  document.body.dataset.view=idx
  for(const b of document.querySelectorAll('[data-side]')){
   const side=Number(b.dataset.side)
   const name=roomNames[roomAt(idx-side)]
   b.setAttribute('aria-label',(side<0?'向左转到':'向右转到')+name)
  }
 }
 const overlay=document.querySelector('#hint')
 if(overlay)overlay.hidden=focus>.14
}
let touchPart='head'
function petPart(e){
 const bounds=canvas.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:2*(e.clientX-bounds.left)/bounds.width-1,y:1-2*(e.clientY-bounds.top)/bounds.height},cam)
 const hit=ray.intersectObjects([head,torso,tail,...feet,...arms],true).find(h=>{
  for(let n=h.object;n;n=n.parent)if(!n.visible||n.isSprite||n.material===sm)return false
  return true
 })
 // Pad the ear tips for small fingers when the kitten is moving.
 const {x,y}=touchPoint(e)
 if(current===0&&Math.abs(Math.abs(x)-1)<.37&&y<-.86&&y>-1.66)return x<0?'earL':'earR'
 if(current===0&&lie<.2){
  if(!hit&&x>1.34&&x<1.82&&y>.48&&y<1.62)return 'tail'
  if(Math.abs(x)>.41&&Math.abs(x)<1.06&&y>1.55&&y<2.52)return x<0?'pawL':'pawR'
 }
 if(!hit)return ''
 for(let o=hit.object;o;o=o.parent){
  if(o===tail)return 'tail'
  if(o===torso)return 'belly'
  for(let i=0;i<2;i++){
   if(o===ears[i])return i?'earR':'earL'
   if(o===feet[i]||o===arms[i])return i?'pawR':'pawL'
  }
  if(o===head)return y>.15?'cheek':'head'
 }
 return ''
}
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 if(toysRoom.down(e,current))return
 if(current===0&&!Number(document.body.dataset.guide)&&toysRoom.pickUp(e))return
 touchPart=petPart(e)
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,anchor:Math.round(destination/turn),moving:false,body:touchPart}
 canvas.setPointerCapture(e.pointerId)
 if(touchPart==='head'||touchPart==='cheek'){
  finger=e.pointerId
  stroke(e)
 }
}
function trackTurn(e){
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 // Short strokes still pet the kitten. A deliberate sideways sweep turns the room.
 const threshold=drag.body?Math.min(105,viewportWidth*.22):8
 if(!drag.moving&&Math.abs(dx)>threshold&&Math.abs(dx)>Math.abs(dy)*1.2&&!Number(document.body.dataset.guide)){
  drag.moving=true
  drag.start=yaw
  finger=null
 }
 if(drag.moving){
  const travel=Math.min(450,viewportWidth*.62)
  destination=drag.start+T.MathUtils.clamp(dx/travel,-1,1)*turn
 }else if(finger===e.pointerId)stroke(e)
}
canvas.onpointermove=e=>{
 if(toysRoom.move(e))return
 if(drag?.id===e.pointerId)trackTurn(e)
}
canvas.onpointerup=e=>{
 if(toysRoom.up(e))return
 if(!drag||drag.id!==e.pointerId)return
 trackTurn(e)
 const d=drag;drag=null
 if(d.moving){
  const dx=e.clientX-d.x
  const step=Math.abs(dx)>=Math.min(65,viewportWidth*.12)?Math.sign(dx):0
  destination=(d.anchor+step)*turn
 }else if(finger===e.pointerId)window.pat(touchPart)
 else if(Math.abs(e.clientY-d.y)<12){
  if(d.body){if(lie>.4)action('wake');else window.pat(d.body)}
  else pick(e)
 }
}
canvas.onlostpointercapture=e=>{
 toysRoom.up(e,true)
 if(finger===e.pointerId){until=performance.now()/1000+1.65;finger=null}
 if(drag?.id===e.pointerId){drag=null;destination=Math.round(yaw/turn)*turn}
}
const heartCanvas=document.createElement('canvas')
heartCanvas.width=heartCanvas.height=96
const brush=heartCanvas.getContext('2d')
brush.beginPath();brush.moveTo(48,85)
brush.bezierCurveTo(-42,27,33,-9,48,26)
brush.bezierCurveTo(63,-9,138,27,48,85)
brush.lineWidth=8;brush.strokeStyle='#fff6dd';brush.stroke()
brush.fillStyle='#ff7985';brush.fill()
const heartMap=new T.CanvasTexture(heartCanvas)
heartMap.colorSpace=T.SRGBColorSpace
const hearts=[0,1,2].map(()=>{
 const heart=new T.Sprite(new T.SpriteMaterial({map:heartMap,depthTest:false,depthWrite:false}))
 heart.renderOrder=12;pet.add(heart);return heart
})
function enjoy(t,dt){
 const active=finger!==null||t<until
 pleasure+=((active?1:0)-pleasure)*(1-Math.exp(-dt*8))
 lean+=(targetLean-lean)*(1-Math.exp(-dt*7))
 const rub=pleasure*(.55*lean+.45*sin(t*5))
 head.position.x=.154*rub
 head.position.y+=pleasure*(.09+.036*sin(t*5))
 head.rotation.z-=.28*rub
 head.rotation.x-=.186*pleasure
 head.rotation.y+=.21*rub
 tail.rotation.z+=.13*pleasure*sin(t*6)
 closed.forEach((lid,i)=>{
  lid.scale.y=pleasure>.28?-1:1
  if(pleasure>.28){lid.visible=true;eyes[i].visible=false}
  ears[i].rotation.z=(i?1:-1)*(-.345-.21*pleasure)
 })
 hearts.forEach((h,i)=>{
  const f=(t*.74+i/3)%1
  h.visible=pleasure>.02
  h.position.set((i===1?-1:1)*(.88+.35*f+.12*sin(i+t*3)),head.position.y+1.27+f*.99,1.12)
  h.scale.setScalar(.29+.19*f)
  h.material.opacity=pleasure*sin(f*PI)
 })
 if(pleasure>.25){
  dreams.forEach(z=>z.visible=false)
  const hint=document.querySelector('#hint')
  if(hint&&hint.dataset.rest!=='呼噜呼噜～')hint.dataset.rest='呼噜呼噜～'
 }
}
// Soft sunlight across the play mat. Keep wall and glass out of the shadow map.
r.shadowMap.enabled=true
r.shadowMap.type=T.PCFShadowMap
sun.castShadow=true
sun.position.set(-6,10,3)
sun.shadow.mapSize.set(1024,1024)
Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.5,far:30})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.bias=-.0004
sun.shadow.normalBias=.024
sun.shadow.radius=5
sun.shadow.intensity=.48
scene.traverse(o=>{
 if(!o.isMesh||o.material.isMeshBasicMaterial)return

 o.receiveShadow=true
 o.castShadow=o.parent!==scene&&!sides.some(side=>o.parent===side.children[0])&&o.parent!==win&&o.parent!==rug&&!o.material.transparent
})
scene.children.find(o=>o.isHemisphereLight).intensity=1.55
sun.intensity=2.45
for(const p of [right,left])shadow(p,0,.025,0,6,4)
shadow(scene,0,.016,0,13,11)
for(let s of [-1,1]){
 const spot=shadow(base,s*.48,.026,.36,1.38,1.1)
 spot.material=sm
}

// Executed only by bake.cjs. No second renderer or file requests on the child's device.
export function bake(){
 const mini=new T.WebGLRenderer({alpha:true,antialias:true})
 const stage=new T.Scene(),view=new T.OrthographicCamera(-1,1,1,-1,.1,100)
 stage.add(new T.HemisphereLight(0xfffaff,0xffdece,1.85))
 const key=new T.DirectionalLight(0xfff5e7,2.37)
 key.position.set(-4,8,5);stage.add(key)
 const toys=symbols(kit)
 const objects={...toys,'🍎':apple,'🥛':milkBottle,'🍰':cake,'⚽':toysRoom.models.ball,'🧢':hat,'🌸':paper,...toysRoom.models,cat:head}
 const output={}
 for(const [id,model] of Object.entries(objects)){
  closed.forEach(lid=>lid.visible=false)
  const o=model.clone()
  o.position.set(0,0,0);o.visible=true; if(id==="⚽")o.rotation.z=.52
  o.traverse(m=>{if(m.material===sm||m.isSprite)m.visible=false})
  if(id==='cat'){o.children[head.children.indexOf(toysRoom.models.specs)].visible=false;o.children[head.children.indexOf(hat)].visible=false}
  const angle=['machine','fridge','🥛','🧢'].includes(id)?.21:0
  const tilt=id==='mat'?1.55:id==='🍰'?.39:id==='🧢'?.27:.13
  const size=192
  mini.setSize(size,size)
  stage.add(o)
  const bounds=new T.Box3().setFromObject(o)
  const center=bounds.getCenter(new T.Vector3())
  o.position.sub(center)
  const v=bounds.getSize(new T.Vector3())
  const range=Math.max(v.x,v.y)*.565
  view.position.set(9*angle,9*tilt,9);view.lookAt(0,0,0)
  view.left=view.bottom=-range;view.top=view.right=range;view.updateProjectionMatrix()
  mini.render(stage,view)
  output[id]=mini.domElement.toDataURL('image/webp',.95)
  stage.remove(o)
 }
 mini.dispose()
 return output
}

// Clip the lowered cutaway at the floor without squashing the window geometry.
const floorCut=new T.Plane(new T.Vector3(0,1,0),0)
r.localClippingEnabled=true
const cutawayMaterials=new Map()
for(const section of [panel,taskWall])section.traverse(object=>{
 if(!object.isMesh)return
 const material=object.material
 if(!cutawayMaterials.has(material)){
  const copy=material.clone()
  copy.clippingPlanes=[floorCut]
  copy.clipShadows=true
  cutawayMaterials.set(material,copy)
 }
 object.material=cutawayMaterials.get(material)
})

let roomNight=false
export function setNight(enabled){
 roomNight=enabled
 if(!enabled)action('wake')
 else act=''
 const ambient=scene.children.find(light=>light.isHemisphereLight)
 ambient.color.set(enabled?'#a7baff':'#fff9ed')
 ambient.intensity=enabled?.87:1.55
 sun.color.set(enabled?'#a3b6ff':'#fff2db')
 sun.intensity=enabled?.55:2.45
 sky.material.color.set(enabled?'#1d3269':'#92dcfa')
 nightSky.visible=enabled
}
