"use strict";
/* BAHJAWI LIVE — Room reference layout (preview branch only)
   Display/interaction wiring only:
   - Collapsed seats: first 10 seats (2 rows of 5). The rest stay in
     the system/DOM and open with the more-seats button (no seat removed).
   - One unified "games & radio" slot opens the existing sheet; its
     radio tab is also reachable via the (now hidden) radio button,
     which forces the radio tab synchronously.
   - Chat is folded by default and opens from the bottom chat button;
     unread messages while folded show a badge on that button.
   - Expanded seats open as an independent overlay panel.
   - More panel delegates to the existing chat/hand/share/rename/
     leave-seat/copy buttons (same handlers, same logic).
   No LiveKit, mic, mute, join, wallet, gift or game logic is touched. */
(function () {
  var COLLAPSED_N = 10;
  var unread = 0, lastChatCount = 0, wasInRoom = false;
  function chatCardEl() { return document.getElementById("chatCard"); }
  function chatMsgCount() {
    var cl = document.getElementById("chatList");
    return cl ? cl.querySelectorAll(".chatMsg").length : 0;
  }
  function updateBadge() {
    var b = document.getElementById("chatToggle");
    if (!b) return;
    var badge = b.querySelector(".chatBadge");
    if (!unread) { if (badge) badge.remove(); return; }
    if (!badge) {
      badge = document.createElement("em");
      badge.className = "chatBadge";
      b.appendChild(badge);
    }
    badge.textContent = unread > 99 ? "99+" : String(unread);
  }
  function setUnread(n) {
    unread = Math.max(0, Math.min(99, Math.floor(Number(n) || 0)));
    updateBadge();
  }
  function syncChatBtn() {
    var cc = chatCardEl(), b = document.getElementById("chatToggle");
    if (!cc || !b) return;
    var open = !cc.classList.contains("collapsed");
    b.setAttribute("aria-expanded", open ? "true" : "false");
    if (open && unread) { unread = 0; updateBadge(); }
  }
  function foldChat() {
    var cc = chatCardEl();
    if (cc) cc.classList.add("collapsed");
    syncChatBtn();
  }

  function grid() { return document.getElementById("seatGrid"); }
  function expanded() {
    var g = grid();
    return !!(g && g.classList.contains("seats-expanded"));
  }
  function setExpanded(on) {
    var g = grid(), btn = document.getElementById("moreSeatsBtn");
    if (!g) return;
    g.classList.toggle("seats-expanded", !!on);
    if (btn) {
      btn.setAttribute("aria-expanded", on ? "true" : "false");
      var n = Math.max(0, g.children.length - COLLAPSED_N);
      btn.innerHTML = on
        ? "👥 أخفِ باقي المقاعد"
        : "👥 باقي المقاعد (" + n + ")";
    }
    if (on && g) {
      setTimeout(function () {
        var mine = g.querySelector(".seatBtn.mine");
        if (mine) {
          try { g.scrollTop = Math.max(0, mine.offsetTop - g.clientHeight / 2 + mine.offsetHeight / 2); } catch (e) {}
        }
      }, 40);
    }
  }
  function syncSeats() {
    var g = grid();
    if (!g) return;
    /* If I am seated beyond the collapsed 10, auto-expand so I see myself. */
    var mine = g.querySelector(".seatBtn.mine");
    if (mine && Number(mine.getAttribute("data-seat")) >= COLLAPSED_N && !expanded()) {
      setExpanded(true);
      return;
    }
    var btn = document.getElementById("moreSeatsBtn");
    if (btn) {
      var n = Math.max(0, g.children.length - COLLAPSED_N);
      var cnt = document.getElementById("moreSeatsCount");
      if (cnt) cnt.textContent = String(n);
      if (!expanded()) btn.innerHTML = "👥 باقي المقاعد (" + n + ")";
      btn.hidden = !(g.children.length > COLLAPSED_N);
    }
  }

  function closeMore() {
    var p = document.getElementById("roomMorePanel"),
        b = document.getElementById("roomMoreBtn");
    if (p) p.hidden = true;
    if (b) b.setAttribute("aria-expanded", "false");
  }
  function syncMorePanel() {
    var hand = document.getElementById("moreHandBtn"),
        leave = document.getElementById("moreLeaveSeatBtn"),
        hb = document.getElementById("handBtn"),
        lsb = document.getElementById("leaveSeatBtn"),
        ht = document.getElementById("handBtnTxt"),
        mht = document.getElementById("moreHandTxt");
    if (hand && hb) hand.hidden = !!hb.hidden;
    if (mht && ht && ht.textContent) mht.textContent = ht.textContent;
    if (leave && lsb) leave.hidden = !!lsb.hidden;
  }
  function clickId(id) {
    var el = document.getElementById(id);
    if (el) { el.click(); return true; }
    return false;
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || typeof t.closest !== "function") return;

    if (t.closest("#moreSeatsBtn")) { setExpanded(!expanded()); return; }

    if (t.closest("#chatToggle")) { setTimeout(syncChatBtn, 0); return; }

    if (t.closest("#radioBtn")) {
      e.preventDefault();
      e.stopPropagation();
      if (window.openRoomHub) { window.openRoomHub("radio"); }
      else {
        clickId("gameToggle");
        setTimeout(function () {
          var tab = document.querySelector('#gamesSheet [data-roomhub-tab="radio"]');
          if (tab) tab.click();
        }, 30);
      }
      return;
    }

    if (t.closest("#roomMoreBtn")) {
      var p = document.getElementById("roomMorePanel"),
          b = document.getElementById("roomMoreBtn");
      if (!p) return;
      p.hidden = !p.hidden;
      if (b) b.setAttribute("aria-expanded", p.hidden ? "false" : "true");
      if (!p.hidden) syncMorePanel();
      return;
    }

    var moreMap = {
      moreChatBtn: "chatToggle",
      moreHandBtn: "handBtn",
      moreShareBtn: "shareBtn",
      moreRenBtn: "renBtn",
      moreLeaveSeatBtn: "leaveSeatBtn",
      moreCopyBtn: "copyBtn"
    };
    for (var id in moreMap) {
      if (t.closest("#" + id)) {
        closeMore();
        clickId(moreMap[id]);
        return;
      }
    }
    if (!t.closest("#roomMorePanel")) closeMore();
  }, true);

  function watch() {
    var g = grid();
    if (!g) { setTimeout(watch, 600); return; }
    syncSeats();
    if (document.body.classList.contains("inroom")) { wasInRoom = true; foldChat(); }
    var bodyObs = new MutationObserver(function () {
      var inRoom = document.body.classList.contains("inroom");
      if (inRoom && !wasInRoom) { foldChat(); lastChatCount = chatMsgCount(); }
      wasInRoom = inRoom;
      syncChatBtn();
    });
    bodyObs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    var cl0 = document.getElementById("chatList");
    if (cl0) {
      lastChatCount = chatMsgCount();
      new MutationObserver(function () {
        var n = chatMsgCount();
        var cc = chatCardEl();
        if (cc && cc.classList.contains("collapsed") && n > lastChatCount) setUnread(unread + (n - lastChatCount));
        lastChatCount = n;
        syncChatBtn();
      }).observe(cl0, { childList: true });
    }
    var obs = new MutationObserver(function () { syncSeats(); syncMorePanel(); });
    obs.observe(g, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    var hb = document.getElementById("handBtn");
    if (hb) obs.observe(hb, { attributes: true, childList: true, subtree: true });
    var lsb = document.getElementById("leaveSeatBtn");
    if (lsb) obs.observe(lsb, { attributes: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch);
  else watch();
})();
