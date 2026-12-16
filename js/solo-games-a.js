"use strict";
/* ألعاب فردية أ+ب: الهروب والفواكه */
(function(){
  function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
  function circle(c,x,y,r){ c.beginPath(); c.arc(x,y,r,0,6.2832); }

  /* ========== 1) مغامرة الهروب: جري وقفز وجمع عملات ========== */
  function escapeGame(api){
    var GROUND = 432, p, obs, coins, dist, speed, spawnT, coinT, lives, runPh, overFlag;
    function reset(level){
      p = { x: 56, y: GROUND - 46, w: 34, h: 46, vy: 0, ground: true, duck: false };
      obs = []; coins = []; dist = 0; runPh = 0; lives = 3; overFlag = false;
      speed = Math.min(380, 185 + level * 24);
      spawnT = 0.9; coinT = 1.4;
      api.msg("اقفز فوق العوائق واجمع 🪙 · اضغط الكانفاس أو زر اقفز");
    }
    function jump(){
      if(p.ground){ p.vy = -640; p.ground = false; api.sfx("shoot"); }
    }
    function hit(){
      lives--; api.sfx("hurt");
      if(lives <= 0){ overFlag = true; api.gameOver(); }
      else api.msg("💥 تصادم! بقاو ليك " + lives + " ❤️");
    }
    function update(dt){
      if(overFlag) return;
      speed = Math.min(420, speed + dt * 2.2);
      dist += speed * dt * 0.11;
      if(Math.floor(dist) % 25 === 0 && dist > 0) api.addScore(0);
      api.addScore(speed * dt * 0.06 * 0.4);
      runPh += dt * (p.ground ? 11 : 3);
      /* فيزياء القفز */
      var grav = p.duck ? 2600 : 1500;
      p.vy += grav * dt;
      p.y += p.vy * dt;
      var ph = p.duck && p.ground ? 30 : 46;
      if(p.y + ph >= GROUND){ p.y = GROUND - ph; p.vy = 0; p.ground = true; }
      p.h = ph;
      /* توليد العوائق والعملات */
      spawnT -= dt; coinT -= dt;
      if(spawnT <= 0){
        var kind = Math.random() < 0.45 ? "crate" : (Math.random() < 0.5 ? "cone" : "barrier");
        var hh = kind === "cone" ? 34 : (kind === "barrier" ? 26 : 38);
        obs.push({ x: 430, w: kind === "barrier" ? 54 : 30, h: hh, kind: kind });
        spawnT = Math.max(0.65, 1.35 - speed / 600) + Math.random() * 0.5;
      }
      if(coinT <= 0){
        var arc = Math.random() < 0.5, n = 4 + Math.floor(Math.random() * 3), bx = 420, by = arc ? 340 - Math.random() * 60 : GROUND - 70;
        for(var i=0;i<n;i++) coins.push({ x: bx + i * 30, y: by - (arc ? Math.sin(i/(n-1)*3.14)*46 : 0), r: 11, taken: false });
        coinT = 1.6 + Math.random() * 1.8;
      }
      obs.forEach(function(o){ o.x -= speed * dt; });
      coins.forEach(function(cn){ cn.x -= speed * dt; });
      obs = obs.filter(function(o){ return o.x > -80; });
      coins = coins.filter(function(cn){ return cn.x > -40 && !cn.taken; });
      /* التصادم */
      var pb = { x: p.x + 5, y: p.y + 4, w: p.w - 10, h: p.h - 6 };
      for(var j=0;j<obs.length;j++){
        var o = obs[j], ob = { x: o.x + 3, y: GROUND - o.h + 4, w: o.w - 6, h: o.h - 6 };
        if(pb.x < ob.x + ob.w && pb.x + pb.w > ob.x && pb.y < ob.y + ob.h && pb.y + pb.h > ob.y){
          obs.splice(j,1); hit(); break;
        }
      }
      coins.forEach(function(cn){
        var cx = p.x + p.w/2, cy = p.y + p.h/2;
        if(Math.abs(cn.x - cx) < 30 && Math.abs(cn.y - cy) < 34){ cn.taken = true; api.addScore(10, "coin"); }
      });
      var target = 420 + (levelOf() * 200);
      if(dist >= target){ api.addScore(50, "coin"); api.levelComplete(); }
    }
    function levelOf(){ return _level; }
    var _level = 1;
    function draw(c){
      var sky = c.createLinearGradient(0,0,0,500);
      sky.addColorStop(0,"#2b1633"); sky.addColorStop(.6,"#5a2438"); sky.addColorStop(1,"#8a4a2b");
      c.fillStyle = sky; c.fillRect(0,0,400,500);
      circle(c, 330, 70, 30); c.fillStyle = "#ffdf9b"; c.fill();
      circle(c, 330, 70, 44); c.strokeStyle = "rgba(255,223,155,.35)"; c.lineWidth = 3; c.stroke();
      /* مباني مراكشية */
      c.fillStyle = "rgba(20,10,16,.55)";
      for(var i=0;i<6;i++){ var bw = 70, bx = ((i*86 - (dist*14 % 86)) % 516) - 60, bh = 90 + (i%3)*26; c.fillRect(bx, GROUND-bh, bw, bh); }
      c.fillStyle = "#c96f4a"; c.fillRect(0, GROUND, 400, 68);
      c.fillStyle = "#a5522f"; c.fillRect(0, GROUND, 400, 8);
      c.strokeStyle = "rgba(255,240,210,.5)"; c.lineWidth = 3; c.beginPath();
      for(var s=0;s<9;s++){ var sx = ((s*64 - (dist*30 % 64)) % 640) - 30; c.moveTo(sx, GROUND+22); c.lineTo(sx+22, GROUND+22); }
      c.stroke();
      /* عملات */
      coins.forEach(function(cn){
        var sq = Math.abs(Math.sin(runPh*2 + cn.x*0.02)) * 0.7 + 0.3;
        c.save(); c.translate(cn.x, cn.y); c.scale(sq,1);
        circle(c,0,0,11); c.fillStyle = "#e9bd58"; c.fill(); c.strokeStyle = "#8a5f14"; c.lineWidth = 2; c.stroke();
        c.fillStyle = "#8a5f14"; c.font = "bold 11px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("د", 0, 1);
        c.restore();
      });
      /* عوائق */
      obs.forEach(function(o){
        var oy = GROUND - o.h;
        if(o.kind === "cone"){
          c.beginPath(); c.moveTo(o.x+15, oy); c.lineTo(o.x+28, GROUND); c.lineTo(o.x+2, GROUND); c.closePath();
          c.fillStyle = "#e86a2a"; c.fill(); c.fillStyle = "#fff3e0"; c.fillRect(o.x+9, oy+16, 12, 6);
        } else if(o.kind === "barrier"){
          c.fillStyle = "#d8d2c8"; rr(c, o.x, oy+8, o.w, 9, 3); c.fill();
          c.fillStyle = "#c0392b"; for(var k=0;k<3;k++) c.fillRect(o.x+6+k*18, oy+8, 9, 9);
          c.fillStyle = "#7a6a58"; c.fillRect(o.x+4, oy+17, 6, o.h-17); c.fillRect(o.x+o.w-10, oy+17, 6, o.h-17);
        } else {
          c.fillStyle = "#9a6a3b"; rr(c, o.x, oy, o.w, o.h, 4); c.fill();
          c.strokeStyle = "#6e4a24"; c.lineWidth = 2; c.strokeRect(o.x+4, oy+5, o.w-8, o.h-10);
          c.beginPath(); c.moveTo(o.x, oy); c.lineTo(o.x+o.w, GROUND); c.stroke();
        }
      });
      /* العدّاء */
      var legSwing = p.ground ? Math.sin(runPh) * 12 : 8;
      c.strokeStyle = "#1d1220"; c.lineWidth = 6; c.lineCap = "round";
      c.beginPath(); c.moveTo(p.x+15, p.y+p.h*0.55); c.lineTo(p.x+15+legSwing, GROUND-2); c.stroke();
      c.beginPath(); c.moveTo(p.x+15, p.y+p.h*0.55); c.lineTo(p.x+15-legSwing, GROUND-2); c.stroke();
      c.fillStyle = "#ff4d6d"; rr(c, p.x+6, p.y+p.h*0.28, 22, p.h*0.34, 7); c.fill();
      circle(c, p.x+17, p.y+11, 10); c.fillStyle = "#f2c79b"; c.fill();
      c.fillStyle = "#e9bd58"; c.beginPath(); c.arc(p.x+17, p.y+9, 10, 3.14, 6.28); c.fill();
      c.fillStyle = "#fff"; circle(c, p.x+21, p.y+11, 2.4); c.fill();
      c.fillStyle = "rgba(255,255,255,.85)"; c.font = "bold 11px sans-serif"; c.textAlign = "left";
      c.fillText(Math.floor(dist) + "م", 10, 20);
    }
    return {
      reset: function(lv){ _level = lv; reset(lv); },
      update: update, draw: draw,
      pointer: function(x,y,ph){ if(ph === "down") jump(); },
      control: function(a, down){
        if(a === "jump" && down) jump();
        if(a === "duck") p.duck = down;
      },
      key: function(k, down){
        if((k === " " || k === "ArrowUp" || k === "w") && down) jump();
        if(k === "ArrowDown" || k === "s") p.duck = down;
      },
      hud: function(){ return "❤️".repeat(Math.max(0,lives)) + " · " + Math.floor(dist) + "م" + (overFlag ? "" : ""); },
      stop: function(){}
    };
  }

  /* ========== 2) قاطع الفواكه: تقطيع وتجنب القنابل ========== */
  var FRUITS = [
    { c: "#e63946", d: "🍎" }, { c: "#f4a261", d: "🍊" }, { c: "#2a9d5c", d: "🍉" },
    { c: "#e9c46a", d: "🍍" }, { c: "#7b5ea7", d: "🍇" }, { c: "#f15bb5", d: "🍓" }
  ];
  function fruitGame(api){
    var items, parts, trail, spawnT, lives, sliced, target, lvl, dead, localScore;
    function reset(level){
      lvl = level; items = []; parts = []; trail = []; lives = 3; sliced = 0; dead = false; localScore = 0;
      target = 150 + level * 120; spawnT = 0.2;
      api.msg("اسحب بسرعة فوق الفواكه فقطعها · 💣 ما تقطعش القنبلة!");
    }
    function spawn(){
      var isBomb = Math.random() < Math.min(0.22, 0.1 + lvl * 0.015);
      var f = FRUITS[Math.floor(Math.random() * FRUITS.length)];
      items.push({
        x: 40 + Math.random() * 320, y: 520, vx: (Math.random() - .5) * 120,
        vy: -(620 + Math.random() * 160 + lvl * 18), r: isBomb ? 20 : 24 + Math.random() * 6,
        bomb: isBomb, col: f.c, em: f.d, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 3, cut: false
      });
    }
    function burst(it, isBomb){
      for(var i=0;i<(isBomb?16:10);i++){
        parts.push({ x: it.x, y: it.y, vx: (Math.random()-.5)*340, vy: (Math.random()-.5)*340 - 60,
          r: 3 + Math.random()*5, col: isBomb ? "#222" : it.col, t: 0.55 });
      }
    }
    function loseLife(why){
      if(dead) return;
      lives--; api.sfx("hurt");
      api.msg(why + " · بقاو " + Math.max(0,lives) + " ❤️");
      if(lives <= 0){ dead = true; api.gameOver(); }
    }
    function segHit(x1,y1,x2,y2,cx,cy,r){
      var dx = x2-x1, dy = y2-y1, len2 = dx*dx + dy*dy || 1;
      var t = Math.max(0, Math.min(1, ((cx-x1)*dx + (cy-y1)*dy) / len2));
      var px = x1 + dx*t, py = y1 + dy*t;
      return (px-cx)*(px-cx) + (py-cy)*(py-cy) <= (r+5)*(r+5);
    }
    function update(dt){
      if(dead) return;
      spawnT -= dt;
      if(spawnT <= 0){ spawn(); if(lvl > 2 && Math.random() < .4) spawn(); spawnT = Math.max(0.45, 1.05 - lvl * 0.07) + Math.random() * 0.4; }
      items.forEach(function(it){
        it.vy += 880 * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.rot += it.vr * dt;
        if(it.x < 20 || it.x > 380) it.vx *= -1;
      });
      for(var i = items.length-1; i >= 0; i--){
        var it = items[i];
        if(!it.bomb && !it.cut && it.y > 540){
          items.splice(i,1); api.msg("🍉 فاتتك هادي — قطع اللي جاية!");
        } else if(it.y > 560) items.splice(i,1);
      }
      parts.forEach(function(p){ p.t -= dt; p.x += p.vx*dt; p.y += p.vy*dt; p.vy += 500*dt; });
      parts = parts.filter(function(p){ return p.t > 0; });
      trail.forEach(function(p){ p.t -= dt; });
      trail = trail.filter(function(p){ return p.t > 0; });
    }
    function draw(c){
      var g = c.createLinearGradient(0,0,0,500);
      g.addColorStop(0,"#1d3a2a"); g.addColorStop(1,"#101b14");
      c.fillStyle = g; c.fillRect(0,0,400,500);
      c.fillStyle = "rgba(255,255,255,.05)";
      for(var i=0;i<24;i++){ circle(c, (i*73)%400, (i*137)%470 + 10, 2); c.fill(); }
      /* أثر السكين */
      if(trail.length > 1){
        c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath();
        c.moveTo(trail[0].x, trail[0].y);
        trail.forEach(function(p){ c.lineTo(p.x, p.y); });
        c.stroke();
      }
      items.forEach(function(it){
        c.save(); c.translate(it.x, it.y); c.rotate(it.rot);
        if(it.bomb){
          circle(c,0,4,19); c.fillStyle = "#17181c"; c.fill();
          c.fillStyle = "#3c3f47"; circle(c,-6,-2,5); c.fill();
          c.strokeStyle = "#8a8f9a"; c.lineWidth = 3; c.beginPath(); c.moveTo(0,-14); c.quadraticCurveTo(10,-22,14,-18); c.stroke();
          c.fillStyle = "#ffb703"; c.font = "13px sans-serif"; c.textAlign = "center"; c.fillText("★", 15, -17);
          c.fillStyle = "#e63946"; c.font = "bold 11px sans-serif"; c.fillText("!", 0, 8);
        } else {
          circle(c,0,0,it.r); c.fillStyle = it.col; c.fill();
          c.fillStyle = "rgba(255,255,255,.35)"; circle(c,-it.r*0.35,-it.r*0.35,it.r*0.28); c.fill();
          c.fillStyle = "#2a7d3b"; c.beginPath(); c.ellipse(6,-it.r-2,9,4,-0.6,0,6.28); c.fill();
          c.strokeStyle = "#5a3a1a"; c.lineWidth = 3; c.beginPath(); c.moveTo(0,-it.r); c.lineTo(3,-it.r-8); c.stroke();
        }
        c.restore();
        if(!it.bomb){ c.font = "15px sans-serif"; c.textAlign = "center"; c.fillText(it.em, it.x + it.r*0.55, it.y - it.r*0.7); }
      });
      parts.forEach(function(p){ c.globalAlpha = Math.max(0, p.t*1.8); circle(c,p.x,p.y,p.r); c.fillStyle = p.col; c.fill(); });
      c.globalAlpha = 1;
      c.fillStyle = "rgba(255,255,255,.9)"; c.font = "bold 13px sans-serif"; c.textAlign = "left";
      c.fillText("الهدف " + target, 10, 22);
    }
    function sliceCheck(x1,y1,x2,y2){
      items.forEach(function(it){
        if(it.cut) return;
        if(segHit(x1,y1,x2,y2,it.x,it.y,it.r)){
          it.cut = true; burst(it, it.bomb);
          if(it.bomb){ loseLife("💣 قطعت قنبلة!"); }
          else { sliced++; var gain = 10 + (sliced % 5 === 0 ? 15 : 0); localScore += gain; api.addScore(gain, "slice"); api.sfx("pop"); if(localScore >= target && !dead){ dead = true; api.levelComplete(); } }
        }
      });
      items = items.filter(function(it){ return !it.cut; });
    }
    var lastP = null;
    return {
      reset: reset, update: update, draw: draw,
      pointer: function(x,y,ph){
        if(ph === "down"){ lastP = {x:x,y:y}; trail = [{x:x,y:y,t:.18}]; sliceCheck(x,y,x,y); }
        else if(ph === "move" && lastP){
          trail.push({x:x,y:y,t:.18}); if(trail.length > 14) trail.shift();
          sliceCheck(lastP.x,lastP.y,x,y); lastP = {x:x,y:y};
        } else if(ph === "up"){ lastP = null; }
      },
      control: function(){},
      key: function(){},
      hud: function(){ return "❤️".repeat(Math.max(0,lives)) + " · 🍉 " + sliced; },
      stop: function(){}
    };
  }
  window.BJSolo.register({
    id: "escape", ico: "🏃", name: "مغامرة الهروب",
    desc: "اجري واقفز واجمع العملات",
    how: "كيجري بوحدو. اضغط الكانفاس ولا زر اقفز باش تنط فوق الصناديق والمخاريط، واجمع 🪙. زر انزل باش تنحني وتسرع الطيحة. 3 ❤️ وهدف المسافة لكل مرحلة.",
    controls: [ {a:"jump", label:"⬆ اقفز"}, {a:"duck", label:"⬇ انزل"} ]
  }, escapeGame);
  window.BJSolo.register({
    id: "fruit", ico: "🍉", name: "قاطع الفواكه",
    desc: "قطّع الفواكه وتفادى القنابل",
    how: "اسحب صبعك بسرعة فوق الفواكه باش تقطعها وتربح نقاط. 💣 القنبلة إلا قطعتيها كتنقص ❤️، والفواكه اللي كتفوتك كتنقص ❤️ حتى هي. وصل للنقاط الهدف باش تسالي المرحلة.",
    controls: []
  }, fruitGame);
})();
