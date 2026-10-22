const {test} = require('node:test');
const assert = require('node:assert/strict');
const {create} = require('../public/assets/modules/drafts.js');
function storage() { const m = new Map(); return {get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}; }
test('saving one tab cannot erase or replace another tab draft',()=>{
 const s=storage(), a=create(s,'workspace','user','tab-a'), b=create(s,'workspace','user','tab-b');
 a.write({state:{name:'a'},version:1,savedLocallyAt:1});b.write({state:{name:'b'},version:1,savedLocallyAt:2});
 a.clear();assert.equal(a.list().length,1);assert.equal(a.list()[0].state.name,'b');
 assert.equal(create(s,'other','user','x').list().length,0);
 assert.equal(create(s,'workspace','other','x').list().length,0);
});
test('reloading discovers all surviving drafts without altering them',()=>{
 const s=storage();for(const id of ['a','b'])create(s,'w','u',id).write({state:{id},version:2,savedLocallyAt:1});
 assert.equal(create(s,'w','u','new-page').list().length,2);assert.equal(s.length,2);
});
