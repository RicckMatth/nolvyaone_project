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

function classify({width, height, viewportWidth=width, viewportHeight=height,
                   touch=false, dpr=1, ua=""}) {
  const state = {mobile:false, zoom:1, mode:false, height:"", viewport:"", resize:null};
  const props = {};
  const root = {
    clientWidth:viewportWidth,
    style:{setProperty(k,v){props[k]=v;}},
    dataset:{},
    classList:{
      add(name){if(name==="nolvya-handset")state.mobile=true;},
      toggle(name,active){if(name==="nolvya-desktop-viewport")state.mode=active;}
    }
  };
  const win = {
    screen:{width,height}, innerWidth:viewportWidth, innerHeight:viewportHeight,
    devicePixelRatio:dpr, matchMedia:()=>({matches:touch}),
    addEventListener(name,fn){if(name==="resize")state.resize=fn;}
  };
  const ctx = {
    navigator:{userAgent:ua, maxTouchPoints:touch?5:0},
    document:{
      documentElement:root,
      querySelector(name){
        assert.equal(name,'meta[name="viewport"]');
        return {setAttribute(k,v){assert.equal(k,"content");state.viewport=v;}};
      }
    },
    window:win
  };
  vm.runInNewContext(detector,ctx,{timeout:1000});
  state.zoom=Number(props["--nolvya-handset-zoom"]||1);
  state.height=props["--nolvya-handset-height"]||"";
  state.root=root;
  state.win=win;
  return state;
}
const standard = classify({width:390,height:844,touch:true,dpr:3,
  ua:"Mozilla/5.0 (Linux; Android 17; Phone) Chrome/140 Mobile Safari/537.36"});
assert.equal(standard.mobile,true);
assert.equal(standard.zoom,1, "ordinary mobile must not be enlarged");
assert.equal(standard.mode,false);
assert.match(standard.viewport,/width=device-width/);
const desktopRequested = classify({width:390,height:844,viewportWidth:980,
  viewportHeight:1840,touch:true,dpr:3,ua:"Mozilla/5.0 X11 Linux desktop-site"});
assert.equal(desktopRequested.mobile,true);
assert(desktopRequested.zoom >= 1.5 && desktopRequested.zoom <= 1.85);
assert.equal(desktopRequested.mode,true);
assert(Number.parseFloat(desktopRequested.height) >= 400);
desktopRequested.win.innerWidth = 412;
desktopRequested.resize();
assert.equal(desktopRequested.root.dataset.mobileScale,"1",
  "resize back to native viewport must cancel forced zoom");
const desktopSpoof = classify({width:980,height:2170,viewportWidth:980,
  touch:true,dpr:3,ua:"Mozilla/5.0 X11 Linux desktop-site"});
assert(desktopSpoof.zoom >= 1.5,"tall touch desktop UA must still be corrected");
const normalDesktop = classify({width:1920,height:1080,ua:"Mozilla/5.0 Windows"});
assert.equal(normalDesktop.mobile,false);
assert.equal(normalDesktop.zoom,1);
const touchLaptop = classify({width:1366,height:768,viewportWidth:1366,
  touch:true,dpr:1,ua:"Mozilla/5.0 Windows desktop"});
assert.equal(touchLaptop.mobile,false, "touchscreen desktop must keep desktop layout");
assert(app.indexOf("mobile-detect.js") < app.indexOf("<style>"), "handset detection must happen before app CSS");
assert(app.includes('document.documentElement.classList.contains("nolvya-handset") || innerWidth < 768'));
assert(index.includes('mobile-layout.css?v=20261108-mobile-clean') || index.includes('mobile-layout.css?v=20261022-b'));
assert(index.includes('mobile-app.css?v=20261108-one-mobile'));
assert(index.includes('mobile-app.js?v=20261108-one-mobile'));
assert(detector.includes('display-mode: standalone'));
assert(detector.includes('nolvya-app-mode'));
assert(app.includes('pathname === "/logout.php"'));
assert(index.includes('serverLogoutCsrf'));
assert(index.includes("$bootstrap['csrf']"));
for (const source of [welcome,login,register]) {
  assert(source.includes('mobile-detect.js?v=20261022-b'));
  assert(source.includes('mobile-public.css?v=20261022-b'));
  assert(source.indexOf("mobile-detect.js") < source.indexOf("<style"));
  assert(source.includes("viewport-fit=cover"));
}
for (const selector of [
  "html.nolvya-handset .sidebar",
  "html.nolvya-handset .bottom-nav",
  "html.nolvya-handset .topbar",
  "html.nolvya-handset main",
  ".world-layout",
  "html.nolvya-handset .modal",
  "html.nolvya-handset .graph-shell",
  ".notes-layout",
  "html.nolvya-handset .bill-card"
]) assert(appCss.includes(selector), selector);
for (const selector of [
  "html.nolvya-handset .site-shell .hero",
  "html.nolvya-handset .site-shell .feature-grid",
  "html.nolvya-handset .auth-card",
  "html.nolvya-handset .site-shell .nav-links"
]) assert(publicCss.includes(selector), selector);

assert(appCss.includes("zoom: var(--nolvya-handset-zoom, 1)"));
assert(publicCss.includes("zoom: var(--nolvya-handset-zoom, 1)"));
assert(appCss.includes("html.nolvya-handset .home-signals"));
assert(appCss.includes("flex-direction: column"));
assert(appCss.includes("html.nolvya-handset .bottom-nav .icon"));
assert(appCss.includes("min-height: 44px"));
assert(app.includes("Math.max(420, Math.min(600, shell.clientHeight))"));
console.log("Mobile layout detection and wiring tests passed.");
