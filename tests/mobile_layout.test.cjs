const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const read = path => fs.readFileSync(path, "utf8");
const detector = read("public/assets/mobile-detect.js");
const app = read("resources/NolvyaOne.server.html");
const index = read("public/index.php");
const welcome = read("resources/welcome.php");
const login = read("public/login.php");
const register = read("public/register.php");
const appCss = read("public/assets/mobile-layout.css");
const publicCss = read("public/assets/mobile-public.css");

function classify({width, height, touch=false, dpr=1, ua=""}) {
  let mobile=false, viewport="";
  const root = {classList: {add(name) { if(name === "nolvya-handset") mobile=true; }}};
  const context = {
    navigator: {userAgent:ua, maxTouchPoints:touch?5:0},
    document: {
      documentElement: root,
      querySelector(selector) {
        assert.equal(selector,'meta[name="viewport"]');
        return {setAttribute(k,v) { assert.equal(k,"content"); viewport=v; }};
      }
    },
    window: {
      screen: {width,height},
      devicePixelRatio:dpr,
      matchMedia: () => ({matches:touch})
    }
  };
  vm.runInNewContext(detector, context, {timeout:1000});
  assert.match(viewport,/width=device-width/);
  return mobile;
}
assert.equal(classify({width:390,height:844,touch:true,ua:"Mozilla/5.0 Android Mobile"}),true);
assert.equal(classify({width:412,height:915,touch:true,ua:"Mozilla/5.0 X11 Linux desktop-site",dpr:3}),true);
assert.equal(classify({width:980,height:2170,touch:true,ua:"Mozilla/5.0 desktop-site",dpr:3}),true);
assert.equal(classify({width:1920,height:1080,ua:"Mozilla/5.0 Windows"}),false);
assert.equal(classify({width:800,height:600,ua:"Mozilla/5.0 desktop"}),false);
assert(app.indexOf("mobile-detect.js") < app.indexOf("<style>"), "handset detection must happen before app CSS");
assert(app.includes('document.documentElement.classList.contains("nolvya-handset") || innerWidth < 768'));
assert(index.includes('mobile-layout.css?v=20261022'));
for (const source of [welcome,login,register]) {
  assert(source.includes('mobile-detect.js?v=20261022'));
  assert(source.includes('mobile-public.css?v=20261022'));
  assert(source.indexOf("mobile-detect.js") < source.indexOf("<style"));
  assert(source.includes("viewport-fit=cover"));
}
for (const selector of [
  "html.nolvya-handset .sidebar",
  "html.nolvya-handset .bottom-nav",
  "html.nolvya-handset .topbar",
  "html.nolvya-handset main",
  "html.nolvya-handset .world-layout",
  "html.nolvya-handset .modal",
  "html.nolvya-handset .graph-shell",
  "html.nolvya-handset .notes-layout",
  "html.nolvya-handset .bill-card"
]) assert(appCss.includes(selector), selector);
for (const selector of [
  "html.nolvya-handset .site-shell .hero",
  "html.nolvya-handset .site-shell .feature-grid",
  "html.nolvya-handset .auth-card",
  "html.nolvya-handset .site-shell .nav-links"
]) assert(publicCss.includes(selector), selector);
console.log("Mobile layout detection and wiring tests passed.");
