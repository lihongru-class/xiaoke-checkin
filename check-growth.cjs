const assert=require('node:assert/strict')
function load(name){
 const code=require('esbuild').buildSync({entryPoints:[name],format:'cjs',bundle:true,write:false}).outputFiles[0].text
 const m={exports:{}}
 new Function('module',code)(m)
 return m.exports
}
const {menu,care,pantry,stock,restock}=load('growth.js')
const {shift,initBook,settle,realLimit}=load('journal.js')
const {rank,catalog,habits,purchase,hydrate,extraState}=load('habits.js')
const date='2026-12-26'
function start(){
 const s={coins:35,tickets:0,items:[0,0,0,0,0,0],tasks:habits(),owned:[],equipped:[],confirm:[],days:{},places:{},medals:{},hooks:[]}
 initBook(s,date);pantry(s);return s
}
const s=start(),apple=menu[0].icon
assert.equal(rank(s),1)
assert.equal(stock(s,0,date),1)
assert.equal(restock(s,1,date),false)
assert.equal(care(s,'bath',date),false)
assert.ok(care(s,apple,date))
assert.equal(care(s,apple,date),false)
assert.equal(stock(s,0,shift(date,1)),1)
assert.equal(s.coins,35)
assert.ok(restock(s,0,date));assert.equal(s.coins,30);assert.equal(realLimit(s),0)
assert.ok(care(s,apple,date))
assert.ok(care(s,'comb',date))
assert.equal(rank(s),1)
const buy=id=>purchase(s,catalog.find(c=>c.id===id))
assert.equal(buy('bath'),false)
settle(s,date,[0,1,2,3,4],'quick')
assert.equal(rank(s),2)
assert.ok(buy('bath'));assert.ok(!buy('bath'));assert.ok(care(s,'bath',date))
assert.ok(restock(s,1,date));assert.equal(restock(s,2,date),false)
assert.equal(buy('books'),false)
const saved=hydrate({...start(),days:s.days},JSON.parse(JSON.stringify(extraState(s))))
assert.equal(stock(saved,0,date),0);assert.equal(saved.book.care.history[date].bath,1)
assert.equal(rank(saved),2)
console.log('PASS free serving, stock, care, spending, level gates and persistence')

const {chances,draw,surprises,collection}=load('growth.js')
const {reverse}=load('journal.js')
const a=start()
assert.equal(draw(a),undefined)
settle(a,date,[0,1,2,3],'quick')
assert.equal(chances(a),0)
settle(a,date,[4],'quick')
assert.equal(chances(a),1)
const first=draw(a)
assert.ok(first)
assert.ok(reverse(a,a.book.records.find(r=>r.kind==='task'&&r.slot===4)))
assert.equal(chances(a),0)
settle(a,date,[4],'quick')
assert.equal(draw(a),undefined)
for(let i=1;i<7;i++)settle(a,shift(date,i),[0,1,2,3,4],'batch',true)
assert.equal(chances(a),5)
const coins=a.coins
for(let i=0;i<5;i++)assert.ok(draw(a))
assert.equal(draw(a),undefined)
assert.equal(a.coins,coins)
assert.equal(new Set(collection(a)).size,surprises.length)
const reloaded=hydrate({...start(),days:a.days},JSON.parse(JSON.stringify(extraState(a))))
assert.deepEqual(collection(reloaded),collection(a))
assert.equal(chances(reloaded),0)
assert.ok(purchase(a,catalog.find(c=>c.id==='books')))
assert.equal(rank(a),4)
assert.ok(!a.equipped.includes('books'))
console.log('PASS milestones, undo and repeat, unique collection, save and reload, no star cost')
