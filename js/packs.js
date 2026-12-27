/* =============================================================
   packs.js — حزم الكويز المغربية + هدية السيارة
   هاد الملف كيزيد فوق المحرك بلا ما يبدل حتى دالة موجودة:
   - 3 حزم: شكون أنا؟ / كمل المثل / تحدي الذكاء (كلها بالدارجة)
   - الهدية «سيارة فاخرة» فكتالوج الهدايا
   الكويز كيقرا الحزمة من window.quizPoolFor إلا كانت معرّفة.
   ============================================================= */
(function(){
  "use strict";

  var PACKS = {
    who: {
      name: "شكون أنا؟",
      qs: [
        {q:"كنعيش فالصحرا، كنسير أيام بلا ماء، وكتسمّاني «سفينة الصحرا». شكون أنا؟", a:["الجمل","الحصان","الحمار الوحشي"], c:0},
        {q:"عندي سنان ومكنعضّش، وكنمشّط الراس. شكون أنا؟", a:["المنشار","المشط","السرطان"], c:1},
        {q:"كلما مشيت كيتبعني، وإلا جرى الضو كيفوت. شكون أنا؟", a:["الظل","الريح","الغبار"], c:0},
        {q:"كنذوب باش نعطي ضو، وكنقصّ مع كل ليلة. شكون أنا؟", a:["الشمعة","القمر","المصباح"], c:0},
        {q:"كنشوفك وكتشافني، ما كنتهدرش، وإلا تبسمتي تبسمت معاك. شكون أنا؟", a:["المرايا","الكاميرا","الشباك"], c:0},
        {q:"كنطير بلا جناح، وكنبكي بلا عيون، وكنغطّي السما. شكون أنا؟", a:["الطيور","السحاب","الطيّارة"], c:1}
      ]
    },
    proverbs: {
      name: "كمّل المثل",
      qs: [
        {q:"«اللي بغى العسل، ...»", a:["يصبر لقريص النحل","يشري الدخان","يعقل فالقفص"], c:0},
        {q:"«دير الخير و...»", a:["ابقى فدارك","ارميه فالبحر","سير بيه للسوق"], c:1},
        {q:"«الكلمة كتخرج من الفم و...»", a:["كتولي ريح","كتبقى فالفم","كتصعب ترجع"], c:2},
        {q:"«اللي بنى على الرمل، ...»", a:["ما كيدومش","كيوصل بعيد","كيربح بزاف"], c:0},
        {q:"«الصبر مفتاح...»", a:["السوق","الفرج","الصندوق"], c:1},
        {q:"«كول ما يعجبك و...»", a:["شرب ما يعجبك","لبس ما يعجب الناس","نام بكري"], c:1}
      ]
    },
    logic: {
      name: "تحدي الذكاء",
      qs: [
        {q:"شحال هو 7 × 8؟", a:["54","56","58"], c:1},
        {q:"عندك 3 تفاحات وخذيتي 2. شحال بقى عندك؟", a:["1","2","3"], c:1},
        {q:"شحال هو نصف 60 زايد 15؟", a:["45","40","50"], c:0},
        {q:"شحال من شهر فالسنة فيه 28 يوم؟", a:["1","6","12"], c:2},
        {q:"إلا دزتي 5 دقايق فكل ساعة، شحال من دقيقة ف 4 سوايع؟", a:["15","20","25"], c:1},
        {q:"شحال كاين فـ 9 + 9 ÷ 3؟", a:["6","12","18"], c:1}
      ]
    }
  };
  window.BJ_PACKS = PACKS;

  /* الحزمة المختارة كتبقى محفوظة فالجهاز، والمضيف هو اللي كيقررها */
  function pickPack(){
    try{ return localStorage.getItem("bh_quiz_pack") || "general"; }catch(e){ return "general"; }
  }
  window.setQuizPack = function(k){
    try{ localStorage.setItem("bh_quiz_pack", k || "general"); }catch(e){}
  };
  window.getQuizPack = pickPack;
  window.quizPackName = function(k){
    if(!k || k === "general") return "كويز عام";
    return (PACKS[k] && PACKS[k].name) || "كويز عام";
  };

  /* الدالة اللي كيستعملها المحرك: إلا كانت حزمة مختارة، كناخدو غير هي */
  window.quizPoolFor = function(app){
    var lang = (app && app.lang) || "ar";
    var general = (CONTENT[lang] || CONTENT.ar) || [];
    var key = pickPack();
    if(!key || key === "general" || !PACKS[key]) return general.slice();
    var pack = PACKS[key].qs.slice();
    /* إلا كانت الحزمة قصيرة على عدد الأسئلة، كنكمّلو من العام */
    var i = 0;
    while(pack.length < QUIZ_COUNT && general.length && i < general.length){
      pack.push(general[i]); i++;
    }
    return pack;
  };

  /* ---- هدية السيارة الفاخرة: زيادة فكتالوج المحرك ---- */
  if(typeof GIFTS !== "undefined" && Array.isArray(GIFTS)){
    var hasCar = false;
    for(var ci=0; ci<GIFTS.length; ci++){ if(GIFTS[ci] && GIFTS[ci].id === "car"){ hasCar = true; break; } }
    if(!hasCar) GIFTS.push({ id:"car", ico:"🏎️", img:"assets/gifts/car.webp", cost:300, key:"gCar" });
  }
  if(typeof I18N !== "undefined"){
    I18N.ar = I18N.ar || {}; I18N.fr = I18N.fr || {}; I18N.en = I18N.en || {};
    I18N.ar.gCar = "سيارة فاخرة";
    I18N.fr.gCar = "Voiture de luxe";
    I18N.en.gCar = "Luxury car";
    I18N.ar.giftDemo = "كوينز افتراضية، ماشي فلوس حقيقية ولا شراء. الهدايا كتبان متحركة عند الجميع فالغرفة.";
    I18N.fr.giftDemo = "Pièces virtuelles, pas d'argent réel. Les cadeaux s'affichent chez tout le monde.";
    I18N.en.giftDemo = "Virtual coins, not real money. Gifts animate for everyone in the room.";
  }
})();
