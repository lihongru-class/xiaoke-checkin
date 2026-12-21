import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const scene=new T.Scene,cam=new T.OrthographicCamera(-8,8,5,-5,.1,80),r=new T.WebGLRenderer({antialias:true,canvas:document.querySelector('canvas')})
cam.position.set(0,8,20);cam.lookAt(0,1,0)
scene.add(new T.HemisphereLight(0xfff9ed,0xffd6c5,1.92))
let sun=new T.DirectionalLight(0xfff2db,2.05);sun.position.set(-5,9,5);scene.add(sun)
function put(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
function group(p,x=0,y=0,z=0){return put(p,new T.Group,x,y,z)}
const unit=new T.SphereGeometry(1,32,22), mats={}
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
  [-(width+edge)/2,0,edge,11.5],[(width+edge)/2,0,edge,11.5],
  [0,0,width,bottom],[0,top,width,11.5-top]
 ]:[[0,0,wallWidth,11.5]]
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
for(let i=-9;i<19;i++)for(let j=-3;j<=3;j++)box(scene,['#f4c38f','#f9cf9e','#f7c897'][(i+j+15)%3],j*6+i%2*3,-.14,i*1.45-5.4,6,.28,1.45,.026)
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
for(let s of [-1,1])for(let i=0;i<4;i++){let x=s*(1.85+i*.24);ball(win,i%2?'#ffac82':'#ffc193',x,.96,.65,.26,1.86,.21).rotation.z=s*.23;ball(win,'#ffad83',s*2.52+(i-2)*.2,-1.26,.65,.24,.82,.23);ball(win,gold,s*2.49,-.65,.74,.57,.15,.22)}
let rug=group(scene)
for(let [w,h,c,y] of [[5,4.18,'#e48c75',.04],[4.94,4.13,'#ffb4a0',.085],[4.54,3.74,ivory,.12],[4.42,3.63,'#ffe6be',.15]])ball(rug,c,0,y,0,w,.07,h)
for(let i=0;i<62;i++){let a=i*Math.PI/31;ball(rug,ivory,4.73*Math.sin(a),.15,3.94*Math.cos(a),.072,.035,.072)}
let left=group(room,-5,0,-3.7),right=group(room,5,0,-4.5)
shadow(left,0,.02,0,5,4)
for(let i=0;i<6;i++)ball(left,i%2?'#e7a568':'#d69054',0,.14+i*.145,0,1.85+i*.04,.34,1.38+i*.04)
// Keep the original furniture footprint and turn it into an open care basket.
ball(left,'#b87546',0,.89,0,1.74,.25,1.29)
ball(left,'#e8ac71',0,.97,0,1.91,.17,1.44)
ball(left,'#9d603e',0,1.04,0,1.62,.13,1.15)
for(let i=0;i<34;i++){
 const a=i*Math.PI/17
 ball(left,i%2?'#f2c18c':'#dc9b61',1.79*Math.sin(a),.98,1.31*Math.cos(a),.149,.136,.135)
}
const towel=box(left,'#ffd0bd',-.72,1.28,-.26,1.23,.46,1.14,.19)
towel.rotation.y=-.23
box(left,'#fff2dc',-.72,1.51,-.26,1.13,.12,1.04,.054).rotation.y=-.23
const sponge=box(left,'#ffb462',.69,1.36,.28,1.02,.4,.87,.17)
sponge.rotation.y=.23
for(let i=0;i<6;i++)ball(left,'#e88b46',.45+i%3*.23,1.563,.1+Math.floor(i/3)*.29,.05,.017,.048)
ball(left,mint,.65,1.49,-.62,.478)
ball(left,ivory,.53,1.7,-.216,.16,.112,.056)
const comb=group(left,-.29,1.41,.72)
comb.rotation.y=.47
box(comb,'#a883ca',0,0,0,1.28,.16,.27,.076)
for(let i=-4;i<=4;i++)box(comb,'#c3a2e3',i*.13,0,.187,.085,.127,.29,.037)
function flower(p,x,y,z){for(let i=0;i<5;i++)ball(p,ivory,x+.24*Math.sin(i*1.257),y+.24*Math.cos(i*1.257),z,.19);ball(p,gold,x,y,z+.12,.19)}
shadow(right,0,.02,0,5,3)
box(right,wood,0,1.07,0,3.4,2.14,1.36,.16)
box(right,'#ac6948',0,1.1,.65,3,.0+1.66,.1)
box(right,'#ffcf93',0,2.16,0,3.65,.23,1.6)
for(let i=0;i<4;i++)box(right,[pink,mint,gold,ivory][i],i*.32-.96,.92,.57,.31,1.24-i*.1,.7).rotation.z=.08
box(right,mint,.84,.79,.61,1.21,.97,.86,.13);box(right,ivory,.84,.9,1.05,.56,.23,.04)
box(right,pink,.79,2.65,0,1,.85,.91,.22)
for(let i=-2;i<=2;i++)ball(right,i%2?'#479977':'#8ac575',.79+i*.28,3.39-Math.abs(i)*.1,0,.23,.65,.23).rotation.z=-i*.52
ball(right,gold,-.64,2.73,0,.48);ball(right,gold,-.44,3.16,0,.34);ball(right,brown,-.38,3.22,.31,.047);ball(right,'#ef7944',-.18,3.1,.23,.23,.085,.15)
// Hang the pictures on the wall so they follow its cutaway during rotation.
for(const [x,y,color] of [[-4.48,3.62,'#ffc678'],[4.48,4.42,mint]]){
 const frame=group(panel,x,y,-5.98)
 box(frame,wood,0,0,0,2,1.88,.17)
 box(frame,ivory,0,0,.1,1.81,1.69,.08)
 box(frame,color,0,0,.18,1.53,1.41,.07)
 flower(frame,0,0,.28)
}
// Each side has its own furniture group and a cutaway wall facing the room.
const sides=[room,group(scene),group(scene),group(scene)]
for(let j=1;j<4;j++){
 const side=sides[j]
 side.rotation.y=j*Math.PI/2
 const sidePanel=group(side,0,0,j%2?-1.8:0)
 buildWall(sidePanel)
}
const stacks=group(sides[1],0,0,-6.9)
const entry=group(sides[2],0,0,-5.7)
const camp=group(sides[3],0,0,-6.6)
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
const palette=[pink,gold,mint,ivory,'#88aadd','#f5ab6b']
shadow(stacks,0,.02,0,10,3)
box(stacks,wood,0,1.5,0,5.9,3,.94,.17)
box(stacks,'#ad704c',0,1.54,.46,5.46,2.58,.1)
for(let j=0;j<2;j++){
 box(stacks,'#ffcd92',0,.25+j*1.36,.31,5.74,.17,.89)
 for(let i=0;i<13;i++){
  const h=.52+((i*7+3*j)%11)*.05
  const x=(i-6)*.38, y=.34+j*1.36+h/2
  box(stacks,palette[(i+j*3)%6],x,y,.58,.35,h,.6,.05)
  box(stacks,ivory,x,y+h*.19,.889,.25,.063,.018)
 }
}
box(stacks,'#ffcf93',0,3,0,6.18,.23,1.36)
for(let i=0;i<4;i++)mesh(stacks,new T.TorusGeometry(1.18-i*.223,.12,12,42,Math.PI),[pink,gold,'#8ed6ae','#82bdef'][i],0,3.19,.24)
for(let s of [-1,1]){
 for(let i=-1;i<=1;i++)ball(stacks,ivory,1.21*s+i*.31,3.29,.4,.38,i?.23:.38,.23)
 star(stacks,s*2.15,4.47,-.37,.29)
}

