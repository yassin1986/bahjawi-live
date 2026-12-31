"use strict";
/* الألعاب الفردية · الإطار المشترك: كل لعبة مستقلة، دون غرفة وبلا كوينز وبلا لاعب ثاني */
(function(){
  var W = 400, H = 500, LSKEY = "bj_solo_v1";
  var registry = {}, order = [], store = {};
  try{ store = JSON.parse(localStorage.getItem(LSKEY) || "{}") || {}; }catch(e){ store = {}; }
  function saveStore(){ try{ localStorage.setItem(LSKEY, JSON.stringify(store)); }catch(e){} }
  function bestOf(id){ return (store[id] && store[id].best) || 0; }
  function lvlOf(id){ return (store[id] && store[id].level) || 1; }
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? "" : s).split("&").join("&amp;").split("<").join("&lt;").split(">").join("&gt;").split('"').join("&quot;"); }
  function clamp(v,a,b){ return v < a ? a : (v > b ? b : v); }

  /* الصوت: مؤثرات قصيرة + موسيقى خفيفة اختيارية، كلشي WebAudio دون ملفات */
  var AC = null, soundOn = true, musicOn = false, musicTimer = null, mStep = 0;
  var SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
  function ac(){
    if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ return null; } }
    if(AC.state === "suspended") AC.resume();
    return AC;
  }
  function tone(f0, f1, dur, type, vol, when){
    var c = ac(); if(!c || !soundOn) return;
    var t = c.currentTime + (when || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function sfx(name){
    if(!soundOn) return;
    if(name === "coin"){ tone(880, 1320, .12, "sine", .1); tone(1320, 1760, .14, "sine", .08, .07); }
    else if(name === "pop"){ tone(520, 160, .1, "square", .09); }
    else if(name === "slice"){ tone(700, 180, .08, "sawtooth", .05); }
    else if(name === "hurt"){ tone(200, 70, .25, "sawtooth", .13); }
    else if(name === "shoot"){ tone(340, 900, .09, "triangle", .1); }
    else if(name === "bounce"){ tone(240, 300, .07, "triangle", .08); }
    else if(name === "click"){ tone(660, 660, .06, "sine", .07); }
    else if(name === "lose"){ tone(330, 110, .4, "triangle", .12); }
    else if(name === "win"){ [523,659,784,1046].forEach(function(f,i){ tone(f, f, .18, "triangle", .11, i * .11); }); }
  }
  function musicTick(){
    if(!musicOn || !soundOn) return;
    var pat = [0,2,4,2, 5,4,2,1, 0,2,4,2, 3,2,1,2];
    var f = SCALE[pat[mStep % pat.length] % SCALE.length];
    tone(f, f, .22, "triangle", .045);
    if(mStep % 4 === 0) tone(f / 2, f / 2, .3, "sine", .04);
    mStep++;
  }
  function setMusic(on){
    musicOn = !!on;
    if(musicTimer){ clearInterval(musicTimer); musicTimer = null; }
    if(musicOn){ ac(); mStep = 0; musicTimer = setInterval(musicTick, 250); }
    var b = $("soloMusic"); if(b){ b.classList.toggle("on", musicOn); b.textContent = musicOn ? "🎵" : "🎶"; }
  }

  /* حالة اللعبة الحالية */
  var cur = null; /* {meta, inst} */
  var gState = "ready"; /* ready | playing | paused | done | over */
  var level = 1, score = 0, scoreAtLevelStart = 0, raf = null, lastT = 0, lastHud = "";
  var api = {
    addScore: function(n, snd){ score += n; if(snd) sfx(snd); },
    setScore: function(n){ score = n; },
    sfx: sfx,
    msg: function(t){ var m = $("soloMsg"); if(m) m.textContent = t || ""; },
    levelComplete: function(){ finishLevel(); },
    gameOver: function(){ finishRun(false); },
    W: W, H: H, clamp: clamp, esc: esc
  };

  function commitBest(saveLevel){
    if(!cur) return;
    var id = cur.meta.id, rec = store[id] || { best: 0, level: 1 };
    var fs = Math.floor(score); if(fs > rec.best) rec.best = fs;
    if(saveLevel !== false && level > rec.level) rec.level = level;
    store[id] = rec; saveStore();
  }

  function drawOnce(){
    if(!cur) return;
    var cv = $("soloCanvas"); if(!cv) return;
    var ctx = cv.getContext("2d");
    try{ cur.inst.draw(ctx); }catch(e){ ctx.fillStyle = "#120b14"; ctx.fillRect(0,0,W,H); }
  }
  function loop(ts){
    if(!cur) return;
    raf = requestAnimationFrame(loop);
    var dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016;
    lastT = ts;
    if(gState === "playing"){
      try{ cur.inst.update(dt); }catch(e){}
    }
    drawOnce();
    paintHud();
  }
  function startLoop(){ if(raf) cancelAnimationFrame(raf); lastT = 0; raf = requestAnimationFrame(loop); }

  function paintHud(){
    if(!cur) return;
    var extra = "";
    try{ extra = cur.inst.hud ? cur.inst.hud() : ""; }catch(e){}
    extra = String(extra || "").replace(/(\d+)\.(\d+)/g, function(m){ return String(Math.floor(parseFloat(m))); });
    var h = '<span>المرحلة ' + level + '</span><span class="gold">⭐ ' + Math.floor(score) + '</span><span>🏆 ' + Math.max(bestOf(cur.meta.id), Math.floor(score)) + '</span><span>' + esc(extra) + '</span>';
    if(h !== lastHud){ lastHud = h; var el = $("soloHud"); if(el) el.innerHTML = h; }
  }

  function panel(html){ var p = $("soloPanel"); if(p){ p.innerHTML = html; p.hidden = !html; } }
  function showReady(firstLevel){
    var id = cur.meta.id, saved = lvlOf(id);
    var btns = '<button class="btn primary" type="button" data-solo-act="start1">▶ اابدأ من المرحلة 1</button>';
    if(saved > 1) btns += '<button class="btn" type="button" data-solo-act="startSaved">كمل من المرحلة ' + saved + '</button>';
    btns += '<button class="btn ghost" type="button" data-solo-act="back">‹ رجع لبهجاوي لايف</button>';
    panel('<div class="pi">' + cur.meta.ico + '</div><h3>' + esc(cur.meta.name) + '</h3><p>' + esc(cur.meta.how) + '</p>' +
      '<p>🏆 الرقم القياسي الخاص بك: ' + bestOf(id) + '</p><div class="pBtns">' + btns + '</div>');
  }
  function showPaused(){
    panel('<div class="pi">⏸️</div><h3>أوقفت اللعبة</h3><p>النقاط: ⭐ ' + Math.floor(score) + ' · المرحلة ' + level + '</p>' +
      '<div class="pBtns"><button class="btn primary" type="button" data-solo-act="resume">▶ كمل</button>' +
      '<button class="btn" type="button" data-solo-act="restartLevel">🔁 أعد هذا المرحلة</button>' +
      '<button class="btn ghost" type="button" data-solo-act="back">‹ رجع لبهجاوي لايف</button></div>');
  }
  /* walletfix-complete: نهاية حقيقية (مرحلة مكتملة/نهاية اللعبة) تُبلَّغ
     لمحفظة الخادم لتقدّم الأهداف (games_played) عند توفرها؛ لا شيء
     يتغير محلياً، ولا تُمنح أي جوائز وهمية من هنا. */
  function reportTargetActivity(){
    try{
      var WV = window.BahjawiServerWallet;
      if(WV && typeof WV.recordActivity === "function" && cur){
        var key = "solo-end-" + cur.meta.id + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random()*1e9).toString(36);
        var pr = WV.recordActivity("games_played", 1, key);
        if(pr && pr.catch) pr.catch(function(){});
      }
    }catch(e){}
  }
  function finishLevel(){
    if(gState !== "playing") return;
    gState = "done"; sfx("win"); commitBest(); reportTargetActivity();
    panel('<div class="pi">🎉</div><h3>ساليتي المرحلة ' + level + '!</h3><p>⭐ النقاط: ' + Math.floor(score) + '<br>🏆 القياسي: ' + bestOf(cur.meta.id) + '</p>' +
      '<div class="pBtns"><button class="btn primary" type="button" data-solo-act="next">المرحلة ' + (level + 1) + ' ‹</button>' +
      '<button class="btn ghost" type="button" data-solo-act="back">‹ رجع لبهجاوي لايف</button></div>');
    var pb = $("soloPause"); if(pb) pb.textContent = "⏸";
  }
  function finishRun(){
    if(gState === "over") return;
    gState = "over"; sfx("lose"); commitBest(); reportTargetActivity();
    panel('<div class="pi">🏁</div><h3>سالات اللعبة</h3><p>⭐ النقاط: ' + Math.floor(score) + '<br>وصلتي للمرحلة ' + level + '<br>🏆 القياسي: ' + bestOf(cur.meta.id) + '</p>' +
      '<div class="pBtns"><button class="btn primary" type="button" data-solo-act="restartRun">🔁 أعد اللعب من الأول</button>' +
      '<button class="btn" type="button" data-solo-act="startSaved">كمل من القياسي (مرحلة ' + lvlOf(cur.meta.id) + ')</button>' +
      '<button class="btn ghost" type="button" data-solo-act="back">‹ رجع لبهجاوي لايف</button></div>');
  }

  function beginLevel(lv, keepScore){
    level = lv;
    if(!keepScore) score = 0;
    scoreAtLevelStart = score;
    cur.inst.reset(level);
    gState = "playing"; lastHud = "";
    panel("");
    var pb = $("soloPause"); if(pb) pb.textContent = "⏸";
    paintControls(); paintHud(); drawOnce();
  }
  function pauseGame(){
    if(gState !== "playing") return;
    gState = "paused"; showPaused();
    var pb = $("soloPause"); if(pb) pb.textContent = "▶";
  }
  function resumeGame(){
    if(gState !== "paused") return;
    gState = "playing"; panel("");
    var pb = $("soloPause"); if(pb) pb.textContent = "⏸";
  }

  function paintControls(){
    var box = $("soloControls"); if(!box) return;
    var list = (cur && cur.meta.controls) || [];
    box.innerHTML = list.map(function(c){
      return '<button class="soloCtl" type="button" data-solo-ctl="' + esc(c.a) + '">' + esc(c.label) + '</button>';
    }).join("");
  }

  function openGame(id){
    var meta = registry[id]; if(!meta) return;
    ac();
    if(cur && cur.inst.stop) { try{ cur.inst.stop(); }catch(e){} }
    cur = { meta: meta, inst: meta.factory(api) };
    level = 1; score = 0; gState = "ready"; lastHud = "";
    var ov = $("soloOverlay"); ov.hidden = false;
    document.body.classList.add("soloOpen");
    $("soloTitle").textContent = meta.ico + " " + meta.name;
    $("soloSub").textContent = "وحدك · دون غرفة · دون عملات";
    $("soloMsg").textContent = "";
    $("soloPause").textContent = "⏸";
    paintControls();
    cur.inst.reset(1);
    showReady(true);
    startLoop();
    try{ window.scrollTo(0,0); ov.scrollTop = 0; }catch(e){}
  }
  function closeGame(){
    if(cur && (gState === "playing" || gState === "paused")) commitBest(false);
    if(cur && cur.inst.stop) { try{ cur.inst.stop(); }catch(e){} }
    cur = null; gState = "ready";
    if(raf) cancelAnimationFrame(raf); raf = null;
    setMusic(false);
    var ov = $("soloOverlay"); if(ov) ov.hidden = true;
    document.body.classList.remove("soloOpen");
    panel("");
    paintHub();
  }
  function actName(a){
    if(!cur) return;
    sfx("click");
    if(a === "back"){ closeGame(); return; }
    if(a === "start1"){ beginLevel(1, false); return; }
    if(a === "startSaved"){ beginLevel(lvlOf(cur.meta.id), false); return; }
    if(a === "next"){ beginLevel(level + 1, true); return; }
    if(a === "restartLevel"){ score = scoreAtLevelStart; beginLevel(level, true); return; }
    if(a === "restartRun"){ beginLevel(1, false); return; }
    if(a === "resume"){ resumeGame(); return; }
  }

  /* لمس/سحب على الكانفاس + أزرار التحكم + الكيبورد */
  function canvasPos(ev){
    var cv = $("soloCanvas"), r = cv.getBoundingClientRect();
    return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H };
  }
  function bindEvents(){
    var ov = $("soloOverlay"), cv = $("soloCanvas");
    document.addEventListener("click", function(ev){
      var pick = ev.target.closest ? ev.target.closest("[data-solo-open]") : null;
      if(pick){ openGame(pick.dataset.soloOpen); return; }
      var act = ev.target.closest ? ev.target.closest("[data-solo-act]") : null;
      if(act){ actName(act.dataset.soloAct); return; }
      var homeBtn = ev.target.closest ? ev.target.closest("#soloHomeBtn") : null;
      if(homeBtn){
        var nav = document.querySelector('.navInner [data-tab="games"]');
        if(nav) nav.click();
        setTimeout(function(){ var h = $("soloHub"); if(h) h.scrollIntoView({behavior:"smooth", block:"start"}); }, 150);
        return;
      }
      if(ev.target.id === "soloBack"){ closeGame(); return; }
      if(ev.target.id === "soloPause"){
        ac();
        if(gState === "playing") pauseGame(); else if(gState === "paused") resumeGame();
        return;
      }
      if(ev.target.id === "soloRestart"){
        if(cur){ sfx("click"); score = scoreAtLevelStart; beginLevel(level, true); }
        return;
      }
      if(ev.target.id === "soloSound"){
        soundOn = !soundOn;
        ev.target.textContent = soundOn ? "🔊" : "🔇";
        ev.target.classList.toggle("on", soundOn);
        if(soundOn) sfx("click");
        return;
      }
      if(ev.target.id === "soloMusic"){ ac(); setMusic(!musicOn); return; }
    });
    ["pointerdown","pointermove","pointerup","pointercancel"].forEach(function(type){
      cv.addEventListener(type, function(ev){
        if(!cur) return;
        ev.preventDefault();
        var p = canvasPos(ev);
        var ph = type === "pointerdown" ? "down" : (type === "pointermove" ? "move" : "up");
        /* أول لمسة فالكانفاس كتبدا اللعبة إلا كنا فالحالة الأولى */
        if(ph === "down" && gState === "ready"){ beginLevel(1, false); }
        try{ cur.inst.pointer(p.x, p.y, ph); }catch(e){}
      });
    });
    cv.addEventListener("contextmenu", function(ev){ ev.preventDefault(); });
    var ctl = $("soloControls");
    function ctlEv(ev, down){
      var b = ev.target.closest ? ev.target.closest("[data-solo-ctl]") : null;
      if(!b || !cur) return;
      ev.preventDefault();
      b.classList.toggle("down", down);
      if(down && gState === "ready") beginLevel(1, false);
      try{ cur.inst.control(b.dataset.soloCtl, down); }catch(e){}
    }
    ctl.addEventListener("pointerdown", function(ev){ ctlEv(ev, true); });
    ["pointerup","pointercancel","pointerleave"].forEach(function(t){
      ctl.addEventListener(t, function(ev){ ctlEv(ev, false); });
    });
    ctl.addEventListener("contextmenu", function(ev){ ev.preventDefault(); });
    document.addEventListener("keydown", function(ev){
      var ov2 = $("soloOverlay");
      if(!ov2 || ov2.hidden || !cur) return;
      if(ev.key === "Escape"){
        if(gState === "playing") pauseGame();
        else if(gState === "paused") resumeGame();
        return;
      }
      if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"," "].indexOf(ev.key) !== -1) ev.preventDefault();
      if(gState === "ready" && (ev.key === " " || ev.key === "Enter")){ beginLevel(1, false); return; }
      try{ if(cur.inst.key) cur.inst.key(ev.key, ev.type === "keydown"); }catch(e){}
    });
    document.addEventListener("keyup", function(ev){
      var ov2 = $("soloOverlay");
      if(!ov2 || ov2.hidden || !cur) return;
      try{ if(cur.inst.key) cur.inst.key(ev.key, false); }catch(e){}
    });
    document.addEventListener("visibilitychange", function(){
      if(document.hidden && gState === "playing") pauseGame();
    });
  }

  function paintHub(){
    var box = $("soloHub"); if(!box) return;
    var cards = order.map(function(id){
      var m = registry[id];
      return '<button class="soloCard" type="button" data-solo-open="' + esc(id) + '">' +
        '<span class="si" aria-hidden="true">' + m.ico + '</span><b>' + esc(m.name) + '</b>' +
        '<span>' + esc(m.desc) + '</span>' +
        '<span class="sb">🏆 ' + bestOf(id) + ' · مرحلة ' + lvlOf(id) + '</span></button>';
    }).join("");
    box.innerHTML = '<div class="soloHubHead"><h3>🎮 ألعاب فردية</h3><span class="soloFree">دون عملات · دون انتظار</span></div>' +
      '<p class="hint" style="margin:0">العب وحدك في أي وقت، دون غرفة صوتية ودون لاعب ثانٍ. تُحفظ النقاط والقياسي على جهازك.</p>' +
      '<div class="soloGrid">' + cards + '</div>';
  }

  function init(){
    if(!order.length) return;
    bindEvents();
    paintHub();
    var sb = $("soloSound"); if(sb) sb.classList.add("on");
    try{
      var q = new URLSearchParams(location.search);
      var want = q.get("solo");
      if(want && registry[want]) setTimeout(function(){ openGame(want); }, 250);
    }catch(e){}
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.BJSolo = {
    register: function(meta, factory){
      if(!registry[meta.id]) order.push(meta.id);
      meta.factory = factory;
      registry[meta.id] = meta;
    },
    open: openGame,
    close: closeGame,
    state: function(){ return { state: gState, level: level, score: score, game: cur ? cur.meta.id : null, best: cur ? bestOf(cur.meta.id) : 0 }; },
    act: function(a){ actName(a); },
    control: function(a, down){ if(cur) cur.inst.control(a, down !== false); },
    pointer: function(x, y, ph){ if(cur) cur.inst.pointer(x, y, ph || "down"); },
    hud: function(){ return cur && cur.inst.hud ? cur.inst.hud() : ""; },
    ids: function(){ return order.slice(); },
    meta: function(id){ var m = registry[id]; return m ? { id:m.id, ico:m.ico, name:m.name, desc:m.desc || "" } : null; },
    best: function(id){ return bestOf(id); },
    lvl: function(id){ return lvlOf(id); }
  };
})();
