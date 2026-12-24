const fs=require('fs'),os=require('os'),path=require('path')
const {chromium}=require('playwright')
const {execFileSync}=require('child_process')
const dir=path.join(__dirname,'brand')
fs.mkdirSync(dir,{recursive:true})
function svg(t=null){
 const phase=t??0
 const wag=t===null?0:Math.sin(phase*Math.PI*4)*12
 const bob=t===null?0:Math.sin(phase*Math.PI*2)*2
 const blink=t===null?0:Math.max(0,1-Math.abs(phase-.58)/.075)
 const eyes=[88,142].map(x=>`<g transform="translate(${x} 119) scale(1 ${Math.max(.09,1-blink).toFixed(3)})"><ellipse rx="6.5" ry="8" fill="#55382d"/><circle cx="-2" cy="-3" r="2" fill="#fff6df"/></g>`).join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
 <defs><pattern id="wallpaper" width="44" height="240" patternUnits="userSpaceOnUse"><rect width="44" height="240" fill="#b9d5b5"/><rect width="22" height="240" fill="#a5c7a7"/><rect x="22" width="2" height="240" fill="#c2dbbe"/></pattern></defs>
 <rect width="240" height="240" rx="55" fill="url(#wallpaper)"/>
 <g transform="rotate(${wag.toFixed(2)} 159 173)">
 <path d="M151 176 C182 194 210 172 198 146" fill="none" stroke="#d97832" stroke-width="17" stroke-linecap="round"/>
 <path d="M151 173 C182 191 207 171 198 146" fill="none" stroke="#f6a343" stroke-width="11" stroke-linecap="round"/>
 </g>
 <g transform="translate(0 ${bob.toFixed(2)})">
 <path d="M49 105 Q43 84 50 54 Q52 44 62 49 Q77 55 91 72 Q114 65 139 72 Q154 54 170 49 Q180 44 182 57 Q187 80 181 104 Q197 123 189 148 Q180 177 144 184 Q115 191 85 183 Q51 174 41 149 Q34 125 49 105Z" fill="#ee963f"/>
 <path d="M56 91 Q52 72 57 57 Q70 62 82 77 Q68 81 56 91Z M149 77 Q161 62 175 57 Q180 74 175 91 Q163 81 149 77Z" fill="#efab89"/>
 <path d="M100 70 Q104 85 110 88 Q114 85 111 68Z M118 68 Q117 83 122 87 Q128 84 130 70Z" fill="#c9652c"/>
 <path d="M43 114 Q54 112 66 121 Q54 122 41 121Z M42 130 Q53 126 64 134 Q53 138 41 137Z M187 114 Q176 112 164 121 Q176 122 189 121Z M188 130 Q177 126 166 134 Q177 138 189 137Z" fill="#ce6d30"/>
 <path d="M115 136 C102 126 83 133 81 148 C80 162 99 174 115 165 C131 174 150 162 149 148 C147 133 128 126 115 136Z" fill="#ffebc9"/>
 ${eyes}
 <g fill="#e77e62" opacity=".45"><ellipse cx="73" cy="133" rx="8" ry="4"/><ellipse cx="157" cy="133" rx="8" ry="4"/></g>
 <path d="M108 136 Q115 132 122 136 Q121 141 115 144 Q109 141 108 136Z" fill="#b95d51"/>
 <path d="M115 143 L115 148 Q108 156 101 149 M115 148 Q122 156 129 149" fill="none" stroke="#71452e" stroke-width="2.8" stroke-linecap="round"/>
 <g stroke="#b96839" stroke-width="2.5" stroke-linecap="round" opacity=".58"><path d="M76 140 l-8 -2 M76 146 l-7 1 M154 140 l8 -2 M154 146 l7 1"/></g>
 </g></svg>`
}
async function main(){
 fs.writeFileSync(path.join(dir,'cat.svg'),svg())
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'xiaoke-logo-'))
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:240,height:240},deviceScaleFactor:1})
  // The operating system clips this full-bleed square to its own icon shape.
  const desktopIcon = svg().replace(
    '<rect width="240" height="240" rx="55" fill="url(#wallpaper)"/>',
    '<rect width="240" height="240" fill="#b1cdb0"/><rect width="240" height="240" fill="url(#wallpaper)" opacity=".44"/>'
  ).replace('<g transform="rotate', '<g transform="translate(19 17) scale(.85)"><g transform="rotate')
    .replace('</g></svg>', '</g></g></svg>')
    .replace('fill="#ee963f"', 'fill="#ef9c4d" stroke="#9d522c" stroke-width="2.4"')
    .replaceAll('rx="6.5" ry="8" fill="#55382d"', 'rx="7" ry="8.5" fill="#492b22"')
    .replace('stroke="#71452e" stroke-width="2.8"', 'stroke="#633824" stroke-width="3.4"')
  for (const size of [180, 192, 512]) {
   await page.setViewportSize({width:size,height:size})
   await page.setContent('<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>'+desktopIcon)
   await page.screenshot({path:path.join(dir,`home-cat-${size}.png`)})
  }
  await page.setViewportSize({width:240,height:240})
  for(let i=0;i<24;i++){
   await page.setContent('<style>html,body{margin:0;background:#fff8e8}svg{display:block}</style>'+svg(i/24))
   await page.screenshot({path:path.join(tmp,String(i).padStart(2,'0')+'.png')})
  }
  execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','12','-i',path.join(tmp,'%02d.png'),'-filter_complex','[0:v]split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none','-loop','0',path.join(dir,'cat-loading.gif')])
 }finally{await browser.close();fs.rmSync(tmp,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1})
