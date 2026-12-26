import {rank,available} from './habits.js'
import {post} from './journal.js'

export const release='1.1'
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
