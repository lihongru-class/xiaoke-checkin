const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
 const stub=`const cloudbase={init:config=>{
 if(config.persistence!=='local')throw new Error('persistence')
 const user={id:'unit-test',email:'test@example.invalid'}
 const tables={player_profiles:[{adopted:true,pet_name:'可乐',child_name:'安安'}],player_wallets:[{coins:7,items:[0,0,0,0,0,0,{v:1,guide:true,places:{comb:'box'}}]}],player_days:[{day:'2025-12-24',done:[1],alerts:[]}],player_tasks:[]}
 return {auth:{
  getSession:async()=>({data:{session:localStorage.signedIn?{user}:null}}),
  signInWithOtp:async({email,options})=>{
   window.create=options.shouldCreateUser
   return {data:{verifyOtp:async ({token})=>{
    if(token!=='123456')return {error:{code:'invalid_code'}}
    localStorage.signedIn='1';return {data:{session:{user},user}}
   }}}
  }
 },rdb:()=>({from:table=>({select:()=>({eq:async()=>({data:tables[table]})}),upsert:async()=>({}),insert:async()=>({}),delete:()=>({eq:async()=>({})})})})}
}}`
 const js=require('esbuild').buildSync({stdin:{contents:fs.readFileSync('app.js','utf8').replace("import cloudbase from '@cloudbase/js-sdk'",stub),resolveDir:process.cwd()},define:{__CLOUDBASE_ENV_ID__:'"mock"',__CLOUDBASE_PUBLISHABLE_KEY__:'"mock"'},loader:{'.woff2':'dataurl','.css':'text'},minify:true,bundle:true,write:false}).outputFiles[0].text
 const html=fs.readFileSync('shell.html','utf8')+'<script>'+js+'</script>'
 const errors=[];p.on('pageerror',e=>errors.push(e))
 await p.route('https://local.test/**',route=>route.request().resourceType()==='document'?route.fulfill({contentType:'text/html',body:html}):route.abort())
 p.setDefaultTimeout(4500)
 await p.goto('https://local.test/')
 const login=async()=>{
 await p.click('.story-login')
 await p.fill('#login-form [name=email]','test@example.invalid')
 await p.click('#login-form [type=submit]')
 await p.waitForSelector('#login-form [name=code]')
 assert.equal(await p.evaluate(()=>window.create),false)
 }
 await login()
 await p.fill('#login-form [name=code]','111111')
 await p.click('#login-form [type=submit]')
 assert.match(await p.innerText('#auth-error'),/验证码/)
 await p.click('dialog [data-a=directLogin]')
 await p.fill('#login-form [name=email]','test@example.invalid')
 await p.click('#login-form [type=submit]')
 assert.equal(await p.evaluate(()=>window.create),false)
 await p.fill('#login-form [name=code]','123456')
 await p.click('#login-form [type=submit]')
 for(let i=0;i<2;i++){
 await p.waitForSelector('#story-intro',{state:'detached'})
 await p.waitForSelector('#profile .pet-name')
 assert.equal(await p.innerText('#profile .pet-name'),'可乐')
 assert.equal((await p.innerText('#money')).trim(),'7')
 const s=await p.evaluate(()=>JSON.parse(localStorage['xiaoke.account.unit-test']))
 assert.equal(s.places.comb,'box');assert.deepEqual(s.days['2025-12-24'].done,[1])
 if(!i)await p.reload()
 }
 assert.deepEqual(errors,[])
 console.log('PASS simulated returning user OTP, wrong code, change email, profile, existing wallet, records and session restoration')
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
