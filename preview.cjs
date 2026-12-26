// Both builds carry all four story scenes, even when the HTML is served by itself.
const fs=require('node:fs')
const site=process.argv.includes('--site')
const js=site?fs.readFileSync('bundle.js','utf8'):require('esbuild').buildSync({
 entryPoints:['app.js'],bundle:true,write:false,minify:true,loader:{'.woff2':'dataurl','.css':'text'},
 define:{'__CLOUDBASE_ENV_ID__':'""','__CLOUDBASE_PUBLISHABLE_KEY__':'""'}
}).outputFiles[0].text
let shell=fs.readFileSync('shell.html','utf8')
if(!site)shell=shell.replace(/<link rel="(manifest|preload)"[^>]*>/g,'')
let html=shell+'<script>\n'+js+'</script>\n'
const mime={jpg:'image/jpeg',webp:'image/webp',gif:'image/gif',svg:'image/svg+xml',png:'image/png',mp3:'audio/mpeg',wav:'audio/wav'}
const embedded=new Set()
html=html.replace(/\.\/(story-art|brand)\/([\w.-]+)\.(jpg|webp|gif|svg|png|mp3|wav)\b/g,(url,dir,name,ext)=>{
 if(site&&dir==='brand')return url
 embedded.add(url)
 return 'data:'+mime[ext]+';base64,'+fs.readFileSync(url).toString('base64')
})
for(const name of ['tangerine.jpg','01-empty.webp','01-hidden.webp','02-kitten.webp','03-friends.webp','04-invitation.webp','first-line.mp3','page-turn.wav']){
 if(!embedded.has('./story-art/'+name))throw Error('Missing story asset: '+name)
}
if(html.includes('./story-art/'))throw Error('Unexpected external story dependency')
fs.writeFileSync(site?'index.html':'小可打卡体验版.html',html)
