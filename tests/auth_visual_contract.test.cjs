'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),test=require('node:test');
const read=file=>fs.readFileSync(file,'utf8');
const html=read('resources/auth-layout.php'),css=read('public/assets/auth.css'),js=read('public/assets/auth-cosmos.js');
test('cosmic auth visual retains CSRF, escaping and login/registration controls',()=>{
  for(const item of ['method="post"','name="csrf"','name="email"','name="password"','name="display_name"','autocomplete="email"','autocomplete="name"','data-password-toggle','htmlspecialchars(',"csrf()",'$isRegister'])assert.ok(html.includes(item),item);
  assert.match(html,/assets\/auth-cosmos\.js/);
  assert.match(html,/type="submit"/);
  assert.doesNotMatch(html,/https?:\/\//);
});
test('galaxy honors reduced-motion and preserves user information',()=>{
  assert.match(js,/prefers-reduced-motion/);assert.match(js,/visibilitychange/);
  assert.match(js,/requestAnimationFrame/);assert.match(js,/devicePixelRatio/);
  assert.doesNotMatch(js,/fetch\(|localStorage|document\.cookie|\.submit\(/);
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)/);
  assert.match(css,/@media \(max-width:520px\)/);
});
