import {rank,count,levels} from './habits.js'
import {post} from './journal.js'

export const release='2.0'
export const rooms={
 feed:{level:2,name:'小冰箱',icon:'fridge',gift:'送苹果和猫咪奶，随时都能喂'},
 surprise:{level:3,name:'扭蛋机',icon:'machine',gift:'送 5 张扭蛋券'},
 library:{level:4,name:'绘本书柜',icon:'📖',gift:'送《小橘的甜牙齿》'},
 tent:{level:6,name:'神秘帐篷',icon:'blue',gift:'蓝猫小蓝来做伴'}
}
export const menu=[
 {icon:'🍎',name:'苹果',cost:0,line:'苹果脆脆的，真好吃！'},
 {icon:'🥛',name:'猫咪奶',cost:0,line:'牛奶真香呀！'},
 {icon:'🍰',name:'小蛋糕',cost:8,line:'哇，甜甜的小蛋糕！'}
]
export const needed=(s,key)=>Math.max(0,levels[rooms[key].level-1]-count(s))
export const unlocked=(s,key)=>!!rooms[key]&&(s.book.study?.open.includes(key)||rank(s)>=rooms[key].level)
export const blue=s=>s.book.study?.cat==='blue'&&unlocked(s,'tent')

// Keep one set of permanent entitlements in the same snapshot as the ledger.
// A correction can change progress but never reissues a welcome gift.
export function study(s,date){
 const b=s.book
 if(!b.study){
  const past=b.records.filter(r=>r.kind==='shop')
  const cake=s.items[2]>0||past.some(r=>r.note.startsWith('小蛋糕'))||
   Object.values(b.care?.history||{}).some(d=>d['🍰'])
  const open=[]
  if(b.care||s.items.slice(0,3).some(x=>x>0)||cake)open.push('feed')
  if(b.collection?.length||b.care&&rank(s)>=2)open.push('surprise')
  b.study={cat:'orange',open,cake:!!cake,tickets:0,page:0}
  if(s.owned.includes('bath')){
   const receipt=past.find(r=>r.note==='泡泡浴')
   if(receipt&&receipt.delta<0){
    const refund=post(s,date,-receipt.delta,'泡泡浴下架退回','refund',{receipt:receipt.id})
    if(refund)b.opening+=receipt.used||0
   }
   s.owned=s.owned.filter(id=>id!=='bath')
  }
  if(!b.care)s.equipped=s.equipped.filter(id=>!['books','plant'].includes(id))
 }
 const home=b.study,n=count(s)
 for(const key of Object.keys(rooms)){
  if(n>=levels[rooms[key].level-1]&&!home.open.includes(key))home.open.push(key)
 }
 if(home.open.includes('surprise')){
  const bonus=n>=levels[rooms.surprise.level-1]+5?1:0
  home.tickets=Math.max(home.tickets,5+bonus,collection(s).length)
 }
 return home
}
export function hasFood(s,i){
 return !!menu[i]&&unlocked(s,'feed')&&(!menu[i].cost||s.book.study.cake)
}
export function buyFood(s,i,date){
 const food=menu[i]
 if(!food?.cost||!unlocked(s,'feed')||hasFood(s,i))return false
 if(!post(s,date,-food.cost,food.name+'（永久）','shop'))return false
 s.book.study.cake=true
 return true
}
export function feed(s,i,date){
 if(!hasFood(s,i))return false
 const history=(s.book.care??={history:{}}).history
 const d=history[date]??={}
 d[menu[i].icon]=(d[menu[i].icon]||0)+1
 return true
}
export function chooseCat(s,cat){
 if(cat!=='orange'&&!(cat==='blue'&&unlocked(s,'tent')))return false
 s.book.study.cat=cat
 return true
}

export const surprises=[
 {id:'bear',icon:'🧸',name:'小熊抱抱',move:'挥挥爪'},
 {id:'star',icon:'⭐',name:'流星糖',move:'转圈跳'},
 {id:'song',icon:'🎵',name:'蓝调音符',move:'摇尾舞'},
 {id:'blossom',icon:'🌸',name:'樱花糖',move:'鞠个躬'},
 {id:'ball',icon:'⚽',name:'小旋风',move:'蹦蹦跳'},
 {id:'keys',icon:'🎹',name:'口袋钢琴',move:'弹钢琴'}
]
export const collection=s=>s.book.collection||[]
export const chances=s=>unlocked(s,'surprise')?Math.max(0,Math.min(surprises.length,s.book.study.tickets)-collection(s).length):0
export function draw(s){
 if(!chances(s))return
 const pool=surprises.filter(x=>!collection(s).includes(x.id))
 const pick=pool[Math.floor(Math.random()*pool.length)]
 s.book.collection??=[]
 s.book.collection.push(pick.id)
 return pick
}
