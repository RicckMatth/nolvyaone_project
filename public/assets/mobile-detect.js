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
  var phoneAgent = /iPhone|iPod|Android[^;]*Mobile|Mobile[^;]*Android/i.test(ua);
  var phoneScreen = touch && shortest <= 820;
  var tallTouchScreen = touch && shortest <= 1100 && longest > shortest * 1.8 &&
    window.devicePixelRatio >= 1.3;
  if (phoneAgent || phoneScreen || tallTouchScreen) {
    document.documentElement.classList.add("nolvya-handset");
  }
})();
