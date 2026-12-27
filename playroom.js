// All dimensions are in room units. The shop portraits use these same meshes.
export function furniture({T,ball,box,group,ivory,pink,mint,wood,gold,brown,star},env){
 const {scene,cam,room,panel,left,right,sides,head,pet,target,shadow,flower,plant,bow,hat,canvas,action}=env
 const tau=Math.PI*2,blue='#659dd0',red='#e96855',plum='#aa85c8',teal='#339789'
 const ring=(p,c,x,y,z,a,b)=>{const o=new T.Mesh(new T.TorusGeometry(a,b,8,36),typeof c==='string'?new T.MeshStandardMaterial({color:c}):c);p.add(o);o.position.set(x,y,z);return o}
 const models={bow,hat}
 function make(id){return models[id]=new T.Group()}

 const duck=make('duck')
 ball(duck,gold,0,-.13,0,.49,.32,.36)
 ball(duck,gold,.15,.22,.03,.31)
 ball(duck,'#f29036',.41,.17,.16,.21,.084,.14)
 ball(duck,brown,.24,.3,.31,.045)
 ball(duck,'#ffe078',-.14,-.1,.29,.29,.165,.1)
 ball(duck,gold,-.41,.02,0,.16,.09,.16).rotation.z=-.7
 const ballToy=make('ball')
 ball(ballToy,'#399bea',0,0,0,.45)
 for(const a of [-.61,.61])ring(ballToy,'#a9dfff',0,0,0,.438,.024).rotation.y=a
 const wand=make('wand')
 box(wand,wood,0,.03,0,.095,1.24,.095)
 box(wand,teal,0,-.48,0,.16,.45,.16)
 const ribbon=group(wand,0,.63,0)
 box(ribbon,ivory,0,-.33,0,.034,.69,.034)
 for(let i=-1;i<=1;i++)ball(ribbon,[pink,gold,mint][i+1],i*.09,-.81,0,.095,.235,.056).rotation.z=i*.48
 wand.rotation.z=-.77;ribbon.rotation.z=.8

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
 const basket=make('basket')
 box(basket,mint,0,.49,0,1.29,.98,1.12,.135)
 box(basket,'#a6e4cf',0,.93,0,1.36,.17,1.17,.076)
 box(basket,ivory,0,.57,.565,.56,.21,.058,.029)
 box(basket,'#cb9b6a',0,.57,.6,.33,.059,.03,.015)
 copy(right,'basket',-.72,1.74,.14)
 copy(right,'basket',.72,.27,.14)
 target(right,'care')

 // Table coordinates and landing spots are separate to keep every toy reachable.
 const slots={
  comb:[-.55,1.42,.67,.95,-.94,-.26,-2.53,.54,3.05],
  duck:[-.94,1.58,-.29,.89,0,.18,2.77,.68,2.51],
  ball:[.22,1.58,-.62,.92,0,0,-1.42,.45,4.82],
  cloth:[.72,1.43,.45,.9,0,-.31,1.2,.33,4.38],
  wand:[1.18,1.76,-.38,.85,-.32,-.66,2.82,.13,5.33]
 }
 const props=Object.entries(slots).map(([key,[x,y,z,k,rx,ry,fx,fy,fz]])=>{
  const top=copy(left,key,x,y,z,k)
  top.rotation.x=rx;top.rotation.y=ry
  const loose=copy(scene,key,fx,fy,fz,1)
  loose.rotation.x=rx;loose.rotation.y=-ry
  if(key==='wand')loose.rotation.set(-1.47,.08,-.93)
  const shade=shadow(scene,fx,fz<4?.33:.018,fz,1.54,1.18)
  const lift={comb:.31,duck:.46,ball:.46,cloth:.34,wand:.165}[key]
  return {key,top,loose,shade,lift,legacy:{surface:'floor',x:fx,z:fz},home:loose.position.clone(),angle:loose.rotation.z}
 })
 function rayAt(e){
  const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster()
  ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},cam)
  return ray
 }
 function pickUp(e,side){
  const ray=rayAt(e)
  let selected,nearest=Infinity
  for(const prop of props){
   const model=prop.loose.visible?prop.loose:prop.top
   if(!model.visible||model===prop.top&&side!==0)continue
   const hit=ray.intersectObject(model,true)[0]
   if(hit&&hit.distance<nearest){nearest=hit.distance;selected=prop.key}
  }
  if(!selected){
   // Forgive near misses on the thin comb teeth and wand string.
   let best=22
   const bounds=canvas.getBoundingClientRect()
   for(const o of props){
    const obj=o.loose.visible?o.loose:o.top
    if(!obj.visible||obj===o.top&&side!==0)continue
    const v=obj.getWorldPosition(new T.Vector3()).project(cam)
    const d=Math.hypot((v.x+1)*bounds.width/2+bounds.left-e.clientX,(1-v.y)*bounds.height/2+bounds.top-e.clientY)
    if(d<best){best=d;selected=o.key}
   }
  }
  if(!selected)return false
  const o=props.find(item=>item.key===selected)
  const loose=o.placed
  const origin=(loose?o.loose:o.top).getWorldPosition(new T.Vector3())
  o.from=null;o.loose.rotation.z=o.angle
  window.roomTap('pickup:'+selected)
  if(!held||!down(e,side))return false
  held.position.copy(origin)
  grab.fresh=true;grab.loose=loose
  return true
 }
 mount(pet,bell,0,1.14,.89);mount(head,specs,0,.04,1.48)
 mount(room,pot,-3,0,-4.23,.49)
 mount(sides[1],frame,2.46,5.66,-7.65,.92)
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
 // Hang the bottle above the ears, clear of the cabinet on narrow screens.
 const bottle=group(panel,1.13,3.21,-5.29)
 box(panel,'#c68b5d',1.13,5.16,-5.32,.036,1.46,.036)
 ring(panel,gold,1.13,4.64,-5.29,.093,.033)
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
 const charm=group(bottle,-.3,.9,.395)
 box(charm,wood,0,0,0,.022,.27,.025)
 star(charm,0,-.154,0,.14)
 target(bottle,'wish')
 box(bottle,ivory,-.305,.61,.358,.045,.36,.02)
 const honors=group(sides[3],2.12,3.36,-7.24)
 honors.scale.setScalar(.61)
 box(honors,wood,0,0,0,7.21,4.52,.28,.14)
 box(honors,'#ffe6b4',0,0,.16,6.91,4.19,.14)
 box(honors,wood,0,-2.26,.27,7.58,.15,.64)
 const plate=group(honors,0,2.21,.15)
 box(plate,ivory,0,0,0,2.65,.78,.18,.16)
 for(let j=-1;j<=1;j++)star(plate,j*.68,0,.15,j?.17:.26)
 const hooks=[]
 for(let i=0;i<8;i++){
  const x=(i%4-1.5)*1.62,y=1.36-Math.floor(i/4)*1.85
  hooks.push(new T.Vector3(x,y,.36))
  ball(honors,wood,x,y,.26,.108)
  ball(honors,'#f5cd97',x,y-.84,.259,.58,.58,.012)
  ball(honors,'#ffe0af',x,y-.84,.28,.51,.51,.011)
  ball(honors,'#edc18f',x,y-.98,.3,.19,.12,.01)
  for(let j=-1;j<=1;j++)ball(honors,'#edc18f',x+j*.176,y-.735-.08*Math.abs(j),.3,.072,.093,.01)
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

 const floor=shadow(scene,0,.33,2,1.55,1.4)
 let held=null,id='',grab=null,slide=null,wobble=0,drop=0,previous=0
 let coach=false,guide=0,aim=0,turn=0,inventory=null
 // Furniture coordinates stay local when the table or cabinet shifts on a phone.
 // Floor points are world coordinates, so they stay put while the camera turns.
 const clamp=T.MathUtils.clamp
 const supports={table:[left,1.16],top:[right,3.27],upper:[right,1.73],lower:[right,.26]}
 const round=n=>Math.round(n*1000)/1000
 function floorY(x,z){
  if((x/4.95)**2+(z/4.1)**2>=1)return .015
  return mat.visible?.34:.215
 }
 // The turn arrows occupy the lower corners on phones. A toy dropped there
 // rests just inside the arrow, including when restoring a wider desktop layout.
 function floorEdge(z){
  const {clientWidth:w,clientHeight:h}=canvas
  const inset=z>=2.45&&w<=.8*h?(w*.02+60)*2*cam.right/w:0
  return Math.max(0,cam.right-Math.max(.78,inset))
 }
 function spot(o,loc){
  const local=supports[loc.surface]
  const k=local?local[0].scale.y:1
  const edge=floorEdge(loc.z)
  const x=local?loc.x:clamp(loc.x,-edge,edge)
  const p=new T.Vector3(x,local?local[1]:floorY(x,loc.z),loc.z)
  if(local)local[0].localToWorld(p)
  return {p,k}
 }
 function arrange(){
  if(!inventory)return
  const {owned,places}=inventory
  const alone=!props.some(o=>o.key!=='comb'&&owned.includes(o.key)&&!places[o.key])
  for(const o of props){
   const show=id!==o.key&&(o.key==='comb'||owned.includes(o.key))
   const saved=places[o.key]
   const loc=saved==='floor'?o.legacy:saved
   o.placed=!!(show&&loc&&Number.isFinite(loc.x)&&Number.isFinite(loc.z)&&(loc.surface==='floor'||Object.hasOwn(supports,loc.surface)))
   o.top.visible=show&&!o.placed&&saved!=='box'
   o.shade.visible=o.loose.visible=o.placed
   if(o.placed){
    const {p,k}=spot(o,loc)
    o.onFurniture=loc.surface!=='floor'
    o.home.copy(p);o.home.y+=o.lift*k
    o.loose.scale.setScalar(k);o.shade.scale.setScalar(k)
    o.shade.position.copy(p);o.shade.position.y+=.012
    if(!o.from)o.loose.position.copy(o.home)
   }
   if(o.key==='comb'){
    o.top.position.set(alone?0:-.55,1.42,alone?.04:.67)
    o.top.scale.setScalar(alone?1.25:.95)
   }
  }
 }
 function freeFloor(o,x,z){
  const floor=(x,z)=>{
   const edge=Math.min(6.8,floorEdge(z))
   return {surface:'floor',x:round(clamp(x,-edge,edge)),z:round(clamp(z,-4.95,5.52))}
  }
  function clear(p){
   const size=pet.parent.scale.x/.984
   if(Math.abs(p.x)<1.9*size&&p.z<1.52*size&&p.z>-2.35*size)return false
   if(pot.visible&&Math.hypot(p.x-pot.position.x,p.z-pot.position.z)<.98)return false
   if(p.z< -1.96&&Math.abs(p.x-left.position.x)<2.06)return false
   if(p.z< -3.19&&Math.abs(p.x-right.position.x)<1.93)return false
   return !props.some(q=>q!==o&&q.placed&&!q.onFurniture&&Math.hypot(q.home.x-p.x,q.home.z-p.z)<1.12)
  }
  const start=floor(x,z)
  if(clear(start))return start
  for(let i=1;i<=14;i++)for(let j=0;j<16;j++){
   const a=j*tau/16,p=floor(start.x+.32*i*Math.sin(a),start.z+.32*i*Math.cos(a))
   if(clear(p))return p
  }
  return start
 }
 function freeSurface(o,loc){
  const {surface}=loc,parent=supports[surface][0]
  const blocked=props.filter(q=>q!==o).flatMap(q=>{
   const saved=inventory.places[q.key]
   if(q.placed&&saved?.surface===surface)return [saved]
   if(q.top.visible&&surface==='table')return [q.top.position]
   return []
  })
  const free=p=>blocked.every(q=>Math.hypot(p.x-q.x,(p.z-q.z)*.77)>1.02)
  if(free(loc))return loc
  if(surface==='table'||surface==='top'){
   const options=[]
   for(const x of [-1.2,0,1.2])for(const z of surface==='top'?[0]:[-.66,.66]){
    if(free({x,z}))options.push({surface,x,z})
   }
   const dist=p=>Math.hypot(p.x-loc.x,p.z-loc.z)
   if(options.length)return options.sort((a,b)=>dist(a)-dist(b))[0]
  }
  // A full shelf spills to the nearest reachable spot, never under another toy.
  return freeFloor(o,parent.position.x+loc.x*parent.scale.x,parent.position.z+2.7)
 }
 function landing(e,o,side){
  const ray=rayAt(e)
  const plane=y=>ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),new T.Vector3())
  if(side===0){
   for(const [surface,parent,height,width,depth] of [['top',right,3.27,1.79,.83],['table',left,1.16,1.9,1.42]]){
    const y=height*parent.scale.y
    const p=parent.worldToLocal(plane(y))
    // Accept a finger slightly above the top edge as well as on the surface.
    if(Math.abs(p.x)<=width+.09&&p.z>=-depth-1.9&&p.z<=depth+.18){
     const x=clamp(p.x,.54-width,width-.54)
     const dz=(depth-.36)*(surface==='table'?Math.sqrt(1-(x/width)**2):1)
     return freeSurface(o,{surface,x:round(x),z:round(clamp(p.z,-dz,dz))})
    }
   }
   const hit=ray.intersectObject(right,true).find(h=>h.object.userData.click==='care')
   if(hit){
    const p=right.worldToLocal(hit.point.clone())
    const upper=p.y>=1.6
    if(upper?p.x<0:p.x>0)return 'box'
    return freeSurface(o,{surface:upper?'upper':'lower',x:round(clamp(Math.abs(p.x),.57,.91)*(upper?1:-1)),z:.16})
   }
   if(env.petPart(e))return 'pet'
  }
  const ground=plane(o.lift)
  if(floorY(ground.x,ground.z)>.1)ground.copy(plane(o.lift+floorY(ground.x,ground.z)))
  return freeFloor(o,ground.x,ground.z)
 }
 const marker=ring(scene,'#31c7a0',0,0,0,.64,.047)
 marker.rotation.x=-Math.PI/2
 marker.material=new T.MeshBasicMaterial({color:'#45deb5',depthTest:false,transparent:true,opacity:.95})
 marker.renderOrder=16;marker.visible=false
 function preview(target,o){
  marker.visible=typeof target==='object'
  if(!marker.visible)return
  const {p,k}=spot(o,target)
  marker.position.copy(p);marker.position.y+=.035
  marker.scale.setScalar(k)
 }
 function away(){
  if(held)held.removeFromParent()
  held=null;grab=null;id='';floor.visible=false;marker.visible=false;aim=0
  arrange()
 }
 away()
 function take(key){
  away();id=key
  for(let i=returning.length-1;i>=0;i--)if(returning[i].key===key){
   returning[i].model.removeFromParent();returning.splice(i,1)
  }
  const o=props.find(p=>p.key===key)
  if(o){o.from=null;o.loose.rotation.z=o.angle
   if(key==='comb'||key==='cloth')o.loose.rotation.set(slots[key][4],-slots[key][5],o.angle)
  }
  held=copy(scene,key,-1.7,1,2.5,1);held.visible=true
  arrange()
  action('hi')
 }
 function sync(state){
  guide=state.guide
  honors.visible=!guide
  inventory=state
  for(const key of ['bow','bell','specs','hat','plant','mat','painting','lamp'])models[key].visible=state.equipped.includes(key)
  arrange()
  bottle.visible=true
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
 function point(e){
  const normal=cam.getWorldDirection(new T.Vector3())
  return rayAt(e).ray.intersectPlane(new T.Plane(normal,2.5),new T.Vector3())
 }
 function local(e){
  const ray=new T.Raycaster(),rect=canvas.getBoundingClientRect()
  ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},cam)
  const plane=new T.Plane(new T.Vector3(0,0,1),-.44).applyMatrix4(honors.matrixWorld)
  const point=ray.ray.intersectPlane(plane,new T.Vector3())
  return point?honors.worldToLocal(point):null
 }
 function down(e,side){
  if(held&&(side===0||!guide)){
   const p=point(e)
   grab={side,x:e.clientX,y:e.clientY,last:p,ms:e.timeStamp,moving:false,speed:0}
  }else if(side===3&&honors.visible){
   const p=local(e)
   if(!p)return false
   slide=Array.from({length:8},(_,i)=>models['medal'+i]).find(o=>o.visible&&Math.hypot(o.position.x-p.x,o.position.y-.74-p.y)<.74)
   if(!slide)return false
   slide.userData.origin=slide.position.clone()
  }else return false
  canvas.setPointerCapture(e.pointerId);return true
 }
 function move(e){
  if(slide){
   const p=local(e)
   if(p){slide.position.copy(p);slide.position.y+=.74}
   return true
  }
  if(!held||!grab)return false
  const p=point(e)
  if(Math.hypot(e.clientX-grab.x,e.clientY-grab.y)>7)grab.moving=true
  grab.speed=(p.x-grab.last.x)*1000/Math.max(16,e.timeStamp-grab.ms)
  grab.ms=e.timeStamp;grab.last=p
  if(grab.moving){
   held.position.copy(p)
   const toy=props.find(o=>o.key===id)
   if(toy&&!guide)preview(landing(e,toy,grab.side),toy)
   if(id==='comb'||id==='cloth')aim=Math.hypot(p.x,p.y-3)<1.75?1:0
  }
  return true
 }
 const returning=[]
 function tidy(side){
  if(side===0&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const model=held.clone()
   scene.add(model)
   returning.push({key:id,model,start:model.position.clone(),age:0})
  }
  window.tidy(id)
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
  const p=point(e),toy=props.find(o=>o.key===id)
  const {fresh,loose,speed,side}=grab
  const moving=grab.moving||Math.hypot(e.clientX-grab.x,e.clientY-grab.y)>7
  grab=null;aim=0;marker.visible=false
  if(cancel){if(!guide)window.cancelToy();return true}
  if(fresh&&!moving){
   if(loose)tidy(side)
   else held.position.set(-1.7,1,2.5)
   return true
  }
  let place
  if(toy&&!guide){
   const target=landing(e,toy,side)
   if(target==='box'){tidy(side);return true}
   if(target!=='pet'){window.placeToy(id,target);return true}
   // Let the toy settle near the side of the kitten where the child released it.
   const sign=p.x<0?-1:1
   place=freeFloor(toy,sign*(1.87+Math.abs(p.x)*.62),clamp(3.4-p.y*.59,1.25,3.5))
   toy.from=p.clone();toy.elapsed=0;toy.speed=clamp(speed,-6,6)
  }else if(Math.abs(p.x)>1.94||p.y<.18||p.y>5.68){
   held.position.set(-1.7,1,2.5);return true
  }
  action(id==='cloth'?'wipe':id==='comb'?'groom':id==='duck'?'hi':'joy')
  window.used(id,place)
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
  const size=base.scale.x/.984
  bed.scale.set(size,(bedtime+.01)*size,size);base.position.y=.23+bedtime*.21*size
  chores.scale.setScalar(size)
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
 // Animate the placed mesh itself. Its saved destination already exists in case
 // the page is closed mid-stroke. No prop clone or hidden hit target is left behind.
 const tip=new T.Vector3()
 function strokeToy(o,dt){
  const comb=o.key==='comb',t=o.elapsed+=dt
  const toHead=T.MathUtils.smoothstep(t,0,.34)
  const drop=T.MathUtils.smoothstep(t,1.77,2.36)
  const sweep=Math.sin(t*6.4)
  if(comb)tip.set(.54*sweep,1.52-.085*sweep*sweep,.42)
  else tip.set(.46*sweep,-.32+.17*Math.sin(t*8),1.59)
  head.localToWorld(tip)
  const obj=o.loose
  obj.position.lerpVectors(o.from,tip,toHead)
  if(t<1.77)(o.release??=new T.Vector3()).copy(obj.position)
  else obj.position.lerpVectors(o.release||tip,o.home,drop)
  obj.position.y+=.18*Math.sin(Math.PI*drop)
  const active=toHead*(1-drop)
  obj.rotation.x=(comb?-.94:0)*(1-active)
  obj.rotation.y=(comb?.26:.31)*(1-active)
  obj.rotation.z=-.22*sweep*active
  o.shade.visible=drop>.75
  if(comb)hat.visible=!held&&drop>.15&&inventory.equipped.includes('hat')
  if(drop===1)o.from=null
 }
 function animate(t,dt,night,side,arms,base){
  hat.visible=id!=='hat'&&inventory?.equipped.includes('hat')||false
  together(t,dt,night,arms,base)
  for(let i=returning.length-1;i>=0;i--){
   const item=returning[i],u=Math.min(1,(item.age+=dt)/.42)
   const end=right.localToWorld(new T.Vector3(-.72,2.2,.77))
   item.model.position.lerpVectors(item.start,end,u*u*(3-2*u))
   item.model.position.y+=Math.sin(u*Math.PI)*1.07
   item.model.scale.setScalar(1-u*u)
   if(u===1||side!==0){item.model.removeFromParent();returning.splice(i,1)}
  }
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
  for(const o of props){
   if(o.placed)o.shade.visible=o.loose.visible=!o.onFurniture||side===0
   if(!o.from||!o.placed)continue
   if(o.key==='comb'||o.key==='cloth'){
    strokeToy(o,dt);continue
   }
   const f=Math.min(1,(o.elapsed+=dt)/.83)
   const obj=o.loose
   obj.position.lerpVectors(o.from,o.home,1-(1-f)**2)
   obj.position.x+=o.speed*.07*Math.sin(Math.PI*f)
   const bounce=o.key==='ball'?1.35:.53
   obj.position.y+=bounce*(1-f)*Math.abs(Math.sin(2.5*Math.PI*f))
   obj.rotation.z=o.angle+(o.key==='ball'?tau*(1-f):.4*Math.sin(f*tau)*(1-f))
   o.shade.position.x=obj.position.x;o.shade.position.z=obj.position.z
   if(f===1)o.from=null
  }
  if(!held||side!==0)return
  const paw=arms[held.position.x>0?1:0]
  const reach=Math.max(0,1-Math.abs(held.position.x)/2.75)
  paw.rotation.x-=reach*(1.24+.23*Math.sin(t*7))
  paw.rotation.z+=(held.position.x>0?1:-1)*reach*.44
  const p=held.position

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
 return {sync,layout:arrange,away,take,pickUp,animate,models,down,move,up,dial,bottle,frame,honors,focus:x=>{coach=x},awake:()=>coach||held||guide}
}
