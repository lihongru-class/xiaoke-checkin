const {chromium}=require('playwright')
const fs=require('node:fs')
;(async()=>{
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage()
p.on('pageerror',console.error)
await p.setContent('<canvas></canvas>')
const src=require('esbuild').buildSync({stdin:{contents:"import {bake} from './scene.js';window.bake=bake",resolveDir:process.cwd()},bundle:true,write:false})
await p.addScriptTag({content:src.outputFiles[0].text})
const data={...require("./icons.json"),...await p.evaluate(()=>window.bake())}
delete data.yarn;delete data.mouse
fs.writeFileSync('icons.json',JSON.stringify(data))
console.log(Object.keys(data).length+' icons')
}finally{await browser.close()}
})()
