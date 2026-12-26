import {rank,available,count} from './habits.js'
import {post} from './journal.js'

export const release='1.2'
export const menu=[
 {icon:'🍎',name:'苹果',level:1,cost:5,line:'苹果脆脆的，真好吃！'},
 {icon:'🥛',name:'猫咪奶',level:2,cost:8,line:'牛奶真香呀！'},
 {icon:'🍰',name:'小蛋糕',level:3,cost:12,line:'哇，甜甜的小蛋糕！'}
]
export function pantry(s){
 if(!s.book.care){
  s.book.care={freeDate:'',history:{}}
  // Keep previously purchased decorations in storage on the first visit.
  s.equipped=s.equipped.filter(x=>x!=='plant'&&x!=='books')
 }
 return s.book.care
}
export function stock(s,i,date){
 return Math.max(0,Number(s.items[i])||0)+(i===0&&pantry(s).freeDate!==date?1:0)
}
export function restock(s,i,date){
 const food=menu[i]
 if(!food||rank(s)<food.level||!post(s,date,-food.cost,food.name+' × 1','shop'))return false
 s.items[i]=(s.items[i]||0)+1
 return true
}
export function care(s,key,date){
 const state=pantry(s)
 const i=menu.findIndex(f=>f.icon===key)
 if(i>=0){
  if(stock(s,i,date)<1)return false
  if(i===0&&state.freeDate!==date)state.freeDate=date
  else s.items[i]--
 }else if(!['comb','cloth','bath'].includes(key)||!available(s,key))return false
 const d=state.history[date]??={}
 d[key]=(d[key]||0)+1
 return true
}

// Milestone tickets are derived from check-ins. The album is the receipt.
// Undoing and repeating a check-in cannot pay for an extra surprise.
export const surprises=[
 {id:'bear',icon:'🧸',name:'小熊抱抱',move:'挥挥爪'},
 {id:'star',icon:'⭐',name:'流星糖',move:'转圈跳'},
 {id:'song',icon:'🎵',name:'蓝调音符',move:'摇尾舞'},
 {id:'blossom',icon:'🌸',name:'樱花糖',move:'鞠个躬'},
 {id:'ball',icon:'⚽',name:'小旋风',move:'蹦蹦跳'},
 {id:'keys',icon:'🎹',name:'口袋钢琴',move:'弹钢琴'}
]
export const collection=s=>s.book.collection||[]
export const chances=s=>Math.max(0,Math.min(surprises.length,Math.floor(count(s)/5))-collection(s).length)
export function draw(s){
 if(!chances(s))return
 const pool=surprises.filter(x=>!collection(s).includes(x.id))
 const pick=pool[Math.floor(Math.random()*pool.length)]
 s.book.collection??=[]
 s.book.collection.push(pick.id)
 return pick
}
