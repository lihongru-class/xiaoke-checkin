import icons from './icons.json'
const images=new Map()
export function picture(key){
 if(!icons[key])return
 if(!images.has(key)){const img=new Image();img.src=icons[key];images.set(key,img)}
 return images.get(key)
}
export function iconHTML(key){
 return icons[key]?'<img class="figurine" draggable="false" alt="" src="'+icons[key]+'">':''
}
const imageKeys=Object.keys(icons).filter(key=>Array.from(key).length===1||key==='🎟️')
const tokens=new RegExp('('+imageKeys.join('|')+'|🎁|🐱|▶️?|⏸)\\uFE0F?','gu')
export function decorate(root){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
 const nodes=[]
 while(walker.nextNode())nodes.push(walker.currentNode)
 for(const node of nodes){
  if(node.parentElement.closest('svg,option,textarea'))continue
  const frag=document.createDocumentFragment()
  let offset=0
  for(const m of node.nodeValue.matchAll(tokens)){
   let key=m[1]
   const mark=document.createElement('span')
   if(key.startsWith('▶')||key==='⏸'){mark.className=key==='⏸'?'pause-mark':'play-mark'}
   else mark.innerHTML=iconHTML(key==='🎁'?'machine':key==='🐱'?'cat':key)
   frag.append(node.nodeValue.slice(offset,m.index),mark)
   offset=m.index+m[0].length
  }
  if(offset){frag.append(node.nodeValue.slice(offset));node.replaceWith(frag)}
 }
}
