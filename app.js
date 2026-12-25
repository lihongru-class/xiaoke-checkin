import {upgradeStarter,catalog,levels,count,rank,available,habits,badges,award,complete,purchase,extraState,hydrate} from './habits.js'
import {guideTargets,playWith,homeState,companion,putAway} from './scene.js'
import {decorate,iconHTML} from './pictures.js'
import {art,sparks} from './design.js'
import {action,dress,goRoom,updateRoom,setNight} from './scene.js'
import cloudbase from '@cloudbase/js-sdk'
const CLOUDBASE_ENV_ID=typeof __CLOUDBASE_ENV_ID__==='string'?__CLOUDBASE_ENV_ID__:''
const CLOUDBASE_REGION=typeof __CLOUDBASE_REGION__==='string'?__CLOUDBASE_REGION__:'ap-shanghai'
const CLOUDBASE_PUBLISHABLE_KEY=typeof __CLOUDBASE_PUBLISHABLE_KEY__==='string'?__CLOUDBASE_PUBLISHABLE_KEY__:''
const cloud=CLOUDBASE_ENV_ID&&CLOUDBASE_PUBLISHABLE_KEY?cloudbase.init({persistence:'local',env:CLOUDBASE_ENV_ID,region:CLOUDBASE_REGION,accessKey:CLOUDBASE_PUBLISHABLE_KEY}):null
const auth=cloud?cloud.auth:null
const rdb=cloud?cloud.rdb():null
const LEGACY_KEY='xiaoke.1',GUEST_KEY='xiaoke.guest',ACCOUNT_KEY_PREFIX='xiaoke.account.',PENDING_KEY_PREFIX='xiaoke.pending.'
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
if(!localStorage.getItem(GUEST_KEY)&&localStorage.getItem(LEGACY_KEY)){
 localStorage.setItem(GUEST_KEY,localStorage.getItem(LEGACY_KEY))
 localStorage.removeItem(LEGACY_KEY)
}
let storageKey=GUEST_KEY
let s=loadStored(GUEST_KEY)
let today,mode='',voice='',timeout
let user=null,authAvailable=Boolean(cloud&&auth),authChecked=false,authReady=false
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
function save(){
 localStorage.setItem(storageKey,JSON.stringify(s))
 queueSync()
}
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
  wallet:{user_id:uid,coins:Number(state.coins)||0,tickets:Number(state.tickets)||0,xp:Number(state.xp)||0,items:[...state.items.slice(0,6).map(Number),extraState(state)]},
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
 return hydrate(state,walletRow?.items?.[6])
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
 return Boolean(state?.owned?.length||state?.xp>0||state?.hat||state?.rose||Number(state?.tickets)>1||Object.values(state?.days||{}).some(d=>(d.done||[]).length||d.wash||d.brush))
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
 const guestWish=guestState?.wish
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
 bedtime=s.bedtime??={enabled:true,off:'20:30',on:'07:00'}
 if(cachedState?.wish)s.wish=cachedState.wish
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
 authReady=true
 localStorage.setItem(PENDING_KEY_PREFIX+uid,'1')
 await flushSync(true)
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
 storageKey=GUEST_KEY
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
const petName=()=>s.profile?.petName||'小橘'
const stars=n=>iconHTML('⭐')+' '+n
const progress=()=>s.wish?Math.max(0,Math.min(s.wish.goal,count(s)-s.wish.start)):0
function render(){
 syncNight()
 today=s.days[day()]??={done:[],alerts:[]}
 award(s,day())
 const n=s.tasks.filter(t=>today.done.includes(t.id)).length,l=rank(s)
 dress(s.hat,s.rose,1)
 $('#profile').innerHTML='<i>'+iconHTML('cat')+'</i><div><span class=pet-name></span><small><meter min=0 max="'+(levels[l]||count(s)||1)+'" value="'+count(s)+'"></meter> Lv.'+l+'</small></div>'
 $('#profile .pet-name').textContent=petName()
 $('#money').innerHTML=stars(s.coins)
 $('#sound').innerHTML=art(s.sound?'sound':'mute')
 $('#tasks').dataset.timer=s.timer?'yes':'no'
 $('#tasks').innerHTML='<i>'+iconHTML('⭐')+'</i> '+(s.timer?(ready()?'去打卡':'继续陪伴'):'今日任务 '+n+'/'+s.tasks.length)+'<span class="return-cat">'+iconHTML('cat')+'回小屋</span>'
 updateRoom(s.tasks,today.done,s.timer)
 homeState({places:s.places,equipped:s.equipped,owned:s.owned,medals:s.medals,hooks:s.hooks,wish:s.wish,progress:progress(),guide:tutorial})
 document.body.dataset.loose=Object.values(s.places).includes('floor')?'yes':'no'
 document.body.dataset.holding=holding
 $('#hint').textContent=holding?'拖到小猫身边，或点点小猫':s.timer?'我在这里陪你':document.body.dataset.loose==='yes'?'把玩具拖回箱子吧':n===s.tasks.length&&n?'今天真棒！摸摸我吧':'摸摸我的小脑袋吧'
 save()
}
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
 if(!['task','timer','finish','verify'].includes(m)){companion(false);focusTask=false}
