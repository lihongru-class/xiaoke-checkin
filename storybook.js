// The whole illustration sheet is embedded once so pages work offline.
export const sheet='./story-art/tangerine.jpg'
const title='小橘的甜牙齿'
const pages=[
 ['“就吃一小口！”小橘舔了舔奶油。','一小口，又一小口……蛋糕不见啦！'],
 ['月亮爬上窗台。咔嚓，咔嚓！','小橘又在被窝里吃糖了。'],
 ['早上，小橘刚咬一口苹果……','“哎哟！我的牙怎么疼起来了？”'],
 ['兔医生找到了一个小牙洞。','“甜食吃得太勤啦。我来帮你补好它。”'],
 ['小橘把糖罐收了起来。','早晚刷刷刷，连后面的大牙也刷到了。'],
 ['咔嚓！这回是什么声音？','是小橘在吃苹果呀。“好甜，好脆！”']
]
const art=(i,caption)=>'<div role="img" aria-label="'+caption+'" class="bookArt" style="--col:'+i%2+';--row:'+Math.floor(i/2)+'"><img src="'+sheet+'" alt="" draggable="false"></div>'
const captions=['小橘闻着草莓蛋糕','小橘在床上吃糖','小橘捂着腮帮子','兔医生给小橘看牙洞','小橘对着镜子刷牙','小橘在草地上咬苹果']
export function reader({page,btn,keyBtn,glyph,iconHTML,save,getState,mode,stopVoice,flip}){
 let index=0,autoplay=false
 function current(){return getState().book.study}
 function library(){
  autoplay=false
  const next=current().page
  page('library','绘本书柜','',
   btn('read:'+next,art(0,captions[0])+'<strong>'+title+'</strong><small>'+iconHTML('📖')+' '+(next?'接着读 · 第 '+(next+1)+' 页':'打开绘本')+'</small>','bookCover')+
   (next?btn('read:0','从头读','restartStory'):'<p class="giftText">送给你的第一本书 · 随时读</p>'))
 }
 function narrate(){
  const button=document.querySelector('.readAloud')
  if(!button||mode()!=='read')return
  stopVoice()
  const failed=()=>{
   if(!button.isConnected)return
   autoplay=false
   button.setAttribute('aria-pressed','false')
   document.querySelector('.audioNote').textContent='这台设备暂时不能朗读，可以和家人一起读。'
  }
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return failed()
  const line=new SpeechSynthesisUtterance(pages[index].join(' '))
  const v=speechSynthesis.getVoices().find(v=>/^zh[-_]CN/i.test(v.lang)&&v.localService)
  line.lang='zh-CN';if(v)line.voice=v
  line.rate=.84
  line.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))failed()}
  line.onend=()=>{if(button.isConnected){button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','再听一次')}}
  button.setAttribute('aria-pressed','true')
  button.setAttribute('aria-label','暂停朗读')
  speechSynthesis.speak(line)
 }
 function read(i){
  if(!Number.isInteger(i)||i<0||i>=pages.length)return
  index=i
  const last=i===pages.length-1
  current().page=i
  save()
  page('read',title,'',
    '<section class="spread">'+art(i,captions[i])+'<p>'+pages[i].join('<br>')+'</p></section>'+
    '<div class="readControls">'+keyBtn(i?'read:'+(i-1):'library',i?'上一页':'返回书柜',i?glyph('back'):iconHTML('📖'),'')+
    keyBtn('listen','朗读',glyph('speaker'),'readAloud')+
    '<strong>'+(i+1)+' / '+pages.length+'</strong>'+
    keyBtn(last?'endBook':'read:'+(i+1),last?'读完了':'下一页',last?glyph('ok'):glyph('back'),'primary '+(last?'':'nextPage'))+'</div><small class="audioNote" role="status"></small>')
  const image=document.querySelector('.spread')
  let start
  image.onpointerdown=e=>{if(e.isPrimary){start=e.clientX;image.setPointerCapture(e.pointerId)}}
  image.onpointerup=e=>{
   if(!e.isPrimary||start==null)return
   const dx=e.clientX-start
   if(Math.abs(dx)>36)read(i+(dx>0?-1:1))
   start=null
  }
  if(autoplay)narrate()
  else flip()
 }
 function end(){
  autoplay=false;current().page=0;current().read=true;save()
  page('bookDone','故事读完啦','',art(5,captions[5])+'<p>你听见了几种“咔嚓”声？</p><div class="row">'+btn('read:0',iconHTML('📖')+' 再读一次')+btn('home',iconHTML('🏠')+' 回小屋','primary')+'</div>')
 }
 function listen(){
  if(mode()!=='read')return
  const b=document.querySelector('.readAloud')
  autoplay=b.getAttribute('aria-pressed')!=='true'
  if(autoplay)narrate()
  else{stopVoice();b.setAttribute('aria-pressed','false');b.setAttribute('aria-label','朗读')}
 }
 function arrow(key){
  if(key==='ArrowLeft')index?read(index-1):library()
  if(key==='ArrowRight')index===pages.length-1?end():read(index+1)
 }
 return {library,read,listen,arrow,end,reset(){autoplay=false}}
}
