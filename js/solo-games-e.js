"use strict";
/* BAHJAWI PREMIUM GAME CENTER - pilots (solo, preview only)
   1) كنوز مراكش - مغامرة متاهة مغربية (بلا كوينز، بلا غرفة)
   2) تحدي الزليج - لغز نمط هندسي مغربي (بلا كوينز، بلا غرفة)
   كل الرسوم أصلية مرسومة بالكانفاس هنا. */
(function(){
  if(!window.BJSolo) return;
  function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
  function circle(c,x,y,r){ c.beginPath(); c.arc(x,y,r,0,6.2832); }
  /* أصول المعاينة الجديدة: صور شاشة الافتتاح الأصلية بلا نصوص، فوقها العنوان وشريط التحميل */
  function loadPremiumImg(src){ var im=new Image(); im.src=src; return im; }
  var MARR_IMG=loadPremiumImg("assets/premium2/marrakech-splash.webp");
  var ZEL_IMG=loadPremiumImg("assets/premium2/zellij-splash.webp");
  function drawCover(c,im,w,h){
    if(!im||!im.complete||!im.naturalWidth)return false;
    var ir=im.naturalWidth/im.naturalHeight, r=w/h, dw, dh;
    if(ir>r){dh=h;dw=h*ir;}else{dw=w;dh=w/ir;}
    c.drawImage(im,(w-dw)/2,(h-dh)/2,dw,dh);
    return true;
  }
  function drawLoadBar(c,prog,label){
    c.textAlign="center";c.textBaseline="alphabetic";
    c.fillStyle="#ffe9a8";c.font="bold 13px sans-serif";c.fillText(label||"جاري التحميل...",200,408);
    rr(c,66,418,268,17,9);c.fillStyle="#12081c";c.fill();c.strokeStyle="rgba(233,189,88,.85)";c.lineWidth=1.5;c.stroke();
    if(prog>0){
      c.save();rr(c,69,421,262,11,6);c.clip();
      var colsL=["#57d7ff","#7ce7d8","#e9bd58","#ffb03c"];
      var fw=262*Math.max(0.03,prog);
      for(var cx=-8;cx<fw;cx+=18){c.fillStyle=colsL[Math.floor(cx/18)%4<0?0:((Math.floor(cx/18)%4)+4)%4];c.fillRect(cx,421,18,11);}
      c.restore();
    }
    c.fillStyle="#ffd76a";c.font="bold 11px sans-serif";c.textAlign="right";c.fillText(Math.round(Math.min(1,prog)*100)+"%",334,452);c.textAlign="center";
  }
  function splashTitle(c,txt,sub){
    c.textAlign="center";c.textBaseline="alphabetic";
    var gt=c.createLinearGradient(0,0,0,150);gt.addColorStop(0,"rgba(10,4,24,.78)");gt.addColorStop(1,"rgba(10,4,24,0)");
    c.fillStyle=gt;c.fillRect(0,0,400,150);
    var gb=c.createLinearGradient(0,350,0,500);gb.addColorStop(0,"rgba(8,3,16,0)");gb.addColorStop(1,"rgba(8,3,16,.85)");
    c.fillStyle=gb;c.fillRect(0,350,400,150);
    c.save();c.shadowColor="rgba(255,190,40,.85)";c.shadowBlur=24;c.shadowOffsetY=6;
    var tg=c.createLinearGradient(0,30,0,88);tg.addColorStop(0,"#fff6cf");tg.addColorStop(0.5,"#f3c54a");tg.addColorStop(1,"#b8862b");
    c.fillStyle=tg;c.font="900 44px sans-serif";c.fillText(txt,200,80);c.restore();
    c.fillStyle="#ffe9a8";c.font="bold 13px sans-serif";c.fillText(sub||"",200,104);
  }

  var THEMES = [
    { name:"أزقة المدينة القديمة", pal:{sky0:"#2b123f",sky1:"#47203e",sky2:"#180d1c",floorA:"#342238",floorB:"#281a2e",wall0:"#cf9250",wall1:"#8a5a33",accent:"#e9bd58"},
      start:"مراكش تأسسات سنة 1070م من طرف المرابطين وكانت عاصمة إمبراطوريتهم · جيب المفتاح 🔑 وحل الباب 🚪",
      done:"معلومة تاريخية: المدينة القديمة لمراكش مسجلة تراثاً عالمياً عند اليونسكو منذ سنة 1985." },
    { name:"رياض القصبة وقصر البديع", pal:{sky0:"#4a1d5e",sky1:"#6e2a4a",sky2:"#22102e",floorA:"#3d2340",floorB:"#2c1830",wall0:"#dcb36a",wall1:"#9c6a28",accent:"#ffd76a"},
      start:"قصر البديع فمراكش بناه السلطان أحمد المنصور الذهبي ابتداءً من 1578م · الحارس كيطاردك هنا 🛡️",
      done:"معلومة تاريخية: صومعة الكتبية من عهد الموحدين فالقرن 12م، وكتطل على المدينة القديمة كاملة." },
    { name:"سوق السمارين وجامع الفنا", pal:{sky0:"#123047",sky1:"#1d3a4a",sky2:"#0b1626",floorA:"#26343c",floorB:"#1c2830",wall0:"#c97b4a",wall1:"#8a4f2e",accent:"#ff9a5c"},
      start:"ساحة جامع الفنا قلب مراكش النابض بالحكايات والحلقات · اجمع العملات الذهبية فالطريق 🪙",
      done:"معلومة تاريخية: ساحة جامع الفنا مشهورة عالمياً بحكاياتها الفرجوية ومأكولاتها الليلية." },
    { name:"أسوار وبوابات المدينة الحمراء", pal:{sky0:"#1c0f33",sky1:"#33204a",sky2:"#12081f",floorA:"#33231f",floorB:"#241816",wall0:"#d9a05f",wall1:"#96682f",accent:"#ffd76a"},
      start:"أسوار مراكش الحمراء عبرت عليها أجيال كاملة · المفتاح والكنز مخبيين فالمتاهة 🧱",
      done:"ساليتي! كنز مراكش ولى ديالك. المرحلة الجاية أصعب: متاهة أكبر وحارس أسرع." }
  ];

  function marrakechGame(api){
    var cols,rows,cell,ox,oy,walls,player,keyPos,hasKey,doorPos,doorOpen,chestPos,coins,guard,lives,lvl,dead,guardT,steps,animT,token,theme,pal,timeLeft,lastMoveAt,lanterns;
    var pRender,gRender,particles,face,gFace,splashAt,interacted,doorOpenAt,chestWinAt;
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
      pRender={x:0,y:0};gRender=null;particles=[];face={x:1,y:0};gFace={x:-1,y:0};splashAt=window.performance?performance.now():Date.now();interacted=false;doorOpenAt=0;chestWinAt=0;
      theme=THEMES[(level-1)%THEMES.length];pal=theme.pal||THEMES[0].pal;timeLeft=240+Math.min(60,(level-1)*20);lastMoveAt=window.performance?performance.now():Date.now();lanterns=[];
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
      for(var li=0;li<Math.min(7,Math.floor(cols*rows/7));li++){
        var lx=1+Math.floor(Math.random()*Math.max(1,cols-2)),ly=1+Math.floor(Math.random()*Math.max(1,rows-2));
        if((lx===0&&ly===0)||(keyPos&&lx===keyPos.x&&ly===keyPos.y)||(doorPos&&lx===doorPos.x&&ly===doorPos.y)||(chestPos&&lx===chestPos.x&&ly===chestPos.y))continue;
        lanterns.push({x:lx,y:ly,ph:Math.random()*6.28});
      }
      guard=level>=2?farthest(player,[player,keyPos,chestPos,doorPos],[chestPos,doorPos]):null;
      pRender={x:0,y:0};gRender=guard?{x:guard.x,y:guard.y}:null;
      api.msg(theme.start);
      expose();
    }
    function expose(){
      try{window.__BJ_MARRAKECH__={state:function(){return{player:{x:player.x,y:player.y},key:{x:keyPos.x,y:keyPos.y},door:doorPos?{x:doorPos.x,y:doorPos.y}:null,chest:{x:chestPos.x,y:chestPos.y},hasKey:hasKey,doorOpen:doorOpen,lives:lives,steps:steps,timeLeft:Math.ceil(timeLeft||0),walls:walls,coins:coins?coins.map(function(g){return{x:g.x,y:g.y,taken:g.taken};}):[],guard:guard?{x:guard.x,y:guard.y}:null,cols:cols,rows:rows,cell:cell,ox:ox,oy:oy};}};}catch(e){}
    }
    function move(dx,dy){
      interacted=true;face={x:dx,y:dy};lastMoveAt=window.performance?performance.now():Date.now();
      if(dead)return;
      var wn=dx===1?"e":dx===-1?"w":dy===1?"s":"n";
      if(walls[k2(player.x,player.y)][wn]){api.sfx("bounce");return;}
      var nx=player.x+dx,ny=player.y+dy;
      if(nx<0||ny<0||nx>=cols||ny>=rows)return;
      var ow=dx===1?"w":dx===-1?"e":dy===1?"n":"s";
      if(walls[k2(nx,ny)][ow]){api.sfx("bounce");return;}
      if(doorPos&&!doorOpen&&nx===doorPos.x&&ny===doorPos.y){
        if(!hasKey){api.msg("الباب الخشبي مقفل — خاصك المفتاح 🔑 الذهبي أولاً");api.sfx("hurt");return;}
        doorOpen=true;doorOpenAt=window.performance?performance.now():Date.now();burstAt(doorPos,18,["#ffe9a8","#e9bd58","#fff3c4"],80,1.0);api.addScore(30,"coin");api.msg("تحل الباب! كنز مراكش قريب 💎");
      }
      player.x=nx;player.y=ny;steps++;api.sfx("click");burstAt({x:nx,y:ny},3,["#c9a06a","#8a6a42","#e9bd58"],26,0.45);
      if(!hasKey&&nx===keyPos.x&&ny===keyPos.y){hasKey=true;burstAt(keyPos,16,["#ffe9a8","#e9bd58","#57d7ff"],70,0.9);api.addScore(25,"coin");api.msg("خديتي المفتاح الذهبي 🔑 دابا للباب الخشبي 🚪");}
      coins.forEach(function(g){if(!g.taken&&g.x===nx&&g.y===ny){g.taken=true;burstAt(g,8,["#ffe9a8","#e9bd58"],50,0.6);api.addScore(15,"coin");}});
      if(nx===chestPos.x&&ny===chestPos.y){
        if(doorOpen){dead=true;chestWinAt=window.performance?performance.now():Date.now();burstAt(chestPos,46,["#ffe9a8","#e9bd58","#ff5d8f","#57d7ff","#fff3c4"],150,1.6);api.addScore(Math.max(50,300-steps),"win");api.msg(theme.done);expose();api.levelComplete();}
        return;
      }
      if(guard&&guard.x===nx&&guard.y===ny)catchGuard();
      expose();
    }
    function catchGuard(){
      lives--;api.sfx("hurt");
      if(lives<=0){dead=true;api.gameOver();return;}
      api.msg("حارس المدينة شدّك 🛡️ بقاو "+lives+" ❤️ — رجعتي لباب المتاهة");
      player={x:0,y:0};pRender={x:0,y:0};guard=null;gRender=null;
      var tk=token;
      setTimeout(function(){if(!dead&&tk===token&&lvl>=2){guard=farthest(player,[player,keyPos,chestPos,doorPos],[chestPos,doorPos]);gRender=guard?{x:guard.x,y:guard.y}:null;}expose();},1500);
      expose();
    }
    function guardStep(){
      if(!guard||dead)return;
      var dist=bfs(guard,blockedDoor()),pk=k2(player.x,player.y);
      if(dist[pk]===undefined||dist[pk]>6){
        var opts=DIRS.filter(function(d){return !walls[k2(guard.x,guard.y)][d.w];});
        opts=opts.filter(function(d){var nx=guard.x+d.dx,ny=guard.y+d.dy;return !(doorPos&&!doorOpen&&nx===doorPos.x&&ny===doorPos.y);});
        if(opts.length){var d=opts[Math.floor(Math.random()*opts.length)];gFace={x:d.dx,y:d.dy};guard={x:guard.x+d.dx,y:guard.y+d.dy};}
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
      if(best){gFace={x:best.x-guard.x,y:best.y-guard.y};guard=best;}
      if(guard.x===player.x&&guard.y===player.y)catchGuard();
      expose();
    }
    function center(p){return{x:ox+p.x*cell+cell/2,y:oy+p.y*cell+cell/2};}
    function hash2(x,y){var v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v);}
    function burstAt(cellPt,n,colors,spread,dur){
      var pc=center(cellPt),now=window.performance?performance.now():Date.now();
      for(var i=0;i<n;i++){
        var a=Math.random()*6.2832,sp=(0.25+Math.random()*0.75)*(spread||70);
        particles.push({x:pc.x,y:pc.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-45,t0:now,dur:(dur||0.9)*(0.65+Math.random()*0.7),size:2+Math.random()*3.6,color:colors[i%colors.length],shape:i%3,rot:Math.random()*6.28,vr:(Math.random()-0.5)*11});
      }
    }
    function drawParticles(c){
      var now=window.performance?performance.now():Date.now(),keep=[];
      particles.forEach(function(p){
        var age=(now-p.t0)/1000;if(age<0||age>p.dur)return;keep.push(p);
        var k=age/p.dur,x=p.x+p.vx*age,y=p.y+p.vy*age+95*age*age;
        c.save();c.globalAlpha=Math.max(0,1-k);c.translate(x,y);c.rotate(p.rot+p.vr*age);c.fillStyle=p.color;
        if(p.shape===0){circle(c,0,0,p.size);c.fill();}
        else if(p.shape===1){c.beginPath();c.moveTo(0,-p.size*1.8);c.lineTo(p.size*0.55,0);c.lineTo(0,p.size*1.8);c.lineTo(-p.size*0.55,0);c.closePath();c.fill();}
        else{c.fillRect(-p.size,-p.size*0.6,p.size*2,p.size*1.2);}
        c.restore();
      });
      particles=keep;
    }
    function drawGoldKey(c,x,y,s,rot){
      c.save();c.translate(x,y);c.rotate(rot||0);
      c.strokeStyle="rgba(0,0,0,.35)";c.lineWidth=Math.max(2,s*0.10);c.lineCap="round";
      c.beginPath();c.arc(3-s*0.28,3,s*0.20,0,6.2832);c.stroke();
      c.beginPath();c.moveTo(3-s*0.09,3);c.lineTo(3+s*0.38,3);c.stroke();
      c.beginPath();c.moveTo(3+s*0.20,3);c.lineTo(3+s*0.20,3+s*0.17);c.moveTo(3+s*0.34,3);c.lineTo(3+s*0.34,3+s*0.14);c.stroke();
      c.strokeStyle="#e9bd58";
      c.beginPath();c.arc(-s*0.28,0,s*0.20,0,6.2832);c.stroke();
      c.beginPath();c.moveTo(-s*0.09,0);c.lineTo(s*0.38,0);c.stroke();
      c.beginPath();c.moveTo(s*0.20,0);c.lineTo(s*0.20,s*0.17);c.moveTo(s*0.34,0);c.lineTo(s*0.34,s*0.14);c.stroke();
      c.strokeStyle="rgba(255,246,200,.85)";c.lineWidth=Math.max(1,s*0.035);
      c.beginPath();c.arc(-s*0.28,-s*0.05,s*0.20,Math.PI*1.1,Math.PI*1.65);c.stroke();
      c.beginPath();c.moveTo(-s*0.06,-s*0.04);c.lineTo(s*0.30,-s*0.04);c.stroke();
      c.restore();
    }
    function drawSplashM(c,now,age){
      var prog=Math.min(1,age/1500);
      if(drawCover(c,MARR_IMG,400,500)){
        splashTitle(c,"كنوز مراكش",theme?theme.name:"");
        drawLoadBar(c,prog,"جاري التحميل...");
        c.fillStyle="#f0dcff";c.font="11px sans-serif";c.textAlign="center";c.fillText("المفتاح الذهبي ثم الباب ثم صندوق الكنز",200,478);
        return;
      }
      var rg=c.createRadialGradient(200,195,30,200,230,360);
      rg.addColorStop(0,"#5a1a6e");rg.addColorStop(0.45,"#2e0b42");rg.addColorStop(1,"#15061f");
      c.fillStyle=rg;c.fillRect(0,0,400,500);
      c.save();c.translate(200,205);c.fillStyle="rgba(255,196,64,.055)";
      for(var i=0;i<12;i++){var a=now/5000+i*Math.PI/6;c.beginPath();c.moveTo(0,0);c.arc(0,0,340,a,a+0.16);c.closePath();c.fill();}
      c.restore();
      for(var s2=0;s2<22;s2++){var sx2=hash2(s2,31)*400,sy2=hash2(s2,47)*500;c.fillStyle="rgba(255,233,168,"+(0.25+0.55*Math.abs(Math.sin(now/600+s2)))+")";circle(c,sx2,sy2,1.6);c.fill();}
      c.fillStyle="rgba(8,3,14,.92)";
      c.fillRect(0,438,400,62);
      [0,28,56,84,112,140,312,340,368].forEach(function(bx){c.fillRect(bx,418,20,28);});
      c.fillRect(176,398,48,52);c.beginPath();c.moveTo(170,398);c.lineTo(200,368);c.lineTo(230,398);c.closePath();c.fill();
      c.fillRect(196,378,8,20);
      c.textAlign="center";c.textBaseline="alphabetic";
      c.save();c.shadowColor="rgba(255,190,40,.75)";c.shadowBlur=26;c.shadowOffsetY=6;
      var tg=c.createLinearGradient(0,112,0,176);tg.addColorStop(0,"#fff6cf");tg.addColorStop(0.5,"#f3c54a");tg.addColorStop(1,"#b8862b");
      c.fillStyle=tg;c.font="900 46px sans-serif";c.fillText("كنوز مراكش",200,166);c.restore();
      c.fillStyle="#f0dcff";c.font="bold 13px sans-serif";c.fillText(theme?theme.name:"",200,192);
      c.fillStyle="rgba(0,0,0,.35)";c.beginPath();c.ellipse(200,352,150,17,0,0,6.2832);c.fill();
      drawArchDoor(c,104,300,76,106,false);
      var kp={x:200,y:262+Math.sin(now/350)*5};
      circle(c,kp.x,kp.y,42);c.fillStyle="rgba(255,200,60,.16)";c.fill();
      drawGoldKey(c,kp.x,kp.y,68,Math.sin(now/500)*0.22);
      drawChest(c,302,318,88);
      drawPlayer(c,200,330,76,false);
      c.fillStyle="#ffe9a8";c.font="bold 13px sans-serif";c.fillText("جاري التحميل...",200,408);
      rr(c,66,418,268,17,9);c.fillStyle="#12081c";c.fill();c.strokeStyle="rgba(233,189,88,.8)";c.lineWidth=1.5;c.stroke();
      if(prog>0){var lg=c.createLinearGradient(66,418,334,418);lg.addColorStop(0,"#57d7ff");lg.addColorStop(0.55,"#7ce7d8");lg.addColorStop(1,"#e9bd58");rr(c,69,421,Math.max(8,262*prog),11,6);c.fillStyle=lg;c.fill();}
      c.fillStyle="#e8d7ff";c.font="11px sans-serif";c.fillText("المفتاح الذهبي ثم الباب ثم صندوق الكنز",200,462);
      c.fillStyle="#ffd76a";c.font="bold 11px sans-serif";c.textAlign="right";c.fillText(Math.round(prog*100)+"%",200,476);c.textAlign="center";
    }

    function update(dt){
      animT+=dt;
      if(!dead&&timeLeft!=null){timeLeft-=dt;if(timeLeft<=0){timeLeft=0;dead=true;api.msg("سالا الوقت 🌙 الليل طاح على المدينة — جرّب مرة أخرى");expose();api.gameOver();return;}}
      var k=1-Math.exp(-13*dt);
      if(player&&pRender){var tpc=center(player);pRender.x+=(tpc.x-(ox+pRender.x*cell+cell/2))/cell*k;pRender.y+=(tpc.y-(oy+pRender.y*cell+cell/2))/cell*k;}
      if(guard&&gRender){var tgc=center(guard);gRender.x+=(tgc.x-(ox+gRender.x*cell+cell/2))/cell*k;gRender.y+=(tgc.y-(oy+gRender.y*cell+cell/2))/cell*k;}
      if(dead||!guard)return;
      guardT+=dt;
      var iv=Math.max(0.5,1.05-lvl*0.07);
      if(guardT>=iv){guardT=0;guardStep();}
    }
    function archPath(c,w,h){
      c.beginPath();c.moveTo(-w/2,h/2);c.lineTo(-w/2,-h/2+w/2);c.arc(0,-h/2+w/2,w/2,Math.PI,0);c.lineTo(w/2,h/2);c.closePath();
    }
    function drawArchDoor(c,x,y,w,h,open){
      var now=window.performance?performance.now():Date.now();
      var prog=open?(doorOpenAt?Math.max(0,Math.min(1,(now-doorOpenAt)/600)):1):0;
      c.save();c.translate(x,y);
      archPath(c,w*1.28,h*1.10);
      var sg=c.createLinearGradient(0,-h*0.6,0,h*0.55);sg.addColorStop(0,"#a87c52");sg.addColorStop(1,"#6e4f30");
      c.fillStyle=sg;c.fill();c.strokeStyle="#38260f";c.lineWidth=2;c.stroke();
      for(var i=0;i<9;i++){
        var a=Math.PI-(i+0.5)*Math.PI/9,rr2=w*0.62;
        c.save();c.translate(Math.cos(a)*rr2,-h/2+w/2-Math.sin(a)*rr2);
        c.rotate(-a+Math.PI/2);c.fillStyle=i%2?"#8a653c":"#b98a58";c.fillRect(-w*0.075,-h*0.055,w*0.15,h*0.11);c.strokeStyle="rgba(40,24,8,.6)";c.lineWidth=1;c.strokeRect(-w*0.075,-h*0.055,w*0.15,h*0.11);c.restore();
      }
      archPath(c,w*0.94,h*0.94);
      var dg=c.createLinearGradient(0,-h/2,0,h/2);dg.addColorStop(0,prog>0.05?"#3a2410":"#17100b");dg.addColorStop(1,"#120a06");
      c.fillStyle=dg;c.fill();
      if(prog>0){archPath(c,w*0.78,h*0.80);c.fillStyle="rgba(255,190,70,"+(0.20*prog)+")";c.fill();}
      c.save();c.translate(-w/2,0);c.scale(Math.max(0.12,1-prog*0.86),1);c.translate(w/2,0);
      archPath(c,w*0.94,h*0.94);c.clip();
      var plankCols=["#8a5a2b","#77501f","#96682f","#7d5525","#8a5a2b"];
      for(var p=0;p<5;p++){c.fillStyle=plankCols[p];c.fillRect(-w/2+p*w/5,-h/2,w/5,h);}
      var wg=c.createLinearGradient(-w/2,0,w/2,0);wg.addColorStop(0,"rgba(0,0,0,.30)");wg.addColorStop(0.35,"rgba(255,220,150,.10)");wg.addColorStop(1,"rgba(0,0,0,.35)");
      c.fillStyle=wg;c.fillRect(-w/2,-h/2,w,h);
      c.fillStyle="#2b2f36";
      c.fillRect(-w/2,-h*0.20,w,h*0.075);c.fillRect(-w/2,h*0.14,w,h*0.075);
      c.fillStyle="#e9bd58";
      [-0.38,-0.18,0.02,0.24,0.42].forEach(function(fx){circle(c,fx*w,-h*0.16,w*0.045);c.fill();circle(c,fx*w,h*0.18,w*0.045);c.fill();});
      c.strokeStyle="#ffe9a8";c.lineWidth=2;archPath(c,w*0.94,h*0.94);c.stroke();
      c.fillStyle="rgba(255,255,255,.16)";c.fillRect(-w*0.30,-h/2,w*0.10,h);
      c.restore();
      if(prog<0.85){
        var hx=w*0.28*(1-prog*0.86)-w*0.02;
        c.fillStyle="#e9bd58";circle(c,hx,0,w*0.085);c.fill();c.strokeStyle="#6e4f10";c.lineWidth=1.5;c.stroke();
        c.strokeStyle="#ffe9a8";c.lineWidth=2.5;c.beginPath();c.arc(hx+w*0.10,0,w*0.095,0,6.2832);c.stroke();
      }
      c.restore();
    }
    function drawChest(c,x,y,s){
      var now=window.performance?performance.now():Date.now();
      var prog=chestWinAt?Math.max(0,Math.min(1,(now-chestWinAt)/700)):0;
      var pulse=0.6+Math.sin(now/280)*0.25;
      c.save();c.translate(x,y);
      c.fillStyle="rgba(0,0,0,.38)";c.beginPath();c.ellipse(0,s*0.38,s*0.42,s*0.11,0,0,6.2832);c.fill();
      circle(c,0,-s*0.02,s*0.66);c.fillStyle="rgba(255,200,60,"+(0.13*pulse+0.10*prog)+")";c.fill();
      var bw=s*0.76,bx=-bw/2,by=-s*0.02,bh=s*0.38;
      if(prog>0){
        c.fillStyle="#3a2408";c.beginPath();c.ellipse(0,by,s*0.34,s*0.10,0,0,6.2832);c.fill();
        var coinCols=["#ffe9a8","#f3c54a","#e9bd58","#fff3c4"];
        for(var ci=0;ci<7;ci++){var cxp=-s*0.22+ci*s*0.075,cyp=by-s*0.025-Math.sin(ci*1.7)*s*0.028;circle(c,cxp,cyp,s*0.052);c.fillStyle=coinCols[ci%4];c.fill();c.strokeStyle="#8a6a10";c.lineWidth=1;c.stroke();}
      }
      rr(c,bx,by,bw,bh,5);
      var bg2=c.createLinearGradient(0,by,0,by+bh);bg2.addColorStop(0,"#9c6a28");bg2.addColorStop(1,"#6e4413");
      c.fillStyle=bg2;c.fill();c.strokeStyle="#4a2c0c";c.lineWidth=2;c.stroke();
      c.strokeStyle="rgba(40,22,4,.5)";c.lineWidth=1.5;
      for(var vp=1;vp<5;vp++){c.beginPath();c.moveTo(bx+vp*bw/5,by+3);c.lineTo(bx+vp*bw/5,by+bh-3);c.stroke();}
      c.save();c.translate(bx,by);c.rotate(-prog*1.85);
      rr(c,0,-s*0.30,bw,s*0.32,10);
      var lg=c.createLinearGradient(0,-s*0.30,0,s*0.02);lg.addColorStop(0,"#c99236");lg.addColorStop(0.6,"#a87428");lg.addColorStop(1,"#8a5a1e");
      c.fillStyle=lg;c.fill();c.strokeStyle="#5e3d12";c.lineWidth=2;c.stroke();
      c.fillStyle="rgba(255,240,190,.28)";c.fillRect(s*0.06,-s*0.27,bw*0.34,s*0.07);
      c.fillStyle="#e9bd58";c.fillRect(s*0.11,-s*0.30,s*0.075,s*0.32);c.fillRect(s*0.575,-s*0.30,s*0.075,s*0.32);
      c.restore();
      c.fillStyle="#e9bd58";c.fillRect(s*0.11,by,s*0.075,bh);c.fillRect(s*0.575,by,s*0.075,bh);
      rr(c,-s*0.10,by-s*0.13,s*0.20,s*0.28,4);
      var pg=c.createLinearGradient(0,by-s*0.13,0,by+s*0.15);pg.addColorStop(0,"#ffe9a8");pg.addColorStop(1,"#c99236");
      c.fillStyle=pg;c.fill();c.strokeStyle="#6e4f10";c.lineWidth=1.5;c.stroke();
      c.fillStyle="#241703";circle(c,0,by-s*0.035,s*0.045);c.fill();c.fillRect(-s*0.018,by-s*0.035,s*0.036,s*0.10);
      c.fillStyle="#e63946";circle(c,-s*0.24,by+s*0.16,s*0.045);c.fill();
      c.fillStyle="#17b3a6";circle(c,s*0.24,by+s*0.16,s*0.045);c.fill();
      if(prog>0.15){
        c.fillStyle="#fff3c4";
        for(var si=0;si<5;si++){var sxp=Math.sin(si*2.4+now/500)*s*0.30,syp=-s*0.22-Math.abs(Math.sin(now/420+si))*s*0.22,ss=s*0.07*(0.6+0.4*Math.sin(now/260+si*2));
          c.save();c.translate(sxp,syp);c.rotate(now/700+si);c.beginPath();c.moveTo(0,-ss);c.lineTo(ss*0.28,0);c.lineTo(0,ss);c.lineTo(-ss*0.28,0);c.closePath();c.fill();c.restore();}
      }
      c.restore();
    }
    function drawPlayer(c,x,y,s,moving){
      var now=window.performance?performance.now():Date.now();
      var bob=moving?Math.sin(now/75)*s*0.028:Math.sin(now/600)*s*0.008;
      var sway=moving?Math.sin(now/75)*s*0.045:0;
      var step=moving?Math.sin(now/75)*s*0.085:0;
      c.save();c.translate(x,y);
      c.fillStyle="rgba(0,0,0,.38)";c.beginPath();c.ellipse(0,s*0.37,s*0.30,s*0.10,0,0,6.2832);c.fill();
      c.fillStyle="#6b4423";
      c.save();c.translate(-s*0.13+step,s*0.34);c.rotate(0.15);c.fillRect(-s*0.09,-s*0.035,s*0.19,s*0.07);c.restore();
      c.save();c.translate(s*0.13-step,s*0.34);c.rotate(-0.15);c.fillRect(-s*0.09,-s*0.035,s*0.19,s*0.07);c.restore();
      c.translate(0,bob);
      c.beginPath();c.moveTo(-s*0.17,-s*0.10);c.lineTo(-s*0.31,s*0.34);c.lineTo(s*0.31,s*0.34);c.lineTo(s*0.17,-s*0.10);c.closePath();
      var rg2=c.createLinearGradient(-s*0.3,0,s*0.3,0);rg2.addColorStop(0,"#0d8577");rg2.addColorStop(0.5,"#17c3b2");rg2.addColorStop(1,"#0a6e64");
      c.fillStyle=rg2;c.fill();c.strokeStyle="#073f39";c.lineWidth=1.6;c.stroke();
      c.strokeStyle="rgba(255,255,255,.35)";c.lineWidth=1.4;c.beginPath();c.moveTo(-s*0.13,-s*0.08);c.lineTo(-s*0.24,s*0.30);c.stroke();
      c.strokeStyle="#17b3a6";c.lineWidth=s*0.115;c.lineCap="round";
      c.beginPath();c.moveTo(-s*0.17,-s*0.04);c.lineTo(-s*0.27+sway,s*0.14);c.stroke();
      c.beginPath();c.moveTo(s*0.17,-s*0.04);c.lineTo(s*0.26+(face?face.x*s*0.10:0)+sway,s*0.14);c.stroke();
      c.fillStyle="#f2c79b";
      circle(c,-s*0.27+sway,s*0.16,s*0.055);c.fill();circle(c,s*0.27+(face?face.x*s*0.10:0)+sway,s*0.16,s*0.055);c.fill();
      c.fillStyle="#e9bd58";c.fillRect(-s*0.19,s*0.07,s*0.38,s*0.07);
      c.fillStyle="rgba(0,0,0,.22)";c.fillRect(-s*0.19,s*0.12,s*0.38,s*0.025);
      var hg=c.createRadialGradient(-s*0.06,-s*0.26,s*0.03,0,-s*0.20,s*0.24);hg.addColorStop(0,"#ffd9ae");hg.addColorStop(1,"#e0aa72");
      circle(c,0,-s*0.20,s*0.175);c.fillStyle=hg;c.fill();c.strokeStyle="#a9743f";c.lineWidth=1.2;c.stroke();
      c.beginPath();c.moveTo(-s*0.105,-s*0.27);c.lineTo(-s*0.085,-s*0.43);c.lineTo(s*0.085,-s*0.43);c.lineTo(s*0.105,-s*0.27);c.closePath();
      c.fillStyle="#c0392b";c.fill();c.strokeStyle="#7d1f16";c.lineWidth=1.2;c.stroke();
      c.strokeStyle="#e9bd58";c.lineWidth=1.8;c.beginPath();c.moveTo(s*0.07,-s*0.42);c.quadraticCurveTo(s*0.16+sway*1.6,-s*0.34,s*0.13+sway*2.0,-s*0.24);c.stroke();
      circle(c,s*0.13+sway*2.0,-s*0.22,s*0.035);c.fillStyle="#e9bd58";c.fill();
      var ex=(face?face.x*s*0.035:0);
      c.fillStyle="#1d1220";circle(c,-s*0.062+ex,-s*0.20,Math.max(1.2,s*0.030));c.fill();circle(c,s*0.062+ex,-s*0.20,Math.max(1.2,s*0.030));c.fill();
      c.strokeStyle="#7a4a2a";c.lineWidth=1.4;c.beginPath();c.arc(ex,-s*0.175,s*0.055,0.25,Math.PI-0.25);c.stroke();
      if(hasKey)drawGoldKey(c,s*0.33+sway,s*0.22,s*0.36,Math.sin(now/300)*0.25);
      c.restore();
    }
    function drawGuard(c,x,y,s,moving){
      var now=window.performance?performance.now():Date.now();
      var bob=moving?Math.sin(now/85)*s*0.026:Math.sin(now/650)*s*0.007;
      var sway=moving?Math.sin(now/85)*s*0.04:0;
      var step=moving?Math.sin(now/85)*s*0.08:0;
      c.save();c.translate(x,y);
      c.fillStyle="rgba(0,0,0,.40)";c.beginPath();c.ellipse(0,s*0.37,s*0.31,s*0.10,0,0,6.2832);c.fill();
      c.fillStyle="#1c1e24";
      c.save();c.translate(-s*0.13+step,s*0.34);c.rotate(0.15);c.fillRect(-s*0.09,-s*0.035,s*0.19,s*0.07);c.restore();
      c.save();c.translate(s*0.13-step,s*0.34);c.rotate(-0.15);c.fillRect(-s*0.09,-s*0.035,s*0.19,s*0.07);c.restore();
      c.translate(0,bob);
      var dir=gFace&&gFace.x<0?-1:1;
      c.beginPath();c.moveTo(-s*0.30,-s*0.06);c.lineTo(-s*0.40,s*0.34+sway);c.lineTo(-s*0.14,s*0.34);c.lineTo(-s*0.13,-s*0.08);c.closePath();
      c.fillStyle="#7a1f2b";c.fill();
      c.beginPath();c.moveTo(s*0.30,-s*0.06);c.lineTo(s*0.40,s*0.34-sway);c.lineTo(s*0.14,s*0.34);c.lineTo(s*0.13,-s*0.08);c.closePath();c.fill();
      rr(c,-s*0.24,-s*0.08,s*0.48,s*0.42,6);
      var ag=c.createLinearGradient(-s*0.24,0,s*0.24,0);ag.addColorStop(0,"#2c3038");ag.addColorStop(0.45,"#5d646f");ag.addColorStop(1,"#262a31");
      c.fillStyle=ag;c.fill();c.strokeStyle="#12141a";c.lineWidth=1.6;c.stroke();
      c.strokeStyle="rgba(255,255,255,.28)";c.lineWidth=1.3;c.beginPath();c.moveTo(-s*0.16,-s*0.04);c.lineTo(-s*0.17,s*0.28);c.stroke();
      circle(c,-s*0.24,-s*0.05,s*0.10);c.fillStyle="#6b7280";c.fill();c.strokeStyle="#1a1d22";c.stroke();
      circle(c,s*0.24,-s*0.05,s*0.10);c.fillStyle="#6b7280";c.fill();c.stroke();
      circle(c,0,s*0.10,s*0.085);c.fillStyle="#e9bd58";c.fill();
      circle(c,s*0.028,s*0.085,s*0.068);c.fillStyle="#454b55";c.fill();
      var shx=-dir*s*0.31,shy=s*0.13+sway;
      circle(c,shx,shy,s*0.20);var shg=c.createRadialGradient(shx-s*0.06,shy-s*0.07,s*0.03,shx,shy,s*0.21);shg.addColorStop(0,"#2fd8c8");shg.addColorStop(1,"#0b6e64");c.fillStyle=shg;c.fill();c.strokeStyle="#e9bd58";c.lineWidth=2.5;c.stroke();
      circle(c,shx+s*0.05,shy-s*0.02,s*0.13);c.fillStyle="#c99236";c.fill();
      circle(c,shx+s*0.09,shy-s*0.02,s*0.105);c.fillStyle="#12857a";c.fill();
      var hdx=dir*s*0.30,hdy=s*0.12-sway;
      c.strokeStyle="#3c3f47";c.lineWidth=s*0.10;c.lineCap="round";c.beginPath();c.moveTo(dir*s*0.20,-s*0.02);c.lineTo(hdx,hdy);c.stroke();
      c.save();c.translate(hdx,hdy);c.rotate(dir>0?0.5:Math.PI-0.5);
      c.beginPath();c.moveTo(0,-s*0.05);c.lineTo(s*0.34,0);c.lineTo(0,s*0.05);c.closePath();
      var blg=c.createLinearGradient(0,-s*0.05,s*0.34,0);blg.addColorStop(0,"#cfd6de");blg.addColorStop(1,"#8b95a1");c.fillStyle=blg;c.fill();
      c.fillStyle="#e9bd58";c.fillRect(-s*0.03,-s*0.07,s*0.045,s*0.14);c.restore();
      var hg2=c.createRadialGradient(-s*0.05,-s*0.27,s*0.03,0,-s*0.20,s*0.23);hg2.addColorStop(0,"#eec08d");hg2.addColorStop(1,"#c98d54");
      circle(c,0,-s*0.20,s*0.17);c.fillStyle=hg2;c.fill();c.strokeStyle="#8a5a2e";c.lineWidth=1.2;c.stroke();
      c.beginPath();c.arc(0,-s*0.23,s*0.185,Math.PI,0);c.closePath();
      var hlg=c.createLinearGradient(0,-s*0.42,0,-s*0.20);hlg.addColorStop(0,"#8b95a1");hlg.addColorStop(1,"#3a4048");c.fillStyle=hlg;c.fill();c.strokeStyle="#16191e";c.stroke();
      c.fillRect(-s*0.022,-s*0.26,s*0.044,s*0.11);
      circle(c,dir*s*0.045,-s*0.33,s*0.038);c.fillStyle="#e9bd58";c.fill();
      c.strokeStyle="#1d1220";c.lineWidth=1.6;
      c.beginPath();c.moveTo(-s*0.10,-s*0.235);c.lineTo(-s*0.03,-s*0.205);c.moveTo(s*0.10,-s*0.235);c.lineTo(s*0.03,-s*0.205);c.stroke();
      c.fillStyle="#ff3b30";circle(c,-s*0.06,-s*0.185,s*0.032);c.fill();circle(c,s*0.06,-s*0.185,s*0.032);c.fill();
      c.strokeStyle="#5e3a1e";c.lineWidth=1.4;c.beginPath();c.arc(0,-s*0.145,s*0.055,Math.PI+0.4,2*Math.PI-0.4);c.stroke();
      c.restore();
    }
    function draw(c){
      var now=window.performance?performance.now():Date.now();
      if(splashAt&&!interacted&&!dead&&now-splashAt<1900){drawSplashM(c,now,now-splashAt);return;}
      pal=pal||THEMES[0].pal;
      var g=c.createLinearGradient(0,0,0,500);
      g.addColorStop(0,pal.sky0);g.addColorStop(0.45,pal.sky1);g.addColorStop(1,pal.sky2);
      c.fillStyle=g;c.fillRect(0,0,400,500);
      for(var st=0;st<26;st++){
        c.fillStyle="rgba(255,233,168,"+(0.20+0.55*Math.abs(Math.sin(now/700+st*1.3)))+")";
        circle(c,hash2(st,7)*400,hash2(st,13)*150,1.35);c.fill();
      }
      c.save();c.translate(350,52);
      circle(c,0,0,15);c.fillStyle="#f6d67c";c.fill();
      circle(c,6,-3,13);c.fillStyle="#301740";c.fill();c.restore();
      c.fillStyle="rgba(9,4,16,.88)";
      for(var bx2=0;bx2<12;bx2++){
        var bw2=34,bh2=16+hash2(bx2,21)*22,bx22=bx2*bw2-4;
        c.fillRect(bx22,oy-4-bh2,bw2-5,bh2);
        c.fillRect(bx22+3,oy-10-bh2,7,6);c.fillRect(bx22+15,oy-10-bh2,7,6);c.fillRect(bx22+24,oy-10-bh2,6,6);
      }
      c.fillRect(326,oy-58,24,58);c.fillRect(330,oy-64,16,7);c.beginPath();c.moveTo(324,oy-64);c.lineTo(338,oy-80);c.lineTo(352,oy-64);c.closePath();c.fill();
      c.strokeStyle="#f6d67c";c.lineWidth=1.6;c.beginPath();c.arc(338,oy-84,5,0.6,5.2);c.stroke();
      c.fillStyle="#ffe9a8";c.font="bold 15px sans-serif";c.textAlign="center";c.textBaseline="alphabetic";
      c.fillText("🏛️ "+theme.name,200,27);
      c.fillStyle="#d9c6ec";c.font="11px sans-serif";
      c.fillText("🔑 المفتاح · 🚪 الباب · 💎 كنز مراكش",200,45);
      var px0=ox-10,py0=oy-10,pw2=cols*cell+20,ph2=rows*cell+20;
      rr(c,px0+3,py0+6,pw2,ph2,14);c.fillStyle="rgba(0,0,0,.45)";c.fill();
      rr(c,px0,py0,pw2,ph2,14);
      var pg3=c.createLinearGradient(0,py0,0,py0+ph2);pg3.addColorStop(0,"#3b2536");pg3.addColorStop(1,"#221527");
      c.fillStyle=pg3;c.fill();c.strokeStyle="rgba(233,189,88,.45)";c.lineWidth=1.6;c.stroke();
      for(var y=0;y<rows;y++)for(var x=0;x<cols;x++){
        var X=ox+x*cell,Y=oy+y*cell;
        c.fillStyle=(x===0&&y===0)?"#4a3358":((x+y)%2?pal.floorA:pal.floorB);
        c.fillRect(X,Y,cell,cell);
        c.fillStyle="rgba(255,255,255,.045)";c.fillRect(X,Y,cell,2);
        c.fillStyle="rgba(0,0,0,.16)";c.fillRect(X,Y+cell-2,cell,2);
        for(var sp2=0;sp2<2;sp2++){
          c.fillStyle=hash2(x*3+sp2,y*5)%2?"rgba(255,220,150,.13)":"rgba(0,0,0,.18)";
          circle(c,X+4+hash2(x+sp2*9,y*2)*(cell-8),Y+4+hash2(x*4,y+sp2*7)*(cell-8),1.2);c.fill();
        }
      }
      coins.forEach(function(gm){if(gm.taken)return;var p=center(gm);
        var spin2=0.30+0.70*Math.abs(Math.sin(now/340+gm.x*1.7+gm.y));
        c.fillStyle="rgba(255,200,60,"+(0.14+0.10*Math.sin(now/300+gm.x))+")";
        circle(c,p.x,p.y,cell*0.24);c.fill();
        c.save();c.translate(p.x,p.y);c.scale(spin2,1);
        circle(c,0,0,cell*0.17);var cg=c.createRadialGradient(-cell*0.05,-cell*0.06,2,0,0,cell*0.18);cg.addColorStop(0,"#fff3c4");cg.addColorStop(0.6,"#e9bd58");cg.addColorStop(1,"#b8862b");c.fillStyle=cg;c.fill();c.strokeStyle="#8a6a10";c.lineWidth=1.5;c.stroke();
        c.rotate(0.785);c.fillStyle="rgba(138,106,16,.85)";var ss=cell*0.09;c.fillRect(-ss/2,-ss/2,ss,ss);c.restore();});
      (lanterns||[]).forEach(function(ln){
        var lp=center(ln),fl=0.75+0.25*Math.sin(now/240+ln.ph);
        var lg2=c.createRadialGradient(lp.x,lp.y,2,lp.x,lp.y,cell*0.52);
        lg2.addColorStop(0,"rgba(255,190,80,"+(0.30*fl)+")");lg2.addColorStop(1,"rgba(255,190,80,0)");
        c.fillStyle=lg2;circle(c,lp.x,lp.y,cell*0.52);c.fill();
        c.strokeStyle="#3a2410";c.lineWidth=1.6;c.beginPath();c.moveTo(lp.x,lp.y-cell*0.34);c.lineTo(lp.x,lp.y-cell*0.18);c.stroke();
        rr(c,lp.x-cell*0.11,lp.y-cell*0.18,cell*0.22,cell*0.30,4);
        var ltg=c.createLinearGradient(lp.x-cell*0.11,lp.y,lp.x+cell*0.11,lp.y);
        ltg.addColorStop(0,"#8a5a10");ltg.addColorStop(0.5,"#ffe9a8");ltg.addColorStop(1,"#8a5a10");
        c.fillStyle=ltg;c.fill();c.strokeStyle="#5e3d12";c.lineWidth=1.2;c.stroke();
        c.strokeStyle="rgba(60,30,5,.7)";c.lineWidth=1;
        c.beginPath();c.moveTo(lp.x-cell*0.11,lp.y-cell*0.03);c.lineTo(lp.x+cell*0.11,lp.y-cell*0.03);c.moveTo(lp.x,lp.y-cell*0.18);c.lineTo(lp.x,lp.y+cell*0.12);c.stroke();
        circle(c,lp.x,lp.y-cell*0.02,cell*0.045);c.fillStyle="#fff3c4";c.fill();
      });
      var tp=center(chestPos);drawChest(c,tp.x,tp.y,cell);
      if(doorPos){var dp=center(doorPos);drawArchDoor(c,dp.x,dp.y,cell*0.66,cell*0.84,doorOpen);}
      if(!hasKey){var kp=center(keyPos),kby=Math.sin(now/320)*cell*0.05;
        c.save();c.translate(kp.x,kp.y+kby);c.rotate(now/900);c.setLineDash([4,5]);c.strokeStyle="rgba(255,217,106,.85)";c.lineWidth=1.6;c.beginPath();c.arc(0,0,cell*0.34,0,6.2832);c.stroke();c.setLineDash([]);c.restore();
        drawGoldKey(c,kp.x,kp.y+kby,cell*0.74,Math.sin(now/420)*0.24);}
      function wallPass(off,style,lw){
        c.strokeStyle=style;c.lineWidth=lw;c.lineCap="round";c.beginPath();
        for(var yy=0;yy<rows;yy++)for(var xx=0;xx<cols;xx++){
          var w=walls[k2(xx,yy)],X=ox+xx*cell,Y=oy+yy*cell;
          if(w.n){c.moveTo(X+off,Y+2+off);c.lineTo(X+cell+off,Y+2+off);}
          if(w.s){c.moveTo(X+off,Y+cell-2+off);c.lineTo(X+cell+off,Y+cell-2+off);}
          if(w.w){c.moveTo(X+2+off,Y+off);c.lineTo(X+2+off,Y+cell+off);}
          if(w.e){c.moveTo(X+cell-2+off,Y+off);c.lineTo(X+cell-2+off,Y+cell+off);}
        }
        c.stroke();
      }
      wallPass(3,"rgba(0,0,0,.42)",Math.max(3,cell*0.15));
      var wg2=c.createLinearGradient(0,oy,0,oy+rows*cell);wg2.addColorStop(0,pal.wall0);wg2.addColorStop(1,pal.wall1);
      wallPass(0,wg2,Math.max(3,cell*0.13));
      wallPass(-1.6,"rgba(240,199,120,.75)",Math.max(1.2,cell*0.045));
      c.fillStyle="rgba(50,28,8,.65)";
      for(var yy2=0;yy2<=rows;yy2++)for(var xx2=0;xx2<=cols;xx2++){circle(c,ox+xx2*cell,oy+yy2*cell,Math.max(1.1,cell*0.035));c.fill();}
      var ppT=center(player),ppR=pRender?{x:ox+pRender.x*cell+cell/2,y:oy+pRender.y*cell+cell/2}:ppT;
      var movingP=Math.abs(ppR.x-ppT.x)+Math.abs(ppR.y-ppT.y)>2;
      if(guard){var ggT=center(guard),ggR=gRender?{x:ox+gRender.x*cell+cell/2,y:oy+gRender.y*cell+cell/2}:ggT;
        drawGuard(c,ggR.x,ggR.y,cell,Math.abs(ggR.x-ggT.x)+Math.abs(ggR.y-ggT.y)>2);}
      drawPlayer(c,ppR.x,ppR.y,cell,movingP);
      drawParticles(c);
      /* الدليل عمي الطيب: ميدالية فوق يسار + تلميح ملي اللاعب كيوقف */
      circle(c,30,34,20);c.fillStyle="#1d1026";c.fill();c.strokeStyle="#e9bd58";c.lineWidth=2;c.stroke();
      circle(c,30,36,10);c.fillStyle="#f2c79b";c.fill();
      c.beginPath();c.moveTo(21,32);c.lineTo(23,22);c.lineTo(37,22);c.lineTo(39,32);c.closePath();c.fillStyle="#c0392b";c.fill();
      c.fillStyle="#17b3a6";c.beginPath();c.moveTo(20,44);c.quadraticCurveTo(30,38,40,44);c.lineTo(40,52);c.lineTo(20,52);c.closePath();c.fill();
      c.fillStyle="#1d1220";circle(c,26,36,1.4);c.fill();circle(c,34,36,1.4);c.fill();
      c.strokeStyle="#7a4a2a";c.lineWidth=1.2;c.beginPath();c.arc(30,39,4,0.3,Math.PI-0.3);c.stroke();
      c.fillStyle="#ffe9a8";c.font="bold 8px sans-serif";c.textAlign="center";c.fillText("عمي الطيب",30,64);
      if(lastMoveAt&&now-(window.performance?performance.now()-0:0)>=0&& (window.performance?performance.now():Date.now())-lastMoveAt>3800&&!dead){
        var hint=!hasKey?"المفتاح الذهبي بعيد.. تبع الممرات المفتوحة 🔑":(!doorOpen?"عندك المفتاح! رجع للباب الخشبي 🚪":"الكنز ورا الباب.. بشوية بشوية 💎");
        c.save();c.beginPath();c.moveTo(48,66);c.lineTo(58,72);c.lineTo(48,80);c.closePath();c.fillStyle="rgba(255,248,225,.96)";c.fill();c.restore();
        rr(c,56,56,268,30,10);c.fillStyle="rgba(255,248,225,.96)";c.fill();c.strokeStyle="#c99236";c.lineWidth=1.2;c.stroke();
        c.fillStyle="#33200a";c.font="bold 11px sans-serif";c.textAlign="left";c.fillText(hint,66,75);
      }
      var vg=c.createRadialGradient(200,250,180,200,250,360);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.30)");
      c.fillStyle=vg;c.fillRect(0,0,400,500);
      rr(c,10,456,252,30,15);c.fillStyle="rgba(10,4,18,.62)";c.fill();c.strokeStyle="rgba(233,189,88,.4)";c.lineWidth=1;c.stroke();
      c.fillStyle="#fff7ef";c.font="bold 12px sans-serif";c.textAlign="left";
      var tlS=Math.max(0,Math.ceil(timeLeft||0)),tTxt="⏳ "+Math.floor(tlS/60)+":"+("0"+(tlS%60)).slice(-2);
      c.fillText((hasKey?"🔑 عندك المفتاح":"🔑 جيب المفتاح")+" · "+tTxt,20,476);
      c.setLineDash([]);
    }
    var touchFrom=null;
    return{
      reset:reset,update:update,draw:draw,
      pointer:function(x,y,ph){
        if(ph==="down"){interacted=true;touchFrom={x:x,y:y};}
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
      hud:function(){var tlS2=Math.max(0,Math.ceil(timeLeft||0));return "❤️".repeat(Math.max(0,lives))+" · "+(hasKey?"🔑 عندك":"🔑 بلا مفتاح")+" · خطوات "+steps+" · ⏳ "+Math.floor(tlS2/60)+":"+("0"+(tlS2%60)).slice(-2);},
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
    function zhash(x,y){var v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v);}
    var n,cell,ox,oy,board,target,sel,moves,movesLimit,lvl,dead,correct,animT,nc,mini,miniOx,miniOy;
    var splashAt,interacted,swapAt,swapA,swapB,winAt;
    function drawSplashZ(c,now,age){
      var prog=Math.min(1,age/1500);
      if(drawCover(c,ZEL_IMG,400,500)){
        splashTitle(c,"تحدي الزليج","فن النجمة الثمانية المغربي");
        drawLoadBar(c,prog,"جاري التحميل...");
        c.fillStyle="#cfe8ff";c.font="11px sans-serif";c.textAlign="center";c.fillText("طابق اللوحة الكبيرة مع النموذج الصغير",200,478);
        return;
      }
      var rg=c.createRadialGradient(200,190,30,200,230,360);
      rg.addColorStop(0,"#14555a");rg.addColorStop(0.5,"#1b1030");rg.addColorStop(1,"#0b0716");
      c.fillStyle=rg;c.fillRect(0,0,400,500);
      c.save();c.translate(200,205);c.fillStyle="rgba(255,196,64,.05)";
      for(var i=0;i<12;i++){var a=now/5000+i*Math.PI/6;c.beginPath();c.moveTo(0,0);c.arc(0,0,340,a,a+0.16);c.closePath();c.fill();}
      c.restore();
      for(var s2=0;s2<20;s2++){var sx2=zhash(s2,31)*400,sy2=zhash(s2,47)*500;c.fillStyle="rgba(140,240,230,"+(0.20+0.5*Math.abs(Math.sin(now/600+s2)))+")";circle(c,sx2,sy2,1.6);c.fill();}
      c.textAlign="center";c.textBaseline="alphabetic";
      c.save();c.shadowColor="rgba(255,190,40,.7)";c.shadowBlur=24;c.shadowOffsetY=6;
      var tg=c.createLinearGradient(0,108,0,168);tg.addColorStop(0,"#fff6cf");tg.addColorStop(0.5,"#f3c54a");tg.addColorStop(1,"#0e7c7b");
      c.fillStyle=tg;c.font="900 44px sans-serif";c.fillText("تحدي الزليج",200,160);c.restore();
      c.fillStyle="#cfe8ff";c.font="bold 13px sans-serif";c.fillText("فن النجمة الثمانية المغربي",200,186);
      var TS=46,GAP=8,X0=200-(3*TS+2*GAP)/2,Y0=212;
      rr(c,X0-10,Y0-10,3*TS+2*GAP+20,3*TS+2*GAP+20,14);c.fillStyle="#120d18";c.fill();c.strokeStyle="#e9bd58";c.lineWidth=2;c.stroke();
      for(var yy=0;yy<3;yy++)for(var xx=0;xx<3;xx++){
        var idx=(yy*3+xx)%ZTYPES.length,T=ZTYPES[idx],X=X0+xx*(TS+GAP),Y=Y0+yy*(TS+GAP);
        rr(c,X,Y,TS,TS,8);
        var tg2=c.createLinearGradient(X,Y,X+TS,Y+TS);tg2.addColorStop(0,T.bg);tg2.addColorStop(1,T.bg);
        c.fillStyle=tg2;c.fill();
        c.fillStyle="rgba(255,255,255,.14)";c.fillRect(X+2,Y+2,TS-4,TS*0.32);
        motif(c,T.shape,X+TS/2,Y+TS/2,TS*0.29,T.fg);
        rr(c,X,Y,TS,TS,8);c.strokeStyle="rgba(255,255,255,.28)";c.lineWidth=1.2;c.stroke();
      }
      c.fillStyle="#ffe9a8";c.font="bold 13px sans-serif";c.fillText("جاري التحميل...",200,408);
      rr(c,66,418,268,17,9);c.fillStyle="#0b1420";c.fill();c.strokeStyle="rgba(233,189,88,.8)";c.lineWidth=1.5;c.stroke();
      if(prog>0){var lg=c.createLinearGradient(66,418,334,418);lg.addColorStop(0,"#57d7ff");lg.addColorStop(0.55,"#7ce7d8");lg.addColorStop(1,"#e9bd58");rr(c,69,421,Math.max(8,262*prog),11,6);c.fillStyle=lg;c.fill();}
      c.fillStyle="#cfe8ff";c.font="11px sans-serif";c.fillText("طابق اللوحة الكبيرة مع النموذج الصغير",200,462);
      c.fillStyle="#ffd76a";c.font="bold 11px sans-serif";c.textAlign="right";c.fillText(Math.round(prog*100)+"%",200,476);c.textAlign="center";
    }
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
      lvl=level;dead=false;sel=null;animT=0;splashAt=window.performance?performance.now():Date.now();interacted=false;swapAt=0;swapA=-1;swapB=-1;winAt=0;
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
      var headerH=miniOy+n*mini+42;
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
      swapA=a;swapB=b;swapAt=window.performance?performance.now():Date.now();
      var t=board[a];board[a]=board[b];board[b]=t;
      moves--;api.sfx("click");
      var nc2=countCorrect(),delta=nc2-correct;correct=nc2;
      if(delta>0)api.addScore(delta*20,"coin");
      if(correct===n*n){
        dead=true;winAt=window.performance?performance.now():Date.now();api.addScore(100+Math.max(0,moves)*5,"win");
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
    function motifPath(c,shape,x,y,r){
      var i,a;
      if(shape==="star8"){
        c.beginPath();
        for(i=0;i<16;i++){a=-Math.PI/2+i*Math.PI/8;var rad=i%2?r*0.48:r;var px=x+Math.cos(a)*rad,py=y+Math.sin(a)*rad;if(i===0)c.moveTo(px,py);else c.lineTo(px,py);}
        c.closePath();
      }else if(shape==="diamond"){
        c.beginPath();c.moveTo(x,y-r*0.85);c.lineTo(x+r*0.62,y);c.lineTo(x,y+r*0.85);c.lineTo(x-r*0.62,y);c.closePath();
      }else if(shape==="cross"){
        c.beginPath();
        c.rect(x-r*0.72,y-r*0.26,r*1.44,r*0.52);c.rect(x-r*0.26,y-r*0.72,r*0.52,r*1.44);
      }else if(shape==="four"){
        c.beginPath();
        for(i=0;i<8;i++){a=-Math.PI/2+i*Math.PI/4;var rad2=i%2?r*0.24:r*0.9;var px2=x+Math.cos(a)*rad2,py2=y+Math.sin(a)*rad2;if(i===0)c.moveTo(px2,py2);else c.lineTo(px2,py2);}
        c.closePath();
      }else{
        c.beginPath();
        for(i=0;i<6;i++){a=Math.PI/6+i*Math.PI/3;var px3=x+Math.cos(a)*r*0.8,py3=y+Math.sin(a)*r*0.8;if(i===0)c.moveTo(px3,py3);else c.lineTo(px3,py3);}
        c.closePath();
      }
    }
    function motif(c,shape,x,y,r,fg){
      var hex=(shape==="hex");
      c.save();c.translate(2,3);motifPath(c,shape,x,y,r);
      if(hex){c.strokeStyle="rgba(0,0,0,.28)";c.lineWidth=Math.max(2,r*0.16);c.stroke();}
      else{c.fillStyle="rgba(0,0,0,.28)";c.fill();}
      c.restore();
      motifPath(c,shape,x,y,r);
      if(hex){c.strokeStyle=fg;c.lineWidth=Math.max(2,r*0.16);c.stroke();circle(c,x,y,r*0.16);c.fillStyle=fg;c.fill();}
      else{c.fillStyle=fg;c.fill();if(shape==="diamond"||shape==="cross"){circle(c,x,y,r*0.16);c.fill();}}
      c.save();c.translate(x,-r*0.14);c.scale(0.58,0.58);c.translate(-x,r*0.14);motifPath(c,shape,x,y,r);
      if(hex){c.strokeStyle="rgba(255,255,255,.35)";c.lineWidth=Math.max(1.5,r*0.16);c.stroke();}
      else{c.fillStyle="rgba(255,255,255,.28)";c.fill();}
      c.restore();
      /* تفصيلة داخلية أصغر + جوهرة مركزية ذهبية (للعبة الكبيرة كتزيد العمق) */
      if(r>7){
        motifPath(c,shape,x,y,r*0.48);
        c.strokeStyle=(shape==="hex")?"rgba(255,255,255,.55)":"rgba(20,10,20,.45)";
        c.lineWidth=Math.max(0.9,r*0.07);c.stroke();
        var gemR=Math.max(1.8,r*0.13);
        var gg4=c.createRadialGradient(x-gemR*0.35,y-gemR*0.35,0.5,x,y,gemR);
        gg4.addColorStop(0,"#fff3c4");gg4.addColorStop(0.55,"#f3c54a");gg4.addColorStop(1,"#b8862b");
        circle(c,x,y,gemR);c.fillStyle=gg4;c.fill();c.strokeStyle="rgba(90,50,5,.8)";c.lineWidth=0.9;c.stroke();
      }
    }
    function draw(c){
      var now=window.performance?performance.now():Date.now();
      if(splashAt&&!interacted&&!dead&&now-splashAt<1900){drawSplashZ(c,now,now-splashAt);return;}
      var g=c.createLinearGradient(0,0,0,500);g.addColorStop(0,"#17323a");g.addColorStop(0.5,"#101c26");g.addColorStop(1,"#0a1016");
      c.fillStyle=g;c.fillRect(0,0,400,500);
      c.strokeStyle="rgba(233,189,88,.055)";c.lineWidth=2;
      for(var gx2=20;gx2<400;gx2+=72)for(var gy2=34;gy2<500;gy2+=72){motifPath(c,"star8",gx2+(gy2%144?18:0),gy2,24);c.stroke();}
      c.fillStyle="#f3c54a";c.font="900 16px sans-serif";c.textAlign="center";c.textBaseline="alphabetic";
      c.fillText("✦ تحدي الزليج ✦",200,24);
      c.fillStyle="#cbb8d8";c.font="11px sans-serif";
      c.fillText("طابق اللوحة مع النموذج",200,42);
      rr(c,miniOx-6,miniOy-6,n*mini+12,n*mini+12,7);c.fillStyle="#120d18";c.fill();c.strokeStyle="rgba(233,189,88,.85)";c.lineWidth=2;c.stroke();
      rr(c,miniOx-2,miniOy-2,n*mini+4,n*mini+4,5);c.strokeStyle="rgba(20,180,170,.5)";c.lineWidth=1;c.stroke();
      for(var ty=0;ty<n;ty++)for(var tx=0;tx<n;tx++){
        var tt=target[ty*n+tx],T0=ZTYPES[tt],MX=miniOx+tx*mini,MY=miniOy+ty*mini;
        c.fillStyle=T0.bg;c.fillRect(MX,MY,mini-1,mini-1);
        c.fillStyle="rgba(255,255,255,.16)";c.fillRect(MX,MY,mini-1,Math.max(2,mini*0.3));
        motif(c,T0.shape,MX+mini/2,MY+mini/2,mini*0.30,T0.fg);
      }
      c.fillStyle="#cbb8d8";c.font="10px sans-serif";
      c.fillText("النموذج",200,miniOy+n*mini+15);
      var progZ=n*n?correct/(n*n):0, barY=miniOy+n*mini+19;
      rr(c,72,barY,220,8,4);c.fillStyle="rgba(10,6,16,.85)";c.fill();c.strokeStyle="rgba(233,189,88,.45)";c.lineWidth=1;c.stroke();
      if(progZ>0){rr(c,74,barY+2,Math.max(6,216*progZ),4,2);var pgz=c.createLinearGradient(72,0,292,0);pgz.addColorStop(0,"#14b4aa");pgz.addColorStop(0.6,"#e9bd58");pgz.addColorStop(1,"#ffd76a");c.fillStyle=pgz;c.fill();}
      c.fillStyle="#ffd76a";c.font="bold 10px sans-serif";c.textAlign="left";
      c.fillText(Math.round(progZ*100)+"%",297,barY+8);c.textAlign="center";
      var bx0=ox-11,by0=oy-11,bw3=n*cell+22,bh3=n*cell+22;
      rr(c,bx0+3,by0+5,bw3,bh3,16);c.fillStyle="rgba(0,0,0,.5)";c.fill();
      rr(c,bx0,by0,bw3,bh3,16);
      var fg3=c.createLinearGradient(0,by0,0,by0+bh3);fg3.addColorStop(0,"#2a1826");fg3.addColorStop(1,"#160b16");
      c.fillStyle=fg3;c.fill();c.strokeStyle="#e9bd58";c.lineWidth=2.4;c.stroke();
      rr(c,bx0+5,by0+5,bw3-10,bh3-10,12);c.strokeStyle="rgba(20,180,170,.45)";c.lineWidth=1.2;c.stroke();
      [[bx0,by0],[bx0+bw3,by0],[bx0,by0+bh3],[bx0+bw3,by0+bh3]].forEach(function(cp){
        c.save();c.translate(cp[0],cp[1]);c.rotate(0.785);c.fillStyle="#e9bd58";c.fillRect(-5,-5,10,10);
        c.fillStyle="#0e7c7b";c.fillRect(-2.5,-2.5,5,5);c.restore();
      });
      /* مسامير معينة زليجية على محيط الإطار (ذهبي/فيروزي متناوبين) */
      for(var di=0;di<n;di++){
        var dcx=ox+(di+0.5)*cell,dcy=oy+(di+0.5)*cell,dcCol=di%2?"#14b4aa":"#e9bd58";
        [[dcx,by0],[dcx,by0+bh3],[bx0,dcy],[bx0+bw3,dcy]].forEach(function(sp3){
          c.save();c.translate(sp3[0],sp3[1]);c.rotate(0.785);
          c.fillStyle=dcCol;c.fillRect(-4,-4,8,8);
          c.fillStyle="#120d18";c.fillRect(-1.8,-1.8,3.6,3.6);c.restore();
        });
      }
      for(var yy=0;yy<n;yy++)for(var xx=0;xx<n;xx++){
        var idx=yy*n+xx,v=board[idx],T=ZTYPES[v];
        var X=ox+xx*cell+3,Y=oy+yy*cell+3,S=cell-6;
        var lift=0,sc=1;
        if(swapAt&&(idx===swapA||idx===swapB)){
          var sage=now-swapAt;
          if(sage>=0&&sage<380){var ph=Math.sin(Math.PI*sage/380);lift=-7*ph;sc=1+0.055*ph;}
        }
        if(sel===idx)sc*=1+0.040*Math.sin(now/130);
        c.save();c.translate(X+S/2,Y+S/2+lift);c.scale(sc,sc);c.translate(-S/2,-S/2);
        rr(c,0,0,S,S,10);
        var tg3=c.createLinearGradient(0,0,S,S);tg3.addColorStop(0,T.bg);tg3.addColorStop(1,T.bg);
        c.fillStyle=tg3;c.fill();
        c.save();rr(c,0,0,S,S,10);c.clip();
        var gloss=c.createLinearGradient(0,0,S*0.4,S*0.75);gloss.addColorStop(0,"rgba(255,255,255,.24)");gloss.addColorStop(0.55,"rgba(255,255,255,0)");
        c.fillStyle=gloss;c.fillRect(0,0,S,S);
        var shad=c.createLinearGradient(0,S*0.55,0,S);shad.addColorStop(0,"rgba(0,0,0,0)");shad.addColorStop(1,"rgba(0,0,0,.24)");
        c.fillStyle=shad;c.fillRect(0,0,S,S);
        c.fillStyle=T.fg;c.globalAlpha=0.42;
        [[3,3],[S-3,3],[3,S-3],[S-3,S-3]].forEach(function(cp2){circle(c,cp2[0],cp2[1],S*0.105);c.fill();});
        c.globalAlpha=1;
        motif(c,T.shape,S/2,S/2,S*0.30,T.fg);
        rr(c,1.5,1.5,S-3,S-3,8);c.strokeStyle="rgba(255,255,255,.22)";c.lineWidth=1.3;c.stroke();
        rr(c,4,4,S-8,S-8,7);c.strokeStyle="rgba(0,0,0,.20)";c.lineWidth=1;c.stroke();
        c.restore();
        rr(c,0,0,S,S,10);c.strokeStyle=(sel===idx)?"#e9bd58":"rgba(255,255,255,.26)";c.lineWidth=(sel===idx)?3.5:1.5;c.stroke();
        if(v===target[idx]){
          rr(c,3.5,3.5,S-7,S-7,8);c.strokeStyle="rgba(124,252,154,.90)";c.lineWidth=2;c.stroke();
          var br=Math.max(8,S*0.145)*(1+0.07*Math.sin(now/300+idx*0.7));
          c.fillStyle="#1f9d55";circle(c,S-br-3,br+3,br);c.fill();
          c.strokeStyle="#eafff0";c.lineWidth=2;c.stroke();
          c.fillStyle="#ffffff";c.font="bold "+(br*1.25)+"px sans-serif";c.textAlign="center";c.textBaseline="middle";
          c.fillText("✓",S-br-3,br+4);c.textBaseline="alphabetic";
        }
        c.restore();
      }
      if(winAt){
        var wage=now-winAt;
        if(wage>=0&&wage<3000){
          var cols5=["#e9bd58","#7ce7d8","#ff5d8f","#fff3c4","#57d7ff"];
          c.save();c.globalAlpha=wage>2400?(3000-wage)/600:1;
          for(var ci2=0;ci2<64;ci2++){
            var cxx=ox+zhash(ci2,1)*(n*cell);
            var cyy=oy-18+((wage*0.13*(0.65+zhash(ci2,2))+zhash(ci2,3)*(n*cell+70))%(n*cell+70));
            c.save();c.translate(cxx,cyy);c.rotate(wage*(0.004+zhash(ci2,4)*0.010)+ci2);
            c.fillStyle=cols5[ci2%5];c.fillRect(-3,-4.5,6,9);c.restore();
          }
          c.restore();
        }
      }
      rr(c,92,462,216,26,13);c.fillStyle="rgba(8,4,14,.58)";c.fill();c.strokeStyle="rgba(233,189,88,.35)";c.lineWidth=1;c.stroke();
      c.fillStyle="#fff7ef";c.font="bold 12px sans-serif";c.textAlign="center";
      c.fillText("الصحيحة "+correct+"/"+(n*n)+" · الحركات "+Math.max(0,moves),200,480);
    }
    var dragFrom=null;
    return{
      reset:reset,
      update:function(dt){animT+=dt;},
      draw:draw,
      pointer:function(x,y,ph){
        if(dead)return;
        var idx=cellAt(x,y);
        if(ph==="down"){interacted=true;dragFrom={idx:idx,x:x,y:y};}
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
    how:"تحرك بالأزرار ولا بالسحب فمتاهة الأزقة. جيب المفتاح الذهبي 🔑، حل الباب الخشبي 🚪، ووصل لصندوق الكنز 💎. اجمع العملات 🪙 فالطريق، وتفادى حارس المدينة 🛡️ من المرحلة 2 (عندك 3 ❤️). عمي الطيب الدليل كيعطيك تلميح ملي توقف، وعندك وقت الليل قبل ما يسالي ⏳. كل مرحلة فيها معلومة تاريخية صحيحة على مراكش.",
    controls:[{a:"up",label:"▲"},{a:"left",label:"◀"},{a:"down",label:"▼"},{a:"right",label:"▶"}]
  },marrakechGame);
  window.BJSolo.register({
    id:"zellij",ico:"✦",name:"تحدي الزليج",
    desc:"طابق النمط الهندسي المغربي",
    how:"اضغط بلاطة ثم بلاطة أخرى جارتها ولا بعيدة باش تبدلهم. الهدف تولي اللوحة الكبيرة مطابقة تماماً للنموذج الصغير الفوق. العلامة ✓ كتوريك البلاطات الصحيحة فبلاصتهم. النقاط كتزاد كل ما صلحتي بلاطات، وكل مرحلة كبر وأصعب.",
    controls:[]
  },zellijGame);
})();
