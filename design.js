import rough from 'roughjs'
import {teal,sand,amber,tomato} from '@radix-ui/colors'
import font from '@fontsource/nunito/files/nunito-latin-900-normal.woff2'
import css from './theme.css'
let style=document.createElement('style')
style.textContent='@font-face{font-family:Nunito;src:url('+font+');font-weight:100 1000}:root{--ink:'+sand.sand12+';--accent:'+teal.teal10+';--deep:'+teal.teal11+';--cream:'+amber.amber2+';--gold:'+amber.amber9+';--alert:'+tomato.tomato9+'}'+css
document.body.append(style)
const path=(d,c='none')=>'<path d="'+d+'" fill="'+c+'"/>'
const circ=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const star=path('M30 5 Q33 4 38 20 L54 22 Q57 24 44 36 L46 52 Q45 55 30 46 L15 53 Q12 53 16 36 L5 25 Q3 21 22 20Z','#ffcf49')+path('M24 27l-7 1','none')
const face=circ(21,31,1.5,'#613d30')+circ(39,31,1.5,'#613d30')+path('M25 36q5 5 10 0')
const icons={
cat:path('M7 24Q4 -3 22 14Q30 11 38 14Q56 -3 53 24C65 64 -5 64 7 24Z','#ffae5e')+path('M25 14l1 6m5 -7v8m5 -7l-1 5')+face+path('M9 36h5m32 0h5'),
feed:path('M30 20Q31 11 24 6')+path('M31 16Q47 17 48 5Q33 3 31 16Z','#8cc873')+path('M30 21C-4 5 6 63 30 53C54 63 64 5 30 21Z','#ff7964')+face+'<path d="M15 30q0-4 4-5" stroke="white"/>',
care:circ(18,17,9,'#aff0ff')+circ(35,13,6,'#aff0ff')+circ(47,24,7,'#aff0ff')+path('M8 36Q7 27 16 26L40 21Q51 20 52 31L54 39Q55 47 46 49L19 54Q9 55 8 36Z','#f5a4b6')+path('M10 39Q11 45 20 44L47 38Q53 37 52 31')+path('M26 30q-9-4-4 3l7 4 5-6q1-7-8-1Z','white'),
store:path('M10 24H50V53H10Z','#ffdd99')+path('M24 53V40Q31 32 37 40V53Z','#ab7260')+path('M6 22L13 8H47L54 22V26Q48 35 42 26Q36 35 30 26Q24 35 18 26Q12 35 6 26Z','#ff907a')+path('M18 26L22 8H30V26Q24 35 18 26M42 26L38 8H46L54 22V26Q48 35 42 26','#fff9e3'),
draw:circ(30,22,19,'#c5eff7')+circ(22,22,7,'#ffa899')+circ(37,18,7,'#ffd269')+circ(33,30,7,'#9ec48a')+path('M13 35H47L52 53H8Z','#ff8168')+circ(30,44,7,'#ffd667')+path('M26 47l8-6'),
tasks:star+face,
sound:path('M7 24H17L31 12V48L17 36H7Z','#ffc667')+path('M39 21q8 9 0 18M46 14q14 16 0 32'),
mute:path('M7 24H17L31 12V48L17 36H7Z','#ccc')+path('M39 24l12 12M51 24L39 36'),
moon:path('M42 43A22 22 0 0 1 24 8C3 13 4 44 25 51Q38 54 49 41Q46 43 42 43Z','#ffcf63')+path('M44 10v12m-6-6h12', 'none'),
sun:circ(30,30,12,'#ffc95e')+path('M30 5v7m0 36v7M5 30h7m36 0h7M12 12l5 5m26 26l5 5m0-36l-5 5M17 43l-5 5'),
parent:path('M24 6H36L38 12L44 15L50 14L56 24L51 30L56 36L50 46L44 45L38 48L36 54H24L22 48L16 45L10 46L4 36L9 30L4 24L10 14L16 15L22 12Z','#a3d8cb')+circ(30,30,9,'white'),
paw:path('M14 41Q30 9 46 41Q50 54 30 49Q10 54 14 41Z','#fff4dc')+[ [10,26],[22,14],[38,14],[50,26] ].map(([x,y])=>circ(x,y,5,'#fff4dc')).join('')
}
export function art(id){return '<svg aria-hidden="true" viewBox="0 0 60 60" stroke="#643f32" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+(['parent','sound','mute'].includes(id)?4:3)+'">'+icons[id]+'</svg>'}
for(let el of document.querySelectorAll('nav button i'))el.innerHTML=art(el.parentElement.dataset.a)
document.querySelector('[data-a=parent]').innerHTML=art('parent')
export function sparks(box){
let svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
svg.setAttribute('viewBox','0 0 360 330');svg.classList.add('spark')
let pen=rough.svg(svg)
for(let [x,y,r] of [[51,157,14],[278,48,17],[87,40,9],[313,210,9],[64,274,12]]){
svg.append(pen.polygon([[x,y-r*1.5],[x+r*.35,y-r*.3],[x+r,y],[x+r*.35,y+r*.3],[x,y+r*1.5],[x-r*.35,y+r*.3],[x-r,y],[x-r*.35,y-r*.3]],{seed:x,stroke:'#fffefa',strokeWidth:2,fill:'#ffc050',fillStyle:'solid',roughness:.65}))
}
box.prepend(svg)
}
