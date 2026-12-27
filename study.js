import {sheet} from './storybook.js'
import {rooms} from './growth.js'

// All objects have fixed footprints. Meshes stay in place before and after unlocking.
export function buildStudy({T,ball,box,group,ivory,pink,mint,wood,gold,brown,star},
 {mesh,shadow,sides,fridge,machine,target}){
 const navy='#50688e',melon='#f08b74',sea='#4db7b5',apricot='#fdc785',sky='#81b9de'
 const palette=[melon,mint,gold,sky,'#ce99bf',sea,ivory]
 function stick(parent,c,from,to,r=.058){
  const a=new T.Vector3(...from),b=new T.Vector3(...to),axis=b.clone().sub(a),mid=a.lerp(b,.5)
  const o=mesh(parent,new T.CylinderGeometry(r,r,axis.length(),12),c,mid.x,mid.y,mid.z)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
  return o
 }
 function banner(wall,z){
  const parent=group(wall,0,0,z)
  let prev
  for(let i=-5;i<=5;i++){
   const p=[i*.94,5.56+.039*i*i,0]
   if(prev)stick(parent,ivory,prev,p,.021)
   if(i%2){
    const flag=mesh(parent,new T.ConeGeometry(.31,.42,3),palette[(i+5)/2],p[0],p[1]-.18,0)
    flag.rotation.z=Math.PI+i*.068
   }else ball(parent,gold,p[0],p[1]-.03,0,.086)
   prev=p
  }
  return parent
 }
 const flags=banner(sides[2],-5.82)
 const sideFlags=[1,3].map(i=>banner(sides[i],-7.56))
 const bookcase=group(sides[1],-2.49,0,-6.51)
 shadow(bookcase,0,.029,0,5,3)
 box(bookcase,'#b26946',0,2.15,-.52,3.64,4.05,.27,.12)
 for(const x of [-1.74,1.74]){
  box(bookcase,wood,x,2.14,0,.22,4.14,1.39,.11)
  box(bookcase,'#b67450',x*.87,.2,0,.39,.4,.99)
 }
 for(const y of [.4,2.04,4.11])box(bookcase,y===4.11?apricot:wood,0,y,0,y===4.11?3.99:3.7,.23,1.52,.1)
 for(let i=0;i<7;i++){
  const h=1.12+.23*Math.sin(i*1.8)
  const b=group(bookcase,-1.37+i*.43,.52+h/2,.12)
  b.rotation.z=i===6?-.25:0
  box(b,palette[i],0,0,0,.39,h,.83)
  for(const y of [.29,-.26])box(b,ivory,0,h*y,.42,.28,.065,.03)
 }
 // The first page doubles as the physical book's cover.
 const book=group(bookcase,0,3.08,.41)
 box(book,melon,0,0,0,2.57,1.78,.33,.09)
 box(book,ivory,0,0,.16,2.38,1.61,.055)
 box(book,'#df7056',-1.22,0,.15,.16,1.72,.076)
 star(book,0,0,.2,.48)
 const portrait=new Image()
 portrait.addEventListener('load',()=>{
  const map=new T.Texture(portrait)
  map.colorSpace=T.SRGBColorSpace;map.repeat.set(.49,.323);map.offset.set(.005,.672);map.needsUpdate=true
  const face=mesh(book,new T.PlaneGeometry(2.26,1.505),new T.MeshBasicMaterial({map}),.025,0,.315)
  target(face,'library')
 })
 portrait.src=sheet
 const bear=group(bookcase,-.78,4.53,0)
 for(const side of [-1,1]){
  ball(bear,wood,side*.34,.62,0,.2)
  ball(bear,pink,side*.34,.62,.11,.115)
  ball(bear,wood,side*.32,-.13,.22,.19)
 }
 ball(bear,wood,0,.05,0,.37,.41,.3)
 ball(bear,'#e6a365',0,.38,.05,.49,.4,.37)
 ball(bear,ivory,0,.28,.38,.239,.153,.086)
 for(const x of [-.188,.188])ball(bear,brown,x,.4,.396,.046)
 ball(bear,brown,0,.31,.468,.068,.048,.022)
 for(let i=0;i<3;i++)box(bookcase,palette[i],.74,4.34+i*.215,0,1.2,.208,.87).rotation.y=i*.13
 target(bookcase,'library')
 // A folded A-frame canopy with a dark, open doorway, moon pillow and fairy lights.
 const tent=group(sides[3],-2.12,0,-5.77)
 shadow(tent,0,.031,0,6.6,4.7)
 function fabric(c,points){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  geometry.setIndex(points.length===4?[0,1,2,0,2,3]:[0,1,2])
  geometry.computeVertexNormals()
  return mesh(tent,geometry,new T.MeshStandardMaterial({color:c,side:T.DoubleSide}),0,0,0)
 }
 fabric(navy,[[-2.12,.05,-1.21],[2.12,.05,-1.21],[0,4.61,-1.21]])
 for(const sign of [-1,1]){
  const x=sign*2.16
  for(const z of [-1.24,1.27]){
   stick(tent,wood,[x,.05,z],[-sign*.33,5.23,z],.078)
   ball(tent,apricot,-sign*.33,5.23,z,.09)
  }
  fabric('#6386c2',[[0,4.55,1.25],[x,.03,1.25],[x,.03,-1.25],[0,4.55,-1.25]])
  fabric('#89b8df',[[0,4.55,1.29],[x,.08,1.29],[x*.73,.07,1.31],[x*.63,1.63,1.34]])
  fabric('#b4d8ee',[[0,4.55,1.33],[x*.63,1.63,1.37],[x*.43,2.04,1.38]])
  stick(tent,ivory,[0,4.55,1.38],[x,.08,1.38],.053)
  stick(tent,apricot,[x*.58,1.56,1.39],[x*.72,1.6,1.39],.087)
  for(let i=1;i<=5;i++)ball(tent,i%2?gold:ivory,sign*.348*i,4.53-i*.716,1.45,.111)
 }
 ball(tent,'#dd7967',0,.15,.18,2.19,.21,1.69)
 ball(tent,'#ffbd91',0,.29,.19,2.12,.21,1.63)
 ball(tent,ivory,0,.49,.35,1.16,.26,.85)
 ball(tent,'#778dbe',0,.67,.03,.84,.37,.57)
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  ball(tent,ivory,.79*Math.cos(a),.59,.53*Math.sin(a),.075)
 }
 stick(tent,gold,[0,4.46,1.37],[0,3.47,1.37],.024)
 star(tent,0,3.36,1.4,.42)
 for(let i=0;i<3;i++)star(tent,(i-1)*.62,i===1?2.55:1.92,-1.12,.125)
 target(tent,'tent')

 // A study desk with a drawing pad, coloured pencils and a wooden rocket.
 const desk=group(sides[1],2.46,0,-6.42)
 shadow(desk,0,.022,0,4.9,3.5)
 for(const x of [-1.44,1.44])for(const z of [-.61,.61])box(desk,wood,x,.85,z,.25,1.71,.25)
 box(desk,'#bc7551',0,1.37,0,3.22,.63,1.52)
 for(const sign of [-1,1]){
  box(desk,mint,sign*.79,1.37,.81,1.48,.48,.12)
  ball(desk,ivory,sign*.79,1.39,.9,.094)
 }
 box(desk,apricot,0,1.8,0,3.66,.23,1.91,.11)
 const pencils=group(desk,-1.18,1.9,0)
 mesh(pencils,new T.CylinderGeometry(.276,.214,.53,20),melon,0,.265,0)
 for(let i=-2;i<=2;i++){
  const c=palette[i+2],x=i*.117,y=1.03-.06*Math.abs(i)+.063*(i%2)
  stick(pencils,c,[i*.03,.27,0],[x,y,0],.052)
  mesh(pencils,new T.ConeGeometry(.058,.16,8),ivory,x,y+.076,0)
  ball(pencils,c,x,y+.14,0,.03)
 }
 for(let i=0;i<2;i++)box(desk,i?ivory:sea,0,1.96+i*.074,.24,1.21,.087,.77).rotation.y=.17
 stick(desk,pink,[-.26,2.12,.44],[.31,2.12,.08],.046)
 const rocket=group(desk,1.12,2.61,-.08)
 ball(rocket,ivory,0,0,0,.27,.65,.27)
 ball(rocket,melon,0,.4,0,.24,.3,.24)
 ball(rocket,sky,0,.06,.25,.14,.14,.06)
 for(const x of [-1,1])ball(rocket,melon,x*.22,-.35,0,.12,.34,.12).rotation.z=x*.47
 const stool=group(desk,.42,0,1.62)
 for(const x of [-.38,.38])for(const z of [-.35,.35])box(stool,wood,x,.48,z,.15,.96,.15)
 box(stool,melon,0,.94,0,1.22,.22,1.06,.11)
 box(stool,melon,0,1.44,.5,1.14,1,.2,.09)
 star(stool,0,1.57,.63,.2)
 target(desk,'tasks')
 const badges={}
 function tag(parent,key,y,z){
  const canvas=document.createElement('canvas');canvas.width=288;canvas.height=124
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fff9df';ctx.beginPath();ctx.roundRect(4,4,280,116,54);ctx.fill()
  ctx.strokeStyle='#a86239';ctx.lineWidth=9
  ctx.beginPath();ctx.arc(63,52,17,Math.PI,2*Math.PI);ctx.stroke()
  ctx.fillStyle='#d88b49';ctx.beginPath();ctx.roundRect(36,51,54,42,9);ctx.fill()
  ctx.fillStyle='#794222';ctx.font='bold 63px sans-serif';ctx.textBaseline='middle'
  ctx.fillText('Lv.'+rooms[key].level,104,67)
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
  const label=mesh(parent,new T.PlaneGeometry(1.72,.74),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),0,y,z)
  label.rotation.x=-.43
  target(label,key);badges[key]=label
 }
 tag(fridge,'feed',3.09,1.4)
 tag(machine,'surprise',3.61,1.55)
 tag(bookcase,'library',1.52,.98)
 tag(tent,'tent',2.19,1.56)
 return {tent,bookcase,desk,badges,layout(tall){
  // Move each pair inward together, preserving their origins on the floor.
  bookcase.position.x=-2.49+.18*tall
  bookcase.scale.setScalar(1+.075*tall)
  desk.position.x=2.46-.22*tall
  desk.scale.setScalar(1+.125*tall)
  tent.scale.setScalar(1+.024*tall)
  fridge.position.x=-2.56+.27*tall
  fridge.scale.setScalar(1.04+.18*tall)
  machine.position.x=2.54-.25*tall
  machine.scale.setScalar(1+.18*tall)
  flags.position.y=1.62*tall
  for(const strip of sideFlags){
   strip.visible=tall>.3
   strip.position.y=1.62+.7*tall
  }
 },update(open){
  for(const [key,b] of Object.entries(badges))b.visible=!open.includes(key)
 }}
}
