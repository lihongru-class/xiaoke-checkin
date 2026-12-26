import {post} from './journal.js'
// Stable IDs are shared by the shop, the meshes and the save file.
export const catalog=[
 ['duck','小黄鸭',5],['ball','蓝色小皮球',8],['wand','羽毛逗猫棒',12,2],
 ['comb','小木梳',0],['cloth','小毛巾',5],
 ['bow','蝴蝶结',15],['bell','铃铛项圈',20],['hat','小草帽',35,3],['specs','圆框眼镜',40,3],
 ['plant','小盆栽',30,4],['painting','花朵挂画',40,4],['lamp','星星夜灯',60,4],['mat','云朵地毯',80,4]
].map(([id,name,cost,level=1],i)=>({id,name,cost,level,tab:i<3?0:i<5?1:i<9?2:3}))
catalog.push({id:'books',icon:'📖',name:'彩虹书架',cost:45,level:4,tab:3})
export const levels=[0,5,15,30,50,80,120,180,250,365]
export const count=s=>Object.values(s.days).reduce((n,d)=>n+new Set(d.done).size,0)
export const rank=s=>levels.filter(n=>count(s)>=n).length
export const available=(s,id)=>catalog.some(c=>c.id===id&&(!c.cost||s.owned.includes(id)))
export const habits=()=>[['🪥','认真刷牙',2,'07:10'],['shirt','自己穿衣',0,'07:30'],['🫧','饭前洗手',0,'11:45'],['🧸','收好玩具',0,'17:30'],['📖','亲子阅读',5,'19:45']].map(([icon,name,min,time],id)=>({id,name,icon,min,time,pay:5}))
export const badges=['勇敢第一步','美好的一天','第一份礼物','闪闪发光','整理小达人','温柔小主人','坚持小勇士','心愿成真']
export function award(s,date){
 const n=count(s),tidy=s.tasks.filter(t=>t.icon==='🧸').map(t=>t.id),days=Object.values(s.days)
 const conditions=[n,s.days[date]?.bonus,s.owned.length,n>=10,days.filter(d=>d.done.some(id=>tidy.includes(id))).length>=7,Object.keys(s.days).filter(k=>s.days[k].brush||s.days[k].pat||s.book?.care?.history?.[k]).length>=7,n>=50,s.wish?.fulfilled]
 const earned=[]
 conditions.forEach((ok,i)=>{if(ok&&!s.medals[i]){s.medals[i]=date;earned.push(i)}})
 return earned
}
export function complete(s,date,t){
 const d=s.days[date]
 if(!t||d.done.includes(t.id)||!s.tasks.some(x=>x.id===t.id))return
 d.done.push(t.id)
 const bonus=!d.bonus&&s.tasks.every(x=>d.done.includes(x.id))?5:0
 if(bonus)d.bonus=true
 s.coins+=t.pay+bonus
 s.timer=null
 return {bonus,earned:award(s,date)}
}
export function purchase(s,c,date){
 if(!c||available(s,c.id)||s.coins<c.cost||rank(s)<c.level)return false
 if(!date||!post(s,date,-c.cost,c.name,'shop'))return false
 s.owned.push(c.id);return true
}
export function extraState(s){
 const flags={}
 for(const [date,d] of Object.entries(s.days))if(d.pat||d.play||d.bonus||d.tidy||d.lastAlert)flags[date]=[!!d.pat,!!d.play,!!d.bonus,d.lastAlert||0,!!d.tidy]
 return {v:1,book:s.book,wish:s.wish,rules:s.tasks.map(({id,times,week})=>({id,times,week})),places:s.places,owned:s.owned,equipped:s.equipped,medals:s.medals,hooks:s.hooks,guide:s.guide,bedtime:s.bedtime,confirm:s.confirm,flags}
}
export function hydrate(s,data){
 if(data?.v===1){
  if(data.book)s.book=data.book
  if(data.wish)s.wish=data.wish
  for(const t of s.tasks||[])Object.assign(t,data.rules?.find(r=>r.id===t.id)||{})
  for(const key of ['places','owned','equipped','medals','hooks','guide','bedtime','confirm'])if(data[key]!=null)s[key]=data[key]
  for(const [date,[pat,play,bonus,lastAlert,tidy=false]] of Object.entries(data.flags||{}))if(s.days[date])Object.assign(s.days[date],{pat,play,bonus,lastAlert,tidy})
 }
 s.places??={}
 // Retire the old toy mouse at its original price, once per saved purchase.
 if(s.owned.includes('mouse')){
  s.coins+=30
  s.owned=s.owned.filter(id=>id!=='mouse')
 }
 if(s.items[3]&&!s.owned.includes('ball'))s.owned.push('ball')
 if((s.hat||s.items[4])&&!s.owned.includes('hat')){
  s.owned.push('hat')
  if(s.hat)s.equipped.push('hat')
 }
 return s
}

// Only replace the untouched starter set. Keep IDs for reading and tidying,
// so past check-ins cannot migrate to a different habit.
export function upgradeStarter(s){
 const old=[['📖','看绘本',5,10,'17:00'],['🎨','画画',10,15,'18:00'],['🧩','拼拼图',3,10,'19:00'],['🧸','收玩具',0,5,'20:00']]
 if(s.timer||s.tasks.length!==4||!s.tasks.every((t,i)=>t.id===i&&JSON.stringify([t.icon,t.name,t.min,t.pay,t.time])===JSON.stringify(old[i])))return
 s.tasks=habits().map((t,i)=>({...t,id:[4,5,6,3,0][i]}))
}
