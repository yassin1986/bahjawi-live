"use strict";
/* =============================================================
   BAHJAWI PREMIUM · Super Slot 777 (فردية، كازينو)
   عرض أصلي جديد (777 ذهبي) فوق نفس عقد الخادم "slot" الموجود:
   نفس الرموز الموزونة، نفس جدول الأرباح، نفس حد الرهان 100،
   ونفس حماية الخادم (idempotency + بلا رجوع محلي صامت ملي الخادم يفشل).
   ============================================================= */
(function(){
  if(!window.CasinoCore) return;

  /* id كيبقى نفس id الخادم باش العقد ما يتبدلش؛ العرض (emoji) جديد كلياً.
     coffee→🍒 ×5 · pot→🍋 ×6 · cheb→🔔 ×8 · star→⭐ ×12 · moon→💎 ×20 · khamsa→7️⃣ ×40 */
  var SYM = [
    { id:"coffee", e:"🍒", w:6, p3:5,  p2:0.4, name:{ar:"كرز",fr:"Cerise",en:"Cherry"} },
    { id:"pot",    e:"🍋", w:5, p3:6,  p2:0.5, name:{ar:"ليمون",fr:"Citron",en:"Lemon"} },
    { id:"cheb",   e:"🔔", w:4, p3:8,  p2:0.6, name:{ar:"جرس",fr:"Cloche",en:"Bell"} },
    { id:"star",   e:"⭐", w:3, p3:12, p2:0.8, name:{ar:"نجمة",fr:"Étoile",en:"Star"} },
    { id:"moon",   e:"💎", w:2, p3:20, p2:0,   name:{ar:"جوهرة",fr:"Gemme",en:"Gem"} },
    { id:"khamsa", e:"7️⃣", w:1, p3:40, p2:0,   name:{ar:"777 الجائزة الكبرى",fr:"Jackpot 777",en:"777 Jackpot"} }
  ];
  var BAG = [];
  SYM.forEach(function(s){ for(var i = 0; i < s.w; i++) BAG.push(s); });
  var STAKES = [10, 25, 50, 100];

  function pick(){ return BAG[Math.floor(Math.random() * BAG.length)]; }
  function symById(id){ for(var i = 0; i < SYM.length; i++) if(SYM[i].id === id) return SYM[i]; return null; }
  var svgSeq = 0;
  /* رموز SVG أصلية لامعة (كرز/ليمون/جرس/نجمة/جوهرة/7) — نفس id والعقد، العرض فقط كيتبدل */
  function symSvg(id){
    var u = "s777g" + (++svgSeq), h = "";
    if(id === "coffee"){
      h = '<defs><radialGradient id="'+u+'r" cx="35%" cy="28%" r="82%"><stop offset="0%" stop-color="#ffb3c2"/><stop offset="45%" stop-color="#e01e4f"/><stop offset="100%" stop-color="#8f0f30"/></radialGradient><linearGradient id="'+u+'l" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6fd67f"/><stop offset="100%" stop-color="#178a42"/></linearGradient></defs>'
        + '<path d="M24 34 Q28 16 46 10" fill="none" stroke="#178a42" stroke-width="3.5" stroke-linecap="round"/>'
        + '<path d="M44 28 Q42 16 46 10" fill="none" stroke="#178a42" stroke-width="3" stroke-linecap="round"/>'
        + '<path d="M46 10 Q37 3 29 8 Q37 17 46 10Z" fill="url(#'+u+'l)" stroke="#0d5c2c" stroke-width="1"/>'
        + '<circle cx="23" cy="43" r="14" fill="url(#'+u+'r)" stroke="#6e0a24" stroke-width="1.6"/>'
        + '<circle cx="44" cy="38" r="12" fill="url(#'+u+'r)" stroke="#6e0a24" stroke-width="1.6"/>'
        + '<ellipse cx="18" cy="37" rx="4.5" ry="3" fill="#ffffff" opacity=".75" transform="rotate(-25 18 37)"/>'
        + '<ellipse cx="40" cy="33" rx="3.8" ry="2.5" fill="#ffffff" opacity=".7" transform="rotate(-25 40 33)"/>';
    }else if(id === "pot"){
      h = '<defs><radialGradient id="'+u+'y" cx="35%" cy="28%" r="85%"><stop offset="0%" stop-color="#fff3a6"/><stop offset="50%" stop-color="#ffd23c"/><stop offset="100%" stop-color="#e09a10"/></radialGradient><linearGradient id="'+u+'l" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6fd67f"/><stop offset="100%" stop-color="#178a42"/></linearGradient></defs>'
        + '<path d="M32 22 Q36 10 49 11 Q45 22 32 22Z" fill="url(#'+u+'l)" stroke="#0d5c2c" stroke-width="1"/>'
        + '<ellipse cx="32" cy="36" rx="20" ry="13" transform="rotate(-18 32 36)" fill="url(#'+u+'y)" stroke="#9c6a10" stroke-width="1.6"/>'
        + '<circle cx="13" cy="42" r="3.4" fill="#f3c54a" stroke="#9c6a10" stroke-width="1"/>'
        + '<circle cx="51" cy="30" r="3.4" fill="#f3c54a" stroke="#9c6a10" stroke-width="1"/>'
        + '<ellipse cx="25" cy="30" rx="7" ry="3.2" fill="#ffffff" opacity=".55" transform="rotate(-18 25 30)"/>';
    }else if(id === "cheb"){
      h = '<defs><linearGradient id="'+u+'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffe9a8"/><stop offset="45%" stop-color="#f3c54a"/><stop offset="100%" stop-color="#b8862b"/></linearGradient></defs>'
        + '<circle cx="32" cy="11" r="4" fill="#c99236" stroke="#7a4a10" stroke-width="1.2"/>'
        + '<path d="M24 20 Q24 14 32 14 Q40 14 40 20 L42 38 Q42 42 37 42 L27 42 Q22 42 22 38 Z" fill="url(#'+u+'g)" stroke="#7a4a10" stroke-width="1.6"/>'
        + '<path d="M19 42 Q32 49 45 42 L47 49 Q32 56 17 49 Z" fill="url(#'+u+'g)" stroke="#7a4a10" stroke-width="1.6"/>'
        + '<circle cx="32" cy="53" r="4.4" fill="#8a5a10" stroke="#5e3d12" stroke-width="1"/>'
        + '<path d="M27 20 Q26 28 27 38" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>';
    }else if(id === "star"){
      h = '<defs><linearGradient id="'+u+'s" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff3c4"/><stop offset="55%" stop-color="#f3c54a"/><stop offset="100%" stop-color="#c2263f"/></linearGradient></defs>'
        + '<polygon points="32,8 37.9,23.9 54.8,24.6 41.5,35.1 46.1,51.4 32,42 17.9,51.4 22.5,35.1 9.2,24.6 26.1,23.9" fill="url(#'+u+'s)" stroke="#8a5a10" stroke-width="1.8" stroke-linejoin="round"/>'
        + '<polygon points="32,14 35.5,25 41,27 33,31.5 35,43 32,36 29,43 31,31.5 23,27 28.5,25" fill="#ffffff" opacity=".35"/>';
    }else if(id === "moon"){
      h = '<defs><linearGradient id="'+u+'d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#b8f6ff"/><stop offset="45%" stop-color="#35c8e8"/><stop offset="100%" stop-color="#0b7ea8"/></linearGradient></defs>'
        + '<path d="M14 22 L24 12 H40 L50 22 L32 54 Z" fill="url(#'+u+'d)" stroke="#0b5e6e" stroke-width="1.8" stroke-linejoin="round"/>'
        + '<path d="M14 22 H50 M24 12 L28 22 L32 54 M40 12 L36 22 L32 54 M28 22 H36" fill="none" stroke="#ffffff" stroke-opacity=".65" stroke-width="1.4"/>'
        + '<path d="M20 20 L28 14 H32 L26 22 Z" fill="#ffffff" opacity=".55"/>'
        + '<path d="M48 8 l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8Z" fill="#fff3c4"/>';
    }else{
      h = '<defs><linearGradient id="'+u+'7" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff6cf"/><stop offset="48%" stop-color="#f3c54a"/><stop offset="82%" stop-color="#e01e4f"/><stop offset="100%" stop-color="#ff7a3c"/></linearGradient></defs>'
        + '<text x="32" y="50" text-anchor="middle" font-family="Arial, sans-serif" font-size="47" font-weight="900" fill="rgba(40,5,30,.45)">7</text>'
        + '<text x="32" y="47" text-anchor="middle" font-family="Arial, sans-serif" font-size="47" font-weight="900" fill="url(#'+u+'7)" stroke="#5e0a2e" stroke-width="1.4" style="paint-order:stroke">7</text>'
        + '<circle cx="12" cy="14" r="2.2" fill="#ffe9a8"/><circle cx="53" cy="20" r="1.8" fill="#57d7ff"/><circle cx="50" cy="50" r="2" fill="#ffd76a"/>';
    }
    return '<svg class="s777sym" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' + h + '</svg>';
  }

  CasinoCore.register({
    id: "super777",
    ico: "7️⃣",
    art: "7️⃣",
    type: "solo",
    name: { ar:"Super Slot 777", fr:"Super Slot 777", en:"Super Slot 777" },
    tag:  { ar:"3 بكرات · الجائزة 777 ×40", fr:"3 rouleaux · jackpot 777 ×40", en:"3 reels · 777 jackpot ×40" },
    typeNote: { ar:"ضد الدار: الماكينة هي الخصم", fr:"Contre la machine", en:"Against the machine" },
    rules: {
      ar: [
        "اللعب فردي: نتا والماكينة الذهبية 777، بلا لاعبين آخرين.",
        "اختار الرهان ثم دور البكرات الثلاث. الرموز موزونة بالندرة بحال سلوت بهجاوي.",
        "3 كرز 🍒 = ×5 · 3 ليمون 🍋 = ×6 · 3 جرس 🔔 = ×8 · 3 نجمة ⭐ = ×12 · 3 جوهرة 💎 = ×20.",
        "الجائزة الكبرى: 7️⃣7️⃣7️⃣ = ×40. جوج بحال بحال كيعطيو ربح صغير على الكرز والليمون والجرس والنجمة.",
        "النتائج كتتسجل فالخادم فنفس عقد السلوت الموجود ملي محفظة الخادم مفعلة؛ ملي الخادم ما يجاوبش، اللعبة كتوقف بلا ما تقطع الكوينز وبلا لعب محلي خفي.",
        "الوضع المجاني كيخليك تجرب بلا كوينز وبلا ربح. الكوينز افتراضية فقط، ماشي فلوس حقيقية، بلا شراء وبلا سحب."
      ],
      fr: [
        "Jeu solo contre la machine dorée 777.",
        "Choisissez une mise puis lancez les 3 rouleaux. Symboles pondérés comme le slot Bahjawi.",
        "3 cerises 🍒 = ×5 · 3 citrons 🍋 = ×6 · 3 cloches 🔔 = ×8 · 3 étoiles ⭐ = ×12 · 3 gemmes 💎 = ×20.",
        "Jackpot : 7️⃣7️⃣7️⃣ = ×40. Deux identiques paient un petit gain sur les 4 premiers symboles.",
        "Résultats enregistrés côté serveur via le même contrat slot quand il est actif ; si le serveur ne répond pas, aucun prélèvement et aucun jeu local caché.",
        "Mode gratuit sans jetons ni gains. Jetons virtuels uniquement, pas d'argent réel, aucun achat ni retrait."
      ],
      en: [
        "Solo play against the golden 777 machine.",
        "Pick a stake and spin the 3 reels. Symbols are weighted by rarity, same as Bahjawi Slot.",
        "3 cherries 🍒 = ×5 · 3 lemons 🍋 = ×6 · 3 bells 🔔 = ×8 · 3 stars ⭐ = ×12 · 3 gems 💎 = ×20.",
        "Jackpot: 7️⃣7️⃣7️⃣ = ×40. Two matching pay a small prize on the first four symbols.",
        "Results settle on the server through the existing slot contract when the server wallet is active; if the server fails, no charge and no silent local play.",
        "Free play tries without chips and without payouts. Virtual chips only, no real money, no purchases, no cash-out."
      ]
    },
    mount: function(stage, api){
      var stake = 25, busy = false, timers = [], lastWin = 0;

      var payRows = SYM.map(function(s){
        return '<span>' + symSvg(s.id) + ' ×3<b>' + s.p3 + '</b></span>';
      }).join("") + SYM.filter(function(s){ return s.p2 > 0; }).map(function(s){
        return '<span>' + symSvg(s.id) + ' ×2<b>' + s.p2 + '</b></span>';
      }).join("");

      var bulbs = "";
      for(var bi = 0; bi < 14; bi++) bulbs += '<i class="s777bulb" style="--d:' + (bi * 0.08).toFixed(2) + 's"></i>';

      stage.innerHTML =
        '<div class="s777cabinet" data-ui="cabinet">' +
        '<div class="s777marq" aria-hidden="true"><div class="s777bulbs">' + bulbs + '</div><div class="s777title"><span>★</span><b>SUPER SLOT 777</b><span>★</span></div></div>' +
        '<div class="s777body">' +
          '<div class="csReels">' +
            '<div class="csReel" data-reel="0"><span class="csReelSpin s777spinStrip">' + symSvg("khamsa") + symSvg("moon") + symSvg("star") + '</span><b data-face>' + symSvg("khamsa") + '</b><span class="s777shine"></span></div>' +
            '<div class="csReel" data-reel="1"><span class="csReelSpin s777spinStrip">' + symSvg("star") + symSvg("coffee") + symSvg("cheb") + '</span><b data-face>' + symSvg("moon") + '</b><span class="s777shine"></span></div>' +
            '<div class="csReel" data-reel="2"><span class="csReelSpin s777spinStrip">' + symSvg("pot") + symSvg("cheb") + symSvg("khamsa") + '</span><b data-face>' + symSvg("star") + '</b><span class="s777shine"></span></div>' +
          '</div>' +
          '<button class="s777lever" type="button" data-ui="lever" aria-label="' + api.esc(api.tr({ar:"دور 777",fr:"Tourner 777",en:"Spin 777"})) + '"><span class="s777leverArm"><i></i></span><em>777</em></button>' +
        '</div>' +
        '<div class="s777fx" data-ui="fx" aria-hidden="true"></div>' +
        '<div class="s777meters" style="margin-top:11px">' +
          '<div class="s777meter"><span>' + api.esc(api.tr({ar:"الرصيد",fr:"Solde",en:"Balance"})) + '</span><b data-ui="balv">—</b></div>' +
          '<div class="s777meter"><span>' + api.esc(api.t("bet")) + '</span><b>🪙 <i data-ui="stake">25</i><b data-ui="betv" hidden>25</b></b></div>' +
          '<div class="s777meter win"><span>' + api.esc(api.tr({ar:"الربح",fr:"Gain",en:"Win"})) + '</span><b data-ui="winv">0</b></div>' +
        '</div>' +
        '<div class="csChips" data-ui="chips"></div>' +
        '<div class="csPay">' + payRows + '</div>' +
        '<p class="csMsg" data-ui="msg"></p>' +
        '<button class="csBtn primary block s777spinBtn" type="button" data-ui="spin">' +
          api.esc(api.tr({ar:"دور 777",fr:"Tourner 777",en:"Spin 777"})) + '</button>' +
        '<div class="s777splash" data-ui="splash" aria-hidden="true"><div class="s777splash7">777</div><div class="s777splashT">SUPER SLOT</div><div class="s777splashAr">جاري التحميل…</div><div class="s777load"><i></i></div></div>' +
        '</div>';

      var reels = [].slice.call(stage.querySelectorAll("[data-reel]"));
      var faces = reels.map(function(r){ return r.querySelector("[data-face]"); });
      var spinners = reels.map(function(r){ return r.querySelector(".csReelSpin"); });
      var chipsBox = stage.querySelector("[data-ui=chips]");
      var msg = stage.querySelector("[data-ui=msg]");
      var spinBtn = stage.querySelector("[data-ui=spin]");
      var marq = stage.querySelector(".s777marq");
      var cab = stage.querySelector("[data-ui=cabinet]");
      var fx = stage.querySelector("[data-ui=fx]");
      var splash = stage.querySelector("[data-ui=splash]");
      var leverBtn = stage.querySelector("[data-ui=lever]");
      if(splash){
        timers.push(setTimeout(function(){ if(splash) splash.classList.add("gone"); timers.push(setTimeout(function(){ if(splash) splash.remove(); }, 500)); }, 1500));
      }
      function burstFx(big){
        if(!fx) return;
        var colsFx = ["#ffd76a","#ff5d8f","#57d7ff","#fff3c4","#7ce7d8","#ff8a3c"];
        var html = "";
        var countFx = big ? 64 : 26;
        for(var fi = 0; fi < countFx; fi++){
          var leftFx = (6 + Math.random() * 88).toFixed(1);
          var dxFx = Math.round((Math.random() - 0.5) * 220);
          var rotFx = Math.round(Math.random() * 640 - 320);
          var delFx = (Math.random() * 0.25).toFixed(2);
          html += '<span class="s777bit" style="left:' + leftFx + '%;--c:' + colsFx[fi % colsFx.length] + ';--dx:' + dxFx + 'px;--r:' + rotFx + 'deg;animation-delay:' + delFx + 's"></span>';
        }
        fx.innerHTML = html;
        timers.push(setTimeout(function(){ fx.innerHTML = ""; if(cab) cab.classList.remove("win"); }, 2000));
      }

      function paintMeters(){
        var balEl = stage.querySelector("[data-ui=balv]"); if(balEl) balEl.textContent = api.fmt(api.bal());
        var betEl = stage.querySelector("[data-ui=betv]"); if(betEl) betEl.textContent = stake;
        var winEl = stage.querySelector("[data-ui=winv]"); if(winEl) winEl.textContent = api.fmt(lastWin);
        var stakeEl = stage.querySelector("[data-ui=stake]"); if(stakeEl) stakeEl.textContent = stake;
      }
      function paintChips(){
        chipsBox.innerHTML = STAKES.map(function(v){
          return '<button class="csChip' + (v === stake ? " on" : "") + '" type="button" data-stake="' + v + '">' + v + '</button>';
        }).join("");
        paintMeters();
      }
      function setMsg(txt, cls){ msg.textContent = txt || ""; msg.className = "csMsg" + (cls ? " " + cls : ""); }
      function clearHit(){ reels.forEach(function(r){ r.classList.remove("hit"); }); if(marq) marq.classList.remove("jackpot"); if(cab) cab.classList.remove("win"); }
      function chipsBusy(off){
        Array.prototype.forEach.call(chipsBox.querySelectorAll("button"), function(b){ b.disabled = !!off; });
      }

      async function spin(){
        if(busy) return;
        var srv = null;
        if(!api.demo()){
          busy = true; spinBtn.disabled = true;
          try{ srv = await api.serverPlay("slot", stake, null); }catch(e){ srv = null; }
          if(!srv || srv.error || srv.insufficient){
            busy = false; spinBtn.disabled = false;
            setMsg((srv && srv.insufficient) ? api.t("stakeErr") : api.serverErr(), "bad");
            return;
          }
        }
        if(!srv && api.stake(stake) === -1){ busy = false; spinBtn.disabled = false; setMsg(api.t("stakeErr"), "bad"); return; }
        busy = true; spinBtn.disabled = true; clearHit(); setMsg(""); lastWin = 0; paintMeters();
        chipsBusy(true);
        api.sfx("spin");
        if(leverBtn){ leverBtn.classList.add("pulled"); leverBtn.disabled = true; timers.push(setTimeout(function(){ leverBtn.classList.remove("pulled"); }, 480)); }

        var out = null;
        if(srv && srv.symbols && srv.symbols.length === 3){
          out = srv.symbols.map(symById);
          if(out.indexOf(null) >= 0) out = null;
        }
        if(!out) out = [pick(), pick(), pick()];
        reels.forEach(function(r, i){
          r.classList.add("rolling");
          spinners[i].style.display = "grid";
        });
        out.forEach(function(s, i){
          timers.push(setTimeout(function(){
            faces[i].innerHTML = symSvg(s.id);
            reels[i].classList.remove("rolling");
            spinners[i].style.display = "none";
            api.sfx("tick");
            if(i === out.length - 1) settle(out, srv);
          }, 700 + i * 480));
        });
      }

      function settle(out, srv){
        busy = false; spinBtn.disabled = false; if(leverBtn) leverBtn.disabled = false; chipsBusy(false);
        var a = out[0], b = out[1], c = out[2];
        var profit = 0, tag = "·", jackpot = false;

        if(a.id === b.id && b.id === c.id){
          profit = Math.round(stake * a.p3);
          tag = "×" + a.p3;
          jackpot = (a.id === "khamsa");
          reels.forEach(function(r){ r.classList.add("hit"); });
          if(jackpot && marq) marq.classList.add("jackpot");
        }else{
          var pair = (a.id === b.id) ? a : (b.id === c.id) ? b : (a.id === c.id) ? a : null;
          if(pair && pair.p2 > 0){
            profit = Math.round(stake * pair.p2);
            tag = "×" + pair.p2;
            reels.forEach(function(r, i){
              if(out[i].id === pair.id) r.classList.add("hit");
            });
          }
        }

        if(srv && srv.payout != null) profit = Math.round(Number(srv.payout) || 0);
        if(profit > 0){
          if(!srv) api.pay(profit);
          api.sfx("win");
          if(cab) cab.classList.add("win");
          burstFx(jackpot);
          if(jackpot) api.sfx("coin");
          var head = jackpot
            ? api.tr({ar:"🎉 777 JACKPOT! الجائزة الكبرى",fr:"🎉 JACKPOT 777 !",en:"🎉 777 JACKPOT!"})
            : api.tr({ar:"ربحت",fr:"Gagné",en:"Won"});
          setMsg(head + " " + api.fmt(profit) + " 🪙 (" + tag + ")" +
            (api.demo() ? " · " + api.t("demoTag") : ""), "good");
          api.record({ g:"super777", bet:stake, delta: api.demo() ? 0 : profit - stake, out:tag,
            detail: a.e + b.e + c.e + " " + tag });
        }else{
          api.sfx("lose");
          setMsg(api.tr({ar:"بلا ربح هاد الدورة",fr:"Rien cette fois",en:"No win this spin"}), "bad");
          api.record({ g:"super777", bet:stake, delta: api.demo() ? 0 : -stake, out:"loss",
            detail: a.e + b.e + c.e });
        }
        lastWin = profit > 0 ? profit : 0;
        paintMeters();
        if(api.refreshBal) api.refreshBal();
      }

      stage.addEventListener("click", function(ev){
        var b = ev.target.closest("button"); if(!b) return;
        if(b.dataset.stake){ if(busy) return; stake = Number(b.dataset.stake); api.sfx("click"); paintChips(); return; }
        if(b === spinBtn || b === leverBtn) spin();
      });

      paintChips();

      return { destroy: function(){ busy = false; timers.forEach(clearTimeout); timers.length = 0; if(fx) fx.innerHTML = ""; } };
    }
  });
})();