let cushion=group(stacks,-4.1,0,.5)
for(let i=0;i<2;i++)box(cushion,i?pink:mint,0,.34+i*.52,0,1.83,.58,1.83,.28).rotation.y=i*.5
plant(entry,-4.63,1)
for(let s of [-1,1]){
 star(entry,s*3.85,3.84,0,.41)
 flower(entry,s*4.3,3.29,0)
}
box(entry,mint,4.75,.72,.64,2.48,1.4,1.47,.19)
box(entry,ivory,4.75,1.47,.64,2.57,.19,1.55)
for(let i=0;i<3;i++)ball(entry,palette[i],4.2+i*.54,1.83,.72,.32)
shadow(entry,0,.01,.62,13,2.4)
function tentFace(color,w,h,z){
 const f=new T.Shape()
 f.moveTo(-w,0);f.lineTo(0,h);f.lineTo(w,0);f.closePath()
 mesh(camp,new T.ExtrudeGeometry(f,{depth:.14,bevelThickness:.08,bevelSize:.09,bevelSegments:5}),color,0,.12,z)
}
tentFace('#ffa4a3',2.74,4.12,0)
tentFace('#965b63',1.79,3.18,.26)
for(let s of [-1,1]){
 box(camp,wood,s*1.19,2.33,.37,.19,5.98,.19).rotation.z=s*.556
 for(let i=0;i<5;i++)ball(camp,ivory,s*(2.2-i*.405),.51+i*.636,.44,.119)
 for(let i=0;i<3;i++)star(camp,s*(2.64+i*1.21),4.19-.31*(i%2),-.4,.25+i*.041)
}
star(camp,0,3.94,.63,.44)
ball(camp,'#fbca85',0,.36,.86,1.97,.36,1.01)
box(camp,ivory,-.56,.89,.72,1.51,.93,.7,.25).rotation.z=.24
flower(camp,.43,.87,1.04)
shadow(camp,0,.03,.74,9,3.5)
plant(camp,4.3,.35)

