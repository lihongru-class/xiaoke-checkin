// Build the product models once. The preview renderer uses these same objects.
export function products({T,group,box,ball,ivory,pink,gold,brown,mint}){
 const apple=new T.Group(),milk=new T.Group(),cake=new T.Group(),ballToy=new T.Group(),paper=new T.Group()
 const red='#f65242',leaf='#68c67a'
 for(let s of [-1,1]){
  ball(apple,red,.13*s,-.07,0,.36,.442,.43).rotation.z=-s*.19
  ball(apple,brown,.15*s,-.074,.406,.036,.049,.033)
 }
 box(apple,brown,0,.364,0,.063,.26,.066).rotation.z=.28
 ball(apple,leaf,.137,.446,0,.197,.097,.072).rotation.z=.54
 ball(apple,ivory,-.29,.16,.34,.051,.085,.026).rotation.z=-.52
 const disc=(p,c,y,w,h)=>{const o=new T.Mesh(new T.CylinderGeometry(w,w,h,48),new T.MeshStandardMaterial({color:c}));o.position.y=y;p.add(o);return o}
 box(milk,'#fff8e5',0,-.073,0,.67,.89,.67,.19)
 disc(milk,ivory,.385,.211,.227);disc(milk,'#65b4ed',.512,.265,.15)
 box(milk,'#85cbff',0,-.096,0,.686,.464,.681,.079)
 for(let j=0;j<5;j++)ball(milk,ivory,.098*Math.sin(j*1.257),-.091+.098*Math.cos(j*1.257),.353,.073)
 ball(milk,gold,0,-.09,.42,.058)
 disc(cake,'#ed9f49',-.14,.49,.57)
 for(let y of [-.2,.04])disc(cake,'#fff5da',y,.506,.11)
 disc(cake,pink,-.071,.505,.096)
 disc(cake,ivory,.169,.512,.115)
 for(let j=0;j<10;j++)ball(cake,ivory,.407*Math.sin(j*.628),.215,.407*Math.cos(j*.628),.116)
 ball(cake,red,0,.355,0,.174,.19,.174)
 ball(cake,leaf,.11,.512,0,.13,.048,.073).rotation.z=.38
 ball(ballToy,'#ff7976',0,0,0,.44)
 for(let y of [-.21,0,.21]){
  const ring=new T.Mesh(new T.TorusGeometry(Math.sqrt(.44**2-y*y),y? .023:.047,12,48),new T.MeshStandardMaterial({color:y?ivory:gold}))
  ring.rotation.x=Math.PI/2;ring.position.y=y;ballToy.add(ring)
 }
 ballToy.rotation.z=.52
 box(paper,'#f1bbd7',0,0,0,1,1,.036,.018)
 for(let i=-2;i<=2;i++)box(paper,'#fbd9e7',i*.2,0,.02,.069,.99,.013)
 for(let [x,y,r] of [[-.19,.16,.16],[.26,-.19,.11],[-.32,-.32,.069],[.32,.33,.065]]){
  for(let j=0;j<5;j++)ball(paper,'#fff6f5',x+r*Math.sin(j*1.257),y+r*Math.cos(j*1.257),.041,r*.785,r*.785,.022)
  ball(paper,'#ff9c75',x,y,.07,r*.46,r*.46,.021)
 }
 return {apple,milk,cake,ballToy,paper}
}

