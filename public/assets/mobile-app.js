/* One Mobile runtime: the installed PWA gets an app shell without changing routes or data. */
(function () {
  "use strict";
  var root = document.documentElement;
  if (!root.classList.contains("nolvya-app-mode")) return;

  function closeMenu() {
    document.body.classList.remove("app-menu-open");
    var toggle = document.querySelector("[data-action=\"app-menu\"]");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }
  function openMenu() {
    document.body.classList.add("app-menu-open");
    var toggle = document.querySelector("[data-action=\"app-menu\"]");
    if (toggle) toggle.setAttribute("aria-expanded", "true");
  }
  function mount() {
    var topbar = document.querySelector(".topbar");
    var firstRow = topbar && topbar.querySelector(".row");
    var sidebar = document.getElementById("sidebar");
    if (!topbar || !firstRow || !sidebar || document.querySelector("[data-action=\"app-menu\"]")) return;

    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "app-menu-toggle";
    toggle.dataset.action = "app-menu";
    toggle.setAttribute("aria-label", "Abrir menu do aplicativo");
    toggle.setAttribute("aria-controls", "sidebar");
    toggle.setAttribute("aria-expanded", "false");
    toggle.innerHTML = '<span aria-hidden="true">☰</span>';
    firstRow.insertBefore(toggle, firstRow.firstChild);

    var backdrop = document.createElement("button");
    backdrop.type = "button";
    backdrop.className = "app-drawer-backdrop";
    backdrop.setAttribute("aria-label", "Fechar menu");
    document.body.appendChild(backdrop);

    toggle.addEventListener("click", function () {
      if (document.body.classList.contains("app-menu-open")) closeMenu();
      else openMenu();
    });
    backdrop.addEventListener("click", closeMenu);
    sidebar.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeMenu();
    });

    // The app shell hides the compact topbar form; keep logout visible in the drawer.
    var topbarLogout = topbar.querySelector('form[action="/logout.php"]');
    if (topbarLogout && !sidebar.querySelector("[data-app-logout]")) {
      var drawerLogout = topbarLogout.cloneNode(true);
      drawerLogout.setAttribute("data-app-logout", "true");
      var drawerButton = drawerLogout.querySelector("button");
      if (drawerButton) {
        drawerButton.className = "sidebar-logout";
        drawerButton.textContent = "Sair da conta";
        drawerButton.title = "Encerrar sessão";
        drawerButton.setAttribute("aria-label", "Sair da conta");
      }
      sidebar.appendChild(drawerLogout);
    }
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMenu();
    });
    window.addEventListener("hashchange", function () {
      closeMenu();
      var main = document.getElementById("main");
      if (main) {
        main.classList.remove("app-route-enter");
        void main.offsetWidth;
        main.classList.add("app-route-enter");
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, {once:true});
  else mount();
})();