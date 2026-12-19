"use strict";
/* BAHJAWI PREMIUM GAME CENTER - pilots (solo, preview only)
   1) كنوز مراكش - مغامرة متاهة مغربية (بلا كوينز، بلا غرفة)
   2) تحدي الزليج - لغز نمط هندسي مغربي (بلا كوينز، بلا غرفة)
   كل الرسوم أصلية مرسومة بالكانفاس هنا. */
(function(){
  if(!window.BJSolo) return;
  function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
  function circle(c,x,y,r){ c.beginPath(); c.arc(x,y,r,0,6.2832); }

  var THEMES = [
    { name:"أزقة المدينة القديمة",
      start:"مراكش تأسسات سنة 1070م من طرف المرابطين وكانت عاصمة إمبراطوريتهم · جيب المفتاح 🔑 وحل الباب 🚪",
      done:"معلومة تاريخية: المدينة القديمة لمراكش مسجلة تراثاً عالمياً عند اليونسكو منذ سنة 1985." },
    { name:"رياض القصبة وقصر البديع",
      start:"قصر البديع فمراكش بناه السلطان أحمد المنصور الذهبي ابتداءً من 1578م · الحارس كيطاردك هنا 🛡️",
      done:"معلومة تاريخية: صومعة الكتبية من عهد الموحدين فالقرن 12م، وكتطل على المدينة القديمة كاملة." },
    { name:"سوق السمارين وجامع الفنا",
      start:"ساحة جامع الفنا قلب مراكش النابض بالحكايات والحلقات · اجمع العملات الذهبية فالطريق 🪙",
      done:"معلومة تاريخية: ساحة جامع الفنا مشهورة عالمياً بحكاياتها الفرجوية ومأكولاتها الليلية." },
    { name:"أسوار وبوابات المدينة الحمراء",
      start:"أسوار مراكش الحمراء عبرت عليها أجيال كاملة · المفتاح والكنز مخبيين فالمتاهة 🧱",
      done:"ساليتي! كنز مراكش ولى ديالك. المرحلة الجاية أصعب: متاهة أكبر وحارس أسرع." }
  ];

  function marrakechGame(api){
    var cols,rows,cell,ox,oy,walls,player,keyPos,hasKey,doorPos,doorOpen,chestPos,coins,guard,lives,lvl,dead,guardT,steps,animT,token,theme;
    function k2(x,y){ return x+","+y; }
    var DIRS=[{dx:0,dy:-1,w:"n",o:"s"},{dx:0,dy:1,w:"s",o:"n"},{dx:1,dy:0,w:"e",o:"w"},{dx:-1,dy:0,w:"w",o:"e"}];
    function genMaze(){
      walls={};
      for(var y=0;y<rows;y++)for(var x=0;x<cols;x++)walls[k2(x,y)]={n:true,s:true,e:true,w:true};
      var vis={},stack=[{x:0,y:0}];vis[k2(0,0)]=true;
      while(stack.length){
        var cur=stack[stack.length-1],opts=[];
        DIRS.forEach(function(d){var nx=cur.x+d.dx,ny=cur.y+d.dy;if(nx>=0&&ny>=0&&nx<cols&&ny<rows&&!vis[k2(nx,ny)])opts.push(d);});
        if(!opts.length){stack.pop();continue;}
        var d=opts[Math.floor(Math.random()*opts.length)],nx2=cur.x+d.dx,ny2=cur.y+d.dy;
        walls[k2(cur.x,cur.y)][d.w]=false;walls[k2(nx2,ny2)][d.o]=false;vis[k2(nx2,ny2)]=true;stack.push({x:nx2,y:ny2});
      }
    }
    function bfs(from,blocked){
      var dist={},q=[from];dist[k2(from.x,from.y)]=0;
      while(q.length){
        var cur=q.shift(),cd=dist[k2(cur.x,cur.y)];
        DIRS.forEach(function(d){
          if(walls[k2(cur.x,cur.y)][d.w])return;
          var nx=cur.x+d.dx,ny=cur.y+d.dy;
          if(nx<0||ny<0||nx>=cols||ny>=rows)return;
          if(blocked&&blocked.some(function(b){return b.x===nx&&b.y===ny;}))return;
          if(dist[k2(nx,ny)]===undefined){dist[k2(nx,ny)]=cd+1;q.push({x:nx,y:ny});}
        });
      }
      return dist;
    }
    function farthest(from,exclude,blocked){
      var dist=bfs(from,blocked),best=null,bd=-1;
      Object.keys(dist).forEach(function(kk){var p=kk.split(","),x=+p[0],y=+p[1];
        if(exclude&&exclude.some(function(e){return e.x===x&&e.y===y;}))return;
        if(dist[kk]>bd){bd=dist[kk];best={x:x,y:y};}});
      return best||{x:cols-1,y:rows-1};
    }
    function blockedDoor(){ return doorPos&&!doorOpen?[doorPos]:[]; }
    function reset(level){
      lvl=level;token=(token||0)+1;dead=false;lives=3;steps=0;guardT=0;animT=0;
      theme=THEMES[(level-1)%THEMES.length];
      cols=Math.min(13,7+level*2);if(cols%2===0)cols++;
      rows=Math.min(11,6+level);
      cell=Math.floor(Math.min(372/cols,392/rows));
      ox=Math.round((400-cols*cell)/2);oy=Math.round(74+(420-rows*cell)/2);
      genMaze();player={x:0,y:0};hasKey=false;doorOpen=false;doorPos=null;
      /* وضع مضمون القابلية للحل في أي متاهة (حتى الثعبانية):
         الكنز = خلية بعيدة عن البداية، الباب = أبوها في الشجرة (الجهة ديال البداية)،
         والمفتاح = أبعد خلية كتوصلها بلا ما تدوز من الباب ولا الكنز. */
      var distP=bfs(player,null);
      var cellList=Object.keys(distP).map(function(kk){var pp=kk.split(",");return{x:+pp[0],y:+pp[1],d:distP[kk]};})
        .filter(function(pp){return !(pp.x===0&&pp.y===0);})
        .sort(function(a,b){return b.d-a.d;});
      keyPos=null;chestPos=null;doorPos=null;
      function tryPlace(minReach,minKeyDist){
        for(var ci=0;ci<cellList.length&&!keyPos;ci++){
          var tc={x:cellList[ci].x,y:cellList[ci].y};
          var parents=[{x:tc.x,y:tc.y-1},{x:tc.x,y:tc.y+1},{x:tc.x+1,y:tc.y},{x:tc.x-1,y:tc.y}]
            .filter(function(pp){return pp.x>=0&&pp.y>=0&&pp.x<cols&&pp.y<rows&&distP[k2(pp.x,pp.y)]===cellList[ci].d-1&&!(pp.x===0&&pp.y===0);});
          for(var pi=0;pi<parents.length&&!keyPos;pi++){
            var dc=parents[pi];
            var reach=bfs(player,[dc,tc]);
            var rk=Object.keys(reach);
            if(rk.length<minReach)continue;
            var bestK=null,bestD=-1;
            rk.forEach(function(kk){if(reach[kk]>bestD){bestD=reach[kk];var pp2=kk.split(",");bestK={x:+pp2[0],y:+pp2[1]};}});
            if(!bestK||bestD<minKeyDist)continue;
            if(bfs(player,[tc])[k2(dc.x,dc.y)]===undefined)continue;
            chestPos=tc;doorPos=dc;keyPos=bestK;
          }
        }
      }
      tryPlace(Math.max(6,Math.floor(cols*rows*0.25)),3);
      if(!keyPos)tryPlace(2,1);
      if(!keyPos){ /* احتياطي أخير: أبعد خلية ومفتاحها قبل الباب مهما كان صغير */
        var lc=cellList[0]||{x:cols-1,y:rows-1,d:1};
        chestPos={x:lc.x,y:lc.y};
        var par=[{x:lc.x,y:lc.y-1},{x:lc.x,y:lc.y+1},{x:lc.x+1,y:lc.y},{x:lc.x-1,y:lc.y}]
          .filter(function(pp){return pp.x>=0&&pp.y>=0&&pp.x<cols&&pp.y<rows&&distP[k2(pp.x,pp.y)]===lc.d-1;});
        doorPos=par[0]||{x:Math.max(0,lc.x-1),y:lc.y};
        var r2=bfs(player,[doorPos,chestPos]),bk=null,bd2=-1;
        Object.keys(r2).forEach(function(kk){if(r2[kk]>bd2){bd2=r2[kk];var pp3=kk.split(",");bk={x:+pp3[0],y:+pp3[1]};}});
        keyPos=bk||{x:1,y:0};
      }
      var wT=walls[k2(chestPos.x,chestPos.y)];wT.n=wT.s=wT.e=wT.w=true;
      if(doorPos.x===chestPos.x&&doorPos.y===chestPos.y-1){wT.n=false;walls[k2(doorPos.x,doorPos.y)].s=false;}
      else if(doorPos.x===chestPos.x&&doorPos.y===chestPos.y+1){wT.s=false;walls[k2(doorPos.x,doorPos.y)].n=false;}
      else if(doorPos.y===chestPos.y&&doorPos.x===chestPos.x+1){wT.e=false;walls[k2(doorPos.x,doorPos.y)].w=false;}
      else if(doorPos.y===chestPos.y&&doorPos.x===chestPos.x-1){wT.w=false;walls[k2(doorPos.x,doorPos.y)].e=false;}
      [{dx:0,dy:-1,o:"s"},{dx:0,dy:1,o:"n"},{dx:1,dy:0,o:"w"},{dx:-1,dy:0,o:"e"}].forEach(function(d){
        var nx=chestPos.x+d.dx,ny=chestPos.y+d.dy;
        if(nx<0||ny<0||nx>=cols||ny>=rows)return;
        if(nx===doorPos.x&&ny===doorPos.y)return;
        walls[k2(nx,ny)][d.o]=true;
      });
      coins=[];
      for(var i=0;i<3+level;i++){
        var gx=Math.floor(Math.random()*cols),gy=Math.floor(Math.random()*rows);
        if(!(gx===0&&gy===0)&&!(gx===keyPos.x&&gy===keyPos.y)&&!(gx===chestPos.x&&gy===chestPos.y)&&!(gx===doorPos.x&&gy===doorPos.y))coins.push({x:gx,y:gy,taken:false});
      }
      guard=level>=2?farthest(player,[player,keyPos,chestPos,doorPos],[chestPos,doorPos]):null;
      api.msg(theme.start);
      expose();
    }
    function expose(){
      try{window.__BJ_MARRAKECH__={state:function(){return{player:{x:player.x,y:player.y},key:{x:keyPos.x,y:keyPos.y},door:doorPos?{x:doorPos.x,y:doorPos.y}:null,chest:{x:chestPos.x,y:chestPos.y},hasKey:hasKey,doorOpen:doorOpen,lives:lives,steps:steps,guard:guard?{x:guard.x,y:guard.y}:null,cols:cols,rows:rows,cell:cell,ox:ox,oy:oy};}};}catch(e){}
    }
    function move(dx,dy){
      if(dead)return;
      var wn=dx===1?"e":dx===-1?"w":dy===1?"s":"n";
      if(walls[k2(player.x,player.y)][wn]){api.sfx("bounce");return;}
      var nx=player.x+dx,ny=player.y+dy;
      if(nx<0||ny<0||nx>=cols||ny>=rows)return;
      var ow=dx===1?"w":dx===-1?"e":dy===1?"n":"s";
      if(walls[k2(nx,ny)][ow]){api.sfx("bounce");return;}
      if(doorPos&&!doorOpen&&nx===doorPos.x&&ny===doorPos.y){
        if(!hasKey){api.msg("الباب الخشبي مقفل — خاصك المفتاح 🔑 الذهبي أولاً");api.sfx("hurt");return;}
        doorOpen=true;api.addScore(30,"coin");api.msg("تحل الباب! كنز مراكش قريب 💎");
      }
      player.x=nx;player.y=ny;steps++;api.sfx("click");
      if(!hasKey&&nx===keyPos.x&&ny===keyPos.y){hasKey=true;api.addScore(25,"coin");api.msg("خديتي المفتاح الذهبي 🔑 دابا للباب الخشبي 🚪");}
      coins.forEach(function(g){if(!g.taken&&g.x===nx&&g.y===ny){g.taken=true;api.addScore(15,"coin");}});
      if(nx===chestPos.x&&ny===chestPos.y){
        if(doorOpen){dead=true;api.addScore(Math.max(50,300-steps),"win");api.msg(theme.done);expose();api.levelComplete();}
        return;
      }
      if(guard&&guard.x===nx&&guard.y===ny)catchGuard();
      expose();
    }
    function catchGuard(){
      lives--;api.sfx("hurt");
      if(lives<=0){dead=true;api.gameOver();return;}
      api.msg("حارس المدينة شدّك 🛡️ بقاو "+lives+" ❤️ — رجعتي لباب المتاهة");
      player={x:0,y:0};guard=null;
      var tk=token;
      setTimeout(function(){if(!dead&&tk===token&&lvl>=2)guard=farthest(player,[player,keyPos,chestPos,doorPos],[chestPos,doorPos]);expose();},1500);
      expose();
    }
    function guardStep(){
      if(!guard||dead)return;
      var dist=bfs(guard,blockedDoor()),pk=k2(player.x,player.y);
      if(dist[pk]===undefined||dist[pk]>6){
        var opts=DIRS.filter(function(d){return !walls[k2(guard.x,guard.y)][d.w];});
        opts=opts.filter(function(d){var nx=guard.x+d.dx,ny=guard.y+d.dy;return !(doorPos&&!doorOpen&&nx===doorPos.x&&ny===doorPos.y);});
        if(opts.length){var d=opts[Math.floor(Math.random()*opts.length)];guard={x:guard.x+d.dx,y:guard.y+d.dy};}
        return;
      }
      var best=null,bd=1e9;
      DIRS.forEach(function(d){
        if(walls[k2(guard.x,guard.y)][d.w])return;
        var nx=guard.x+d.dx,ny=guard.y+d.dy;
        if(nx<0||ny<0||nx>=cols||ny>=rows)return;
        if(doorPos&&!doorOpen&&nx===doorPos.x&&ny===doorPos.y)return;
        var dd=dist[k2(nx,ny)];
        if(dd===undefined)return;
        var dp=bfs({x:nx,y:ny},blockedDoor())[pk];
        if(dp!==undefined&&dp<bd){bd=dp;best={x:nx,y:ny};}
      });
      if(best)guard=best;
      if(guard.x===player.x&&guard.y===player.y)catchGuard();
      expose();
    }
    function center(p){return{x:ox+p.x*cell+cell/2,y:oy+p.y*cell+cell/2};}
    function update(dt){
      animT+=dt;
      if(dead||!guard)return;
      guardT+=dt;
      var iv=Math.max(0.5,1.05-lvl*0.07);
      if(guardT>=iv){guardT=0;guardStep();}
    }
    function drawArchDoor(c,x,y,w,h,open){
      c.save();c.translate(x,y);
      c.beginPath();c.moveTo(-w/2,h/2);c.lineTo(-w/2,-h/2+w/2);c.arc(0,-h/2+w/2,w/2,Math.PI,0);c.lineTo(w/2,h/2);c.closePath();
      if(!open){c.fillStyle="#7a4a22";c.fill();c.strokeStyle="#3d2810";c.lineWidth=2;c.stroke();
        c.fillStyle="#4a2c11";c.fillRect(-2,-h/2+4,4,h-6);
        c.fillStyle="#e9bd58";
        [[-w*0.28,-h*0.2],[w*0.28,-h*0.2],[-w*0.28,h*0.05],[w*0.28,h*0.05],[-w*0.28,h*0.3],[w*0.28,h*0.3]].forEach(function(pt){circle(c,pt[0],pt[1],Math.max(1.5,w*0.05));c.fill();});
        c.fillStyle="#ffe9a8";circle(c,w*0.14,0,w*0.09);c.fill();c.fillRect(w*0.14-w*0.03,0,w*0.06,w*0.16);
      }else{c.strokeStyle="rgba(233,189,88,.85)";c.lineWidth=3;c.stroke();}
      c.restore();
    }
    function drawChest(c,x,y,s){
      var pulse=0.6+Math.sin(animT*3)*0.25;
      c.save();c.translate(x,y);
      circle(c,0,0,s*0.62);c.fillStyle="rgba(255,200,60,"+(0.16*pulse)+")";c.fill();
      rr(c,-s*0.36,-s*0.02,s*0.72,s*0.36,4);c.fillStyle="#8a5a1e";c.fill();
      rr(c,-s*0.36,-s*0.3,s*0.72,s*0.3,8);c.fillStyle="#b8862b";c.fill();c.strokeStyle="#5e3d12";c.lineWidth=2;c.stroke();
      c.fillStyle="#ffe9a8";c.fillRect(-3,-s*0.14,6,s*0.34);
      c.fillStyle="#fff3c4";circle(c,0,-s*0.02,s*0.1);c.fill();
      c.restore();
    }
    function drawPlayer(c,x,y,s){
      c.save();c.translate(x,y);
      c.beginPath();c.moveTo(-s*0.3,s*0.34);c.lineTo(-s*0.16,-s*0.08);c.lineTo(s*0.16,-s*0.08);c.lineTo(s*0.3,s*0.34);c.closePath();
      c.fillStyle="#12b5a5";c.fill();c.strokeStyle="#0a6e64";c.lineWidth=1.5;c.stroke();
      circle(c,0,-s*0.2,s*0.17);c.fillStyle="#f2c79b";c.fill();
      c.beginPath();c.arc(0,-s*0.24,s*0.19,Math.PI*1.05,Math.PI*1.95);c.strokeStyle="#c0392b";c.lineWidth=s*0.11;c.stroke();
      circle(c,s*0.2,-s*0.3,s*0.07);c.fillStyle="#e9bd58";c.fill();
      c.fillStyle="#1d1220";circle(c,-s*0.06,-s*0.2,Math.max(1,s*0.028));c.fill();circle(c,s*0.06,-s*0.2,Math.max(1,s*0.028));c.fill();
      if(hasKey){c.font=(s*0.34)+"px sans-serif";c.textAlign="center";c.fillText("🔑",s*0.34,s*0.12);}
      c.restore();
    }
    function drawGuard(c,x,y,s){
      c.save();c.translate(x,y);
      rr(c,-s*0.24,-s*0.02,s*0.48,s*0.36,5);c.fillStyle="#3c3f47";c.fill();c.strokeStyle="#15171c";c.stroke();
      circle(c,0,-s*0.18,s*0.16);c.fillStyle="#d9a066";c.fill();
      c.beginPath();c.arc(0,-s*0.22,s*0.18,Math.PI,0);c.fillStyle="#23252b";c.fill();
      c.fillStyle="#e63946";circle(c,-s*0.06,-s*0.18,s*0.045);c.fill();circle(c,s*0.06,-s*0.18,s*0.045);c.fill();
      rr(c,s*0.26,-s*0.05,s*0.18,s*0.22,3);c.fillStyle="#ffd34d";c.fill();c.strokeStyle="#8a6a10";c.stroke();
      c.restore();
    }
    function draw(c){
      var g=c.createLinearGradient(0,0,0,500);g.addColorStop(0,"#241430");g.addColorStop(1,"#130b18");
      c.fillStyle=g;c.fillRect(0,0,400,500);
      c.fillStyle="#e9bd58";c.font="bold 15px sans-serif";c.textAlign="center";c.textBaseline="alphabetic";
      c.fillText("🏛️ "+theme.name,200,26);
      c.fillStyle="#cbb8d8";c.font="11px sans-serif";
      c.fillText("🔑 المفتاح · 🚪 الباب · 💎 كنز مراكش",200,44);
      for(var y=0;y<rows;y++)for(var x=0;x<cols;x++){
        c.fillStyle=(x+y)%2?"#2e2138":"#261a30";
        if(x===0&&y===0)c.fillStyle="#3a2a48";
        c.fillRect(ox+x*cell,oy+y*cell,cell,cell);
      }
      coins.forEach(function(gm){if(gm.taken)return;var p=center(gm);
        circle(c,p.x,p.y,cell*0.17);c.fillStyle="#e9bd58";c.fill();c.strokeStyle="#8a6a10";c.lineWidth=1.5;c.stroke();
        c.save();c.translate(p.x,p.y);c.rotate(0.785);c.fillStyle="#8a6a10";var s=cell*0.09;c.fillRect(-s/2,-s/2,s,s);c.restore();});
      var tp=center(chestPos);drawChest(c,tp.x,tp.y,cell);
      if(doorPos){var dp=center(doorPos);drawArchDoor(c,dp.x,dp.y,cell*0.66,cell*0.82,doorOpen);}
      if(!hasKey){var kp=center(keyPos);c.font=Math.max(14,cell*0.62)+"px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText("🔑",kp.x,kp.y);c.textBaseline="alphabetic";}
      c.strokeStyle="#b07a3f";c.lineWidth=Math.max(3,cell*0.13);c.lineCap="round";
      for(var yy=0;yy<rows;yy++)for(var xx=0;xx<cols;xx++){
        var w=walls[k2(xx,yy)],X=ox+xx*cell,Y=oy+yy*cell;c.beginPath();
        if(w.n){c.moveTo(X,Y+2);c.lineTo(X+cell,Y+2);}
        if(w.s){c.moveTo(X,Y+cell-2);c.lineTo(X+cell,Y+cell-2);}
        if(w.w){c.moveTo(X+2,Y);c.lineTo(X+2,Y+cell);}
        if(w.e){c.moveTo(X+cell-2,Y);c.lineTo(X+cell-2,Y+cell);}
        c.stroke();
      }
      if(guard){var gp=center(guard);drawGuard(c,gp.x,gp.y,cell);}
      var pp=center(player);drawPlayer(c,pp.x,pp.y,cell);
      c.fillStyle="#fff7ef";c.font="bold 12px sans-serif";c.textAlign="left";
      c.fillText(hasKey?"🔑 عندك المفتاح":"🔑 جيب المفتاح",10,478);
    }
    var touchFrom=null;
    return{
      reset:reset,update:update,draw:draw,
      pointer:function(x,y,ph){
        if(ph==="down"){touchFrom={x:x,y:y};}
        else if(ph==="move"&&touchFrom){
          var dx=x-touchFrom.x,dy=y-touchFrom.y;
          if(Math.abs(dx)>24||Math.abs(dy)>24){
            if(Math.abs(dx)>Math.abs(dy))move(dx>0?1:-1,0);else move(0,dy>0?1:-1);
            touchFrom=null;
          }
        }else if(ph==="up"){
          if(touchFrom){
            var cx=Math.floor((x-ox)/cell),cy=Math.floor((y-oy)/cell);
            if(cx>=0&&cy>=0&&cx<cols&&cy<rows){var dx2=cx-player.x,dy2=cy-player.y;if(Math.abs(dx2)+Math.abs(dy2)===1)move(dx2,dy2);}
          }
          touchFrom=null;
        }
      },
      control:function(a,down){if(!down)return;if(a==="up")move(0,-1);else if(a==="down")move(0,1);else if(a==="left")move(-1,0);else if(a==="right")move(1,0);},
      key:function(kk,down){if(!down)return;if(kk==="ArrowUp"||kk==="w")move(0,-1);else if(kk==="ArrowDown"||kk==="s")move(0,1);else if(kk==="ArrowLeft"||kk==="a")move(-1,0);else if(kk==="ArrowRight"||kk==="d")move(1,0);},
      hud:function(){return "❤️".repeat(Math.max(0,lives))+" · "+(hasKey?"🔑 عندك":"🔑 بلا مفتاح")+" · خطوات "+steps;},
      stop:function(){}
    };
  }

  /* ========== 2) تحدي الزليج: لغز النمط الهندسي ========== */
  var ZTYPES=[
    {bg:"#0e7c7b",fg:"#b8f1e8",shape:"star8"},
    {bg:"#9b2226",fg:"#ffd9dc",shape:"diamond"},
    {bg:"#8a5a13",fg:"#ffe9a8",shape:"cross"},
    {bg:"#1d6fb8",fg:"#cfe8ff",shape:"four"},
    {bg:"#2e7d32",fg:"#d2f2d5",shape:"hex"}
  ];
  function zellijGame(api){
    var n,cell,ox,oy,board,target,sel,moves,movesLimit,lvl,dead,correct,animT,nc,mini,miniOx,miniOy;
    function countCorrect(){var c3=0;for(var i=0;i<board.length;i++)if(board[i]===target[i])c3++;return c3;}
    function genTarget(){
      var half=Math.ceil(n/2),tries=0;
      do{
        var q=[];
        for(var y=0;y<half;y++){q.push([]);for(var x=0;x<half;x++)q[y].push(Math.floor(Math.random()*nc));}
        target=[];
        for(var yy=0;yy<n;yy++)for(var xx=0;xx<n;xx++){
          var mx=Math.min(xx,n-1-xx),my=Math.min(yy,n-1-yy);
          target.push(q[my][mx]);
        }
        tries++;
      }while(new Set(target).size<Math.min(3,nc)&&tries<30);
    }
    function reset(level){
      lvl=level;dead=false;sel=null;animT=0;
      n=level===1?4:level===2?5:6;
      nc=level>=3?5:4;
      genTarget();
      board=target.slice();
      var tries=0;
      do{
        for(var i=board.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=board[i];board[i]=board[j];board[j]=t;}
        tries++;
      }while(countCorrect()>board.length*0.4&&tries<80);
      correct=countCorrect();
      var mism=n*n-correct;
      movesLimit=mism*2+16;moves=movesLimit;
      mini=n<=4?13:n===5?11:9;
      miniOx=Math.round((400-n*mini)/2);miniOy=52;
      var headerH=miniOy+n*mini+22;
      cell=Math.floor(Math.min(356/n,(486-headerH)/n));
      ox=Math.round((400-n*cell)/2);oy=headerH;
      api.msg("بدّل أي جوج بلاطات باللمس حتى تولي اللوحة مطابقة للنموذج · الزليج فن هندسي مغربي دقيق");
      expose();
    }
    function expose(){
      try{window.__BJ_ZELLIJ__={state:function(){return{board:board?board.slice():[],target:target?target.slice():[],n:n,moves:moves,movesLimit:movesLimit,correct:countCorrect(),sel:sel,cell:cell,ox:ox,oy:oy};}};}catch(e){}
    }
    function swap(a,b){
      if(dead||a===b)return;
      var t=board[a];board[a]=board[b];board[b]=t;
      moves--;api.sfx("click");
      var nc2=countCorrect(),delta=nc2-correct;correct=nc2;
      if(delta>0)api.addScore(delta*20,"coin");
      if(correct===n*n){
        dead=true;api.addScore(100+Math.max(0,moves)*5,"win");
        api.msg("⭐ الزليج المغربي كيعتمد على النجمة الثمانية وأشكال هندسية صارمة كتزين القصور والمساجد منذ قرون.");
        expose();api.levelComplete();return;
      }
      if(moves<=0){dead=true;api.gameOver();return;}
      api.msg("✅ الصحيحة: "+correct+"/"+(n*n)+" · الحركات باقية: "+moves);
      expose();
    }
    function cellAt(x,y){
      var cx=Math.floor((x-ox)/cell),cy=Math.floor((y-oy)/cell);
      if(cx<0||cy<0||cx>=n||cy>=n)return null;
      return cy*n+cx;
    }
    function motif(c,shape,x,y,r,fg){
      var i,a;
      c.fillStyle=fg;c.strokeStyle=fg;
      if(shape==="star8"){
        c.beginPath();
        for(i=0;i<16;i++){a=-Math.PI/2+i*Math.PI/8;var rad=i%2?r*0.48:r;var px=x+Math.cos(a)*rad,py=y+Math.sin(a)*rad;if(i===0)c.moveTo(px,py);else c.lineTo(px,py);}
        c.closePath();c.fill();
      }else if(shape==="diamond"){
        c.beginPath();c.moveTo(x,y-r*0.85);c.lineTo(x+r*0.62,y);c.lineTo(x,y+r*0.85);c.lineTo(x-r*0.62,y);c.closePath();c.fill();
        circle(c,x,y,r*0.16);c.fill();
      }else if(shape==="cross"){
        c.fillRect(x-r*0.72,y-r*0.26,r*1.44,r*0.52);c.fillRect(x-r*0.26,y-r*0.72,r*0.52,r*1.44);
        circle(c,x,y,r*0.2);c.fill();
      }else if(shape==="four"){
        c.beginPath();
        for(i=0;i<8;i++){a=-Math.PI/2+i*Math.PI/4;var rad2=i%2?r*0.24:r*0.9;var px2=x+Math.cos(a)*rad2,py2=y+Math.sin(a)*rad2;if(i===0)c.moveTo(px2,py2);else c.lineTo(px2,py2);}
        c.closePath();c.fill();
      }else{
        c.lineWidth=Math.max(2,r*0.16);c.beginPath();
        for(i=0;i<6;i++){a=Math.PI/6+i*Math.PI/3;var px3=x+Math.cos(a)*r*0.8,py3=y+Math.sin(a)*r*0.8;if(i===0)c.moveTo(px3,py3);else c.lineTo(px3,py3);}
        c.closePath();c.stroke();
        circle(c,x,y,r*0.16);c.fill();
      }
    }
    function draw(c){
      var g=c.createLinearGradient(0,0,0,500);g.addColorStop(0,"#152a30");g.addColorStop(1,"#0b1418");
      c.fillStyle=g;c.fillRect(0,0,400,500);
      c.fillStyle="#e9bd58";c.font="bold 15px sans-serif";c.textAlign="center";
      c.fillText("✦ تحدي الزليج ✦",200,24);
      c.fillStyle="#cbb8d8";c.font="11px sans-serif";
      c.fillText("طابق اللوحة مع النموذج",200,42);
      for(var ty=0;ty<n;ty++)for(var tx=0;tx<n;tx++){
        var tt=target[ty*n+tx];
        c.fillStyle=ZTYPES[tt].bg;c.fillRect(miniOx+tx*mini,miniOy+ty*mini,mini-1,mini-1);
      }
      c.strokeStyle="rgba(233,189,88,.7)";c.lineWidth=2;c.strokeRect(miniOx-2,miniOy-2,n*mini+3,n*mini+3);
      for(var yy=0;yy<n;yy++)for(var xx=0;xx<n;xx++){
        var idx=yy*n+xx,v=board[idx],T=ZTYPES[v];
        var X=ox+xx*cell+3,Y=oy+yy*cell+3,S=cell-6;
        rr(c,X,Y,S,S,10);c.fillStyle=T.bg;c.fill();
        c.strokeStyle=(sel===idx)?"#e9bd58":"rgba(255,255,255,.28)";c.lineWidth=(sel===idx)?3.5:1.5;c.stroke();
        motif(c,T.shape,X+S/2,Y+S/2,S*0.3,T.fg);
        if(v===target[idx]){
          c.fillStyle="#7CFC9A";c.font="bold "+Math.max(11,cell*0.24)+"px sans-serif";c.textAlign="center";
          c.fillText("✓",X+S-9,Y+15);
        }
      }
      c.fillStyle="#fff7ef";c.font="bold 12px sans-serif";c.textAlign="center";
      c.fillText("الصحيحة "+correct+"/"+(n*n)+" · الحركات "+Math.max(0,moves),200,492);
    }
    var dragFrom=null;
    return{
      reset:reset,
      update:function(dt){animT+=dt;},
      draw:draw,
      pointer:function(x,y,ph){
        if(dead)return;
        var idx=cellAt(x,y);
        if(ph==="down"){dragFrom={idx:idx,x:x,y:y};}
        else if(ph==="move"&&dragFrom&&dragFrom.idx!=null&&idx!=null){
          var dx=x-dragFrom.x,dy=y-dragFrom.y;
          if(Math.abs(dx)>26||Math.abs(dy)>26){
            var cx=dragFrom.idx%n,cy=Math.floor(dragFrom.idx/n);
            var nnx=cx+(Math.abs(dx)>Math.abs(dy)?(dx>0?1:-1):0);
            var nny=cy+(Math.abs(dx)>Math.abs(dy)?0:(dy>0?1:-1));
            if(nnx>=0&&nny>=0&&nnx<n&&nny<n){swap(dragFrom.idx,nny*n+nnx);sel=null;}
            dragFrom=null;
          }
        }else if(ph==="up"){
          if(idx!=null){
            if(sel!=null&&sel!==idx){swap(sel,idx);sel=null;}
            else{sel=(sel===idx)?null:idx;api.sfx("click");}
          }
          dragFrom=null;expose();
        }
      },
      control:function(){},
      key:function(){},
      hud:function(){return "✅ "+correct+"/"+(n*n)+" · حركات "+Math.max(0,moves);},
      stop:function(){}
    };
  }

  window.BJSolo.register({
    id:"marrakech",ico:"🏛️",name:"كنوز مراكش",
    desc:"مغامرة أزقة مراكش التاريخية",
    how:"تحرك بالأزرار ولا بالسحب فمتاهة الأزقة. جيب المفتاح الذهبي 🔑، حل الباب الخشبي 🚪، ووصل لصندوق الكنز 💎. اجمع العملات 🪙 فالطريق، وتفادى حارس المدينة 🛡️ من المرحلة 2 (عندك 3 ❤️). كل مرحلة فيها معلومة تاريخية صحيحة على مراكش.",
    controls:[{a:"up",label:"▲"},{a:"left",label:"◀"},{a:"down",label:"▼"},{a:"right",label:"▶"}]
  },marrakechGame);
  window.BJSolo.register({
    id:"zellij",ico:"✦",name:"تحدي الزليج",
    desc:"طابق النمط الهندسي المغربي",
    how:"اضغط بلاطة ثم بلاطة أخرى جارتها ولا بعيدة باش تبدلهم. الهدف تولي اللوحة الكبيرة مطابقة تماماً للنموذج الصغير الفوق. العلامة ✓ كتوريك البلاطات الصحيحة فبلاصتهم. النقاط كتزاد كل ما صلحتي بلاطات، وكل مرحلة كبر وأصعب.",
    controls:[]
  },zellijGame);
})();
