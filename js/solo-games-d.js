"use strict";
/* ألعاب فردية ز+ح: ملك السلة وحامي المملكة */
(function(){
  function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
  function circle(c,x,y,r){ c.beginPath(); c.arc(x,y,r,0,6.2832); }

  /* ========== 7) ملك السلة ========== */
  function basketGame(api){
    var ball, dragging, pull, baskets, ballsLeft, target, lvl, dead, rimX0, shotScored, waitT, msgT;
    var BALL = { x: 92, y: 428, r: 15 };
    function rimY(){ return 150; }
    function rimX(t){ return lvl >= 3 ? rimX0 + Math.sin(t * (0.7 + lvl * 0.08)) * 42 : rimX0; }
    function reset(level){
      lvl = level; dead = false; baskets = 0; shotScored = false; waitT = 0; msgT = 0;
      ballsLeft = 9 + level * 2; target = 3 + level;
      rimX0 = 288;
      ball = null; dragging = false; pull = null;
      api.msg("اسحب للوراء (لتحت-اليسار) وصوّب، وطلق باش تدخل الكرة 🏀 · الهدف " + target + " سلات");
    }
    function newBall(){
      ball = { x: BALL.x, y: BALL.y, vx: 0, vy: 0, flying: false, rot: 0, prevY: BALL.y };
      shotScored = false;
    }
    var dragStart = null;
    function dragVelocity(){
      if(!dragStart || !pull) return null;
      var vx = -(pull.x - dragStart.x) * 4.2, vy = -(pull.y - dragStart.y) * 4.2;
      var sp = Math.hypot(vx, vy);
      if(sp > 980){ vx *= 980/sp; vy *= 980/sp; }
      return { vx: vx, vy: vy, sp: sp };
    }
    function shootFromPull(){
      if(!ball || ball.flying || dead) return;
      var v = dragVelocity(); if(!v) return;
      if(v.sp < 180){ api.msg("اسحب أكثر للوراء باش تعطي قوة للضربة"); return; }
      ball.vx = v.vx; ball.vy = v.vy; ball.flying = true;
      api.sfx("shoot");
    }
    function update(dt){
      if(dead) return;
      if(msgT > 0) msgT -= dt;
      var rx = rimX(perf());
      if(!ball){ newBall(); return; }
      if(!ball.flying) return;
      ball.prevY = ball.y;
      ball.vy += 920 * dt;
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      ball.rot += ball.vx * dt * 0.02;
      /* لوحة السلة */
      var bb = { x: rx + 58, y: rimY() - 52, w: 12, h: 58 };
      if(ball.x + ball.r > bb.x && ball.x - ball.r < bb.x + bb.w && ball.y > bb.y && ball.y < bb.y + bb.h){
        if(ball.vx > 0){ ball.x = bb.x - ball.r; }
        ball.vx = -Math.abs(ball.vx) * 0.55; api.sfx("bounce");
      }
      /* حافة السلة */
      [rx, rx + 64].forEach(function(ex){
        var ey = rimY();
        var d = Math.hypot(ball.x - ex, ball.y - ey);
        if(d < ball.r + 5 && d > 0.01){
          var nx2 = (ball.x - ex) / d, ny2 = (ball.y - ey) / d;
          ball.x = ex + nx2 * (ball.r + 5); ball.y = ey + ny2 * (ball.r + 5);
          var dot = ball.vx * nx2 + ball.vy * ny2;
          if(dot < 0){ ball.vx -= 1.6 * dot * nx2; ball.vy -= 1.6 * dot * ny2; ball.vx *= 0.72; ball.vy *= 0.72; api.sfx("bounce"); }
        }
      });
      /* تسجيل: كرة نازلة كتقطع مستوى السلة بين الحافتين */
      if(!shotScored && ball.vy > 0 && ball.prevY <= rimY() && ball.y > rimY() && ball.x > rx + 4 && ball.x < rx + 60){
        shotScored = true; baskets++;
        var pts = 20; api.addScore(pts, "win");
        api.msg("🏀 سلة! " + baskets + "/" + target + (accurate() ? " · دقيقة!" : ""));
        if(baskets >= target){ dead = true; api.levelComplete(); return; }
      }
      /* نهاية الضربة */
      var floorY = 500 - ball.r;
      if(ball.y >= floorY - 1 && Math.abs(ball.vy) < 160){
        ball.y = floorY; endShot();
      } else if(ball.y >= floorY){
        ball.y = floorY; ball.vy = -Math.abs(ball.vy) * 0.42; ball.vx *= 0.7; api.sfx("bounce");
        if(Math.abs(ball.vy) < 90) endShot();
      }
      if(ball.x < -30 || ball.x > 430 || ball.y > 540) endShot();
    }
    function accurate(){ return shotScored; }
    function perf(){ return _t; }
    var _t = 0;
    function endShot(){
      if(dead || !ball) return;
      ball.flying = false;
      ballsLeft--;
      if(baskets < target && ballsLeft <= 0){
        dead = true; api.gameOver(); return;
      }
      waitT = 0.35;
      var doneBall = ball;
      setTimeout(function(){ if(!dead) { ball = null; newBall(); } }, 380);
      void doneBall;
    }
    function draw(c){
      _t += 0.016;
      var g = c.createLinearGradient(0,0,0,500);
      g.addColorStop(0,"#3a2415"); g.addColorStop(1,"#5a3a20");
      c.fillStyle = g; c.fillRect(0,0,400,500);
      /* أرضية ملعب */
      c.fillStyle = "#7a4a26"; c.fillRect(0, 430, 400, 70);
      c.strokeStyle = "rgba(255,240,210,.5)"; c.lineWidth = 3;
      c.beginPath(); c.arc(200, 500, 150, 3.4, 6.0); c.stroke();
      c.beginPath(); c.moveTo(0,430); c.lineTo(400,430); c.stroke();
      /* جمهور */
      c.fillStyle = "rgba(255,255,255,.10)";
      for(var i=0;i<40;i++){ circle(c, 12 + (i%10)*40, 16 + Math.floor(i/10)*22, 7); c.fill(); }
      /* السلة */
      var rx = rimX(_t), ry = rimY();
      c.fillStyle = "#c8ccd4"; rr(c, rx+58, ry-56, 12, 62, 3); c.fill();
      c.fillStyle = "#e63946"; rr(c, rx+44, ry-44, 8, 34, 2); c.fill();
      /* الشبكة */
      c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 2;
      c.beginPath();
      for(var s=0;s<5;s++){
        var top = rx + 4 + s*14;
        c.moveTo(top, ry); c.lineTo(top + (s%2? -5: 5) + 8, ry + 26);
      }
      c.stroke();
      c.beginPath(); c.moveTo(rx+2, ry+26); c.lineTo(rx+62, ry+26); c.stroke();
      /* الحافة */
      c.strokeStyle = "#e8641b"; c.lineWidth = 5; c.lineCap = "round";
      c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx+64, ry); c.stroke();
      /* الكرة */
      var bx = ball ? ball.x : BALL.x, by = ball ? ball.y : BALL.y;
      if(ball){
        circle(c, bx, by, BALL.r); c.fillStyle = "#e8641b"; c.fill();
        c.strokeStyle = "#7a2d08"; c.lineWidth = 2; c.stroke();
        c.save(); c.translate(bx,by); c.rotate(ball.rot || 0);
        c.beginPath(); c.moveTo(-BALL.r,0); c.lineTo(BALL.r,0); c.moveTo(0,-BALL.r); c.lineTo(0,BALL.r); c.stroke();
        c.beginPath(); c.arc(0,0,BALL.r*0.62,0,6.28); c.stroke();
        c.restore();
      }
      /* مسار المعاينة أثناء السحب */
      if(dragging && pull && ball && !ball.flying){
        var dv=dragVelocity(); var vx=dv?dv.vx:0, vy=dv?dv.vy:0;
        var px=ball.x, py=ball.y, pvx=vx, pvy=vy;
        c.fillStyle="rgba(255,255,255,.85)";
        for(var k=0;k<26;k++){
          pvy += 920*0.033; px += pvx*0.033; py += pvy*0.033;
          if(py>500) break;
          circle(c,px,py,2.6); c.fill();
        }
        /* خط السحب */
        c.strokeStyle="rgba(233,189,88,.9)"; c.lineWidth=3;
        c.beginPath(); c.moveTo(BALL.x,BALL.y); c.lineTo(pull.x,pull.y); c.stroke(); circle(c,pull.x,pull.y,5); c.fillStyle="#e9bd58"; c.fill();
      }
      c.fillStyle="#fff7ef"; c.font="bold 13px sans-serif"; c.textAlign="left";
      c.fillText("🏀 " + baskets + "/" + target + " · كرات باقية " + Math.max(0,ballsLeft), 10, 22);
    }
    return {
      reset: function(lv){ _t = 0; reset(lv); newBall(); },
      update: update, draw: draw,
      pointer: function(x,y,ph){
        if(dead) return;
        if(ph === "down"){ if(ball && !ball.flying){ dragging = true; dragStart = {x:x,y:y}; pull = {x:x,y:y}; } }
        else if(ph === "move" && dragging){ pull = {x:x,y:y}; }
        else if(ph === "up" && dragging){ dragging = false; pull = {x:x,y:y}; if(pull) shootFromPull(); pull = null; dragStart = null; }
      },
      control: function(){},
      key: function(k, down){
        if(!down || dead || !ball) return;
        if(k === " " && ball && !ball.flying){ dragStart = {x:200,y:300}; pull = {x:200-150, y:300+175}; shootFromPull(); }
      },
      hud: function(){ return "🏀 " + baskets + "/" + target + " · 🎱 " + Math.max(0,ballsLeft); },
      stop: function(){ dragging = false; }
    };
  }

  /* ========== 8) حامي المملكة: استراتيجية وحماية القلعة ========== */
  var PATH = [ {x:-20,y:92}, {x:262,y:92}, {x:262,y:212}, {x:92,y:212}, {x:92,y:332}, {x:268,y:332}, {x:330,y:396} ];
  var SLOTS = [ {x:70,y:52}, {x:170,y:140}, {x:315,y:150}, {x:170,y:255}, {x:45,y:270}, {x:170,y:375}, {x:315,y:275}, {x:352,y:330} ];
  function kingdomGame(api){
    var enemies, towers, shots, gold, castleHp, wave, wavesTotal, toSpawn, spawnT, betweenT, state2, lvl, dead, selSlot, kills;
    function pathSegs(){
      var segs=[], total=0;
      for(var i=0;i<PATH.length-1;i++){
        var a=PATH[i], b=PATH[i+1], len=Math.hypot(b.x-a.x,b.y-a.y);
        segs.push({a:a,b:b,len:len,start:total}); total+=len;
      }
      return { segs: segs, total: total };
    }
    var P = pathSegs();
    function posAt(d){
      for(var i=0;i<P.segs.length;i++){
        var s=P.segs[i];
        if(d<=s.start+s.len||i===P.segs.length-1){
          var t=s.len?Math.max(0,Math.min(1,(d-s.start)/s.len)):0;
          return { x:s.a.x+(s.b.x-s.a.x)*t, y:s.a.y+(s.b.y-s.a.y)*t };
        }
      }
      return PATH[PATH.length-1];
    }
    function startWave(){
      wave++;
      toSpawn = 7 + lvl*3 + wave*2;
      spawnT = 0.4; state2 = "fighting";
      api.msg("⚔️ الموجة " + wave + "/" + wavesTotal + " — الأعداء جايين للقلعة!");
    }
    function reset(level){
      lvl = level; dead = false;
      enemies=[]; towers=[]; shots=[];
      SLOTS.forEach(function(s){ s.tower = null; });
      gold = 130 + level*25; castleHp = 20; wave = 0;
      wavesTotal = 2 + Math.ceil(level/1.5);
      toSpawn = 0; spawnT = 0; betweenT = 1.2; state2 = "between";
      selSlot = -1; kills = 0;
      api.msg("اضغط بلاصة بناء، واختار برج 🏹 ولا 💣 بذهب اللعبة (ماشي كوينز بهجاوي)");
    }
    function spawnEnemy(){
      var roll = Math.random();
      var type = "normal";
      if(lvl >= 2 && roll > 0.82) type = "tank";
      else if(roll > 0.55) type = "runner";
      var hpMul = 1 + (lvl-1)*0.35 + (wave-1)*0.22;
      var def = type==="tank" ? { hp: 95*hpMul, sp: 30, reward: 22, dmg: 3, r: 15, col:"#7d3c98" }
        : type==="runner" ? { hp: 26*hpMul, sp: 78, reward: 9, dmg: 1, r: 11, col:"#e67e22" }
        : { hp: 48*hpMul, sp: 46, reward: 13, dmg: 1, r: 13, col:"#c0392b" };
      enemies.push({ d:0, hp:def.hp, maxHp:def.hp, sp:def.sp*(0.9+Math.random()*0.25), reward:def.reward, dmg:def.dmg, r:def.r, col:def.col, type:type, slowT:0 });
    }
    function towerCost(kind){ return kind==="archer"?50:110; }
    function upgradeCost(t){ return Math.round((t.kind==="archer"?40:85) * t.level); }
    function build(kind){
      if(selSlot < 0){ api.msg("اضغط بلاصة بناء أولاً"); return; }
      var s = SLOTS[selSlot];
      if(s.tower){ api.msg("هاد البلاصة عامرة — طوّر البرج ولا بعو"); return; }
      var cost = towerCost(kind);
      if(gold < cost){ api.msg("🪙 ذهب اللعبة ما كافيش (خاصك " + cost + ")"); api.sfx("hurt"); return; }
      gold -= cost;
      s.tower = { kind:kind, level:1, cool:0, slot:selSlot };
      towers.push(s.tower);
      api.sfx("coin");
      api.msg(kind==="archer" ? "🏹 برج رامي تبنى!" : "💣 برج مدفع تبنى!");
    }
    function upgradeSel(){
      if(selSlot < 0 || !SLOTS[selSlot].tower){ api.msg("اختار برج باش تطورو"); return; }
      var t = SLOTS[selSlot].tower, cost = upgradeCost(t);
      if(t.level >= 4){ api.msg("هاد البرج وصل لأقصى مستوى ⭐⭐⭐⭐"); return; }
      if(gold < cost){ api.msg("ذهب اللعبة ما كافيش للتطوير (" + cost + ")"); api.sfx("hurt"); return; }
      gold -= cost; t.level++; api.sfx("win");
      api.msg("⬆️ تطوّر البرج للمستوى " + t.level);
    }
    function sellSel(){
      if(selSlot < 0 || !SLOTS[selSlot].tower){ api.msg("اختار برج باش تبيعو"); return; }
      var t = SLOTS[selSlot].tower;
      var refund = Math.round((towerCost(t.kind) + (t.level-1)*upgradeCost({kind:t.kind,level:1})) * 0.6);
      gold += refund;
      towers = towers.filter(function(x){ return x !== t; });
      SLOTS[selSlot].tower = null;
      api.sfx("coin"); api.msg("تباع البرج بـ " + refund + " ذهب لعبة");
    }
    function towerStats(t){
      if(t.kind === "archer") return { range: 118 + t.level*9, dmg: 12 + t.level*7, rate: 0.55, splash: 0, speed: 420 };
      return { range: 105 + t.level*7, dmg: 30 + t.level*19, rate: 1.5, splash: 34 + t.level*4, speed: 300 };
    }
    function update(dt){
      if(dead) return;
      if(state2 === "between"){
        betweenT -= dt;
        if(betweenT <= 0){
          if(wave >= wavesTotal){ dead = true; api.addScore(castleHp*5 + kills*2, "win"); api.levelComplete(); return; }
          startWave();
        }
      }
      if(state2 === "fighting" && toSpawn > 0){
        spawnT -= dt;
        if(spawnT <= 0){ spawnEnemy(); toSpawn--; spawnT = Math.max(0.5, 1.15 - wave*0.06); }
      }
      /* الأعداء */
      for(var i=enemies.length-1;i>=0;i--){
        var e = enemies[i];
        e.d += e.sp * dt * (e.slowT > 0 ? 0.6 : 1);
        if(e.slowT > 0) e.slowT -= dt;
        if(e.d >= P.total){
          enemies.splice(i,1);
          castleHp -= e.dmg; api.sfx("hurt");
          api.msg("🏰 القلعة تضربت! باقي " + Math.max(0,castleHp) + " ❤️");
          if(castleHp <= 0){ dead = true; api.gameOver(); return; }
        }
      }
      /* الأبراج */
      towers.forEach(function(t){
        t.cool -= dt;
        var st = towerStats(t), s = SLOTS[t.slot];
        var targetE = null, bestD = -1;
        enemies.forEach(function(e){
          var p = posAt(e.d);
          var dd = Math.hypot(p.x-s.x, p.y-s.y);
          if(dd <= st.range && e.d > bestD){ bestD = e.d; targetE = e; }
        });
        if(targetE && t.cool <= 0){
          t.cool = st.rate;
          var tp = posAt(targetE.d);
          shots.push({ x:s.x, y:s.y-14, tx:tp.x, ty:tp.y, target:targetE, speed:st.speed, dmg:st.dmg, splash:st.splash, kind:t.kind });
          api.sfx(t.kind === "archer" ? "shoot" : "bounce");
        }
      });
      /* الطلقات */
      for(var j=shots.length-1;j>=0;j--){
        var sh = shots[j];
        if(sh.target && !enemies.some(function(e){ return e === sh.target; })){
          var tp2 = posAt(sh.target.d);
          sh.tx = tp2.x; sh.ty = tp2.y;
        }
        var dx = sh.tx-sh.x, dy = sh.ty-sh.y, dist = Math.hypot(dx,dy);
        var step3 = sh.speed*dt;
        if(dist <= Math.max(step3, 12)){
          shots.splice(j,1);
          var victims = enemies.filter(function(e){
            var p = posAt(e.d);
            return sh.splash ? Math.hypot(p.x-sh.tx,p.y-sh.ty) <= sh.splash + e.r : e === sh.target;
          });
          victims.forEach(function(e){
            e.hp -= sh.dmg;
            if(e.hp <= 0){
              e.hp = -9999; kills++;
              gold += e.reward; api.addScore(e.reward, "coin");
            }
          });
          enemies = enemies.filter(function(e){ return e.hp > -100; });
        } else {
          sh.x += dx/dist*step3; sh.y += dy/dist*step3;
        }
      }
      enemies = enemies.filter(function(e){ return e.hp > -100; });
      if(state2 === "fighting" && toSpawn <= 0 && enemies.length === 0 && !dead){
        state2 = "between"; betweenT = 2.2; waveBonus();
        api.msg("✅ سالات الموجة! الذهب كيتزاد… الموجة الجاية قريبة");
      }
    }
    function waveBonus(){
      var b = 25 + wave*10;
      gold += b; api.addScore(b);
    }
    function draw(c){
      var g=c.createLinearGradient(0,0,0,500);
      g.addColorStop(0,"#2e4a2b"); g.addColorStop(1,"#1c2f1c");
      c.fillStyle=g; c.fillRect(0,0,400,500);
      /* الطريق */
      c.strokeStyle="#a5825a"; c.lineWidth=30; c.lineCap="round"; c.lineJoin="round";
      c.beginPath(); c.moveTo(PATH[0].x,PATH[0].y);
      PATH.forEach(function(p){ c.lineTo(p.x,p.y); });
      c.stroke();
      c.strokeStyle="rgba(90,60,30,.5)"; c.lineWidth=3; c.setLineDash([8,10]);
      c.beginPath(); c.moveTo(PATH[0].x,PATH[0].y);
      PATH.forEach(function(p){ c.lineTo(p.x,p.y); });
      c.stroke(); c.setLineDash([]);
      /* القلعة */
      var cx=332, cy=408;
      c.fillStyle="#8d99ae"; rr(c,cx-30,cy-28,60,52,5); c.fill();
      c.fillStyle="#6d7a90"; c.fillRect(cx-34,cy-40,16,30); c.fillRect(cx+18,cy-40,16,30);
      c.fillStyle="#e9bd58"; c.beginPath(); c.moveTo(cx,cy-52); c.lineTo(cx+16,cy-44); c.lineTo(cx,cy-36); c.closePath(); c.fill();
      c.fillStyle="#2b2d42"; rr(c,cx-9,cy+2,18,22,8); c.fill();
      /* البوابة */
      c.fillStyle="#3a2a1a"; rr(c,2,74,16,36,3); c.fill();
      /* بلاصات البناء */
      SLOTS.forEach(function(s,idx){
        var isSel = idx === selSlot;
        circle(c,s.x,s.y,21);
        if(s.tower){
          c.fillStyle = isSel ? "#e9bd58" : "#4a3b5c"; c.fill();
          c.font = "20px sans-serif"; c.textAlign="center"; c.textBaseline="middle";
          c.fillText(s.tower.kind==="archer" ? "🏹" : "💣", s.x, s.y-2);
          c.font="bold 9px sans-serif"; c.fillStyle="#fff";
          c.fillText("⭐".repeat(s.tower.level), s.x, s.y+13);
          if(isSel){ var st=towerStats(s.tower); c.strokeStyle="rgba(233,189,88,.55)"; c.lineWidth=2; circle(c,s.x,s.y,st.range); c.stroke(); }
        } else {
          c.fillStyle = isSel ? "rgba(233,189,88,.4)" : "rgba(255,255,255,.10)"; c.fill();
          c.strokeStyle = isSel ? "#e9bd58" : "rgba(255,255,255,.45)"; c.lineWidth=2; c.setLineDash(isSel?[]:[5,4]); c.stroke(); c.setLineDash([]);
          c.fillStyle="rgba(255,255,255,.8)"; c.font="bold 15px sans-serif"; c.textAlign="center";
          c.fillText("+", s.x, s.y+1);
        }
      });
      /* الأعداء */
      enemies.forEach(function(e){
        var p=posAt(e.d);
        circle(c,p.x,p.y,e.r); c.fillStyle=e.col; c.fill();
        c.strokeStyle="rgba(0,0,0,.4)"; c.lineWidth=2; c.stroke();
        c.fillStyle="#fff"; circle(c,p.x-e.r*0.32,p.y-e.r*0.2,2.4); c.fill(); circle(c,p.x+e.r*0.32,p.y-e.r*0.2,2.4); c.fill();
        var frac=Math.max(0,e.hp/e.maxHp);
        c.fillStyle="rgba(0,0,0,.55)"; rr(c,p.x-e.r,p.y-e.r-9,e.r*2,5,2); c.fill();
        c.fillStyle=frac>0.4?"#2ee6a8":"#ff4d6d"; rr(c,p.x-e.r,p.y-e.r-9,e.r*2*frac,5,2); c.fill();
      });
      /* الطلقات */
      shots.forEach(function(sh){
        if(sh.kind==="archer"){ c.strokeStyle="#ffe9a8"; c.lineWidth=3; c.beginPath(); c.moveTo(sh.x,sh.y); c.lineTo(sh.tx,sh.ty); c.globalAlpha=.35; c.stroke(); c.globalAlpha=1; circle(c,sh.x,sh.y,4); c.fillStyle="#ffe9a8"; c.fill(); }
        else { circle(c,sh.x,sh.y,8); c.fillStyle="#222"; c.fill(); c.fillStyle="#ffb703"; circle(c,sh.x-2,sh.y-3,2.5); c.fill(); }
      });
      c.fillStyle="#fff7ef"; c.font="bold 12px sans-serif"; c.textAlign="left"; c.textBaseline="alphabetic";
      c.fillText("🏰 " + Math.max(0,castleHp) + " · الموجة " + Math.max(1,wave) + "/" + wavesTotal, 10, 22);
      c.fillText("🪙 ذهب اللعبة " + gold, 10, 40);
      if(state2==="between" && !dead){
        c.fillStyle="rgba(255,247,239,.9)"; c.font="bold 13px sans-serif"; c.textAlign="center";
        c.fillText(wave===0 ? "ابنِ الأبراج… الموجة الأولى جاية" : "الموجة الجاية…", 200, 492);
      }
    }
    return {
      reset: reset, update: update, draw: draw,
      pointer: function(x,y,ph){
        if(ph!=="down") return;
        for(var i=0;i<SLOTS.length;i++){
          if(Math.hypot(SLOTS[i].x-x, SLOTS[i].y-y) <= 26){
            selSlot = i;
            var t=SLOTS[i].tower;
            api.sfx("click");
            if(t) api.msg("برج " + (t.kind==="archer"?"🏹 رامي":"💣 مدفع") + " مستوى " + t.level + " · طوّر بـ" + upgradeCost(t) + " ولا بيعو");
            else api.msg("بلاصة خاوية — اختار برج 🏹/💣 من الأزرار لتحت");
            return;
          }
        }
        selSlot = -1;
      },
      control: function(a,down){
        if(!down) return;
        if(a==="archer") build("archer");
        else if(a==="cannon") build("cannon");
        else if(a==="upgrade") upgradeSel();
        else if(a==="sell") sellSel();
      },
      key: function(){},
      hud: function(){ return "🏰 " + Math.max(0,castleHp) + " · موجة " + Math.max(1,wave) + "/" + wavesTotal + " · 🪙 " + gold; },
      stop: function(){}
    };
  }
  window.BJSolo.register({
    id: "basket", ico: "🏀", name: "ملك السلة",
    desc: "سحب، صوّب، وزير السلة",
    how: "شدّ الكانفاس واسحب للوراء باش تصوّب (كالمنجنيق)، وطلق: النقط البيضاء كتوريك المسار. الكرة كترتد من اللوحة والحافة. سجل الهدف ديال السلات قبل ما تسالي الكرات. فالمرحلة 3+ السلة كتحرك!",
    controls: []
  }, basketGame);
  window.BJSolo.register({
    id: "kingdom", ico: "🏰", name: "حامي المملكة",
    desc: "ابنِ أبراج واحمي القلعة",
    how: "الأعداء كيتجهو للقلعة 🏰. اضغط بلاصة + باش تختارها، وزر 🏹 رامي (50) ولا 💣 مدفع (110) بذهب اللعبة — ماشي كوينز بهجاوي — باش تبني. اقتل الأعداء باش تجمع الذهب، طوّر الأبراج ولا بيعهم. صمد حتى تسالي كل الموجات.",
    controls: [ {a:"archer", label:"🏹 رامي 50"}, {a:"cannon", label:"💣 مدفع 110"}, {a:"upgrade", label:"⬆ طوّر"}, {a:"sell", label:"بيع"} ]
  }, kingdomGame);
})();
