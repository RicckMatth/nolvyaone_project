'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
test('enterprise loads without changing the document payload contract',()=>{
 const source=fs.readFileSync('public/assets/app.js','utf8');
 assert.ok(source.includes('window.NolvyaBridge=Object.freeze'));
 assert.ok(source.includes("new Event('nolvya:render')"));
 assert.ok(source.includes("new Event('nolvya:settings')"));
 const shell=fs.readFileSync('resources/app-shell.html','utf8');
 assert.ok(shell.indexOf('/assets/app.js?')<shell.indexOf('/assets/enterprise.js?'));
 new vm.Script(fs.readFileSync('public/assets/enterprise.js','utf8'));
});
test('bootstrap stays inert without the legacy app bridge',()=>{
 const sandbox={window:{}};vm.runInNewContext(fs.readFileSync('public/assets/enterprise.js','utf8'),sandbox);
 assert.equal(sandbox.window.NoviaState,undefined);
});
