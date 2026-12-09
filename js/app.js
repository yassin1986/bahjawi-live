(function(){
  "use strict";
  var DEFAULTS = {
    livekitUrl: "wss://bahjawi-live-47ln490a.livekit.cloud",
    livekitKey: "APIJbFxEvRihoKh",
    tokenEndpoint: "https://lingering-snow-a8bb.karimsoultan618.workers.dev/token",
    name: "زائر",
    photo: "",
    roomPhotos: {},
    roomFrontPhotos: {},
    mySeat: 0,
    coins: 0,
    farm: []
  };
  var SUPABASE_URL = "https://dymjhbuudfmgxedzqtbs.supabase.co";
  var SUPABASE_ANON_KEY = "sb_publishable_h9oTBCpYXVZbq-B4UVYj_g_A0sfGY6U"; // publishable (public) only — never service_role
  var SETTINGS_KEY = "bahjawi.settings.v1";
  var CHAT_KEY = "bahjawi.chat.v1";
  var USERS_KEY = "bahjawi.users.v1";
  var AGENCIES_KEY = "bahjawi.agencies.v1";
  var SESSION_KEY = "bahjawi.session.v1";

  var ROOMS = [
    {id:"r1", name:"نقاش عام", category:"نقاش", host:"يوسف", members:24, isLive:true, img:"https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=600&q=80"},
    {id:"r2", name:"غرفة الشعر والأدب", category:"شعر", host:"سلمى", members:18, isLive:true, img:"https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=600&q=80"},
    {id:"r3", name:"راديو بهجة", category:"راديو", host:"بهجة", members:42, isLive:true, img:"https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=600&q=80"},
    {id:"r4", name:"أخبار المغرب", category:"أخبار", host:"حمزة", members:31, isLive:true, img:"https://images.unsplash.com/photo-1539020140153-e479b8c22e70?auto=format&fit=crop&w=600&q=80"},
    {id:"r5", name:"قهوة الصباح", category:"اجتماعي", host:"مريم", members:16, isLive:true, img:"https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=600&q=80"}
  ];

  var RADIOS = [
    {id:"hit", name:"Hit Radio", desc:"موسيقى وهيتس مغربية وعالمية", url:"https://hitradio-maroc.ice.infomaniak.ch/hitradio-maroc-128.mp3"},
    {id:"mars", name:"Radio Mars", desc:"راديو الرياضة والمغرب", url:"https://radiomars.ice.infomaniak.ch/radiomars-128.mp3"},
    {id:"medina", name:"Medina FM", desc:"أخبار وموسيقى", url:"https://medinafm.ice.infomaniak.ch/medinafm-64.mp3"},
    {id:"mfm", name:"MFM Radio", desc:"راديو مغربي عام", url:"https://a5.asurahosting.com:7980/radio.mp3"},
    {id:"manarat", name:"Radio Manarat", desc:"ثقافة وتربية", url:"https://listen.radioking.com/radio/252934/stream/297385"},
    {id:"plus", name:"Radio Plus Agadir", desc:"راديو أكادير", url:"https://stream-158.zeno.fm/bqdbb6hd0neuv"}
  ];
  var radioAudio = null;
  var currentRadioId = "";

  function loadSettings(){
    try{
      var s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
      if(s && typeof s === "object") return Object.assign({}, DEFAULTS, s);
    }catch(e){}
    return Object.assign({}, DEFAULTS);
  }
  function saveSettings(s){ try{ localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); }catch(e){} }
  function loadChats(){
    try{ return JSON.parse(localStorage.getItem(CHAT_KEY) || '{"r1":[]}'); }catch(e){ return {"r1":[]}; }
  }
  function saveChats(c){ try{ localStorage.setItem(CHAT_KEY, JSON.stringify(c)); }catch(e){} }
  function loadUsers(){ try{ return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); }catch(e){ return []; } }
  function saveUsers(u){ try{ localStorage.setItem(USERS_KEY, JSON.stringify(u)); }catch(e){} }
  function loadAgencies(){ try{ return JSON.parse(localStorage.getItem(AGENCIES_KEY) || "[]"); }catch(e){ return []; } }
  function saveAgencies(a){ try{ localStorage.setItem(AGENCIES_KEY, JSON.stringify(a)); }catch(e){} }
  function getSession(){ try{ return localStorage.getItem(SESSION_KEY) || ""; }catch(e){ return ""; } }
  function setSession(u){ try{ if(u) localStorage.setItem(SESSION_KEY, u); else localStorage.removeItem(SESSION_KEY); }catch(e){} }
  function hashPass(v){ var h=0; for(var i=0;i<v.length;i++){ h=((h<<5)-h+v.charCodeAt(i)); h=h&h; } return "h"+(h>>>0).toString(36); }
  function currentUser(){ var n=getSession(); if(!n) return null; return loadUsers().filter(function(u){return u.username===n;})[0] || null; }
  function syncSessionToSettings(){ var u=currentUser(); if(u){ settings.name=u.name||u.username; settings.coins=u.coins||0; saveSettings(settings); } }

  // --- Supabase (Anonymous Auth) state ---
  var sbClient = null;
  var sbUser = null;
  var sbProfile = null;
  var sbProfileError = "";
  var sbReady = false;
  var sbError = "";
  var sbMyAgency = null;
  var sbMembers = []; // [{username, coins}]
  var sbAvailableAgencies = [];
  var sbBusy = false;
  var presenceChannels = {};
  var presenceCounts = {};
  var presenceReady = false;
  var trackedRoomId = null;
  function presenceRoomName(roomId){ return 'room-presence-' + roomId; }
  function updatePresenceCount(roomId){
    var ch = presenceChannels[roomId];
    if(!ch) return;
    var state = null;
    try{ state = ch.presenceState(); }catch(e){ return; }
    var n = 0;
    if(state){ n = Object.keys(state).length; }
    presenceCounts[roomId] = n;
    var el = document.getElementById('count-' + roomId);
    if(el) el.textContent = n;
    var rh = document.getElementById('roomCountNow');
    if(rh && view === 'room' && selectedRoom && selectedRoom.id === roomId) rh.textContent = n;
  }
  function updateAllPresenceCounts(){
    ROOMS.forEach(function(r){
      var el = document.getElementById('count-' + r.id);
      if(el && presenceCounts[r.id] != null) el.textContent = presenceCounts[r.id];
    });
    var rh = document.getElementById('roomCountNow');
    if(rh && view === 'room' && selectedRoom && presenceCounts[selectedRoom.id] != null) rh.textContent = presenceCounts[selectedRoom.id];
  }
  function trackRoomPresence(){
    if(!sbClient || !sbUser || !presenceReady) return;
    var target = (view === 'room' && selectedRoom) ? selectedRoom.id : null;
    if(trackedRoomId === target) return;
    if(trackedRoomId && presenceChannels[trackedRoomId]){
      try{ var p1 = presenceChannels[trackedRoomId].untrack(); if(p1 && p1.catch) p1.catch(function(){}); }catch(e){}
    }
    trackedRoomId = target;
    if(target && presenceChannels[target]){
      try{ var p2 = presenceChannels[target].track({user_id: sbUser.id, name: displayName()}); if(p2 && p2.catch) p2.catch(function(){}); }catch(e){}
      updatePresenceCount(target);
    }
  }
  function ensurePresence(){
    if(!sbClient || presenceReady || !sbUser) return;
    presenceReady = true;
    ROOMS.forEach(function(r){
      var ch = sbClient.channel(presenceRoomName(r.id));
      ch.on('presence', {event:'sync'}, function(){ updatePresenceCount(r.id); })
        .on('presence', {event:'join'}, function(){ updatePresenceCount(r.id); })
        .on('presence', {event:'leave'}, function(){ updatePresenceCount(r.id); })
        .subscribe(function(status){
          if(status === 'SUBSCRIBED'){
            updatePresenceCount(r.id);
            try{ trackRoomPresence(); }catch(e){}
          }
        });
      presenceChannels[r.id] = ch;
    });
  }

  function sbMsg(text, isError){
    var m = document.getElementById("agencyMsg") || document.getElementById("authMsg");
    if(m){ m.style.display = "block"; m.textContent = text; }
  }
  var lastSyncedCoins = null;
  function syncCoinsCloud(){
    // Coins are now server-authoritative via RPCs (claim_daily_bonus, send_gift, play_instant_game, roll_ludo_turn)
    if(!sbClient || !sbUser || !sbProfile) return;
    loadProfile().then(function(){
      if(view === "room" || view === "profile") render();
    });
  }
  function loadProfile(){
    sbProfile = null; sbProfileError = "";
    if(!sbClient || !sbUser) return Promise.resolve();
    return sbClient.from("profiles").select("*").eq("id", sbUser.id).maybeSingle().then(function(res){
      if(res.error){ sbProfileError = res.error.message; return; }
      sbProfile = res.data || null;
      if(sbProfile){ settings.coins = sbProfile.coins; lastSyncedCoins = sbProfile.coins; saveSettings(settings); }
    });
  }
  function fetchAgencyData(){
    sbMyAgency = null; sbMembers = []; sbAvailableAgencies = [];
    if(!sbClient || !sbProfile) return Promise.resolve();
    var myId = sbUser.id;
    return sbClient.from("agency_members").select("agency_id").eq("user_id", myId).then(function(memRes){
      if(memRes.error || !memRes.data || memRes.data.length === 0){
        // no membership — still load available agencies
        return sbClient.from("agencies").select("*").order("created_at", {ascending:false}).limit(20).then(function(listRes){
          if(!listRes.error) sbAvailableAgencies = listRes.data || [];
        });
      }
      var agencyId = memRes.data[0].agency_id;
      return sbClient.from("agencies").select("*").eq("id", agencyId).maybeSingle().then(function(agRes){
        if(agRes.error || !agRes.data){ sbMyAgency = null; return; }
        sbMyAgency = agRes.data;
        return sbClient.from("agency_members").select("user_id").eq("agency_id", agencyId).then(function(allMem){
          if(allMem.error || !allMem.data || allMem.data.length === 0){ sbMembers = []; return; }
          var ids = allMem.data.map(function(r){ return r.user_id; });
          return sbClient.from("profiles").select("id,username,coins").in("id", ids).then(function(profRes){
            if(!profRes.error) sbMembers = profRes.data || [];
            return sbClient.from("agencies").select("*").order("created_at", {ascending:false}).limit(20).then(function(listRes){
              if(!listRes.error) sbAvailableAgencies = listRes.data || [];
            });
          });
        });
      });
    });
  }
  function initSupabase(){
    try{
      presenceReady = false; presenceChannels = {}; presenceCounts = {}; trackedRoomId = null;
      var w = window;
      if(!w.supabase || !w.supabase.createClient) throw new Error("مكتبة Supabase ما تحمّلتش — تحقق من الإنترنت وعاود");
      sbClient = w.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      return sbClient.auth.getSession().then(function(res){
        var session = res && res.data && res.data.session;
        if(res && res.error){ try{ var _sk = Object.keys(localStorage).filter(function(k){ return k.indexOf("-auth-token") !== -1; }); _sk.forEach(function(k){ localStorage.removeItem(k); }); }catch(e){} }
        if(session && session.user && !(res && res.error)){ sbUser = session.user; return loadProfile(); }
        return sbClient.auth.signInAnonymously().then(function(r){
          if(r.error) throw r.error;
          sbUser = r.data.user;
          return loadProfile();
        });
      }).then(function(){
        sbReady = true;
        try{ ensurePresence(); }catch(e){}
        return fetchAgencyData();
      }).then(function(){
        if(view === "agency" || view === "home") render();
      }).catch(function(e){
        sbError = (e && e.message) ? e.message : String(e);
        sbReady = false;
        if(view === "agency") renderAgency();
      });
    }catch(e){
      sbError = e.message || String(e);
      if(view === "agency") renderAgency();
      return Promise.resolve();
    }
  }

  var settings = loadSettings();
  var chats = loadChats();
  var chatSynced = {}; // roomId -> cloud chat loaded (Supabase room_messages)
  var chatPollTimer = null; // trial23: poll cloud chat every 5s while in room
  var chatDraft = ""; // trial33: preserve typed text across 5s poll rerender
  var chatSig = {}; // trial33: skip rerender when chat unchanged
  var chatToken = null, chatRefresh = null, chatFetchError = ""; // trial24: direct fetch auth for chat (bypass supabase lib)
  var view = "home";
  try{ chatToken = localStorage.getItem("bahjawi.chatToken.v1") || null; }catch(e){}
  var selectedRoom = ROOMS[0];
  var micOn = false, speakerOn = true, handRaised = false;
  var connStatus = "idle"; // idle | connecting | connected | error
  var connError = "";
  var participants = []; // {identity, name, isLocal} — real LiveKit participants
  var isHost = false; var canSpeak = false; var micRequested = false; var pendingMic = []; var speakers = [];
  var needsAudioTap = false;
  var musicOn = false; var musicCtx = null; var musicEl = null; var musicSrc = null; var musicDest = null; var musicPub = null;
  var roomCover = "";
  var roomFront = "";
  var remoteSeats = {}; // name -> seat index (broadcast t:seat)
  function roomFrontImg(r){ return (settings.roomFrontPhotos && settings.roomFrontPhotos[r.id]) || r.img || ""; }
  var roomPanelOpen = false;
  var voiceRecorder = null; var voiceStream = null; var voiceChunks = []; var voiceSeconds = 0; var voiceTimer = null; var voiceRecording = false; var voicePreview = null; var voiceReceiving = {}; var voiceError = "";

  var roomRef = null;
  var connecting = false;
  var audioPubs = [];
  var speakerOnRef = true;

  var app = document.getElementById("app");
  var audioHost = document.getElementById("audioHost");

  function esc(s){
    return String(s||"").replace(/[&<>"']/g, function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function getLK(){ var w = window; return w.LivekitClient || w.LiveKit; }
  function displayName(){ return (settings.name || "زائر").trim() || "زائر"; }
  function avatarHtml(big){ if(settings.photo) return '<img class="avatar'+(big?' big':'')+'" src="'+settings.photo+'" alt="تصور">'; return big ? '<span style="font-size:64px">👤</span>' : '👤 '; }
  var QUESTIONS=[
    {q:"عاصمة المغرب؟",o:["مراكش","الرباط","الدار البيضاء","طنجة"],a:1},
    {q:"أكبر كوكب فالمجموعة الشمسية؟",o:["المريخ","الأرض","المشتري","زحل"],a:2},
    {q:"شحال فالمجموع 12+8؟",o:["18","20","22","24"],a:1},
    {q:"من فاز بكأس العالم 2022?",o:["فرنسا","الأرجنتين","المغرب","البرازيل"],a:1},
    {q:"أطول نهر فالعالم؟",o:["النيل","الأمازون","الفرات","الميسيسيبي"],a:0},
    {q:"العملة ديال المغرب؟",o:["الدولار","الدرهم","الأورو","الريال"],a:1},
    {q:"شحال من قارة كاينة؟",o:["5","6","7","8"],a:2},
    {q:"أسرع حيوان فالبر؟",o:["الأسد","الفهد","الذئب","الحصان"],a:1},
    {q:"أول مرة بشحال من نقطة؟",o:["10","20","30","50"],a:2},
    {q:"العاصمة ديال الجزائر؟",o:["وهران","قسنطينة","الجزائر العاصمة","سطيف"],a:2},
    {q:"شكون كتب (الموطنان)؟",o:["نزار قباني","إبراهيم طوقان","محمود درويش","أحمد شوقي"],a:1},
    {q:"فأي سنة الأسود وصل نصف نهائي المونديال؟",o:["2018","2022","2014","2010"],a:1}
  ];
  var gameState=null; var gameTimer=null;

  function disconnectRoom(){
    try{ cleanupVoice(); }catch(e){}
    try{ stopMusic(); }catch(e){}
    var r = roomRef;
    roomRef = null;
    audioPubs = [];
    participants = [];
    needsAudioTap = false;
    if(r){ try{ r.disconnect(); }catch(e){} }
  }
  window.addEventListener("beforeunload", function(){ disconnectRoom(); });

  function render(){
    if(view !== "room"){ try{ app.classList.remove("roomPage"); app.style.backgroundImage = ""; }catch(e){} }
    if(view === "home") renderHome();
    else if(view === "room") renderRoom();
    else if(view === "profile") renderProfile();
    else if(view === "agency") renderAgency();
    else renderRadios();
    try{ updateAllPresenceCounts(); }catch(e){}
    try{ updateRadioBar(); }catch(e){}
  }

  var HERO_IMG = "assets/hero.jpg";
  function renderHome(){
    var html = "";
    html += '<div class="heroBanner"><img src="data:image/jpeg;base64,' + HERO_B64 + '" alt="بهجاوي لايف"><div class="heroText"><h1>بهجاوي لايف</h1><p>Bahjawi Live 🇲🇦 • مرحبا بيك فالدّار — هضر، ضحك، ولعب مع صحابك</p></div></div>' +
      '<p style="text-align:center"><span class="proto">صوت حقيقي — LiveKit</span></p>';
    html += '<div class="rowBetween"><span>' + avatarHtml(false) + ' مرحبا ' + esc(displayName()) + '</span><span class="coins">🪙 ' + (settings.coins||0) + '</span></div>';
    html += '<div class="rooms">';
    ROOMS.forEach(function(r){
      html += '<div class="card roomCard"><img class="roomImg" src="' + esc(roomFrontImg(r)) + '" alt="" loading="lazy"><div class="rowBetween"><strong>' + esc(r.name) + '</strong>' +
        (r.isLive ? '<span class="livePill">LIVE</span>' : '') + '</div>' +
        '<p class="meta">' + esc(r.category) + ' • المضيف: ' + esc(r.host) + ' • <span id="count-' + r.id + '">' + (presenceCounts[r.id]!=null ? presenceCounts[r.id] : '…') + '</span> عضو</p>' +
        '<button type="button" class="btnPrimary" data-join="' + r.id + '">دخول</button></div>';
    });
    html += '</div>';
    html += '<div class="ad-banner-wrap"><div class="ad-banner-160x300" id="adsterra-banner-home" aria-label="إعلان"></div></div>';

    html += '<h2 style="margin-top:8px">📻 إذاعات المغرب</h2><p class="radioNote">تشغيل مباشر فالرئيسية — دوس ▶ باش تسمع.</p><div class="radioGrid">';
    RADIOS.forEach(function(st){
      var playing = (currentRadioId===st.id);
      html += '<div class="card radioCard'+(playing?' playing':'')+'"><strong>'+esc(st.name)+'</strong><p class="meta">'+esc(st.desc)+'</p><button type="button" class="btnPrimary" data-radio="'+st.id+'">'+(playing?'■ وقف':'▶ تشغيل')+'</button></div>';
    });
    html += '</div>';
    html += tabs("home");
    app.innerHTML = html;
    app.querySelectorAll("[data-join]").forEach(function(b){
      b.addEventListener("click", function(){ joinRoom(b.getAttribute("data-join")); });
    });
    bindTabs();
    app.querySelectorAll("[data-radio]").forEach(function(b){
      b.addEventListener("click", function(){ toggleRadio(b.getAttribute("data-radio")); });
    });
    try{ injectAdsterraBanner("adsterra-banner-home"); }catch(e){}
  }

  function injectAdsterraBanner(id){
    var el = document.getElementById(id);
    if(!el || el.dataset.loaded) return;
    el.dataset.loaded = "1";
    el.textContent = "";
    var s1 = document.createElement("script");
    s1.textContent = "atOptions = { 'key':'83269516cc1dd11cd384e08c23397f25','format':'iframe','height':300,'width':160,'params':{} };";
    var s2 = document.createElement("script");
    s2.setAttribute("data-cfasync", "false");
    s2.src = "https://bicea.org/22/83269516cc1dd11cd384e08c23397f25";
    el.appendChild(s1);
    el.appendChild(s2);
  }

  function toggleRadio(id){
    var st = RADIOS.filter(function(x){ return x.id===id; })[0];
    if(!st) return;
    if(currentRadioId===id && radioAudio){ radioAudio.pause(); currentRadioId=""; }
    else {
      if(radioAudio){ radioAudio.pause(); }
      radioAudio = new Audio(st.url);
      radioAudio.preload = "none";
      radioAudio.play().catch(function(){});
      currentRadioId = id;
    }
    render();
  }
  function stopRadio(){ if(radioAudio){ radioAudio.pause(); } currentRadioId=""; updateRadioBar(); }
  function updateRadioBar(){
    var bar = document.getElementById("radioBar");
    var txt = document.getElementById("radioBarText");
    if(!bar || !txt) return;
    if(currentRadioId){
      var st = RADIOS.filter(function(x){ return x.id===currentRadioId; })[0];
      txt.textContent = "▶ الآن: " + (st ? st.name : "");
      bar.classList.add("show");
    } else { bar.classList.remove("show"); }
  }
  function renderRadios(){
    var html = "";
    html += '<header><h1>📻 إذاعات المغرب</h1><p>اختار محطة ودوس ▶ — كتخدم ديريكت فالتلفون.</p></header>';
    html += '<div class="radioGrid">';
    RADIOS.forEach(function(st){
      var playing = (currentRadioId===st.id);
      html += '<div class="card radioCard'+(playing?' playing':'')+'"><strong>'+esc(st.name)+'</strong><p class="meta">'+esc(st.desc)+'</p><button type="button" class="btnPrimary" data-radio="'+st.id+'">'+(playing?'■ وقف':'▶ تشغيل')+'</button></div>';
    });
    html += '</div>';
    html += tabs("radios");
    app.innerHTML = html;
    bindTabs();
    app.querySelectorAll("[data-radio]").forEach(function(b){
      b.addEventListener("click", function(){ toggleRadio(b.getAttribute("data-radio")); });
    });
  }

  function tabs(active){
    function t(v, label){ return '<button type="button" class="tab' + (active===v?' active':'') + '" data-nav="' + v + '">' + label + '</button>'; }
    return '<nav class="tabs">' + t("home","الرئيسية") + t("agency","الوكالة 👑") + t("profile","الملف") + t("radios","📻 إذاعات") + '</nav>';
  }
  function bindTabs(){
    app.querySelectorAll("[data-nav]").forEach(function(b){
      b.addEventListener("click", function(){
        var v = b.getAttribute("data-nav");
        if(v !== "room"){ disconnectRoom(); connStatus = "idle"; connError = ""; }
        view = v; render();
        try{ trackRoomPresence(); }catch(e){}
      });
    });
  }

  function joinRoom(id){
    selectedRoom = ROOMS.filter(function(r){ return r.id === id; })[0] || ROOMS[0];
    try{ if(trackedRoomId && presenceChannels[trackedRoomId]){ try{ var _p = presenceChannels[trackedRoomId].untrack(); }catch(e){} trackedRoomId=null; } }catch(e){}
    view = "room";
    micOn = false; handRaised = false; speakerOn = true; speakerOnRef = true;
    micRequested = false; canSpeak = true; pendingMic = []; speakers = []; // trial31: everyone can grab the mic on entry
    musicOn = false;
    roomPanelOpen = false;
    roomCover = (settings.roomPhotos && settings.roomPhotos[id]) || "";
    roomFront = (settings.roomFrontPhotos && settings.roomFrontPhotos[id]) || "";
    connStatus = "idle"; connError = ""; needsAudioTap = false;
    render();
    loadCloudChat(id, true);
    try{
      if(chatPollTimer){ clearInterval(chatPollTimer); chatPollTimer = null; }
      subscribeChatRealtime(id);
      chatPollTimer = setInterval(function(){ if(view === "room" && selectedRoom && selectedRoom.id && sbClient){ loadCloudChat(selectedRoom.id, true); } }, 30000);
    }catch(e){}
    try{ trackRoomPresence(); }catch(e){}
    connectRealAudio();
  }

  function statusLabel(){
    if(connStatus === "connecting") return "يتصل...";
    if(connStatus === "connected") return "متصل";
    return "محلي";
  }
  function statusClass(){
    if(connStatus === "connecting") return "statusPill connecting";
    if(connStatus === "connected") return "statusPill connected";
    return "statusPill mock";
  }

  function renderRoom(){
    var _prevInput = document.getElementById("chatInput");
    var _prevDraft = _prevInput ? (_prevInput.value || "") : chatDraft;
    var _prevFocus = !!( _prevInput && document.activeElement === _prevInput );
    var _prevSelStart = _prevInput ? _prevInput.selectionStart : null;
    var _prevSelEnd = _prevInput ? _prevInput.selectionEnd : null;
    var r = selectedRoom;
    var isConnected = connStatus === "connected";
    var roomChats = chats[r.id] || [];
    var html = "";
    html += '<div class="rowBetween"><button type="button" class="btnGhost" data-act="leave">→ خروج</button>' +
      '<span class="' + statusClass() + '">' + statusLabel() + '</span></div>';
    html += '<div class="rowBetween"><h2 style="margin:0">' + esc(r.name) + '</h2><button type="button" class="btnPrimary topSettingsBtn" data-act="openRoomSettings">⚙️ إعدادات الغرفة</button></div>';
    var shownRoomCount = (typeof presenceCounts[r.id] === 'number' ? presenceCounts[r.id] : (participants.length + 1));
    html += '<p class="meta">' + esc(r.category) + ' • المضيف: ' + esc(r.host) + ' • <span id="roomCountNow">' + shownRoomCount + '</span> عضو</p>';
    html += '<div class="frontMicBar">' +
      '<button type="button" class="ctl' + (micOn?' on':'') + '" data-act="mic">' + (canSpeak||isHost ? (micOn ? '🔇 سد المايك' : '🎤 شد المايك') : '🎤 اطلب المايك') + '</button>' +
      '<button type="button" class="ctl' + (speakerOn?' on':'') + '" data-act="speaker">' + (speakerOn ? '🔊 السماعة خدام' : '🔇 السماعة مسدود') + '</button>' +
      '</div>';
    // roomCover now shown as full background (see below)
    if(!isConnected) html += '<p class="banner">الصوت الحقيقي ينتظر الاتصال — الشات والغرف محلية دابا</p>';
    if(isConnected) html += '<p class="banner connected">متصل بالصوت الحقيقي ✓</p>';
    if(connError) html += '<p class="errorText">' + esc(connError) + '</p>';
    if(!isConnected){
      html += '<button type="button" class="btnGhost" data-act="retry"' + (connStatus==="connecting"?' disabled':'') + '>' +
        (connStatus === "connecting" ? "كنتصلو..." : "عاود الاتصال") + '</button>';
    }
    if(isConnected && needsAudioTap){
      html += '<button type="button" class="btnPrimary" data-act="startAudio">تشغيل الصوت</button>';
    }
    html += '<div class="card seatCardGalaxy"><h3>👥 الأعضاء</h3>';
    html += '<p class="chip">' + avatarHtml(false) + ' ' + esc(displayName()) + ' (أنت)' + (micOn ? ' 🎤' : ' 🔇') + '</p>';
    html += '<div class="seats">';
    var totalSeats = 20;
    var mySeat = Math.max(0, Math.min(totalSeats-1, parseInt(settings.mySeat, 10) || 0));
    var taken = {}; taken[mySeat] = "me";
    var placedBySeat = {};
    participants.forEach(function(pp){
      var nm = pp.name || pp.identity;
      var want = remoteSeats[nm];
      if(typeof want === "number" && want >= 0 && want < totalSeats && !taken[want]){ taken[want] = nm; placedBySeat[want] = pp; }
      else {
        for(var k=0; k<totalSeats; k++){ if(!taken[k]){ taken[k] = nm; placedBySeat[k] = pp; break; } }
      }
    });
    for(var s=0; s<totalSeats; s++){
      if(s === mySeat){
        var myLike = (settings.seatLikes && settings.seatLikes[displayName()]) || 0;
        var myCircle;
        if(settings.photo){ myCircle = '<img class="avatar seatAvatar" src="' + settings.photo + '" alt="">'; }
        else { myCircle = '<span class="seatCircle" style="background:linear-gradient(135deg,#a78bfa,#7c3aed)">👤</span>'; }
        html += '<div class="seat mine' + ((canSpeak||isHost||micOn) ? ' speaking' : '') + '">' + myCircle + '<span class="seatName">' + esc(displayName()) + ' (أنت)' + (isHost ? ' 👑' : ((canSpeak||micOn) ? ' 🎤' : ' 👂')) + '</span><span class="seatLove">❤️ ' + myLike + '</span></div>';
      } else if(placedBySeat[s]){
        var pp = placedBySeat[s]; var nm = pp.name || pp.identity; var sp = speakers.indexOf(nm) >= 0;
        var like = (settings.seatLikes && settings.seatLikes[nm]) || 0;
        var initial = esc(nm.charAt(0) || '👤');
        var hue = (s * 47) % 360;
        var circle = '<button type="button" class="seatCircle" data-act="loveSeat" data-name="' + esc(nm) + '" title="صيفط ❤️" style="background:linear-gradient(135deg,hsl(' + hue + ',70%,55%),hsl(' + (hue+60) + ',70%,45%))">' + initial + '</button>';
        html += '<div class="seat' + (sp ? ' speaking' : '') + '">' + circle + '<span class="seatName">' + esc(nm) + (sp ? ' 🎤' : '') + '</span><span class="seatLove">❤️ ' + like + '</span></div>';
      } else {
        html += '<button type="button" class="seat empty" data-act="moveSeat" data-seat="' + s + '" title="نقل هنا"><span class="emptyAvatar">👤</span><span class="seatName">مقعد ' + (s+1) + '</span></button>';
      }
    }
    html += '</div>';
    if(participants.length === 0) html += '<p class="meta">غيرك دابا فالغرفة — فتح هاد الصفحة فتلفون آخر ودخل لنفس الغرفة باش تنشوفو بعضياتكم.</p>';
    html += '</div>';
    html += '<div class="card"><h3>🎲 الألعاب</h3><p><span class="coins">🪙 ' + (settings.coins||0) + '</span> <button type="button" class="btnGhost" data-act="startGame">أسئلة ❓</button> <button type="button" class="btnGhost" data-act="dice">نرد 🎲</button> <button type="button" class="btnGhost" data-act="recharge">💳 شحن</button> <button type="button" class="btnGhost" data-act="farm">🌱 مزرعة</button> <button type="button" class="btnGhost" data-act="ludo">👑 لودو</button> <button type="button" class="btnGhost" data-act="snakes">🐍 سلم وثعبان</button> <button type="button" class="btnGhost" style="border:2px solid gold" data-act="slots">🎰 مركز الألعاب</button></p><div id="slotsBox"></div><div id="gameBox"></div><div id="diceBox"></div><div id="rechargeBox"></div><div id="farmBox"></div><div id="ludoBox"></div><div id="snakesBox"></div></div>';
    html += '<div class="card"><div class="rowBetween"><h3 style="margin:0">الشات</h3>' + (roomChats.length ? '<button type="button" class="btnGhost" data-act="clearChat">🗑 مسح الشات</button>' : '') + '</div><div class="chatList" id="chatList">';
    if(chatFetchError){ html += '<div class="voiceBox">⚠️ الشات ما خدامش (' + esc(chatFetchError) + ') — عاود المحاولة. <button type="button" class="btnGhost" data-act="retrySupa">عاود المحاولة</button></div>'; }
    else if(sbError){ html += '<div class="voiceBox">⚠️ الشات ما خدامش (' + esc(sbError) + ') — فعّل <b>Anonymous sign-ins</b> فـ Supabase ودوس <b>Save</b>، من بعد عاود المحاولة. <button type="button" class="btnGhost" data-act="retrySupa">عاود المحاولة</button></div>'; }
    else if(!sbUser && !chatToken){ html += '<p class="meta">⏳ كنتصل بالسيرفر...</p>'; }
    else { html += '<p class="meta">✅ الشات متصل بالسيرفر — الرسائل كتوصل للكل فالغرفة</p>'; }
    if(roomChats.length === 0) html += '<p class="meta">ما كاين حتى رسالة بعد. كتب أول رسالة!</p>';
    roomChats.forEach(function(m){
      var mine = (m.author === displayName());
      if(m.voice){ html += '<div class="msg">' + (mine ? avatarHtml(false) : '') + '<strong>' + esc(m.author) + '</strong> <span>🎤 رسالة صوتية' + (m.duration ? ' (' + m.duration + ' ث)' : '') + '</span><br><audio class="voicePlayer" controls preload="metadata" src="' + esc(m.voice) + '"></audio></div>'; }
      else { html += '<div class="msg">' + (mine ? avatarHtml(false) : '') + '<strong>' + esc(m.author) + '</strong> <span>' + esc(m.text) + '</span></div>'; }
    });
    html += '</div>';
    if(voiceError) html += '<div class="voiceBox">⚠️ ' + esc(voiceError) + ' <button type="button" class="btnGhost" data-act="voiceDismiss">✕</button></div>';
    if(voiceRecording) html += '<div class="voiceBox"><span>🔴 كنيسجل... <span id="voiceTimer">' + voiceSeconds + '</span> ث / 60</span><button type="button" class="btnPrimary" data-act="voiceRec">⏹ وقف</button></div>';
    if(voicePreview) html += '<div class="voiceBox preview"><span>🎧 سمع قبل ما تصيفط (' + voicePreview.duration + ' ث)</span><audio class="voicePlayer" controls src="' + esc(voicePreview.url) + '"></audio><button type="button" class="btnPrimary" data-act="voiceSend">✅ إرسال</button><button type="button" class="btnGhost" data-act="voiceDelete">🗑 حذف</button></div>';
    html += '<div class="chatRow"><input id="chatInput" placeholder="كتب رسالة...">' +
      '<button type="button" class="btnGhost voiceRecBtn" data-act="voiceRec" title="رسالة صوتية">' + (voiceRecording ? '⏹' : '🎤') + '</button>' +
      '<button type="button" class="btnPrimary" data-act="send">إرسال</button></div></div>';
    html += tabs("room");
    // --- لوحة إعدادات الغرفة على اليمين (مجموعة كلشي) ---
    html += '<div class="panelOverlay' + (roomPanelOpen ? ' open' : '') + '" data-act="closeRoomSettings"></div>';
    html += '<aside class="roomPanel' + (roomPanelOpen ? ' open' : '') + '" id="roomPanel">';
    html += '<div class="rowBetween"><h3 style="margin:0">⚙️ إعدادات الغرفة</h3><button type="button" class="btnGhost" data-act="closeRoomSettings">✕ إغلاق</button></div>';
    // المسؤولية
    html += '<div class="panelGroup"><h3>👑 المسؤولية</h3>';
    html += '<p><button type="button" class="btnGhost" data-act="toggleHost">' + (isHost ? '👑 أنت المسؤول ✅' : '👑 تولي المسؤولية') + '</button>' +
    ' <span class="meta">' + (canSpeak||isHost ? 'مسموح ليك تهضر 🎤' : 'مستمع 🔊') + '</span></p>';
    if(isHost && pendingMic.length>0){ html += '<p class="meta">طلبات المايك:</p>'; pendingMic.forEach(function(n){ html += '<p class="chip">' + esc(n) + ' <button type="button" data-approve="' + esc(n) + '" class="btnPrimary" style="padding:4px 10px">وافق</button> <button type="button" data-deny="' + esc(n) + '" class="btnGhost" style="padding:4px 10px">رفض</button></p>'; }); }
    html += '</div>';
    // الصوت
    html += '<div class="panelGroup"><h3>🎤 الصوت</h3><div class="controls">' +
      '<button type="button" class="ctl' + (micOn?' on':'') + '" data-act="mic">' + (canSpeak||isHost ? (micOn ? '🔇 سد المايك' : '🎤 شد المايك') : '🎤 اطلب المايك') + '</button>' +
      '<button type="button" class="ctl' + (speakerOn?' on':'') + '" data-act="speaker">' + (speakerOn ? '🔊 السماعة خدام' : '🔊 السماعة مسدود') + '</button>' +
      '<button type="button" class="ctl' + (handRaised?' on':'') + '" data-act="hand">' + (handRaised ? '✋ رفعت يدك' : '✋ رفع اليد') + '</button>' +
      '</div></div>';
    // الموسيقى + صورة الروم
    html += '<div class="panelGroup"><h3>🎵 الموسيقى والخلفية</h3>';
    if(isHost){ html += '<div class="controls"><button type="button" class="ctl' + (musicOn?' on':'') + '" data-act="music">' + (musicOn ? '⏹ وقف الموسيقى' : '🎵 شغل موسيقى') + '</button></div><input type="file" id="musicFile" accept="audio/*" style="display:none">' + '<p><label class="btnGhost" style="display:inline-block;margin-top:6px">🖼 صورة الروم<input id="roomCoverInput" type="file" accept="image/*" style="display:none"></label>' + (roomCover ? ' <button type="button" class="btnGhost" data-act="removeCover">🗑 إزالة الصورة</button>' : '') + '</p>'; }
    else { html += '<p class="panelNote">تولي المسؤولية باش تخدم الموسيقى وصورة الروم.</p>'; }
    html += '</div>';
    // صورة الواجهة (الرئيسية)
    html += '<div class="panelGroup"><h3>🖼 صورة الواجهة</h3><p class="panelNote">هاد الصورة كتبان فالصفحة الرئيسية فبطاقة هاد الغرفة.</p>';
    if(roomFront) html += '<img class="roomImg" src="' + esc(roomFront) + '" alt="" style="height:130px">';
    if(isHost){ html += '<p><label class="btnGhost" style="display:inline-block;margin-top:6px">🖼 بدّل صورة الواجهة<input id="roomFrontInput" type="file" accept="image/*" style="display:none"></label>' + (roomFront ? ' <button type="button" class="btnGhost" data-act="removeFront">🗑 إزالة الصورة</button>' : '') + '</p>'; }
    else { html += '<p class="panelNote">تولي المسؤولية باش تبدّل صورة الواجهة.</p>'; }
    html += '</div>';
    // تصورك والكوينز والألعاب
    html += '<div class="panelGroup"><h3>👤 تصورك والكوينز</h3>';
    html += '<p><span class="coins">🪙 ' + (settings.coins||0) + '</span></p>';
    html += '<p><label class="btnGhost" style="display:inline-block;margin-top:6px">بدّل التصورة<input id="roomPhotoInput" type="file" accept="image/*" style="display:none"></label></p>';
    html += '</div>';
    // LiveKit
    html += '<div class="panelGroup"><h3>📡 إعدادات الاتصال</h3><p class="panelNote">الصوت الحقيقي يحتاج LiveKit — المفتاح السرّي كيبقى غير فـ Cloudflare.</p>';
    html += '<label>رابط LiveKit<input dir="ltr" id="lkUrl" value="' + esc(settings.livekitUrl) + '" placeholder="wss://..."></label>';
    html += '<label>المفتاح العام (publishable)<input dir="ltr" id="lkKey" value="' + esc(settings.livekitKey) + '" placeholder="LiveKit publishable key"></label>';
    html += '<label>Token endpoint URL<input dir="ltr" id="tkUrl" value="' + esc(settings.tokenEndpoint) + '" placeholder="https://lingering-snow-a8bb.karimsoultan618.workers.dev/token"></label>';
    html += '<button type="button" class="btnPrimary" data-act="saveLiveKit" style="margin-top:8px">حفظ الإعدادات</button>';
    html += '<p class="saved" id="livekitSaved" style="display:none">تم الحفظ ✓</p>';
    html += '</div>';
    // خروج
    html += '<div class="panelGroup"><button type="button" class="btnGhost" data-act="leave" style="width:100%">→ خروج من الغرفة</button></div>';
    html += '</aside>';
    app.innerHTML = html;
    if(roomCover){ app.classList.add("roomPage"); app.style.backgroundImage = "url('" + roomCover + "')"; } else { app.classList.remove("roomPage"); app.style.backgroundImage = ""; }
    bindTabs();
    app.querySelectorAll('[data-act="leave"]').forEach(function(b){ b.addEventListener("click", leaveRoom); });
    app.querySelectorAll('[data-act="openRoomSettings"]').forEach(function(b){ b.addEventListener("click", function(){ roomPanelOpen = true; renderRoom(); }); });
    app.querySelectorAll('[data-act="closeRoomSettings"]').forEach(function(b){ b.addEventListener("click", function(){ roomPanelOpen = false; renderRoom(); }); });
    var retry = app.querySelector('[data-act="retry"]');
    if(retry) retry.addEventListener("click", connectRealAudio);
    var sa = app.querySelector('[data-act="startAudio"]');
    if(sa) sa.addEventListener("click", function(){
      if(roomRef){ roomRef.startAudio().then(function(){ needsAudioTap = false; render(); }).catch(function(){}); }
    });
    app.querySelectorAll('[data-act="mic"]').forEach(function(b){ b.addEventListener("click", function(){ if(!(canSpeak||isHost) && !micRequested){ requestMic(); } else if(!(canSpeak||isHost)){ connError='فانتظار موافقة المسؤول...'; renderRoom(); } else { toggleMic(); } }); });
    var mb = app.querySelector('[data-act="music"]'); if(mb) mb.addEventListener("click", function(){ if(musicOn){ sendRoomData({t:"musicStop", name:"⏹"}); stopMusic(); renderRoom(); } else { var f = document.getElementById("musicFile"); if(f) f.click(); } });
    var mf = document.getElementById("musicFile"); if(mf) mf.addEventListener("change", function(){ var file = mf.files && mf.files[0]; if(file) startMusic(file); mf.value = ""; });
    var cf2 = document.getElementById("roomCoverInput"); if(cf2) cf2.addEventListener("change", handleRoomCover);
    var ff = document.getElementById("roomFrontInput"); if(ff) ff.addEventListener("change", handleRoomFront);
    var rfv = app.querySelector('[data-act="removeFront"]'); if(rfv) rfv.addEventListener("click", function(){ roomFront=""; if(!settings.roomFrontPhotos) settings.roomFrontPhotos={}; settings.roomFrontPhotos[selectedRoom.id]=""; saveSettings(settings); sendRoomData({t:"roomFront", img:""}); renderRoom(); });
    var rcv = app.querySelector('[data-act="removeCover"]'); if(rcv) rcv.addEventListener("click", function(){ roomCover=""; if(!settings.roomPhotos) settings.roomPhotos={}; settings.roomPhotos[selectedRoom.id]=""; saveSettings(settings); sendRoomData({t:"roomPhoto", img:""}); renderRoom(); });
    var rf = document.getElementById("roomPhotoInput"); if(rf) rf.addEventListener("change", handlePhoto);
    var th = app.querySelector('[data-act="toggleHost"]'); if(th) th.addEventListener("click", function(){ isHost=!isHost; if(isHost) canSpeak=true; renderRoom(); });
    app.querySelectorAll('[data-approve]').forEach(function(b){ b.addEventListener("click", function(){ approveMic(b.getAttribute('data-approve')); }); });
    app.querySelectorAll('[data-deny]').forEach(function(b){ b.addEventListener("click", function(){ denyMic(b.getAttribute('data-deny')); }); });
    app.querySelectorAll('[data-act="speaker"]').forEach(function(b){ b.addEventListener("click", toggleSpeaker); });
    app.querySelector('[data-act="hand"]').addEventListener("click", function(){ handRaised = !handRaised; render(); });
    app.querySelector('[data-act="send"]').addEventListener("click", sendChat);
    var cc = app.querySelector('[data-act="clearChat"]'); if(cc) cc.addEventListener("click", clearChat);
    var rsu = app.querySelector('[data-act="retrySupa"]'); if(rsu) rsu.addEventListener("click", function(){ sbError=""; chatToken=null; chatFetchError=""; try{ localStorage.removeItem("bahjawi.chatToken.v1"); }catch(e){} var done = function(){ var pr = initSupabase(); (pr || Promise.resolve()).then(function(){ renderRoom(); }); }; try{ if(sbClient && sbClient.auth){ var so = sbClient.auth.signOut(); if(so && so.then) so.then(done, done); else done(); } else done(); }catch(e){ done(); } });
    app.querySelectorAll('[data-act="moveSeat"]').forEach(function(b){ b.addEventListener("click", function(){ moveMySeat(parseInt(b.getAttribute('data-seat'), 10)); }); });
    app.querySelectorAll("[data-act=loveSeat]").forEach(function(b){ b.addEventListener("click", function(){ loveSeat(b.getAttribute("data-name")); }); });
    var vBtn = app.querySelector('[data-act="voiceRec"]'); if(vBtn) vBtn.addEventListener("click", function(){ if(voiceRecording){ stopVoiceRecord(false); } else { startVoiceRecord(); } });
    var vSend = app.querySelector('[data-act="voiceSend"]'); if(vSend) vSend.addEventListener("click", sendVoiceNote);
    var vDel = app.querySelector('[data-act="voiceDelete"]'); if(vDel) vDel.addEventListener("click", deleteVoicePreview);
    var vDis = app.querySelector('[data-act="voiceDismiss"]'); if(vDis) vDis.addEventListener("click", function(){ voiceError = ""; renderRoom(); });
    var sg = app.querySelector('[data-act="startGame"]'); if(sg) sg.addEventListener("click", startGame);
    var rc = app.querySelector('[data-act="recharge"]'); if(rc) rc.addEventListener("click", showRecharge);
    var dc = app.querySelector('[data-act="dice"]'); if(dc) dc.addEventListener("click", showDice);
    var fm = app.querySelector('[data-act="farm"]'); if(fm) fm.addEventListener("click", showFarm);
    var ld = app.querySelector('[data-act="ludo"]'); if(ld) ld.addEventListener("click", showLudo);
    var sn = app.querySelector('[data-act="snakes"]'); if(sn) sn.addEventListener("click", showSnakes);
    var sl = app.querySelector('[data-act="slots"]'); if(sl) sl.addEventListener("click", showSlotsCenter);
    var sv = app.querySelector('[data-act="saveLiveKit"]'); if(sv) sv.addEventListener("click", function(){ settings.livekitUrl = document.getElementById("lkUrl").value.trim(); settings.livekitKey = document.getElementById("lkKey").value.trim(); settings.tokenEndpoint = document.getElementById("tkUrl").value.trim(); saveSettings(settings); var m=document.getElementById("livekitSaved"); if(m) m.style.display="block"; });
    renderGame();
    if(typeof slotsOpen !== "undefined" && slotsOpen){ try{ renderSlotsBox(); }catch(e){} }
    if(typeof gameWinOpen !== "undefined" && gameWinOpen){ try{ refreshGameWindow(); }catch(e){} }
    var input = document.getElementById("chatInput");
    if(input){ input.addEventListener("keydown", function(e){ if(e.key === "Enter") sendChat(); });
      input.addEventListener("input", function(){ chatDraft = input.value; });
      if(_prevDraft){ input.value = _prevDraft; }
      if(_prevFocus){ try{ input.focus(); if(_prevSelStart != null){ input.setSelectionRange(_prevSelStart, _prevSelEnd); } }catch(e){} }
    }
    var list = document.getElementById("chatList");
    if(list) list.scrollTop = list.scrollHeight;
  }

  // --- trial24: 🎰 مركز الألعاب (slots + roulette) ---
  var slotsOpen = false, slotTheme = "tiger", slotBet = 10, slotFilter = "all", slotMsg = "", slotReels = ["🍋","🔔","💎"], slotSpinning = false;
  var krakenGrid = null, krakenWin = 0, krakenFast = false, krakenAuto = false, krakenAutoTimer = null, krakenSpinning = false;
  var KRAKEN_SYMS = ["🐚","🪼","🐟","🦈","🐙","Q","K","A","J","10"];
  var KRAKEN_JACK = {GRAND:"10,047,048", MINOR:"105,333", MAJOR:"525,389", MINI:"53,285"};
  var DICE_FACES = ["\u2680","\u2681","\u2682","\u2683","\u2684","\u2685"];
  var GAME_ART = {ludo:"assets/art-1.jpg", snakes:"assets/art-2.jpg", farm:"assets/art-3.jpg"};
  var gameWinOpen = false, gameWinKind = null;
  var SLOT_THEMES = {
    tiger:   {emoji:"🐅", name:"النمر الذهبي", cat:"slots", syms:["🐅","🍋","🔔","💎","🍇"], hot:"🐅", bg:"linear-gradient(145deg,#5a2d00,#b8730a)", img:"assets/art-4.jpg"},
    pharaoh: {emoji:"🏺", name:"كنز الفرعون", cat:"slots", syms:["🏺","🪲","👁️","💰","🐫"], hot:"🏺", bg:"linear-gradient(145deg,#4a3500,#c89600)", img:"assets/art-5.jpg"},
    kraken:  {emoji:"🐙", name:"قوة الأخطبوط", cat:"slots", kraken:true, syms:["🐚","🪼","🐟","🦈","🐙","Q","K","A","J","10"], hot:"🐙", bg:"linear-gradient(145deg,#001a3d,#0080c9)", img:"assets/art-6.jpg"},
    gems:    {emoji:"💎", name:"الجوهرة", cat:"slots", syms:["💎","🟥","🟩","⭐","🔮"], hot:"💎", bg:"linear-gradient(145deg,#3d0052,#9b00c9)", img:"assets/art-7.jpg"},
    seven:   {emoji:"7️⃣", name:"7 الملوكي", cat:"slots", syms:["7️⃣","🍒","🍋","🍊","🍇"], hot:"7️⃣", bg:"linear-gradient(145deg,#6b0000,#d00000)", img:"assets/art-8.jpg"},
    dragon:  {emoji:"🐉", name:"التنين الذهبي", cat:"slots", syms:["🐉","🔥","🪙","🐲","⛩️"], hot:"🐉", bg:"linear-gradient(145deg,#003d00,#009900)", img:"assets/art-9.jpg"},
    cleopatra: {emoji:"👑", name:"ملكة مصر", cat:"slots", syms:["👑","💎","🏺","🐪","✨"], hot:"👑", bg:"linear-gradient(145deg,#5c0036,#b0005e)", img:"assets/art-10.jpg"},
    sinbad:  {emoji:"🧕", name:"سندباد البحر", cat:"slots", syms:["🧕","⚔️","💰","🚢","🐚"], hot:"🧕", bg:"linear-gradient(145deg,#002d5e,#0099cc)", img:"assets/art-11.jpg"},
    wheel:   {emoji:"🎡", name:"الروليت", cat:"wheel", syms:["🔴","⚫","🟢"], hot:"🟢", bg:"linear-gradient(145deg,#002d5e,#005ecc)", img:"assets/art-12.jpg"}
  }; // trial27: صور أصلية بحال الصور لي صيفط
  // --- trial26: game window (modal) ---
  var GAME_WINDOW_TITLES = {farm:"🌱 المزرعة", ludo:"👑 لودو", snakes:"🐍 سلم وثعبان", dice:"🎲 النرد"};
  var GAME_WINDOW_BOXES = {farm:"farmBox", ludo:"ludoBox", snakes:"snakesBox", dice:"diceBox"};
  function openGameWindow(kind){
    gameWinOpen = true; gameWinKind = kind; slotMsg = "";
    if(bgOn && kind === "slots") startBgMusic(slotTheme);
    var m = document.getElementById("gameModal"); if(!m) return;
    var tt = document.getElementById("gameModalTitle"); if(tt) tt.textContent = (kind === "slots" ? (SLOT_THEMES[slotTheme].emoji + " " + SLOT_THEMES[slotTheme].name) : (GAME_WINDOW_TITLES[kind]||"🎮"));
    m.style.display = "flex";
    var cb = document.getElementById("gameModalClose");
    if(cb && !cb.dataset.bound){ cb.dataset.bound = "1"; cb.addEventListener("click", closeGameWindow); }
    refreshGameWindow();
  }
  function closeGameWindow(){
    gameWinOpen = false; gameWinKind = null; stopBgMusic();
    var m = document.getElementById("gameModal"); if(m) m.style.display = "none";
    var b = document.getElementById("gameModalBody"); if(b) b.innerHTML = "";
  }
  function refreshGameWindow(){
    var b = document.getElementById("gameModalBody"); if(!b) return;
    if(gameWinKind === "slots"){ renderPlay(); return; }
    var boxId = GAME_WINDOW_BOXES[gameWinKind]; if(!boxId) return;
    if(gameWinKind === "farm" && typeof showFarm === "function") showFarm();
    else if(gameWinKind === "ludo" && typeof showLudo === "function") showLudo();
    else if(gameWinKind === "snakes" && typeof showSnakes === "function") showSnakes();
    else if(gameWinKind === "dice" && typeof showDice === "function") showDice();
    var box = document.getElementById(boxId);
    if(box && box.parentNode !== b){ b.innerHTML = ""; b.appendChild(box); }
  }

  // --- trial34: Kraken 5x4 ocean slot like screenshot ---
  var SLOT_EN = {tiger:"GOLDEN TIGER", pharaoh:"PHARAOH TREASURE", kraken:"POWER OF THE KRAKEN", gems:"THE GEM", seven:"ROYAL SEVEN", dragon:"GOLDEN DRAGON", cleopatra:"CLEOPATRA", sinbad:"SINBAD SEA", wheel:"ROULETTE"};
  var slotGridTheme = "";
  function genericGridInit(){
    var t = SLOT_THEMES[slotTheme] || SLOT_THEMES.tiger;
    var syms = t.syms || KRAKEN_SYMS;
    if(!krakenGrid || slotGridTheme !== slotTheme){
      krakenGrid = [];
      for(var r=0;r<4;r++){ for(var c=0;c<5;c++){ krakenGrid.push(syms[Math.floor(Math.random()*syms.length)]); } }
      slotGridTheme = slotTheme;
    }
    return krakenGrid;
  }
  function krakenGridInit(){ return genericGridInit(); }
  function krakenHTML(){
    var t = SLOT_THEMES[slotTheme] || SLOT_THEMES.tiger;
    var en = SLOT_EN[slotTheme] || t.name;
    var grid = genericGridInit();
    var h = '<div class="krakenWrap" dir="ltr">';
    h += '<div class="krakenTop"><span class="krakenCoins">🪙 ' + (settings.coins||0) + '</span><span style="background:rgba(255,255,255,.15);border-radius:8px;padding:4px 10px;font-weight:900;font-size:13px">' + esc(en) + '</span><span style="background:#ffffff22;border-radius:8px;padding:4px 10px;font-weight:900">☰</span></div>';
    h += '<div class="krakenTitle">' + esc(en) + '</div>';
    if(slotTheme === "kraken"){
      h += '<div style="display:grid;grid-template-columns:1fr 1.2fr 1fr;gap:4px;max-width:430px;margin:0 auto"><div class="krakenJack" style="background:#1d4ed8">GRAND<div style="font-size:14px">'+KRAKEN_JACK.GRAND+'</div></div><div class="krakenJack" style="background:#7c3aed">MAJOR<div style="font-size:14px">'+KRAKEN_JACK.MAJOR+'</div></div><div class="krakenJack" style="background:#059669">MINI<div style="font-size:14px">'+KRAKEN_JACK.MINI+'</div></div></div>';
      h += '<div style="font-size:11px;opacity:.9;margin-top:2px">MINOR '+KRAKEN_JACK.MINOR+' &nbsp;•&nbsp; 1024 Ways &nbsp;•&nbsp; display only, max win x20</div>';
    } else {
      h += '<div class="krakenJack" style="background:linear-gradient(90deg,#92400e,#d97706);max-width:430px;margin:0 auto">MAX WIN x20 &nbsp;•&nbsp; 5x4</div>';
    }
    if(t && t.img) h += '<img src="'+t.img+'" alt="" style="width:100%;max-width:420px;border-radius:12px;border:3px solid gold;margin:6px auto 2px;display:block">';
    h += '<div class="krakenGrid" id="krakenGrid">';
    for(var i=0;i<grid.length;i++){ h += '<div class="krakenCell">'+esc(String(grid[i]))+'</div>'; }
    h += '</div>';
    h += '<div style="font-weight:900;letter-spacing:1px">TOTAL WIN ' + (krakenWin>0 ? '+'+krakenWin : '0') + '</div>';
    h += '<div class="krakenBetRow"><span class="krakenBetBox" style="font-size:10px">TOTAL BET '+slotBet+'</span><button type="button" class="krakenBtn" data-k="minus">−</button><button type="button" class="krakenBtn" data-k="plus">+</button><button type="button" class="krakenBtn" data-k="fast" style="background:'+(krakenFast?'#22c55e':'#6b21a8')+'">FAST</button><button type="button" class="krakenBtn" data-k="auto" style="background:'+(krakenAuto?'#ef4444':'#6b21a8')+'">AUTO</button><button type="button" class="krakenSpin" data-k="spin">SPIN</button></div>';
    h += '<div style="margin-top:6px"><button type="button" class="btnGhost" data-act="toggleMusic">'+(bgOn ? "🔇 موسيقى: خدام" : "🎵 موسيقى: مطفية")+'</button></div>';
    if(slotMsg) h += '<div style="color:#0f0;margin-top:8px;font-weight:bold;font-size:19px">'+esc(slotMsg)+'</div>';
    h += '</div>';
    return h;
  }
  function krakenBind(b){
    b.querySelectorAll('[data-k]').forEach(function(x){
      x.addEventListener("click", function(){
        var k = x.getAttribute("data-k");
        if(k==="spin") spinKraken();
        else if(k==="minus"){ slotBet = Math.max(10, slotBet-10); renderPlay(); }
        else if(k==="plus"){ slotBet = Math.min(500, slotBet+10); renderPlay(); }
        else if(k==="fast"){ krakenFast = !krakenFast; renderPlay(); }
        else if(k==="auto"){ krakenAuto = !krakenAuto; if(!krakenAuto && krakenAutoTimer){ clearInterval(krakenAutoTimer); krakenAutoTimer=null; } renderPlay(); if(krakenAuto){ try{ tickSound(); }catch(e){} spinKraken(); } }
      });
    });
    var tm = b.querySelector('[data-act="toggleMusic"]'); if(tm) tm.addEventListener("click", toggleMusic);
  }
  function spinKraken(){
    if(krakenSpinning) return;
    if((settings.coins||0) < slotBet){ slotMsg = "⛔ ما عندكش كوينز كفاية"; renderPlay(); return; }
    var t = SLOT_THEMES[slotTheme] || SLOT_THEMES.tiger;
    var syms = t.syms || KRAKEN_SYMS;
    krakenSpinning = true;
    settings.coins -= slotBet; saveSettings(settings); syncCoinsCloud(); krakenWin = 0;
    var ticks = 0;
    var b = document.getElementById("gameModalBody");
    var iv = setInterval(function(){
      try{ tickSound(); }catch(e){}
      krakenGrid = [];
      for(var i=0;i<20;i++){ krakenGrid.push(syms[Math.floor(Math.random()*syms.length)]); }
      if(b){
        var cells = b.querySelectorAll(".krakenCell");
        cells.forEach(function(cell, idx){ cell.textContent = krakenGrid[idx]; cell.classList.remove("winch"); });
      }
      ticks++;
      var limit = krakenFast ? 6 : 12;
      if(ticks >= limit){
        clearInterval(iv);
        var counts = {};
        krakenGrid.forEach(function(sym){ counts[sym] = (counts[sym]||0)+1; });
        var bestSym = null, bestN = 0;
        Object.keys(counts).forEach(function(sym){ if(counts[sym] > bestN){ bestN = counts[sym]; bestSym = sym; } });
        var win = 0;
        if(bestN >= 12){ win = slotBet*20; slotMsg = "🔥 JACKPOT! +"+win+" 🪙"; }
        else if(bestN >= 10){ win = slotBet*10; slotMsg = "🎉 BIG WIN! +"+win+" 🪙"; }
        else if(bestN >= 8){ win = slotBet*3; slotMsg = "👍 ربح! +"+win+" 🪙"; }
        else if(bestN >= 6){ win = slotBet*2; slotMsg = "👍 +"+win+" 🪙"; }
        else slotMsg = "😢 خسرتي "+slotBet+" 🪙 — عاود SPIN";
        krakenWin = win;
        if(win>0){
          try{ winJingle(); }catch(e){}
          settings.coins += win; saveSettings(settings); syncCoinsCloud();
          if(b){ b.querySelectorAll(".krakenCell").forEach(function(cell){ if(cell.textContent === String(bestSym)) cell.classList.add("winch"); }); }
        }
        krakenSpinning = false;
        renderPlay();
        if(krakenAuto){
          if(krakenAutoTimer) clearInterval(krakenAutoTimer);
          krakenAutoTimer = setTimeout(function(){ if(krakenAuto) spinKraken(); }, krakenFast?700:1300);
        }
      }
    }, krakenFast ? 90 : 140);
  }

  function renderPlay(){
    var b = document.getElementById("gameModalBody"); if(!b) return;
    if((SLOT_THEMES[slotTheme]||{}).cat === "slots"){ b.innerHTML = krakenHTML(); krakenBind(b); return; }
    var t = SLOT_THEMES[slotTheme] || SLOT_THEMES.tiger;
    var h = '<div class="krakenWrap" dir="ltr">';
    h += '<div class="krakenTop"><span class="krakenCoins">🪙 '+(settings.coins||0)+'</span><span style="background:rgba(255,255,255,.15);border-radius:8px;padding:4px 10px;font-weight:900;font-size:13px">ROULETTE</span><span style="background:#ffffff22;border-radius:8px;padding:4px 10px;font-weight:900">☰</span></div>';
    h += '<div class="krakenTitle">ROULETTE</div>';
    h += '<div style="font-size:13px;color:#fff;opacity:.95">رصيدك 🪙 '+(settings.coins||0)+' • الرهان '+slotBet+' 🪙 — ربح حقيقي حسب الرهان</div>';
    if(t.img) h += '<img src="'+t.img+'" alt="" style="width:100%;max-width:320px;border-radius:14px;border:3px solid gold;display:block;margin:0 auto 8px">';
    h += '<div style="font-size:56px;text-shadow:0 4px 10px #000;animation:diceFloat 2s infinite;display:inline-block">' + t.emoji + '</div>';
    h += '<div style="color:#fff;margin:4px 0">الرصيد: 🪙 <b>' + (settings.coins||0) + '</b></div>';
    h += '<div id="slotReels" class="reel3">' + slotReels.join(" ") + '</div>';
    h += '<div style="margin:8px 0"><button type="button" class="btnGhost" data-act="slotBet" data-b="10">10</button> <button type="button" class="btnGhost" data-act="slotBet" data-b="20">20</button> <button type="button" class="btnGhost" data-act="slotBet" data-b="50">50</button> <span style="color:#fff">الرهان: ' + slotBet + ' 🪙</span></div>';
    if(t.cat === "wheel"){ h += '<button type="button" class="btnGhost" data-act="spinWheel" data-c="🔴">🔴 أحمر</button> <button type="button" class="btnGhost" data-act="spinWheel" data-c="⚫">⚫ أسود</button>'; }
    else { h += '<button type="button" class="spinReal" data-act="spinSlot">SPIN 🎰</button>'; }
    h += '<div style="margin-top:6px"><button type="button" class="btnGhost" data-act="toggleMusic">' + (bgOn ? "🔇 موسيقى: خدام" : "🎵 موسيقى: مطفية") + '</button></div>';
    if(slotMsg) h += '<div id="slotMsg" class="bigwin" style="color:#0f0;margin-top:10px;font-weight:bold;font-size:19px">' + esc(slotMsg) + '</div>';
    h += '</div>';
    b.innerHTML = h;
    b.querySelectorAll('[data-act="slotBet"]').forEach(function(x){ x.addEventListener("click", function(){ slotBet = parseInt(x.getAttribute("data-b"),10)||10; renderPlay(); }); });
    var sp = b.querySelector('[data-act="spinSlot"]'); if(sp) sp.addEventListener("click", spinSlot);
    b.querySelectorAll('[data-act="spinWheel"]').forEach(function(x){ x.addEventListener("click", function(){ spinWheel(x.getAttribute("data-c")); }); });
    var tm = b.querySelector('[data-act="toggleMusic"]'); if(tm) tm.addEventListener("click", toggleMusic);
  }
  function showSlotsCenter(){ slotsOpen = !slotsOpen; slotMsg = ""; renderSlotsBox(); }
  // --- trial28: music for each game (original WebAudio, no files) ---
  var bgCtx = null, bgTimer = null, bgOn = false, bgIdx = 0, bgTheme = "";
  var MUSIC = {
    tiger:   {tempo: 220, notes: [523,659,784,659,880,784,659,523], wave: "triangle"},
    pharaoh: {tempo: 340, notes: [392,440,466,440,392,349,392,440], wave: "sine"},
    kraken:  {tempo: 400, notes: [220,262,196,262,220,165,196,220], wave: "sine"},
    gems:    {tempo: 260, notes: [784,988,1175,988,1319,1175,988,784], wave: "sine"},
    seven:   {tempo: 200, notes: [523,523,523,659,523,784,659,523], wave: "square"},
    dragon:  {tempo: 180, notes: [587,698,880,698,587,523,587,698], wave: "triangle"},
    cleopatra:{tempo: 300, notes: [440,466,523,466,440,392,349,392], wave: "sine"},
    sinbad:  {tempo: 240, notes: [392,523,659,523,587,523,466,587], wave: "triangle"},
    wheel:   {tempo: 280, notes: [523,587,659,587,784,659,587,523], wave: "triangle"}
  };
  function bgAudio(){ if(!bgCtx){ try{ bgCtx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } if(bgCtx && bgCtx.state === "suspended") bgCtx.resume(); return bgCtx; }
  function bgNote(freq){
    var ctx = bgAudio(); if(!ctx) return;
    var cfg = MUSIC[bgTheme] || MUSIC.tiger;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = cfg.wave; o.frequency.value = freq;
    g.gain.setValueAtTime(0.06, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.25);
  }
  function stopBgMusic(){ if(bgTimer){ clearInterval(bgTimer); bgTimer = null; } bgOn = false; }
  function startBgMusic(theme){
    bgTheme = theme || slotTheme; stopBgMusic(); bgAudio(); bgOn = true; bgIdx = 0;
    var cfg = MUSIC[bgTheme] || MUSIC.tiger;
    bgTimer = setInterval(function(){ if(!bgOn) return; bgNote(cfg.notes[bgIdx % cfg.notes.length]); bgIdx++; }, cfg.tempo);
  }
  function toggleMusic(){
    if(bgOn){ stopBgMusic(); }
    else { startBgMusic(slotTheme); }
    var b = document.getElementById("gameModalBody");
    if(b) renderPlay();
  }
  function winJingle(){
    var ctx = bgAudio(); if(!ctx) return;
    [523,659,784,1047].forEach(function(f,i){
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.09, ctx.currentTime + i*0.13);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i*0.13 + 0.3);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + i*0.13); o.stop(ctx.currentTime + i*0.13 + 0.32);
    });
  }
  function tickSound(){
    var ctx = bgAudio(); if(!ctx) return;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "square"; o.frequency.value = 900;
    g.gain.setValueAtTime(0.04, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.07);
  }
  function slotCardStyle(bg){ return "background:" + (bg||"linear-gradient(145deg,#3b2a06,#7a5c00)") + ";border:3px solid gold;border-radius:14px;padding:12px 4px 8px;display:inline-block;width:47%;text-align:center;cursor:pointer;vertical-align:top;margin:1%;box-shadow:0 4px 14px rgba(0,0,0,.7),0 0 10px rgba(255,215,0,.35);animation:heroFloat 3.5s ease-in-out infinite"; }
  function renderSlotsBox(){
    var box = document.getElementById("slotsBox"); if(!box) return;
    if(!slotsOpen){ box.innerHTML = ""; return; }
    var keys = Object.keys(SLOT_THEMES).filter(function(k){ var t = SLOT_THEMES[k]; return slotFilter === "all" || (slotFilter === "slots" && t.cat === "slots") || (slotFilter === "wheel" && t.cat === "wheel"); });
    var h = '<div style="background:rgba(0,0,0,.45);border-radius:14px;padding:12px;margin-top:10px">';
    h += '<h4 style="margin:0 0 8px;text-align:center;color:gold">🎰 مركز الألعاب — الرصيد: 🪙 ' + (settings.coins||0) + '</h4>';
    h += '<div style="text-align:center;margin-bottom:8px"><button type="button" class="btnGhost" data-act="slotTab" data-f="all">الكل</button> <button type="button" class="btnGhost" data-act="slotTab" data-f="slots">سلوت</button> <button type="button" class="btnGhost" data-act="slotTab" data-f="wheel">روليت</button></div>';
    if(slotFilter === "all"){
      h += '<div style="' + slotCardStyle("linear-gradient(145deg,#004d26,#00994d)") + '" data-act="goGame" data-g="farm"><div style="font-size:34px">🌱</div><div style="color:#fff;font-weight:bold;font-size:13px">المزرعة</div></div>';
      h += '<div style="' + slotCardStyle("linear-gradient(145deg,#4d0000,#990000)") + '" data-act="goGame" data-g="ludo"><div style="font-size:34px">👑</div><div style="color:#fff;font-weight:bold;font-size:13px">لودو</div></div>';
      h += '<div style="' + slotCardStyle("linear-gradient(145deg,#2d004d,#6600a3)") + '" data-act="goGame" data-g="snakes"><div style="font-size:34px">🐍</div><div style="color:#fff;font-weight:bold;font-size:13px">سلم وثعبان</div></div>';
      h += '<div style="' + slotCardStyle("linear-gradient(145deg,#4d3b00,#997a00)") + '" data-act="goGame" data-g="dice"><div style="font-size:34px">🎲</div><div style="color:#fff;font-weight:bold;font-size:13px">النرد</div></div>';
    }
    keys.forEach(function(k){ var t = SLOT_THEMES[k]; h += '<div style="' + slotCardStyle(t.bg) + '" data-act="slotPick" data-t="' + k + '">' + (t.img ? '<img src="'+t.img+'" alt="" style="width:92%;border-radius:10px;display:block;margin:0 auto 6px;border:2px solid gold">' : '') + '<div style="font-size:36px;text-shadow:0 2px 6px #000">' + t.emoji + '</div><div style="color:#fff;font-weight:bold;font-size:13px;text-shadow:0 1px 3px #000">' + t.name + '</div></div>'; });
    h += '<div style="text-align:center"><div style="color:gold;font-weight:bold;margin:6px 0">' + SLOT_THEMES[slotTheme].emoji + ' ' + SLOT_THEMES[slotTheme].name + '</div>';
    h += '<div style="color:#fff;font-size:13px;margin:4px 0">5x4 • SPIN / FAST / AUTO • الحد الأقصى ×20 ديال الرهان</div>';
    h += '<button type="button" class="krakenSpin" data-act="openPlay">العب الآن 🎰</button>';
    if(slotMsg) h += '<div id="slotMsg" class="bigwin" style="color:#0f0;margin-top:8px;font-weight:bold;font-size:17px">' + esc(slotMsg) + '</div>';
    h += '</div></div>';
    box.innerHTML = h;
    box.querySelectorAll('[data-act="slotPick"]').forEach(function(b){ b.addEventListener("click", function(){ slotTheme = b.getAttribute("data-t"); var t2 = SLOT_THEMES[slotTheme]; slotReels = [t2.syms[0], t2.syms[1], t2.syms[2]]; slotMsg = ""; krakenWin = 0; openGameWindow("slots"); }); });
    box.querySelectorAll('[data-act="slotTab"]').forEach(function(b){ b.addEventListener("click", function(){ slotFilter = b.getAttribute("data-f"); renderSlotsBox(); }); });
    box.querySelectorAll('[data-act="slotBet"]').forEach(function(b){ b.addEventListener("click", function(){ slotBet = parseInt(b.getAttribute("data-b"),10)||10; renderSlotsBox(); }); });
    box.querySelectorAll('[data-act="goGame"]').forEach(function(b){ b.addEventListener("click", function(){ var g = b.getAttribute("data-g"); openGameWindow(g); }); });
    var op = box.querySelector('[data-act="openPlay"]'); if(op) op.addEventListener("click", function(){ openGameWindow("slots"); });
    var sp = box.querySelector('[data-act="spinSlot"]'); if(sp) sp.addEventListener("click", spinSlot);
    box.querySelectorAll('[data-act="spinWheel"]').forEach(function(b){ b.addEventListener("click", function(){ spinWheel(b.getAttribute("data-c")); }); });
  }
  function updateCoinsUI(){ if(gameWinOpen && gameWinKind === "slots"){ renderPlay(); return; } var el = document.getElementById("slotsBox"); if(el) renderSlotsBox(); }
  function spinSlot(){
    if(slotSpinning) return;
    if((settings.coins||0) < slotBet){ slotMsg = "⛔ ما عندكش كوينز كفاية"; renderSlotsBox(); return; }
    slotSpinning = true; SLOT_THEMES[slotTheme] = SLOT_THEMES[slotTheme] || SLOT_THEMES.tiger;
    var t = SLOT_THEMES[slotTheme];
    settings.coins -= slotBet; saveSettings(settings); syncCoinsCloud();
    var ticks = 0; var reels = document.getElementById("slotReels"); if(reels) reels.classList.add("spinning");
    var iv = setInterval(function(){
      try{ tickSound(); }catch(e){}
      slotReels = [1,2,3].map(function(){ return t.syms[Math.floor(Math.random()*t.syms.length)]; });
      if(reels) reels.textContent = slotReels.join(" ");
      ticks++;
      if(ticks >= 7){
        clearInterval(iv);
        var win = 0;
        var isHot = (slotReels[0] === t.hot && slotReels[0] === slotReels[1] && slotReels[1] === slotReels[2]);
        if(isHot){ win = slotBet * 20; slotMsg = "🔥 JACKPOT! +" + win + " 🪙"; }
        else if(slotReels[0] === slotReels[1] && slotReels[1] === slotReels[2]){ win = slotBet * 10; slotMsg = "🎉 BIG WIN! +" + win + " 🪙"; }
        else if(slotReels[0] === slotReels[1] || slotReels[1] === slotReels[2] || slotReels[0] === slotReels[2]){ win = slotBet * 2; slotMsg = "👍 زوج! +" + win + " 🪙"; }
        else slotMsg = "😢 خسرتي " + slotBet + " 🪙 — عاود";
        if(win > 0){ try{ winJingle(); }catch(e){} settings.coins += win; saveSettings(settings); syncCoinsCloud(); }
        slotSpinning = false; if(reels) reels.classList.remove("spinning"); updateCoinsUI();
      }
    }, 130);
  }
  function spinWheel(choice){
    if((settings.coins||0) < slotBet){ slotMsg = "⛔ ما عندكش كوينز كفاية"; renderSlotsBox(); return; }
    settings.coins -= slotBet; saveSettings(settings); syncCoinsCloud();
    var outcome = ["🔴","⚫","🟢"][Math.floor(Math.random()*3)];
    slotReels = [outcome];
    var win = (outcome === choice) ? slotBet * 2 : 0;
    if(win > 0){ settings.coins += win; slotMsg = "🎉 " + outcome + " ربحتي +" + win + " 🪙"; } else slotMsg = "😢 طلع " + outcome + " — خسرتي " + slotBet + " 🪙";
    saveSettings(settings); syncCoinsCloud(); updateCoinsUI();
  }
  function startGame(){
    var q = QUESTIONS[Math.floor(Math.random()*QUESTIONS.length)];
    gameState = {q:q, answered:false, streak: gameState&&gameState.streak||0, left:10};
    renderGame();
    if(gameTimer) clearInterval(gameTimer);
    gameTimer = setInterval(function(){
      if(!gameState) { if(gameTimer){clearInterval(gameTimer); gameTimer=null;} return; }
      gameState.left--;
      var t = document.getElementById('gameTime');
      if(t) t.textContent = '⏰ ' + gameState.left + ' ثانية';
      if(gameState.left <= 0){
        clearInterval(gameTimer); gameTimer=null;
        if(!gameState.answered){ gameState.answered=true; var m=document.getElementById('gameMsg'); if(m) m.textContent='سالا الوقت! الجواب: '+gameState.q.o[gameState.q.a]; }
        if(gameState){ gameState.streak=0; }
        setTimeout(function(){ gameState=null; var b=document.getElementById('gameBox'); if(b) b.innerHTML=''; renderRoom(); }, 2500);
      }
    }, 1000);
  }
  function renderGame(){
    var box = document.getElementById('gameBox'); if(!box) return;
    if(!gameState){ box.innerHTML=''; return; }
    var h = '<div class="realWrap">' + '<div class="krakenTop"><span class="krakenCoins">🪙 '+(settings.coins||0)+'</span><span style="background:rgba(255,255,255,.15);border-radius:8px;padding:4px 10px;font-weight:900;font-size:13px">QUIZ</span><span style="background:#ffffff22;border-radius:8px;padding:4px 10px;font-weight:900">☰</span></div><div class="krakenTitle">QUIZ</div>' + '<h3 style="color:gold;margin:4px 0">لعبة 🎲 🏆 — كويز واقعي</h3><p id="gameTime">⏰ '+(gameState.left||10)+' ثانية</p><p style="font-size:18px;color:#fff">'+esc(gameState.q.q)+'</p><div class="gameOpts">';
    gameState.q.o.forEach(function(opt,i){ h += '<button type="button" data-gopt="'+i+'">'+esc(opt)+'</button>'; });
    h += '</div><p class="meta" id="gameMsg"></p></div>';
    box.innerHTML = h;
    box.querySelectorAll('[data-gopt]').forEach(function(b){ b.addEventListener('click', function(){ answerGame(parseInt(b.getAttribute('data-gopt'),10)); }); });
  }
  function answerGame(i){
    if(!gameState || gameState.answered) return;
    gameState.answered = true;
    if(gameTimer){ clearInterval(gameTimer); gameTimer=null; }
    var msg = document.getElementById('gameMsg');
    if(i === gameState.q.a){
      gameState.streak = (gameState.streak||0)+1;
      var win = 10 + (gameState.streak-1)*5;
      settings.coins = (settings.coins||0)+win; saveSettings(settings); syncCoinsCloud();
      if(msg) msg.textContent='جواب صحيح! ربحتي '+win+' 🪙 🔥 '+gameState.streak;
    } else {
      gameState.streak = 0;
      if(msg) msg.textContent='خطأ، الجواب الصحيح: '+gameState.q.o[gameState.q.a];
    }
    setTimeout(function(){ gameState=null; var box=document.getElementById('gameBox'); if(box) box.innerHTML=''; renderRoom(); }, 2500);
  }
  function showRecharge(){
    var box = document.getElementById('rechargeBox'); if(!box) return;
    var packs = [{n:100,price:10},{n:500,price:40},{n:1000,price:70}];
    var h = '<div class="card" style="margin-top:10px"><h3>شحن الكوينز 💳</h3><p class="meta">تجريبي دابا — الدفع الحقيقي خاصو بوابة دفع.</p>';
    packs.forEach(function(pk,i){ h += '<button type="button" class="btnPrimary" style="margin:6px 0;width:100%" data-pack="'+i+'">'+pk.n+' كوينز — '+pk.price+' درهم</button>'; });
    h += '<p class="meta" id="rechargeMsg"></p></div>';
    box.innerHTML = h;
    box.querySelectorAll('[data-pack]').forEach(function(b){ b.addEventListener('click', function(){ var pk = packs[parseInt(b.getAttribute('data-pack'),10)]; settings.coins = (settings.coins||0)+pk.n; saveSettings(settings); syncCoinsCloud(); var m=document.getElementById('rechargeMsg'); if(m) m.textContent='تزادو '+pk.n+' كوينز (تجريبي) — رصيدك: '+settings.coins+' 🪙'; renderRoom(); }); });
  }
  function showDice(){
    var box = document.getElementById('diceBox'); if(!box) return;
    if((settings.coins||0) < 10){ box.innerHTML='<div class="card" style="margin-top:10px"><p class="meta">خاصك 10 كوينز على الأقل — العب الأسئلة ولا اشحن.</p></div>'; return; }
    var bets=[10,20,50,100];
    var h='<div class="realWrap">' + '<div class="krakenTop"><span class="krakenCoins">🪙 '+(settings.coins||0)+'</span><span style="background:rgba(255,255,255,.15);border-radius:8px;padding:4px 10px;font-weight:900;font-size:13px">DICE</span><span style="background:#ffffff22;border-radius:8px;padding:4px 10px;font-weight:900">☰</span></div><div class="krakenTitle">DICE</div>' + '<h3 style="color:gold;margin:4px 0">نرد 🎲 — حس واقعي</h3><p>رهن كوينز، رمي جوج نردات: 7 تربح ×2، 11 تربح ×3، زوج تربح ×2.</p><div class="feltDice">';
    bets.forEach(function(b,i){ h+='<button type="button" class="btnPrimary" style="margin:6px 0;width:100%" data-bet="'+i+'">رهن '+b+' 🪙</button>'; });
    h+='<p id="diceMsg" style="font-size:32px;text-align:center;margin:10px 0"><span class="diceFace">\u2680</span><span class="diceFace" style="animation-delay:.3s">\u2680</span></p><p id="diceInfo" style="color:#fff"></p></div></div>';
    box.innerHTML=h;
    box.querySelectorAll('[data-bet]').forEach(function(b){ b.addEventListener('click', function(){ var bet=bets[parseInt(b.getAttribute('data-bet'),10)]; if((settings.coins||0)<bet) return; settings.coins-=bet; var d1=1+Math.floor(Math.random()*6); var d2=1+Math.floor(Math.random()*6); var total=d1+d2; var mult=1; if(total===11) mult=3; else if(total===7||d1===d2) mult=2; if(mult>1){ settings.coins+=bet*mult; } saveSettings(settings); syncCoinsCloud(); renderRoom(); showDice(); var msg=document.getElementById('diceMsg'); var info=document.getElementById('diceInfo'); if(msg){ msg.innerHTML='<span class="diceFace diceRoll">\u2680</span><span class="diceFace diceRoll">\u2680</span>'; var _f1=msg.children[0], _f2=msg.children[1], _ti=0; var _iv=setInterval(function(){ try{tickSound();}catch(e){} _f1.textContent=DICE_FACES[Math.floor(Math.random()*6)]; _f2.textContent=DICE_FACES[Math.floor(Math.random()*6)]; _ti++; if(_ti>=6){ clearInterval(_iv); _f1.textContent=DICE_FACES[d1-1]; _f2.textContent=DICE_FACES[d2-1]; _f1.classList.remove('diceRoll'); _f2.classList.remove('diceRoll'); if(info) info.textContent = mult>1 ? 'ربحتي ×'+mult+'! الرصيد: '+settings.coins+' 🪙' : d1+' + '+d2+' = '+total+' — خسرتي '+bet+'، الرصيد: '+settings.coins+' 🪙'; } },110); } }); });
  }

  var FARMS = [
    {id:"wheat", name:"قمح", emoji:"🌾", cost:5, secs:30, win:25},
    {id:"carrot", name:"جزر", emoji:"🥕", cost:10, secs:60, win:60},
    {id:"tomato", name:"طماطم", emoji:"🍅", cost:20, secs:120, win:140}
  ];
  var farmCrop = "wheat";
  var farmTimer = null;
  function farmPlots(){ if(!settings.farm || !settings.farm.length) settings.farm = [null,null,null,null,null,null]; return settings.farm; }
  function farmCropById(id){ for(var i=0;i<FARMS.length;i++) if(FARMS[i].id===id) return FARMS[i]; return FARMS[0]; }
  function showFarm(){ renderFarm(); }
  function renderFarm(){
    var box = document.getElementById('farmBox'); if(!box) return;
    var plots = farmPlots();
    var h = '<div class="realWrap">' + '<div class="krakenTop"><span class="krakenCoins">🪙 '+(settings.coins||0)+'</span><span style="background:rgba(255,255,255,.15);border-radius:8px;padding:4px 10px;font-weight:900;font-size:13px">BAHJAWI FARM</span><span style="background:#ffffff22;border-radius:8px;padding:4px 10px;font-weight:900">☰</span></div><div class="krakenTitle">BAHJAWI <b>FARM</b></div>' + '<img class="heroArt" src="'+(GAME_ART.farm||'')+'" alt=""><h3 style="color:gold;margin:4px 0">🌱 مزرعة بهجاوي — واقعية</h3><p>اختار المحصول، دوس على قطعة خاوية باش تزرع، وخليها تكبر. ملي تولي ✨ دوس عليها باش تحصد وتربح.</p><div class="controls">';
    FARMS.forEach(function(c){ h += '<button type="button" class="ctl' + (farmCrop===c.id?' on':'') + '" data-fcrop="'+c.id+'">'+c.emoji+' '+c.name+'<br><small>'+c.cost+' 🪙 • '+c.secs+' ث • +'+c.win+'</small></button>'; });
    h += '</div><div class="farmGrid">';
    var now = Date.now();
    for(var i=0;i<6;i++){
      var pl = plots[i];
      if(!pl){ h += '<button type="button" class="farmPlot" data-fplot="'+i+'">🌱<small>قطعة '+(i+1)+'<br>اضغط للزرع</small></button>'; }
      else {
        var c = farmCropById(pl.crop); var left = Math.max(0, Math.ceil((pl.readyAt - now)/1000));
        if(left<=0){ h += '<button type="button" class="farmPlot ready" data-fplot="'+i+'">✨ '+c.emoji+'<small>جاهز! حصاد +'+c.win+' 🪙</small></button>'; }
        else { h += '<button type="button" class="farmPlot" data-fplot="'+i+'" disabled>'+c.emoji+'<small>'+c.name+'<br>⏰ '+left+' ث</small></button>'; }
      }
    }
    h += '</div><p class="meta" id="farmMsg"></p></div>';
    box.innerHTML = h;
    box.querySelectorAll('[data-fcrop]').forEach(function(b){ b.addEventListener('click', function(){ farmCrop = b.getAttribute('data-fcrop'); renderFarm(); }); });
    box.querySelectorAll('[data-fplot]').forEach(function(b){ b.addEventListener('click', function(){ farmTap(parseInt(b.getAttribute('data-fplot'),10)); }); });
    if(farmTimer) clearInterval(farmTimer);
    farmTimer = setInterval(function(){ if(document.getElementById('farmBox')) renderFarm(); else if(farmTimer){ clearInterval(farmTimer); farmTimer=null; } }, 1000);
  }
  function farmTap(i){
    var plots = farmPlots(); var pl = plots[i]; var now = Date.now();
    if(!pl){
      var c = farmCropById(farmCrop);
      if((settings.coins||0) < c.cost){ var m=document.getElementById('farmMsg'); if(m) m.textContent='خاصك '+c.cost+' كوينز — العب الأسئلة ولا اشحن.'; return; }
      settings.coins -= c.cost; plots[i] = {crop:c.id, readyAt: now + c.secs*1000}; saveSettings(settings); syncCoinsCloud(); renderRoom(); showFarm();
    } else {
      var cc = farmCropById(pl.crop);
      if(now >= pl.readyAt){ settings.coins = (settings.coins||0) + cc.win; plots[i]=null; saveSettings(settings); syncCoinsCloud(); renderRoom(); showFarm(); var m2=document.getElementById('farmMsg'); if(m2) m2.textContent='حصدتي '+cc.name+'! +'+cc.win+' 🪙 — الرصيد: '+settings.coins+' 🪙'; }
    }
  }


  var LUDO_PLAYERS = [
    {id:"you", name:"نتا", emoji:"🔴"},
    {id:"ai1", name:"سالم", emoji:"🟢"},
    {id:"ai2", name:"ليلى", emoji:"🔵"},
    {id:"ai3", name:"كريم", emoji:"🟡"}
  ];
  var LUDO_FEE = 20, LUDO_WIN = 50, LUDO_GOAL = 57;
  var ludoState = null;
  var ludoTimer = null;
  function ludoName(id){ for(var i=0;i<LUDO_PLAYERS.length;i++) if(LUDO_PLAYERS[i].id===id) return LUDO_PLAYERS[i]; return LUDO_PLAYERS[0]; }
  function showLudo(){ renderLudo(); }
  function renderLudo(){
    var box = document.getElementById('ludoBox'); if(!box) return;
    var h = '<div class="realWrap">' + '<div class="krakenTop"><span class="krakenCoins">🪙 '+(settings.coins||0)+'</span><span style="background:rgba(255,255,255,.15);border-radius:8px;padding:4px 10px;font-weight:900;font-size:13px">BAHJAWI LUDO</span><span style="background:#ffffff22;border-radius:8px;padding:4px 10px;font-weight:900">☰</span></div><div class="krakenTitle">BAHJAWI <b>LUDO</b></div>' + '<img class="heroArt" src="'+(GAME_ART.ludo||'')+'" alt=""><h3 style="color:gold;margin:4px 0">👑 لودو بهجاوي — واقعي</h3><p>4 لاعبين: نتا ضد 3. الدخول 20 🪙، خاصك 6 باش تخرج من القاعدة، ملي تطيح على خصم كترجعو للقاعدة وتربح +5 🪙. الأول يوصل 57 كيربح +50 🪙.</p>';
    if(!ludoState || !ludoState.playing){
      h += '<p id="ludoDice">🎲</p><button type="button" class="krakenSpin" style="margin:6px 0;width:100%" data-lstart="1">ابدأ لعبة — 20 🪙</button><p class="meta" id="ludoMsg">' + (ludoState ? esc(ludoState.msg||'') : '') + '</p></div>';
      box.innerHTML = h;
      var st = box.querySelector('[data-lstart]'); if(st) st.addEventListener('click', startLudo);
      return;
    }
    h += '<p id="ludoDice">🎲 ' + (ludoState.dice||'') + '</p>';
    LUDO_PLAYERS.forEach(function(pl){
      var pos = ludoState.pos[pl.id]||0;
      var pct = Math.round((pos/LUDO_GOAL)*100);
      h += '<div class="ludoRow"><span class="ludoName">' + pl.emoji + ' ' + esc(pl.name) + '</span><div class="ludoTrack"><div class="ludoFill" style="width:' + pct + '%"></div></div><span class="ludoPos">' + pos + '/57</span></div>';
    });
    var yourTurn = (ludoState.turn === 'you');
    h += '<button type="button" class="krakenSpin" style="margin:8px 0;width:100%" data-lroll="1"' + (yourTurn ? '' : ' disabled') + '>رمي النرد 🎲</button>';
    h += '<p class="meta" id="ludoMsg">' + esc(ludoState.msg||'') + '</p></div>';
    box.innerHTML = h;
    var rb = box.querySelector('[data-lroll]'); if(rb) rb.addEventListener('click', rollLudo);
  }
  function startLudo(){
    if((settings.coins||0) < LUDO_FEE){ ludoState = {playing:false, msg:'خاصك 20 كوينز — العب الأسئلة ولا اشحن.'}; renderLudo(); return; }
    if(ludoTimer){ clearTimeout(ludoTimer); ludoTimer=null; }
    settings.coins -= LUDO_FEE; saveSettings(settings); syncCoinsCloud();
    ludoState = {playing:true, pos:{you:0, ai1:0, ai2:0, ai3:0}, turn:'you', dice:0, msg:'دورك! رمي النرد.'};
    renderRoom(); showLudo();
  }
  function ludoMove(pid, dice){
    var pos = ludoState.pos[pid]||0;
    var out = {win:false, captured:false, stayed:false};
    if(pos === 0){
      if(dice !== 6){ out.stayed = true; return out; }
      ludoState.pos[pid] = 1;
    } else {
      if(pos + dice > LUDO_GOAL){ out.stayed = true; return out; }
      ludoState.pos[pid] = pos + dice;
    }
    var np = ludoState.pos[pid];
    if(np >= LUDO_GOAL){ out.win = true; return out; }
    for(var i=0;i<LUDO_PLAYERS.length;i++){
      var other = LUDO_PLAYERS[i].id;
      if(other !== pid && (ludoState.pos[other]||0) === np && np > 0){
        ludoState.pos[other] = 0; out.captured = true;
        if(pid === 'you'){ settings.coins = (settings.coins||0) + 5; saveSettings(settings); syncCoinsCloud(); }
      }
    }
    return out;
  }
  function rollLudo(){
    if(!ludoState || !ludoState.playing || ludoState.turn !== 'you') return;
    var dice = 1 + Math.floor(Math.random()*6);
    ludoState.dice = dice;
    var r = ludoMove('you', dice);
    if(r.win){
      settings.coins = (settings.coins||0) + LUDO_WIN; saveSettings(settings); syncCoinsCloud();
      ludoState.playing = false; ludoState.msg = 'ربحتي! وصلتي 57 🎉 +50 🪙 — الرصيد: ' + settings.coins + ' 🪙';
      renderRoom(); showLudo(); return;
    }
    if(r.stayed){ ludoState.msg = (ludoState.pos.you===0 ? 'رميتي ' + dice + ' — خاصك 6 باش تخرج.' : 'رميتي ' + dice + ' — خاصك الرقم بالضبط باش توصل 57.'); }
    else if(r.captured){ ludoState.msg = 'رميتي ' + dice + ' — قتلتي الخصم! +5 🪙'; }
    else { ludoState.msg = 'رميتي ' + dice + ' — دور الخصوم دابا.'; }
    if(r.captured){ renderRoom(); showLudo(); } else { renderLudo(); }
    if(!ludoState.playing) return;
    ludoState.turn = 'ai1'; renderLudo();
    ludoTimer = setTimeout(function(){ ludoAiStep(1); }, 800);
  }
  function ludoAiStep(idx){
    if(!ludoState || !ludoState.playing) return;
    if(idx >= LUDO_PLAYERS.length){ ludoState.turn = 'you'; ludoState.dice = 0; ludoState.msg = 'دورك عاود! رمي النرد.'; renderLudo(); return; }
    var pid = LUDO_PLAYERS[idx].id;
    var dice = 1 + Math.floor(Math.random()*6);
    ludoState.dice = dice;
    var r = ludoMove(pid, dice);
    var nm = ludoName(pid).name;
    if(r.win){
      ludoState.playing = false;
      ludoState.msg = nm + ' ربح! وصل 57 قبلك — حاول عاود.';
      renderLudo(); return;
    }
    if(r.stayed){ ludoState.msg = nm + ' رمى ' + dice + ' — ما تحركش.'; }
    else if(r.captured){ ludoState.msg = nm + ' رمى ' + dice + ' — قتل بيدقك!'; }
    else { ludoState.msg = nm + ' رمى ' + dice; }
    renderLudo();
    ludoTimer = setTimeout(function(){ ludoAiStep(idx+1); }, 800);
  }

  var SNAKES_FEE = 10, SNAKES_WIN = 30;
  var LADDERS = {2:38, 4:14, 9:31, 21:42, 28:84, 36:44, 51:67, 71:91, 80:100};
  var SNAKES = {16:6, 47:26, 49:11, 56:53, 62:19, 64:60, 87:24, 93:73, 95:75, 98:78};
  var snakesState = null;
  function showSnakes(){ renderSnakes(); }
  function renderSnakes(){
    var box = document.getElementById('snakesBox'); if(!box) return;
    var h = '<div class="realWrap">' + '<div class="krakenTop"><span class="krakenCoins">🪙 '+(settings.coins||0)+'</span><span style="background:rgba(255,255,255,.15);border-radius:8px;padding:4px 10px;font-weight:900;font-size:13px">SNAKES</span><span style="background:#ffffff22;border-radius:8px;padding:4px 10px;font-weight:900">☰</span></div><div class="krakenTitle">SNAKES <b>& LADDERS</b></div>' + '<img class="heroArt" src="'+(GAME_ART.snakes||'')+'" alt=""><h3 style="color:gold;margin:4px 0">🐍 سلم وثعبان — واقعي</h3><p>رمي النرد وتحرك من 1 إلى 100. السلم كيطلعك، الثعبان كينزلك. خاصك الرقم بالضبط باش توصل 100. الدخول 10 🪙 والفائز +30 🪙.</p>';
    if(!snakesState || !snakesState.playing){
      h += '<button type="button" class="krakenSpin" style="margin:6px 0;width:100%" data-sstart="1">ابدأ — 10 🪙</button><p class="meta" id="snakesMsg">' + (snakesState ? esc(snakesState.msg||'') : '') + '</p></div>';
      box.innerHTML = h;
      var st = box.querySelector('[data-sstart]'); if(st) st.addEventListener('click', startSnakes);
      return;
    }
    h += '<div class="snakesBoard">';
    for(var n=100;n>=1;n--){
      var mark = '';
      if(LADDERS[n]) mark = '🪜';
      if(SNAKES[n]) mark = '🐍';
      var cls = (n === snakesState.pos ? 'snakesCell here' : 'snakesCell');
      h += '<div class="' + cls + '">' + n + (mark ? '<br>' + mark : '') + '</div>';
    }
    h += '</div><p style="text-align:center;font-size:28px;margin:4px 0">🎲 ' + (snakesState.dice||'') + ' — المربع: ' + snakesState.pos + '</p>';
    h += '<button type="button" class="krakenSpin" style="margin:6px 0;width:100%" data-sroll="1">رمي النرد 🎲</button><p class="meta" id="snakesMsg">' + esc(snakesState.msg||'') + '</p></div>';
    box.innerHTML = h;
    var rb = box.querySelector('[data-sroll]'); if(rb) rb.addEventListener('click', rollSnakes);
  }
  function startSnakes(){
    if((settings.coins||0) < SNAKES_FEE){ snakesState = {playing:false, msg:'خاصك 10 كوينز — العب الأسئلة ولا اشحن.'}; renderSnakes(); return; }
    settings.coins -= SNAKES_FEE; saveSettings(settings); syncCoinsCloud();
    snakesState = {playing:true, pos:0, dice:0, msg:'رمي النرد باش تبدا من 1.'};
    renderRoom(); showSnakes();
  }
  function rollSnakes(){
    if(!snakesState || !snakesState.playing) return;
    var dice = 1 + Math.floor(Math.random()*6);
    snakesState.dice = dice;
    var np = snakesState.pos + dice;
    if(np > 100){ snakesState.msg = 'رميتي ' + dice + ' — خاصك الرقم بالضبط باش توصل 100.'; renderSnakes(); return; }
    if(np === 100){
      settings.coins = (settings.coins||0) + SNAKES_WIN; saveSettings(settings); syncCoinsCloud();
      snakesState.pos = 100; snakesState.playing = false;
      snakesState.msg = 'وصلتي 100! ربحتي +30 🪙 — الرصيد: ' + settings.coins + ' 🪙';
      renderRoom(); showSnakes(); return;
    }
    if(LADDERS[np]){ np = LADDERS[np]; snakesState.msg = 'رميتي ' + dice + ' — سلم! طلعتي لـ ' + np + ' 🪜'; }
    else if(SNAKES[np]){ np = SNAKES[np]; snakesState.msg = 'رميتي ' + dice + ' — ثعبان! نزلتي لـ ' + np + ' 🐍'; }
    else { snakesState.msg = 'رميتي ' + dice + ' — تحركتي لـ ' + np; }
    if(np === 100){
      settings.coins = (settings.coins||0) + SNAKES_WIN; saveSettings(settings); syncCoinsCloud();
      snakesState.pos = 100; snakesState.playing = false;
      snakesState.msg += ' — ربحتي +30 🪙!';
      renderRoom(); showSnakes(); return;
    }
    snakesState.pos = np; renderSnakes();
  }


  function loveSeat(name){
    if(!name) return;
    if(!settings.seatLikes) settings.seatLikes = {};
    settings.seatLikes[name] = (settings.seatLikes[name]||0) + 1;
    saveSettings(settings); renderRoom();
  }


  var chatRealtimeChannel = null;
  var chatRealtimeRoomId = null;
  function subscribeChatRealtime(roomId){
    if(!sbClient || !roomId) return;
    if(chatRealtimeRoomId === roomId && chatRealtimeChannel) return;
    try{
      if(chatRealtimeChannel){ sbClient.removeChannel(chatRealtimeChannel); chatRealtimeChannel = null; }
      chatRealtimeRoomId = roomId;
      chatRealtimeChannel = sbClient.channel('chat-rt-' + roomId)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'room_messages', filter: 'room=eq.' + roomId }, function(){
          loadCloudChat(roomId, true);
        })
        .subscribe();
    }catch(e){}
  }

  function leaveRoom(){
    disconnectRoom();
    try{ if(chatRealtimeChannel && sbClient){ sbClient.removeChannel(chatRealtimeChannel); chatRealtimeChannel = null; chatRealtimeRoomId = null; } }catch(e){}
    roomPanelOpen = false;
    connStatus = "idle"; connError = "";
    view = "home"; render();
    try{ trackRoomPresence(); }catch(e){}
  }

  function sendChat(){
    var input = document.getElementById("chatInput");
    if(!input || !input.value.trim()) return;
    var id = selectedRoom.id;
    var msg = {mid: "m" + Date.now() + Math.floor(Math.random()*1e6), author: displayName(), text: input.value.trim(), at: Date.now()};
    chats[id] = chats[id] || [];
    chats[id].push(msg);
    saveChats(chats);
    pushChatCloud(id, msg);
    sendRoomData({t: "chat", m: msg});
    chatDraft = ""; if(input) input.value = "";
    renderRoom();
  }
  function pushChatCloud(roomId, msg){
    function doInsert(token, retried){
      try{
        var row = {room: roomId, author_name: msg.author, text: msg.text};
        fetch(SUPABASE_URL + "/rest/v1/room_messages", {method:"POST", headers:{"apikey":SUPABASE_ANON_KEY,"Authorization":"Bearer "+token,"Content-Type":"application/json","Prefer":"return=minimal"}, body: JSON.stringify(row)})
        .then(function(r){
          if(r.status === 401 && !retried){ chatToken = null; ensureChatToken(function(err2, tok2){ if(!err2) doInsert(tok2, true); }); return; }
          if(!r.ok){ r.text().then(function(t){ chatFetchError = "insert HTTP " + r.status + " " + (t||"").slice(0,120); }); }
        }).catch(function(e){ chatFetchError = (e && e.message) || String(e); });
      }catch(e){}
    }
    ensureChatToken(function(err, tok){ if(!err) doInsert(tok, false); });
  }
  function pushVoiceCloud(roomId, msg){
    function doInsertV(token, retried){
      try{
        var row = {room: roomId, author_name: msg.author, text: "🎤 رسالة صوتية", voice: msg.voice, mime: msg.mime, duration: msg.duration};
        fetch(SUPABASE_URL + "/rest/v1/room_messages", {method:"POST", headers:{"apikey":SUPABASE_ANON_KEY,"Authorization":"Bearer "+token,"Content-Type":"application/json","Prefer":"return=minimal"}, body: JSON.stringify(row)})
        .then(function(r){
          if(r.status === 401 && !retried){ chatToken = null; ensureChatToken(function(err2, tok2){ if(!err2) doInsertV(tok2, true); }); return; }
          if(!r.ok){ r.text().then(function(t){ chatFetchError = "insert HTTP " + r.status + " " + (t||"").slice(0,120); }); }
        }).catch(function(e){ chatFetchError = (e && e.message) || String(e); });
      }catch(e){}
    }
    ensureChatToken(function(err, tok){ if(!err) doInsertV(tok, false); });
  }
  function receiveChat(m){
    if(!m || !m.text) return;
    var id = selectedRoom.id;
    chats[id] = chats[id] || [];
    var dup = chats[id].some(function(x){ return x.mid && m.mid && x.mid === m.mid; });
    if(dup) return;
    var dup2 = chats[id].some(function(x){ return x.author === m.author && x.text === m.text && Math.abs((x.at||0) - (m.at||0)) < 15000; });
    if(dup2) return;
    chats[id].push({mid: m.mid || "", author: m.author, text: m.text, at: m.at || Date.now()});
    if(chats[id].length > 50) chats[id] = chats[id].slice(chats[id].length - 50);
    saveChats(chats);
    if(view === "room") renderRoom();
  }
  function ensureChatToken(cb){
    if(chatToken){ cb(null, chatToken); return; }
    try{
      fetch(SUPABASE_URL + "/auth/v1/signup", {method:"POST", headers:{"apikey":SUPABASE_ANON_KEY,"Authorization":"Bearer "+SUPABASE_ANON_KEY,"Content-Type":"application/json"}, body: JSON.stringify({data:{}, gotrue_meta_security:{}})})
      .then(function(r){ return r.text().then(function(t){ var j=null; try{ j=JSON.parse(t); }catch(e){} return {ok:r.ok, status:r.status, j:j}; }); })
      .then(function(res){
        if(!res.ok || !res.j || !res.j.access_token){ var em = (res.j && (res.j.msg || res.j.message || res.j.error_description || res.j.error)) || ("HTTP " + res.status); chatFetchError = String(em); cb(new Error(String(em))); return; }
        chatToken = res.j.access_token; chatRefresh = res.j.refresh_token || null; chatFetchError = "";
        try{ localStorage.setItem("bahjawi.chatToken.v1", chatToken); }catch(e){}
        cb(null, chatToken);
      }).catch(function(e){ chatFetchError = (e && e.message) || String(e); cb(e); });
    }catch(e){ chatFetchError = (e && e.message) || String(e); cb(e); }
  }
  function loadCloudChat(roomId, force){
    if(chatSynced[roomId] && !force) return;
    chatSynced[roomId] = true;
    var cutoffTs = Date.now() - 24*60*60*1000; // auto-delete older than 24 hours
    function doLoad(token){
      var url = SUPABASE_URL + "/rest/v1/room_messages?select=author_name,text,created_at,voice,mime,duration&room=eq." + encodeURIComponent(roomId) + "&order=created_at.desc&limit=50";
      fetch(url, {method:"GET", headers:{"apikey":SUPABASE_ANON_KEY,"Authorization":"Bearer "+token}})
      .then(function(r){ return r.text().then(function(t){ var j=null; try{ j=JSON.parse(t); }catch(e){} return {ok:r.ok, status:r.status, j:j}; }); })
      .then(function(res){
        if(res.status === 401){ chatToken = null; ensureChatToken(function(err2, tok2){ if(!err2) doLoad(tok2); }); return; }
        if(!res.ok || !res.j) return;
        var rows = (res.j||[]).slice().reverse();
        chats[roomId] = chats[roomId] || [];
        chats[roomId] = chats[roomId].filter(function(x){ return (x.at || Date.now()) >= cutoffTs; });
        rows.forEach(function(row){
          var at = Date.parse(row.created_at) || Date.now();
          if(row.voice){
            var dupV = chats[roomId].some(function(x){ return (x.voice && x.voice === row.voice) || (x.author === row.author_name && x.text === "🎤 رسالة صوتية" && Math.abs((x.at||0) - at) < 15000); });
            if(!dupV) chats[roomId].push({author: row.author_name || "", text: "🎤 رسالة صوتية", voice: row.voice, mime: row.mime || "audio/webm", duration: row.duration || 0, at: at});
          } else {
            var dup = chats[roomId].some(function(x){ return x.author === row.author_name && x.text === row.text && Math.abs((x.at||0) - at) < 15000; });
            if(!dup) chats[roomId].push({author: row.author_name || "", text: row.text || "", at: at});
          }
        });
        chats[roomId].sort(function(a,b){ return (a.at||0) - (b.at||0); });
        if(chats[roomId].length > 50) chats[roomId] = chats[roomId].slice(chats[roomId].length - 50);
        var _sig = chats[roomId].map(function(x){ return (x.author||"")+"|"+(x.text||"")+"|"+(x.at||0)+"|"+(x.voice||""); }).join(";;");
        var _changed = (_sig !== chatSig[roomId]); chatSig[roomId] = _sig;
        saveChats(chats);
        if(_changed && view === "room" && selectedRoom && selectedRoom.id === roomId) renderRoom();
      }).catch(function(){});
    }
    ensureChatToken(function(err, tok){ if(!err) doLoad(tok); });
  }
  function clearChat(){
    var id = selectedRoom.id;
    if(!chats[id] || chats[id].length === 0) return;
    if(!window.confirm("واش متأكد؟ غادي يتمسح الشات ديال هاد الغرفة غير فتيليفونك.")) return;
    chats[id] = [];
    saveChats(chats);
    renderRoom();
  }

  function sendRoomData(obj){ var room = roomRef; if(!room) return; try{ room.localParticipant.sendData(new TextEncoder().encode(JSON.stringify(obj)), {reliable:true}); }catch(e){} }
  function startVoiceRecord(){
    voiceError = "";
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined"){ voiceError = "هاد المتصفح ما كيدعمش تسجيل الصوت"; renderRoom(); return; }
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
      voiceStream = stream; voiceChunks = []; voiceSeconds = 0; voicePreview = null;
      var mime = "";
      var candidates = ["audio/webm;codecs=opus","audio/ogg;codecs=opus","audio/webm","audio/mp4",""];
      for(var i=0;i<candidates.length;i++){ try{ if(!candidates[i] || MediaRecorder.isTypeSupported(candidates[i])){ mime = candidates[i]; break; } }catch(e){} }
      try{ voiceRecorder = mime ? new MediaRecorder(stream,{mimeType:mime}) : new MediaRecorder(stream); }catch(e){ voiceRecorder = new MediaRecorder(stream); mime = (voiceRecorder && voiceRecorder.mimeType) || "audio/webm"; }
      voiceRecorder.ondataavailable = function(ev){ if(ev && ev.data && ev.data.size>0) voiceChunks.push(ev.data); };
      voiceRecorder.onstop = function(){
        var type = (voiceRecorder && voiceRecorder.mimeType) || mime || "audio/webm";
        var blob = new Blob(voiceChunks, {type:type});
        voiceChunks = [];
        try{ if(voiceStream){ voiceStream.getTracks().forEach(function(t){ try{t.stop();}catch(e){} }); } }catch(e){}
        voiceStream = null; voiceRecorder = null; voiceRecording = false;
        if(voiceTimer){ clearInterval(voiceTimer); voiceTimer = null; }
        if(voiceSeconds < 1 || blob.size === 0){ voiceError = "التسجيل قصير بزاف — عاود"; renderRoom(); return; }
        if(blob.size > 600*1024){ voiceError = "التسجيل كبير بزاف — نقص شوية"; renderRoom(); return; }
        if(voicePreview && voicePreview.url) try{ URL.revokeObjectURL(voicePreview.url); }catch(e){}
        voicePreview = {blob:blob, url: URL.createObjectURL(blob), mime:type, duration: voiceSeconds};
        renderRoom();
      };
      voiceRecording = true;
      try{ voiceRecorder.start(250); }catch(e){ voiceRecorder.start(); }
      voiceTimer = setInterval(function(){
        voiceSeconds++;
        var t = document.getElementById("voiceTimer"); if(t) t.textContent = voiceSeconds;
        if(voiceSeconds >= 60){ try{ voiceRecorder.stop(); }catch(e){} }
      }, 1000);
      renderRoom();
    }).catch(function(err){
      voiceRecording = false;
      voiceError = "ما قدرناش نحلو الميك — وافق على الصلاحية وعاود";
      renderRoom();
    });
  }
  function stopVoiceRecord(cancel){
    if(cancel){ voiceChunks = []; if(voiceTimer){ clearInterval(voiceTimer); voiceTimer = null; } voiceRecording = false; try{ if(voiceRecorder){ voiceRecorder.onstop = null; voiceRecorder.stop(); } }catch(e){} try{ if(voiceStream){ voiceStream.getTracks().forEach(function(t){ try{t.stop();}catch(e){}}); } }catch(e){} voiceStream = null; voiceRecorder = null; voiceSeconds = 0; renderRoom(); return; }
    try{ if(voiceRecorder) voiceRecorder.stop(); }catch(e){}
  }
  function deleteVoicePreview(){ try{ if(voicePreview && voicePreview.url) URL.revokeObjectURL(voicePreview.url); }catch(e){} voicePreview = null; renderRoom(); }
  function sendVoiceNote(){
    if(!voicePreview) return;
    var blob = voicePreview.blob, mime = voicePreview.mime, duration = voicePreview.duration;
    var reader = new FileReader();
    reader.onload = function(){
      var dataUrl = String(reader.result || "");
      var id = selectedRoom.id;
      chats[id] = chats[id] || [];
      var vmsg = {author: displayName(), text: "🎤 رسالة صوتية", voice: dataUrl, mime: mime, duration: duration, at: Date.now()};
      chats[id].push(vmsg);
      if(chats[id].length > 50) chats[id] = chats[id].slice(chats[id].length - 50);
      saveChats(chats);
      pushVoiceCloud(id, vmsg);
      try{ URL.revokeObjectURL(voicePreview.url); }catch(e){}
      voicePreview = null;
      if(roomRef){ broadcastVoice(dataUrl, mime, duration); } else { voiceError = "تسجل عندك غير — تصلو بالغرفة باش يوصل للآخرين"; }
      renderRoom();
    };
    reader.onerror = function(){ voiceError = "ما قدرناش نقراو التسجيل"; renderRoom(); };
    reader.readAsDataURL(blob);
  }
  function broadcastVoice(dataUrl, mime, duration){
    try{
      var base = dataUrl.split(",").pop() || "";
      var vid = "v" + Date.now() + Math.floor(Math.random()*9999);
      var CH = 6000;
      var total = Math.ceil(base.length / CH) || 1;
      sendRoomData({t:"voiceStart", id: vid, author: displayName(), total: total, mime: mime, duration: duration});
      for(var i=0;i<total;i++){ sendRoomData({t:"voiceChunk", id: vid, i: i, data: base.slice(i*CH, (i+1)*CH)}); }
      sendRoomData({t:"voiceEnd", id: vid});
    }catch(e){}
  }
  function handleVoiceData(msg){
    if(msg.t === "voiceStart"){ voiceReceiving[msg.id] = {author: msg.author || "زائر", total: msg.total || 0, mime: msg.mime || "audio/webm", duration: msg.duration || 0, chunks: [], got: 0, at: Date.now()}; return; }
    if(msg.t === "voiceChunk"){ var r = voiceReceiving[msg.id]; if(!r) return; r.chunks[msg.i] = msg.data; r.got++; return; }
    if(msg.t === "voiceEnd"){
      var r2 = voiceReceiving[msg.id]; if(!r2) return;
      delete voiceReceiving[msg.id];
      if(r2.got < r2.total) return;
      var base = ""; for(var i=0;i<r2.total;i++){ base += (r2.chunks[i] || ""); }
      var dataUrl = "data:" + r2.mime + ";base64," + base;
      var id = selectedRoom.id;
      chats[id] = chats[id] || [];
      chats[id].push({author: r2.author, text: "🎤 رسالة صوتية", voice: dataUrl, mime: r2.mime, duration: r2.duration, at: Date.now()});
      if(chats[id].length > 50) chats[id] = chats[id].slice(chats[id].length - 50);
      saveChats(chats);
      if(view === "room") renderRoom();
    }
  }
  function cleanupVoice(){
    try{ if(voiceTimer){ clearInterval(voiceTimer); voiceTimer = null; } }catch(e){}
    try{ if(voiceRecorder){ voiceRecorder.onstop = null; voiceRecorder.stop(); } }catch(e){}
    try{ if(voiceStream){ voiceStream.getTracks().forEach(function(t){ try{t.stop();}catch(e){}}); } }catch(e){}
    voiceRecorder = null; voiceStream = null; voiceChunks = []; voiceRecording = false; voiceSeconds = 0;
    try{ if(voicePreview && voicePreview.url) URL.revokeObjectURL(voicePreview.url); }catch(e){}
    voicePreview = null; voiceReceiving = {};
  }
  function requestMic(){ micRequested = true; sendRoomData({t:'micReq', name: displayName()}); connError='تصيفط الطلب للمسؤول — تسنى الموافقة ⏳'; renderRoom(); }
  function approveMic(name){ speakers.push(name); pendingMic = pendingMic.filter(function(n){ return n!==name; }); sendRoomData({t:'micGrant', name:name}); renderRoom(); }
  function denyMic(name){ pendingMic = pendingMic.filter(function(n){ return n!==name; }); sendRoomData({t:'micDeny', name:name}); renderRoom(); }
  function toggleMic(){ 
    var next = !micOn;
    var room = roomRef;
    if(!room){ connError = "تصل بالغرفة أولا"; renderRoom(); return; }
    room.localParticipant.setMicrophoneEnabled(next).then(function(){
      micOn = next; renderRoom();
    }).catch(function(e){
      connError = "الميك ما خدمش: " + (e && e.message ? e.message : "راجع الصلاحية");
      renderRoom();
    });
  }
  function toggleSpeaker(){
    speakerOn = !speakerOn;
    speakerOnRef = speakerOn;
    audioPubs.forEach(function(pub){ try{ pub.setEnabled(speakerOn); }catch(e){} });
    renderRoom();
  }

  function stopMusic(){
    if(musicEl){ try{ musicEl.pause(); }catch(e){} musicEl = null; }
    if(musicPub && roomRef){ try{ roomRef.localParticipant.unpublishTrack(musicPub.track); }catch(e){} musicPub = null; }
    if(musicPub && !roomRef){ musicPub = null; }
    if(musicSrc){ try{ musicSrc.disconnect(); }catch(e){} musicSrc = null; }
    if(musicDest){ try{ musicDest.disconnect(); }catch(e){} musicDest = null; }
    if(musicCtx){ try{ musicCtx.close(); }catch(e){} musicCtx = null; }
    musicOn = false;
  }
  function startMusic(file){
    if(!roomRef || connStatus !== "connected"){ connError = "خاصك تكون متصل بالصوت الحقيقي أولا"; renderRoom(); return; }
    stopMusic();
    var url = URL.createObjectURL(file);
    musicEl = new Audio(url); musicEl.loop = true; musicEl.volume = 0.8; musicEl.preload = "auto";
    var AC = window.AudioContext || window.webkitAudioContext;
    if(!AC){ connError = "المتصفح ما كيدعمش تشغيل الموسيقى"; renderRoom(); return; }
    musicCtx = new AC();
    musicSrc = musicCtx.createMediaElementSource(musicEl);
    musicDest = musicCtx.createMediaStreamDestination();
    musicSrc.connect(musicDest);
    try{ musicSrc.connect(musicCtx.destination); }catch(e){}
    var track = musicDest.stream.getAudioTracks()[0];
    roomRef.localParticipant.publishTrack(track, {name: "music"}).then(function(pub){
      musicPub = pub; musicOn = true;
      sendRoomData({t:"musicStart", name:"🎵"});
      musicEl.play().then(function(){ if(view==="room") renderRoom(); }).catch(function(e){ connError = "الموسيقى ما خدمتش: " + (e && e.message ? e.message : "راجع الصلاحية"); renderRoom(); });
      if(view==="room") renderRoom();
    }).catch(function(e){
      connError = "الموسيقى ما خدمتش: " + (e && e.message ? e.message : "راجع الاتصال");
      renderRoom();
    });
  }

  function refreshParticipants(){
    var room = roomRef;
    participants = [];
    if(room && room.remoteParticipants){
      room.remoteParticipants.forEach(function(p){
        participants.push({identity: p.identity, name: (p.name || p.identity)});
      });
    }
    var alive = {}; participants.forEach(function(pp){ alive[pp.name || pp.identity] = true; });
    Object.keys(remoteSeats).forEach(function(n){ if(!alive[n]) delete remoteSeats[n]; });
  }

  function moveMySeat(i){
    if(typeof i !== 'number' || isNaN(i)) return;
    i = Math.max(0, Math.min(11, i));
    settings.mySeat = i; saveSettings(settings);
    sendRoomData({t:"seat", name: displayName(), seat: i});
    renderRoom();
  }

  function connectRealAudio(){
    if(connecting) return;
    connError = "";
    if(!settings.livekitUrl || !settings.livekitKey || !settings.tokenEndpoint){
      connStatus = "error";
      connError = "معلومات ناقصة: الرابط أو المفتاح أو Token endpoint — عمّرهم فالإعدادات";
      renderRoom(); return;
    }
    var LK = getLK();
    if(!LK || !LK.Room){
      connStatus = "error";
      connError = "مكتبة LiveKit ما تحمّلتش — تحقق من الإنترنت وعاود";
      renderRoom(); return;
    }
    connecting = true;
    connStatus = "connecting";
    renderRoom();
    var roomId = selectedRoom.id, roomName = selectedRoom.name;
    fetch(settings.tokenEndpoint, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({room: roomName || roomId, name: displayName(), key: settings.livekitKey})
    }).then(function(res){
      if(!res.ok) return res.text().then(function(t){ throw new Error("Token endpoint رجّع " + res.status + ": " + String(t).slice(0,120)); });
      return res.json();
    }).then(function(data){
      var token = typeof data === "string" ? data : (data.token || data.accessToken);
      if(!token) throw new Error("الخادم ما رجّعش توكن صالح");
      return token;
    }).then(function(token){
      disconnectRoom();
      var room = new LK.Room({adaptiveStream: true, dynacast: true});
      roomRef = room;
      var RE = LK.RoomEvent || {};
      function count(){ return room.remoteParticipants ? room.remoteParticipants.size : 0; }
      if(RE.DataReceived) room.on(RE.DataReceived, function(data, participant){
        try{
          var txt = typeof data === 'string' ? data : new TextDecoder().decode(data);
          var msg = JSON.parse(txt);
          if(msg.t === 'micReq' && isHost){ if(pendingMic.indexOf(msg.name)<0) pendingMic.push(msg.name); if(view==='room') renderRoom(); }
          else if(msg.t === 'roomPhoto'){ roomCover = msg.img || ""; if(!settings.roomPhotos) settings.roomPhotos={}; settings.roomPhotos[selectedRoom.id]=roomCover; saveSettings(settings); if(view==='room') renderRoom(); }
          else if(msg.t === 'roomFront'){ roomFront = msg.img || ""; if(!settings.roomFrontPhotos) settings.roomFrontPhotos={}; settings.roomFrontPhotos[selectedRoom.id]=roomFront; saveSettings(settings); if(view==='room') renderRoom(); if(view==='home') renderHome(); }
          else if(msg.t === 'seat'){ if(typeof msg.seat === 'number' && msg.name){ remoteSeats[msg.name] = msg.seat; } if(view==='room') renderRoom(); }
          else if(msg.t === 'chat'){ receiveChat(msg.m); }
          else if(msg.t === 'micGrant'){ if(speakers.indexOf(msg.name)<0) speakers.push(msg.name); if(msg.name === displayName() && !isHost){ canSpeak = true; micRequested=false; connError='وافق المسؤول عليك! 🎤 دابا تقدر تحل الميك'; } if(view==='room') renderRoom(); }
          else if(msg.t === 'micDeny'){ pendingMic = pendingMic.filter(function(n){return n!==msg.name;}); if(msg.name === displayName()){ micRequested=false; connError='رفض المسؤول طلبك هاد المرة'; } if(view==='room') renderRoom(); }
          else if(msg.t === "voiceStart" || msg.t === "voiceChunk" || msg.t === "voiceEnd"){ handleVoiceData(msg); }
        }catch(e){}
      });
      if(RE.ParticipantConnected) room.on(RE.ParticipantConnected, function(){ refreshParticipants(); if(view==="room") renderRoom(); });
      if(RE.ParticipantDisconnected) room.on(RE.ParticipantDisconnected, function(){ refreshParticipants(); if(view==="room") renderRoom(); });
      if(RE.TrackSubscribed) room.on(RE.TrackSubscribed, function(track, pub){
        if(track.kind !== "audio") return;
        try{
          var el = track.attach();
          if(el.tagName === "AUDIO"){ el.autoplay = true; el.playsInline = true; }
          audioHost.appendChild(el);
        }catch(e){}
        audioPubs.push(pub);
        try{ pub.setEnabled(speakerOnRef); }catch(e){}
      });
      if(RE.TrackUnsubscribed) room.on(RE.TrackUnsubscribed, function(track){ try{ track.detach(); }catch(e){} });
      if(RE.AudioPlaybackStatusChanged) room.on(RE.AudioPlaybackStatusChanged, function(){ needsAudioTap = !room.canPlaybackAudio; if(view==="room") renderRoom(); });
      if(RE.Disconnected) room.on(RE.Disconnected, function(){ connStatus = "error"; connError = "تقطع الاتصال"; if(view==="room") renderRoom(); });
      return room.connect(settings.livekitUrl, token).then(function(){
        refreshParticipants();
        return room.startAudio().catch(function(){ needsAudioTap = true; });
      }).then(function(){
        connStatus = "connected";
        needsAudioTap = room.canPlaybackAudio ? false : needsAudioTap;
        if(view === "room") renderRoom();
      });
    }).catch(function(e){
      connStatus = "error";
      connError = (e && e.message) ? e.message : String(e);
      if(view === "room") renderRoom();
    }).then(function(){ connecting = false; });
  }

  function renderAgency(){
    var html = "";
    html += '<h2>الوكالة 👑</h2>';
    html += '<p class="note">نظام وكالات مشترك عبر Supabase (Anonymous Auth): الحساب كيبقى فهاد التيليفون/المتصفح، والكوينز والأعضاء مشتركين بين الناس. ما كاينة لا كلمة سر ولا service_role فالواجهة.</p>';

    if(sbError && !sbProfile){
      html += '<div class="card"><h3>الربط ما خدامش</h3><p class="errorText">' + esc(sbError) + '</p><p class="meta">تأكد ف Supabase: Authentication ← Providers ← Anonymous مفعّلة، والـ SQL ديال الـ policies تشغّل. من بعد عاود حدّث الصفحة.</p><button type="button" class="btnGhost" data-act="retrySupa">عاود المحاولة</button></div>';
      html += tabs("agency");
      app.innerHTML = html; bindTabs();
      app.querySelector('[data-act="retrySupa"]').addEventListener("click", function(){ sbError=""; initSupabase(); renderAgency(); });
      return;
    }
    if(!sbReady){
      html += '<div class="card"><p class="meta">كنتصل بـ Supabase…</p></div>' + tabs("agency");
      app.innerHTML = html; bindTabs();
      return;
    }
    if(!sbProfile){
      html += '<div class="card"><h3>صاوب الحساب ديالك</h3>';
      html += '<p class="meta">الدخول تلقائي بلا كلمة سر (Anonymous). اختار اسم مستخدم وحيد — به غادي يعرفوك فالوكالة.</p>';
      if(sbProfileError) html += '<p class="errorText">' + esc(sbProfileError) + ' — إلا بان RLS/policy، دير SQL ديال الـ policies من Chat وعاود.</p>';
      html += '<label>اسم المستخدم<input id="newUsername" dir="ltr" placeholder="مثال: yassine"></label>';
      html += '<button type="button" class="btnPrimary" data-act="createProfile">إنشاء الحساب</button>';
      html += '<p class="errorText" id="authMsg" style="display:none"></p></div>';
      html += tabs("agency");
      app.innerHTML = html; bindTabs();
      app.querySelector('[data-act="createProfile"]').addEventListener("click", function(){
        var n = (document.getElementById("newUsername").value||"").trim();
        var m = document.getElementById("authMsg");
        if(n.length < 3){ m.style.display="block"; m.textContent="الاسم خاصو يكون 3 أحرف على الأقل"; return; }
        if(!sbUser){ m.style.display="block"; m.textContent="مازال كنتصل… عاود بعد ثواني"; return; }
        sbBusy = true; renderAgency();
        var initialCoins = Math.max(10, settings.coins||0);
        sbClient.from("profiles").insert({id: sbUser.id, username: n}).select().single().then(function(res){
          sbBusy = false;
          if(res.error){
            var mm = document.getElementById("authMsg");
            if(mm){ mm.style.display="block"; mm.textContent = res.error.message + (res.error.code==="23505" ? " — هاد الاسم عامر" : ""); }
            return;
          }
          sbProfile = res.data;
          settings.coins = sbProfile.coins; saveSettings(settings);
          fetchAgencyData().then(function(){ renderAgency(); });
        });
      });
      return;
    }

    var u = sbProfile;
    html += '<div class="card"><div class="rowBetween"><strong>' + avatarHtml(false) + ' ' + esc(u.username) + '</strong><span class="coins">🪙 ' + (u.coins||0) + '</span></div>';
    html += '<p class="meta">الحساب: ' + esc(u.username) + ' — مسجل عبر Supabase ✅ • ' + esc(sbUser ? sbUser.id.slice(0,8) : "") + '…</p>';
    if(sbMyAgency){ html += '<p>وكالتك: <strong>' + esc(sbMyAgency.name) + '</strong> • code: <code dir="ltr">' + esc(sbMyAgency.code) + '</code> • الأعضاء: ' + sbMembers.length + '</p>'; }
    else { html += '<p class="meta">ما عندك حتى وكالة.</p>'; }
    html += '<button type="button" class="btnGhost" data-act="logout">خروج</button> <button type="button" class="btnGhost" data-act="syncCoins">تحديث الكوينز</button></div>';

    if(!sbMyAgency){
      html += '<div class="card"><h3>صاوب وكالة جديدة</h3>';
      html += '<label>اسم الوكالة<input id="agencyName" placeholder="مثال: وكالة بهجاوي"></label>';
      html += '<button type="button" class="btnPrimary" data-act="createAgency">إنشاء الوكالة</button></div>';
      html += '<div class="card"><h3>انضم لوكالة</h3>';
      html += '<label>كود الوكالة<input dir="ltr" id="joinCode" placeholder="الكود"></label>';
      html += '<button type="button" class="btnPrimary" data-act="joinAgency">انضمام</button>';
      html += '<p class="errorText" id="agencyMsg" style="display:none"></p></div>';
    } else {
      var total=0; sbMembers.forEach(function(mm){ total += (mm.coins||0); });
      html += '<div class="card"><h3>أعضاء وكالة ' + esc(sbMyAgency.name) + '</h3>';
      if(sbMembers.length===0) html += '<p class="meta">ما كاين حتى عضو باين — تأكد من الـ policies.</p>';
      sbMembers.forEach(function(mm){ html += '<p class="chip">👤 ' + esc(mm.username) + ' • 🪙 ' + (mm.coins||0) + '</p>'; });
      html += '<p class="meta">مجموع كوينز الأعضاء: ' + total + ' 🪙 — عمولة الوكيل (10% تجريبي): ' + Math.floor(total*0.1) + ' 🪙</p>';
      if(sbMyAgency.owner_id !== sbUser.id){ html += '<button type="button" class="btnGhost" data-act="leaveAgency">خروج من الوكالة</button>'; }
      else { html += '<p class="meta">نتا الوكيل 👑 — شارك الكود باش يانضمو ليك.</p>'; }
      html += '</div>';
    }
    if(sbAvailableAgencies.length){
      html += '<div class="card"><h3>الوكالات المتوفرة</h3><div class="agencyGrid">';
      sbAvailableAgencies.forEach(function(a){ html += '<div class="agencyCard"><span style="font-size:28px">👑</span><strong>' + esc(a.name) + '</strong><span class="meta">code: <code dir="ltr">' + esc(a.code) + '</code></span></div>'; });
      html += '</div></div>';
    }
    html += tabs("agency");
    app.innerHTML = html; bindTabs();

    app.querySelector('[data-act="logout"]').addEventListener("click", function(){
      sbBusy = true;
      sbClient.auth.signOut().then(function(){ sbUser=null; sbProfile=null; sbMyAgency=null; sbMembers=[]; sbReady=false; initSupabase(); renderAgency(); });
    });
    app.querySelector('[data-act="syncCoins"]').addEventListener("click", function(){
      syncCoinsCloud();
      loadProfile().then(function(){ fetchAgencyData().then(function(){ renderAgency(); }); });
    });
    var ca=app.querySelector('[data-act="createAgency"]'); if(ca) ca.addEventListener("click", function(){
      var n=(document.getElementById("agencyName").value||"").trim(); var m=document.getElementById("agencyMsg");
      if(!n){ m.style.display="block"; m.textContent="كتب اسم الوكالة أولا"; return; }
      var code=Math.random().toString(36).slice(2,8).toUpperCase();
      sbClient.rpc("create_my_agency", {p_name: n, p_code: code}).then(function(res){
        if(res.error){ m.style.display="block"; m.textContent="خطأ إنشاء: "+res.error.message+" | "+res.error.code; return; } if(!res.data){ m.style.display="block"; m.textContent="الدالة رجعات null — ما جاش id"; return; }
        fetchAgencyData().then(function(){ renderAgency(); });
      });
    });
    var ja=app.querySelector('[data-act="joinAgency"]'); if(ja) ja.addEventListener("click", function(){
      var code=(document.getElementById("joinCode").value||"").trim().toUpperCase();
      var m=document.getElementById("agencyMsg");
      if(!code){ m.style.display="block"; m.textContent="كتب الكود أولا"; return; }
      sbClient.rpc("join_agency_by_code", {p_code: code}).then(function(res){
        if(res.error){ m.style.display="block"; m.textContent="خطأ إنضمام: "+res.error.message+" | "+res.error.code; return; } if(!res.data){ m.style.display="block"; m.textContent="الدالة رجعات null — الكود ما لقاتش وكالة"; return; }
        fetchAgencyData().then(function(){ renderAgency(); });
      });
    });
    var la=app.querySelector('[data-act="leaveAgency"]'); if(la) la.addEventListener("click", function(){
      if(!sbMyAgency) return;
      sbClient.from("agency_members").delete().eq("agency_id", sbMyAgency.id).eq("user_id", sbUser.id).then(function(res){
        if(res.error){ var m=document.getElementById("agencyMsg"); if(m){ m.style.display="block"; m.textContent=res.error.message; } return; }
        fetchAgencyData().then(function(){ renderAgency(); });
      });
    });
  }

  function renderProfile(){
    var html = "";
    html += '<h2>الملف الشخصي</h2>';
    html += '<p class="note">محلي في هاد الجهاز فقط — ما كاين حتى حساب حقيقي وما كنصيفطو حتى بيانات. سمّيك كتبان فالغرفة.</p>';
    html += '<label>سمية العرض<input id="nameInput" value="' + esc(settings.name) + '" placeholder="مثال: ياسين"></label>';
    html += '<div class="card" style="margin-top:10px;text-align:center">' + avatarHtml(true) + '<p class="meta">تصورك يبان حدا سميتك فالغرفة والشات</p><label class="btnGhost" style="display:inline-block;margin-top:8px">بدّل التصورة<input id="photoInput" type="file" accept="image/*" style="display:none"></label></div>';
    html += '<button type="button" class="btnPrimary" data-act="saveProfile">حفظ</button>';
    html += '<p class="saved" id="savedMsg" style="display:none">تم الحفظ ✓</p>';
    html += tabs("profile");
    app.innerHTML = html;
    bindTabs();
    app.querySelector('[data-act="saveProfile"]').addEventListener("click", function(){
      var v = document.getElementById("nameInput").value.trim();
      if(!v) return;
      settings.name = v; saveSettings(settings);
      try{ if(trackedRoomId && sbClient && sbUser && presenceChannels[trackedRoomId]){ presenceChannels[trackedRoomId].track({user_id: sbUser.id, name: v}); } }catch(e){}
      document.getElementById("savedMsg").style.display = "block";
    });
    var fi = document.getElementById('photoInput');
    if(fi) fi.addEventListener('change', handlePhoto);
  }
  function handlePhoto(e){
    var f = e.target.files && e.target.files[0]; if(!f) return;
    var r = new FileReader();
    r.onload = function(){
      var img = new Image();
      img.onload = function(){
        var c = document.createElement('canvas'); var max=128; var k = Math.min(1, max/Math.max(img.width, img.height));
        c.width = Math.max(1, Math.round(img.width*k)); c.height = Math.max(1, Math.round(img.height*k));
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        try{ settings.photo = c.toDataURL('image/jpeg',0.8); saveSettings(settings); render(); }catch(err){}
      };
      img.src = r.result;
    };
    r.readAsDataURL(f);
  }
  function handleRoomCover(e){
    var f = e.target.files && e.target.files[0]; if(!f) return;
    var r = new FileReader();
    r.onload = function(){
      var img = new Image();
      img.onload = function(){
        var c = document.createElement('canvas'); var max=480; var k = Math.min(1, max/Math.max(img.width, img.height));
        c.width = Math.max(1, Math.round(img.width*k)); c.height = Math.max(1, Math.round(img.height*k));
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        try{ roomCover = c.toDataURL('image/jpeg',0.7); if(!settings.roomPhotos) settings.roomPhotos={}; settings.roomPhotos[selectedRoom.id]=roomCover; saveSettings(settings); sendRoomData({t:"roomPhoto", img:roomCover}); renderRoom(); }catch(err){}
      };
      img.src = r.result;
    };
    r.readAsDataURL(f);
  }

  function handleRoomFront(e){
    var f = e.target.files && e.target.files[0]; if(!f) return;
    var r = new FileReader();
    r.onload = function(){
      var img = new Image();
      img.onload = function(){
        var c = document.createElement('canvas'); var max=480; var k = Math.min(1, max/Math.max(img.width, img.height));
        c.width = Math.max(1, Math.round(img.width*k)); c.height = Math.max(1, Math.round(img.height*k));
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        try{ roomFront = c.toDataURL('image/jpeg',0.7); if(!settings.roomFrontPhotos) settings.roomFrontPhotos={}; settings.roomFrontPhotos[selectedRoom.id]=roomFront; saveSettings(settings); sendRoomData({t:"roomFront", img:roomFront}); renderRoom(); }catch(err){}
      };
      img.src = r.result;
    };
    r.readAsDataURL(f);
  }

  function renderSettings(){
    var html = "";
    html += '<h2>إعدادات LiveKit</h2>';
    html += '<p class="note">الصوت المباشر الحقيقي يحتاج LiveKit — هنا الإعدادات جاهزة، بلا أسرار. المفتاح السرّي كيبقى غير فـ Cloudflare ما كيدخلش هنا.</p>';
    html += '<label>رابط LiveKit<input dir="ltr" id="lkUrl" value="' + esc(settings.livekitUrl) + '" placeholder="wss://..."></label>';
    html += '<label>المفتاح العام (publishable)<input dir="ltr" id="lkKey" value="' + esc(settings.livekitKey) + '" placeholder="LiveKit publishable key"></label>';
    html += '<label>Token endpoint URL<input dir="ltr" id="tkUrl" value="' + esc(settings.tokenEndpoint) + '" placeholder="https://lingering-snow-a8bb.karimsoultan618.workers.dev/token"></label>';
    html += '<button type="button" class="btnPrimary" data-act="save">حفظ الإعدادات</button>';
    html += '<p class="saved" id="savedMsg" style="display:none">تم الحفظ ✓</p>';
    html += tabs("settings");
    app.innerHTML = html;
    bindTabs();
    app.querySelector('[data-act="save"]').addEventListener("click", function(){
      settings.livekitUrl = document.getElementById("lkUrl").value.trim();
      settings.livekitKey = document.getElementById("lkKey").value.trim();
      settings.tokenEndpoint = document.getElementById("tkUrl").value.trim();
      saveSettings(settings);
      document.getElementById("savedMsg").style.display = "block";
    });
  }

  render(); initSupabase();
  (function(){
    var btn = document.getElementById("radioBarBtn");
    if(btn) btn.addEventListener("click", function(){ stopRadio(); render(); });
  })();

  window.BahjawiApp = {
    getClient: function(){ return sbClient; },
    getUser: function(){ return sbUser; },
    getProfile: function(){ return sbProfile; },
    getRoom: function(){ return selectedRoom; },
    getName: displayName,
    getCoins: function(){ return settings.coins || 0; },
    setCoins: function(c){ settings.coins = c; saveSettings(settings); },
    refreshProfile: loadProfile,
    render: render
  };
})();