dlg.dataset.page=m;dlg.classList.toggle('login-dialog',m==='login');dlg.setAttribute('aria-label',title);mode=m;dlg.innerHTML='<div class=line>'+btn('repeat',art('sound'))+'<h2>'+title+'</h2>'+btn('close','✕')+'</div>'+body
decorate(dlg);dlg.querySelector('[data-a=repeat]').hidden=!recordings[msg];dlg.querySelector('[data-a=repeat]').setAttribute('aria-label','再听一遍');if(!dlg.open)dlg.showModal();dlg.scrollTop=0;speak(msg)}
function close(){companion(false);focusTask=false;stopVoice();mode='';dlg.close();render()}
dlg.oncancel=e=>{e.preventDefault();close()}
// Cut holes in one translucent layer so the original controls remain operable.
function markGuide(){
 const layer=$('#guide-mark')
 layer.hidden=!tutorial
 if(!tutorial){layer.innerHTML='';return}
 const {head,comb}=guideTargets()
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
  markGuide();s.guide=true;goRoom(0);render();action('joy')
  toast('欢迎回家，'+(s.profile?.childName||'小伙伴')+'！','嗨，你来啦！')
  return
 }
 const [title,note,line]=[
  [],['摸摸我的小脑袋','轻轻摸一摸圈里的小猫','再摸摸我的小脑袋吧！'],
  ['帮我梳梳毛','按住小木梳，沿箭头拖到我的头上','再摸摸我的小脑袋吧！'],
  ['找到今天的好习惯','点箭头下的星星，打开任务板','点星星做任务，点小猫一起玩！'],
  ['做好一件事，收获星星','做完任务再打卡。点下面的小商店换玩具','今天想先做什么呀？点一下图片吧。'],
  ['这是我们的百宝柜','玩具可以一直玩。玩好后，拖回右边的箱子吧！','选一个喜欢的东西吧']
 ][step]
 $('#guide').innerHTML='<small>小屋初体验　'+step+' / 5</small><strong>'+title+'</strong><span>'+note+'</span>'+btn('guideNext',step===5?'开始玩':step===1?'摸摸它':step===2?'梳一梳':step===3?'去任务板':'看看百宝柜','primary')+(step===5?'':btn('guideEnd','跳过','skip'))
 goRoom(step===4?2:0)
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
  else if(tutorial===2)window.used('comb')
  else guide(tutorial===5?0:tutorial+1)
 }
 return true
}
function interact(key,value,label,line){
 if(today!==s.days[day()])render()
 if(tutorial||focusTask)return
 const first=!today[key]
 if(first){
  today[key]=true;s.coins+=value
  award(s,day());render()
 }
 toast(label+(first?'  ⭐ +'+value:''),line)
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
window.used=id=>{
 if(tutorial===2){action('joy');guide(3);return}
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
  s.places[id]='floor'
  finishPlay()
  if(c.tab===1)interact('brush',2,'好舒服呀','好舒服呀，再梳一下嘛。')
  else interact('play',2,'接住啦！','接住啦！')
 }
}
window.onTable=id=>{
 if(!holding||id!==holding||tutorial||!available(s,id))return
 delete s.places[id]
 finishPlay()
 toast('摆回圆桌啦','')
}
window.tidy=id=>{
 if(!holding||id!==holding||tutorial)return
 const c=catalog.find(c=>c.id===id)
 if(!c||c.tab>1||!available(s,id))return
 const loose=s.places[id]==='floor'
 s.places[id]='box'
 finishPlay()
 if(loose)interact('tidy',1,'收拾好啦，谢谢你！','')
 else toast('放进玩具箱啦','')
}
function finishPlay(){
 holding='';putAway();$('#returnToy').hidden=true
 render()
}
function tasks(){
 if(s.timer)return timer()
 page('tasks','今日任务','今天想先做什么呀？点一下图片吧。','<div class=grid>'+s.tasks.map((t,i)=>card('task:'+i,iconHTML(t.icon),esc(t.name),today.done.includes(t.id)?'已完成':stars(t.pay),today.done.includes(t.id)?'done':'')).join('')+'</div>'+(s.tasks.length?'':'请家长添加任务'))
}
function ready(){return s.timer&&!s.timer.pause&&s.timer.end<=Date.now()}
function join(t,i,phase){
 goRoom(0)
 focusTask=true;companion({icon:t.icon,paused:t.pause||phase==='finish'})
 const finished=phase==='finish',timing=phase==='timer',paused=t.pause
 const encouragement={'🪥':'你刷一刷，我也刷一刷','🧸':'一起送玩具回家吧','🫧':'搓搓手，洗掉小泡泡','📖':'我陪你安静听故事',shirt:'我们一起穿好衣服吧'}
 const label=finished?'时间到了，做好了吗？':timing?paused?'歇一会儿吧':encouragement[t.icon]||'我就在这儿陪你':encouragement[t.icon]||'我们一起做吧'
 const buttons=finished||!t.min?btn('finish:'+i,'我做好了','primary')+btn('close','等一会儿'):timing?btn('pause',paused?'继续':'暂停')+btn('finish:'+i,'提前做好了','primary'):btn('start:'+i,'开始 · '+t.min+' 分钟','primary')
 page(phase,esc(t.name),finished?'时间到啦！点一下金色的小星星吧。':paused?'歇一会儿吧。想继续，就点小三角。':!timing?'嗨，你来啦！':'','<div class="bond">'+iconHTML(t.icon)+'<div>'+label+'<small>'+stars(t.pay)+'　'+esc(petName())+' 陪你</small></div><b id=tick></b></div>'+(timing?'<progress max="1"></progress>':'')+'<div class=row>'+buttons+(s.timer?btn('stop','取消计时','skip'):'')+'</div>')
}
function timer(){
 const t=s.timer,i=s.tasks.findIndex(x=>x.id===t.id)
 if(i<0){s.timer=null;close();return}
 if(ready()){t.rang=true;action('hi')}
 join(t,i,ready()?'finish':'timer')
 tick()
}
function tick(){
 const t=s.timer
 if(!t)return
 if(ready()){
  if(!t.rang&&!tutorial){
   t.rang=true;render()
   if(mode==='timer'||!dlg.open)timer()
  }
  return
 }
 if(mode!=='timer')return
 const n=Math.ceil((t.pause||t.end-Date.now())/1000)
 $('#tick').textContent=[Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':')
 $('dialog progress').value=1-n/(t.min*60)
}
function reward(t){
 if(today!==s.days[day()])render()
 const before=rank(s),wasFull=s.wish&&progress()===s.wish.goal
 const result=complete(s,day(),t)
 if(!result){s.timer=null;return close()}
 const full=s.wish&&!wasFull&&progress()===s.wish.goal
 close();goRoom(0)
 if(!nightMode())action('joy')
 page('reward','做到了！','打卡成功！','<div class=prize>'+iconHTML(t.icon)+'<strong>'+stars(t.pay+result.bonus)+'</strong></div><p>你完成了「'+esc(t.name)+'」'+(result.bonus?'，全部做完多得 5 颗星！':'！')+'</p>'+(rank(s)>before?'<p>一起升到 Lv.'+rank(s)+' 啦！</p>':'')+(full?btn('wish','许愿瓶装满了！'):'')+(result.earned.length?btn('history','挂上新勋章'):'')+' '+btn('close','回小屋','primary'))
 if(!nightMode())sparks(dlg)
}
function toyBox(){
 const body=catalog.map((c,i)=>{
  if(c.tab>1||!available(s,c.id))return ''
  const place={floor:'地上',box:'箱里'}[s.places[c.id]]||'桌上'
  return card('use:'+i,iconHTML(c.id),c.name,place+' · 拿起来','mine')
 }).join('')
 page('care','玩具箱','','<p>点一下拿出来，拖给小猫或摆回圆桌</p><div class="grid shelves">'+body+'</div><small>把地上的玩具拖回箱子，每天第一次得 1 颗星</small>')
}
function shop(tab=section){
 section=tab
 const labels=['玩具','打理','打扮','装饰','未来']
 const body=tab===4?'<p class=future>小冰箱 · 惊喜扭蛋机<br>绘本书柜 · 新伙伴帐篷<br><small>敬请期待</small></p>':catalog.map((c,i)=>{
  if(c.tab!==tab)return ''
  const own=available(s,c.id),on=s.equipped.includes(c.id)
  return card(own?'use:'+i:'buy:'+i,iconHTML(c.id),c.name,own?on?'已放好 · 收起':c.tab===2?'试穿':c.tab===3?'布置':'拿起来':rank(s)<c.level?'Lv.'+c.level+' 解锁':stars(c.cost),own?'mine':'')
 }).join('')
 page('shop','百宝柜　'+stars(s.coins),'选一个喜欢的东西吧','<div class=tabs>'+labels.map((v,i)=>btn('tab:'+i,v,i===tab?'active':'')).join('')+'</div><div class="grid shelves">'+body+'</div><small>兑换一次，一直拥有</small>')
}
function wishPage(){
 const w=s.wish,n=progress()
 page('wish','我们的许愿瓶','','<div class=bottle>'+Array.from({length:w?Math.ceil(15*n/w.goal):0},()=>iconHTML('⭐')).join('')+'</div>'+(w?'<h3>'+esc(w.text)+'</h3><progress value="'+n+'" max="'+w.goal+'"></progress><p>'+n+' / '+w.goal+'　'+(w.fulfilled?'心愿成真！':n===w.goal?'装满啦！去告诉爸爸妈妈吧':'完成好习惯，点亮星星')+'</p>':'<p>和爸爸妈妈一起，把小愿望放进瓶子吧。</p>')+(!w||w.fulfilled?btn('wishNew',w?'再存一个愿望':'存愿望','primary'):btn('parent','家长设置')))
}
function wishEdit(fromBottle=false){
 const w=s.wish
 page('wishEdit',fromBottle?'存一个小愿望':'和孩子约定愿望','','<form class=profile-form><label>小愿望（仅保存在这台设备）<input maxlength=80 required name=wish value="'+esc(w?.fulfilled?'':w?.text)+'"></label><label>需要完成的任务数<select name=goal>'+[15,35,100].map(n=>'<option '+(w?.goal===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button class=primary>'+(fromBottle?'存进愿望瓶':'保存约定')+'</button></form>'+(w&&!w.fulfilled&&progress()===w.goal?btn('grant','我们已经实现愿望了'):'')+btn(fromBottle?'wish':'manage','返回'))
 $('dialog form').onsubmit=e=>{
  e.preventDefault()
  const f=new FormData(e.target),text=f.get('wish').trim()
  if(!text)return
  s.wish={text,goal:Number(f.get('goal')),start:w&&!w.fulfilled?w.start:count(s)}
  render();wishPage()
 }
}
function medals(){
 if(Object.keys(s.medals).length)goRoom(1)
 const n=count(s),l=rank(s)
 page('history','我的荣誉墙','看看我们一起完成了多少任务','<p>Lv.'+l+'　累计完成 '+n+' 件事'+(levels[l]?' · 还差 '+(levels[l]-n)+' 件升级':'')+'</p><div class="medals">'+badges.map((x,i)=>btn('badge:'+i,iconHTML('medal'+i)+'<small>'+x+'</small>',s.medals[i]?'':'locked')).join('')+'</div><p>'+btn('wish','许愿瓶')+' '+btn('close',Object.keys(s.medals).length?'看看墙上':'回小屋','primary')+'</p><details><summary>打卡日历</summary>'+Object.entries(s.days).reverse().filter(([,d])=>d.done.length).map(([k,d])=>'<p>'+esc(k)+' · '+d.done.length+' 件</p>').join('')+'</details>')
}
function edit(i){
let t=s.tasks[i]||{icon:'📖',name:'',pay:5,min:0,time:''}
page('edit','任务设置','请家长设置任务','<form><div class=row><div class=picker>'+[...'📖🎨🧩🧸🏃🪥🎹✏🛏🧹⚽🎵','shirt','🫧'].map((x,j)=>'<label><input type=radio name=icon value="'+x+'" '+(x===t.icon?'checked':'')+' aria-label="'+['绘本','画画','拼图','玩具','运动','刷牙','钢琴','写字','睡觉','清洁','球','音乐','穿衣','洗手'][j]+'">'+iconHTML(x)+'</label>').join('')+'</div><input required name=name maxlength=12 placeholder="任务名称" value="' +esc(t.name)+'"></div><div class=row><label>分钟（0 不计时）<input required type=number name=min min=0 max=120 value='+t.min+'></label><label>奖励星星<input required type=number name=pay min=1 max=99 value='+t.pay+'></label></div><label>每日提醒（页面打开时）<input name=time type=time value="'+t.time+'"></label><label class=bedtime-toggle><input name=adult type=checkbox '+(s.confirm.includes(t.id)?'checked':'')+'>由家长确认完成</label><p><button class=primary>保存</button></p></form>'+(s.tasks[i]?btn('del:'+i,'删除任务'):''))
$('form').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),name=f.get('name').replace(/[<>&"'\x60]/g,'').trim();if(!name)return speak('请填写名称');s.tasks[i]={id:t.id??Date.now(),name,icon:f.get('icon'),min:+f.get('min'),pay:+f.get('pay'),time:f.get('time')};s.confirm=s.confirm.filter(v=>v!==s.tasks[i].id);if(f.has('adult'))s.confirm.push(s.tasks[i].id);run('manage')}}
function run(code){
let [a,num]=code.split(':'),i=+num,t=s.tasks[i]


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
case 'sound':s.sound=!s.sound;toast(s.sound?'点星星做任务，点小猫一起玩！':'已静音');break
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
case 'tasks':tasks();break
case 'task':
 if(!t)return
 if(s.timer){timer();break}
 if(today.done.includes(t.id))return toast('今天已经做好啦','已经完成啦')
 join(t,i,'task');break
case 'start':if(!s.timer&&t&&!today.done.includes(t.id)){s.timer={...t,end:Date.now()+t.min*60000};timer()}break
case 'finish':
 if(s.confirm.includes(t.id)){
  page('verify','请家长确认','请家长帮忙','<p>'+esc(t.name)+'做好了吗？请选择 8 × 7</p>'+[54,56,64].map(x=>btn(x===56?'verified:'+i:'close',x)).join(' '));break
 }
 reward(t);break
case 'verified':if(mode==='verify')reward(t);break
case 'pause':
 if(!s.timer)return
 if(s.timer.pause){s.timer.end=Date.now()+s.timer.pause;s.timer.pause=0}
 else if(!ready())s.timer.pause=s.timer.end-Date.now()
 timer();break
case 'stop':s.timer=null;close();break
case 'store':shop(0);break
case 'care':toyBox();break
case 'tab':shop(i);break
case 'buy':{
 const c=catalog[i],locked=rank(s)<c.level,can=!locked&&s.coins>=c.cost
 page(a,c.name,'','<div class=prize>'+iconHTML(c.id)+'</div><p>'+(locked?'再完成 '+(levels[c.level-1]-count(s))+' 件事解锁':can?'用 '+stars(c.cost)+' 换回家吗？':'还差 '+stars(c.cost-s.coins))+'</p>'+btn('tab:'+section,'再看看')+' '+(can?btn('pay:'+i,'换回家','primary'):btn('tasks','去做任务','primary')))
 break}
case 'pay':
 if(!purchase(s,catalog[i]))return
 award(s,day())
 page('pay','收到啦！','要现在用吗？','<div class=prize>'+iconHTML(catalog[i].id)+'</div>'+btn('close',catalog[i].tab<2?'放到桌上':'收好')+' '+btn('use:'+i,'现在用','primary'));break
case 'use':{
 const c=catalog[i]
 if(!c||!available(s,c.id))return
 finishPlay();close();goRoom(0)
 if(s.equipped.includes(c.id)){
  s.equipped=s.equipped.filter(x=>x!==c.id)
  if(c.id==='hat')s.hat=false
 }else if(c.tab===3)window.used(c.id)
 else{
  holding=c.id;playWith(holding);$('#returnToy').hidden=false
  $('#returnToy').textContent=c.tab===2?'取消':'放回箱子'
  toast(c.tab===2?'点点我，帮我戴上吧':'拖给我玩，拖回箱子收好',c.id==='ball'?'来接球吧！':'')
 }
 break}
case 'putAway':if(catalog.some(c=>c.id===holding&&c.tab<2))window.tidy(holding);else finishPlay();break
case 'clock':page('clock','小屋时间','','<h2 style="margin:18px">'+new Date().toTimeString().slice(0,5)+'</h2><p>'+ (nightMode()?'晚安，明天见':'白天好，来玩吧')+'</p><p>起床 '+bedtime.on+' · 睡觉 '+bedtime.off+'</p>'+btn('parent','家长设置'));break
case 'home':goRoom(0);break
case 'parent':page(a,'家长入口','请家长帮忙','<p>请选择 7 × 8 的答案</p><div class=row>'+[49,56,63].map(x=>btn(x===56?'manage':'close',x)).join('')+'</div>');break
case 'account':accountPage();break
case 'directLogin':pendingVerifyOtp=null;pendingEmail='';loginPage('',true);break
case 'login':pendingVerifyOtp=null;pendingEmail='';loginPage();break
case 'syncNow':syncPending=true;flushSync();break
case 'logout':logoutAccount();break
case 'manage':{
 const accountLabel=user?'☁️ '+esc(user.email||'已登录')+' · 已登录':authAvailable?'🔐 登录 / 注册（邮箱验证码）':'🔐 登录（未配置存档服务）'
 page(a,'每日任务管理','家长设置','<p>'+(user?'任务和收藏随账号保存，愿望仅保存在这台设备。':'未登录时资料只保存在这台设备。')+'提醒需保持页面打开并开启声音。</p><p>'+btn('account',accountLabel)+'</p><p>'+btn('profile','小朋友和小猫的资料')+'</p><p>'+btn('bedtime','起床与睡觉'+(bedtime.enabled?' · '+bedtime.off:''))+'</p>'+'<p>'+btn('wishEdit','许愿瓶 · 家长约定')+'</p><p>'+btn('guide','重温新手引导')+'</p>'+s.tasks.map((x,j)=>'<p>'+btn('edit:'+j,iconHTML(x.icon)+esc(x.name)+' · '+(x.time||'无提醒')+' · '+x.min+' 分钟 ✎')+'</p>').join('')+btn('edit:'+s.tasks.length,'＋ 新任务','primary'));break
}
case 'edit':if(s.timer?.id===t?.id&&t)return speak('请先结束任务');edit(i);break
case 'del':if(confirm('删除这个任务？'))s.tasks.splice(i,1);run('manage');break
}
render()}
window.roomTap=code=>{
 if(tutorial)return
 if(code.startsWith('pickup:'))return run('use:'+catalog.findIndex(c=>c.id===code.split(':')[1]))
 if(code.startsWith('task:')&&s.timer&&!ready())return run('tasks')
 run(code)
}
document.addEventListener('click',e=>{
 const turn=e.target.closest('[data-side]')
 if(turn){
  if(tutorial)return
  if(turn.dataset.go==='care'){
   if(holding&&catalog.some(c=>c.id===holding&&c.tab<2))return window.tidy(holding)
   if(holding)finishPlay()
   return run('care')
  }
  if(holding)finishPlay()
  if(+turn.dataset.go===1&&!Object.keys(s.medals).length)return medals()
  return goRoom(+turn.dataset.go)
 }
 const b=e.target.closest('[data-a]')
 if(!b)return
 if(tutorial&&b.id!=='sound'&&guideClick(b))return
 if(holding&&!['putAway','sound','night'].includes(b.dataset.a))finishPlay()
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
 if(today&&s.days[day()]!==today){sessionPrompt=false;render()}
 syncNight(now);tick()
 if(lastCheck===at||performance.now()<4000||!s.adopted||tutorial||focusTask||holding||s.timer||dlg.open||nightMode()||$('#story-intro'))return
 lastCheck=at
 const latest=Math.max(today.lastAlert||0,s.lastPrompt||0)
 if(sessionPrompt||today.alerts.length>=3||Date.now()-latest<1800000)return
 const t=s.tasks.find(t=>{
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
 if(s.timer)tasks();else if(s.adopted&&!s.guide)guide(1)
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
   ${!user&&(first||last)?'<button type="button" class="story-login">已有账号，直接登录</button>':''}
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
     ${user?'':`<label>家长邮箱<input type="email" name="email" autocomplete="email"></label>
     <button type="button" class="story-send">获取验证码</button>
     <label>验证码<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label>`}
     <p class="story-status" role="status"></p>
     <button type="submit" class="primary">${user?'走进小屋':'注册并走进小屋'}</button>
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
 if(namesOnly){
  const picture=new Image();picture.src='./story-art/'+storyPages[index][0]
  draw(picture)
 }else draw()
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
  if(s.timer)timer();else if(!s.guide)guide(1);else action('hi')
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
    }else if(s.timer)tasks()
    else if(!s.guide)guide(1)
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
