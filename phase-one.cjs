const {chromium}=require('playwright'),assert=require('node:assert/strict')
function checkHabits(){
 const lib=require('esbuild').buildSync({entryPoints:['habits.js'],bundle:true,format:'cjs',write:false})
 const m={exports:{}}
 new Function('module',lib.outputFiles[0].text)(m)
 const {habits,complete,rank,count,extraState,hydrate,purchase,catalog,upgradeStarter}=m.exports
 const s={items:[0,0,0,1,1,0],hat:true,tasks:habits(),owned:[],equipped:[],medals:{},hooks:[],days:{},coins:0}
 hydrate(s)
 assert.deepEqual(s.owned,['ball','hat'])
 assert.equal(purchase(s,catalog.find(c=>c.id==='lamp')),false)
 for(let i=1;i<=7;i++){
  const date='2026-12-0'+i
  s.days[date]={done:[],alerts:[]}
  for(const t of s.tasks){
   complete(s,date,t)
   assert.equal(complete(s,date,t),undefined)
  }
  assert.equal(s.coins,30*i)
 }
 assert.equal(rank(s),4);assert.equal(count(s),35)
 assert.ok(s.medals[4])
 assert.ok(purchase(s,catalog.find(c=>c.id==='lamp')))
 assert.equal(purchase(s,catalog.find(c=>c.id==='lamp')),false)
 assert.equal(s.coins,150);assert.equal(rank(s),4)
 s.places={comb:'box',ball:'floor'}
 s.days['2026-12-01'].tidy=true
 const copy=JSON.parse(JSON.stringify(s))
 copy.places={};copy.days['2026-12-01'].tidy=false
 copy.owned=[];copy.days['2026-12-01'].bonus=false
 hydrate(copy,JSON.parse(JSON.stringify(extraState(s))))
 assert.deepEqual(copy.owned,s.owned)
 assert.deepEqual(copy.places,s.places)
 assert.ok(copy.days['2026-12-01'].tidy)
 copy.owned.push('mouse');hydrate(copy);hydrate(copy)
 assert.equal(copy.coins,s.coins+30)
 assert.ok(!copy.owned.includes('mouse'))
 assert.ok(copy.days['2026-12-01'].bonus)
 const custom={tasks:[...s.tasks.slice(0,4)]}
 upgradeStarter(custom);assert.equal(custom.tasks.length,4)
}
checkHabits()
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e);console.error(e)})
  p.setDefaultTimeout(5000)
  const at=async(x,y)=>p.mouse.click(x,y),wait=ms=>p.waitForTimeout(ms)
  const click=s=>p.locator(s).last().click(),run=a=>click('[data-a="'+a+'"]:visible')
  const shot=async n=>{if(process.env.SHOTS)await p.screenshot({path:'/tmp/'+n+'.png'})}
  const state=()=>p.evaluate(()=>JSON.parse(localStorage['xiaoke.guest']))
  await p.clock.setFixedTime(new Date('2026-12-25T10:10:00'))
  await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href)
  await shot('intro-new')
  await click('.story-login');await shot('direct');assert.ok(await p.isVisible('#login-form [name=email]'))
  await run('close')
  for(let i=0;i<4;i++){await click('.story-turn');await wait(i?300:1000)}
  await p.fill('[name=childName]','小可');await p.fill('[name=petName]','橘子')
  assert.equal(await p.locator('[name=wish]').count(),0);await shot('register')
  await click('.story-guest');await wait(650);await shot('learn')
  await at(194,390);await wait(500);await shot('learn2')
  await p.mouse.move(118,502);await p.mouse.down();await p.mouse.move(195,385,{steps:6});await p.mouse.up()
  assert.equal(await p.getAttribute('body','data-guide'),'3')
  await wait(600);await shot('learn3');await click('#tasks');await wait(1400);await shot('learn4')
  const spot=await p.locator('#guide-mark svg > g rect').first().boundingBox()
  const store=await p.locator('nav [data-a=store]').boundingBox()
  assert.ok(Math.abs(store.x-spot.x-6)<2)
  await click('nav [data-a=store]');await run('guideNext')
  assert.equal((await state()).guide,true);assert.equal((await state()).coins,35)
  await p.reload();await wait(1200);await shot('fresh')
  assert.equal(await p.isVisible('#guide'),false)
  assert.equal(await p.getAttribute('[data-side="-1"]','aria-label'),'荣誉墙')
  await at(248,269);await run('wishNew')
  await p.fill('[name=wish]','去野餐');await click('dialog form .primary')
  assert.equal((await state()).wish.text,'去野餐')
  await run('close')
  await click('nav [data-a=store]')
  const frame=await p.locator('dialog').boundingBox()
  await shot('store0')
  for(let i=1;i<=4;i++){
   await run('tab:'+i)
   assert.deepEqual(await p.locator('dialog').boundingBox(),frame)
  }
  await shot('store4');await run('close')
  await click('#tasks');await wait(1400);await shot('board2')
  await at(195,316);await wait(1200);await shot('join')
  await run('finish:1');await shot('win');await run('history');await run('badge:0');await run('hang:0');await run('hook:2:0')
  await wait(1100);await shot('wall')
  assert.equal((await state()).hooks[2],0)
  await click('#tasks');await wait(1250);await at(87,313);await run('start:0')
  await run('pause');assert.ok((await state()).timer.pause);await run('pause')
  await wait(1100);await shot('timing')
  await p.clock.setFixedTime(new Date('2026-12-25T10:13:00'));await wait(900)
  assert.equal((await state()).coins,40)
  await run('finish:0');await run('close');assert.equal((await state()).coins,45)
  await click('nav [data-a=store]');await run('buy:0');await run('pay:0');await run('use:0')
  await wait(1100);await at(190,400)
  assert.equal((await state()).coins,37)
  assert.equal((await state()).places.duck,'floor')
  await wait(1050)
  await at(320,503);await click('#returnToy')
  assert.equal((await state()).coins,38)
  assert.equal((await state()).places.duck,'box')
  await at(302,377);assert.equal(await p.getAttribute('dialog','data-page'),'care')
  assert.equal(await p.locator('dialog [data-a^="buy:"]').count(),0)
  await run('use:0');await at(195,390);await wait(1200)
  await p.mouse.move(320,502);await p.mouse.down();await p.mouse.move(345,419,{steps:5});await p.mouse.up()
  assert.equal((await state()).places.duck,'box')
  assert.equal((await state()).coins,38)
  await click('[aria-label="家长设置"]');await run('manage');await run('bedtime')
  await p.fill('[name=off]','20:00');await click('#bedtime-form [type=submit]');await run('close')
  await p.clock.setFixedTime(new Date('2026-12-25T20:00:00'));await wait(1500)
  assert.equal(await p.getAttribute('body','data-night'),'true')
  await p.clock.setFixedTime(new Date('2026-12-26T07:00:00'));await wait(800)
  assert.equal(await p.getAttribute('body','data-night'),'false')
  assert.equal((await state()).days['2026-12-26'].done.length,0)
  assert.deepEqual(errors,[])
  console.log('PASS onboarding, board, rewards, medals, pause, timer, purchases, daily cap, night and next day')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
