import {decorate,iconHTML} from './pictures.js'
import {art,sparks} from './design.js'
import {action,dress,goRoom,updateRoom,setNight} from './scene.js'
import cloudbase from '@cloudbase/js-sdk'
const CLOUDBASE_ENV_ID=typeof __CLOUDBASE_ENV_ID__==='string'?__CLOUDBASE_ENV_ID__:''
const CLOUDBASE_REGION=typeof __CLOUDBASE_REGION__==='string'?__CLOUDBASE_REGION__:'ap-shanghai'
const CLOUDBASE_PUBLISHABLE_KEY=typeof __CLOUDBASE_PUBLISHABLE_KEY__==='string'?__CLOUDBASE_PUBLISHABLE_KEY__:''
const cloud=CLOUDBASE_ENV_ID&&CLOUDBASE_PUBLISHABLE_KEY?cloudbase.init({env:CLOUDBASE_ENV_ID,region:CLOUDBASE_REGION,accessKey:CLOUDBASE_PUBLISHABLE_KEY}):null
const auth=cloud?cloud.auth:null
const rdb=cloud?cloud.rdb():null
const LEGACY_KEY='xiaoke.1',GUEST_KEY='xiaoke.guest',ACCOUNT_KEY_PREFIX='xiaoke.account.',PENDING_KEY_PREFIX='xiaoke.pending.'
const $=q=>document.querySelector(q),dlg=$('dialog'),day=()=>new Date().toLocaleDateString('sv-SE')
function defaultState(){
 return {coins:20,tickets:1,items:[2,0,0,0,0,0],xp:0,sound:true,days:{},tasks:[['📖','看绘本',5,10,'17:00'],['🎨','画画',10,15,'18:00'],['🧩','拼拼图',3,10,'19:00'],['🧸','收玩具',0,5,'20:00']].map(([icon,name,min,pay,time],id)=>({id,name,icon,min,pay,time}))}
}
function normalizeState(raw){
 const base=defaultState()
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return base
 const state={...base,...raw}
 if(!Array.isArray(state.items))state.items=base.items.slice()
 if(!Array.isArray(state.tasks))state.tasks=base.tasks
 if(!state.days||typeof state.days!=='object'||Array.isArray(state.days))state.days={}
 for(const [date,d] of Object.entries(state.days))state.days[date]={...(d||{}),done:Array.isArray(d?.done)?d.done:[],alerts:Array.isArray(d?.alerts)?d.alerts:[]}
 return state
}
function loadStored(sk){
 try{return normalizeState(JSON.parse(localStorage.getItem(sk)||'null'))}catch{return defaultState()}
}
if(!localStorage.getItem(GUEST_KEY)&&localStorage.getItem(LEGACY_KEY)){
 localStorage.setItem(GUEST_KEY,localStorage.getItem(LEGACY_KEY))
 localStorage.removeItem(LEGACY_KEY)
}
let storageKey=GUEST_KEY
let s=loadStored(GUEST_KEY)
let today,mode='',voice='',timeout,spin=false
let user=null,authAvailable=Boolean(cloud&&auth),authChecked=false,authReady=false
let syncTimer=0,syncPending=false,syncing=false,lastSyncAt=0,lastSyncError='',lastCloud=null
let authInFlight=null,pendingVerifyOtp=null,pendingEmail=''
const goods=[['🍎','苹果',1,5],['🥛','牛奶',1,10],['🍰','蛋糕',1,16],['⚽','皮球',1],['🧢','花帽子',1],['🌸','樱花墙',1]]
const nightButton=$('#night')
let bedtime=s.bedtime??={enabled:false,off:'20:30',on:'07:00'}
function nextOccurrence(now,time){
 const [hours,minutes]=time.split(':').map(Number)
 const next=new Date(now)
 next.setHours(hours,minutes,0,0)
 if(next<=now)next.setDate(next.getDate()+1)
 return next.getTime()
}
function syncNight(now=new Date()){
 const nextOff=nextOccurrence(now,bedtime.off),nextOn=nextOccurrence(now,bedtime.on)
 const scheduled=bedtime.enabled&&nextOn<nextOff
 const override=bedtime.override
 const night=override&&(!bedtime.enabled||now.getTime()<override.until)?override.night:scheduled
 if(nightButton.getAttribute('aria-pressed')===String(night))return
 nightButton.setAttribute('aria-pressed',String(night))
 nightButton.innerHTML=art(night?'sun':'moon')
 document.body.dataset.night=String(night)
 setNight(night)
}
function bedtimeForm(){
 page('bedtime','定时关灯','请家长设置睡觉时间',`
 <form id="bedtime-form">
 <label class="bedtime-toggle"><input type="checkbox" name="enabled" ${bedtime.enabled?'checked':''}> 每天自动切换夜晚模式</label>
 <div class="row">
 <label>关灯时间 <input type="time" name="off" value="${bedtime.off}" required></label>
 <label>开灯时间 <input type="time" name="on" value="${bedtime.on}" required></label>
 </div>
 <p>按这台设备的当地时间执行。手动切换会持续到下一次定时切换。</p>
 <div class="row">${btn('manage','返回')}<button type="submit" class="primary">保存</button></div>
 </form>`)
 const form=$('#bedtime-form')
 form.elements.on.oninput=form.elements.off.oninput=()=>form.elements.on.setCustomValidity('')
 form.onsubmit=e=>{
  e.preventDefault()
  const {enabled,off,on}=form.elements
  if(enabled.checked&&off.value===on.value){
   on.setCustomValidity('关灯和开灯时间需要不同。')
   on.reportValidity()
   return
  }
  Object.assign(bedtime,{enabled:enabled.checked,off:off.value,on:on.value})
  delete bedtime.override
  syncNight()
  run('manage')
 }
}
function save(){
 localStorage.setItem(storageKey,JSON.stringify(s))
 queueSync()
}
function esc(value){return String(value??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))}
function authErrorMessage(error){
 const code=String(error?.code||''),message=String(error?.message||error||'')
 const translations=[
  ['Invalid email','邮箱格式不正确'],
  ['invalid_email','邮箱格式不正确'],
  ['Unable to validate email','邮箱格式不正确'],
  ['Email rate limit exceeded','验证邮件发得太频繁了，请稍后再试'],
  ['over_email_send_rate_limit','验证码发送太频繁了，请稍后再试'],
  ['resource_exhausted','操作太频繁了，请稍后再试'],
  ['Token has expired or is invalid','验证码不对或已过期，请重新获取'],
  ['Invalid token','验证码不对或已过期，请重新获取'],
  ['otp_expired','验证码不对或已过期，请重新获取'],
  ['invalid_code','验证码不正确，请重新输入'],
  ['code_expired','验证码已过期，请重新获取'],
  ['invalid_argument','验证码或邮箱不正确，请检查后重试'],
  ['unreachable','网络连接失败，请检查网络后再试'],
  ['unavailable','服务暂不可用，请稍后再试'],
  ['Failed to fetch','网络连接失败，请检查网络后再试'],
  ['NetworkError','网络连接失败，请检查网络后再试'],
  ['captcha_required','需要完成人机验证后再试'],
  ['captcha_invalid','人机验证失败，请重试'],
  ['already_exists','这个邮箱已经注册过了，直接登录即可'],
  ['email_exists','这个邮箱已经存在'],
 ]
 const match=translations.find(([needle])=>message.includes(needle)||code.includes(needle))
 return match?match[1]:(message||'操作失败，请稍后再试')
}
const EMPTY_CLOUD={profile:null,wallet:null,tasks:[],days:[]}
const TABLES={profile:'player_profiles',wallet:'player_wallets',tasks:'player_tasks',days:'player_days'}
function rowsFromState(state,uid){
 return {
  profile:{user_id:uid,pet_name:state.profile?.petName||'',child_name:state.profile?.childName||'',age:Number.isInteger(state.profile?.age)?state.profile.age:null,adopted:!!state.adopted,hat:!!state.hat,rose:!!state.rose},
  wallet:{user_id:uid,coins:Number(state.coins)||0,tickets:Number(state.tickets)||0,xp:Number(state.xp)||0,items:(state.items||[]).map(Number)},
  tasks:(state.tasks||[]).map((t,i)=>({user_id:uid,task_id:t.id,position:i,name:t.name,icon:t.icon,min:Number(t.min),pay:Number(t.pay),time:t.time||''})),
  days:Object.entries(state.days||{}).map(([date,d])=>({user_id:uid,day:date,done:[...new Set(d.done||[])].sort((a,b)=>a-b),alerts:[...new Set(d.alerts||[])].sort((a,b)=>a-b),wash:!!d.wash,brush:!!d.brush})).sort((a,b)=>a.day.localeCompare(b.day)),
 }
}
function cloudStateFromRows(profileRow,walletRow,taskRows,dayRows){
 if(!profileRow&&!walletRow&&!taskRows.length&&!dayRows.length)return null
 const state=defaultState()
 state.tasks=[];state.days={}
 if(profileRow){
  state.adopted=!!profileRow.adopted;state.hat=!!profileRow.hat;state.rose=!!profileRow.rose
  if(profileRow.pet_name||profileRow.child_name)state.profile={petName:profileRow.pet_name||'小橘',childName:profileRow.child_name||'',age:profileRow.age==null?'':Number(profileRow.age)}
 }
 if(walletRow){
  state.coins=Number(walletRow.coins)||0;state.tickets=Number(walletRow.tickets)||0;state.xp=Number(walletRow.xp)||0
  if(Array.isArray(walletRow.items))state.items=walletRow.items.map(Number)
 }
 if(taskRows.length)state.tasks=[...taskRows].sort((a,b)=>(Number(a.position)||0)-(Number(b.position)||0)).map(t=>({id:Number(t.task_id),name:t.name,icon:t.icon,min:Number(t.min),pay:Number(t.pay),time:t.time||''}))
 for(const row of dayRows){const d={done:(row.done||[]).map(Number),alerts:(row.alerts||[]).map(Number)};if(row.wash)d.wash=true;if(row.brush)d.brush=true;state.days[row.day]=d}
 return state
}
async function fetchCloudState(uid){
 const results=await Promise.all([
  rdb.from(TABLES.profile).select('*').eq('user_id',uid),
  rdb.from(TABLES.wallet).select('*').eq('user_id',uid),
  rdb.from(TABLES.tasks).select('*').eq('user_id',uid),
  rdb.from(TABLES.days).select('*').eq('user_id',uid),
 ])
 for(const result of results)if(result.error)throw result.error
 return cloudStateFromRows(results[0].data?.[0]||null,results[1].data?.[0]||null,results[2].data||[],results[3].data||[])
}
function mergeDays(a={},b={}){
 const out={}
 for(const date of new Set([...Object.keys(a),...Object.keys(b)])){
  const x=a[date]||{},y=b[date]||{}
  const merged={done:[...new Set([...(x.done||[]),...(y.done||[])])].sort((p,q)=>p-q),alerts:[...new Set([...(x.alerts||[]),...(y.alerts||[])])].sort((p,q)=>p-q)}
  if(x.wash||y.wash)merged.wash=true
  if(x.brush||y.brush)merged.brush=true
  out[date]=merged
 }
 return out
}
function mergeProgress(localState,cloudState){
 const local=normalizeState(localState)
 if(!cloudState)return local
 const merged=normalizeState(local)
 merged.adopted=!!(cloudState.adopted||local.adopted)
 merged.hat=!!(cloudState.hat||local.hat)
 merged.rose=!!(cloudState.rose||local.rose)
 merged.profile=cloudState.profile||local.profile
 merged.coins=Math.max(Number(cloudState.coins)||0,Number(local.coins)||0)
 merged.tickets=Math.max(Number(cloudState.tickets)||0,Number(local.tickets)||0)
 merged.xp=Math.max(Number(cloudState.xp)||0,Number(local.xp)||0)
 merged.items=local.items.map((value,i)=>Math.max(Number(value)||0,Number(cloudState.items?.[i])||0))
 const cloudTasks=Array.isArray(cloudState.tasks)?cloudState.tasks:[]
 const seen=new Set(cloudTasks.map(task=>task.id))
 const mergedTasks=[...cloudTasks]
 for(const task of local.tasks)if(!seen.has(task.id))mergedTasks.push(task)
 merged.tasks=mergedTasks
 merged.days=mergeDays(local.days,cloudState.days)
 return merged
}
function hasProgress(state){
 return Boolean(state?.xp>0||state?.hat||state?.rose||Number(state?.tickets)>1||Object.values(state?.days||{}).some(d=>(d.done||[]).length||d.wash||d.brush))
}
async function pushCloudRows(uid,rows,baseline){
 const now=new Date().toISOString(),base=baseline||EMPTY_CLOUD
 const changed=(a,b)=>JSON.stringify(a)!==JSON.stringify(b)
 if(changed(rows.profile,base.profile)){
  const result=await rdb.from(TABLES.profile).upsert({...rows.profile,updated_at:now},{onConflict:'user_id'})
  if(result.error)throw result.error
 }
 if(changed(rows.wallet,base.wallet)){
  const result=await rdb.from(TABLES.wallet).upsert({...rows.wallet,updated_at:now},{onConflict:'user_id'})
  if(result.error)throw result.error
 }
 if(changed(rows.tasks,base.tasks)){
  const removed=await rdb.from(TABLES.tasks).delete().eq('user_id',uid)
  if(removed.error)throw removed.error
  if(rows.tasks.length){
   const inserted=await rdb.from(TABLES.tasks).insert(rows.tasks.map(row=>({...row,updated_at:now})))
   if(inserted.error)throw inserted.error
  }
 }
 const baseDays=new Map((base.days||[]).map(row=>[row.day,row]))
 const currentDays=new Set(rows.days.map(row=>row.day))
 const changedDays=rows.days.filter(row=>JSON.stringify(row)!==JSON.stringify(baseDays.get(row.day)))
 if(changedDays.length){
  const result=await rdb.from(TABLES.days).upsert(changedDays.map(row=>({...row,updated_at:now})),{onConflict:'user_id,day'})
  if(result.error)throw result.error
 }
 for(const old of base.days||[])if(!currentDays.has(old.day)){
  const result=await rdb.from(TABLES.days).delete().eq('user_id',uid).eq('day',old.day)
  if(result.error)throw result.error
 }
}
function queueSync(){
 if(!user||!authReady||!rdb)return
 const rows=rowsFromState(s,user.id)
 if(lastCloud&&JSON.stringify(rows)===JSON.stringify(lastCloud))return
 localStorage.setItem(PENDING_KEY_PREFIX+user.id,'1')
 syncPending=true
 clearTimeout(syncTimer)
 syncTimer=setTimeout(()=>{flushSync()},600)
}
async function flushSync(force=false){
 clearTimeout(syncTimer)
 if(!rdb||!user||!authReady||syncing)return
 if(!force&&!syncPending)return
 syncing=true
 try{
  do{
   syncPending=false
   const uid=user.id
   const rows=rowsFromState(s,uid)
   if(force||!lastCloud||JSON.stringify(rows)!==JSON.stringify(lastCloud))await pushCloudRows(uid,rows,force?EMPTY_CLOUD:lastCloud)
   if(user?.id===uid){lastCloud=rows;lastSyncAt=Date.now();lastSyncError='';localStorage.removeItem(PENDING_KEY_PREFIX+uid)}
   force=false
  }while(syncPending&&user&&authReady)
 }catch(error){
  if(user)lastSyncError=authErrorMessage(error)
  syncPending=false
 }finally{
  syncing=false
  showSyncStatus()
 }
}
function showSyncStatus(){
 const el=$('#auth-status')
 if(!el)return
 el.textContent=!user?'':lastSyncError?('上次同步失败：'+lastSyncError):lastSyncAt?('已同步 · '+new Date(lastSyncAt).toLocaleTimeString()):'已登录，正在同步…'
}
async function enterAccount(nextUser){
 authReady=false;syncPending=false;clearTimeout(syncTimer)
 authAvailable=true;authChecked=true
 const uid=nextUser.id,accountKey=ACCOUNT_KEY_PREFIX+uid
 const cached=localStorage.getItem(accountKey),guest=localStorage.getItem(GUEST_KEY)
 const guestState=guest?loadStored(GUEST_KEY):null
 const cachedState=cached?loadStored(accountKey):null
 const pending=localStorage.getItem(PENDING_KEY_PREFIX+uid)==='1'
 const hadLocal=Boolean(guestState&&hasProgress(guestState))
 let cloudState=null,readError=null
 try{cloudState=await fetchCloudState(uid)}catch(error){readError=error}
 if(readError)s=cachedState||guestState||defaultState()
 else if(cloudState){
  s=cloudState
  if(pending&&cachedState)s=mergeProgress(cachedState,s)
  if(hadLocal)s=mergeProgress(guestState,s)
 }else if(pending&&cachedState){
  s=cachedState
  if(hadLocal)s=mergeProgress(guestState,s)
 }else s=guestState||cachedState||defaultState()
 bedtime=s.bedtime??={enabled:false,off:'20:30',on:'07:00'}
 user=nextUser;storageKey=accountKey
 localStorage.setItem(accountKey,JSON.stringify(s))
 if(!readError){localStorage.removeItem(GUEST_KEY);localStorage.removeItem(LEGACY_KEY)}
 lastCloud=null;lastSyncAt=0;lastSyncError=readError?authErrorMessage(readError):''
 if(readError){authReady=false;showSyncStatus();return {ok:false,hadCloud:false,hadLocal,error:lastSyncError}}
 authReady=true
 localStorage.setItem(PENDING_KEY_PREFIX+uid,'1')
 await flushSync(true)
 return {ok:!lastSyncError,hadCloud:Boolean(cloudState),hadLocal,error:lastSyncError}
}
async function requestEmailCode(email){
 if(!auth)throw new Error('登录服务还没有配置')
 const {data,error}=await auth.signInWithOtp({email,options:{shouldCreateUser:true}})
 if(error)throw new Error(authErrorMessage(error))
 if(!data?.verifyOtp)throw new Error('验证码发送没有完成，请稍后再试')
 return data.verifyOtp
}
async function verifyEmailCode(code,onStoryLogin){
 if(!auth||!pendingVerifyOtp||!pendingEmail)throw new Error('请先获取邮箱验证码')
 const {data,error}=await pendingVerifyOtp({token:code})
 if(error)throw new Error(authErrorMessage(error))
 if(!data?.session||!data.user)throw new Error('验证码验证没有完成，请再试一次')
 const nextUser=data.user
 pendingVerifyOtp=null;pendingEmail=''
 const info=await enterAccount(nextUser)
 if(s.adopted||s.timer)document.getElementById('story-intro')?.remove()
 mode='';if(dlg.open)dlg.close()
 render()
 if(onStoryLogin){onStoryLogin();return}
 run('manage')
 if(!info.ok)toast('已登录，但云端同步失败：'+lastSyncError)
 else if(info.hadCloud&&info.hadLocal)toast('登录成功，已合并本机进度到账号')
 else if(info.hadCloud)toast('登录成功，已读取账号进度')
 else toast('登录成功，当前进度已保存到账号')
}
async function logoutAccount(){
 if(!confirm('退出后本机将切换到未登录状态；账号进度仍保留在云端。确定退出吗？'))return
 try{
  if(user&&authReady)await flushSync()
  if(auth){const {error}=await auth.signOut();if(error)throw error}
 }catch(error){toast('退出登录失败：'+authErrorMessage(error));return}
 user=null;authReady=false;authChecked=true
 lastSyncAt=0;lastSyncError='';syncPending=false;clearTimeout(syncTimer);syncing=false;lastCloud=null
 storageKey=GUEST_KEY
 s=loadStored(GUEST_KEY)
 bedtime=s.bedtime??={enabled:false,off:'20:30',on:'07:00'}
 mode='';if(dlg.open)dlg.close()
 render();close();showStory();toast('已退出登录')
}
function initAuth(){
 if(authInFlight)return authInFlight
 authInFlight=(async()=>{
  authAvailable=Boolean(cloud&&auth)
  if(authAvailable){
   try{
    const {data,error}=await auth.getSession()
    if(error)throw error
    const sessionUser=data?.session?.user
    if(sessionUser)await enterAccount(sessionUser)
   }catch(error){lastSyncError=authErrorMessage(error)}
  }
  authChecked=true
 })()
 return authInFlight
}
function render(){
syncNight()
today=s.days[day()]??={done:[],alerts:[]}
let n=s.tasks.filter(t=>today.done.includes(t.id)).length,l=Math.min(3,1+Math.floor(s.xp/40))
dress(s.hat,s.rose,l)
$('#profile').innerHTML='<i>'+iconHTML('cat')+'</i><div><span class=pet-name></span><small><meter min=0 max=40 value='+ (l===3?40:s.xp%40)+'></meter> '+(l==3?'长大啦':s.xp%40+' / 40')+'</small></div>'
$('#profile .pet-name').textContent=(s.profile?.petName||'小橘')+' · Lv.'+l
$('#money').innerHTML=iconHTML('🪙')+s.coins
$('#sound').innerHTML=art(s.sound?'sound':'mute')
$('#tasks').dataset.timer=s.timer?'yes':'no';$('#tasks').innerHTML='<i>'+iconHTML('⭐')+'</i> '+(s.timer?(ready()?'去打卡':'继续专注'):'今日任务 '+n+'/'+s.tasks.length)
$('#tasks').innerHTML+='<span class="return-cat">'+iconHTML('cat')+'回小屋</span>'
updateRoom(s.tasks,today.done,s.timer)
$('#hint').textContent=s.timer?(ready()?'点星星，领金币！':'我陪你一起学习'):(n===s.tasks.length?'今天真棒！摸摸我吧 ♥':'摸摸我的头吧！')
save()}
import recordings from './voices.json'
const player=new Audio()
function stopVoice(){player.pause()}
const voiceAlternatives=[
  [/^到.+的时间啦！$/, '今天想先做什么呀？点一下图片吧。'],
  [/^一起.+吧，等小树长出苹果，就完成啦$/, '今天想先做什么呀？点一下图片吧。'],
  [/^你做到了！送你/, '打卡成功！'],
  [/^用\d+个金币换/, '选一个喜欢的东西吧'],
  [/^你好呀！以后我们就是好朋友啦。$/, '嗨，你来啦！'],
  [/^请输入|^用邮箱验证码登录|^当前构建没有配置/, '请家长帮忙'],
]
function speak(msg){
  voice=msg
  stopVoice()
  if(!s.sound)return
  const alternate=voiceAlternatives.find(([pattern])=>pattern.test(msg))?.[1]
  const recording=Object.hasOwn(recordings,msg)?recordings[msg]:recordings[alternate]
  if(!recording)return
  player.src=recording
  player.play().catch(()=>{})
}
function toast(msg,line=msg){clearTimeout(timeout);$('#toast').textContent=msg;decorate($('#toast'));timeout=setTimeout(()=>$('#toast').textContent='',2200);speak(line)}
function btn(a,label,c=''){return '<button type="button" class="'+c+'" data-a="'+a+'">'+label+'</button>'}
function card(a,icon,label,sub='',c=''){return btn(a,'<i>'+icon+'</i>'+label+'<small>'+sub+'</small>',c)}
function page(m,title,msg,body){
dlg.classList.toggle('login-dialog',m==='login');dlg.setAttribute('aria-label',title);mode=m;dlg.innerHTML='<div class=line>'+btn('repeat',art('sound'))+'<h2>'+title+'</h2>'+btn('close','✕')+'</div>'+body
decorate(dlg);dlg.querySelector('[data-a=repeat]').setAttribute('aria-label','再听一遍');if(!dlg.open)dlg.showModal();dlg.scrollTop=0;speak(msg)}
function close(){stopVoice();mode='';dlg.close();render()}
dlg.oncancel=e=>{e.preventDefault();if(!spin)close()}
window.pat=()=>{let a=['hi','wiggle','joy'][Math.floor(Math.random()*3)];action(a);const lines={hi:['嗨，你来啦！','我在这儿呢！'],wiggle:['跟我一起，扭一扭！','猜猜我的尾巴在哪儿？'],joy:['再摸摸我的小脑袋吧！','嘻嘻，好痒呀！']}[a];toast(lines[Math.floor(Math.random()*lines.length)])}
function tasks(){
if(s.timer&&!ready())return timer()
page('tasks','今日任务',s.timer?'时间到啦！点一下金色的小星星吧。':'今天想先做什么呀？点一下图片吧。','<div class=grid>'+s.tasks.map((t,i)=>{let ok=today.done.includes(t.id),r=s.timer?.id===t.id;return card('task:'+i,r?'⭐':t.icon,t.name,ok?'✅ 已完成':r?'点我打卡':(t.min?t.min+' 分钟':'直接打卡')+' · 🪙 '+t.pay,ok?'done':r?'ready':'')}).join('')+'</div>')}
function ready(){return s.timer&&!s.timer.pause&&s.timer.end<=Date.now()}
function timer(){let t=s.timer;page('timer',t.icon+t.name,t.pause?'歇一会儿吧。想继续，就点小三角。':'一起'+t.name+'吧，等小树长出苹果，就完成啦','<div class=clock><div><i></i><span></span></div></div>'+btn('pause',t.pause?'▶️ 继续':'⏸ 暂停','primary')+' '+btn('cancel','结束'));tick()}
function tick(){
if(!s.timer)return
if(ready()){if(!s.timer.rang){s.timer.rang=true;render();if(mode==='timer'||!dlg.open)tasks();else speak('时间到啦，点星星打卡吧')}return}
if(mode!=='timer')return
let n=Math.ceil((s.timer.pause||s.timer.end-Date.now())/1000),f=1-n/(s.timer.min*60)
$('.clock').style.setProperty('--p',f*100+'%');$('.clock i').innerHTML=iconHTML(['🌰','🌱','🌿','🌳'][Math.floor(f*4)]);$('.clock span').textContent=[Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':')}
function reward(t){
if(today.done.includes(t.id))return
today.done.push(t.id);s.coins+=t.pay;s.tickets++;s.timer=null;goRoom(0);close();action('joy');
page('reward','打卡成功！','你做到了！送你'+t.pay+'枚金币，还能扭一次蛋哦！','<div style="font-size:80px">🌳🍎</div><h2>🪙 +'+t.pay+'　🎟️ +1</h2><div class=row>'+btn('close','🏠 回家')+btn('draw','🎁 去扭蛋','primary')+'</div>')}
function shop(m){
let store=m==='store',feed=m==='feed'
page(m,store?'商城 🪙 '+s.coins:feed?'喂小橘':'照顾小橘',store?'选一个喜欢的东西吧':feed?'小肚子咕咕叫啦，给我吃点什么呀？':'帮我洗个澡，梳梳毛，好不好呀？','<div class=grid>'+(m==='care'?card('wash','🫧','洗澡',today.wash?'✅':'🪙 +3')+card('brush','🪮','梳毛',today.brush?'✅':'🪙 +3'):'')+goods.map(([icon,name,price,xp],i)=>{
if(!store&&(feed!==!!xp))return ''
let count=s.items[i],owned=!xp&&count,wear=i===4?s.hat:s.rose
return card(store&&!owned||!count?'buy:'+i:'use:'+i,icon,name,owned?i===3?'一起玩':wear?'换下':'换上':store||!count?'🪙 '+price+(xp?' · 🌱 +'+xp:''):'× '+count+' · 🌱 +'+xp)}).join('')+'</div>')}
function draw(){page('draw','惊喜扭蛋',s.tickets?'转一转黄色的小按钮，猜猜会掉出什么？':'完成一个任务，就能扭一次','<button class=glass data-a="'+(s.tickets?'spin':'tasks')+'" aria-label="转动扭蛋机">'+iconHTML('machine')+'</button><p>🎟️ × '+s.tickets+'</p>'+btn(s.tickets?'spin':'tasks',s.tickets?'扭一次':'⭐ 去做任务','primary'))}
function edit(i){
let t=s.tasks[i]||{icon:'📖',name:'',pay:10,min:5,time:''}
page('edit','任务设置','请家长设置任务','<form><div class=row><div class=picker>'+[...'📖🎨🧩🧸🏃🪥🎹✏🛏🧹⚽🎵'].map((x,j)=>'<label><input type=radio name=icon value="'+x+'" '+(x===t.icon?'checked':'')+' aria-label="'+['绘本','画画','拼图','玩具','运动','刷牙','钢琴','写字','睡觉','清洁','球','音乐'][j]+'">'+iconHTML(x)+'</label>').join('')+'</div><input required name=name maxlength=12 placeholder="任务名称" value="'+t.name+'"></div><div class=row><label>分钟（0 直接打卡）<input required type=number name=min min=0 max=120 value='+t.min+'></label><label>奖励金币<input required type=number name=pay min=1 max=99 value='+t.pay+'></label></div><label>每日提醒（页面打开时）<input name=time type=time value="'+t.time+'"></label><p><button class=primary>保存</button></p></form>'+(s.tasks[i]?btn('del:'+i,'删除任务'):''))
$('form').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),name=f.get('name').replace(/[<>&"'\x60]/g,'').trim();if(!name)return speak('请填写名称');s.tasks[i]={id:t.id??Date.now(),name,icon:f.get('icon'),min:+f.get('min'),pay:+f.get('pay'),time:f.get('time')};run('manage')}}
function run(code){
let [a,num]=code.split(':'),i=+num,t=s.tasks[i],item=goods[i]
if(spin)return

switch(a){
case 'close':return close()
case 'repeat':return speak(voice)
case 'night':{
 const now=new Date()
 const night=nightButton.getAttribute('aria-pressed')!=='true'
 bedtime.override={night,until:Math.min(nextOccurrence(now,bedtime.off),nextOccurrence(now,bedtime.on))}
 syncNight(now)
 if(night)toast('夜深了，小朋友该睡觉啦。')
 break}
case 'bedtime':bedtimeForm();break
case 'profile':profileForm();break
case 'sound':s.sound=!s.sound;toast(s.sound?'点星星做任务，点小猫一起玩！':'已静音');break
case 'history':page(a,'成长记录','看看我们一起完成了多少任务','<p>🌱 成长值 '+s.xp+'</p>'+Object.entries(s.days).reverse().map(([date,d])=>'<p>'+date+'　⭐ × '+d.done.length+'</p>').join(''));break
case 'tasks':tasks();break
case 'task':
if(today.done.includes(t.id))return speak('已经完成啦')
if(s.timer)return s.timer.id===t.id&&ready()?reward(s.timer):speak('先点星星领取奖励吧')
page(a,t.name,t.name+(t.min?'，'+t.min+'分钟，点三角开始吧':'，做好了就点星星吧'),'<p style="font-size:76px;margin:20px">'+t.icon+'</p><p>🪙 +'+t.pay+'</p>'+btn('start:'+i,t.min?'▶ 开始 '+t.min+' 分钟':'⭐ 完成打卡','primary'));break
case 'start':if(!t.min)return reward(t);s.timer={...t,end:Date.now()+t.min*60000};timer();break
case 'pause':if(ready())return tasks();if(s.timer.pause){s.timer.end=Date.now()+s.timer.pause;s.timer.pause=0}else s.timer.pause=Math.max(1,s.timer.end-Date.now());timer();break
case 'cancel':page(a,'结束专注？','现在结束没有奖励哦','<div class=row>'+btn('tasks','继续专注','primary')+btn('stop','放弃')+'</div>');break
case 'stop':s.timer=null;tasks();break
case 'feed':case 'care':case 'store':shop(a);break
case 'wash':case 'brush':{
goRoom(0);let plus=!today[a];if(plus)s.coins+=3;today[a]=true;close();action(a==='wash'?'wash':'wiggle');toast((a==='wash'?'洗得香香的！':'毛毛好软呀！')+(plus?' 金币 +3':''),a==='wash'?'闻一闻，我变香啦！':'好舒服呀，再梳一下嘛。');break}
case 'buy':page(a,item[1],s.coins>=item[2]?'用'+item[2]+'个金币换'+item[1]+'吗':'金币还不够，去做任务吧','<p style="font-size:64px">'+item[0]+'</p>'+btn(s.coins>=item[2]?'pay:'+i:'tasks',s.coins>=item[2]?'兑换 🪙 '+item[2]:'⭐ 去做任务','primary'));break
case 'pay':if(s.coins<item[2])return;s.coins-=item[2];s.items[i]++;page(a,'收到啦！','要现在用吗？','<div class=row>'+btn('close','收好')+card('use:'+i,item[0],'现在用')+'</div>');break
case 'use':if(!s.items[i])return;goRoom(0);if(i<3){s.items[i]--;s.xp+=item[3]}if(i===4)s.hat=!s.hat;if(i===5)s.rose=!s.rose;close();action(i<3?'eat':i===3?'play':'hi',i);toast(i<3?item[0]+' 真好吃！成长值 +'+item[3]:i===3?'来接球吧！':'好看吗？',i<3?['苹果脆脆的，真好吃！','牛奶真香呀！','哇，甜甜的小蛋糕！'][i]:i===3?'接住啦！':'你看，好看吗？');break
case 'draw':draw();break
case 'spin':{
if(!s.tickets)return;s.tickets--;spin=true;$('.glass').classList.add('spin')
let n=2+Math.floor(Math.random()*7),food=Math.random()<.35
if(food)s.items[0]++;else s.coins+=n
setTimeout(()=>{spin=false;page('prize','恭喜你！',food?'哇，是一颗苹果！':'哇，掉出来'+n+'枚金币！','<p style="font-size:56px">'+(food?'🍎 ×1':'🪙 +'+n)+'</p>'+btn(food?'feed':'close',food?'喂小橘':'🏠 回家','primary'))},950);break}
case 'parent':page(a,'家长入口','请家长帮忙','<p>请选择 7 × 8 的答案</p><div class=row>'+[49,56,63].map(x=>btn(x===56?'manage':'close',x)).join('')+'</div>');break
case 'account':accountPage();break
case 'login':pendingVerifyOtp=null;pendingEmail='';loginPage();break
case 'syncNow':syncPending=true;flushSync();break
case 'logout':logoutAccount();break
case 'manage':{
 const accountLabel=user?'☁️ '+esc(user.email||'已登录')+' · 已登录':authAvailable?'🔐 登录 / 注册（邮箱验证码）':'🔐 登录（未配置存档服务）'
 page(a,'每日任务管理','家长设置','<p>'+(user?'资料已保存到账号，可换设备登录继续。':'未登录时资料只保存在这台设备。')+'提醒需保持页面打开并开启声音。</p><p>'+btn('account',accountLabel)+'</p><p>'+btn('profile','小朋友和小猫的资料')+'</p><p>'+btn('bedtime','定时关灯'+(bedtime.enabled?' · '+bedtime.off:''))+'</p>'+s.tasks.map((x,j)=>'<p>'+btn('edit:'+j,x.icon+x.name+' · '+(x.time||'无提醒')+' · '+x.min+' 分钟 ✎')+'</p>').join('')+btn('edit:'+s.tasks.length,'＋ 新任务','primary'));break
}
case 'edit':if(s.timer?.id===t?.id&&t)return speak('请先结束任务');edit(i);break
case 'del':if(confirm('删除这个任务？'))s.tasks.splice(i,1);run('manage');break
}
render()}
window.roomTap=code=>{
 if(code.startsWith('task:')&&s.timer&&!ready())return run('tasks')
 run(code)
}
document.addEventListener('click',e=>{
 const turn=e.target.closest('[data-side]')
 if(turn)return goRoom(+turn.dataset.go)
 const b=e.target.closest('[data-a]')
 if(!b)return
 if(b.id==='tasks'&&!s.timer){
  const view=+document.body.dataset.view
  if(view===2)return goRoom(0)
  goRoom(2);speak('今天想先做什么呀？点一下图片吧。');return
 }
 run(b.dataset.a)
})
nightButton.innerHTML=art('moon')
function flushOnHide(){
 if(!user||!authReady)return
 if(syncPending)flushSync()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushOnHide();else syncNight()})
window.addEventListener('pagehide',flushOnHide)
function heartbeat(){syncNight();if(today&&s.days[day()]!==today)render();tick()
let now=new Date().toTimeString().slice(0,5)
for(let t of s.tasks)if(t.time===now&&!today.alerts.includes(t.id)&&!today.done.includes(t.id)&&!s.timer){today.alerts.push(t.id);save();toast('到'+t.name+'的时间啦！')}}
async function boot(){
 await initAuth()
 if((s.adopted||s.timer)&&$('#story-intro'))$('#story-intro').remove()
 else if(!s.adopted&&!s.timer)showStory()
 render()
 if(s.timer)tasks()
 setInterval(heartbeat,400)
 if(lastSyncError)toast('云端同步失败：'+lastSyncError)
}
boot().catch(error=>console.error('小屋启动失败',error)).finally(()=>$('#app-loading')?.remove())
const storyPages=[
 ['01-hidden.webp','我在这儿呢！'],
 ['02-kitten.webp','嗨，你来啦！'],
 ['03-friends.webp','来接球吧！'],
 ['04-invitation.webp','请家长帮忙'],
]
const pageTurnSound=new Audio('./story-art/page-turn.wav')
pageTurnSound.preload='auto'
function firstStoryPicture(){
 return `<svg class="story-picture story-paper" viewBox="0 0 1024 1536" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
   <image id="first-story-art" href="./story-art/01-hidden.webp" x="312" y="708" width="464" height="164"/>
   <clipPath id="story-head"><path d="M323 838 Q329 783 349 779 Q370 779 411 825 Q461 803 513 821 Q555 769 575 778 Q590 783 599 839 Q521 824 420 846 Q368 851 323 838Z"/></clipPath>
   <clipPath id="story-tail"><path d="M625 850 C612 784 642 718 702 718 C735 716 762 735 764 759 C766 783 748 794 728 784 C693 768 674 804 684 854 L660 861Z"/></clipPath>
   <!-- Fixed edge of the front quilt in the background illustration. -->
   <clipPath id="story-above-quilt">
    <path d="M260 620 H810 V856 Q747 836 693 849 C629 870 586 824 462 843 C376 862 342 828 260 826Z"/>
   </clipPath>
  </defs>
  <image href="./story-art/01-empty.webp" width="1024" height="1536"/>
  <g clip-path="url(#story-above-quilt)">
   <g class="story-cat-head"><use href="#first-story-art" clip-path="url(#story-head)"/></g>
   <g class="story-cat-tail"><use href="#first-story-art" clip-path="url(#story-tail)"/></g>
  </g>
 </svg>`
}
const firstStoryVoice=new Audio('./story-art/first-line.mp3')
firstStoryVoice.preload='auto'
function showStory(){
 if(s.adopted||s.timer||$('#story-intro'))return
 const intro=document.createElement('main')
 intro.id='story-intro'
 intro.setAttribute('aria-labelledby','story-title')
 document.body.append(intro)
 let index=0
 let turning=false
 // Keep only the next page ready while the child reads the current page.
 let nextPicture
 function prepareNextPicture(){
  const picture=new Image()
  picture.src='./story-art/'+storyPages[index+1][0]
  return picture.decode().then(()=>picture,()=>null)
 }
 const draw=picture=>{
  const [,line]=storyPages[index]
  const first=index===0
  const last=index===storyPages.length-1
  intro.dataset.storyFinal=String(last)
  intro.innerHTML=`<article class="story-page">
   <div class="story-scene${first?' story-first':''}">
   ${last?'':'<button type="button" class="story-turn" aria-label="点画面翻页"></button>'}
   ${first?firstStoryPicture():''}
   ${first?'<span class="story-start-hint">轻点画面</span>':''}
   <div class="story-bubble">
    <h1 id="story-title" tabindex="-1">${last?'给我取个名字吧':'“'+line+'”'}</h1>
    ${last?'<p>请家长帮忙</p>':''}
   </div>
   </div>
   <section class="story-copy" ${last?'':'hidden'}>
    ${last?`<form class="story-form">
     <label>小猫的名字<input name="petName" maxlength="12" required></label>
     <label>小朋友的名字<input name="childName" maxlength="24" required></label>
     <label>小愿望 <span>（选填，保存在这台设备）</span><input name="wish" maxlength="80"></label>
     ${user?'':`<label>家长邮箱<input type="email" name="email" autocomplete="email"></label>
     <button type="button" class="story-send">获取验证码</button>
     <label>验证码<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label>`}
     <p class="story-status" role="status"></p>
     <button type="submit" class="primary">${user?'走进小屋':'登录并走进小屋'}</button>
     ${user?'':'<button type="button" class="story-guest">先在这台设备玩</button>'}
    </form>`:''}
   </section>
  </article>`
  if(picture){
   picture.className=last?'story-picture story-picture-final':'story-picture'
   picture.alt=''
   intro.querySelector('.story-scene').prepend(picture)
  }
  nextPicture=last?null:prepareNextPicture()
  intro.scrollTop=0
  intro.onclick=async ()=>{
   if(last||turning)return
   if(first&&!intro.querySelector('.story-first').classList.contains('revealed')){
    turning=true
    intro.querySelector('.story-first').classList.add('revealed')
    if(s.sound){
     firstStoryVoice.currentTime=0
     firstStoryVoice.play().catch(()=>{})
    }
    setTimeout(()=>{turning=false},880)
    return
   }
   turning=true
   const next=await nextPicture
   if(!next){
    nextPicture=prepareNextPicture()
    intro.querySelector('h1').textContent='图片加载失败，轻点重试'
    turning=false
    return
   }
   if(first)firstStoryVoice.pause()
   stopVoice()
   if(s.sound){
    pageTurnSound.currentTime=0
    pageTurnSound.play().catch(()=>{})
   }
   const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches
   if(animate){
    await intro.querySelector('.story-scene').animate([
     {transform:'perspective(1100px) rotateY(0deg)',opacity:1},
     {transform:'perspective(1100px) rotateY(-68deg)',opacity:.2}
    ],{duration:225,easing:'ease-in',fill:'forwards'}).finished
   }
   index++
   draw(next)
   const page=intro.querySelector('.story-scene')
   if(animate){
    await page.animate([
     {transform:'perspective(1100px) rotateY(12deg)',opacity:.35},
     {transform:'perspective(1100px) rotateY(0deg)',opacity:1}
    ],{duration:180,easing:'ease-out'}).finished
   }
   turning=false
   intro.querySelector('h1').focus({preventScroll:true})
  }
  if(!first)speak(line)
  if(last)bindStoryForm(intro)
 }
 draw()
}
function bindStoryForm(intro){
 const form=intro.querySelector('form')
 const {petName,childName,wish,email,code}=form.elements
 const status=form.querySelector('.story-status')
 const buttons=[...form.querySelectorAll('button')]
 const busy=value=>{
  for(const button of buttons)button.disabled=value
 }
 const finish=()=>{
  if(!s.adopted){
   s.profile={...s.profile,petName:petName.value.trim(),childName:childName.value.trim()}
   s.adopted=true
  }
  if(wish.value.trim())localStorage.setItem(storageKey+'.wish',wish.value.trim())
  intro.remove()
  render()
  action('hi')
  toast(`${s.profile?.childName||'小朋友'}，你好！我是你的${s.profile?.petName||'小橘'}小猫。`,'嗨，你来啦！')
 }
 for(const input of [petName,childName])input.oninput=()=>input.setCustomValidity('')
 const validNames=()=>{
  for(const input of [petName,childName])input.setCustomValidity(input.value.trim()?'':'请填一个名字。')
  return petName.reportValidity()&&childName.reportValidity()
 }
 const send=form.querySelector('.story-send')
 if(send)send.onclick=async()=>{
  email.required=true
  if(!email.reportValidity())return
  const address=email.value.trim().toLowerCase()
  busy(true)
  try{
   pendingVerifyOtp=await requestEmailCode(address)
   pendingEmail=address
   status.textContent='验证码已发出，请查看邮箱。'
   code.focus()
  }catch(error){status.textContent=error.message}
  finally{busy(false)}
 }
 const guest=form.querySelector('.story-guest')
 if(guest)guest.onclick=()=>{if(validNames())finish()}
 form.noValidate=true
 form.onsubmit=async event=>{
  event.preventDefault()
  if(!validNames())return
  if(user){finish();return}
  if(!pendingVerifyOtp||email.value.trim().toLowerCase()!==pendingEmail){
   status.textContent='请先为这个邮箱获取验证码。';return
  }
  if(!/^\d{6}$/.test(code.value.trim())){
   status.textContent='请输入六位验证码。';return
  }
  busy(true)
  try{await verifyEmailCode(code.value.trim(),finish)}
  catch(error){status.textContent=error.message}
  finally{busy(false)}
 }
}
function authUnavailable(){
 page('login','账号与存档','云端登录还没有配置','<p>当前构建没有配置 CloudBase 登录信息，资料仍只保存在这台设备。</p><p>请检查 <code>.env.local</code> 中的 <code>CLOUDBASE_ENV_ID</code>、<code>CLOUDBASE_REGION</code> 和 <code>CLOUDBASE_PUBLISHABLE_KEY</code>，然后重新构建。</p><p>'+btn('manage','返回')+'</p>')
}
function loginPage(notice=''){
 if(!authAvailable)return authUnavailable()
 const sent=Boolean(pendingVerifyOtp&&pendingEmail),email=pendingEmail
 page('login',sent?'输入邮箱验证码':'欢迎回到小屋','用邮箱验证码登录，每个账号的小屋进度都会保存在自己的云端存档里。',`
 ${notice?'<p class=auth-error role=alert>'+esc(notice)+'</p>':''}
 <div class="login-identity">${iconHTML('cat')}<p>${sent?'去邮箱查收 6 位验证码':'用邮箱验证码登录，接着照顾你的小猫。'}</p></div>
 <form id="login-form" class="auth-form">
  <label>邮箱<input name="email" type="email" autocomplete="username" inputmode="email" required placeholder="name@example.com" value="${sent?esc(email):''}" ${sent?'readonly':''}></label>
  ${sent?`<label>邮箱验证码<input name="code" class="login-code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required autofocus></label>
  <p class="auth-hint" id="auth-hint" role="status">验证码已发送到 ${esc(email)}，请查收邮箱。</p>
  <p class="auth-error" id="auth-error" role="alert"></p>
  <p><button type="submit" class="primary">登录 / 注册</button></p>
  <p><button type="button" id="resend-code">重新获取验证码</button></p>`:`
  <p class="auth-error" id="auth-error" role="alert"></p>
  <p><button type="submit" class="primary">获取验证码</button></p>`}
 </form>
 <small>首次登录会自动创建账号，当前设备的进度会合并到该账号。</small>
 ${sent?'<p>'+btn('login','换个邮箱')+'</p>':''}
 <p>${btn('manage','返回家长设置')}</p>`)
 const form=$('#login-form'),errorEl=$('#auth-error'),button=form.querySelector('button[type=submit]')
 if(sent){
  const hint=$('#auth-hint'),resend=$('#resend-code')
  let remain=60
  const clock=setInterval(()=>{
   if(!resend.isConnected){clearInterval(clock);return}
   remain=Math.max(0,remain-1)
   resend.disabled=remain>0
   resend.textContent=remain>0?'重新获取（'+remain+' 秒后）':'重新获取验证码'
  },1000)
  resend.disabled=true;resend.textContent='重新获取（60 秒后）'
  resend.onclick=async()=>{
   resend.disabled=true
   try{
    pendingVerifyOtp=await requestEmailCode(email)
    hint.textContent='验证码已重新发送到 '+email
    errorEl.textContent='';remain=60;resend.textContent='重新获取（60 秒后）'
   }catch(error){errorEl.textContent=error.message;hint.textContent='';speak(error.message);resend.disabled=false}
  }
 }
 form.onsubmit=async event=>{
  event.preventDefault()
  const data=new FormData(form)
  if(sent){
   const code=String(data.get('code')||'').replace(/\s/g,'')
   if(!/^\d{6}$/.test(code)){errorEl.textContent='请输入 6 位数字验证码';speak(errorEl.textContent);return}
   button.disabled=true;errorEl.textContent=''
   try{await verifyEmailCode(code)}
   catch(error){errorEl.textContent=error.message;speak(error.message)}
   finally{button.disabled=false}
  }else{
   const address=String(data.get('email')||'').trim().toLowerCase()
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)){errorEl.textContent='请输入正确的邮箱地址';speak(errorEl.textContent);return}
   button.disabled=true;errorEl.textContent=''
   try{
    pendingVerifyOtp=await requestEmailCode(address)
    pendingEmail=address
    if(form.isConnected&&dlg.open)loginPage()
   }catch(error){errorEl.textContent=error.message;speak(error.message)}
   finally{button.disabled=false}
  }
 }
}
function accountPage(){
 if(!authChecked){
  page('account','账号与存档','正在检查登录状态…','<p>正在检查登录状态…</p>')
  initAuth().then(()=>{if(mode==='account')accountPage()})
  return
 }
 if(!authAvailable&&!user)return authUnavailable()
 if(!user)return loginPage()
 page('account','账号与存档','已登录，进度会自动保存到账号里。',`
 <p>☁️ <strong>${esc(user.email||'已登录')}</strong></p>
 <p class="auth-status" id="auth-status"></p>
 <p>换一台设备时，用同一个邮箱登录就能继续。</p>
 <p>${btn('syncNow','立即同步进度')}</p>
 <p>${btn('logout','退出登录')}</p>
 <p>${btn('manage','返回家长设置')}</p>`)
 showSyncStatus()
}
function profileForm(){
 const profile=s.profile
 page('profile','小朋友和小猫的资料',
  '在这里可以修改你和小猫的名字。',
  `<form class="profile-form">
   <label>小猫的名字<input name="petName" maxlength="12" required autocomplete="off"></label>
   <label>小朋友的名字<input name="childName" maxlength="24" required autocomplete="off"></label>
   <label>小朋友的年龄<input name="age" type="number" min="1" max="17" step="1" required></label>
   <small>名字可以填昵称。登录后资料会保存到账号里；未登录时只保存在这台设备。</small>
   <div class="row"><button type="submit" class="primary">保存</button></div>
  </form>`)
 const form=dlg.querySelector('.profile-form')
 form.elements.petName.value=profile?.petName??'小橘'
 form.elements.childName.value=profile?.childName??''
 form.elements.age.value=profile?.age??''
 for(const field of [form.elements.petName,form.elements.childName]){
  field.oninput=()=>field.setCustomValidity('')
 }
 form.onsubmit=event=>{
  event.preventDefault()
  const {petName,childName,age}=form.elements
  for(const field of [petName,childName]){
   if(!field.value.trim()){
    field.setCustomValidity('请填一个名字。')
    field.reportValidity()
    return
   }
  }
  s.profile={petName:petName.value.trim(),childName:childName.value.trim(),age:age.valueAsNumber}
  run('manage')
 }
}
