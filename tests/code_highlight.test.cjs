'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),{highlight}=require('../public/assets/code-highlight.js');
test('syntax highlighter escapes executable markup and highlights strings and keywords',()=>{
 const html=highlight('const value = "<script>alert(1)</script>"; // comment','javascript');
 assert.ok(html.includes('syntax-keyword'));assert.ok(html.includes('syntax-string'));assert.ok(html.includes('syntax-comment'));assert.ok(!html.includes('<script>'));assert.ok(html.includes('&lt;script&gt;'));
});
test('all source characters survive highlighting',()=>{
 const source='SELECT * FROM users WHERE id = 42;\n# test\n"a\\"b" <>&';
 const html=highlight(source,'sql');
 const decoded=html.replace(/<span class="syntax-\w+">|<\/span>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
 assert.equal(decoded,source);
});
