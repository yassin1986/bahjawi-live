"use strict";
/* ألعاب فردية ج+د: تحدي الألوان وملك الباركينغ */
(function(){
  function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
  function circle(c,x,y,r){ c.beginPath(); c.arc(x,y,r,0,6.2832); }

  /* ========== 3) تحدي الألوان: مطابقة 3+ ========== */
  var COLS = 7, ROWS = 8, CELL = 50, OX = 25, OY = 62;
  var PALETTE = ["#e63946","#2a9d8f","#e9c46a","#4361ee","#f15bb5","#7ac74f"];
  function colorsGame(api){
    var grid, sel, phase, popSet, popT, moves, target, localScore, lvl, cascade, dead;
    function rnd(n){ return Math.floor(Math.random() * n); }
    function nColors(){ return Math.min(6, 3 + Math.ceil(lvl / 2)); }
    function findMatches(){
      var m = {};
      var x,y,i;
      for(y=0;y<ROWS;y++){ var run=1; for(x=1;x<=COLS;x++){
        if(x<COLS && grid[y][x] === grid[y][x-1] && grid[y][x] >= 0) run++;
        else { if(run>=3) for(i=0;i<run;i++) m[y+","+(x-run+i)] = true; run=1; }
      }}
      for(x=0;x<COLS;x++){ var run2=1; for(y=1;y<=ROWS;y++){
        if(y<ROWS && grid[y][x] === grid[y-1][x] && grid[y][x] >= 0) run2++;
        else { if(run2>=3) for(i=0;i<run2;i++) m[(y-run2+i)+","+x] = true; run2=1; }
      }}
      return Object.keys(m).length ? m : null;
    }
    function hasMove(){
      var x,y;
      var dirs = [[1,0],[0,1]];
      for(y=0;y<ROWS;y++) for(x=0;x<COLS;x++) for(var d=0;d<2;d++){
        var nx=x+dirs[d][0], ny=y+dirs[d][1];
        if(nx>=COLS||ny>=ROWS) continue;
        var t=grid[y][x]; grid[y][x]=grid[ny][nx]; grid[ny][nx]=t;
        var ok = !!findMatches();
        t=grid[y][x]; grid[y][x]=grid[ny][nx]; grid[ny][nx]=t;
        if(ok) return true;
      }
      return false;
    }
    function newBoard(){
      var nc = nColors(), tries = 0;
      do{
        grid = [];
        for(var y=0;y<ROWS;y++){ grid.push([]); for(var x=0;x<COLS;x++) grid[y].push(rnd(nc)); }
        tries++;
      } while((findMatches() || hasMove() === false) && tries < 40);
      if(findMatches()){ /* نقي التطابقات الأولية يدوياً */ resolveMatches(true); }
    }
    function resolveMatches(silent){
      var m = findMatches();
      if(!m) return false;
      if(silent){
        Object.keys(m).forEach(function(k){ var p=k.split(","); grid[+p[0]][+p[1]] = rnd(nColors()); });
        return resolveMatches(true);
      }
      popSet = m; Object.keys(m).forEach(function(k){ var p=k.split(","); grid[+p[0]][+p[1]] = -1; });
      var gained = Object.keys(m).length * 10 * cascade;
      localScore += gained; api.addScore(gained, "pop"); api.msg("🎯 تطابق! +" + gained + " نقطة");
      phase = "fall"; popT = 0;
      collapse();
      return true;
    }
    function collapse(){
      for(var x=0;x<COLS;x++){
        var write = ROWS - 1;
        for(var y=ROWS-1;y>=0;y--){
          if(grid[y][x] >= 0){ if(write !== y){ grid[write][x] = grid[y][x]; grid[y][x] = -1; } write--; }
        }
        while(write >= 0){ grid[write][x] = rnd(nColors()); write--; }
      }
    }
    function endTurn(){
      cascade = 1;
      while(resolveMatches(false)){ cascade++; if(cascade > 8) break; }
      phase = "idle"; popSet = null;
      if(!dead && localScore >= target){ dead = true; api.addScore(40, "coin"); api.levelComplete(); return; }
      if(moves <= 0 && !dead){ dead = true; api.gameOver(); return; }
      if(!hasMove()){ newBoard(); api.msg("ما بقى حتى حركة ممكنة — لوحة جديدة!"); }
    }
    function swap(a,b){
      var t=grid[a.y][a.x]; grid[a.y][a.x]=grid[b.y][b.x]; grid[b.y][b.x]=t;
      if(findMatches()){ moves--; api.sfx("click"); endTurn(); }
      else { t=grid[a.y][a.x]; grid[a.y][a.x]=grid[b.y][b.x]; grid[b.y][b.x]=t; api.sfx("bounce"); api.msg("هاد التبديل ما كيعطي حتى تطابق"); }
    }
    function reset(level){
      lvl = level; moves = 16 + level * 3; target = 260 + level * 220; localScore = 0;
      sel = null; phase = "idle"; popSet = null; cascade = 1; dead = false;
      newBoard();
      api.msg("بدّل جوج كرات متجاورين · طابق 3 ولا كثر · الهدف " + target + " نقطة");
    }
    function cellAt(x,y){
      var cx = Math.floor((x - OX) / CELL), cy = Math.floor((y - OY) / CELL);
      if(cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return null;
      return { x: cx, y: cy };
    }
    var dragFrom = null;
    function drawBall(c, cx, cy, col, r, popScale){
      var colr = PALETTE[col % PALETTE.length];
      c.save(); c.translate(cx, cy); c.scale(popScale || 1, popScale || 1);
      circle(c,0,0,r); c.fillStyle = colr; c.fill();
      c.fillStyle = "rgba(255,255,255,.4)"; circle(c,-r*0.32,-r*0.34,r*0.26); c.fill();
      c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 2;
      var shape = col % PALETTE.length;
      c.beginPath();
      if(shape === 1){ c.rect(-8,-8,16,16); }
      else if(shape === 2){ c.moveTo(0,-11); c.lineTo(10,8); c.lineTo(-10,8); c.closePath(); }
      else if(shape === 3){ c.moveTo(0,-12); c.lineTo(8,0); c.lineTo(0,12); c.lineTo(-8,0); c.closePath(); }
      else if(shape === 4){ for(var i=0;i<10;i++){ var a=i*0.628-1.57, rad=i%2?5:11; var px=Math.cos(a)*rad, py=Math.sin(a)*rad; if(i===0)c.moveTo(px,py); else c.lineTo(px,py);} c.closePath(); }
      else if(shape === 5){ c.moveTo(-11,-6); c.lineTo(0,-12); c.lineTo(11,-6); c.lineTo(11,10); c.lineTo(-11,10); c.closePath(); }
      else { c.arc(0,0,9,0,6.2832); }
      c.stroke();
      c.restore();
    }
    function update(dt){
      if(phase === "fall"){ popT += dt; if(popT > 0.16){ phase = "idle"; } }
    }
    function draw(c){
      var g = c.createLinearGradient(0,0,0,500);
      g.addColorStop(0,"#241233"); g.addColorStop(1,"#120b1c");
      c.fillStyle = g; c.fillRect(0,0,400,500);
      rr(c, OX-8, OY-8, COLS*CELL+16, ROWS*CELL+16, 14); c.fillStyle = "rgba(255,255,255,.05)"; c.fill(); c.strokeStyle = "rgba(255,222,190,.18)"; c.stroke();
      for(var y=0;y<ROWS;y++) for(var x=0;x<COLS;x++){
        var cx = OX + x*CELL + CELL/2, cy = OY + y*CELL + CELL/2;
        var v = grid[y][x]; if(v < 0) continue;
        if(sel && sel.x === x && sel.y === y){
          rr(c, OX+x*CELL+3, OY+y*CELL+3, CELL-6, CELL-6, 12);
          c.fillStyle = "rgba(233,189,88,.25)"; c.fill(); c.strokeStyle = "#e9bd58"; c.lineWidth = 3; c.stroke();
        }
        drawBall(c, cx, cy, v, 19, 1);
      }
      c.fillStyle = "#fff7ef"; c.font = "bold 13px sans-serif"; c.textAlign = "center";
      c.fillText("الهدف " + target + " · نقاطك " + localScore, 200, 34);
      c.font = "12px sans-serif"; c.fillStyle = "#a3929b";
      c.fillText("الحركات باقية: " + Math.max(0, moves), 200, 52);
    }
    return {
      reset: reset, update: update, draw: draw,
      pointer: function(x,y,ph){
        if(dead || phase !== "idle") return;
        var cell = cellAt(x,y); if(!cell) return;
        if(ph === "down"){ dragFrom = { cell: cell, x: x, y: y }; }
        else if(ph === "move" && dragFrom){
          var dx = x - dragFrom.x, dy = y - dragFrom.y;
          if(Math.abs(dx) > 26 || Math.abs(dy) > 26){
            var nx = dragFrom.cell.x + (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : -1) : 0);
            var ny = dragFrom.cell.y + (Math.abs(dx) > Math.abs(dy) ? 0 : (dy > 0 ? 1 : -1));
            if(nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS){ swap(dragFrom.cell, {x:nx,y:ny}); sel = null; }
            dragFrom = null;
          }
        } else if(ph === "up"){
          if(!dragFrom) return;
          var c2 = cellAt(x,y) || dragFrom.cell;
          if(sel && (c2.x !== sel.x || c2.y !== sel.y) && Math.abs(c2.x-sel.x) + Math.abs(c2.y-sel.y) === 1){
            swap(sel, c2); sel = null;
          } else { sel = (sel && sel.x === c2.x && sel.y === c2.y) ? null : c2; api.sfx("click"); }
          dragFrom = null;
        }
      },
      control: function(){},
      key: function(){},
      hud: function(){ return "🎯 " + localScore + "/" + target + " · حركات " + Math.max(0,moves); },
      stop: function(){}
    };
  }

  /* ========== 4) ملك الباركينغ: قيادة وركن ========== */
  function parkingGame(api){
    var car, target, cones, parked, keys, hits, timeT, lvl, dead, winHold;
    function reset(level){
      lvl = level; dead = false; hits = 0; timeT = 0; winHold = 0;
      keys = { fwd:false, back:false, left:false, right:false };
      car = { x: 200, y: 430, a: -Math.PI/2, v: 0 };
      /* الركن: بلاصة فوق على اليسار (عمودية) ولا على اليمين (أفقية فالمراحل المتقدمة) */
      var horiz = level >= 3;
      target = horiz
        ? { x: 248, y: 78, w: 104, h: 48, a: 0 }
        : { x: 52, y: 62, w: 52, h: 96, a: Math.PI/2 };
      cones = []; parked = [];
      var nCones = Math.min(9, 3 + level);
      for(var i=0;i<nCones;i++){
        cones.push({ x: 60 + Math.random()*280, y: 150 + Math.random()*230 });
      }
      /* سيارات مركونة ثابتة على اليمين واليسار */
      parked.push({ x: 330, y: 110, a: Math.PI/2, col: "#4361ee" });
      parked.push({ x: 330, y: 230, a: Math.PI/2, col: "#7ac74f" });
      parked.push({ x: 70, y: 120, a: -Math.PI/2, col: "#f15bb5" });
      if(level >= 2) parked.push({ x: 70, y: 300, a: -Math.PI/2, col: "#e9c46a" });
      if(level >= 4) parked.push({ x: 200, y: 210, a: 0, col: "#2a9d8f" });
      parked = parked.filter(function(pp){ return !(pp.x > target.x-30 && pp.x < target.x+target.w+30 && pp.y > target.y-40 && pp.y < target.y+target.h+40); });
      cones = cones.filter(function(cn){
        return Math.hypot(cn.x-car.x, cn.y-car.y) > 70 && !(cn.x > target.x-24 && cn.x < target.x+target.w+24 && cn.y > target.y-24 && cn.y < target.y+target.h+24);
      });
      api.msg("شدّ الأزرار باش تسوق · ركن السيارة فالبلاصة الخضرا ووقف تماماً");
    }
    function crash(){
      hits++; api.sfx("hurt"); car.v = -car.v * 0.4;
      api.msg(hits >= 3 ? "💥 3 تصادمات — بدا من الأول" : "💥 تصادم! بقاو " + (3-hits) + " محاولات");
      if(hits >= 3){ dead = true; api.gameOver(); }
    }
    function angDiff(a,b){
      var d = a - b;
      while(d > Math.PI) d -= Math.PI*2;
      while(d < -Math.PI) d += Math.PI*2;
      return Math.abs(d);
    }
    function update(dt){
      if(dead) return;
      timeT += dt;
      var acc = 0;
      if(keys.fwd) acc += 150;
      if(keys.back) acc -= 110;
      car.v += acc * dt;
      car.v *= Math.pow(0.12, dt); /* احتكاك */
      car.v = Math.max(-95, Math.min(150, car.v));
      var steer = 0;
      if(keys.left) steer -= 1;
      if(keys.right) steer += 1;
      if(Math.abs(car.v) > 4) car.a += steer * 2.1 * dt * (car.v >= 0 ? 1 : -1) * Math.min(1, Math.abs(car.v)/60);
      var nx = car.x + Math.cos(car.a) * car.v * dt;
      var ny = car.y + Math.sin(car.a) * car.v * dt;
      var blocked = false;
      if(nx < 26 || nx > 374 || ny < 30 || ny > 472) blocked = true;
      if(!blocked) for(var i=0;i<cones.length;i++){
        if(Math.hypot(cones[i].x-nx, cones[i].y-ny) < 30){ blocked = true; break; }
      }
      if(!blocked) for(var j=0;j<parked.length;j++){
        var pp = parked[j];
        var local = Math.abs(pp.x-nx) < 34 && Math.abs(pp.y-ny) < 52;
        if(local){ blocked = true; break; }
      }
      if(blocked){
        if(Math.abs(car.v) > 28) crash();
        else car.v = 0;
        if(dead) return;
      } else { car.x = nx; car.y = ny; }
      /* الفوز: وسط البلاصة + موجهة صح + واقفة */
      var inX = car.x > target.x + 8 && car.x < target.x + target.w - 8;
      var inY = car.y > target.y + 8 && car.y < target.y + target.h - 8;
      var aligned = angDiff(car.a, target.a) < 0.4 || angDiff(car.a, target.a + Math.PI) < 0.4;
      if(inX && inY && aligned && Math.abs(car.v) < 16){
        winHold += dt;
        if(winHold > 0.45){
          dead = true;
          var bonus = Math.max(30, 320 - Math.floor(timeT) * 3 - hits * 40);
          api.addScore(bonus, "coin"); api.levelComplete();
        }
      } else winHold = 0;
    }
    function drawParked(c, p){
      c.save(); c.translate(p.x, p.y); c.rotate(p.a + Math.PI/2);
      rr(c,-19,-34,38,68,9); c.fillStyle = p.col; c.fill();
      rr(c,-14,-16,28,24,6); c.fillStyle = "rgba(20,24,32,.85)"; c.fill();
      c.restore();
    }
    function draw(c){
      c.fillStyle = "#23262d"; c.fillRect(0,0,400,500);
      c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 3;
      c.beginPath(); c.moveTo(200, 40); c.lineTo(200, 480); c.stroke();
      c.setLineDash([16,14]); c.strokeStyle = "rgba(255,223,155,.4)";
      c.beginPath(); c.moveTo(200, 40); c.lineTo(200, 480); c.stroke(); c.setLineDash([]);
      /* صفوف الركن فوق */
      c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 2;
      for(var i=0;i<=4;i++){ c.beginPath(); c.moveTo(24 + i*88, 40); c.lineTo(24 + i*88, 150); c.stroke(); }
      c.beginPath(); c.moveTo(24,40); c.lineTo(376,40); c.stroke();
      /* البلاصة الهدف */
      var pulse = 0.5 + Math.sin(timeT*5) * 0.25;
      rr(c, target.x, target.y, target.w, target.h, 8);
      c.fillStyle = "rgba(46,230,168," + (0.16 + pulse*0.12) + ")"; c.fill();
      c.strokeStyle = "#2ee6a8"; c.lineWidth = 3; c.stroke();
      /* P */
      c.fillStyle = "#2ee6a8"; c.font = "bold 22px sans-serif"; c.textAlign = "center";
      c.fillText("P", target.x + target.w/2, target.y + target.h/2 + 8);
      parked.forEach(function(p){ drawParked(c, p); });
      cones.forEach(function(cn){
        c.beginPath(); cn && c.moveTo(cn.x, cn.y-13); c.lineTo(cn.x-11, cn.y+10); c.lineTo(cn.x+11, cn.y+10); c.closePath();
        c.fillStyle = "#e86a2a"; c.fill(); c.fillStyle = "#fff3e0"; c.fillRect(cn.x-6, cn.y+1, 12, 5);
      });
      /* السيارة ديالك */
      c.save(); c.translate(car.x, car.y); c.rotate(car.a + Math.PI/2);
      rr(c,-19,-34,38,68,10); c.fillStyle = "#e63946"; c.fill();
      rr(c,-15,-18,30,26,7); c.fillStyle = "#18202c"; c.fill();
      rr(c,-15,10,30,14,5); c.fillStyle = "#22303f"; c.fill();
      c.fillStyle = "#ffd9a0"; circle(c,-11,-32,4); c.fill(); circle(c,11,-32,4); c.fill();
      c.fillStyle = "#111"; circle(c,-19,-22,6); c.fill(); circle(c,19,-22,6); c.fill(); circle(c,-19,22,6); c.fill(); circle(c,19,22,6); c.fill();
      c.restore();
      c.fillStyle = "#fff7ef"; c.font = "bold 12px sans-serif"; c.textAlign = "left";
      c.fillText("⏱ " + Math.floor(timeT) + "ث · 💥 " + hits + "/3", 10, 22);
    }
    return {
      reset: reset, update: update, draw: draw,
      pointer: function(){},
      control: function(a, down){ keys[a] = down; },
      key: function(k, down){
        if(k === "ArrowUp" || k === "w") keys.fwd = down;
        else if(k === "ArrowDown" || k === "s") keys.back = down;
        else if(k === "ArrowLeft" || k === "a") keys.left = down;
        else if(k === "ArrowRight" || k === "d") keys.right = down;
      },
      hud: function(){ return "⏱ " + Math.floor(timeT) + "ث · 💥 " + hits + "/3"; },
      stop: function(){ keys = {fwd:false,back:false,left:false,right:false}; }
    };
  }
  window.BJSolo.register({
    id: "colors", ico: "🎈", name: "تحدي الألوان",
    desc: "طابق 3 كرات ولا أكثر",
    how: "اضغط كرة وزيد اضغط جارتها (ولا اسحب) باش تبدلهم. طابق 3 ولا أكثر فصف ولا عمود باش تفرقعهم وتسال المرحلة بالنقاط الهدف قبل ما تسالي الحركات. كل سلسلة متتابعة كتضاعف النقاط.",
    controls: []
  }, colorsGame);
  window.BJSolo.register({
    id: "parking", ico: "🚗", name: "ملك الباركينغ",
    desc: "سوق وركن فالبلاصة الخضرا",
    how: "شدّ الأزرار باش تسوق: قدام/رجع/يسار/يمين. تفادى المخاريط والسيارات المركونة (3 تصادمات كتسال اللعبة)، وركن سيارتك فالبلاصة الخضرا P موجهة صح ووقف تماماً باش تربح.",
    controls: [ {a:"left", label:"◀ يسار"}, {a:"fwd", label:"▲ قدام"}, {a:"back", label:"▼ رجع"}, {a:"right", label:"يمين ▶"} ]
  }, parkingGame);
})();