const hits=[]
function target(model,code){
 model.traverse(o=>{if(o.isMesh&&o.material!==sm){o.userData.click=code;hits.push(o)}})
}
target(left,'care');target(right,'store')
stacks.position.x=-4.45
stacks.scale.setScalar(.83)
camp.position.x=4.42
camp.scale.setScalar(.8)
const fridge=group(sides[1],1.61,0,-6.54)
const machine=group(sides[3],-1.61,0,-6.58)
for(let p of [machine,fridge])shadow(p,0,.025,0,5,3)
box(fridge,'#439d99',0,2.37,0,3.16,4.66,1.85,.34)
for(let [y,h] of [[1.52,2.93],[3.84,1.61]]){
 box(fridge,'#94e3cf',0,y,.91,3.14,h,.56,.22)
 box(fridge,ivory,-1.07,y,1.26,.19,h*.49,.19,.09)
}
flower(fridge,.91,3.58,1.21)
box(fridge,ivory,.21,1.78,1.22,1.46,1.4,.09,.12).rotation.z=-.13
ball(fridge,'#f86f58',.2,1.72,1.3,.42,.39,.11)
ball(fridge,'#65b56e',.36,2.17,1.33,.21,.106,.06).rotation.z=.53
for(let x of [.08,.32])ball(fridge,brown,x,1.74,1.42,.041)
star(fridge,.84,2.57,1.25,.19)
target(fridge,'feed')
plant(sides[1],4.98,-6.65)
box(machine,'#f87862',0,1,0,3.08,1.94,1.97,.29)
box(machine,'#ffd484',0,1.94,0,3.32,.3,2.14,.14)
box(machine,'#813937',0,.56,1,1.51,.51,.13,.12)
ball(machine,ivory,0,1.34,1,.57,.57,.2)
ball(machine,gold,0,1.34,1.18,.436,.436,.12)
box(machine,ivory,0,1.34,1.31,.2,.75,.13).rotation.z=-.63
ball(machine,'#aeebfc',0,3.25,-.38,1.57,1.54,.8)
for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
 let x=(i-(3-j)/2)*.706
 let capsule=group(machine,x,2.48+j*.64,.87-.22*x*x)
 capsule.rotation.z=.82*Math.sin(i*4+j)
 ball(capsule,palette[(i+j*2)%6],0,0,0,.39)
 ball(capsule,ivory,0,-.127,0,.363,.278,.364)
}
const dome=ball(machine,new T.MeshStandardMaterial({color:'#bcf2ff',roughness:.11,transparent:true,opacity:.22,depthWrite:false}),0,3.22,.08,1.65,1.57,1.39)
ball(machine,ivory,-.91,4.13,.99,.14,.31,.067).rotation.z=-.64
ball(machine,pink,0,4.68,0,.89,.24,.75)
star(machine,0,4.98,0,.32)
target(machine,'draw')
plant(sides[3],-4.83,-6.34)
const taskWall=sides[2].children[0]
const board=group(taskWall,0,3.41,-5.944)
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
 const count=Math.max(1,Math.ceil(list.length/4))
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
 list.slice(pageIndex*4,pageIndex*4+4).forEach((task,i)=>{
  const x=48+i%2*605,y=175+Math.floor(i/2)*325
  const checked=done.includes(task.id),active=running===task.id
  pen.beginPath();pen.roundRect(x,y,578,295,42)
  pen.fillStyle=checked?'#bde6cc':active?'#ffd574':['#ffefd1','#dbf5eb','#ffe1dc','#deedff'][i]
  pen.fill()
  const art=picture(checked?'✅':task.icon)
  if(art?.naturalWidth)pen.drawImage(art,x+202,y+9,176,167)
  else if(art)art.onload=chalk
  text(task.name.length>7?task.name.slice(0,6)+'…':task.name,x+289,y+227,61,'#44372e')
  areas.push([x,y,578,295,'task:'+(i+4*pageIndex)])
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
   const n=Math.ceil(list.length/4)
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
let hat=group(head,0,1.15,0);ball(hat,pink,0,.08,0,.78,.43,.74);ball(hat,pink,0,0,.5,.83,.08,.61);flower(hat,0,.21,.73)
import {products,symbols} from './props.js'
const kit={T,ball,box,group,ivory,pink,mint,wood,gold,brown,star}
const {apple,milk:milkBottle,cake,ballToy:toy,paper}=products(kit)
const food=[apple,milkBottle,cake]
scene.add(toy,...food)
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
   for(let i=0;i<uv.count;i++)uv.setXY(i,((uv.getX(i)-.5)*w+x+wallWidth/2)/wallWidth,(uv.getY(i)*h+y)/11.5)
   wallpaper.push(mesh(parent,geometry,material,x,y+h/2,-6.035))
  }
 }
}
let bubbles=Array.from({length:24},()=>ball(scene,new T.MeshStandardMaterial({color:'#c1faff',transparent:true,opacity:.68}),0,0,0,.16))
const canvas=r.domElement
let W,start=0,act=''
let viewportWidth=0,viewportHeight=0,pixelRatio=0
function resize(){
 const width=canvas.clientWidth,height=canvas.clientHeight
 const ratio=Math.min(devicePixelRatio,2)
 if(!width||!height||(width===viewportWidth&&height===viewportHeight&&ratio===pixelRatio))return
 viewportWidth=width;viewportHeight=height;pixelRatio=ratio
 const aspect=width/height,heightInRoom=Math.max(9.4,5.22/aspect)
 W=heightInRoom*aspect
 board.scale.x=Math.min(1,W/7.04)
 Object.assign(cam,{left:-W/2,right:W/2,top:heightInRoom/2,bottom:-heightInRoom/2})
 cam.updateProjectionMatrix()
 r.setPixelRatio(ratio)
 r.setSize(width,height,false)
 const furnitureScale=Math.max(.52,Math.min(1,W/12))
 left.position.x=-Math.min(6,Math.max(2.34,W*.326))
 right.position.x=-left.position.x
 left.scale.setScalar(furnitureScale)
 right.scale.copy(left.scale)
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
 const elapsed=(t-idleSince)%56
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
requestAnimationFrame(frame);if(document.hidden||ms-last<30)return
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
food.forEach((o,i)=>{
 o.visible=a==='eat'&&i===meal
 if(!o.visible)return
 const f=smooth(u,.12,1.25)
 o.position.set((1-f)*.96,1.12+f*.77,1.96)
 o.rotation.z=i===1?f*.84:.12*s(u*5)
 o.scale.setScalar(.93*smooth(u,0,.37)*(1-smooth(u,1.34,2.22)))
})
toy.rotation.z=.52-u*3
toy.visible=a=='play';toy.position.set(1.52*s(u*5),.7+Math.abs(s(u*6)),1.44)
bubbles.forEach((b,i)=>{b.visible=a=='wash';if(b.visible)b.position.set(1.35*s(i*21+u),((u+i*.31)%2)*2,1.53)})
resize();orbit(dt);r.render(scene,cam)}
requestAnimationFrame(frame)
// Track strokes in the projected head ellipse, including when lying down.
canvas.style.touchAction='none'
let finger=null,lean=0,targetLean=0,pleasure=0,until=-1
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
import {picture,iconHTML} from './pictures.js'
const roomIcons=['cat','fridge','⭐','machine']
const roomNames=['小橘','冰箱','任务','扭蛋']
let current=-1
const fill=new T.DirectionalLight(0xfff9ed,0)
scene.add(fill)
export function goRoom(n){
 destination+=Math.atan2(Math.sin(n*turn-destination),Math.cos(n*turn-destination))
}
function orbit(dt){
 yaw+=(destination-yaw)*(drag?1:1-Math.exp(-dt*8))
 const near=Math.round(yaw/turn)
 const idx=(near%4+4)%4
 const focus=smooth(1-Math.cos(yaw),0,.95)
 const lateral=Math.sin(yaw)*Math.max(.23,1.03-Math.max(0,W-5.22)*.118)
 const height=1+3.64*focus
 const elevation=.35+.19*focus
 const cx=Math.cos(yaw)*lateral,cz=-Math.sin(yaw)*lateral
 cam.position.set(cx+20*Math.sin(yaw),height+20*elevation,cz+20*Math.cos(yaw))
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
  wallPanel.position.y=-11.5*(1-reveal)
  side.visible=facing>-.10
  if(i===0)left.visible=right.visible=facing>0
  else entry.visible=facing>0
 })
 if(current!==idx){
  current=idx
  document.body.dataset.view=idx
  for(const b of document.querySelectorAll('[data-side]')){
   const j=(idx+Number(b.dataset.side)+4)%4
   b.querySelector('span').innerHTML=iconHTML(roomIcons[j])+'<em>'+roomNames[j]+'</em>';b.setAttribute('aria-label',roomNames[j])
   b.dataset.go=j
  }
 }
 const overlay=document.querySelector('#hint')
 if(overlay)overlay.hidden=focus>.14
}
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 const {x,y}=touchPoint(e)
 if(!(lie>.45&&y>.9)&&(x/1.42)**2+((y+.09)/1.28)**2<=1){
  finger=e.pointerId
  canvas.setPointerCapture(finger)
  stroke(e)
 }else{
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:yaw,moving:false,body:Math.abs(x)<1.12&&y>.45&&y<2.45-1.02*lie}
  canvas.setPointerCapture(e.pointerId)
 }
}
canvas.onpointermove=e=>{
 if(finger===e.pointerId)return stroke(e)
 if(!drag||drag.id!==e.pointerId)return
 const dx=e.clientX-drag.x
 if(Math.abs(dx)>7)drag.moving=true
 if(drag.moving)destination=drag.angle-dx*turn/Math.min(480,viewportWidth*.62)
}
canvas.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const d=drag;drag=null
 if(d.moving){
  const delta=destination-d.angle
  const steps=Math.round(destination/turn)
  destination=(Math.abs(delta)>.34&&steps===Math.round(d.angle/turn)?steps+Math.sign(delta):steps)*turn
 }else if(Math.abs(e.clientY-d.y)<12){
  if(d.body){if(lie>.4)action('wake');else window.pat()}
  else pick(e)
 }
}
canvas.onlostpointercapture=e=>{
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
 const objects={...toys,'🍎':apple,'🥛':milkBottle,'🍰':cake,'⚽':toy,'🧢':hat,'🌸':paper,fridge,machine,cat:head}
 const output={}
 for(const [id,model] of Object.entries(objects)){
  closed.forEach(lid=>lid.visible=false)
  const o=model.clone()
  o.position.set(0,0,0);o.visible=true; if(id==="⚽")o.rotation.z=.52
  o.traverse(m=>{if(m.material===sm||m.isSprite)m.visible=false})
  if(id==='cat'){o.children[head.children.indexOf(hat)].visible=false}
  const angle=['machine','fridge','🥛','🧢'].includes(id)?.21:0
  const tilt=id==='🍰'?.39:id==='🧢'?.27:.13
  const size=id==='machine'?448:192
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
 const ambient=scene.children.find(light=>light.isHemisphereLight)
 ambient.color.set(enabled?'#a7baff':'#fff9ed')
 ambient.intensity=enabled?.87:1.55
 sun.color.set(enabled?'#a3b6ff':'#fff2db')
 sun.intensity=enabled?.55:2.45
 sky.material.color.set(enabled?'#1d3269':'#92dcfa')
 nightSky.visible=enabled
}
