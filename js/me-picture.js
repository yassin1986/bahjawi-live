/* Bahjawi Live - Me picture reveal (preview): first-screen rows reveal their
   real cards below the fold. Cards are painted by their own scripts while
   hidden, so revealing only unhides + scrolls. No data/logic change. */
(function () {
  function $(id) { return document.getElementById(id); }
  function reveal(id) { var el = $(id); if (el) el.hidden = false; }
  function go(id) {
    reveal(id);
    var el = $(id);
    if (!el) return;
    setTimeout(function () {
      try { el.scrollIntoView({ behavior: "smooth", block: "start" }); }
      catch (e) { el.scrollIntoView(); }
    }, 40);
  }
  var COMPANIONS = { meWalletCard: ["meGemsCard", "bhAuthSlot", "meDailyCard"], adminCard: ["meLevelSection"] };
  function init() {
    var bar = $("meCpBar");
    if (bar && !bar._picBound) {
      bar._picBound = true;
      bar.addEventListener("click", function (ev) { ev.preventDefault(); go("cpSpaceCard"); });
    }
    var pages = $("mePagesCard");
    if (pages && !pages._picBound) {
      pages._picBound = true;
      pages.addEventListener("click", function (ev) {
        var t = ev.target;
        var a = t && t.closest ? t.closest('a[href^="#"]') : null;
        if (!a) return;
        var id = a.getAttribute("href").slice(1);
        if (!id || !$(id)) return;
        ev.preventDefault();
        (COMPANIONS[id] || []).forEach(reveal);
        go(id);
      });
    }
    var mid = $("meId");
    if (mid && !mid._picBound) {
      mid._picBound = true;
      mid.setAttribute("title", "عرض بطاقة الحساب");
      mid.addEventListener("click", function () { go("bhAuthSlot"); });
    }
  }
  window.BahjawiMePicture = { reveal: reveal, go: go };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  setTimeout(init, 300);
})();
