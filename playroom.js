// All dimensions are in room units. The shop portraits use these same meshes.
export function furniture({T,ball,box,group,ivory,pink,mint,wood,gold,brown,star},env){
 const {scene,cam,room,panel,left,right,sides,head,pet,target,shadow,flower,plant,bow,hat,canvas,action}=env
 const tau=Math.PI*2,blue='#659dd0',red='#e96855',plum='#aa85c8',teal='#339789'
 const ring=(p,c,x,y,z,a,b)=>{const o=new T.Mesh(new T.TorusGeometry(a,b,8,36),typeof c==='string'?new T.MeshStandardMaterial({color:c}):c);p.add(o);o.position.set(x,y,z);return o}
 const models={bow,hat}
 function make(id){return models[id]=new T.Group()}
 const yarn=make('yarn')
 ball(yarn,red,0,0,0,.42)
 for(let j=-2;j<=2;j++){
  const a=ring(yarn,'#ff9780',0,j*.105,0,Math.sqrt(.42**2-(j*.105)**2),.031)
  a.rotation.x=1.54;a.rotation.y=.3
 }
 yarn.rotation.z=-.6
 const duck=make('duck')
 ball(duck,gold,0,-.13,0,.49,.32,.36)
 ball(duck,gold,.15,.22,.03,.31)
 ball(duck,'#f29036',.41,.17,.16,.21,.084,.14)
 ball(duck,brown,.24,.3,.31,.045)
 ball(duck,'#ffe078',-.14,-.1,.29,.29,.165,.1)
 ball(duck,gold,-.41,.02,0,.16,.09,.16).rotation.z=-.7
 const ballToy=make('ball')
 ball(ballToy,mint,0,0,0,.44)
 for(let i=0;i<3;i++)ring(ballToy,i===2?pink:ivory,0,0,0,.421,.034).rotation.y=i*1.047
 star(ballToy,0,0,.42,.15)
 const wand=make('wand')
 box(wand,wood,0,.03,0,.095,1.24,.095)
 box(wand,teal,0,-.48,0,.16,.45,.16)
 const ribbon=group(wand,0,.63,0)
 box(ribbon,ivory,0,-.33,0,.034,.69,.034)
 for(let i=-1;i<=1;i++)ball(ribbon,[pink,gold,mint][i+1],i*.09,-.81,0,.095,.235,.056).rotation.z=i*.48
 wand.rotation.z=-.77;ribbon.rotation.z=.8
 const mouse=make('mouse')
 ball(mouse,plum,0,0,0,.47,.28,.31)
 for(const i of [-1,1]){
  ball(mouse,pink,i*.14,.22,.11,.145,.16,.05)
  ball(mouse,brown,i*.115,.02,.3,.035)
 }
 ball(mouse,pink,0,-.05,.36,.074)
 ring(mouse,plum,.41,.05,-.13,.23,.035)
 const comb=make('comb')
 box(comb,'#cb814f',0,.14,0,1.18,.23,.22,.11)
 for(let i=-4;i<=4;i++)box(comb,'#ffbf78',i*.12,-.09,0,.075,.42,.12,.035)
 const bloom=group(comb,.32,.18,.13);flower(bloom,0,0,0);bloom.scale.setScalar(.39)
 const cloth=make('cloth')
 box(cloth,pink,0,0,0,1,.64,.52,.13)
 for(let i of [-1,1])box(cloth,ivory,i*.32,0,0,.078,.65,.53)
 const bell=make('bell')
 ball(bell,red,0,0,0,.54,.105,.11)
 ball(bell,gold,0,-.105,.09,.165)
 ball(bell,brown,0,-.12,.245,.036)
 const specs=make('specs')
 for(let i of [-1,1])ring(specs,brown,i*.57,0,-.08,.405,.038).rotation.y=i*.32
 box(specs,brown,0,.04,0,.4,.067,.075)
 const shirt=make('shirt')
 box(shirt,mint,0,0,0,.87,1.12,.26,.1)
 for(let i of [-1,1])box(shirt,mint,i*.49,.22,0,.46,.49,.25).rotation.z=i*.79
 ball(shirt,ivory,0,.54,0,.22,.15,.18);star(shirt,0,.05,.19,.16)
 const pot=make('plant')
 plant(pot,0,0)
 const frame=make('painting')
 box(frame,wood,0,0,0,1.62,1.69,.17)
 box(frame,ivory,0,0,.1,1.45,1.53,.08)
 box(frame,mint,0,0,.18,1.25,1.3,.07)
 flower(frame,0,0,.28)
 const lamp=make('lamp')
 box(lamp,wood,0,0,0,.77,.15,.58);star(lamp,0,.46,0,.52)
 lamp.children[1].material=new T.MeshStandardMaterial({color:gold,emissive:'#ffa633',emissiveIntensity:1})
 const mat=make('mat')
 for(let i=0;i<9;i++)ball(mat,ivory,2.4*Math.sin(i*tau/9),0,1.95*Math.cos(i*tau/9),1.51,.055,1.22)
 ball(mat,ivory,0,0,0,3,.08,2.37)
 const mount=(p,o,x,y,z,k=1)=>{p.add(o);o.position.set(x,y,z);o.scale.setScalar(k);return o}
 const copy=(p,id,...args)=>mount(p,models[id].clone(),...args)
 // The front table contains only items the child owns.
 box(left,wood,0,.77,0,2.7,.27,1.6,.13)
 for(let i of [-1,1])for(let j of [-1,1])box(left,'#b5754c',i*.96,.38,j*.54,.21,.75,.2)
 const frontBall=copy(left,'yarn',-.54,1.27,.07,.86)
 const frontComb=copy(left,'comb',.56,1.18,.08,.84)
 target(left,'care')
 function pickUp(e){
  const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster()
  ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},cam)
  const root=[frontBall,frontComb].find(o=>ray.intersectObject(o,true).length)
  if(!root)return false
  window.roomTap('pickup:'+(root===frontBall?'yarn':'comb'))
  return down(e,0)
 }
 copy(right,'ball',-.78,.94,.77,.97);copy(right,'duck',.54,2.76,0,1)
 copy(right,'mouse',-.76,2.64,0,.96)
 target(right,'store')
 mount(pet,bell,0,1.14,.89);mount(head,specs,0,.04,1.48)
 mount(room,pot,-2.04,1.64,-5.31,.43)
 mount(panel,frame,3.59,4.68,-5.92,.86)
 mount(room,lamp,1.94,1.58,-5.34,.82)
 mount(scene,mat,0,.242,0)
 // A wooden clock with an enamel face and two independent hands.
 const dial=group(panel,-3.55,4.59,-5.85)
 ball(dial,wood,0,0,0,.84,.84,.16)
 ring(dial,'#bd714b',0,0,.1,.753,.078)
 ball(dial,ivory,0,0,.105,.74,.74,.06)
 for(let j=0;j<12;j++){
  const a=j*tau/12
  box(dial,j%3?wood:teal,.607*Math.sin(a),.607*Math.cos(a),.17,.054,j%3?.072:.15,.044,.022).rotation.z=-a
 }
 const hour=group(dial),minute=group(dial)
 box(hour,brown,0,.143,.191,.097,.41,.05)
 box(minute,red,0,.205,.221,.062,.613,.049)
 ball(dial,gold,0,0,.27,.091)
 target(dial,'clock')
 const bottle=group(room,1.16,1.51,-4.98)
 bottle.scale.setScalar(1.12)
 const glass=new T.MeshStandardMaterial({color:'#c3fafa',transparent:true,opacity:.66,depthWrite:false,roughness:.12})
 box(bottle,glass,0,.47,0,.92,1,.7,.25)
 box(bottle,glass,0,1,0,.49,.28,.43)
 const cork=box(bottle,wood,0,1.16,0,.53,.2,.47)
 ring(bottle,mint,0,1.03,0,.276,.044).rotation.x=Math.PI/2
 const bits=Array.from({length:15},(_,i)=>{
  const o=group(bottle,(i%3-1)*.245,.125+Math.floor(i/3)*.16,.356)
  star(o,0,0,0,.071);return o
 })
 target(bottle,'wish')
 box(bottle,ivory,-.305,.61,.358,.045,.36,.02)
 const honors=group(sides[1],0,3.62,-7.24)
 box(honors,wood,0,0,0,7.21,4.52,.28,.14)
 box(honors,'#ffe6b4',0,0,.16,6.91,4.19,.14)
 const hooks=[]
 for(let i=0;i<8;i++){
  const x=(i%4-1.5)*1.62,y=1.36-Math.floor(i/4)*1.85
  hooks.push(new T.Vector3(x,y,.36))
  ball(honors,wood,x,y,.26,.108)
  const badge=make('medal'+i)
  for(let j of [-1,1])box(badge,[teal,pink,blue,plum,red,mint,'#bc6580','#7585bf'][i],j*.13,-.3,0,.26,.74,.09).rotation.z=j*.48
  ball(badge,gold,0,-.85,.04,.49,.49,.13)
  ring(badge,'#e59338',0,-.85,.145,.41,.04)
  if(i%3===0)star(badge,0,-.85,.21,.29)
  else if(i%3===1)mount(badge,duck.clone(),0,-.85,.18,.59)
  else{const daisy=group(badge,0,-.85,.21);flower(daisy,0,0,0);daisy.scale.setScalar(.75)}
  honors.add(badge)
 }
 target(honors,'history')
 const desk=group(sides[3],0,0,-6.41)
 for(const i of [-1,1])box(desk,wood,2.9*i,1.14,0,.34,2.29,1.42)
 box(desk,wood,0,2.3,0,7.22,.3,2.36,.14)
 box(desk,'#ffe1a5',0,2.5,0,7.34,.21,2.39,.1)
 box(desk,wood,0,3.96,-1.14,7.05,2.96,.2)
 box(desk,'#fff1cb',0,3.96,-1.02,6.72,2.65,.16)
 box(desk,wood,0,3.95,-.43,7.16,.2,1.34)
 target(desk,'care')
 const tools=['yarn','comb','cloth','ball','duck','mouse','wand'].map((id,j)=>{
  const prop=copy(desk,id,j<4?(j-1.5)*1.58:(j-5)*1.69,j<4?3.15:4.6,j<4?.1:-.38,1.04)
  target(prop,'pickup:'+id);return prop
 })
 const floor=shadow(scene,0,.33,2,1.55,1.4)
 let held=null,id='',vx=0,vy=0,grab=null,slide=null,wobble=0,drop=0,previous=0
 let coach=false,guide=0,aim=0,turn=0
 function away(){
  if(held)held.removeFromParent()
  frontBall.visible=frontComb.visible=true;held=null;grab=null;id='';floor.visible=false;vx=vy=0
 }
 away()
 function take(key){
  away();id=key;frontBall.visible=key!=='yarn';frontComb.visible=key!=='comb';held=copy(scene,key,-1.7,1,2.5,1);held.visible=true
  action('hi')
 }
 function sync(state){
  guide=state.guide
  if(guide)honors.visible=false
  else honors.visible=Object.keys(state.medals).length>0
  for(const o of tools)o.visible=['yarn','comb',...state.owned].includes(o.userData.id)
  for(const key of ['bow','bell','specs','hat','plant','mat','painting','lamp'])models[key].visible=state.equipped.includes(key)
  bottle.visible=!!state.wish
  const n=state.wish?Math.ceil(15*state.progress/state.wish.goal):0
  if(n>previous)drop=performance.now()
  previous=n
  bits.forEach((o,i)=>o.visible=i<n)
  cork.position.y=1.16
  for(let i=0;i<8;i++){
   const o=models['medal'+i],slot=state.hooks.indexOf(i)
   o.visible=slot>=0&&!!state.medals[i]
   if(o.visible)o.position.copy(hooks[slot])
  }
 }
 tools.forEach((o,i)=>o.userData.id=['yarn','comb','cloth','ball','duck','mouse','wand'][i])
 const point=(e,z)=>{
  const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster()
  ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},cam)
  return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,0,1),-z),new T.Vector3())
 }
 function local(e){
  const ray=new T.Raycaster(),rect=canvas.getBoundingClientRect()
  ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},cam)
  const plane=new T.Plane(new T.Vector3(0,0,1),-.44).applyMatrix4(honors.matrixWorld)
  return honors.worldToLocal(ray.ray.intersectPlane(plane,new T.Vector3()))
 }
 function down(e,side){
  if(held&&side===0){
   const p=point(e,2.5)
   grab={start:p,last:p,ms:e.timeStamp,moving:false,speed:0}
  }else if(side===1&&honors.visible){
   const p=local(e)
   slide=Array.from({length:8},(_,i)=>models['medal'+i]).find(o=>o.visible&&Math.hypot(o.position.x-p.x,o.position.y-.74-p.y)<.74)
   if(!slide)return false
   slide.userData.origin=slide.position.clone()
  }else return false
  canvas.setPointerCapture(e.pointerId);return true
 }
 function move(e){
  if(slide){slide.position.copy(local(e));slide.position.y+=.74;return true}
  if(!held||!grab)return false
  const p=point(e,2.5)
  if(p.distanceTo(grab.start)>.1)grab.moving=true
  grab.speed=(p.x-grab.last.x)*1000/Math.max(16,e.timeStamp-grab.ms)
  grab.ms=e.timeStamp;grab.last=p
  if(grab.moving){
   held.position.copy(p);vy=0
   if(id==='comb'||id==='cloth')aim=Math.hypot(p.x,p.y-3)<1.75?1:0
  }
  return true
 }
 function up(e,cancel=false){
  if(slide){
   const o=slide;slide=null
   const pos=o.position.clone()
   o.position.copy(o.userData.origin)
   if(!cancel){
    const index=hooks.findIndex(h=>Math.hypot(h.x-pos.x,h.y-pos.y)<1.13)
    if(index>=0){window.hang(+o.userData.id,index);wobble=performance.now()}
   }
   return true
  }
  if(!grab||!held)return false
  const p=held.position,near=Math.abs(p.x)<1.86&&p.y>.26&&p.y<5.68
  const use=!cancel&&(!grab.moving||near)
  vx=T.MathUtils.clamp(grab.speed,-7,7)||3
  if(!grab.moving){p.x=-.82;p.y=2.4}
  if(!use||!['yarn','ball','mouse','duck'].includes(id)){p.set(-1.7,1,2.5);vx=0}
  grab=null;aim=0
  if(use){action(['cloth','comb'].includes(id)?'wash':id==='duck'?'hi':'joy');window.used(id)}
  return true
 }
 for(let i=0;i<8;i++)models['medal'+i].userData.id=i
 // The same kitten stays visible over the course of a real-life activity.
 const chores=group(scene,0,.24,0)
 const brush=group(chores,0,1.98,1.69)
 box(brush,mint,.38,0,0,1.28,.099,.115)
 box(brush,ivory,-.14,.04,0,.44,.15,.13)
 for(let j=0;j<6;j++)box(brush,j%2?ivory:blue,-.32+.07*j,.16,0,.06,.17,.11)
 const book=group(chores,0,.72,1.42)
 for(const sign of [-1,1]){
  const cover=group(book,sign*.51,.03,0)
  cover.rotation.y=-sign*.28
  box(cover,teal,0,0,0,1.06,1.14,.09)
  box(cover,ivory,0,.063,-.06,.97,1.13,.1)
  if(sign>0)star(cover,0,.06,.08,.31)
  else for(let j=-1;j<=1;j++)box(cover,mint,0,-.1*j,.06,.52,.041,.03)
 }
 const suds=group(chores,0,1,1.1)
 const bubbleMat=new T.MeshStandardMaterial({color:'#bee7ff',transparent:true,opacity:.7,depthWrite:false})
 for(let j=0;j<9;j++)ball(suds,bubbleMat,0,0,0,.095+.04*(j%3))
 const blocks=group(chores,0,.25,1.45)
 for(let i=0;i<3;i++)box(blocks,[gold,mint,pink][i],(i-1)*.58,0,0,.53,.53,.53)
 const tee=copy(chores,'shirt',0,.83,1.05,1.26)
 const bed=group(scene,0,.26,0)
 ball(bed,'#db895f',0,0,0,1.85,.15,1.67)
 ball(bed,'#ffd9ac',0,.09,0,1.73,.14,1.52)
 for(let j=0;j<13;j++){
  const a=(j-6)*.235
  ball(bed,j%2?'#ed987a':'#f3ab82',Math.sin(a)*1.59,.2,-Math.cos(a)*1.43,.36,.32,.37)
 }
 let bedtime=0
 function together(t,dt,night,arms,base){
  const task=coach?.icon
  bedtime+=((night&&!guide&&!held&&!coach?1:0)-bedtime)*(1-Math.exp(-dt*4))
  bed.visible=bedtime>.03
  bed.scale.set(1,bedtime+.01,1);base.position.y=.23+bedtime*.21
  chores.visible=!!coach
  if(!coach)return
  const phase=coach.paused?0:t
  brush.visible=task==='🪥'
  book.visible=task==='📖'
  suds.visible=task==='🫧'||brush.visible
  blocks.visible=task==='🧸'
  tee.visible=task==='shirt'
  head.rotation.z+=.055*Math.sin(phase*2.4)
  if(brush.visible){
   brush.position.x=.18*Math.sin(phase*7)
   brush.rotation.z=-.51+.06*Math.sin(phase*5)
   arms[1].rotation.x=-1.79+.14*Math.sin(phase*7)
  }else if(book.visible){
   head.rotation.x+=.20+.16*Math.cos(phase*.9)
   head.rotation.y+=.09*Math.sin(phase*2)
   book.rotation.x=-.19+.035*Math.sin(phase*1.8)
  }else if(blocks.visible){
   blocks.children.forEach((b,i)=>{
    const f=.5+.5*Math.cos(phase*1.13)
    b.position.x=(i-1)*1.24*f
    b.position.y=i*.55*(1-f)+.26*Math.sin(f*Math.PI)
   })
  }else{
   arms.forEach((arm,i)=>arm.rotation.x=-.67+.48*Math.cos(phase*4+i*Math.PI))
  }
  if(suds.visible){
   suds.position.y=brush.visible?1.94:.99;suds.position.z=brush.visible?1.71:1.13
   suds.children.forEach((b,i)=>{
    const f=(phase*.49+i*.39)%1
    b.position.set((i%2?-1:1)*(.19+f*.87),f*.78,.05)
    b.scale.setScalar(.12*Math.sin(f*Math.PI))
   })
  }
 }
 function animate(t,dt,night,side,arms,base){
  together(t,dt,night,arms,base)
  const now=new Date()
  const m=now.getMinutes()+now.getSeconds()/60
  minute.rotation.z=-tau*m/60
  hour.rotation.z=-tau*(now.getHours()+m/60)/12
  const age=(performance.now()-drop)/1000
  cork.position.y=1.16+(previous===15?Math.max(0,Math.sin(Math.min(age,1)*Math.PI))*.46:0)
  bits.forEach((o,i)=>{if(o.visible)o.position.y=.125+Math.floor(i/3)*.16+(i===previous-1?Math.max(0,1-age*1.7)**2:0)})
  for(let j=0;j<8;j++){
   const elapsed=(performance.now()-wobble)/1000
   models['medal'+j].rotation.z=.25*Math.sin(elapsed*14)*Math.exp(-elapsed*3)
  }
  bell.position.copy(bow.position);bell.scale.copy(bow.scale)
  if(!held||side!==0)return
  const paw=arms[held.position.x>0?1:0]
  const reach=Math.max(0,1-Math.abs(held.position.x)/2.75)
  paw.rotation.x-=reach*(1.24+.23*Math.sin(t*7))
  paw.rotation.z+=(held.position.x>0?1:-1)*reach*.44
  const p=held.position
  if(!grab&&['yarn','ball','duck','mouse'].includes(id)){
   vy-=14*dt;p.y+=vy*dt;p.x+=vx*dt
   if(p.y<.76){p.y=.76;vy=Math.abs(vy)>.6?-vy*.51:0}
   if(Math.abs(p.x)>2.63){p.x=Math.sign(p.x)*2.63;vx*=-.66}
   vx*=Math.exp(-1.63*dt)
   if(['yarn','ball'].includes(id))held.rotation.z-=vx*dt/.43
   if(['mouse','duck'].includes(id))held.rotation.z=Math.sin(t*9)*Math.min(.3,Math.abs(vx)*.09)
  }
  if(id==='wand'){
   const cord=held.children[2],swing=.76+.48*Math.sin(t*4.5)-(grab?.speed?T.MathUtils.clamp(grab.speed*.05,-.8,.8):0)
   cord.rotation.z+=(swing-cord.rotation.z)*(1-Math.exp(-dt*10))
  }
  floor.visible=true;floor.position.x=p.x;floor.position.z=p.z
  turn+=(T.MathUtils.clamp(p.x*.29,-.58,.58)-turn)*(1-Math.exp(-dt*7))
  head.rotation.y+=turn
  head.rotation.x+=T.MathUtils.clamp((3.1-p.y)*.14,-.25,.35)
  pet.rotation.y+=turn*.19
  if(aim)head.rotation.z+=.16*Math.sin(t*9)
 }
 return {sync,away,take,pickUp,animate,models,down,move,up,dial,frame,focus:x=>{coach=x},awake:()=>coach||held||guide}
}
