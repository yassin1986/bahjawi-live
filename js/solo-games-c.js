"use strict";
/* ألعاب فردية هـ+و: فقاعات السحر ولغز الكنز */
(function(){
  function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
  function circle(c,x,y,r){ c.beginPath(); c.arc(x,y,r,0,6.2832); }

  /* ========== 5) فقاعات السحر: تصويب ========== */
  var BCOL = ["#ff4d6d","#2ee6a8","#4361ee","#e9c46a","#b388ff"];
  var BCOLS = 10, BR = 19, BD = 38;
  function bubblesGame(api){
    var bubbles, proj, aim, aiming, cur2, nxt, shotsDone, cleared, target, lvl, dead, shakeT;
    function nColors(){ return Math.min(5, 2 + Math.ceil(lvl / 2)); }
    function pos(col,row){ return { x: 10 + col*BD + BR + (row % 2 ? 19 : 0) - (row % 2 ? 9 : 0), y: 46 + row*33 }; }
    /* صف فردي مزاح بنص خطوة: نعدّل باش يبقى داخل الكانفاس */
    function pos2(col,row){
      var maxX = 400 - BR - 6;
      var x = 16 + col*BD + BR + (row % 2 ? 17 : 0);
      if(x > maxX) x = maxX;
      return { x: x, y: 50 + row*33 };
    }
    function reset(level){
      lvl = level; dead = false; bubbles = []; proj = null; aiming = false; aim = -Math.PI/2;
      shotsDone = 0; cleared = 0; target = 16 + level * 7; shakeT = 0;
      var rows = 4 + Math.min(3, level);
      for(var r=0;r<rows;r++) for(var c=0;c<BCOLS;c++){
        if(r % 2 === 1 && c === BCOLS-1) continue;
        if(r > 1 && Math.random() < 0.15) continue;
        bubbles.push({ col:c, row:r, color: Math.floor(Math.random()*nColors()) });
      }
      cur2 = Math.floor(Math.random()*nColors());
      nxt = Math.floor(Math.random()*nColors());
      api.msg("حرّك صبعك للتصويب وطلق باش تصيّب · طابق 3 ولا كثر");
    }
    function neighbors(b){
      var pb = pos2(b.col,b.row), out = [];
      bubbles.forEach(function(o){
        if(o === b) return;
        var po = pos2(o.col,o.row);
        if(Math.hypot(pb.x-po.x, pb.y-po.y) < BD + 8) out.push(o);
      });
      return out;
    }
    function groupOf(start){
      var seen = {}, stack = [start], out = [];
      seen[start.col+","+start.row] = true;
      while(stack.length){
        var b = stack.pop(); out.push(b);
        neighbors(b).forEach(function(n){
          var k = n.col+","+n.row;
          if(n.color === start.color && !seen[k]){ seen[k]=true; stack.push(n); }
        });
      }
      return out;
    }
    function dropFloating(){
      var anchored = {}, stack = [];
      bubbles.forEach(function(b){ if(b.row === 0){ stack.push(b); anchored[b.col+","+b.row]=true; } });
      while(stack.length){
        var b = stack.pop();
        neighbors(b).forEach(function(n){ var k=n.col+","+n.row; if(!anchored[k]){ anchored[k]=true; stack.push(n); } });
      }
      var dropped = 0;
      bubbles = bubbles.filter(function(b){
        if(!anchored[b.col+","+b.row]){ dropped++; return false; }
        return true;
      });
      return dropped;
    }
    function snap(p){
      var best = null, bestD = 1e9;
      var maxRow = 0;
      bubbles.forEach(function(b){ if(b.row > maxRow) maxRow = b.row; });
      for(var r=0;r<=maxRow+1;r++) for(var c=0;c<BCOLS;c++){
        if(r % 2 === 1 && c === BCOLS-1) continue;
        var existing = bubbles.some(function(b){ return b.col===c && b.row===r; });
        if(existing) continue;
        var pp = pos2(c,r);
        var adj = r === 0 || bubbles.some(function(b){ var po=pos2(b.col,b.row); return Math.hypot(pp.x-po.x, pp.y-po.y) < BD + 10; });
        if(!adj) continue;
        var d = Math.hypot(pp.x-p.x, pp.y-p.y);
        if(d < bestD){ bestD = d; best = { col:c, row:r }; }
      }
      if(!best) best = { col: Math.max(0, Math.min(BCOLS-1, Math.round((p.x-16-BR)/BD))), row: 0 };
      return best;
    }
    function addRowTop(){
      bubbles.forEach(function(b){ b.row++; });
      for(var c=0;c<BCOLS;c++){
        if(c === BCOLS-1) continue;
        if(Math.random() < 0.12) continue;
        bubbles.push({ col:c, row:0, color: Math.floor(Math.random()*nColors()) });
      }
    }
    function resolveShot(){
      shotsDone++;
      if(shotsDone >= 5 && !dead){
        shotsDone = 0; addRowTop();
        var lowest = 0;
        bubbles.forEach(function(b){ var pp = pos2(b.col,b.row); if(pp.y > lowest) lowest = pp.y; });
        if(lowest > 408){ dead = true; api.gameOver(); return; }
        api.msg("⚠️ الجدار كيهبط! فرقع الفقاعات بسرعة");
      }
    }
    function update(dt){
      if(shakeT > 0) shakeT -= dt;
      if(!proj || dead) return;
      proj.x += proj.vx * dt; proj.y += proj.vy * dt;
      if(proj.x < BR + 4){ proj.x = BR + 4; proj.vx = Math.abs(proj.vx); api.sfx("bounce"); }
      if(proj.x > 400 - BR - 4){ proj.x = 400 - BR - 4; proj.vx = -Math.abs(proj.vx); api.sfx("bounce"); }
      var hit = proj.y <= 50 + BR - 4;
      if(!hit) for(var i=0;i<bubbles.length;i++){
        var pp = pos2(bubbles[i].col, bubbles[i].row);
        if(Math.hypot(pp.x-proj.x, pp.y-proj.y) < BD - 2){ hit = true; break; }
      }
      if(hit){
        var cell = snap(proj);
        var nb = { col: cell.col, row: cell.row, color: proj.color };
        bubbles.push(nb);
        var grp = groupOf(nb);
        proj = null;
        if(grp.length >= 3){
          var keys = {};
          grp.forEach(function(b){ keys[b.col+","+b.row] = true; });
          bubbles = bubbles.filter(function(b){ return !keys[b.col+","+b.row]; });
          cleared += grp.length;
          api.addScore(grp.length * 20, "pop");
          var dropped = dropFloating();
          if(dropped > 0){ cleared += dropped; api.addScore(dropped * 25, "coin"); api.msg("🎈 طاحو " + dropped + " فقاعات معلقة!"); }
          shakeT = 0.18; api.sfx("pop");
          if(cleared >= target){ dead = true; api.levelComplete(); return; }
        } else { api.sfx("bounce"); }
        if(!dead) resolveShot();
      }
    }
    function drawBall(c,x,y,colorIdx,r){
      circle(c,x,y,r); c.fillStyle = BCOL[colorIdx % BCOL.length]; c.fill();
      c.strokeStyle = "rgba(255,255,255,.65)"; c.lineWidth = 2; c.stroke();
      c.fillStyle = "rgba(255,255,255,.5)"; circle(c,x-r*0.35,y-r*0.35,Math.max(2,r*0.24)); c.fill();
    }
    function draw(c){
      var g = c.createLinearGradient(0,0,0,500);
      g.addColorStop(0,"#221136"); g.addColorStop(1,"#120a20");
      c.fillStyle = g; c.fillRect(0,0,400,500);
      c.strokeStyle = "rgba(255,77,109,.5)"; c.lineWidth = 2; c.setLineDash([8,7]);
      c.beginPath(); c.moveTo(0,414); c.lineTo(400,414); c.stroke(); c.setLineDash([]);
      var ox = shakeT > 0 ? (Math.random()-.5)*5 : 0;
      bubbles.forEach(function(b){ var pp = pos2(b.col,b.row); drawBall(c, pp.x+ox, pp.y, b.color, BR-2); });
      /* خط التصويب */
      if(aiming && !proj){
        c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 3; c.setLineDash([2,10]); c.lineCap = "round";
        c.beginPath();
        var gx = 200, gy = 452;
        var vx = Math.cos(aim), vy = Math.sin(aim);
        for(var i=0;i<26;i++){
          var px = gx + vx*i*17, py = gy + vy*i*17;
          if(px < 14 || px > 386) vx = -vx;
          if(i===0) c.moveTo(px,py); else c.lineTo(px,py);
          if(py < 60) break;
          gx = px; gy = py;
        }
        c.stroke(); c.setLineDash([]);
      }
      if(proj) drawBall(c, proj.x, proj.y, proj.color, BR-2);
      /* المدفع */
      c.save(); c.translate(200,452); c.rotate(aim + Math.PI/2);
      rr(c,-13,-26,26,34,7); c.fillStyle = "#3b2d4d"; c.fill(); c.strokeStyle = "#e9bd58"; c.lineWidth = 2; c.stroke();
      c.restore();
      circle(c,200,452,17); c.fillStyle = "#241634"; c.fill(); c.strokeStyle = "#e9bd58"; c.stroke();
      drawBall(c,200,452,cur2,14);
      drawBall(c,238,452,nxt,10);
      c.fillStyle = "#a3929b"; c.font = "10px sans-serif"; c.textAlign = "center"; c.fillText("التالي", 238, 474);
      c.fillStyle = "#fff7ef"; c.font = "bold 12px sans-serif"; c.textAlign = "left";
      c.fillText("فرقعتي " + cleared + "/" + target, 10, 20);
    }
    function shoot(){
      if(proj || dead) return;
      proj = { x:200, y:452, vx: Math.cos(aim)*640, vy: Math.sin(aim)*640, color: cur2 };
      cur2 = nxt; nxt = Math.floor(Math.random()*nColors());
      api.sfx("shoot");
    }
    return {
      reset: reset, update: update, draw: draw,
      pointer: function(x,y,ph){
        if(ph === "down"){ aiming = true; var a0 = Math.atan2(y-452, x-200); if(a0 >= 0) a0 = (x < 200 ? -Math.PI + 0.35 : -0.35); if(a0 > -0.35) a0 = -0.35; aim = a0; }
        else if(ph === "move" && aiming){
          var a = Math.atan2(y-452, x-200);
          /* حصر التصويب لفوق */
          if(a > -0.35 && a < 0) a = -0.35;
          if(a >= 0) a = (x < 200 ? -Math.PI + 0.35 : -0.35);
          aim = a;
        }
        else if(ph === "up" && aiming){ aiming = false; shoot(); }
      },
      control: function(a, down){ if(a === "swap" && down && !proj){ var t = cur2; cur2 = nxt; nxt = t; api.sfx("click"); } if(a === "shoot" && down){ aiming = true; shoot(); aiming = false; } },
      key: function(k, down){
        if(!down) return;
        if(k === "ArrowLeft") aim = Math.max(-Math.PI + 0.35, aim - 0.09);
        if(k === "ArrowRight") aim = Math.min(-0.35, aim + 0.09);
        if(k === " ") shoot();
      },
      hud: function(){ return "🎈 " + cleared + "/" + target; },
      stop: function(){ aiming = false; }
    };
  }

  /* ========== 6) لغز الكنز: غرف ومفاتيح ========== */
  function treasureGame(api){
    var cols, rows, cell, ox, oy, walls, player, keyPos, hasKey, doorPos, doorOpen, treasurePos, gems, guard, lives, lvl, dead, guardT, steps;
    function key(x,y){ return x+","+y; }
    function genMaze(){
      walls = {};
      for(var y=0;y<rows;y++) for(var x=0;x<cols;x++) walls[key(x,y)] = { n:true, s:true, e:true, w:true };
      var visited = {}, stack = [{x:0,y:0}]; visited[key(0,0)] = true;
      var dirs = [ {dx:0,dy:-1,wall:"n",opp:"s"}, {dx:0,dy:1,wall:"s",opp:"n"}, {dx:1,dy:0,wall:"e",opp:"w"}, {dx:-1,dy:0,wall:"w",opp:"e"} ];
      while(stack.length){
        var cur3 = stack[stack.length-1];
        var opts = dirs.filter(function(d){
          var nx=cur3.x+d.dx, ny=cur3.y+d.dy;
          return nx>=0&&ny>=0&&nx<cols&&ny<rows&&!visited[key(nx,ny)];
        });
        if(!opts.length){ stack.pop(); continue; }
        var d = opts[Math.floor(Math.random()*opts.length)];
        var nx2=cur3.x+d.dx, ny2=cur3.y+d.dy;
        walls[key(cur3.x,cur3.y)][d.wall]=false;
        walls[key(nx2,ny2)][d.opp]=false;
        visited[key(nx2,ny2)]=true;
        stack.push({x:nx2,y:ny2});
      }
    }
    function bfsDist(from){
      var dist = {}, q=[from]; dist[key(from.x,from.y)]=0;
      var dirs = [ {dx:0,dy:-1,wall:"n"}, {dx:0,dy:1,wall:"s"}, {dx:1,dy:0,wall:"e"}, {dx:-1,dy:0,wall:"w"} ];
      while(q.length){
        var c3=q.shift(), cd=dist[key(c3.x,c3.y)];
        dirs.forEach(function(d){
          if(walls[key(c3.x,c3.y)][d.wall]) return;
          var nx=c3.x+d.dx, ny=c3.y+d.dy;
          if(nx<0||ny<0||nx>=cols||ny>=rows) return;
          if(doorPos && !doorOpen && nx===doorPos.x && ny===doorPos.y) return;
          if(dist[key(nx,ny)]===undefined){ dist[key(nx,ny)]=cd+1; q.push({x:nx,y:ny}); }
        });
      }
      return dist;
    }
    function bfsAvoid(from, avoid){
      var dist = {}, q=[from]; dist[key(from.x,from.y)]=0;
      var dirs = [ {dx:0,dy:-1,wall:"n"}, {dx:0,dy:1,wall:"s"}, {dx:1,dy:0,wall:"e"}, {dx:-1,dy:0,wall:"w"} ];
      while(q.length){
        var c3=q.shift(), cd=dist[key(c3.x,c3.y)];
        dirs.forEach(function(d){
          if(walls[key(c3.x,c3.y)][d.wall]) return;
          var nx=c3.x+d.dx, ny=c3.y+d.dy;
          if(nx<0||ny<0||nx>=cols||ny>=rows) return;
          if(avoid && avoid.some(function(e){return e.x===nx&&e.y===ny;})) return;
          if(dist[key(nx,ny)]===undefined){ dist[key(nx,ny)]=cd+1; q.push({x:nx,y:ny}); }
        });
      }
      return dist;
    }
    function farthest(from, exclude){
      var dist = bfsDist(from), best=null, bd=-1;
      Object.keys(dist).forEach(function(k){
        var p=k.split(","), x=+p[0], y=+p[1];
        if(exclude && exclude.some(function(e){return e.x===x&&e.y===y;})) return;
        if(dist[k]>bd){ bd=dist[k]; best={x:x,y:y}; }
      });
      return best || {x:cols-1,y:rows-1};
    }
    function reset(level){
      lvl = level; dead=false; lives=3; steps=0; guardT=0;
      cols = Math.min(15, 8 + level*2); rows = Math.min(13, 7 + level*2);
      if(cols % 2 === 0) cols++;
      cell = Math.floor(Math.min(372/cols, 400/rows));
      ox = Math.round((400 - cols*cell)/2); oy = Math.round((500 - rows*cell)/2) + 6;
      genMaze();
      player = {x:0,y:0};
      hasKey=false; doorOpen=false; doorPos=null;
      keyPos = farthest(player, null);
      /* الكنز ما يكونش حدا البداية ولا حدا المفتاح، باش سدّ حيطانو ما يعزل حتى خلية مهمة */
      var tExcl=[player, keyPos];
      [player, keyPos].forEach(function(pp){
        [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}].forEach(function(dd){
          var nx=pp.x+dd.x, ny=pp.y+dd.y;
          if(nx>=0&&ny>=0&&nx<cols&&ny<rows) tExcl.push({x:nx,y:ny});
        });
      });
      var distFromKey = bfsDist(keyPos);
      var tCands = Object.keys(distFromKey).map(function(kk){ var pp=kk.split(","); return {x:+pp[0],y:+pp[1],d:distFromKey[kk]}; })
        .filter(function(pp){ return !tExcl.some(function(e){return e.x===pp.x&&e.y===pp.y;}); })
        .sort(function(a,b){return b.d-a.d;});
      treasurePos = tCands.length ? {x:tCands[0].x,y:tCands[0].y} : {x:cols-1,y:rows-1};
      /* الباب: خلية مجاورة للكنز من جهة ممكنة — الكنز محاط إلا من الباب */
      var tdirs=[{x:0,y:-1},{x:0,y:1},{x:1,y:0},{x:-1,y:0}];
      function doorCandsFor(tc){
        return tdirs.map(function(d){return {x:tc.x+d.x,y:tc.y+d.y};}).filter(function(pp){return pp.x>=0&&pp.y>=0&&pp.x<cols&&pp.y<rows&&!(pp.x===keyPos.x&&pp.y===keyPos.y)&&!(pp.x===0&&pp.y===0);});
      }
      var cands = doorCandsFor(treasurePos);
      doorPos = cands[0] || {x:Math.max(0,treasurePos.x-1),y:treasurePos.y};
      /* تحقق الوصول: المفتاح والباب خاصهم يبقاو موصولين من البداية بلا ما يدوزو من خلية الكنز */
      var placed=false;
      for(var ti=0; ti<Math.min(24,tCands.length) && !placed; ti++){
        var tc={x:tCands[ti].x,y:tCands[ti].y};
        var dcands=doorCandsFor(tc);
        for(var di2=0;di2<dcands.length;di2++){
          var dc=dcands[di2];
          if(bfsAvoid(player,[tc,dc])[key(keyPos.x,keyPos.y)]===undefined) continue;
          if(bfsAvoid(player,[tc])[key(dc.x,dc.y)]===undefined) continue;
          treasurePos=tc; doorPos=dc; placed=true; break;
        }
      }
      /* نسدو كل مخارج الكنز إلا للباب، والباب مسدود بلا مفتاح */
      var wT = walls[key(treasurePos.x,treasurePos.y)];
      wT.n=wT.s=wT.e=wT.w=true;
      if(doorPos.x===treasurePos.x&&doorPos.y===treasurePos.y-1){ wT.n=false; walls[key(doorPos.x,doorPos.y)].s=false; }
      else if(doorPos.x===treasurePos.x&&doorPos.y===treasurePos.y+1){ wT.s=false; walls[key(doorPos.x,doorPos.y)].n=false; }
      else if(doorPos.y===treasurePos.y&&doorPos.x===treasurePos.x+1){ wT.e=false; walls[key(doorPos.x,doorPos.y)].w=false; }
      else if(doorPos.y===treasurePos.y&&doorPos.x===treasurePos.x-1){ wT.w=false; walls[key(doorPos.x,doorPos.y)].e=false; }
      /* نسدو حتى حيطان الجيران من جيهة الكنز إلا من جيهة الباب، باش الكنز يبقى مسدود فعلاً وما يتحبس حتى لاعب لداخل */
      [{dx:0,dy:-1,o:"s"},{dx:0,dy:1,o:"n"},{dx:1,dy:0,o:"w"},{dx:-1,dy:0,o:"e"}].forEach(function(d){
        var nx=treasurePos.x+d.dx, ny=treasurePos.y+d.dy;
        if(nx<0||ny<0||nx>=cols||ny>=rows) return;
        if(nx===doorPos.x&&ny===doorPos.y) return;
        walls[key(nx,ny)][d.o]=true;
      });
      gems=[];
      for(var i=0;i<4+level;i++){
        var gx=Math.floor(Math.random()*cols), gy=Math.floor(Math.random()*rows);
        if(!(gx===0&&gy===0)&&!(gx===keyPos.x&&gy===keyPos.y)&&!(gx===treasurePos.x&&gy===treasurePos.y)) gems.push({x:gx,y:gy,taken:false});
      }
      guard = level>=2 ? farthest(player,[keyPos,treasurePos,doorPos]) : null;
      api.msg("جيب 🔑 المفتاح، حل الباب 🚪، ووصل للكنز 💎 · الأزرار ولا اسحب");
    }
    function move(dx,dy){
      if(dead) return;
      var wallName = dx===1?"e":dx===-1?"w":dy===1?"s":"n";
      if(walls[key(player.x,player.y)][wallName]){ api.sfx("bounce"); return; }
      var nx=player.x+dx, ny=player.y+dy;
      if(nx<0||ny<0||nx>=cols||ny>=rows) return;
      var oppW = dx===1?"w":dx===-1?"e":dy===1?"n":"s";
      if(walls[key(nx,ny)][oppW]){ api.sfx("bounce"); return; }
      if(doorPos && !doorOpen && nx===doorPos.x && ny===doorPos.y){
        if(!hasKey){ api.msg("🚪 الباب مقفل — خاصك 🔑 المفتاح أولاً"); api.sfx("hurt"); return; }
        doorOpen=true; api.addScore(30,"coin"); api.msg("🔓 تحل الباب! الكنز قريب");
      }
      player.x=nx; player.y=ny; steps++; api.sfx("click");
      if(!hasKey && nx===keyPos.x && ny===keyPos.y){ hasKey=true; api.addScore(25,"coin"); api.msg("🔑 خديتي المفتاح! دابا للباب 🚪"); }
      gems.forEach(function(g){ if(!g.taken&&g.x===nx&&g.y===ny){ g.taken=true; api.addScore(15,"coin"); } });
      if(nx===treasurePos.x && ny===treasurePos.y){
        if(doorOpen){ dead=true; api.addScore(Math.max(50, 300-steps), "win"); api.levelComplete(); }
        return;
      }
      if(guard && guard.x===nx && guard.y===ny) catchGuard();
    }
    function catchGuard(){
      lives--; api.sfx("hurt");
      if(lives<=0){ dead=true; api.gameOver(); return; }
      api.msg("🛡️ الحارس شدّك! بقاو " + lives + " ❤️ — رجعتي للبداية");
      player={x:0,y:0};
      guard=null;
      setTimeout(function(){ if(!dead) guard = farthest(player,[keyPos,treasurePos,doorPos]); }, 1500);
    }
    function guardStep(){
      if(!guard || dead) return;
      var dist = bfsDist(guard);
      var pk = key(player.x,player.y);
      if(dist[pk]===undefined || dist[pk] > 6){
        /* تجول عشوائي */
        var dirs2=[{dx:0,dy:-1,wall:"n"},{dx:0,dy:1,wall:"s"},{dx:1,dy:0,wall:"e"},{dx:-1,dy:0,wall:"w"}];
        var opts=dirs2.filter(function(d){ return !walls[key(guard.x,guard.y)][d.wall]; });
        if(opts.length){ var d=opts[Math.floor(Math.random()*opts.length)]; guard={x:guard.x+d.dx,y:guard.y+d.dy}; }
        return;
      }
      /* خطوة وحدة نحو اللاعب: جرّب الجيران واختار الأقرب */
      var dirs3=[{dx:0,dy:-1,wall:"n"},{dx:0,dy:1,wall:"s"},{dx:1,dy:0,wall:"e"},{dx:-1,dy:0,wall:"w"}];
      var best=null,bd=1e9;
      dirs3.forEach(function(d){
        if(walls[key(guard.x,guard.y)][d.wall]) return;
        var nx=guard.x+d.dx, ny=guard.y+d.dy;
        if(doorPos && !doorOpen && nx===doorPos.x && ny===doorPos.y) return;
        var dd=dist[key(nx,ny)];
        var dp=bfsDist({x:nx,y:ny})[pk];
        if(dp!==undefined&&dp<bd){ bd=dp; best={x:nx,y:ny}; }
      });
      if(best) guard=best;
      if(guard.x===player.x&&guard.y===player.y) catchGuard();
    }
    function update(dt){
      if(dead||!guard) return;
      guardT+=dt;
      var interval=Math.max(0.45, 1.0-lvl*0.06);
      if(guardT>=interval){ guardT=0; guardStep(); }
    }
    function center(p){ return { x: ox+p.x*cell+cell/2, y: oy+p.y*cell+cell/2 }; }
    function draw(c){
      var g=c.createLinearGradient(0,0,0,500);
      g.addColorStop(0,"#1a1420"); g.addColorStop(1,"#0d0a12");
      c.fillStyle=g; c.fillRect(0,0,400,500);
      for(var y=0;y<rows;y++) for(var x=0;x<cols;x++){
        c.fillStyle=(x+y)%2?"#2b2135":"#241a2e";
        c.fillRect(ox+x*cell,oy+y*cell,cell,cell);
      }
      /* الجدران */
      c.strokeStyle="#8a6a4a"; c.lineWidth=Math.max(3,cell*0.12); c.lineCap="round";
      for(var yy=0;yy<rows;yy++) for(var xx=0;xx<cols;xx++){
        var w=walls[key(xx,yy)], X=ox+xx*cell, Y=oy+yy*cell;
        c.beginPath();
        if(w.n){ c.moveTo(X,Y+2); c.lineTo(X+cell,Y+2); }
        if(w.s){ c.moveTo(X,Y+cell-2); c.lineTo(X+cell,Y+cell-2); }
        if(w.w){ c.moveTo(X+2,Y); c.lineTo(X+2,Y+cell); }
        if(w.e){ c.moveTo(X+cell-2,Y); c.lineTo(X+cell-2,Y+cell); }
        c.stroke();
      }
      /* جواهر */
      gems.forEach(function(gm){ if(gm.taken)return; var p=center(gm); c.save(); c.translate(p.x,p.y); c.rotate(0.785); c.fillStyle="#35d0c0"; var s=cell*0.16; c.fillRect(-s/2,-s/2,s,s); c.restore(); });
      /* الكنز */
      var tp=center(treasurePos);
      c.fillStyle="#8a5a1e"; rr(c,tp.x-cell*0.32,tp.y-cell*0.08,cell*0.64,cell*0.34,4); c.fill();
      c.fillStyle="#b8862b"; rr(c,tp.x-cell*0.32,tp.y-cell*0.28,cell*0.64,cell*0.24,7); c.fill();
      c.fillStyle="#ffe9a8"; c.fillRect(tp.x-3,tp.y-cell*0.12,6,cell*0.2);
      /* الباب */
      if(doorPos){
        var dp=center(doorPos);
        if(!doorOpen){
          c.fillStyle="#6e4a24"; rr(c,dp.x-cell*0.3,dp.y-cell*0.38,cell*0.6,cell*0.76,4); c.fill();
          c.strokeStyle="#3d2810"; c.lineWidth=2; c.strokeRect(dp.x-cell*0.3,dp.y-cell*0.38,cell*0.6,cell*0.76);
          c.fillStyle="#ffe9a8"; circle(c,dp.x+cell*0.16,dp.y,Math.max(2,cell*0.06)); c.fill();
        } else { c.strokeStyle="rgba(233,189,88,.7)"; c.lineWidth=3; c.strokeRect(dp.x-cell*0.3,dp.y-cell*0.38,cell*0.6,cell*0.76); }
      }
      /* المفتاح */
      if(!hasKey){
        var kp=center(keyPos);
        c.font=Math.max(14,cell*0.62)+"px sans-serif"; c.textAlign="center"; c.textBaseline="middle";
        c.fillText("🔑",kp.x,kp.y);
      }
      /* الحارس */
      if(guard){
        var gp=center(guard);
        circle(c,gp.x,gp.y,cell*0.3); c.fillStyle="#3c3f47"; c.fill();
        c.fillStyle="#e63946"; circle(c,gp.x-cell*0.1,gp.y-cell*0.05,cell*0.06); c.fill(); circle(c,gp.x+cell*0.1,gp.y-cell*0.05,cell*0.06); c.fill();
        c.strokeStyle="#c0c6d0"; c.lineWidth=2; c.beginPath(); c.moveTo(gp.x+cell*0.18,gp.y+cell*0.22); c.lineTo(gp.x+cell*0.34,gp.y+cell*0.05); c.stroke();
      }
      /* البطل */
      var pp=center(player);
      circle(c,pp.x,pp.y,cell*0.3); c.fillStyle="#ff4d6d"; c.fill();
      circle(c,pp.x,pp.y-cell*0.18,cell*0.17); c.fillStyle="#f2c79b"; c.fill();
      c.fillStyle="#1d1220"; circle(c,pp.x-cell*0.06,pp.y-cell*0.2,cell*0.035); c.fill(); circle(c,pp.x+cell*0.06,pp.y-cell*0.2,cell*0.035); c.fill();
      c.strokeStyle="#e9bd58"; c.lineWidth=2; c.beginPath(); c.arc(pp.x,pp.y-cell*0.3,cell*0.3,3.14,6.28); c.stroke();
      c.fillStyle="#fff7ef"; c.font="bold 12px sans-serif"; c.textAlign="left"; c.textBaseline="alphabetic";
      c.fillText(hasKey?"🔑 عندك المفتاح":"🔑 جيب المفتاح", 10, 22);
    }
    var touchFrom=null;
    return {
      reset: reset, update: update, draw: draw,
      pointer: function(x,y,ph){
        if(ph==="down"){ touchFrom={x:x,y:y}; }
        else if(ph==="move"&&touchFrom){
          var dx=x-touchFrom.x, dy=y-touchFrom.y;
          if(Math.abs(dx)>24||Math.abs(dy)>24){
            if(Math.abs(dx)>Math.abs(dy)) move(dx>0?1:-1,0); else move(0,dy>0?1:-1);
            touchFrom=null;
          }
        } else if(ph==="up"){
          if(touchFrom){
            var cx=Math.floor((x-ox)/cell), cy=Math.floor((y-oy)/cell);
            if(cx>=0&&cy>=0&&cx<cols&&cy<rows){
              var dx=cx-player.x, dy=cy-player.y;
              if(Math.abs(dx)+Math.abs(dy)===1) move(dx,dy);
            }
          }
          touchFrom=null;
        }
      },
      control: function(a,down){
        if(!down) return;
        if(a==="up") move(0,-1); else if(a==="down") move(0,1);
        else if(a==="left") move(-1,0); else if(a==="right") move(1,0);
      },
      key: function(k,down){
        if(!down) return;
        if(k==="ArrowUp"||k==="w") move(0,-1);
        else if(k==="ArrowDown"||k==="s") move(0,1);
        else if(k==="ArrowLeft"||k==="a") move(-1,0);
        else if(k==="ArrowRight"||k==="d") move(1,0);
      },
      hud: function(){ return "❤️".repeat(Math.max(0,lives)) + (hasKey ? " · 🔑 عندك" : " · 🔑 بلا مفتاح") + " · خطوات " + steps; },
      stop: function(){}
    };
  }
  window.BJSolo.register({
    id: "bubbles", ico: "🫧", name: "فقاعات السحر",
    desc: "صوّب وفرقع النقاط المتشابهة",
    how: "حرّك صبعك (ولا الأسهم) للتصويب وطلق باش تصيّب. طابق 3 فقاعات ولا كثر بنفس اللون باش تفرقعهم، والفقاعات المعلقة كتطيح بنقاط إضافية. الجدار كيهبط كل 5 ضربات — إلا وصلات الفقاعات لخط الخطر كتسالي اللعبة. زر بدّل كيبدل لون الضربة.",
    controls: [ {a:"swap", label:"🔁 بدّل اللون"} ]
  }, bubblesGame);
  window.BJSolo.register({
    id: "treasure", ico: "💎", name: "لغز الكنز",
    desc: "غرف ومفاتيح وباب سري",
    how: "تحرك بالأزرار ولا بالسحب فالمتاهة. جيب 🔑 المفتاح (وخود الجواهر 💠 فالطريق)، حل الباب 🚪، ووصل للكنز. فالمراحل 2+ كاين حارس 🛡️ كيطاردك — إلا شدّك كترجع للبداية وبال 3 ❤️.",
    controls: [ {a:"up", label:"▲"}, {a:"left", label:"◀"}, {a:"down", label:"▼"}, {a:"right", label:"▶"} ]
  }, treasureGame);
})();
