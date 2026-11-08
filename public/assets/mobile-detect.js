/* Detect a physical handset and the installed PWA presentation mode.
 * This is presentation-only: routes, data, permissions and authentication do not change.
 */
(function () {
  "use strict";
  var ua = navigator.userAgent || "";
  var viewport = document.querySelector('meta[name="viewport"]');
  if (viewport) viewport.setAttribute("content", "width=device-width, initial-scale=1, viewport-fit=cover");

  var standalone = !!(
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    navigator.standalone === true ||
    (document.referrer || "").indexOf("android-app://") === 0
  );
  var root = document.documentElement;
  if (standalone) {
    root.classList.add("nolvya-app-mode");
    root.dataset.presentation = "app";
  } else {
    root.classList.add("nolvya-web-mode");
    root.dataset.presentation = "web";
  }

  var shortest = Math.min(window.screen.width || 10000, window.screen.height || 10000);
  var longest = Math.max(window.screen.width || 0, window.screen.height || 0);
  var touch = (navigator.maxTouchPoints || 0) > 0 ||
    (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  var phoneAgent = /iPhone|iPod|Android.*Mobile|Mobile.*Android/i.test(ua);
  var phoneScreen = touch && shortest <= 820 &&
    (phoneAgent || window.devicePixelRatio >= 1.5 || longest > shortest * 1.85);
  var tallTouchScreen = touch && shortest <= 1100 && longest > shortest * 1.8 &&
    window.devicePixelRatio >= 1.3;

  if (phoneAgent || phoneScreen || tallTouchScreen) {
    root.classList.add("nolvya-handset");
    /*
     * Android's "desktop site" can report a 980px layout viewport on a
     * 360–420px handset. The existing single-column styles still work, but
     * every button, icon and character is physically shrunk. Apply a bounded
     * CSS zoom only in that situation; never upscale normal mobile viewports.
     */
    function fitHandset() {
      var virtualWidth = window.innerWidth || root.clientWidth || 0;
      var desktopViewport = virtualWidth >= 740;
      var scale = desktopViewport
        ? Math.max(1, Math.min(1.85, Math.round(virtualWidth / 590 * 100) / 100))
        : 1;
      root.style.setProperty("--nolvya-handset-zoom", String(scale));
      root.style.setProperty("--nolvya-handset-height", (Math.max(400, window.innerHeight || 900) / scale).toFixed(1) + "px");
      root.classList.toggle("nolvya-desktop-viewport", scale > 1);
      root.dataset.mobileScale = String(scale);
    }
    fitHandset();
    window.addEventListener("resize", fitHandset, {passive:true});
    window.addEventListener("orientationchange", fitHandset, {passive:true});
  }
})();