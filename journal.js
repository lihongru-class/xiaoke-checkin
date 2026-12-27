// Each occurrence has its own stable numeric id, compatible with player_days.done.
export const weekday=date=>new Date(date+'T12:00:00').getDay()
export function shift(date,n){
 const d=new Date(date+'T12:00:00')
 d.setDate(d.getDate()+n)
 return d.toLocaleDateString('sv-SE')
}
export function initBook(s,date){
 if(s.book)return s.book
 const amount=s.coins
 s.book={plans:{},records:[],focus:[],settings:{bonus:5,pet:false,home:'room',opening:false},opening:amount,created:date}
 for(const [k,d] of Object.entries(s.days)){
  if(d.done.length||d.bonus){
   d.snapshot=makeList(s.tasks,k,s.confirm)
   for(const id of d.done)if(!d.snapshot.some(t=>t.id===id))d.snapshot.push({id,name:'过往任务',icon:'⭐',pay:0,legacy:true})
   d.legacy=[...d.done];d.bonusRate=d.bonus?0:5
  }
 }
 remember(s,date)
 s.book.firstPlan=structuredClone(s.book.plans[date])
 if(amount)post(s,date,0,'期初星星','opening',{amount})
 return s.book
}
function makeList(tasks,date,confirm=[]){
 return tasks.filter(t=>!t.week||t.week.includes(weekday(date))).flatMap(t=>
  Array.from({length:t.times||1},(_,n)=>({...t,base:t.id,id:n?-(t.id*10+n):t.id,adult:confirm.includes(t.id),name:t.name+((t.times||1)>1?' · '+(n+1):'')})))
}
export function remember(s,date){
 s.book.plans[date]={tasks:structuredClone(s.tasks),confirm:[...s.confirm],bonus:s.book.settings.bonus}
 const d=s.days[date]
 if(d){
  const fixed=(d.snapshot||[]).filter(t=>d.done.includes(t.id))
  const list=makeList(s.tasks,date,s.confirm)
  d.snapshot=list.map(t=>fixed.find(x=>x.id===t.id)||t).concat(fixed.filter(t=>!list.some(x=>x.id===t.id)))
  if(!d.bonus)d.bonusRate=s.book.settings.bonus
 }
}
export function listFor(s,date){
 const d=s.days[date]
 if(d?.snapshot)return d.snapshot
 const dates=Object.keys(s.book.plans).sort()
 const key=dates.filter(k=>k<=date).pop()||dates[0]
 const p=date<s.book.created&&s.book.firstPlan?s.book.firstPlan:s.book.plans[key]
 const list=makeList(p.tasks,date,p.confirm)
 if(d){d.snapshot=list;d.bonusRate=p.bonus}
 return list
}
export function planned(s,date){
 if(date<s.book.created&&!s.days[date]?.done.length)return 0
 return listFor(s,date).length
}
export const entry=(s,k)=>s.days[k]??={done:[],alerts:[]}
export const realLimit=s=>Math.max(0,s.coins-(s.book.settings.opening?0:s.book.opening))
export function post(s,date,delta,note,kind,info={}){
 if(!Number.isSafeInteger(delta)||s.coins+delta<0||s.coins+delta>2147483647||kind==='real'&&-delta>realLimit(s))return false
 const rec={id:crypto.randomUUID?.()||Date.now()+'-'+Math.random(),at:Date.now(),date,delta,note,kind,...info}
 if(kind==='opening')rec.delta=info.amount
 if(delta<0&&kind!=='real'&&kind!=='reverse'){
  rec.used=Math.min(-delta,s.book.opening)
  s.book.opening-=rec.used
 }
 s.coins+=delta
 rec.balance=s.coins
 s.book.records.push(rec)
 return rec
}
export function settle(s,date,ids,source,adult=false){
 const d=entry(s,date),list=listFor(s,date),selected=list.filter(t=>ids.includes(t.id)&&!d.done.includes(t.id))
 if(!selected.length||selected.some(t=>t.adult&&!adult))return null
 const bonus=!d.bonus&&d.done.length+selected.length===list.length?d.bonusRate:0
 const value=selected.reduce((n,t)=>n+t.pay,0)+bonus
 if(s.coins+value>2147483647)return null
 for(const t of selected){
  d.done.push(t.id)
  post(s,date,t.pay,t.name,'task',{slot:t.id,source})
 }
 if(bonus){d.bonus=true;post(s,date,bonus,'全部完成','bonus')}
 return {n:selected.length,value,bonus}
}
export const active=(s,r)=>!s.book.records.some(x=>x.reverse===r.id)
export function reverse(s,r){
 if(!r||!active(s,r)||!['task','real','add','sub'].includes(r.kind))return false
 const d=s.days[r.date]
 if(r.kind==='task'&&!d?.done.includes(r.slot))return false
 const bonus=r.kind==='task'&&d.bonus?s.book.records.findLast(x=>x.kind==='bonus'&&x.date===r.date&&active(s,x)):null
 const remaining=s.coins-r.delta-(bonus?.delta||0)
 if(remaining<0||remaining>2147483647||!s.book.settings.opening&&remaining<s.book.opening)return false
 if(r.kind==='task'){
  d.done=d.done.filter(x=>x!==r.slot)
  if(bonus){post(s,r.date,-bonus.delta,'撤销全勤','reverse',{reverse:bonus.id});d.bonus=false}
 }
 if(r.used)s.book.opening+=r.used
 return post(s,r.date,-r.delta,'撤销 · '+r.note,'reverse',{reverse:r.id})
}
export function begin(s,t,min,now=Date.now()){
 if(s.timer)return false
 s.timer={id:t?.id??null,name:t?.name||'自由专注',icon:t?.icon,min,end:now+min*60000,uid:now+'-'+Math.random()}
 if(!t)s.book.settings.minutes=min
 return true
}
export const left=(t,now=Date.now())=>Math.max(0,t.pause||t.end-now)
export function logTime(s,k,now=Date.now()){
 const t=s.timer
 if(!t)return
 t.uid??='old-'+t.end
 if(s.book.focus.some(f=>f.uid===t.uid))return
 const sec=Math.floor((t.min*60000-left(t,now))/1000)
 if(sec>0)s.book.focus.push({uid:t.uid,date:k,sec,name:t.name,task:t.id})
}
