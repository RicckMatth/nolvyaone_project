/* Detect a physical handset even when a mobile browser requests a desktop-width
 * layout viewport. This is presentation-only: no data, permissions or routes change.
 * CSS @media queries remain the primary responsive path on normal browsers.
 */
(function () {
  "use strict";
  var ua = navigator.userAgent || "";
  var viewport = document.querySelector('meta[name="viewport"]');
  if (viewport) viewport.setAttribute("content", "width=device-width, initial-scale=1, viewport-fit=cover");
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
    document.documentElement.classList.add("nolvya-handset");
    /*
     * Android's "desktop site" can report a 980px layout viewport on a
     * 360–420px handset. The existing single-column styles still work, but
     * every button, icon and character is physically shrunk. Apply a bounded
     * CSS zoom only in that situation; never upscale normal mobile viewports.
     * This is deliberately modest (not 980/360) to retain room for content.
     */
    var root = document.documentElement;
    function fitHandset() {
      var virtualWidth = window.innerWidth || root.clientWidth || 0;
      var narrowPortrait = phoneAgent || phoneScreen || tallTouchScreen;
      var desktopViewport = narrowPortrait && virtualWidth >= 740;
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
