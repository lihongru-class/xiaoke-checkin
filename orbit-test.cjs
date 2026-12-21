const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true})
p.on('pageerror',console.log)
await p.goto('file://'+process.cwd()+'/index.html')
await p.tap('#egg button');await p.fill('[name=childName]','测试');await p.fill('[name=age]','5');await p.click('.profile-form [type=submit]');await p.waitForTimeout(2200)
for(let i=0;i<=4;i++){
 if(i===1){await p.mouse.move(320,142);await p.mouse.down();await p.mouse.move(80,142,{steps:4});await p.mouse.up()}
 else if(i)await p.tap('[data-side="1"]')
 await p.waitForTimeout(1650)
 if(i==1||i==3){
  await p.touchscreen.tap(i===1?245:154,300)
  await p.waitForSelector('dialog[open]',{timeout:2500})
  console.log(await p.locator('dialog h2').innerText())
  await p.tap('[data-a=close]')
  await p.waitForTimeout(350)
 }
 await p.screenshot({path:'/tmp/cv'+i+'.png'})
}
}finally{await b.close()}})()
