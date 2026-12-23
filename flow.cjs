module.exports=async p=>{
p.setDefaultTimeout(3600)
let click=a=>p.locator('[data-a="'+a+'"]:visible').last().click(),seq=async(...a)=>{for(let v of a)await click(v)},state=()=>p.evaluate(()=>JSON.parse(localStorage['xiaoke.guest'])),check=require('assert')
await p.setViewportSize({width:1180,height:820})
for(const care of ['wash','wash','brush']){
 await p.mouse.click(172,352)
 await click(care)
}
await p.setViewportSize({width:390,height:844})
check.equal((await state()).coins,26)
await click('tasks');await p.waitForTimeout(1650);await p.mouse.click(270,391);await seq('start:3','draw','spin')
await p.waitForTimeout(1300);check.equal((await state()).tickets,1)
await click('close');await p.click('#money');await seq('buy:0','pay:0','use:0','tasks');await p.waitForTimeout(1650);await p.mouse.click(120,291);await seq('start:0','pause')
await p.reload();check((await state()).timer.pause>0)
await click('pause')
await p.evaluate(()=>{let s=JSON.parse(localStorage['xiaoke.guest']);s.timer.end=Date.now()+500;localStorage['xiaoke.guest']=JSON.stringify(s)})
await p.reload();await seq('task:0','close','parent','manage','edit:4')
await p.fill('[name=name]','测试');await p.click('form button');let s=await state();check.equal(s.tasks.length,5);check.equal(s.xp,5);check.equal(s.tickets,2);console.log('PASS')
}
