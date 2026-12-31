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
    /* Cards near the end of Me cannot scroll to the top: the document is
       too short below them (max scroll). Add bottom room first so the
       revealed card can actually reach the top like entering its page. */
    var vMe = $("vMe");
    if (vMe) vMe.style.paddingBottom = Math.ceil(window.innerHeight * 0.95) + "px";
    setTimeout(function () {
      try { el.scrollIntoView({ behavior: "smooth", block: "start" }); }
      catch (e) { el.scrollIntoView(); }
    }, 40);
  }
  /* 31 Dec correction: the points/level section is revealed ONLY by its own
     named row («النقاط والمستوى») under the Admin row (href=#meLevelSection).
     Admin no longer companions it — tapping الإدارة must not show it. */
  var COMPANIONS = { meWalletCard: ["meGemsCard", "bhAuthSlot", "meDailyCard"] };
  function revealWhenReady(id, tries) {
    if ($(id)) { go(id); return; }
    if (tries > 0) setTimeout(function () { revealWhenReady(id, tries - 1); }, 120);
  }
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
        if (!id) return;
        if (id === "meLevelSection") { ev.preventDefault(); revealWhenReady(id, 20); return; }
        if (!$(id)) return;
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
