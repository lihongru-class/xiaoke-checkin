// Production wraps the approved room (Site a179b515) with the same SDK as the live CloudBase app.
const fs = require('node:fs')
const { Script } = require('node:vm')
const { buildSync } = require('esbuild')
const assert = require('node:assert/strict')
const template = fs.readFileSync('room.html','utf8')
const marker = '/* CLOUD_BOOT */null'
assert.equal(template.split(marker).length, 2)
const config = {
  persistence:'local',
  env:process.env.CLOUDBASE_ENV_ID,
  region:process.env.CLOUDBASE_REGION,
  accessKey:process.env.CLOUDBASE_PUBLISHABLE_KEY
}
assert(Object.values(config).every(Boolean), 'Missing public CloudBase configuration')
const sdk = buildSync({
  stdin:{contents:"import cloudbase from '@cloudbase/js-sdk'; export default cloudbase.init("+JSON.stringify(config)+")",resolveDir:process.cwd()},
  bundle:true, write:false, format:'iife', globalName:'cloudModule', minify:true, charset:'ascii'
}).outputFiles[0].text.replace(/^[ \t]+$/gm,"")
const html = template.replace(marker,()=> '(()=>{'+sdk+'\nreturn cloudModule.default})()')
assert.equal(html.split('</script>').length, 2)
new Script(html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>')))
fs.writeFileSync('index.html',html)
