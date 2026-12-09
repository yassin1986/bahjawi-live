// Bahjawi Live — Multiplayer Ludo & Server-Authoritative Rewards Module
(function () {
  "use strict";

  var activeSessionId = null;
  var activeSession = null;
  var activePlayers = [];
  var waitingSessions = [];
  var mpChannel = null;
  var mpStatusMsg = "";
  var mpBusy = false;

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function isConfigured(client) {
    if (!client || !client.supabaseUrl) return false;
    return client.supabaseUrl.indexOf("YOUR_PROJECT_REF") === -1;
  }

  function refreshWaiting() {
    var api = window.BahjawiApp;
    if (!api) return;
    var sb = api.getClient();
    var room = api.getRoom();
    if (!sb || !room || !isConfigured(sb)) return;

    sb.from("game_sessions")
      .select("*")
      .eq("room_id", room.id)
      .eq("game_key", "ludo")
      .in("status", ["waiting", "playing"])
      .order("created_at", { ascending: false })
      .limit(5)
      .then(function (res) {
        if (!res.error) {
          waitingSessions = res.data || [];
          renderMpCard();
        }
      });
  }

  function loadSessionDetail(sessionId) {
    var api = window.BahjawiApp;
    if (!api) return;
    var sb = api.getClient();
    if (!sb || !sessionId) return;

    Promise.all([
      sb.from("game_sessions").select("*").eq("id", sessionId).maybeSingle(),
      sb.from("game_session_players").select("*").eq("session_id", sessionId).order("seat", { ascending: true })
    ]).then(function (results) {
      var sRes = results[0], pRes = results[1];
      if (!sRes.error && sRes.data) {
        activeSession = sRes.data;
        activePlayers = (!pRes.error && pRes.data) ? pRes.data : [];
      } else {
        activeSessionId = null;
        activeSession = null;
        activePlayers = [];
      }
      renderMpCard();
    });
  }

  function subscribeSession(sessionId) {
    var api = window.BahjawiApp;
    if (!api) return;
    var sb = api.getClient();
    if (!sb || !sessionId) return;

    try {
      if (mpChannel) { sb.removeChannel(mpChannel); mpChannel = null; }
      mpChannel = sb.channel("mp-ludo-" + sessionId)
        .on("postgres_changes", { event: "*", schema: "public", table: "game_sessions", filter: "id=eq." + sessionId }, function () {
          loadSessionDetail(sessionId);
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "game_session_players", filter: "session_id=eq." + sessionId }, function () {
          loadSessionDetail(sessionId);
        })
        .subscribe();
    } catch (e) {}
  }

  function claimDaily() {
    var api = window.BahjawiApp;
    if (!api || mpBusy) return;
    var sb = api.getClient();
    if (!sb || !isConfigured(sb)) {
      mpStatusMsg = "⚠️ فعّل مفاتيح Supabase فـ js/app.js باش تستلم المكافأة اليومية من السيرفر.";
      renderMpCard();
      return;
    }
    mpBusy = true;
    mpStatusMsg = "⏳ جاري التحقق...";
    renderMpCard();

    sb.rpc("claim_daily_bonus").then(function (res) {
      mpBusy = false;
      if (res.error) {
        mpStatusMsg = "❌ " + res.error.message;
      } else if (res.data && res.data.ok) {
        api.setCoins(res.data.coins);
        mpStatusMsg = "🎉 مبروك! تزادوك +50 كوينز (الرصيد: " + res.data.coins + ")";
        api.render();
      } else {
        mpStatusMsg = "ℹ️ " + ((res.data && res.data.reason) || "تم الاستلام مسبقاً اليوم");
      }
      renderMpCard();
    });
  }

  function createLobby() {
    var api = window.BahjawiApp;
    if (!api || mpBusy) return;
    var sb = api.getClient();
    var room = api.getRoom();
    if (!sb || !isConfigured(sb)) {
      mpStatusMsg = "⚠️ فعّل مفاتيح Supabase باش تفتح طاولة لودو جماعية.";
      renderMpCard();
      return;
    }
    mpBusy = true;
    mpStatusMsg = "⏳ جاري إنشاء الطاولة...";
    renderMpCard();

    sb.rpc("create_game_session", {
      p_room_id: room.id,
      p_game_key: "ludo",
      p_max_players: 4,
      p_display_name: api.getName()
    }).then(function (res) {
      mpBusy = false;
      if (res.error) {
        mpStatusMsg = "❌ " + res.error.message;
        renderMpCard();
      } else {
        activeSessionId = res.data;
        mpStatusMsg = "✅ تم فتح طاولة لودو! تسنا لاعبين آخرين ينضمو.";
        subscribeSession(activeSessionId);
        loadSessionDetail(activeSessionId);
      }
    });
  }

  function joinLobby(sessionId) {
    var api = window.BahjawiApp;
    if (!api || mpBusy) return;
    var sb = api.getClient();
    mpBusy = true;
    sb.rpc("join_game_session", {
      p_session_id: sessionId,
      p_display_name: api.getName()
    }).then(function (res) {
      mpBusy = false;
      if (res.error) {
        mpStatusMsg = "❌ " + res.error.message;
        renderMpCard();
      } else {
        activeSessionId = sessionId;
        mpStatusMsg = "✅ دخلتي للطاولة!";
        subscribeSession(activeSessionId);
        loadSessionDetail(activeSessionId);
      }
    });
  }

  function startMatch() {
    var api = window.BahjawiApp;
    if (!api || !activeSessionId || mpBusy) return;
    var sb = api.getClient();
    mpBusy = true;
    sb.rpc("start_ludo_session", { p_session_id: activeSessionId }).then(function (res) {
      mpBusy = false;
      if (res.error) {
        mpStatusMsg = "❌ " + res.error.message;
      } else {
        mpStatusMsg = "🎲 بدات اللعبة! كل واحد يلعب فدورو.";
        api.refreshProfile().then(function () { api.render(); });
      }
      loadSessionDetail(activeSessionId);
    });
  }

  function rollTurn() {
    var api = window.BahjawiApp;
    if (!api || !activeSessionId || mpBusy) return;
    var sb = api.getClient();
    mpBusy = true;
    sb.rpc("roll_ludo_turn", { p_session_id: activeSessionId }).then(function (res) {
      mpBusy = false;
      if (res.error) {
        mpStatusMsg = "❌ " + res.error.message;
      } else {
        var st = res.data || {};
        mpStatusMsg = "🎲 طلع الرقم " + (st.last_dice || "?") + "!";
        if (st.winner_seat) {
          mpStatusMsg = "🏆 سالات اللعبة! الفائز هو المقعد #" + st.winner_seat;
          api.refreshProfile().then(function () { api.render(); });
        }
      }
      loadSessionDetail(activeSessionId);
    });
  }

  function leaveLobby() {
    var api = window.BahjawiApp;
    if (!api || !activeSessionId || mpBusy) return;
    var sb = api.getClient();
    var sid = activeSessionId;
    mpBusy = true;
    sb.rpc("leave_game_session", { p_session_id: sid }).then(function () {
      mpBusy = false;
      activeSessionId = null;
      activeSession = null;
      activePlayers = [];
      mpStatusMsg = "غادرتي الطاولة.";
      try { if (mpChannel) { sb.removeChannel(mpChannel); mpChannel = null; } } catch (e) {}
      refreshWaiting();
      renderMpCard();
    });
  }

  function renderMpCard() {
    var box = document.getElementById("bahjawiMpBox");
    if (!box) return;
    var api = window.BahjawiApp;
    var sb = api ? api.getClient() : null;
    var user = api ? api.getUser() : null;
    var configured = isConfigured(sb);

    var h = '<div class="rowBetween"><h3>🌐 لودو جماعي مباشر + مكافأة</h3>';
    h += '<button type="button" class="btnGhost" data-mp-daily ' + (mpBusy ? "disabled" : "") + '>🎁 +50 كوينز يومياً</button></div>';

    if (mpStatusMsg) {
      h += '<p class="note" style="margin-top:8px">' + esc(mpStatusMsg) + '</p>';
    }

    if (!configured) {
      h += '<p class="panelNote">باش تخدم الألعاب الجماعية والمكافآت من السيرفر، عوّض مفاتيح Supabase فـ <code>js/app.js</code> وشغّل ملفات SQL فـ <code>database/</code>.</p>';
      box.innerHTML = h;
      bindEvents(box);
      return;
    }

    if (activeSession) {
      var st = activeSession.state || {};
      var myId = user ? user.id : "";
      var isHost = activeSession.host_id === myId;
      var myPlayer = activePlayers.filter(function (p) { return p.user_id === myId; })[0];
      var mySeat = myPlayer ? myPlayer.seat : 0;
      var positions = st.positions || {};

      h += '<p class="meta" style="margin-top:6px">الحالة: <strong>' + esc(activeSession.status) + '</strong> | الجائزة: <strong>' + (st.prize || (activePlayers.length * 20)) + ' 🪙</strong></p>';
      h += '<div style="margin-top:8px">';
      activePlayers.forEach(function (p) {
        var pos = positions[String(p.seat)] || 0;
        var pct = Math.min(100, Math.round((pos / 30) * 100));
        var isTurn = activeSession.status === "playing" && Number(st.turn_seat) === Number(p.seat);
        h += '<div class="ludoRow' + (isTurn ? " animatedTurn" : "") + '">';
        h += '<span class="ludoName">' + (isTurn ? "👉 " : "") + esc(p.display_name) + ' (#' + p.seat + ')</span>';
        h += '<div class="ludoTrack"><div class="ludoFill" style="width:' + pct + '%"></div></div>';
        h += '<span class="ludoPos">' + pos + '/30</span>';
        h += '</div>';
      });
      h += '</div>';

      h += '<div class="controls" style="margin-top:10px">';
      if (activeSession.status === "waiting" && isHost) {
        h += '<button type="button" class="btnPrimary" data-mp-start ' + (mpBusy ? "disabled" : "") + '>🚀 ابدا الماتش</button>';
      }
      if (activeSession.status === "playing" && Number(st.turn_seat) === Number(mySeat)) {
        h += '<button type="button" class="btnPrimary" data-mp-roll ' + (mpBusy ? "disabled" : "") + '>🎲 ارمي النرد</button>';
      } else if (activeSession.status === "playing") {
        h += '<span class="chip">⏳ دور المقعد #' + (st.turn_seat || "?") + '</span>';
      }
      h += '<button type="button" class="btnGhost" data-mp-leave ' + (mpBusy ? "disabled" : "") + '>🚪 خروج</button>';
      h += '</div>';
    } else {
      h += '<div class="controls" style="margin-top:8px">';
      h += '<button type="button" class="btnPrimary" data-mp-create ' + (mpBusy ? "disabled" : "") + '>➕ فتح طاولة لودو جديدة</button>';
      h += '<button type="button" class="btnGhost" data-mp-refresh ' + (mpBusy ? "disabled" : "") + '>🔄 تحديث الطاولات</button>';
      h += '</div>';

      if (waitingSessions.length > 0) {
        h += '<div style="margin-top:10px;display:flex;flex-direction:column;gap:6px">';
        waitingSessions.forEach(function (s) {
          h += '<div class="rowBetween" style="background:rgba(255,255,255,.08);padding:8px 10px;border-radius:10px">';
          h += '<span>🎲 طاولة #' + esc(String(s.id).slice(0, 6)) + ' (' + esc(s.status) + ')</span>';
          if (s.status === "waiting") {
            h += '<button type="button" class="btnPrimary" style="min-height:36px;padding:6px 12px" data-mp-join="' + esc(s.id) + '">دخول</button>';
          }
          h += '</div>';
        });
        h += '</div>';
      } else {
        h += '<p class="panelNote">ما كاينة حتى طاولة لودو مفتوحة فهاد الغرفة دابا. افتح وحدة وتسنّا صحابك!</p>';
      }
    }

    box.innerHTML = h;
    bindEvents(box);
  }

  function bindEvents(box) {
    var d = box.querySelector("[data-mp-daily]");
    if (d) d.addEventListener("click", claimDaily);
    var c = box.querySelector("[data-mp-create]");
    if (c) c.addEventListener("click", createLobby);
    var r = box.querySelector("[data-mp-refresh]");
    if (r) r.addEventListener("click", refreshWaiting);
    var st = box.querySelector("[data-mp-start]");
    if (st) st.addEventListener("click", startMatch);
    var rl = box.querySelector("[data-mp-roll]");
    if (rl) rl.addEventListener("click", rollTurn);
    var lv = box.querySelector("[data-mp-leave]");
    if (lv) lv.addEventListener("click", leaveLobby);
    box.querySelectorAll("[data-mp-join]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        joinLobby(btn.getAttribute("data-mp-join"));
      });
    });
  }

  function ensureCard() {
    var app = document.getElementById("app");
    if (!app || !app.classList.contains("roomPage")) return;
    if (document.getElementById("bahjawiMpBox")) return;

    var card = document.createElement("div");
    card.id = "bahjawiMpBox";
    card.className = "card";
    app.appendChild(card);
    renderMpCard();
    refreshWaiting();
  }

  var appEl = document.getElementById("app");
  if (appEl && window.MutationObserver) {
    var obs = new MutationObserver(function () {
      ensureCard();
    });
    obs.observe(appEl, { childList: true });
  }
  setTimeout(ensureCard, 300);
})();
