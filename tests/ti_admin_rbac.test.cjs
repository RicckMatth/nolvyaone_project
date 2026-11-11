'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const test=require('node:test');
const vm=require('node:vm');
const js=fs.readFileSync('public/assets/enterprise.js','utf8');
const css=fs.readFileSync('public/assets/enterprise-polish.css','utf8');
const shell=fs.readFileSync('resources/app-shell.html','utf8');
const backend=fs.readFileSync('app/Enterprise.php','utf8');

test('TI Admin is the only privileged frontend role, including settings actions',()=>{
 assert.match(js,/ti_admin:'TI Admin'/);
 assert.match(js,/const manager=\(\)=>data\?\.actor\.role==='ti_admin'&&role\(\)==='ti_admin'/);
 assert.match(js,/const can=\(m,cap='view'\)=>!!\(manager\(\)&&m/);
 assert.match(js,/nv-settings-builder-locked/);
 assert.match(js,/disabled aria-disabled='true'/);
 assert.match(js,/\['ti_admin'\]/);
 assert.match(css,/nv-settings-builder-locked/);
 assert.match(css,/filter:grayscale\(1\)!important/);
 assert.match(css,/pointer-events:none!important/);
});
test('role is checked by server and old module permissions cannot bypass it',()=>{
 assert.match(backend,/role === 'ti_admin'/);
 assert.match(backend,/if \(\$role !== 'ti_admin'\)/);
 assert.match(backend,/'modules'=>\[\]/);
 assert.match(backend,/\$permissions\[\$key\] = \['ti_admin'\]/);
 assert.match(backend,/NOLVYA_TI_ADMIN_EMAIL_SHA256/);
 assert.match(backend,/enterpriseRole\(\$context,enterpriseLoad\(\$pdo,\$context\)\['state'\]\)/);
});
test('asset refresh versions match role-dependent UI changes',()=>{
 assert.match(shell,/enterprise\.js\?v=ti-admin-rbac-20261111/);
 assert.match(shell,/enterprise-polish\.css\?v=ti-admin-rbac-20261111/);
 assert.match(shell,/operations\.js\?v=ti-admin-rbac-20261111/);
 new vm.Script(js);
});
