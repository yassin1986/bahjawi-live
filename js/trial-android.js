"use strict";
/* ============================================================
   BAHJAWI LIVE — Trial APK: Android back button bridge
   ------------------------------------------------------------
   MainActivity (Android) كيعيط لـ window.__BH_trial_back__()
   عندما المستخدم كيضغط زر الرجوع الخاص بـ النظام:
   1) كيسد الكيبورد إلا كان محلول
   2) كيسد النوافذ/الـsheets المفتوحة (مقعد، هدايا، ألعاب،
      كازينو الغرفة، ألعاب فردية، معلومات، إعادة تسمية)
   3) فشاشة اللعبة كيستعمل زر الرجوع الأصلي الخاص بـ الموقع
   4) في الغرفة كيستعمل زر الخروج الأصلي (bye + goHome)
   5) فالصفحات الأخرى يرجع للرئيسية
   6) فالرئيسية يرجع false والأندرويد كيخرج من التطبيق
   دون حتى تغيير فمنطق الصوت/LiveKit.
   ============================================================ */
(function () {
  function vis(id) {
    var el = document.getElementById(id);
    return !!(el && !el.hidden);
  }
  function hide(id) {
    var el = document.getElementById(id);
    if (el) el.hidden = true;
  }
  function clickId(id) {
    var el = document.getElementById(id);
    if (el) { el.click(); return true; }
    return false;
  }

  window.__BH_trial_back__ = function () {
    try {
      var ae = document.activeElement;
      if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA") && typeof ae.blur === "function") {
        ae.blur();
        return true;
      }
      if (vis("seatSheet")) {
        if (typeof window.closeSeatSheet === "function") window.closeSeatSheet();
        else hide("seatSheet");
        return true;
      }
      if (vis("soloOverlay")) {
        if (!clickId("soloBack")) {
          hide("soloOverlay");
          document.body.classList.remove("soloOpen");
        }
        return true;
      }
      if (vis("roomCasinoOverlay")) {
        if (typeof window.closeRoomCasino === "function") window.closeRoomCasino();
        else if (!clickId("roomCasinoBack")) {
          hide("roomCasinoOverlay");
          document.body.classList.remove("rcOpen");
        }
        return true;
      }
      if (vis("giftSheet")) { hide("giftSheet"); return true; }
      if (vis("gamesSheet")) { hide("gamesSheet"); return true; }
      if (vis("infoSheet")) {
        if (!clickId("sheetClose")) hide("infoSheet");
        return true;
      }
      var sh = document.querySelector(".sheet:not([hidden])");
      if (sh) { sh.hidden = true; return true; }
      if (vis("renRow")) { hide("renRow"); return true; }

      if (vis("vGame")) { return clickId("backBtn"); }
      if (vis("vRoom")) { return clickId("leaveBtn"); }

      var screen = null;
      try { screen = (typeof window.app === "object" && window.app) ? window.app.screen : null; } catch (e) {}
      if (screen === "home" || vis("vHome")) return false;
      if (typeof window.goTab === "function") { window.goTab("home"); return true; }
      var homeBtn = document.querySelector('[data-tab="home"]');
      if (homeBtn) { homeBtn.click(); return true; }
      return false;
    } catch (e) {
      return false;
    }
  };

  /* Trial room display fit (trial-room.css): while the soft keyboard is
     open, shrink --bh-vvh to the visual viewport height and mark
     body.kbOpen via chat focus so the room compresses above the
     keyboard. Display-only; the back-button logic above is unchanged. */
  function bhFitViewport() {
    var vv = window.visualViewport;
    var root = document.documentElement;
    if (!vv || !root) return;
    var h = Math.round(vv.height);
    if (h > 0 && h < window.innerHeight - 80) {
      root.style.setProperty("--bh-vvh", h + "px");
    } else {
      root.style.removeProperty("--bh-vvh");
    }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", bhFitViewport);
    window.visualViewport.addEventListener("scroll", bhFitViewport);
  }
  window.addEventListener("resize", bhFitViewport);
  document.addEventListener("focusin", function (e) {
    if (e.target && e.target.id === "chatInput") document.body.classList.add("kbOpen");
  });
  document.addEventListener("focusout", function (e) {
    if (e.target && e.target.id === "chatInput") document.body.classList.remove("kbOpen");
  });
  /* Room game picker (trial-room.css v3): after a group game is picked in
     the games sheet, raise the slim host start bar (body.gamePicked);
     reopening the games sheet or starting/resuming clears it. Display
     only; no game, mic or audio logic is touched. */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || typeof t.closest !== "function") return;
    if (t.closest("#gameToggle")) document.body.classList.remove("gamePicked");
    else if (t.closest("[data-gamespick]")) document.body.classList.add("gamePicked");
    else if (t.closest("#startBtn,#resumeBtn")) document.body.classList.remove("gamePicked");
  }, true);
  bhFitViewport();
})();
