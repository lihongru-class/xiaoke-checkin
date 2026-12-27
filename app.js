import {reader} from './storybook.js'
import {release,rooms,menu,study,unlocked,needed,blue,chooseCat,hasFood,buyFood,feed,draw,surprises,collection,chances} from './growth.js'
import {listFor,planned,shift,initBook,remember,post,settle,reverse,active,realLimit,begin,logTime,left} from './journal.js'
import focusCSS from './focus.css'
const focusStyle=document.createElement('style')
focusStyle.textContent=focusCSS
document.body.append(focusStyle)
import {upgradeStarter,catalog,levels,count,rank,available,habits,badges,award,purchase,extraState,hydrate} from './habits.js'
import {guideTargets,playWith,homeState,companion,putAway} from './scene.js'
import {decorate,iconHTML} from './pictures.js'
import {art,sparks} from './design.js'
import {action,dress,goRoom,turnRoom,updateRoom,setNight} from './scene.js'
import cloudbase from '@cloudbase/js-sdk'
const CLOUDBASE_ENV_ID=typeof __CLOUDBASE_ENV_ID__==='string'?__CLOUDBASE_ENV_ID__:''
const CLOUDBASE_REGION=typeof __CLOUDBASE_REGION__==='string'?__CLOUDBASE_REGION__:'ap-shanghai'
const CLOUDBASE_PUBLISHABLE_KEY=typeof __CLOUDBASE_PUBLISHABLE_KEY__==='string'?__CLOUDBASE_PUBLISHABLE_KEY__:''
const demo=location.hash==='#demo'||location.protocol==='file:'||location.hostname.endsWith('.githack.com')
const tour=demo&&new URLSearchParams(location.search).has('tour')
const starter=demo&&new URLSearchParams(location.search).has('start')
const storyDemo=demo&&new URLSearchParams(location.search).has('story')
const cloud=!demo&&CLOUDBASE_ENV_ID&&CLOUDBASE_PUBLISHABLE_KEY?cloudbase.init({persistence:'local',env:CLOUDBASE_ENV_ID,region:CLOUDBASE_REGION,accessKey:CLOUDBASE_PUBLISHABLE_KEY}):null
const auth=cloud?cloud.auth:null
const rdb=cloud?cloud.rdb():null
const LEGACY_KEY=demo?'focus.empty':'xiaoke.1',GUEST_KEY=starter?'xiaoke.starter.'+release+(location.search.includes('qa')?'.qa':''):tour?'xiaoke.tour.'+release+(location.search.includes('qa')?'.qa':''):storyDemo?'xiaoke.focus.story':demo?(location.search==='?qa'?'xiaoke.focus.qa':'xiaoke.focus.demo'):'xiaoke.guest',ACCOUNT_KEY_PREFIX='xiaoke.account.',PENDING_KEY_PREFIX='xiaoke.pending.'
const $=q=>document.querySelector(q),dlg=$('dialog'),day=()=>new Date().toLocaleDateString('sv-SE')
function defaultState(){
 return {coins:35,tickets:0,items:[0,0,0,0,0,0],xp:0,sound:true,days:{},tasks:habits(),places:{},owned:[],equipped:[],medals:{},hooks:[],confirm:[],guide:false,bedtime:{enabled:true,on:'07:00',off:'20:30'}}
}
function normalizeState(raw){
 const base=defaultState()
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return base
 const state={...base,...raw}
 if(!Array.isArray(state.items))state.items=base.items.slice()
 if(!Array.isArray(state.tasks))state.tasks=base.tasks
 if(!state.days||typeof state.days!=='object'||Array.isArray(state.days))state.days={}
 for(const [date,d] of Object.entries(state.days))state.days[date]={...(d||{}),done:Array.isArray(d?.done)?d.done:[],alerts:Array.isArray(d?.alerts)?d.alerts:[]}
 state.bedtime={...base.bedtime,...state.bedtime}
 return hydrate(state)
}
function loadStored(sk){
 try{return normalizeState(JSON.parse(localStorage.getItem(sk)||'null'))}catch{return defaultState()}
}
if(!tour&&!starter&&!localStorage.getItem(GUEST_KEY)&&localStorage.getItem(LEGACY_KEY)){
 localStorage.setItem(GUEST_KEY,localStorage.getItem(LEGACY_KEY))
 localStorage.removeItem(LEGACY_KEY)
}
let storageKey=GUEST_KEY,lastGuest=localStorage.getItem(GUEST_KEY)
let s=loadStored(GUEST_KEY)
if(tour&&!starter&&!localStorage.getItem(GUEST_KEY)){
 // Separate, illustrative family history. No credentials or cloud requests.
 initBook(s,shift(day(),-16))
 for(let i=16;i>0;i--)settle(s,shift(day(),-i),s.tasks.map(t=>t.id),'quick')
}
if(demo&&!storyDemo&&!s.adopted)Object.assign(s,{guide:true,adopted:true,profile:{childName:'小可',petName:'小橘'}})
let today,mode='',voice='',timeout
let user=null,authAvailable=Boolean(cloud&&auth),authChecked=false,authReady=false
let walletRevision=null
let syncTimer=0,syncPending=false,syncing=false,lastSyncAt=0,lastSyncError='',lastCloud=null
let authInFlight=null,pendingVerifyOtp=null,pendingEmail=''
let tutorial=0,section=0,holding='',focusTask=false
function loadWish(){
 upgradeStarter(s)
 const text=localStorage.getItem(storageKey+'.wish')
 if(!s.wish&&text)s.wish={text,goal:15,start:count(s)}
}
loadWish()
const nightButton=$('#night')
let bedtime=s.bedtime??={enabled:true,off:'20:30',on:'07:00'}
function nextOccurrence(now,time){
 const [hours,minutes]=time.split(':').map(Number)
 const next=new Date(now)
 next.setHours(hours,minutes,0,0)
 if(next<=now)next.setDate(next.getDate()+1)
 return next.getTime()
}
function syncNight(now=new Date()){
 const nextOff=nextOccurrence(now,bedtime.off),nextOn=nextOccurrence(now,bedtime.on)
 const scheduled=!!bedtime.enabled&&nextOn<nextOff
 if(bedtime.enabled&&bedtime.override?.until<=now.getTime())delete bedtime.override
 const override=bedtime.override
 const night=override&&(!bedtime.enabled||now.getTime()<override.until)?override.night:scheduled
 if(nightButton.getAttribute('aria-pressed')===String(night))return
 nightButton.setAttribute('aria-pressed',String(night))
 nightButton.innerHTML=art(night?'sun':'moon')
 document.body.dataset.night=String(night)
 setNight(night)
 if(night){stopVoice();if(today&&bedtime.enabled&&!override&&!dlg.open&&!tutorial&&!document.hidden&&!$('#story-intro'))toast('晚安，明天见。','夜深了，小朋友该睡觉啦。')}
}
function bedtimeForm(){
 page('bedtime','起床与睡觉','请家长设置睡觉时间',`
 <form id="bedtime-form">
 <label class="bedtime-toggle"><input type="checkbox" name="enabled" ${bedtime.enabled?'checked':''}> 每天自动切换夜晚模式</label>
 <div class="row">
 <label>睡觉时间 <input type="time" name="off" value="${bedtime.off}" required></label>
 <label>起床时间 <input type="time" name="on" value="${bedtime.on}" required></label>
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
   on.setCustomValidity('关灯和起床时间需要不同。')
   on.reportValidity()
   return
  }
  Object.assign(bedtime,{enabled:enabled.checked,off:off.value,on:on.value})
  delete bedtime.override
  syncNight()
  run('manage')
 }
}
// An old guest tab must not overwrite a newer local wallet or collection.
function staleGuest(){
 return storageKey===GUEST_KEY&&lastGuest!==localStorage.getItem(GUEST_KEY)
}
function save(){
 if(staleGuest())return
 const snapshot=JSON.stringify(s)
 localStorage.setItem(storageKey,snapshot)
 if(storageKey===GUEST_KEY)lastGuest=snapshot
 queueSync()
}
function protectWallet(e){
 if(!staleGuest())return
 e.stopImmediatePropagation()
 e.preventDefault()
 stopVoice()
 location.reload()
}
for(const event of ['pointerdown','click','submit','keydown'])document.addEventListener(event,protectWallet,true)
window.addEventListener('pageshow',e=>{if(e.persisted&&staleGuest())location.reload()})
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&staleGuest())location.reload()
})
function esc(value){return String(value??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))}
function authErrorMessage(error){
 const code=String(error?.code||''),message=String(error?.message||error||'')
 const translations=[
  ['user not exist','这个邮箱还没有小屋，请返回注册。'],
  ['user_not_found','这个邮箱还没有小屋，请返回注册。'],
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
  wallet:{user_id:uid,coins:Number(state.coins)||0,tickets:Number(state.tickets)||0,xp:Number(state.xp)||0,items:[...state.items.slice(0,6).map(Number),{...extraState(state),snapshot:{tasks:state.tasks,days:state.days}}]},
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
  if(Array.isArray(walletRow.items))state.items=walletRow.items.slice(0,6).map(Number)
 }
 if(taskRows.length)state.tasks=[...taskRows].sort((a,b)=>(Number(a.position)||0)-(Number(b.position)||0)).map(t=>({id:Number(t.task_id),name:t.name,icon:t.icon,min:Number(t.min),pay:Number(t.pay),time:t.time||''}))
 for(const row of dayRows){const d={done:(row.done||[]).map(Number),alerts:(row.alerts||[]).map(Number)};if(row.wash)d.wash=true;if(row.brush)d.brush=true;state.days[row.day]=d}
 const extra=walletRow?.items?.[6]
 if(extra?.snapshot){state.tasks=extra.snapshot.tasks;state.days=extra.snapshot.days}
 return hydrate(state,extra)
}
async function fetchCloudState(uid){
 const results=await Promise.all([
  rdb.from(TABLES.profile).select('*').eq('user_id',uid),
  rdb.from(TABLES.wallet).select('*').eq('user_id',uid),
  rdb.from(TABLES.tasks).select('*').eq('user_id',uid),
  rdb.from(TABLES.days).select('*').eq('user_id',uid),
 ])
 for(const result of results)if(result.error)throw result.error
 walletRevision=results[1].data?.[0]?.updated_at||null
 return cloudStateFromRows(results[0].data?.[0]||null,results[1].data?.[0]||null,results[2].data||[],results[3].data||[])
}
function mergeDays(a={},b={}){
 const out={}
 for(const date of new Set([...Object.keys(a),...Object.keys(b)])){
  const x=a[date]||{},y=b[date]||{}
  const merged={...y,...x,done:[...new Set([...(x.done||[]),...(y.done||[])])].sort((p,q)=>p-q),alerts:[...new Set([...(x.alerts||[]),...(y.alerts||[])])].sort((p,q)=>p-q)}
  if(x.wash||y.wash)merged.wash=true
  if(x.brush||y.brush)merged.brush=true
  for(const flag of ['play','pat','bonus','tidy'])if(x[flag]||y[flag])merged[flag]=true
  out[date]=merged
 }
 return out
}
function mergeProgress(localState,cloudState){
 const local=normalizeState(localState)
 if(!cloudState)return local
 const merged=normalizeState(local)
 if(cloudState.book){
  // Never apply a maximum to two different spending histories.
  const combined=structuredClone(cloudState)
  for(const [date,d] of Object.entries(local.days)){
   const ids=d.done.filter(id=>!combined.days[date]?.done.includes(id))
   if(!ids.length)continue
   const target=combined.days[date]??={done:[],alerts:[]}
   listFor(combined,date)
   for(const id of ids)if(!target.snapshot.some(x=>x.id===id)){
    const t=d.snapshot?.find(x=>x.id===id)
    if(t)target.snapshot.push(t)
   }
   settle(combined,date,ids,'batch',true)
  }
  return combined
 }
 merged.adopted=!!(cloudState.adopted||local.adopted)
 merged.hat=!!(cloudState.hat||local.hat)
 merged.rose=!!(cloudState.rose||local.rose)
 merged.places={...cloudState.places,...local.places}
 merged.owned=[...new Set([...cloudState.owned,...local.owned])]
 merged.medals={...local.medals,...cloudState.medals}
 merged.guide=local.guide||cloudState.guide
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
 return Boolean(state?.book?.records?.length>1||state?.book?.focus?.length||state?.owned?.length||state?.xp>0||state?.hat||state?.rose||Number(state?.tickets)>1||Object.values(state?.days||{}).some(d=>(d.done||[]).length||d.wash||d.brush))
}
async function pushCloudRows(uid,rows,baseline){
 const now=new Date(Math.max(Date.now(),(Date.parse(walletRevision)||0)+1)).toISOString(),base=baseline||EMPTY_CLOUD
 const changed=(a,b)=>JSON.stringify(a)!==JSON.stringify(b)
 if(changed(rows.wallet,base.wallet)){
  const table=rdb.from(TABLES.wallet)
  const next={...rows.wallet,updated_at:now}
  if(walletRevision){
   const result=await table.update(next).eq('user_id',uid).eq('updated_at',walletRevision).select('updated_at')
   if(result.error)throw result.error
   if(!result.data?.length)throw Error('其他设备已更新。请刷新，待上传的记录会在本机保留备份。')
  }else{
   const result=await table.insert([next])
   if(result.error)throw result.error
  }
  walletRevision=now
  localStorage.setItem('xiaoke.revision.'+uid,now)
 }
 if(changed(rows.profile,base.profile)){
  const result=await rdb.from(TABLES.profile).upsert({...rows.profile,updated_at:now},{onConflict:'user_id'})
  if(result.error)throw result.error
 }
 if(changed(rows.tasks,base.tasks)){
  for(const old of base.tasks)if(!rows.tasks.some(t=>t.task_id===old.task_id)){
   const removed=await rdb.from(TABLES.tasks).delete().eq('user_id',uid).eq('task_id',old.task_id)
   if(removed.error)throw removed.error
  }
  if(rows.tasks.length){
   const inserted=await rdb.from(TABLES.tasks).upsert(rows.tasks.map(row=>({...row,updated_at:now})),{onConflict:'user_id,task_id'})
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
   const rows=structuredClone(rowsFromState(s,uid))
   if(force||!lastCloud||JSON.stringify(rows)!==JSON.stringify(lastCloud))await pushCloudRows(uid,rows,force?EMPTY_CLOUD:lastCloud)
   if(user?.id===uid){lastCloud=rows;lastSyncAt=Date.now();lastSyncError='';if(!syncPending)localStorage.removeItem(PENDING_KEY_PREFIX+uid)}
   force=false
  }while(syncPending&&user&&authReady)
 }catch(error){
  if(user){lastSyncError=authErrorMessage(error);toast('进度已保存到本机，请检查账号同步','')}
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
 const guestWish=guestState?.wish
 const cachedState=cached?loadStored(accountKey):null
 const pending=localStorage.getItem(PENDING_KEY_PREFIX+uid)==='1'
 const hadLocal=Boolean(guestState&&hasProgress(guestState))
 let cloudState=null,readError=null,conflict=false
 try{cloudState=await fetchCloudState(uid)}catch(error){readError=error}
 const baseline=cloudState?structuredClone(rowsFromState(cloudState,uid)):EMPTY_CLOUD
 if(readError)s=cachedState||guestState||defaultState()
 else if(cloudState){
  s=cloudState
  if(pending&&cachedState){
   const rev=localStorage.getItem('xiaoke.revision.'+uid)
   if(rev===walletRevision)s=cachedState
   else{
    conflict=true
    localStorage.setItem('xiaoke.conflict.'+uid,cached)
   }
  }
  if(hadLocal){localStorage.setItem('xiaoke.guest.backup.'+uid,guest);s=mergeProgress(guestState,s)}
 }else if(pending&&cachedState){
  s=cachedState
  if(hadLocal){localStorage.setItem('xiaoke.guest.backup.'+uid,guest);s=mergeProgress(guestState,s)}
 }else s=guestState||cachedState||defaultState()
 bedtime=s.bedtime??={enabled:true,off:'20:30',on:'07:00'}
 if(!s.wish&&cachedState?.wish)s.wish=cachedState.wish
 else if(guestWish&&!s.wish)s.wish={...guestWish,start:Math.max(0,count(s)-count(guestState)+guestWish.start)}
 if(cachedState?.timer)s.timer=cachedState.timer
 if(cachedState?.bedtime&&!cloudState?.guide)s.bedtime=cachedState.bedtime
 bedtime=s.bedtime
 if(cachedState)s.sound=cachedState.sound
 user=nextUser;storageKey=accountKey
 loadWish()
 localStorage.setItem(accountKey,JSON.stringify(s))
 if(!readError){localStorage.removeItem(GUEST_KEY+'.wish');localStorage.removeItem(GUEST_KEY);localStorage.removeItem(LEGACY_KEY)}
 lastCloud=null;lastSyncAt=0;lastSyncError=readError?authErrorMessage(readError):''
 if(readError){authReady=false;showSyncStatus();return {ok:false,hadCloud:false,hadLocal,error:lastSyncError}}
 authReady=true;lastCloud=baseline
 if(walletRevision)localStorage.setItem('xiaoke.revision.'+uid,walletRevision)
 if(conflict)alert('另一台设备已更新。当前读取云端版本，未同步的旧记录已单独保存在这台设备，可在账号页面下载。')
 if(JSON.stringify(rowsFromState(s,uid))!==JSON.stringify(baseline)){
  localStorage.setItem(PENDING_KEY_PREFIX+uid,'1')
  syncPending=true;await flushSync()
 }else{lastSyncAt=Date.now();localStorage.removeItem(PENDING_KEY_PREFIX+uid)}
 return {ok:!lastSyncError,hadCloud:Boolean(cloudState),hadLocal,error:lastSyncError}
}
async function requestEmailCode(email,shouldCreateUser=true){
 if(!auth)throw new Error('登录服务还没有配置')
 const {data,error}=await auth.signInWithOtp({email,options:{shouldCreateUser}})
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
 storageKey=GUEST_KEY;lastGuest=localStorage.getItem(GUEST_KEY)
 s=loadStored(GUEST_KEY)
 loadWish()
 bedtime=s.bedtime??={enabled:true,off:'20:30',on:'07:00'}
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
const nightMode=()=>document.body.dataset.night==='true'
const petName=()=>blue(s)?'小蓝':s.profile?.petName||'小橘'
const stars=n=>iconHTML('⭐')+' '+n
const progress=()=>s.wish?Math.max(0,Math.min(s.wish.goal,count(s)-s.wish.start)):0
const placeNames={floor:'地上',table:'圆桌上',top:'柜顶',upper:'上层',lower:'下层',box:'箱里'}
const placed=loc=>loc==='floor'||Boolean(loc&&typeof loc==='object'&&placeNames[loc.surface])
function render(){
 syncNight()
 today=s.days[day()]??={done:[],alerts:[]}
 award(s,day())
 initBook(s,day())
 study(s,day())
 const all=listFor(s,day()),n=all.filter(t=>today.done.includes(t.id)).length,l=rank(s)
 dress(s.hat,s.rose,1)
 $('#profile').innerHTML='<i>'+catIcon()+'</i><div><span class=pet-name></span><small><meter min=0 max="'+(levels[l]||count(s)||1)+'" value="'+count(s)+'"></meter> Lv.'+l+'</small></div>'
 $('#profile .pet-name').textContent=petName()
 $('#money').innerHTML=stars(s.coins)
 $('#sound').innerHTML=art(s.sound?'sound':'mute')
 $('#tasks').dataset.timer='yes'
 $('#tasks').innerHTML=glyph('check')+'<span>今日任务</span><b>'+n+'/'+all.length+'</b>'
 $('#quickClock').innerHTML=glyph('clock')+(s.timer?'<span id="miniTime">'+mmss(left(s.timer))+'</span>':'<span>专注</span>')
 $('#quickClock').classList.toggle('ticking',!!s.timer)
 updateRoom(all,today.done)
 homeState({open:s.book.study.open,blue:blue(s),places:s.places,equipped:s.equipped,owned:s.owned,medals:s.medals,hooks:s.hooks,wish:s.wish,progress:progress(),guide:tutorial})
 document.body.dataset.loose=Object.values(s.places).some(placed)?'yes':'no'
 document.body.dataset.holding=holding
 const remaining=all.length-n
 const untilBed=nextOccurrence(new Date(),bedtime.off)-Date.now()
 const review=$('#review')
 review.hidden=!!(tutorial||holding||s.timer||!remaining||!bedtime.enabled||nightMode()||untilBed>3600000)
 review.innerHTML=glyph('calendar')+' 还有 '+remaining+' 件没记'

 $('#hint').textContent=holding?'拖到小猫身边，或点点小猫':s.timer?(ready()?'时间到了，点时钟吧':'我在这里陪你'):document.body.dataset.loose==='yes'?'轻点收好，拖动换位':n===all.length&&n?'今天真棒！摸摸我吧':'摸摸我的小脑袋吧'
 save()
}
import recordings from './voices.json'
const player=new Audio()
function stopVoice(){player.pause();window.speechSynthesis?.cancel()}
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
  if(!s.sound||!msg||nightMode()&&!tutorial&&!$('#story-intro')&&msg!=='夜深了，小朋友该睡觉啦。'&&!focusTask)return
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
 companion(false);focusTask=m==='dial'
dlg.dataset.page=m;dlg.classList.toggle('login-dialog',m==='login');dlg.setAttribute('aria-label',title);mode=m;dlg.innerHTML='<div class=line>'+btn('repeat',art('sound'))+'<h2>'+title+'</h2>'+btn('close','✕')+'</div>'+body
decorate(dlg);dlg.querySelector('[data-a=repeat]').hidden=!recordings[msg];dlg.querySelector('[data-a=repeat]').setAttribute('aria-label','再听一遍');if(!dlg.open)dlg.showModal();dlg.scrollTop=0;speak(msg)}
function close(){bookReader.reset();companion(false);focusTask=false;stopVoice();mode='';dlg.close();render()}
dlg.oncancel=e=>{e.preventDefault();close()}
// Cut holes in one translucent layer so the original controls remain operable.
function markGuide(){
 const layer=$('#guide-mark')
 layer.hidden=!tutorial
 if(!tutorial){layer.innerHTML='';return}
 const {head,comb,calendar}=guideTargets()
 const areas=[]
 function circle({x,y,r}){areas.push('<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>')}
 function box(el){
  const {x,y,width:w,height:h}=el.getBoundingClientRect()
  areas.push('<rect x="'+(x-6)+'" y="'+(y-5)+'" width="'+(w+12)+'" height="'+(h+10)+'" rx="'+((h+10)/2)+'"/>')
  return {x:x+w/2,y}
 }
 let line=''
 if(tutorial<=2){
  circle(head)
  if(tutorial===1){
   const x=head.x+head.r*.63,y=head.y-head.r*.7
   line='M'+(x+48)+' '+(y-58)+' q 10 37 -48 58 m 11 -22 q -4 15 -11 22 l 24 4'
  }else{
   circle(comb)
   const x=comb.x,y=comb.y-comb.r-5
   const dx=head.x-head.r*.46-x,dy=head.y-y
   line='M'+x+' '+y+' q -5 '+(dy-15)+' '+dx+' '+dy+' l -16 -13 m 16 13 l -15 10'
  }
 }else if(tutorial<5){
  if(tutorial===3)circle(calendar)
  const {x,y}=box($('.learn'))
  line='M'+(x-41)+' '+(y-77)+' q 44 10 41 62 m -14 -19 q 10 10 14 19 l 14 -20'
 }
 const holes=areas.join('')
 layer.innerHTML='<svg width="100%" height="100%" aria-hidden="true"><defs><mask id="focus-hole"><rect width="100%" height="100%" fill="white"/><g fill="black">'+holes+'</g></mask></defs><rect width="100%" height="100%" fill="rgba(31,19,17,.50)" mask="url(#focus-hole)"/><g fill="none" stroke="#fff0a0" stroke-width="3" stroke-dasharray="8 6">'+holes+'</g>'+(line?'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+line+'" stroke="#9d4a27" stroke-width="9"/><path d="'+line+'" stroke="#ffe477" stroke-width="5"/></g>':'')+'</svg>'
}
function alignGuide(){if(tutorial)requestAnimationFrame(markGuide)}
window.addEventListener('resize',alignGuide)
new ResizeObserver(alignGuide).observe($('#tasks'))
new MutationObserver(alignGuide).observe(document.body,{attributes:true,attributeFilter:['data-view']})
function guide(step){
 if(dlg.open)close()
 putAway();holding=''
 tutorial=step
 document.body.dataset.guide=step
 $('#guide').hidden=!step
 document.querySelectorAll('.learn').forEach(b=>b.classList.remove('learn'))
 if(!step){
  markGuide();s.guide=true;goRoom(0);render();action('joy');if(s.book.settings.home==='board')return tasks()
  toast('欢迎回家，'+(s.profile?.childName||'小伙伴')+'！','嗨，你来啦！')
  return
 }
 const [title,note,line]=[
  [],['摸摸我的小脑袋','轻轻摸一摸圈里的小猫','再摸摸我的小脑袋吧！'],
  ['帮我梳梳毛','按住小木梳，沿箭头拖到我的头上','再摸摸我的小脑袋吧！'],
  ['找到今天的好习惯','点挂历或下方的对勾打卡，点时钟计时','今天想先做什么呀？点一下图片吧。'],
  ['做好一件事，收获星星','已做完的事可以一起补卡。点小商店看看奖励','今天想先做什么呀？点一下图片吧。'],
  ['这是我们的百宝柜','拖一拖摆放，轻点放下的玩具就能收好！','选一个喜欢的东西吧']
 ][step]
 $('#guide').innerHTML='<small>小屋初体验　'+step+' / 5</small><strong>'+title+'</strong><span>'+note+'</span>'+btn('guideNext',step===5?'开始玩':step===1?'摸摸它':step===2?'梳一梳':step===3?'去任务板':'看看百宝柜','primary')+(step===5?'':btn('guideEnd','跳过','skip'))
 goRoom(0)
 if(step===1)action('hi')
 if(step===2)playWith('comb')
 if(step===3)$('#tasks').classList.add('learn')
 if(step===4)$('nav [data-a=store]').classList.add('learn')
 if(step===5)$('#guide strong').insertAdjacentHTML('afterend','<div>'+['duck','comb','hat'].map(iconHTML).join('')+'</div>')
 render();markGuide();speak(line)
}
function guideClick(b){
 if(b.dataset.a==='guideEnd')guide(0)
 else if(b.dataset.a==='guideNext'||b.id==='tasks'&&tutorial===3||b.dataset.a==='store'&&tutorial===4){
  if(tutorial===1)window.pat()
  else if(tutorial===2){action('hi');window.used('comb')}
  else guide(tutorial===5?0:tutorial+1)
 }
 return true
}
function interact(key,value,label,line){
 if(today!==s.days[day()])render()
 if(tutorial||focusTask)return
 const first=!today[key]
 if(first){
  today[key]=true
  if(s.book.settings.pet)post(s,day(),value,label,'pet')
  award(s,day());render()
 }
 toast(label+(first&&s.book.settings.pet?'  ⭐ +'+value:''),line)
}
const reactions={
 head:['nuzzle','再摸摸我的小脑袋吧！'],
 cheek:['cheek','蹭蹭你的手～'],
 earL:['earL','左耳听到你啦！'],earR:['earR','右耳听到你啦！'],
 pawL:['pawL','来击掌！'],pawR:['pawR','拉拉小手吧！'],
 belly:['belly','嘻嘻，好痒呀！'],
 tail:['tail','跟我一起，扭一扭！']
}
window.pat=(part='head')=>{
 if(tutorial===1){action('joy');guide(2);return}
 if(tutorial===2)return window.used('comb')
 if(tutorial||focusTask)return
 const [motion,line]=reactions[part]||reactions.head
 const night=nightMode()
 if(!night)action(motion)
 interact('pat',1,night?'呼噜呼噜…':line,!night&&recordings[line]?line:'')
}
window.used=(id,location)=>{
 if(tutorial===2){guide(3);return}
 if(tutorial||!available(s,id))return
 const c=catalog.find(x=>x.id===id)
 if(!c)return
 if(c.tab>=2){
  if(c.id==='bow'||c.id==='bell')s.equipped=s.equipped.filter(x=>!['bow','bell'].includes(x))
  if(!s.equipped.includes(id))s.equipped.push(id)
  if(id==='hat')s.hat=true
  action('hi');toast(c.tab===2?'好看吗？':'小屋焕然一新啦','好看吗？')
  finishPlay()
 }else{
  s.places[id]=placed(location)?location:'floor'
  finishPlay()
  if(c.tab===1)interact('brush',2,'好舒服呀','好舒服呀，再梳一下嘛。')
  else interact('play',2,'接住啦！','接住啦！')
 }
}
window.placeToy=(id,location)=>{
 if(id!==holding||tutorial||!available(s,id)||!placed(location))return
 s.places[id]=location
 finishPlay()
 if(!today.tidy&&$('#hint').getBoundingClientRect().width===0)toast('轻点收好，拖动换位','')
}
window.cancelToy=()=>finishPlay()
window.tidy=id=>{
 if(!holding||id!==holding||tutorial)return
 const c=catalog.find(c=>c.id===id)
 if(!c||c.tab>1||!available(s,id))return
 const loose=placed(s.places[id])
 s.places[id]='box'
 finishPlay()
 if(loose)interact('tidy',1,'收拾好啦，谢谢你！','收到啦！')
 else toast('放进玩具箱啦','')
}
function finishPlay(){
 holding='';putAway();$('#returnToy').hidden=true
 render()
}
const marks={
 lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 15v2"/>',
 ok:'<path d="m5 12 5 5L20 6"/>',
 clock:'<circle cx="12" cy="13" r="9"/><path d="M12 8v5l4 2M9 2h6"/>',
 check:'<rect x="4" y="4" width="16" height="18" rx="4"/><rect x="9" y="2" width="6" height="4" rx="2" fill="#ffcf68"/><path d="m8 13 3 3 5-6"/>',
 back:'<path d="m10 5-7 7 7 7M3 12h18"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="5"/>',
 play:'<path d="M7 4v16l13-8Z" fill="currentColor"/>',
 stop:'<rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor"/>',
 gift:'<path d="M4 11v10h16V11M12 7v14M3 7h18v4H3zM12 7Q4 7 6 3T12 7Q20 7 18 3T12 7"/>',
 speaker:'<path d="M3 10h4l5-5v14l-5-5H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>'
}
const glyph=k=>'<svg class="sign" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+marks[k]+'</svg>'
const keyBtn=(code,title,html,cls='')=>'<button type="button" data-a="'+code+'" aria-label="'+esc(title)+'" class="'+cls+'">'+html+'</button>'
const bookReader=reader({page,btn,keyBtn,glyph,iconHTML,save,getState:()=>s,mode:()=>mode,stopVoice,flip:()=>{
 if(s.sound&&!nightMode()){pageTurnSound.currentTime=0;pageTurnSound.play().catch(()=>{})}
}})
const taskIcon=t=>iconHTML(t.icon)||iconHTML('⭐')
const pending=k=>listFor(s,k).filter(t=>!s.days[k]?.done.includes(t.id))
let boardDate='',selection=new Set(),parentBoard=false,afterGate=null
function tasks(date=day(),pick=false,parent=false,link=false){
 boardDate=date;parentBoard=parent;selection.clear()
 const all=listFor(s,date),done=s.days[date]?.done||[],total=all.length,n=total-pending(date).length
 const dots=total<=12?all.map(t=>'<b class="'+(done.includes(t.id)?'lit':'')+'">'+iconHTML('⭐')+'</b>').join(''):'<progress max="'+total+'" value="'+n+'"></progress>'
 const title=link?'刚才做了什么？':pick?(parent?'补记 · '+date.slice(5):'今天我做到了'):'今日任务'
 const list=(pick||link?pending(date):all)
 page('board',title,'今天想先做什么呀？点一下图片吧。','<div class="track">'+catIcon()+'<div>'+dots+'</div><strong>'+n+' / '+total+'</strong></div>'+
 (parent&&date<s.book.created?'<small>早期未记录的安排，按最早的模板补记</small>':'')+
 '<div class="todoList">'+list.map((t,j)=>{
  const id=t.id,finished=done.includes(id),name=esc(t.name),busy=s.timer?.id===id
  const desc='<span class="bubble">'+taskIcon(t)+(!pick&&!link?glyph('speaker'):'')+'</span><span class="label">'+name+'<small>'+(finished?'完成啦':stars(t.pay)+(t.adult?' · 🔒':''))+'</small></span>'
  const start=busy||t.min&&!s.timer?keyBtn('focus:'+id,'计时 '+t.name,glyph('clock')+'<small>'+(busy?'继续':t.min+'′')+'</small>','watch'):''
  return '<div class="todo '+(finished?'stamped':'')+'">'+(pick||link?
    keyBtn((link?'link:':'pick:')+id,t.name,desc+'<i>'+glyph('ok')+'</i>','choose'):
    keyBtn('hear:'+id,'听任务 '+t.name,desc,'listen')+(finished?'<span class="seal">'+glyph('ok')+'</span>':start+keyBtn('done:'+id,'完成 '+t.name,glyph('ok'),'stamp')))+ '</div>'
 }).join('')+(!list.length?'<div class="empty">'+iconHTML(total?'medal1':'🌱')+'<p>'+(total?'全部完成啦！':'今天没有安排')+'</p></div>':'')+'</div>'+
 '<div class="boardFoot">'+(link?btn('endtime','只记时间','primary'):pick?
  keyBtn(parent?'dates':'tasks','返回',glyph('back'),'back')+btn('settle',glyph('ok')+' 确认 (0)','primary'):
  btn('batch',glyph('calendar')+' 补卡','batch')+btn('home',iconHTML('🏠')+' 回小屋','back'))+'</div>')
 if(pick)dlg.querySelector('[data-a=settle]').disabled=true
 if(!pick&&!link)dlg.querySelector('[data-a=batch]').disabled=n===total
}
function gate(next){
 const a=5+Math.floor(Math.random()*5),b=4+Math.floor(Math.random()*5),answer=a*b
 const nums=[answer,answer+3,answer-2].sort(()=>Math.random()-.5)
 afterGate={answer,next}
 page('verify','请家长确认','请家长帮忙','<h3>'+a+' × '+b+' = ?</h3><div class="row">'+nums.map(x=>btn('gate:'+x,x)).join('')+'</div>')
}
function grant(ids,source='quick',adult=false,k=boardDate){
 const items=pending(k).filter(t=>ids.includes(t.id))
 if(!items.length)return tasks()
 if(!adult&&(k!==day()||items.some(t=>t.adult)))return gate(()=>grant(ids,source,true,k))
 const previous=[...s.book.study.open],tickets=chances(s),before=rank(s),old=progress(),res=settle(s,k,ids,source,adult)
 if(!res)return tasks()
 if(s.timer&&((s.timer.date===k&&ids.includes(s.timer.id))||source==='link')){
  logTime(s,day())
  if(source==='link'){const f=s.book.focus.find(f=>f.uid===s.timer.uid);if(f){f.task=ids[0];f.name=items[0].name}}
  s.timer=null
 }
 const earned=award(s,k)
 render()
 const gift=s.book.study.open.filter(k=>!previous.includes(k)).map(k=>btn(k,approach(rooms[k].icon)+' '+rooms[k].gift,'welcomeGift')).join('')
 const full=s.wish&&old<s.wish.goal&&progress()===s.wish.goal
 page('win','做到了！','打卡成功！','<div class="trophy">'+iconHTML(res.bonus?'medal1':items[0].icon)+'</div><div class="gain">'+iconHTML('⭐')+' +'+res.value+'</div><p>'+esc(items.length===1?items[0].name:'一次完成 '+res.n+' 件事')+(res.bonus?' · 含全勤 +'+res.bonus:'')+'</p>'+
 gift+(!gift&&chances(s)>tickets?btn('surprise',iconHTML('🎟️')+' 扭蛋 +'+(chances(s)-tickets)):'')+
 (rank(s)>before?'<strong>升级啦！ Lv.'+rank(s)+'</strong>':'')+(full?btn('wish','许愿瓶满啦'):'')+(earned.length?btn('history',iconHTML('medal0')+' 新勋章'):'')+
 '<div class="row">'+btn('home',iconHTML('🏠')+' 回小屋')+btn(k===day()?'tasks':'dates',glyph('check')+' '+(k===day()?'今日任务':'日历'),'primary')+'</div>')
 if(!nightMode()&&!matchMedia('(prefers-reduced-motion:reduce)').matches)sparks(dlg)
}
function hear(t){
 if(!s.sound||!t||nightMode())return
 if('speechSynthesis' in window){
  stopVoice()
  const u=new SpeechSynthesisUtterance(t.name)
  u.lang='zh-CN';u.rate=.83
  const v=speechSynthesis.getVoices().find(v=>v.localService&&/^zh[-_]CN/i.test(v.lang))
  if(v){u.voice=v;speechSynthesis.speak(u)}
  else speak('今天想先做什么呀？点一下图片吧。')
 }
}
const ready=()=>!!s.timer&&!left(s.timer)
const mmss=ms=>[Math.floor(Math.ceil(ms/1000)/60),Math.ceil(ms/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')
function launch(t,min=t?.min||s.book.settings.minutes||5){
 if(begin(s,t,min))s.timer.date=day()
 timer()
}
function timer(){
 const t=s.timer
 if(!t)return close()
 t.date??=day()
 const ended=ready(),linked=t.id!=null
 if(ended){logTime(s,day());t.rang=true}
 const can=linked&&pending(t.date).some(x=>x.id===t.id)
 const finish=can?btn('timed',glyph('ok')+' 我完成了','primary'):!linked&&pending(day()).length?btn('connect',glyph('check')+' 关联任务','primary'):''
 page('dial',ended?'时间到啦！':esc(t.name),ended?'恭喜你！':t.pause?'歇一会儿吧。想继续，就点小三角。':'',
 '<div class="focusLayout"><div class="face '+(t.pause?'rest':'')+'"><div>'+catIcon()+'<strong id="tick"></strong><small>'+(ended?'真棒！':t.pause?'休息一下':'专注中')+'</small></div></div>'+
 '<div class="dialTools">'+(!ended?'<div class="minutes">'+[2,5,10,15,20].map(n=>btn('minutes:'+n,n+'′',t.min===n?'selected':'')).join('')+btn('custom','＋')+'</div><div id="adjust"></div><div class="row">'+keyBtn('pause',t.pause?'继续':'暂停',glyph(t.pause?'play':'pause'),'primary big')+keyBtn('stop','结束专注',glyph('stop'),'big')+'</div>':finish+btn('endtime',glyph('ok')+' 只记时间','endOnly'))+'</div></div>')
 render();tick()
}
function tick(){
 const t=s.timer
 if(!t)return
 if(ready()&&!t.rang){
  t.rang=true;logTime(s,day());render()
  if(!dlg.open||mode==='dial'||(mode==='board'&&!parentBoard&&!selection.size))return timer()
  if(mode!=='dial'&&s.sound&&!nightMode())speak('恭喜你！')
 }
 const mini=$('#miniTime')
 if(mini)mini.textContent=ready()?'✓':mmss(left(t))
 if(mode!=='dial')return
 $('#tick').textContent=mmss(left(t))
 $('.face').style.setProperty('--arc',left(t)/(t.min*60000)*360+'deg')
}
function duration(n){
 if(!s.timer||!Number.isInteger(n)||n<1||n>180)return
 const t=s.timer
 const elapsed=t.min*60000-left(t)
 t.min=n
 const remain=Math.max(0,n*60000-elapsed)
 t.end=Date.now()+remain
 if(t.pause)t.pause=remain
 if(t.id==null)s.book.settings.minutes=n
 timer()
}
function endtime(){
 if(!s.timer)return close()
 logTime(s,day());s.timer=null;close()
}
function dates(k=day()){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(k)||k>day()||k<'1900-01-01')k=day()
 boardDate=k
 const d=s.days[k],plan=listFor(s,k)
 const week=Array.from({length:7},(_,i)=>shift(k,i-6)),total=week.reduce((n,x)=>n+planned(s,x),0)
 const done=week.reduce((n,x)=>n+(s.days[x]?.done.length||0),0)
 const focus=s.book.focus.filter(x=>week.includes(x.date)).reduce((n,x)=>n+x.sec,0)
 const list=s.book.records.filter(x=>x.kind==='task'&&week.includes(x.date)&&active(s,x))
 const batchN=list.filter(x=>x.source==='batch').length
 const rec=s.book.records.filter(x=>week.includes(x.date)&&x.kind!=='opening')
 page('dates','成长记录','','<div class="daypick">'+btn('prev','‹')+'<input aria-label="记录日期" type=date max="'+day()+'" value="'+k+'">'+btn('next','›')+'</div>'+
 '<div class="stats"><strong>最近七天 · '+done+' / '+total+' 件</strong><p>专注 '+mmss(focus*1000)+'　直接打卡 '+(list.length-batchN)+'　补卡 '+batchN+'</p><small>入账 '+rec.reduce((a,r)=>a+Math.max(0,r.delta),0)+'　支出 '+rec.reduce((a,r)=>a+Math.max(0,-r.delta),0)+'</small></div>'+
 '<div class="week">'+week.map(x=>btn('day:'+x,x.slice(8)+'<small>'+(s.days[x]?.done.length||0)+'/'+planned(s,x)+'</small>',x===k?'selected':'')).join('')+'</div>'+
 '<div class="paper">'+plan.map(t=>{
 const r=s.book.records.findLast(r=>r.kind==='task'&&r.slot===t.id&&r.date===k&&active(s,r))
 return '<div>'+taskIcon(t)+esc(t.name)+'<b>'+(d?.done.includes(t.id)?'✓':'—')+'</b>'+(r?btn('undo:'+r.id,'撤销'):'')+'</div>'
 }).join('')+s.book.focus.filter(x=>x.date===k).map(x=>'<div>'+glyph('clock')+esc(x.name)+'<b>'+mmss(x.sec*1000)+'</b></div>').join('')+'</div><div class="row">'+btn('manage','返回')+(pending(k).length?btn('retro',glyph('calendar')+' 补记','primary'):'')+'</div>')
 dlg.querySelector('input').onchange=e=>dates(e.target.value)
}
function wallet(adult=false){
 const list=[...s.book.records].reverse()
 page(adult?'ledger':'purse','星星账本','','<div class="balance">'+stars(s.coins)+'</div><p>可兑换现实奖励 '+realLimit(s)+' 颗星</p>'+
 (adult?'<div class="row">'+btn('money:real',glyph('gift')+' 现实兑换','primary')+btn('money:add','＋ 奖励')+btn('money:sub','－ 扣减')+'</div>':btn('store',art('store')+' 百宝柜','primary')+' '+btn('openLedger','家长管理'))+
 '<div class="paper">'+(list.map(r=>'<div><span>'+esc(r.note)+'<small>'+r.date+' · '+({real:'现实兑换',add:'家长奖励',sub:'手动扣减',task:r.source==='batch'?'补卡':'任务',bonus:'全勤',opening:'期初',shop:'百宝柜',refund:'退回',reverse:'修正',pet:'互动'}[r.kind]||'')+' · 余 '+r.balance+'</small></span><b>'+(r.delta>0?'+':'')+r.delta+'</b>'+(adult&&active(s,r)&&['add','sub','real','task'].includes(r.kind)?btn('undo:'+r.id,'撤销'):'')+'</div>').join('')||'还没有记录')+'</div>'+(adult?btn('manage','返回家长设置'):''))
}
function money(kind){
 const limit=kind==='real'?realLimit(s):kind==='add'?99999:s.coins
 page('money',{real:'现实奖励兑换',add:'额外奖励',sub:'手动扣减'}[kind],'','<p>当前 '+stars(s.coins)+'　'+(kind==='real'?'可兑换 '+limit+' 颗':'')+'</p><form class="profile-form"><label>积分<input name="amount" type=number min=1 step=1 max="'+limit+'" required inputmode=numeric></label><label>记录原因或物品<input name="reason" maxlength=48 required placeholder="例如：一盒新彩笔"></label><p id="estimate"></p><button class="primary" '+(!limit?'disabled':'')+'>确认'+(kind==='add'?'增加':'扣除')+'</button></form>'+btn('ledger','返回账本')+'<p><small>按家庭约定记账，不涉及付款。期初积分可在规则中开启。</small></p>')
 const f=dlg.querySelector('form')
 f.oninput=()=>$('#estimate').textContent='操作后余额 '+(s.coins+(kind==='add'?1:-1)*Number(f.amount.value))
 f.onsubmit=e=>{
  e.preventDefault()
  const amt=+f.amount.value,note=f.reason.value.trim()
  if(!note||amt<1||amt>limit||!Number.isInteger(amt))return
  if(post(s,day(),amt*(kind==='add'?1:-1),note,kind)){render();wallet(true)}
 }
}
function options(){
 const o=s.book.settings
 page('settings','使用与积分规则','','<form class="profile-form"><label>打开后进入<select name="home"><option value="room">我的小屋</option><option value="board">今日任务板</option></select></label><label>每日全勤加分（0 关闭）<input name="bonus" required type=number min=0 max=99 value="'+o.bonus+'"></label><label class="bedtime-toggle"><input name="pet" type=checkbox '+(o.pet?'checked':'')+'>互动也得积分（每天最多 6 颗）</label><label class="bedtime-toggle"><input name="opening" type=checkbox '+(o.opening?'checked':'')+'>期初剩余 '+s.book.opening+' 颗也可兑换现实奖励</label><small>商城与现实使用同一余额。商城优先用期初星星，已兑换的物品不受设置影响。</small><button class="primary">保存</button></form>'+btn('manage','返回'))
 const f=dlg.querySelector('form');f.home.value=o.home
 f.onsubmit=e=>{e.preventDefault();Object.assign(o,{bonus:+f.bonus.value,pet:f.pet.checked,opening:f.opening.checked,home:f.home.value});remember(s,day());run('manage')}
}
function editor(i){
 const t=s.tasks[i]||{name:'',icon:'📖',pay:5,min:0},week=t.week||[0,1,2,3,4,5,6]
 const choices=['📖','🎨','🧩','🧸','🏃','🪥','🎹','✏','🛏','🧹','⚽','🎵','shirt','🫧','🌱','🍎','🥛','⭐']
 page('edit',t.name?'编辑任务':'新任务','请家长设置任务','<form class="profile-form"><div class="picker">'+choices.map((v,j)=>'<label><input type=radio name=icon value="'+v+'" '+(v===t.icon?'checked':'')+' aria-label="图案 '+(j+1)+'">'+iconHTML(v)+'</label>').join('')+'</div><input aria-label="任务名称" name="title" required maxlength=16 value="'+esc(t.name)+'" placeholder="任务名称"><div class="row"><label>分钟 · 0 关闭<input required name=min type=number min=0 max=180 value="'+t.min+'"></label><label>星星<input required name=pay type=number min=1 max=999 value="'+t.pay+'"></label><label>每天次数<input required name=times type=number min=1 max=9 value="'+(t.times||1)+'"></label></div><label>重复日期</label><div class="week">'+[1,2,3,4,5,6,0].map(n=>'<label><input name=week type=checkbox value="'+n+'" '+(week.includes(n)?'checked':'')+'><b>'+'日一二三四五六'[n]+'</b></label>').join('')+'</div><label>提醒时间<input type=time name=time value="'+(t.time||'')+'"></label><label class="bedtime-toggle"><input type=checkbox name=adult '+(s.confirm.includes(t.id)?'checked':'')+'>由家长确认</label><small id="editNote">历史打卡保留原名称和积分。</small><button class="primary">保存</button></form><div class="row">'+btn('manage','返回')+(s.tasks[i]?btn('del:'+i,'删除任务'):'')+'</div>')
 const f=dlg.querySelector('form')
 f.onsubmit=e=>{
  e.preventDefault()
  const data=new FormData(f),week=data.getAll('week').map(Number),name=data.get('title').trim()
  if(!name||!week.length){$('#editNote').textContent='请填写名称并选至少一天';return}
  const id=t.id??Date.now()
  s.tasks[i]={id,name,week,times:+f.times.value,icon:data.get('icon'),pay:+f.pay.value,min:+f.min.value,time:f.time.value}
  s.confirm=s.confirm.filter(x=>x!==id);if(f.adult.checked)s.confirm.push(id)
  remember(s,day());run('manage')
 }
}
function taskRemoveButton(task,index){
 const bin='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1.4 14a1 1 0 0 0 1 1h9.2a1 1 0 0 0 1-1L19 6M10 10v7m4-7v7"/></svg>'
 return keyBtn('del:'+index,'删除任务「'+task.name+'」',bin+'删除','task-remove')
}
function askTaskRemoval(index){
 const task=s.tasks[index]
 const button=dlg.querySelector('[data-a="del:'+index+'"]')
 if(!task||!button||button.closest('[inert]'))return
 const old=dlg.querySelector('.task-check')
 if(old){
  const same=old.previousElementSibling===button.parentElement
  old.remove()
  if(same)return
 }
 const busy=()=>s.timer&&listFor(s,s.timer.date||day()).some(entry=>entry.id===s.timer.id&&entry.base===task.id)
 const panel=document.createElement('section')
 panel.className='task-check'
 panel.setAttribute('role','group')
 panel.setAttribute('aria-label','删除任务确认')
 panel.innerHTML='<strong></strong><p></p><div><button type="button">取消</button><button type="button" class="task-confirm">确认删除</button></div>'
 const [cancel,remove]=panel.querySelectorAll('button')
 const locked=busy()
 panel.querySelector('strong').textContent=locked?'「'+task.name+'」正在专注中':'删除「'+task.name+'」？'
 panel.querySelector('p').textContent=locked?'请先结束这项任务的专注计时。':'从今天起不再安排。已打卡的记录和星星都会保留。'
 if(locked){remove.hidden=true;cancel.textContent='知道了'}
 button.parentElement.after(panel)
 cancel.onclick=()=>{panel.remove();button.focus({preventScroll:true})}
 remove.onclick=()=>{
  if(!panel.isConnected||s.tasks[index]!==task||busy())return
  remove.disabled=true
  const offset=dlg.scrollTop
  s.tasks.splice(index,1)
  s.confirm=s.confirm.filter(id=>id!==task.id)
  remember(s,day())
  run('manage')
  dlg.scrollTop=offset
 }
 cancel.focus({preventScroll:true})
 panel.scrollIntoView({block:'nearest'})
}
function manage(){
 const main=[['dates','成长记录与补卡','calendar'],['ledger','积分与现实奖励','gift'],['settings','首页与积分规则','check'],['bedtime','起床与睡觉','clock']]
 page('manage','家长中心 · '+release,'家长设置','<div class="parentGrid">'+main.map(([a,n,g])=>btn(a,glyph(g)+n)).join('')+'</div><h3>我的任务</h3><div class="paper">'+s.tasks.map((t,i)=>'<div>'+btn('edit:'+i,taskIcon(t)+esc(t.name)+'<small>'+t.pay+' 星 · 每天 '+(t.times||1)+' 次</small>')+(i?keyBtn('up:'+i,'上移','↑'):'')+(i<s.tasks.length-1?keyBtn('down:'+i,'下移','↓'):'')+taskRemoveButton(t,i)+'</div>').join('')+(!s.tasks.length?'<p class="no-tasks">还没有任务，点下方的「＋ 新任务」添加吧。</p>':'')+'</div>'+btn('edit:'+s.tasks.length,'＋ 新任务','primary')+'<div class="row">'+btn('wishEdit','许愿瓶')+btn('profile','资料')+btn('guide','重温引导')+btn('account',demo?'本机试玩':user?esc(user.email):'登录 / 注册')+'</div><small>提醒需要页面保持打开。'+(user?'已登录':'当前进度保存在此浏览器')+'</small>')
}
function toyBox(){
 const body=catalog.map((c,i)=>{
  if(c.tab>1||!available(s,c.id))return ''
  const loc=s.places[c.id],place=placeNames[loc?.surface||loc]||'圆桌上'
  return card('use:'+i,iconHTML(c.icon||c.id),c.name,place+' · 拿起来','mine')
 }).join('')
 page('care','玩具箱','','<p>拿出来后，点地面、圆桌或柜子摆放</p><div class="grid shelves">'+body+'</div><small>轻点放下的玩具收好，按住拖动就能换位置</small>')
}
function approach(icon){
 return icon==='blue'?catIcon(true):iconHTML(icon)
}
function catIcon(gray=blue(s)){
 return gray?iconHTML('cat').replace('class="figurine"','class="figurine blueKitty"'):iconHTML('cat')
}
function studioTabs(pageId){
 return '<div class="tabs studioTabs">'+[['study','🏠','成长'],['cats','cat','猫咪'],['scenes','painting','场景']].map(([id,icon,label])=>btn(id,(icon==='cat'?catIcon():iconHTML(icon))+label,id===pageId?'active':'')).join('')+'</div>'
}
function myStudy(){
 const total=count(s),l=rank(s)
 const facilities=Object.entries(rooms).map(([key,r])=>{
  const open=unlocked(s,key)
  const info={feed:'喂点心',surprise:chances(s)?chances(s)+' 张券':'看图鉴',library:'读故事',tent:'换小猫'}
  return card(key,approach(r.icon),r.name,open?info[key]:glyph('lock')+' Lv.'+r.level,open?'available':'waiting')
 }).join('')
 page('study','我的小屋','',studioTabs('study')+
  '<p class="progressLine">Lv.'+l+'　已完成 '+total+' 件'+(levels[l]?' · 再做 '+(levels[l]-total)+' 件升级':'')+'</p>'+
  '<div class="roomGrid">'+facilities+'</div><div class="row">'+btn('history',iconHTML('medal0')+' 荣誉墙')+btn('wish',glyph('gift')+' 许愿瓶')+'</div>')
}
function locked(key){
 const r=rooms[key],n=needed(s,key)
 page('locked',r.name,'','<div class="prize">'+approach(r.icon)+'</div><strong class="lockText">'+glyph('lock')+' Lv.'+r.level+' · 还差 '+n+' 件任务</strong>'+
  '<p>'+r.gift+'</p><div class="row">'+btn('study','我的小屋')+btn('tasks',glyph('check')+' 今日任务','primary')+'</div>')
}
function cats(){
 const isBlue=blue(s),open=unlocked(s,'tent')
 const cat=(gray,name)=>{
  const active=gray===isBlue
  return card(active?'home':gray?'chooseBlue':'chooseOrange',catIcon(gray),esc(name),active?'✓ 正在陪你':gray&&!open?glyph('lock')+' Lv.6':gray&&!s.book.study.metBlue?'免费召唤':'一起玩',active?'chosen':'')
 }
 const later='<div class="futureFriend"><i>?</i><small>敬请期待</small></div>'
 page('cats','我的小屋','',studioTabs('cats')+
  '<div class="roomGrid cats">'+cat(false,s.profile?.petName||'小橘')+cat(true,'小蓝')+later+later+'</div>'+
  (open?'':'<p>再完成 '+needed(s,'tent')+' 件任务，小蓝就来啦！</p>'))
}
function scenes(){
 page('scenes','我的小屋','',studioTabs('scenes')+'<div class="roomGrid scenes"><div class="chosen"><i>'+iconHTML('🏠')+'</i>小小书房<small>✓ 当前场景</small></div><div class="futureFriend"><i>?</i><small>敬请期待</small></div></div><p>换个地方玩，小猫也会跟着你。</p>')
}
function switchFriend(cat){
 if(mode!=='cats')return
 if(!chooseCat(s,cat))return locked('tent')
 if(cat==='blue')s.book.study.metBlue=true
 close();goRoom(0);action('hi')
 toast(petName()+'来啦！','嗨，你来啦！')
}
function fridge(){
 const view=menu.map((f,i)=>{
  const have=hasFood(s,i)
  return card((have?'serve:':'order:')+i,iconHTML(f.icon),f.name,have?'喂一口':stars(f.cost)+' 永久',have?'hasFood':'')
 }).join('')
 page('feed','小冰箱','','<div class="growWallet">'+stars(s.coins)+'</div><div class="pantry">'+view+'</div>'+
  '<p class="careNote">苹果和猫咪奶是礼物。所有点心都能一直用。</p>')
}
function orderFood(i){
 const f=menu[i]
 if(!f||!unlocked(s,'feed')||hasFood(s,i))return
 const ok=s.coins>=f.cost
 page('order',f.name,'','<div class="prize">'+iconHTML(f.icon)+'</div><p>'+(ok?'用 '+stars(f.cost)+' 换回家？以后随时都能喂。':'还差 '+stars(f.cost-s.coins))+'</p>'+
 '<div class="row">'+btn('feed','返回')+btn(ok?'buyFood:'+i:'tasks',ok?'确认兑换':'今日任务','primary')+'</div>')
}
function serve(i){
 if(mode!=='feed'||!feed(s,i,day()))return
 close();goRoom(0);action('eat',i);toast(menu[i].line)
}
function surprise(){
 const n=chances(s),got=collection(s).length,total=surprises.length
 const need=levels[rooms.surprise.level-1]+5-count(s),full=got===total
 const note=full?'全套收齐啦！去图鉴点一点，看小猫表演。':
  n?'每张券扭一次，不花星星，礼物不重复。':'再完成 '+need+' 件任务，就能拿到最后一张券。'
 const dots=Array.from({length:total},(_,i)=>'<i class="'+(i<got?'lit':'')+'"></i>').join('')
 page('surprise','小猫的惊喜','',
  '<div class="capsuleStage"><div class="ticket">'+iconHTML('🎟️')+' × '+n+'</div>'+
   btn(n?'spin':full?'album':'tasks',iconHTML('machine'),'dispenser')+
   '<div class="pips">'+dots+'</div></div><p>'+note+'</p>'+
  '<div class="row">'+btn('album',iconHTML('📖')+' 图鉴 '+got+'/'+total)+
   btn(n?'spin':full?'home':'tasks',n?'扭一次':full?'回小屋':glyph('check')+' 今日任务','primary')+'</div>')
 dlg.querySelector('.dispenser').setAttribute('aria-label',n?'转动扭蛋机':full?'打开图鉴':'查看任务')
}
function spin(){
 if(mode!=='surprise')return
 const gift=draw(s)
 if(!gift)return surprise()
 save()
 const i=surprises.indexOf(gift)
 page('opened','收到了！','',
  '<div class="capsuleStage reveal">'+iconHTML(gift.icon)+'</div><h3>'+gift.name+'</h3>'+
  '<p>新动作 · '+gift.move+'　'+collection(s).length+'/'+surprises.length+'</p>'+
  '<div class="row">'+btn('album',iconHTML('📖')+' 图鉴')+btn('perform:'+i,catIcon()+' 看表演','primary')+'</div>')
}
function album(){
 const got=collection(s)
 const grid=surprises.map((gift,i)=>got.includes(gift.id)?
  card('perform:'+i,iconHTML(gift.icon),gift.name,'▶ '+gift.move,'found'):
  card('surprise','？','未发现','去扭蛋','mystery')).join('')
 page('album','惊喜图鉴 '+got.length+'/'+surprises.length,'',
  '<div class="stickerGrid">'+grid+'</div><p>点亮的图案可以让小猫表演</p>'+
  btn('surprise',iconHTML('machine')+' 扭蛋机 · '+chances(s),'primary'))
}
function shop(tab=section){
 section=tab
 const labels=[['duck','玩具'],['bow','穿戴'],['lamp','装饰']]
 const body=catalog.map((c,i)=>{
  if(Math.max(0,c.tab-1)!==tab)return ''
  const own=available(s,c.id),on=s.equipped.includes(c.id)
  return card(own?'use:'+i:'buy:'+i,iconHTML(c.icon||c.id),c.name,own?on?'已放好 · 收起':c.tab===2?'试穿':c.tab===3?'摆出来':'拿起来':rank(s)<c.level?glyph('lock')+' Lv.'+c.level:stars(c.cost),own?'mine':'')
 }).join('')
 page('shop','百宝柜　'+stars(s.coins),'选一个喜欢的东西吧','<div class="tabs">'+labels.map(([icon,v],i)=>btn('tab:'+i,iconHTML(icon)+v,i===tab?'active':'')).join('')+'</div><div class="grid shelves">'+body+'</div><small>兑换一次，一直拥有</small>')
}
function wishPage(){
 const w=s.wish,n=progress()
 page('wish','我们的许愿瓶','','<div class=bottle>'+Array.from({length:w?Math.ceil(15*n/w.goal):0},()=>iconHTML('⭐')).join('')+'</div>'+(w?'<h3>'+esc(w.text)+'</h3><progress value="'+n+'" max="'+w.goal+'"></progress><p>'+n+' / '+w.goal+'　'+(w.fulfilled?'心愿成真！':n===w.goal?'装满啦！去告诉爸爸妈妈吧':'完成好习惯，点亮星星')+'</p>':'<p>和爸爸妈妈一起，把小愿望放进瓶子吧。</p>')+(!w||w.fulfilled?btn('wishNew',w?'再存一个愿望':'存愿望','primary'):btn('parent','家长设置')))
}
function wishEdit(fromBottle=false){
 const w=s.wish
 page('wishEdit',fromBottle?'存一个小愿望':'和孩子约定愿望','','<form class=profile-form><label>小愿望（与孩子约定）<input maxlength=80 required name=wish value="'+esc(w?.fulfilled?'':w?.text)+'"></label><label>需要完成的任务数<select name=goal>'+[15,35,100].map(n=>'<option '+(w?.goal===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button class=primary>'+(fromBottle?'存进愿望瓶':'保存约定')+'</button></form>'+(w&&!w.fulfilled&&progress()===w.goal?btn('grant','我们已经实现愿望了'):'')+btn(fromBottle?'wish':'manage','返回'))
 $('dialog form').onsubmit=e=>{
  e.preventDefault()
  const f=new FormData(e.target),text=f.get('wish').trim()
  if(!text)return
  s.wish={text,goal:Number(f.get('goal')),start:w&&!w.fulfilled?w.start:count(s)}
  render();wishPage()
 }
}
function medals(){
 goRoom(3)
 const n=count(s),l=rank(s)
 page('history','我的荣誉墙','看看我们一起完成了多少任务','<p>Lv.'+l+'　累计完成 '+n+' 件事'+(levels[l]?' · 还差 '+(levels[l]-n)+' 件升级':'')+'</p>'+btn('study',iconHTML('🏠')+' 我的小屋')+'<div class="medals">'+badges.map((x,i)=>btn('badge:'+i,iconHTML('medal'+i)+'<small>'+x+'</small>',s.medals[i]?'':'locked')).join('')+'</div><p>'+btn('wish','许愿瓶')+' '+btn('close',Object.keys(s.medals).length?'看看墙上':'回小屋','primary')+'</p><details><summary>打卡日历</summary>'+Object.entries(s.days).reverse().filter(([,d])=>d.done.length).map(([k,d])=>'<p>'+esc(k)+' · '+d.done.length+' 件</p>').join('')+'</details>')
}
function run(code,fromRoom=false){
let [a,num]=code.split(':'),i=+num,t=s.tasks[i]
 if(Object.hasOwn(rooms,a)&&!unlocked(s,a))return locked(a)
 if(['read','listen','endBook'].includes(a)&&!unlocked(s,'library'))return locked('library')
 if(['album','spin','perform'].includes(a)&&!unlocked(s,'surprise'))return locked('surprise')


switch(a){
case 'close':return close()
case 'repeat':return speak(voice)
case 'night':{
 const now=new Date()
 const night=nightButton.getAttribute('aria-pressed')!=='true'
 bedtime.override={night,until:Math.min(nextOccurrence(now,bedtime.off),nextOccurrence(now,bedtime.on))}
 syncNight(now)
 if(night)toast('晚安，明天见。','夜深了，小朋友该睡觉啦。')
 break}
case 'bedtime':bedtimeForm();break
case 'profile':profileForm();break
case 'sound':s.sound=!s.sound;toast(s.sound?'声音已打开':'已静音',s.sound?'嗨，你来啦！':'');break
case 'guide':if(s.timer)return speak('请先结束任务');return guide(1)
case 'history':medals();break
case 'badge':{
 const criteria=['完成第一个任务','完成当天全部任务','第一次兑换物品','累计完成 10 件事','收好玩具 7 天','照顾小猫 7 天','累计完成 50 件事','实现一个愿望']
 if(!badges[i])return
 page('badge',badges[i],'','<div class=prize>'+iconHTML('medal'+i)+'</div><p>'+criteria[i]+'</p>'+btn('history','返回')+(s.medals[i]?'<p>'+esc(s.medals[i])+'</p>'+btn('hang:'+i,'挑一个挂钩','primary'):''))
 break}
case 'hang':
 if(!s.medals[i])return
 page('hang','挂在哪里？','','<div class="grid hooks">'+Array.from({length:8},(_,j)=>btn('hook:'+j+':'+i,s.hooks[j]!=null?iconHTML('medal'+s.hooks[j]):'＋')).join('')+'</div><p>也可以直接拖动墙上的勋章</p>')
 break
case 'hook':window.hang(+code.split(':')[2],i);close();break
case 'wish':wishPage();break
case 'wishNew':if(!s.wish||s.wish.fulfilled)wishEdit(true);break
case 'wishEdit':wishEdit();break
case 'grant':if(s.wish&&progress()===s.wish.goal){s.wish.fulfilled=true;award(s,day());wishPage()}break
case 'tasks':return tasks()
case 'task':{
 const chosen=listFor(s,day())[i]
 if(chosen&&!today.done.includes(chosen.id)){
  boardDate=day()
  return grant([chosen.id])
 }
 return tasks()
}
case 'batch':return tasks(day(),true)
case 'hear':return hear(listFor(s,boardDate).find(t=>t.id===i))
case 'pick':{
 if(selection.has(i))selection.delete(i);else {selection.add(i);hear(listFor(s,boardDate).find(t=>t.id===i))}
 const b=dlg.querySelector('[data-a="pick:'+i+'"]')
 b.classList.toggle('picked',selection.has(i));b.setAttribute('aria-pressed',selection.has(i))
 const ok=dlg.querySelector('[data-a=settle]');ok.disabled=!selection.size;ok.innerHTML=glyph('ok')+' 确认 ('+selection.size+')';return
}
case 'done':return grant([i])
case 'settle':return grant([...selection],'batch',parentBoard)
case 'gate':{
 const cb=afterGate;afterGate=null
 if(cb&&i===cb.answer)return cb.next()
 return close()
}
case 'focus':return launch(listFor(s,boardDate).find(t=>t.id===i))
case 'clock':return launch()
case 'minutes':return duration(i)
case 'custom':{
 $('#adjust').innerHTML='<form><input type=number min=1 max=180 required aria-label="分钟" placeholder="1–180"><button>分钟 ✓</button></form>'
 $('#adjust form').onsubmit=e=>{e.preventDefault();duration(+$('#adjust input').value)}
 return
}
case 'pause':
 if(!s.timer||ready())return timer()
 if(s.timer.pause){s.timer.end=Date.now()+s.timer.pause;s.timer.pause=0}
 else s.timer.pause=left(s.timer)
 return timer()
case 'stop':
 page('stop','结束专注？','结束专注？','<p>记录已经专注的时间，不自动打卡。</p><div class="row">'+btn('clock',glyph('play')+' 继续')+btn('endtime',glyph('stop')+' 结束','primary')+'</div>');return
case 'endtime':return endtime()
case 'connect':return tasks(day(),false,false,true)
case 'link':return grant([i],'link')
case 'timed':return grant([s.timer.id],'timer',false,s.timer.date)
case 'purse':return wallet()
case 'openLedger':return gate(()=>wallet(true))
case 'ledger':return wallet(true)
case 'money':return money(num)
case 'undo':{
 const r=s.book.records.find(r=>r.id===num)
 if(!r||!confirm('撤销「'+r.note+'」？如涉及全勤奖励将一起退回。'))return
 if(!reverse(s,r))return alert('可用积分不足，或该记录已经撤销。')
 render();return mode==='dates'?dates(boardDate):wallet(true)
}
case 'dates':return dates()
case 'prev':return dates(shift(boardDate,-1))
case 'next':return dates(shift(boardDate,1))
case 'day':return dates(num)
case 'retro':return tasks(boardDate,true,true)
case 'settings':return options()
case 'up':case 'down':{
 const j=a==='up'?i-1:i+1
 if(s.tasks[j]){s.tasks[i]=s.tasks[j];s.tasks[j]=t;remember(s,day());render();manage()}
 return
}
case 'study':return myStudy()
case 'tent':case 'cats':return cats()
case 'scenes':return scenes()
case 'chooseOrange':return switchFriend('orange')
case 'chooseBlue':return switchFriend('blue')
case 'library':return bookReader.library()
case 'read':return bookReader.read(i)
case 'listen':return bookReader.listen()
case 'endBook':if(mode==='read')return bookReader.end();return
case 'feed':return fridge()
case 'surprise':return surprise()
case 'album':return album()
case 'spin':return spin()
case 'perform':{
 const item=surprises[i]
 if(!item||!collection(s).includes(item.id))return
 finishPlay();close();goRoom(0);action('show-'+item.id);toast(item.move+'！');return
}
case 'order':return orderFood(i)
case 'buyFood':
 if(mode!=='order'||!buyFood(s,i,day()))return
 render();return fridge()
case 'serve':return serve(i)
case 'store':shop(0);break
case 'care':toyBox();break
case 'tab':shop(i);break
case 'buy':{
 const back='tab:'+section
 const c=catalog[i],locked=rank(s)<c.level,can=!locked&&s.coins>=c.cost
 page(a,c.name,'','<div class=prize>'+iconHTML(c.icon||c.id)+'</div><p>'+(locked?'再完成 '+(levels[c.level-1]-count(s))+' 件事解锁':can?'用 '+stars(c.cost)+' 换回家吗？':'还差 '+stars(c.cost-s.coins))+'</p>'+btn(back,'再看看')+' '+(can?btn('pay:'+i,'换回家','primary'):btn('tasks','去做任务','primary')))
 break}
case 'pay':
 if(mode!=='buy'||!purchase(s,catalog[i],day()))return
 award(s,day())
 page('pay','收到啦！','要现在用吗？','<div class=prize>'+iconHTML(catalog[i].icon||catalog[i].id)+'</div>'+btn('close',catalog[i].tab<2?'放到桌上':'收好')+' '+btn('use:'+i,'现在用','primary'));break
case 'use':{
 const c=catalog[i]
 if(!c||!available(s,c.id))return
 finishPlay();close();if(!fromRoom)goRoom(0)
 if(s.equipped.includes(c.id)){
  if(['books','painting'].includes(c.id))goRoom(1)
  s.equipped=s.equipped.filter(x=>x!==c.id)
  if(c.id==='hat')s.hat=false
 }else if(c.tab===3){window.used(c.id);if(['books','painting'].includes(c.id))goRoom(1)}
 else{
  holding=c.id;playWith(holding);$('#returnToy').hidden=false
  $('#returnToy').innerHTML=c.tab===2?'取消':iconHTML('basket')+' 收好'
  if(!fromRoom)toast(c.tab===2?'点点我，帮我戴上吧':'点空地摆放，拖给小猫玩',c.id==='ball'?'来接球吧！':'')
 }
 break}
case 'putAway':if(catalog.some(c=>c.id===holding&&c.tab<2))window.tidy(holding);else finishPlay();break
case 'home':goRoom(0);close();return
case 'parent':return gate(manage)
case 'account':accountPage();break
case 'directLogin':pendingVerifyOtp=null;pendingEmail='';loginPage('',true);break
case 'login':pendingVerifyOtp=null;pendingEmail='';loginPage();break
case 'syncNow':if(!authReady)return location.reload();syncPending=true;flushSync();break
case 'backup':{
 const url=URL.createObjectURL(new Blob([localStorage.getItem('xiaoke.conflict.'+user.id)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='喵喵打卡未同步记录.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return
}
case 'logout':logoutAccount();break
case 'manage':render();return manage()
case 'edit':
 if(t&&s.timer&&listFor(s,day()).some(x=>x.id===s.timer.id&&x.base===t.id))return alert('请先结束该任务的专注')
 return editor(i)
case 'del':return askTaskRemoval(i)
}
render()}
window.roomTap=code=>{
 if(tutorial===3&&code==='tasks')return guide(4)
 if(tutorial)return
 if(code.startsWith('pickup:'))return run('use:'+catalog.findIndex(c=>c.id===code.split(':')[1]),true)

 run(code)
}
document.addEventListener('click',e=>{
 const turn=e.target.closest('[data-side]')
 if(turn){
  if(!tutorial&&!holding)turnRoom(Number(turn.dataset.side))
  return
 }
 const b=e.target.closest('[data-a]')
 if(!b)return
 if(tutorial&&b.id!=='sound'&&guideClick(b))return
 if(holding&&!['putAway','sound','night'].includes(b.dataset.a))finishPlay()
 run(b.dataset.a)
})
document.addEventListener('keydown',e=>{
 if(mode==='read'&&!e.repeat&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();bookReader.arrow(e.key);return}
 if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||tutorial||holding||dlg.open||$('#story-intro'))return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault()
  turnRoom(e.key==='ArrowLeft'?-1:1)
 }
})
$('#homeKey').innerHTML=iconHTML('🏠')+'<span>小屋</span>'
nightButton.innerHTML=art('moon')
function flushOnHide(){
 if(!user||!authReady)return
 if(syncPending)flushSync()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopVoice();flushOnHide()}else {syncNight();heartbeat()}})
window.addEventListener('pagehide',flushOnHide)
window.hang=(id,slot)=>{
 if(!s.medals[id]||slot<0||slot>=8)return
 const old=s.hooks.indexOf(id)
 if(old>=0)s.hooks[old]=s.hooks[slot]??null
 else if(s.hooks[slot]!=null){
  const free=Array.from({length:8},(_,i)=>i).find(i=>s.hooks[i]==null)
  if(free!=null)s.hooks[free]=s.hooks[slot]
 }
 s.hooks[slot]=id;render()
 toast('挂好啦！','好看吗？')
}
let lastCheck='',sessionPrompt=false
function heartbeat(){
 if(document.hidden)return
 const now=new Date(),at=now.toTimeString().slice(0,5)
 if(today&&s.days[day()]!==today){sessionPrompt=false;render();if(mode==='board')tasks()}
 syncNight(now);tick()
 if(!tutorial&&s.adopted&&!s.timer&&!holding){
  const roomTime=nextOccurrence(now,bedtime.off)-Date.now()
  const shouldReview=bedtime.enabled&&!nightMode()&&roomTime<=3600000&&pending(day()).length>0
  if($('#review').hidden===shouldReview)render()
 }
 if(lastCheck===at||performance.now()<4000||!s.adopted||tutorial||focusTask||holding||s.timer||dlg.open||nightMode()||$('#story-intro'))return
 lastCheck=at
 const latest=Math.max(today.lastAlert||0,s.lastPrompt||0)
 if(sessionPrompt||today.alerts.length>=3||Date.now()-latest<1800000)return
 const t=listFor(s,day()).find(t=>{
  if(!t.time||today.alerts.includes(t.id)||today.done.includes(t.id))return false
  const [hour,minute]=t.time.split(':').map(Number)
  const late=now.getHours()*60+now.getMinutes()-hour*60-minute
  return late>=0&&late<10
 })
 if(!t)return
 sessionPrompt=true;today.alerts.push(t.id);today.lastAlert=s.lastPrompt=Date.now();save()
 toast('一起'+t.name+'吧？','今天想先做什么呀？点一下图片吧。')
}
async function boot(){
 await initAuth()
 if((s.adopted||s.timer)&&$('#story-intro'))$('#story-intro').remove()
 else if(!s.adopted&&!s.timer)showStory(Boolean(user))
 render()
 if(s.timer)timer();else if(s.adopted&&!s.guide)guide(1);else if(s.adopted&&s.book.settings.home==='board')tasks()
 setInterval(heartbeat,400)
 if(lastSyncError)toast('云端同步失败：'+lastSyncError)
}
boot().catch(error=>console.error('小屋启动失败',error)).finally(()=>$('#app-loading')?.remove())
const storyPages=[
 [null,'我在这儿呢！'],
 ['./story-art/02-kitten.webp','嗨，你来啦！'],
 ['./story-art/03-friends.webp','来接球吧！'],
 ['./story-art/04-invitation.webp','请家长帮忙'],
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
// A damaged or slow illustration must never block the next page or the name form.
function storyPicture(index){
 return new Promise(resolve=>{
  const picture=new Image()
  const timer=setTimeout(()=>finish(null),3500)
  function finish(result){
   clearTimeout(timer)
   picture.onload=picture.onerror=null
   resolve(result)
  }
  picture.onload=()=>finish(picture)
  picture.onerror=()=>finish(null)
  picture.src=storyPages[index][0]
 })
}
function showStory(namesOnly=false){
 if(s.adopted||s.timer||$('#story-intro'))return
 const intro=document.createElement('main')
 intro.id='story-intro'
 intro.setAttribute('aria-labelledby','story-title')
 document.body.append(intro)
 let index=namesOnly?storyPages.length-1:0
 let turning=false
 // Keep only the next page ready while the child reads the current page.
 let nextPicture
 const draw=picture=>{
  const [,line]=storyPages[index]
  const first=index===0
  const last=index===storyPages.length-1
  const register=!user&&authAvailable
  intro.dataset.storyFinal=String(last)
  intro.innerHTML=`<article class="story-page">
   <div class="story-scene${first?' story-first':''}">
   ${register&&(first||last)?'<button type="button" class="story-login">已有账号，直接登录</button>':''}
   ${last?'':'<button type="button" class="story-turn" aria-label="点画面翻页"></button>'}
   ${first?firstStoryPicture():picture?'':'<div class="story-placeholder">'+iconHTML('cat')+'</div>'}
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
     ${!register?'':`<label>家长邮箱<input type="email" name="email" autocomplete="email"></label>
     <button type="button" class="story-send">获取验证码</button>
     <label>验证码<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label>`}
     <p class="story-status" role="status"></p>
     <button type="submit" class="primary">${register?'注册并走进小屋':'走进小屋'}</button>
     ${!register?'':'<button type="button" class="story-guest">先在这台设备玩</button>'}
    </form>`:''}
   </section>
  </article>`
  if(picture){
   picture.className=last?'story-picture story-picture-final':'story-picture'
   picture.alt=''
   intro.querySelector('.story-scene').prepend(picture)
  }
  nextPicture=last?null:storyPicture(index+1)
  intro.scrollTop=0
  const direct=intro.querySelector('.story-login')
  if(direct&&last)intro.querySelector('.story-copy').prepend(direct)
  if(direct)direct.onclick=e=>{
   e.stopPropagation()
   firstStoryVoice.pause()
   pendingVerifyOtp=null;pendingEmail=''
   loginPage('',true)
  }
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
   if(!intro.isConnected)return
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
 if(namesOnly)storyPicture(index).then(picture=>{if(intro.isConnected)draw(picture)})
 else draw()
}
function bindStoryForm(intro){
 const form=intro.querySelector('form')
 const {petName,childName,email,code}=form.elements
 const status=form.querySelector('.story-status')
 const buttons=[...form.querySelectorAll('button')]
 const busy=value=>{
  for(const button of buttons)button.disabled=value
 }
 const finish=()=>{
  if(!s.adopted){
   if(s.coins===0&&!hasProgress(s))s.coins=35
   s.profile={...s.profile,petName:petName.value.trim(),childName:childName.value.trim()}
   s.adopted=true
  }
  intro.remove()
  render()
  if(s.timer)timer();else if(!s.guide)guide(1);else if(s.book.settings.home==='board')tasks();else action('hi')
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
  if(user||!email){finish();return}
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
function loginPage(notice='',direct=false){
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
  <p><button type="submit" class="primary">${direct?'登录并回到小屋':'登录 / 注册'}</button></p>
  <p><button type="button" id="resend-code">重新获取验证码</button></p>`:`
  <p class="auth-error" id="auth-error" role="alert"></p>
  <p><button type="submit" class="primary">获取验证码</button></p>`}
 </form>
 <small>${direct?'使用注册时的邮箱。同一浏览器可保持登录 30 天。':'首次登录会自动创建账号，当前设备的进度会合并到该账号。'}</small>
 ${sent?'<p>'+btn(direct?'directLogin':'login','换个邮箱')+'</p>':''}
 <p>${direct?btn('close','返回'):btn('manage','返回家长设置')}</p>`)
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
    pendingVerifyOtp=await requestEmailCode(email,!direct)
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
   try{await verifyEmailCode(code,direct?()=>{
    if(!s.adopted&&!s.timer){
     // A registered address may still need to finish naming the kitten.
     $('#story-intro')?.remove()
     showStory(true)
    }else if(s.timer)timer()
    else if(!s.guide)guide(1)
    else if(s.book.settings.home==='board')tasks()
    else action('hi')
    if(lastSyncError)toast('云端同步失败：'+lastSyncError)
   }:null)}
   catch(error){errorEl.textContent=error.message;speak(error.message)}
   finally{button.disabled=false}
  }else{
   const address=String(data.get('email')||'').trim().toLowerCase()
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)){errorEl.textContent='请输入正确的邮箱地址';speak(errorEl.textContent);return}
   button.disabled=true;errorEl.textContent=''
   try{
    pendingVerifyOtp=await requestEmailCode(address,!direct)
    pendingEmail=address
    if(form.isConnected&&dlg.open)loginPage('',direct)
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
 if(demo)return page('account','体验版存档','','<p>本次试玩仅保存在当前浏览器，不会修改正式账号。</p>'+btn('manage','返回家长中心'))
 if(!authAvailable&&!user)return authUnavailable()
 if(!user)return loginPage()
 page('account','账号与存档','已登录，进度会自动保存到账号里。',`
 <p>☁️ <strong>${esc(user.email||'已登录')}</strong></p>
 <p class="auth-status" id="auth-status"></p>
 <p>换一台设备时，用同一个邮箱登录就能继续。</p>
 <p>${btn('syncNow','立即同步进度')}</p>
 ${localStorage.getItem('xiaoke.conflict.'+user.id)?btn('backup','下载未同步记录'):''}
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
