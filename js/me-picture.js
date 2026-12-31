/* Bahjawi Live - Me section entry (preview): tapping a first-screen row
   enters that section on its own (back bar + only its card(s) visible),
   instead of revealing a card below the fold on the same page.
   Cards are painted by their own scripts while hidden, so entering only
   unhides + scopes visibility. No data/logic change. */
(function () {
  function $(id) { return document.getElementById(id); }
  function reveal(id) { var el = $(id); if (el) el.hidden = false; }
  /* Account-chip fallback: reveal below + scroll (kept for the ID tap). */
  function showBelow(id) {
    reveal(id);
    var el = $(id);
    if (!el) return;
    var vMe = $("vMe");
    if (vMe) vMe.style.paddingBottom = Math.ceil(window.innerHeight * 0.95) + "px";
    setTimeout(function () {
      try { el.scrollIntoView({ behavior: "smooth", block: "start" }); }
      catch (e) { el.scrollIntoView(); }
    }, 40);
  }
  var enteredState = null;
  function ensureBackBar() {
    var v = $("vMe");
    if (!v || $("meSectionBack")) return;
    var bar = document.createElement("div");
    bar.id = "meSectionBack";
    bar.innerHTML = '<button type="button" id="meSectionBackBtn">\u2192 \u0631\u062c\u0648\u0639</button>';
    v.insertBefore(bar, v.firstChild);
    var btn = $("meSectionBackBtn");
    if (btn) btn.addEventListener("click", function () { exitSection(false); });
  }
  function exitSection(noScroll) {
    var vMe = $("vMe");
    if (!vMe) return;
    (enteredState || []).forEach(function (s) {
      s.el.classList.remove("meEnteredTarget");
      if (s.wasHidden) s.el.hidden = true;
    });
    enteredState = null;
    vMe.classList.remove("meEntered");
    if (!noScroll) {
      setTimeout(function () {
        var p = $("mePagesCard");
        if (p) { try { p.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {} }
      }, 40);
    }
  }
  function enterSection(ids) {
    var vMe = $("vMe");
    if (!vMe) return;
    ensureBackBar();
    if (enteredState) exitSection(true);
    enteredState = [];
    ids.forEach(function (id) {
      var el = $(id);
      if (!el) return;
      enteredState.push({ el: el, wasHidden: !!el.hidden });
      el.hidden = false;
      el.classList.add("meEnteredTarget");
    });
    if (!enteredState.length) { enteredState = null; return; }
    vMe.classList.add("meEntered");
    setTimeout(function () {
      var b = $("meSectionBack");
      try { if (b) b.scrollIntoView({ behavior: "smooth", block: "start" }); }
      catch (e) { window.scrollTo(0, 0); }
    }, 40);
  }
  function go(id) { enterSection([id].concat(COMPANIONS[id] || [])); }
  /* 31 Dec correction: the points/level section is entered ONLY by its own
     named row («النقاط والمستوى») under the Admin row (href=#meLevelSection).
     Admin no longer companions it — tapping الإدارة must not show it. */
  var COMPANIONS = { meWalletCard: ["meGemsCard", "bhAuthSlot", "meDailyCard"] };
  function revealWhenReady(id, tries) {
    if ($(id)) { go(id); return; }
    if (tries > 0) setTimeout(function () { revealWhenReady(id, tries - 1); }, 120);
  }
  function init() {
    ensureBackBar();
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
        go(id);
      });
    }
    var cpCard = $("cpSpaceCard");
    if (cpCard && !cpCard._picBound) {
      cpCard._picBound = true;
      cpCard.addEventListener("click", function (ev) {
        var t = ev.target;
        var a = t && t.closest ? t.closest('a[href^="#"]') : null;
        if (!a) return;
        var id = a.getAttribute("href").slice(1);
        if (id && $(id)) { ev.preventDefault(); go(id); }
      });
    }
    var mid = $("meId");
    if (mid && !mid._picBound) {
      mid._picBound = true;
      mid.setAttribute("title", "عرض بطاقة الحساب");
      mid.addEventListener("click", function () { go("bhAuthSlot"); });
    }
  }
  window.BahjawiMePicture = { reveal: reveal, go: go, exitSection: exitSection };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  setTimeout(init, 300);
})();
