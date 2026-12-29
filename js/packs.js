/* =============================================================
   packs.js — حزم الكويز المغربية + هدية السيارة
   هذا الملف يضيف فوق المحرك دون ما يغيّر حتى دالة موجودة:
   - 3 حزم: من أنا؟ / كمل المثل / تحدي الذكاء (كلها بالعربية الفصحى)
   - الهدية «سيارة فاخرة» فكتالوج الهدايا
   الكويز كيقرا الحزمة من window.quizPoolFor إلا كانت معرّفة.
   ============================================================= */
(function(){
  "use strict";

  var PACKS = {
    who: {
      name: "من أنا؟",
      qs: [
        {q:"أعيش في الصحراء، وأسير أياماً دون ماء، ويطلقون عليّ «سفينة الصحراء». من أنا؟", a:["الجمل","الحصان","الحمار الوحشي"], c:0},
        {q:"لديّ أسنان ولا أعضّ، وأمشّط الرأس. من أنا؟", a:["المنشار","المشط","السرطان"], c:1},
        {q:"كلما مشيت تبعني، وإذا جرى الضوء سبقني. من أنا؟", a:["الظل","الريح","الغبار"], c:0},
        {q:"أذوب لأعطي نوراً، وأنقص كل ليلة. من أنا؟", a:["الشمعة","القمر","المصباح"], c:0},
        {q:"أراك وتراني، ولا أتحدث، وإذا تبسمت تبسمت معك. من أنا؟", a:["المرايا","الكاميرا","الشباك"], c:0},
        {q:"أطير دون جناح، وأبكي دون عيون، وأغطي السماء. من أنا؟", a:["الطيور","السحاب","الطيّارة"], c:1}
      ]
    },
    proverbs: {
      name: "كمّل المثل",
      qs: [
        {q:"«من طلب العسل، ...»", a:["يصبر لقريص النحل","يشتري الدخان","يعقل في القفص"], c:0},
        {q:"«افعل الخير و...»", a:["ابقَ في دارك","ارمه في البحر","امضِ به إلى السوق"], c:1},
        {q:"«الكلمة تخرج من الفم و...»", a:["تصبح ريحاً","تبقى في الفم","يصعب أن ترجع"], c:2},
        {q:"«من بنى على الرمل، ...»", a:["لا يدوم","يصل بعيداً","يربح كثيراً"], c:0},
        {q:"«الصبر مفتاح...»", a:["السوق","الفرج","الصندوق"], c:1},
        {q:"«كُل ما يعجبك و...»", a:["اشرب ما يعجبك","البس ما يعجب الناس","نم مبكراً"], c:1}
      ]
    },
    logic: {
      name: "تحدي الذكاء",
      qs: [
        {q:"كم هو 7 × 8؟", a:["54","56","58"], c:1},
        {q:"لديك 3 تفاحات وأخذت 2. كم بقي لديك؟", a:["1","2","3"], c:1},
        {q:"كم هو نصف 60 زائد 15؟", a:["45","40","50"], c:0},
        {q:"كم شهراً في السنة فيه 28 يوماً؟", a:["1","6","12"], c:2},
        {q:"إذا قضيت 5 دقائق في كل ساعة، فكم دقيقة في 4 ساعات؟", a:["15","20","25"], c:1},
        {q:"كم ناتج 9 + 9 ÷ 3؟", a:["6","12","18"], c:1}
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
    I18N.ar.giftDemo = "عملات افتراضية، ليس نقود حقيقية ولا شراء. الهدايا تظهر متحركة عند الجميع في الغرفة.";
    I18N.fr.giftDemo = "Pièces virtuelles, pas d'argent réel. Les cadeaux s'affichent chez tout le monde.";
    I18N.en.giftDemo = "Virtual coins, not real money. Gifts animate for everyone in the room.";
  }
})();