// Small solid toys for task, navigation and reward icons.
export function symbols({T,box,ball,ivory,pink,gold,brown,mint,star,wood}){
 const icons={},blue='#63aff5',red='#ff6453',leaf='#65bf67',purple='#ad88df'
 const make=id=>icons[id]=new T.Group()
 const bar=(p,c,x,y,w,h,a=0,z=.1)=>{const o=box(p,c,x,y,z,w,h,.21,.099);o.rotation.z=a;return o}
 let p=make('📖')
 for(let s of [-1,1]){
  bar(p,blue,s*.49,0,1.1,1.48,s*.11)
  bar(p,ivory,s*.468,.065,.9,1.32,s*.11,.24)
  for(let i=0;i<3;i++)bar(p,i?wood:mint,s*.465,.29-i*.26,.6,.079,s*.11,.292)
 }
 bar(p,red,.22,.57,.19,.61,0,.37)
 p=make('🎨')
 ball(p,'#ffc274',0,0,0,1,.89,.19)
 for(let [i,c] of [red,blue,mint,purple].entries())ball(p,c,.64*Math.cos(i*1.08),.61*Math.sin(i*1.08),.19,.203,.203,.095)
 bar(p,brown,-.06,-.32,1.62,.14,.81,.29);ball(p,red,.62,.41,.41,.174,.37,.16).rotation.z=-.72
 p=make('🧩')
 for(let [x,y,c] of [[-.46,.46,mint],[.46,.46,gold],[-.46,-.46,red],[.46,-.46,blue]]){
  bar(p,c,x,y,.88,.88)
  if(x*y<0)for(let [a,b] of [[0,y],[x,0]])ball(p,c,a,b,.166,.205,.205,.094)
 }
 p.rotation.z=-.18
 p=make('🧸')
 for(let s of [-1,1]){
  ball(p,wood,s*.55,.81,0,.293);ball(p,pink,s*.55,.81,.198,.154)
  ball(p,wood,s*.49,-.56,0,.296);ball(p,wood,s*.58,-.164,0,.21)
 }
 ball(p,wood,0,-.368,0,.51);ball(p,wood,0,.424,0,.71,.62,.52)
 ball(p,ivory,0,.274,.47,.325,.218,.106);ball(p,brown,0,.326,.57,.095)
 for(let s of [-1,1])ball(p,brown,s*.29,.49,.491,.068)
 p=make('🏃')
 ball(p,gold,.3,.87,0,.272)
 bar(p,mint,0,.18,.42,.82,-.52)
 for(let s of [-1,1]){
  bar(p,s>0?red:blue,s*.39,-.42,.28,.88,s*.96)
  bar(p,wood,s*.47,.33,.19,.71,-.97*s)
  bar(p,red,s*.63,-.73,.47,.215)
 }
 p=make('🪥')
 bar(p,mint,0,0,.32,2.17);bar(p,ivory,.19,.66,.48,.61)
 for(let i=0;i<4;i++)bar(p,blue,.38,.45+i*.15,.32,.12)
 p.rotation.z=-.53
 p=make('🎹')
 bar(p,brown,0,0,2.3,1.62)
 for(let i=-2;i<=2;i++)bar(p,ivory,i*.426,-.12,.4,1.19,0,.24)
 for(let i of [-1.5,-.5,1.5])bar(p,brown,i*.426,.19,.24,.63,0,.41)
 p=make('✏');bar(p,gold,0,0,.45,1.74);bar(p,pink,0,-.92,.45,.32)
 const tip=new T.Mesh(new T.ConeGeometry(.225,.56,32),new T.MeshStandardMaterial({color:wood}));tip.position.set(0,1.12,.1);p.add(tip);p.rotation.z=-.69
 p=make('🛏');bar(p,wood,0,-.28,2.35,.38);bar(p,wood,-1,.09,.23,1.3)
 bar(p,ivory,-.64,.2,.66,.46);bar(p,blue,.38,.15,1.59,.61)
 p=make('🧹');bar(p,wood,0,.47,.19,1.55);bar(p,gold,0,-.56,1.05,.83);bar(p,red,0,-.22,1.07,.205);p.rotation.z=-.48
 p=make('🎵');bar(p,purple,0,.63,1.41,.26,.135)
 for(let s of [-1,1]){bar(p,purple,s*.58,.025+s*.08,.21,1.3);ball(p,purple,s*.58-.21,-.58+s*.08,0,.314,.239,.231)}
 p=make('🫧')
 for(let [x,y,r] of [[-.5,.45,.45],[.355,.685,.3],[.29,.18,.48]]){ball(p,'#85deff',x,y,0,r);ball(p,ivory,x-r*.24,y+r*.32,r*.87,r*.18)}
 bar(p,pink,0,-.37,1.94,.74);bar(p,'#ffbaba',0,-.24,1.9,.38,0,.26)
 p=make('🪮');bar(p,'#b97ae4',0,.36,2.14,.45)
 for(let i=-4;i<=4;i++)bar(p,'#ba8bef',i*.22,-.18,.147,1.04)
 p.rotation.z=.34
 p=make('⭐');star(p,0,0,0,1)
 p=make('🪙');ball(p,'#ea9626',0,0,0,1,1,.28);ball(p,'#ffce42',0,.056,.12,.907,.907,.213);star(p,0,.064,.346,.61)
 p.children.at(-1).material=new T.MeshStandardMaterial({color:'#fff1ac'})
 p=make('🎟️');bar(p,pink,0,0,2.17,1.22);star(p,-.27,0,.31,.41);bar(p,ivory,.54,0,.082,1.22,0,.24);p.rotation.z=.25
 p=make('✅');bar(p,mint,-.42,-.31,.38,1.1,.78);bar(p,mint,.32,.053,.38,2,-.68)
 p=make('🏠');bar(p,'#ffd38c',0,-.25,1.55,1.23);bar(p,mint,0,-.52,.52,.76,0,.31)
 for(let s of [-1,1])bar(p,red,.478*s,.54,1.45,.33,-s*.63)
 for(let [idx,key] of ['🌰','🌱','🌿','🌳'].entries()){
  p=make(key);ball(p,wood,0,-.63,0,.51,.27,.34)
  if(idx){bar(p,leaf,0,-.34,.14,.87);for(let j=0;j<idx;j++)for(let s of [-1,1])ball(p,leaf,.27*s,.24*j-.098,0,.396,.178,.156).rotation.z=s*.54}
  if(idx===3)ball(p,leaf,0,.59,0,.679,.511,.288)
 }
 return icons
}
