import {wechatConfigured,openWechatQr,finishWechatQr,wechatStatus,logoutWechat} from './wechat.js'
import {decorate,iconHTML} from './pictures.js'
import {art,sparks} from './design.js'
import {action,dress,goRoom,updateRoom,setNight} from './scene.js'
const $=q=>document.querySelector(q),dlg=$('dialog'),day=()=>new Date().toLocaleDateString('sv-SE'),key='xiaoke.1'
let s=JSON.parse(localStorage.getItem(key)||'null')||{coins:20,tickets:1,items:[2,0,0,0,0,0],xp:0,sound:true,days:{},tasks:[['📖','看绘本',5,10,'17:00'],['🎨','画画',10,15,'18:00'],['🧩','拼拼图',3,10,'19:00'],['🧸','收玩具',0,5,'20:00']].map(([icon,name,min,pay,time],id)=>({id,name,icon,min,pay,time}))}
let today,mode='',voice='',timeout,spin=false,ac
const goods=[['🍎','苹果',1,5],['🥛','牛奶',1,10],['🍰','蛋糕',1,16],['⚽','皮球',1],['🧢','花帽子',1],['🌸','樱花墙',1]]
const nightButton=$('#night')
const bedtime=s.bedtime??={enabled:false,off:'20:30',on:'07:00'}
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
function save(){localStorage.setItem(key,JSON.stringify(s))}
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
let playId=0
function stopVoice(){
  playId++
  player.pause()
  window.speechSynthesis?.cancel()
}
function speak(msg){
  voice=msg
  stopVoice()
  if(!s.sound)return
  if(recordings[msg]){
    const id=playId
    player.src=recordings[msg]
    player.play().catch(()=>{if(id===playId)systemVoice(msg)})
  }else systemVoice(msg)
}
function systemVoice(msg){
  if(!window.speechSynthesis)return
  const v=new SpeechSynthesisUtterance(msg)
  const voices=speechSynthesis.getVoices().filter(x=>/^zh[-_]CN/i.test(x.lang))
  const choice=[/Xiaoyi|晓伊/i,/Xiaoxiao|晓晓/i,/Google.*(普通话|Mandarin|中国大陆)/i,/婷婷|Tingting/i,/Flo/i].map(re=>voices.find(x=>re.test(x.name))).find(Boolean)
  if(choice)v.voice=choice
  v.lang='zh-CN'
  v.rate=.96
  v.pitch=1.03
  speechSynthesis.speak(v)
}
window.speechSynthesis?.getVoices()
function beep(freq=630){if(!s.sound||!window.AudioContext)return;ac??=new AudioContext();ac.resume();let o=ac.createOscillator(),g=ac.createGain();o.frequency.value=freq;o.type="sine";g.gain.value=.018;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.19);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.2)}
function toast(msg,line=msg){clearTimeout(timeout);$('#toast').textContent=msg;decorate($('#toast'));timeout=setTimeout(()=>$('#toast').textContent='',2200);speak(line)}
function btn(a,label,c=''){return '<button type="button" class="'+c+'" data-a="'+a+'">'+label+'</button>'}
function card(a,icon,label,sub='',c=''){return btn(a,'<i>'+icon+'</i>'+label+'<small>'+sub+'</small>',c)}
function page(m,title,msg,body){
dlg.setAttribute('aria-label',title);mode=m;dlg.innerHTML='<div class=line>'+btn('repeat',art('sound'))+'<h2>'+title+'</h2>'+btn('close','✕')+'</div>'+body
decorate(dlg);dlg.querySelector('[data-a=repeat]').setAttribute('aria-label','再听一遍');if(!dlg.open)dlg.showModal();dlg.scrollTop=0;if(msg)speak(msg);else stopVoice()}
function close(){stopVoice();mode='';dlg.close();render()}
dlg.oncancel=e=>{e.preventDefault();if(!spin)close()}
window.pat=()=>{beep();let a=['hi','wiggle','joy'][Math.floor(Math.random()*3)];action(a);const lines={hi:['嗨，你来啦！','我在这儿呢！'],wiggle:['跟我一起，扭一扭！','猜猜我的尾巴在哪儿？'],joy:['再摸摸我的小脑袋吧！','嘻嘻，好痒呀！']}[a];toast(lines[Math.floor(Math.random()*lines.length)])}
function tasks(){
if(s.timer&&!ready())return timer()
page('tasks','今日任务',s.timer?'时间到啦！点一下金色的小星星吧。':'今天想先做什么呀？点一下图片吧。','<div class=grid>'+s.tasks.map((t,i)=>{let ok=today.done.includes(t.id),r=s.timer?.id===t.id;return card('task:'+i,r?'⭐':t.icon,t.name,ok?'✅ 已完成':r?'点我打卡':(t.min?t.min+' 分钟':'直接打卡')+' · 🪙 '+t.pay,ok?'done':r?'ready':'')}).join('')+'</div>')}
function ready(){return s.timer&&!s.timer.pause&&s.timer.end<=Date.now()}
function timer(){let t=s.timer;page('timer',t.icon+t.name,t.pause?'歇一会儿吧。想继续，就点小三角。':'一起'+t.name+'吧，等小树长出苹果，就完成啦','<div class=clock><div><i></i><span></span></div></div>'+btn('pause',t.pause?'▶️ 继续':'⏸ 暂停','primary')+' '+btn('cancel','结束'));tick()}
function tick(){
if(!s.timer)return
if(ready()){if(!s.timer.rang){s.timer.rang=true;render();beep(980);if(mode==='timer'||!dlg.open)tasks();else speak('时间到啦，点星星打卡吧')}return}
if(mode!=='timer')return
let n=Math.ceil((s.timer.pause||s.timer.end-Date.now())/1000),f=1-n/(s.timer.min*60)
$('.clock').style.setProperty('--p',f*100+'%');$('.clock i').innerHTML=iconHTML(['🌰','🌱','🌿','🌳'][Math.floor(f*4)]);$('.clock span').textContent=[Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':')}
function reward(t){
if(today.done.includes(t.id))return
today.done.push(t.id);s.coins+=t.pay;s.tickets++;s.timer=null;goRoom(0);close();action('joy');beep(1020)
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
beep()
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
case 'wechat':showWechat();break
case 'bedtime':bedtimeForm();break
case 'profile':profileForm();break
case 'sound':s.sound=!s.sound;window.speechSynthesis?.cancel();toast(s.sound?'点星星做任务，点小猫一起玩！':'已静音');break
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
setTimeout(()=>{spin=false;beep(1100);page('prize','恭喜你！',food?'哇，是一颗苹果！':'哇，掉出来'+n+'枚金币！','<p style="font-size:56px">'+(food?'🍎 ×1':'🪙 +'+n)+'</p>'+btn(food?'feed':'close',food?'喂小橘':'🏠 回家','primary'))},950);break}
case 'parent':page(a,'家长入口','请家长帮忙','<p>请选择 7 × 8 的答案</p><div class=row>'+[49,56,63].map(x=>btn(x===56?'manage':'close',x)).join('')+'</div>');break
case 'manage':page(a,'每日任务管理','家长设置','<p>仅本机保存，提醒需保持页面打开并开启声音。</p><p>'+btn('wechat','微信账号')+'</p><p>'+btn('profile','小朋友和小猫的资料')+'</p><p>'+btn('bedtime','定时关灯'+(bedtime.enabled?' · '+bedtime.off:''))+'</p>'+s.tasks.map((x,j)=>'<p>'+btn('edit:'+j,x.icon+x.name+' · '+(x.time||'无提醒')+' · '+x.min+' 分钟 ✎')+'</p>').join('')+btn('edit:'+s.tasks.length,'＋ 新任务','primary'));break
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
render();if(s.timer)tasks()
nightButton.innerHTML=art('moon')
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNight()})
setInterval(()=>{syncNight();if(s.days[day()]!==today)render();tick()
let now=new Date().toTimeString().slice(0,5)
for(let t of s.tasks)if(t.time===now&&!today.alerts.includes(t.id)&&!today.done.includes(t.id)&&!s.timer){today.alerts.push(t.id);save();beep();toast('到'+t.name+'的时间啦！')}},400)
if(!s.adopted&&!s.timer){
let egg=document.createElement('div');egg.id='egg';egg.innerHTML='<button aria-label="打开宠物盲盒">'+art('paw')+'</button><h2>点一点，猜猜我是谁？</h2>';sparks(egg);document.body.append(egg)
egg.querySelector('button').onclick=()=>profileForm(egg)
if(wechatConfigured){
 const login=document.createElement('button')
 login.type='button'
 login.className='egg-login'
 login.textContent='微信扫码登录'
 login.onclick=showWechat
 egg.append(login)
}
}
function profileForm(egg=null){
 const profile=s.profile
 page('profile',egg?'给我取个名字吧':'小朋友和小猫的资料',
  egg?'你好呀，给我取个名字吧！':'在这里可以修改你和小猫的名字。',
  `<form class="profile-form">
   <label>小猫的名字<input name="petName" maxlength="12" required autocomplete="off"></label>
   <label>小朋友的名字<input name="childName" maxlength="24" required autocomplete="off"></label>
   <label>小朋友的年龄<input name="age" type="number" min="1" max="17" step="1" required></label>
   <small>名字可以填昵称。资料仅保存在这台设备的浏览器里。</small>
   <div class="row"><button type="submit" class="primary">${egg?'见见我的小猫':'保存'}</button></div>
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
  if(!egg){run('manage');return}
  s.adopted=true
  egg.remove()
  close()
  action('hi')
  toast('你好呀，我是'+s.profile.petName+'！','你好呀！以后我们就是好朋友啦。')
 }
}

async function showWechat(){
 page('wechat','微信账号','', '<p id="wechat-status" role="status">正在检查登录状态…</p>')
 const status=$('#wechat-status')
 if(!wechatConfigured){
  status.textContent='微信扫码暂未开通。'
  return
 }
 try{
  const signedIn=await wechatStatus()
  if(!status.isConnected)return
  status.textContent=signedIn?'已登录微信账号':'用微信扫描授权页的二维码。'
  const button=document.createElement('button')
  button.className='primary'
  button.textContent=signedIn?'退出登录':'微信扫码登录'
  status.after(button)
  button.onclick=async()=>{
   button.disabled=true
   try{
    if(signedIn){await logoutWechat();if(status.isConnected)showWechat()}
    else await openWechatQr()
   }catch(error){
    status.textContent=error.message
    button.disabled=false
   }
  }
 }catch(error){status.textContent=error.message}
}
finishWechatQr().then(signedIn=>{
 if(signedIn)toast('微信登录成功。')
}).catch(error=>toast(error.message))
