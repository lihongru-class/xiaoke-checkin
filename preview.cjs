// Build a portable, isolated guest preview from this branch.
const fs=require('node:fs')
const js=require('esbuild').buildSync({
 entryPoints:['app.js'],bundle:true,write:false,minify:true,loader:{'.woff2':'dataurl','.css':'text'},
 define:{'__CLOUDBASE_ENV_ID__':'""','__CLOUDBASE_PUBLISHABLE_KEY__':'""'}
}).outputFiles[0].text
let html=fs.readFileSync('shell.html','utf8').replace(/<link rel="(manifest|preload)"[^>]*>/g,'')+'<script>'+js+'</script>'
for(const dir of ['story-art','brand'])for(const item of fs.readdirSync(dir)){
 const type={webp:'image/webp',gif:'image/gif',svg:'image/svg+xml',png:'image/png',mp3:'audio/mpeg',wav:'audio/wav'}[item.split('.').pop()]
 const f=dir+'/'+item
 if(type&&html.includes('./'+f))html=html.replaceAll('./'+f,'data:'+type+';base64,'+fs.readFileSync(f).toString('base64'))
}
fs.writeFileSync('小可打卡体验版.html',html)
