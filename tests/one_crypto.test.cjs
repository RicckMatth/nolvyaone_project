const {test}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('../public/assets/one-crypto.js');
test('encrypted backup roundtrip preserves Unicode and is randomized',async()=>{
 const state={name:'Órbita 🌌',tasks:[{id:'a',status:'Done'}]};
 const a=await crypto.encrypt(state,'uma senha muito forte');const b=await crypto.encrypt(state,'uma senha muito forte');
 assert.notEqual(a.ciphertext,b.ciphertext);assert.notEqual(a.salt,b.salt);assert.deepEqual(await crypto.decrypt(a,'uma senha muito forte'),state);
 await assert.rejects(()=>crypto.decrypt(a,'senha incorreta'),/Senha incorreta/);
 const bytes=Buffer.from(a.ciphertext,'base64');bytes[0]^=1;
 await assert.rejects(()=>crypto.decrypt({...a,ciphertext:bytes.toString('base64')},'uma senha muito forte'),/danificado/);
 await assert.rejects(()=>crypto.decrypt({...a,iterations:1},'uma senha muito forte'),/Formato/);
 await assert.rejects(()=>crypto.encrypt(state,'curta'),/12/);
});
