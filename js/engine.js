"use strict";
/* =========================================================
   0. CONFIG — نفس مشروع Supabase الذي كيستعملو التطبيق.
   المفتاح publishable (عمومي بالتصميم)، لا يوجد أي service_role.
   ========================================================= */
var SB_URL = "https://dymjhbuudfmgxedzqtbs.supabase.co";
var SB_KEY = "sb_publishable_h9oTBCpYXVZbq-B4UVYj_g_A0sfGY6U";
var WS_URL = SB_URL.replace("https://","wss://") + "/realtime/v1/websocket?apikey=" + encodeURIComponent(SB_KEY) + "&vsn=1.0.0";
var CHAN_PREFIX = "bjmp_";        /* بادئة خاصة بهذا اللعبة، ليس الخاص بـ الشات */
var CODE_ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var CODE_LEN = 6;
var MAX_PLAYERS = 8;
var PING_MS = 4000;               /* نبضة كل لاعب */
var STALE_MS = 12000;             /* لاعب يُحسب مقطوع من بعد 12s */
var RECENT_MS = 12000;            /* لاعب يُحسب حاضر فالجولة (ping كل 4s، كنتحملو حتى 3 نبضات ضايعة) */
var SEAT_GHOST_MS = 30000;        /* مقعد دون نبض من صاحبو 30s كيتحرر عند المضيف (خروج دون وداع) */
var HOST_GONE_MS = 9000;          /* بداية الشك فالمضيف */
var QUIZ_COUNT = 5;
var QUIZ_ANSWER_MS = 22000;
var QUIZ_REVEAL_MS = 4200;
/* دومينو */
var DOM_TILES_PER = 7;            /* 7 حجار لكل لاعب (2 حتى 4 لاعبين) */
var DOM_MAX = 4;
/* ارسم و خمّن */
var DRAW_MAX = 6;
var DRAW_SECS = 90;               /* مدة جولة الرسم */
var DRAW_REVEAL_MS = 5000;        /* كشف الكلمة قبل الجولة الجاية */
var DRAW_MAX_PTS = 2400;          /* سقف النقط فالجولة لكي ما يعماش البث */
var TURN_TIMEOUT_MS = 30000;      /* XO/Ludo: تجاوز الدور إلا ما وصل حتى حركة */
var HC_TURN_MS = 30000;           /* HC: كشف الجولة بالبطاقات الذي تسحبوا فهذا المهلة */
var HC_REVEAL_MS = 15000;         /* HC: الجولة الموالية تبدأ وحدها إلا ما كليكش المضيف */
var SP_TURN_MS = 20000;           /* SP: سالي الجولة إلا ما لقاها حتى حد فهذا المهلة */
var MOVE_RESEND_MS = 25000;       /* إعادة أرسل حركة اللاعب حتى يأكدها المضيف */
var MOVE_RETRY_MS = 1200;

/* =========================================================
   1. i18n
   ========================================================= */
var I18N = {
  ar:{ dir:"rtl",
    brand:"بهجاوي لايف", brandSub:"غرف صوتية حقيقية · ألعاب · إذاعة",
    prevTag:"معاينة خاصة، لم تُنشر", prevBody:"هذه الصفحة ليست في الموقع الحي. تعمل الغرف فعلياً بين الأجهزة عبر Supabase Realtime.",
    heroTitle:"العب مع أصدقائك، كل واحد في بيته", heroSub:"أنشئ غرفة، أرسل الرمز، ويلعبون من أجهزة مختلفة: XO، كويز، دومينو، وارسم وخمّن.",
    startTitle:"كيف تبدأ: 3 خطوات",
    start1:"اكتب اسمك ثم «أنشئ غرفة» أو ادخل برمز غرفة موجودة.",
    start2:"داخل الغرفة اضغط على مقعد فارغ 🎤 لطلب الميكروفون. يقبل المسؤول أو يرفض، والتسجيل يظهر للجميع.",
    start3:"المحادثة والحضور والهدايا والعملات كلها موجودة. وتبدأ الألعاب من داخل الغرفة، بلاعبين أو أكثر.",
    startSolo:"للتجربة وحدك: من داخل الغرفة اضغط «افتح تبويباً ثانياً»: اللاعب 2 حقيقي، وليس بوتاً.",
    nickLabel:"اسمك", nickPh:"مثال: ياسين",
    createBtn:"أنشئ غرفة", joinTitle:"أو ادخل برمز", codePh:"ABC123", joinBtn:"ادخل إلى الغرفة",
    roomCodeLabel:"رمز الغرفة", copy:"نسخ", copied:"نُسخ", share:"شارك", shareCopied:"نُسخ رابط الغرفة",
    players:"اللاعبون", host:"المضيف", you:"أنت", spec:"متفرج",
    pickGame:"اختر لعبة", xoName:"XO", xoSub:"لاعبان", qzName:"كويز", qzSub:"2 حتى 4 لاعبين",
    start:"ابدأ اللعبة", startHint:"أي لاعب حاضر يستطيع يختار ويبدأ اللعبة.", needTwo:"تحتاج على الأقل لاعبين اثنين متصلين",
    soloTitle:"الغرفة فيها أنت فقط، لا تبدأ اللعبة وحدك",
    soloBody:"تحتاج كل لعبة إلى لاعبين اثنين متصلين على الأقل. للتجربة وحدك: اضغط «افتح تبويباً ثانياً» على هذا الجهاز، وسيدخل اللاعب 2 وحده إلى نفس الغرفة باسم «2». إذا لم يُفتح التبويب، سيظهر لك رابط جاهز لتنسخه أو تفتحه. أو أرسل الرمز إلى صديقك ليدخل من هاتفه.",
    openTab:"افتح تبويباً ثانياً (اللاعب 2)", soloNoBots:"كل تبويب أو جهاز = لاعب حقيقي. لا يوجد أي بوت ولا خصم مصطنع في هذه المعاينة.",
    soloConnTitle:"الاتصال بالغرف مقطوع", soloConnBody:"انتظر حتى تعود الخانة العلوية «متصل» قبل أن تبدأ. إذا بقيت «يتصل»، انظر في اتصالك.",
    tabBoxTitle:"تجرب وحدك؟ (اللاعب 2)",
    tabBoxHint:"يفتح هذا الزر تبويباً ثانياً على هذا الجهاز، ويدخل وحده إلى نفس الغرفة كلاعب 2 بهوية مختلفة. إذا لم يُفتح التبويب، سيظهر لك رابط لتنسخه أو تفتحه يدوياً.",
    tabOpened:"فُتح تبويب ثانٍ: غيّر اسمك هناك وادخل بنفس الرمز",
    joinOkTitle:"فُتح تبويب ثانٍ. إذا لم يظهر لك، اضغط «افتح الرابط» في الأسفل أو انسخه وافتحه يدوياً.",
    joinFailTitle:"منع المتصفح فتح تبويب جديد. يُدخل هذا الرابط اللاعب 2 إلى نفس الغرفة:",
    joinCopy:"نسخ الرابط", joinCopied:"نُسخ ✓", joinOpen:"افتح الرابط", joinShare:"شارك الرابط",
    joinManual:"تعذّر علينا نسخه تلقائياً. الرابط محدد، اضغط عليه مطولاً واختر «نسخ».",
    joinLocal:"هذه نسخة محلية (ملف على الهاتف): يعمل الرابط على هذا الجهاز فقط، لا ترسله إلى صديقك.",
    joinS1:"افتح الرابط أعلاه في تبويب جديد على هذا الجهاز (أو الصقه في متصفح Chrome/Safari).",
    joinS2:"يدخل التبويب الجديد وحده إلى نفس الغرفة باسم «2»: لاعب حقيقي، وليس بوتاً.",
    joinS3:"ارجع إلى التبويب الأول: سترى «اللاعبون (2/8)»، ثم اضغط «ابدأ اللعبة».",
    joinS4:"على الهاتف اترك التبويب الأول مفتوحاً ولا تغلقه: يتجمد التبويب الذي خلفه.",
    seatBadge:"أنت اللاعب 2 في هذا التبويب. اترك التبويب الأول مفتوحاً حتى تبدأ اللعبة.",
    needRoom:"ادخل إلى غرفة أولاً.",
    inviteHint:"الرمز امتلأ تلقائياً. اكتب اسمك في الأعلى وادخل إلى الغرفة.",
    rtabBlocked:"هذه الغرفة مفتوحة الآن في تبويب آخر على هذا الجهاز. ارجع إلى ذلك التبويب، أو اضغط «ادخل إلى الغرفة» هنا إذا أردت الدخول من هنا.",
    waitHost:"انتظر الجولة التالية…", lobby:"ارجع إلى الغرفة", leave:"اخرج من الغرفة",
    turnYou:"دورك", turnOf:"دور {n}", turnSpectate:"متفرج، انتظر الدور التالي",
    xoTaken:"هذه الخانة مشغولة", notTurn:"ليس دورك الآن", cellAria:"خانة {i}",
    domName:"دومينو", domSub:"2 حتى 4 لاعبين", drawName:"ارسم و خمّن", drawSub:"2 حتى 6 لاعبين",
    domBoard:"الطاولة", domHand:"الحجارة الخاصة بك", domBoneyard:"السوق", domPass:"سحب أو تمرير",
    domNoPlay:"ليست لديك حجرة للعب، اسحب أو مرّر", domPickEnd:"أين تلعبها؟", domLeft:"يسار", domRight:"يمين", domCancel:"لا",
    domMine:"تظهر لك حجارتك وحدك، لا يراها أحد سواك", domWinEmpty:"{n} أكمل الحجارة", domWinLow:"{n} لديه أقل النقاط",
    domBlocked:"الطاولة مغلقة", domSizes:"{a} في اليد · {b} في السوق", domNotYourTurn:"ليس دورك", domDrew:"سحبت حجرة", domDrawBtn:"سحب من السوق", domPassBtn:"تجاوز الدور",
    turnTimeout:"تجاوزنا الدور، لم يلعب اللاعب", domNoTile:"ليست لديك حجرة صالحة", domPickTile:"اختر حجرة من يدك",
    domStarter:"{n} يبدأ", domPts:"+{n}",
    domNoDraw:"السوق فارغ", domLeft2:"يسار", drawYouDraw:"أنت ترسم", drawWordIs:"الكلمة الخاصة بك", drawGuessPh:"اكتب تخمينك…",
    drawSend:"أرسل", drawGuessed:"{n} وجدها!", drawMask:"{n} حروف", drawTimeLeft:"تبقّى {n} ثانية", drawWrong:"ليس هي",
    drawLog:"التخمينات", drawNoGuesses:"لا توجد أي تخمينات بعد", drawReveal:"الكلمة كانت", drawRoundOf:"الجولة {a} من {b}",
    drawClear:"مسح الرسم", drawSpectator:"متفرج", drawTimeout:"انتهى الوقت", drawSolved:"حُلّت", drawGuessLog:"{n}: {g}",
    onlineLabel:"متصل", connectingLabel:"يتصل…", offlineLabel:"مقطوع", playersCount:"اللاعبين ({a}/{b})",
    stateConnecting:"نتصل بالغرفة…", stateOffline:"لا يوجد اتصال بالغرفة، جارٍ إعادة الاتصال…",
    stateAlone:"الغرفة مفتوحة، وأنت وحدك الآن. أضف لاعباً (أو تبويباً ثانياً) لكي تبدأ.",
    stateLobby:"جاهزون: {n} لاعبون متصلون. أي لاعب يستطيع بدء اللعبة.",
    stateLobbyHost:"جاهزون: {n} لاعبون متصلون. تستطيع بدء اللعبة من هنا.",
    statePlaying:"اللعبة جارية الآن: {g}",
    connAria:"حالة الاتصال: {s}", cellWin:"فائزة",
    humansNote:"كل اللاعبين بشر حقيقيين. لا يوجد أي بوت ولا لاعب مصطنع فهذا المعاينة.",
    fairNote:"تنبيه: المضيف (المتصفح الذي بدأ الغرفة) هو الحَكَم في هذه المعاينة، أي إن شخصاً لديه جافاسكريبت معدّل يستطيع الغش. تحتاج الحماية الكاملة إلى خادم في الخلفية، ولم تُنشر بعد.",
    roundAborted:"خرج المضيف وضاعت بيانات الجولة، عدنا إلى الردهة",
    winTitle:"{n} ربح", drawTitle:"تعادل", drawSub:"حتى واحد ما ربح", winSub:"جولة {n}",
    rematch:"أعد جولة", onlyHostRematch:"أي لاعب يستطيع إعادة الجولة",
    resume:"ارجع إلى اللعبة", roundLive:"جولة تعمل الآن…", startNew:"ابدأ لعبة جديدة",
    qProg:"السؤال {a} من {b}", answered:"جاوبت", waitOthers:"انتظر الباقي…",
    correct:"صحيح", wrong:"خاطئ", scoreTag:"النقاط", qWaiting:"انتظر السؤال…",
    hostGone:"خرج المضيف، ننتظر أن يتولى أحد الغرفة…", claimNote:"أصبحت أنا المضيف",
    connIdle:"دون اتصال", connConnecting:"نتصل…", connLive:"متصل", connReconnect:"جارٍ إعادة الاتصال…", connOffline:"لا يوجد اتصال",
    joinBad:"الكود غير صحيح (6 حروف وأرقام)", roomFull:"الغرفة ممتلئة (8 لاعبين)",
    specNote:"بدأت اللعبة، وأنت متفرج حتى تنتهي الجولة.",
    needNick:"اكتب اسمك أولاً", errNet:"تعذّر علينا الاتصال بالخادم. أعد المحاولة.",
    notesTitle:"ما يعمل وما لا يعمل بعد",
    notesWork:"يعمل الآن فعلياً: غرف برمز، دخول من أجهزة مختلفة، 4 ألعاب (XO، كويز، دومينو، وارسم وخمّن)، قائمة اللاعبين وحالتهم (متصل/يتصل/مقطوع)، تحديث فوري، رفض الحركات الخاطئة، العودة بعد قطع الاتصال أو إعادة تحميل الصفحة، وتولّي الغرفة إذا خرج المضيف.",
    notesSolo:"للتجربة وحدك: لا تبدأ اللعبة بلاعب واحد، فافتح تبويباً ثانياً بنفس الرمز (زر «افتح تبويباً ثانياً») أو أدخل صديقك من هاتفه. كل تبويب/جهاز لاعب حقيقي، دون بوتات.",
    notesPend:"لا يوجد بعد: خادم يتحقق من كل حركة (المضيف هو الحَكَم الآن، أي إن الغش ممكن)، تحديد معدل الطلبات على قناة الغرف، تسجيل النقاط في قاعدة البيانات، ألعاب صوتية/فيديو، والنشر في الموقع الحي.",
    footNote:"الغرف والمحادثة عبر Supabase Realtime، والصوت عبر LiveKit. لا يوجد أي مفتاح سري في هذه الصفحة: فقط مفاتيح عمومية (publishable) نفسها التي في الموقع الحي."
  },
  fr:{ dir:"ltr",
    brand:"Bahjawi Live", brandSub:"Salles vocales · Jeux · Radio",
    prevTag:"Aperçu privé, non publié", prevBody:"Cette page n'est pas sur le site en ligne. Les salles fonctionnent vraiment entre appareils via Supabase Realtime.",
    heroTitle:"Joue avec tes potes, chacun chez soi", heroSub:"Crée une salle, partage le code, et jouez depuis des appareils différents : XO, quiz, dominos, dessine et devine.",
    startTitle:"Comment démarrer en 3 étapes",
    start1:"Écris ton nom, puis tape « Créer une salle ».",
    start2:"Envoie le code ou le lien à tes potes, chacun entre depuis son appareil (jusqu'à 8 joueurs).",
    start3:"Le chat, la présence, les cadeaux et les coins marchent. Les jeux se lancent depuis la salle, à 2 joueurs ou plus.",
    startSolo:"Pour tester seul : dans la salle, tape « Ouvrir un 2e onglet » : un vrai joueur 2, pas un bot.",
    nickLabel:"Ton nom", nickPh:"Ex. Yassine",
    createBtn:"Créer une salle", joinTitle:"Ou entre avec un code", codePh:"ABC123", joinBtn:"Entrer",
    roomCodeLabel:"Code de la salle", copy:"Copier", copied:"Copié", share:"Partager", shareCopied:"Lien de la salle copié",
    players:"Joueurs", host:"Hôte", you:"Toi", spec:"Spectateur",
    pickGame:"Choisis un jeu", xoName:"XO", xoSub:"2 joueurs", qzName:"Quiz", qzSub:"2 à 4 joueurs",
    start:"Lancer la partie", startHint:"N'importe quel joueur présent peut choisir et lancer la partie.", needTwo:"Il faut au moins 2 joueurs connectés",
    soloTitle:"Tu es seul dans la salle, la partie ne peut pas démarrer",
    soloBody:"Chaque jeu demande au moins 2 joueurs connectés. Pour tester seul : clique « Ouvrir un 2e onglet » sur cet appareil, le joueur 2 entre tout seul dans la même salle sous le nom « 2 ». Si l'onglet ne s'ouvre pas, un lien prêt à copier s'affiche. Ou envoie le code à un pote.",
    openTab:"Ouvrir un 2e onglet (joueur 2)", soloNoBots:"Chaque onglet ou appareil = un vrai joueur. Aucun bot ni adversaire simulé dans cet aperçu.",
    soloConnTitle:"Connexion aux salles coupée", soloConnBody:"Attends que la pastille en haut affiche « en ligne » avant de lancer. Si elle reste sur « connexion », vérifie ta connexion.",
    tabBoxTitle:"Tester seul ? (joueur 2)",
    tabBoxHint:"Ce bouton ouvre un 2e onglet sur cet appareil, qui entre tout seul dans la même salle comme « joueur 2 » avec une identité différente. Si l'onglet ne s'ouvre pas, un lien à copier apparaît.",
    tabOpened:"2e onglet ouvert : change ton nom là-bas et entre avec le même code",
    joinOkTitle:"2e onglet ouvert. Si tu ne le vois pas, tape « Ouvrir le lien » ci-dessous.",
    joinFailTitle:"Le navigateur a bloqué le nouvel onglet. Ce lien fait entrer le joueur 2 dans la même salle :",
    joinCopy:"Copier le lien", joinCopied:"Copié ✓", joinOpen:"Ouvrir le lien", joinShare:"Partager",
    joinManual:"Copie impossible automatiquement. Le lien est sélectionné : appui long puis « Copier ».",
    joinLocal:"Ceci est une copie locale (fichier sur le téléphone) : le lien ne marche que sur cet appareil, ne l'envoie pas à un ami.",
    joinS1:"Ouvre le lien ci-dessus dans un nouvel onglet sur cet appareil (ou colle-le dans Chrome/Safari).",
    joinS2:"Le nouvel onglet entre tout seul dans la même salle sous le nom « 2 » : un vrai joueur, pas un bot.",
    joinS3:"Reviens au 1er onglet : tu verras « Joueurs (2/8) », puis « Lancer la partie ».",
    joinS4:"Sur téléphone, garde le 1er onglet ouvert : l'onglet en arrière-plan se met en veille.",
    inviteHint:"Le code est déjà rempli. Mets ton nom en haut puis entre dans la salle.",
    rtabBlocked:"Cette salle est déjà ouverte dans un autre onglet sur cet appareil. Reviens à cet onglet, ou appuie sur « Entrer » ici pour y entrer depuis ici.",
    waitHost:"En attente de la manche suivante…", lobby:"Retour à la salle", leave:"Quitter la salle",
    turnYou:"À toi", turnOf:"Au tour de {n}", turnSpectate:"Spectateur, attends la prochaine manche",
    xoTaken:"Cette case est prise", notTurn:"Ce n'est pas ton tour", cellAria:"Case {i}",
    domName:"Dominos", domSub:"2 à 4 joueurs", drawName:"Dessine et devine", drawSub:"2 à 6 joueurs",
    domBoard:"Le plateau", domHand:"Tes dominos", domBoneyard:"La pioche", domPass:"Piocher / passer",
    domNoPlay:"Aucun domino jouable, pioche ou passe", domPickEnd:"Où la poser ?", domLeft:"Gauche", domRight:"Droite", domCancel:"Non",
    domMine:"Tes dominos ne sont visibles que par toi", domWinEmpty:"{n} a posé tous ses dominos", domWinLow:"{n} a le moins de points",
    domBlocked:"Plateau bloqué", domSizes:"{a} en main · {b} à la pioche", domNotYourTurn:"Pas ton tour", domDrew:"Tu as pioché un domino", domDrawBtn:"Piocher", domPassBtn:"Passer",
    turnTimeout:"Tour passé, personne n'a répondu", domNoTile:"Aucun domino jouable", domPickTile:"Choisis un domino",
    domStarter:"{n} commence", domPts:"+{n}",
    domNoDraw:"La pioche est vide", domLeft2:"Gauche",
    drawYouDraw:"C'est toi qui dessines", drawWordIs:"Ton mot", drawGuessPh:"Écris ta réponse…",
    drawSend:"Envoyer", drawGuessed:"{n} a trouvé !", drawMask:"{n} lettres", drawTimeLeft:"{n} s restantes", drawWrong:"Ce n'est pas ça",
    drawLog:"Réponses", drawNoGuesses:"Pas encore de réponse", drawReveal:"Le mot était", drawRoundOf:"Manche {a} sur {b}",
    drawClear:"Effacer", drawSpectator:"Spectateur", drawTimeout:"Temps écoulé", drawSolved:"Trouvé", drawGuessLog:"{n} : {g}",
    onlineLabel:"En ligne", connectingLabel:"Connexion…", offlineLabel:"Hors ligne", playersCount:"Joueurs ({a}/{b})",
    stateConnecting:"Connexion à la salle…", stateOffline:"Pas de connexion à la salle, on réessaie…",
    stateAlone:"Salle ouverte, tu es seul. Ajoute un joueur (ou un 2e onglet) pour lancer.",
    stateLobby:"Prêts : {n} joueurs en ligne. N'importe qui peut lancer la partie.",
    stateLobbyHost:"Prêts : {n} joueurs en ligne. Tu peux lancer d'ici.",
    statePlaying:"Partie en cours : {g}",
    connAria:"État de la connexion : {s}", cellWin:"gagnante",
    humansNote:"Tous les joueurs sont de vraies personnes. Aucun bot ni joueur simulé dans cet aperçu.",
    fairNote:"À savoir : l'hôte (le navigateur qui a créé la salle) arbitre dans cet aperçu, donc quelqu'un qui modifie son JavaScript peut tricher. Une vraie protection demande un serveur, pas encore déployé.",
    roundAborted:"L'hôte est parti, la manche est perdue, retour au salon",
    winTitle:"{n} gagne", drawTitle:"Match nul", drawSub:"Personne ne gagne", winSub:"Manche {n}",
    rematch:"Rejouer", onlyHostRematch:"N'importe quel joueur peut relancer",
    resume:"Reprendre la partie", roundLive:"Manche en cours…", startNew:"Nouvelle partie",
    qProg:"Question {a} sur {b}", answered:"Répondu", waitOthers:"Attends les autres…",
    correct:"Juste", wrong:"Faux", scoreTag:"Points", qWaiting:"Attends la question…",
    hostGone:"L'hôte est parti, on attend une reprise…", claimNote:"Je reprends la salle",
    connIdle:"Hors ligne", connConnecting:"Connexion…", connLive:"Connecté", connReconnect:"Reconnexion…", connOffline:"Pas de connexion",
    joinBad:"Code invalide (6 lettres/chiffres)", roomFull:"Salle pleine (8 joueurs)",
    specNote:"La partie a commencé, tu es spectateur jusqu'à la fin de la manche.",
    needNick:"Écris ton nom d'abord", errNet:"Connexion au serveur impossible. Réessaie.",
    notesTitle:"Ce qui marche et ce qui reste",
    notesWork:"Fonctionne vraiment : salles par code, entrée depuis des appareils différents, 4 jeux (XO, quiz, dominos, dessine et devine), liste des joueurs avec leur état (en ligne / connexion / hors ligne), mise à jour instantanée, coups invalides refusés, retour après coupure ou rechargement, reprise de la salle si l'hôte part.",
    notesSolo:"Pour tester seul : la partie ne démarre pas à un seul joueur, alors ouvre un 2e onglet avec le même code (bouton « Ouvrir un 2e onglet ») ou fais entrer un pote depuis son téléphone. Chaque onglet/appareil = un vrai joueur, sans bots.",
    notesPend:"Pas encore : serveur qui valide chaque coup (l'hôte arbitre, donc triche possible), limite de débit sur le canal des salles, scores en base de données, jeux audio/vidéo, et publication sur le site en ligne.",
    footNote:"Salles et chat via Supabase Realtime, voix via LiveKit. Aucune clé secrète dans cette page : seulement des clés publiques, comme sur le site en ligne."
  },
  en:{ dir:"ltr",
    brand:"Bahjawi Live", brandSub:"Voice rooms · Games · Radio",
    prevTag:"Private preview, not published", prevBody:"This page is not on the live site. Rooms really work across devices through Supabase Realtime.",
    heroTitle:"Play with your crew, each on your own phone", heroSub:"Create a room, send the code, and play from different devices: XO, quiz, dominoes, draw & guess.",
    startTitle:"How to start in 3 steps",
    start1:"Type your name, then tap \"Create a room\".",
    start2:"Send the code or the link to your crew, each one joins from their own device (up to 8 players).",
    start3:"Chat, presence, gifts and coins all work. Games start from inside the room, with 2 players or more.",
    startSolo:"To test alone: inside the room tap \"Open a 2nd tab\": a real player 2, not a bot.",
    nickLabel:"Your name", nickPh:"e.g. Yassine",
    createBtn:"Create a room", joinTitle:"Or join with a code", codePh:"ABC123", joinBtn:"Join room",
    roomCodeLabel:"Room code", copy:"Copy", copied:"Copied", share:"Share", shareCopied:"Room link copied",
    players:"Players", host:"Host", you:"You", spec:"Spectator",
    pickGame:"Pick a game", xoName:"XO", xoSub:"2 players", qzName:"Quiz", qzSub:"2 to 4 players",
    start:"Start game", startHint:"Any player present can pick and start the game.", needTwo:"You need at least 2 connected players",
    soloTitle:"You are alone in the room, the game cannot start",
    soloBody:"Every game needs at least 2 connected players. To test alone: tap \"Open a 2nd tab\" on this device and player 2 joins the same room by itself as \"2\". If the tab doesn't open, a ready-to-copy link appears. Or send the code to a friend.",
    openTab:"Open a 2nd tab (player 2)", soloNoBots:"Each tab or device = one real player. There are no bots or fake opponents in this preview.",
    soloConnTitle:"Room connection is down", soloConnBody:"Wait for the top pill to read \"live\" before starting. If it stays on \"connecting\", check your connection.",
    tabBoxTitle:"Testing alone? (player 2)",
    tabBoxHint:"This button opens a 2nd tab on this device that joins the same room by itself as \"player 2\" with a different identity. If the tab does not open, a copyable link appears below.",
    tabOpened:"2nd tab opened: change your name there and join with the same code",
    joinOkTitle:"2nd tab opened. If you don't see it, tap \"Open the link\" below.",
    joinFailTitle:"The browser blocked the new tab. This link puts player 2 in the same room:",
    joinCopy:"Copy link", joinCopied:"Copied ✓", joinOpen:"Open the link", joinShare:"Share",
    joinManual:"Couldn't copy automatically. The link is selected: long press then \"Copy\".",
    joinLocal:"This is a local copy (a file on the phone): the link only works on this device, don't send it to a friend.",
    joinS1:"Open the link above in a new tab on this device (or paste it into Chrome/Safari).",
    joinS2:"The new tab joins the same room by itself as \"2\", a real player, not a bot.",
    joinS3:"Go back to the 1st tab: you'll see \"Players (2/8)\", then tap \"Start game\".",
    joinS4:"On a phone keep the 1st tab open: the background tab gets frozen by the browser.",
    inviteHint:"The code is already filled in. Type your name above, then join the room.",
    rtabBlocked:"This room is already open in another tab on this device. Go back to that tab, or tap Join here to enter from here.",
    waitHost:"Waiting for the next round…", lobby:"Back to room", leave:"Leave room",
    turnYou:"Your turn", turnOf:"{n}'s turn", turnSpectate:"Spectating, wait for the next round",
    xoTaken:"That square is taken", notTurn:"Not your turn", cellAria:"Square {i}",
    domName:"Dominoes", domSub:"2 to 4 players", drawName:"Draw & Guess", drawSub:"2 to 6 players",
    domBoard:"The board", domHand:"Your tiles", domBoneyard:"The pile", domPass:"Draw / pass",
    domNoPlay:"No playable tile, draw or pass", domPickEnd:"Which end?", domLeft:"Left", domRight:"Right", domCancel:"No",
    domMine:"Your tiles are visible only to you", domWinEmpty:"{n} played every tile", domWinLow:"{n} has the fewest points",
    domBlocked:"Board blocked", domSizes:"{a} in hand · {b} in the pile", domNotYourTurn:"Not your turn", domDrew:"You drew a tile", domDrawBtn:"Draw tile", domPassBtn:"Pass",
    turnTimeout:"Turn skipped, the player did not answer", domNoTile:"No playable tile", domPickTile:"Pick a tile from your hand",
    domStarter:"{n} starts", domPts:"+{n}",
    domNoDraw:"The pile is empty", domLeft2:"Left",
    drawYouDraw:"You are drawing", drawWordIs:"Your word", drawGuessPh:"Type your guess…",
    drawSend:"Send", drawGuessed:"{n} got it!", drawMask:"{n} letters", drawTimeLeft:"{n}s left", drawWrong:"Not it",
    drawLog:"Guesses", drawNoGuesses:"No guesses yet", drawReveal:"The word was", drawRoundOf:"Round {a} of {b}",
    drawClear:"Clear", drawSpectator:"Spectator", drawTimeout:"Time is up", drawSolved:"Solved", drawGuessLog:"{n}: {g}",
    onlineLabel:"Online", connectingLabel:"Connecting…", offlineLabel:"Offline", playersCount:"Players ({a}/{b})",
    stateConnecting:"Joining the room…", stateOffline:"Room connection lost, retrying…",
    stateAlone:"Room is open and you are alone. Add a player (or a 2nd tab) to start.",
    stateLobby:"Ready: {n} players online. Anyone can start the game.",
    stateLobbyHost:"Ready: {n} players online. You can start from here.",
    statePlaying:"Game live: {g}",
    connAria:"Connection state: {s}", cellWin:"winning",
    humansNote:"Every player is a real person. No bots or simulated players in this preview.",
    fairNote:"Heads up: the host (the browser that created the room) is the referee in this preview, so anyone who edits their JavaScript can cheat. Real protection needs a backend server, not deployed yet.",
    roundAborted:"The host left and the round state was lost, back to the lobby",
    winTitle:"{n} wins", drawTitle:"Draw", drawSub:"Nobody wins", winSub:"Round {n}",
    rematch:"Play again", onlyHostRematch:"Any player can restart",
    resume:"Back to the round", roundLive:"A round is live…", startNew:"Start a new game",
    qProg:"Question {a} of {b}", answered:"Answered", waitOthers:"Waiting for the others…",
    correct:"Correct", wrong:"Wrong", scoreTag:"Score", qWaiting:"Waiting for the question…",
    hostGone:"The host left, waiting for someone to take over…", claimNote:"I took over the room",
    connIdle:"Idle", connConnecting:"Connecting…", connLive:"Live", connReconnect:"Reconnecting…", connOffline:"Offline",
    joinBad:"Invalid code (6 letters/numbers)", roomFull:"Room is full (8 players)",
    specNote:"The game already started, you spectate until this round ends.",
    needNick:"Type your name first", errNet:"Could not reach the server. Try again.",
    notesTitle:"What works and what is pending",
    notesWork:"Really working: room codes, joining from different devices, 4 games (XO, quiz, dominoes, draw & guess), player list with live state (online / connecting / offline), instant updates, invalid moves rejected, reconnect after a drop or a page reload, and room takeover when the host leaves.",
    notesSolo:"To test alone: a game will not start with one player, so open a 2nd tab with the same code (the \"Open a 2nd tab\" button) or have a friend join from their phone. Each tab/device = one real player, no bots.",
    notesPend:"Not yet: a server validating every move (the host is the referee, so cheating is possible), rate limiting on the room channel, scores in the database, audio/video games, and publishing on the live site.",
    footNote:"Rooms and chat on Supabase Realtime, voice on LiveKit. No secret key in this page, only public (publishable) keys, same as the live site."
  }
};
/* =========================================================
   إضافات اللغة: الشات، الصوت، وإصلاحات النصوص الناقصة
   (كتتزاد هنا لكي ما نلمسوش البلوكات الكبار لفوق)
   ========================================================= */
var I18N_EXTRA = {
  ar: {
    chatTitle: "محادثة الغرفة",
    chatPh: "اكتب رسالة…",
    chatSend: "أرسل",
    chatEmpty: "لا توجد أي رسالة الآن. اكتب شيئاً وأرسل.",
    chatOff: "المحادثة تعمل فقط عند الاتصال بالغرفة.",
    chatNote: "نص فقط، يمر عبر قناة الغرفة نفسها. لا يُسجَّل: يزول عند الخروج.",
    chatAria: "رسائل المحادثة",
    voiceNote: "رسالة صوتية", vmRecording: "جارٍ التسجيل... تحدث الآن", vmCancel: "حذف", vmNoSupport: "المتصفح لا يدعم الرسائل الصوتية هنا.", vmDenied: "تعذّر الوصول إلى الميكروفون. اسمح بالميكروفون وحاول مجدداً.", vmEmpty: "الرسالة قصيرة جداً للإرسال. أعد التسجيل.", vmTooBig: "الرسالة طويلة جداً على محادثة الغرفة. سجّل أقل من دقيقة.",
    voiceTitle: "الصوت في الغرفة",
    voiceBody: "الصوت مباشر عبر LiveKit، بالمشروع نفسه للتطبيق. لا يُفعَّل الميكروفون تلقائياً: اضغط «فعّل الميكروفون» واسمح للمتصفح. دون ميكروفون يمكنك الاستماع واللعب.",
    voiceReady: "متصل", voiceConnecting: "جارٍ الاتصال…", voiceError: "تعذّر اتصال الصوت", voiceIdle: "متوقف",
    micOn: "فعّل الميكروفون", micOff: "أوقف الميكروفون", seatEmpty: "لا يزال لا أحد في الصوت. انتظر قليلاً وسيظهر.",
    drawCardSub: "حتى 6 لاعبين",
    notesWork: "يعمل الآن فعلياً: غرف برمز، دخول من أجهزة مختلفة، 4 ألعاب (XO، كويز، دومينو، وارسم وخمّن)، محادثة كتابية في الغرفة، قائمة اللاعبين وحالتهم (متصل/يتصل/مقطوع)، تحديث فوري، رفض الحركات الخاطئة، العودة بعد قطع الاتصال أو إعادة تحميل الصفحة، وتولّي الغرفة إذا خرج المضيف.",
    notesPend: "لا يوجد بعد: صوت أو فيديو (يحتاج خادم صوت وتوكن)، خادم يتحقق من كل حركة (المضيف هو الحَكَم الآن، أي إن الغش ممكن)، تحديد معدل الطلبات على قناة الغرف، تسجيل المحادثة والنقاط في قاعدة البيانات (تختفي المحادثة عند الخروج)، والنشر في الموقع الحي."
  },
  fr: {
    chatTitle: "Chat de la salle",
    chatPh: "Écris un message…",
    chatSend: "Envoyer",
    chatEmpty: "Aucun message pour l'instant. Écris quelque chose.",
    chatOff: "Le chat marche seulement quand tu es connecté à la salle.",
    chatNote: "Texte seulement, sur le même canal que la salle. Rien n'est enregistré : ça disparaît quand tu sors.",
    chatAria: "Messages du chat",
    voiceNote: "Message vocal", vmRecording: "Enregistrement...", vmCancel: "Supprimer", vmNoSupport: "Ce navigateur ne prend pas les messages vocaux ici.", vmDenied: "Micro inaccessible. Autorise le micro et réessaie.", vmEmpty: "Message trop court à envoyer. Réenregistre.", vmTooBig: "Message trop long pour le chat. Enregistre moins d'une minute.",
    voiceTitle: "Voix dans la salle",
    voiceBody: "La voix passe en direct par LiveKit, même projet que l'app. Le micro ne s'active pas seul : touche « Activer le micro » et autorise le navigateur. Sans micro tu peux écouter et jouer.",
    voiceReady: "connecté", voiceConnecting: "connexion…", voiceError: "la voix n'a pas pu se connecter", voiceIdle: "inactif",
    micOn: "Activer le micro", micOff: "Couper le micro", seatEmpty: "Personne n'a encore rejoint la voix. Ça apparaît dès que quelqu'un arrive.",
    drawCardSub: "jusqu'à 6 joueurs",
    seatBadge: "Tu es le joueur 2 dans cet onglet. Garde le premier onglet ouvert jusqu'au début de la partie.",
    needRoom: "Entre dans une salle d'abord.",
    notesWork: "Vraiment fonctionnel : salles par code, entrée depuis des appareils différents, 4 jeux (XO, quiz, dominos, dessine et devine), chat écrit dans la salle, liste des joueurs avec leur état (en ligne / connexion / hors ligne), mise à jour instantanée, coups invalides refusés, retour après coupure ou rechargement, reprise de la salle si l'hôte part.",
    notesPend: "Pas encore : voix ou vidéo (il faut un serveur audio et un jeton), serveur qui valide chaque coup (l'hôte arbitre, donc triche possible), limite de débit sur le canal des salles, sauvegarde du chat et des scores en base (le chat disparaît quand tu sors), et publication sur le site en ligne."
  },
  en: {
    chatTitle: "Room chat",
    chatPh: "Type a message…",
    chatSend: "Send",
    chatEmpty: "No messages yet. Say something.",
    chatOff: "Chat works only while you are connected to the room.",
    chatNote: "Text only, over the same room channel. Nothing is stored: it disappears when you leave.",
    chatAria: "Chat messages",
    voiceNote: "Voice message", vmRecording: "Recording... speak now", vmCancel: "Delete", vmNoSupport: "This browser does not support voice messages here.", vmDenied: "Could not reach the microphone. Allow the mic and try again.", vmEmpty: "Message too short to send. Record again.", vmTooBig: "Message too long for room chat. Record under a minute.",
    voiceTitle: "Voice in the room",
    voiceBody: "Voice runs live over LiveKit, same project as the app. The mic never opens by itself: tap \"Turn mic on\" and allow the browser. Without a mic you can still listen and play.",
    voiceReady: "connected", voiceConnecting: "connecting…", voiceError: "voice could not connect", voiceIdle: "off",
    micOn: "Turn mic on", micOff: "Turn mic off", seatEmpty: "Nobody has joined voice yet. Seats appear as people arrive.",
    drawCardSub: "up to 6 players",
    seatBadge: "You are player 2 in this tab. Keep the first tab open until the game starts.",
    needRoom: "Join a room first.",
    notesWork: "Really working: room codes, joining from different devices, 4 games (XO, quiz, dominoes, draw and guess), written room chat, player list with live state (online / connecting / offline), instant updates, invalid moves rejected, reconnect after a drop or a page reload, and room takeover when the host leaves.",
    notesPend: "Not yet: voice or video (needs an audio server and a token), a server validating every move (the host is the referee, so cheating is possible), rate limiting on the room channel, chat and scores saved in a database (chat disappears when you leave), and publishing on the live site."
  }
};
Object.keys(I18N_EXTRA).forEach(function(l){
  if(!I18N[l]) I18N[l] = {};
  var src = I18N_EXTRA[l];
  Object.keys(src).forEach(function(k){ I18N[l][k] = src[k]; });
});



/* =========================================================
   ترجمة إضافية: شاشات التطبيق الكاملة (غرف/ألعاب/إذاعة/أنا)
   ========================================================= */
var I18N_APP = {
  ar: {
    navHome:"الرئيسية", navRooms:"الغرف", navGames:"الألعاب", navRadio:"الإذاعة", navMe:"أنا",
    brandSub:"غرف · ألعاب · إذاعة",
    heroTitle:"غرف صوتية حقيقية، ميكروفون، وأشخاص يتحدثون",
    heroSub:"ادخل غرفة، وخذ مقعداً على الميكروفون، وتحدث مع المستمعين. المحادثة والحضور والهدايا والعملات كلها موجودة، والألعاب تُلعب من داخل الغرفة.",
    browseRooms:"تصفح الغرف", browseGames:"عرض الألعاب", seeAll:"عرض الكل", refresh:"حدّث",
    homeLiveTitle:"غرف مفعّلة الآن",
    homeLiveEmpty:"لا توجد أي غرفة مباشرة الآن. أنشئ واحدة وأرسل الرمز إلى أصدقائك.",
    roomsAvailTitle:"الغرف المتوفرة الآن",
    roomsAvailSub:"هذه القائمة مباشرة: تظهر فقط الغرف التي فتحها أشخاص آخرون الآن. لا توجد غرف جاهزة أو تجريبية مسجلة في التطبيق.",
    roomsAvailEmpty:"لا توجد أي غرفة مفتوحة الآن",
    roomsAvailEmptySub:"تُنشأ الغرف فقط عندما تنشئ واحدة أو يدخل أشخاص برمز لديهم. ابدأ واحدة الآن أو ادخل برمز صديقك.",
    roomsMore:"غرف أخرى في «الغرف»", joinCodeBtn:"ادخل برمز",
    roomsTitle:"الغرف", roomsLiveTitle:"غرف مفعّلة الآن", roomsLiveWord:"غرفة مباشرة",
    roomsIntro:"الغرف الظاهرة هنا حقيقية: كل واحدة فتحها شخص الآن من جهازه، والقائمة تتحدث تلقائياً.",
    roomsNote:"تُبنى القائمة من إعلان الغرف على الخادم نفسه (Supabase Realtime). تزول الغرفة من القائمة خلال 20 ثانية إذا لم يبقَ فيها أحد. يكفي الرمز وحده للدخول.",
    roomsEmpty:"لم نجد غرفة مباشرة الآن",
    roomsEmptySub:"يمكنك بدء واحدة في دقيقة، أو كتابة رمز غرفة لديك.",
    roomsStartTitle:"لم تجد غرفة؟", roomsStartBody:"أنشئ غرفة جديدة، سمِّ نفسك، وشارك الرمز أو الرابط. أول من يدخل يصبح مضيف الغرفة، وأي لاعب حاضر يستطيع اختيار اللعبة وبدؤها.",
    roomsFree:"فارغة", roomsPlayers:"لاعب", roomsGame:"اللعبة:", roomsJoin:"ادخل", roomsMine:"غرفتك", roomsHost:"المضيف",
    roomsHiddenMine:"مخفية من القائمة", roomsFull:"ممتلئة", roomsJustNow:"الآن",
    gamesTitle:"الألعاب", gamesPickTitle:"اختر لعبة وابدأ غرفة",
    gamesIntro:"كل لعبة تُلعب داخل غرفة بين لاعبين حقيقيين. الكويز والدومينو يحتاجان من 2 إلى 4، وارسم وخمّن من 2 إلى 6.",
    gamesNote:"تبدأ اللعبة من داخل الغرفة بعد دخول لاعبين متصلين على الأقل. أي لاعب حاضر يستطيع البدء وإنشاء جولة جديدة.",
    gamesPlayThis:"ابدأ غرفة بهذه اللعبة", gamesInRoom:"تُلعب داخل غرفة", gamesMinTwo:"لاعبان على الأقل",
    radioTitle:"الإذاعة", radioIntro:"إذاعات مغربية حقيقية تستمع إليها من المتصفح. لصوت الغرف مكان خاص أعلى الغرفة.",
    radioNowTitle:"بث مباشر", radioNote:"هذه روابط بث عمومية للإذاعات. إذا لم تعمل، فقد تكون الإذاعة متوقفة أو يكون المتصفح قد منع الصوت.", radioStop:"أوقف", radioPlay:"استمع", radioPlaying:"تستمع الآن",
    meTitle:"أنا", meIntro:"اسمك، اللغة، وما يعمل فعلياً في هذه المعاينة.",
    nickSave:"حفظ الاسم", nickSaved:"حُفظ الاسم", nickEmpty:"اكتب اسمك أولاً", renTitle:"غيّر الاسم", cancel:"إلغاء",
    meLang:"اللغة", meLimitsTitle:"ما يعمل وما لا يعمل",
    meLimitsBody:"يعمل فعلياً: الغرف، اللاعبون وحالتهم، المحادثة الكتابية، الألعاب الأربعة، والصوت داخل الغرف عبر LiveKit. لا يعمل: الفيديو، والحساب/المحفظة، والنشر في الموقع الحي.",
    lobbyToggle:"تظهر الغرفة في قائمة «غرف مباشرة الآن»",
    playerWord:"لاعب", nickAuto:"منحناك اسماً مؤقتاً، غيّره من «أنا»",
    prevBody:"هذه الصفحة ليست في الموقع الحي. الغرف والمحادثة والألعاب تعمل فعلياً بين الأجهزة عبر Supabase Realtime. الصوت داخل الغرف يعمل عبر LiveKit، والميكروفون يُفعَّل فقط إذا ضغطت عليه وسمحت للمتصفح.",
    rdHit:"أغاني وبوب مغربي", rdMars:"رياضة وتعليق", rdMedina:"أغاني وأخبار", rdMfm:"موسيقى مغربية", rdManarat:"قرآن وبرامج", rdPlus:"أغاني سوس",
    navAria:"التنقل الرئيسي"
  },
  fr: {
    navHome:"Accueil", navRooms:"Salles", navGames:"Jeux", navRadio:"Radio", navMe:"Moi",
    brandSub:"Salles · Jeux · Radio",
    heroTitle:"Une salle vocale, un micro, et du monde qui parle",
    heroSub:"Entre dans une salle, prends un siège micro, parle aux gens qui écoutent. Chat, présence, cadeaux et coins : tout y est, et les jeux se lancent depuis la salle.",
    browseRooms:"Voir les salles", browseGames:"Voir les jeux", seeAll:"Tout voir", refresh:"Actualiser",
    homeLiveTitle:"Salles ouvertes",
    homeLiveEmpty:"Aucune salle ouverte. Crée-en une et envoie le code à tes amis.",
    roomsAvailTitle:"Salles disponibles maintenant",
    roomsAvailSub:"Liste en direct: elle montre seulement les salles que d'autres personnes ont ouvertes à l'instant. Aucune salle de démo n'est préchargée.",
    roomsAvailEmpty:"Aucune salle ouverte pour le moment",
    roomsAvailEmptySub:"Les salles n'existent que quand quelqu'un en crée une ou rejoint avec un code. Crée la tienne ou saisis le code d'un ami.",
    roomsMore:"autres salles dans « Salles »", joinCodeBtn:"Rejoindre avec un code",
    roomsTitle:"Salles", roomsLiveTitle:"Salles ouvertes", roomsLiveWord:"salle(s)",
    roomsIntro:"Ces salles sont réelles : quelqu'un les a ouvertes maintenant depuis son appareil, et la liste se met à jour toute seule.",
    roomsNote:"La liste se construit sur le même serveur (Supabase Realtime). Une salle disparaît après 20 s d'inactivité. Le code suffit pour entrer.",
    roomsEmpty:"Aucune salle ouverte pour l'instant",
    roomsEmptySub:"Tu peux en créer une en une minute, ou saisir un code que tu as reçu.",
    roomsStartTitle:"Pas de salle ?", roomsStartBody:"Crée une salle, mets ton nom et partage le code ou le lien. Le premier arrivé devient l'hôte de la salle, et n'importe quel joueur présent peut choisir et lancer la partie.",
    roomsFree:"libre", roomsPlayers:"joueur(s)", roomsGame:"Jeu :", roomsJoin:"Entrer", roomsMine:"Ta salle", roomsHost:"Hôte",
    roomsHiddenMine:"masquée de la liste", roomsFull:"complète", roomsJustNow:"maintenant",
    gamesTitle:"Jeux", gamesPickTitle:"Choisis un jeu et crée une salle",
    gamesIntro:"Chaque jeu se joue dans une salle, entre vrais joueurs sur des appareils différents. Quiz et dominos : 2 à 4. Dessine et devine : 2 à 6.",
    gamesNote:"La partie démarre dans la salle quand au moins 2 joueurs sont connectés. N'importe quel joueur présent peut lancer et relancer une manche.",
    gamesPlayThis:"Créer une salle avec ce jeu", gamesInRoom:"se joue dans une salle", gamesMinTwo:"2 joueurs minimum",
    radioTitle:"Radio", radioIntro:"De vraies radios marocaines dans le navigateur. La voix des salles a sa propre section, en haut de la salle.",
    radioNowTitle:"En direct", radioNote:"Ce sont des flux publics. Si ça ne démarre pas, la radio est peut-être coupée ou le navigateur bloque l'audio.", radioStop:"Stop", radioPlay:"Écouter", radioPlaying:"En écoute",
    meTitle:"Moi", meIntro:"Ton nom, la langue, et ce qui marche vraiment dans cette prévisualisation.",
    nickSave:"Enregistrer le nom", nickSaved:"Nom enregistré", nickEmpty:"Écris ton nom d'abord", renTitle:"Changer le nom", cancel:"Annuler",
    meLang:"Langue", meLimitsTitle:"Ce qui marche et ce qui ne marche pas",
    meLimitsBody:"Ça marche : salles, joueurs et leur état, chat écrit, les 4 jeux, et la voix dans les salles via LiveKit. Pas encore : la vidéo, le compte/portefeuille, et la publication sur le site en ligne.",
    lobbyToggle:"Afficher ma salle dans « Salles ouvertes »",
    playerWord:"Joueur", nickAuto:"Nom temporaire donné, change-le dans « Moi »",
    prevBody:"Cette page n'est pas le site en ligne. Salles, chat et jeux fonctionnent vraiment entre appareils via Supabase Realtime. La voix passe par LiveKit, et le micro ne s'ouvre que si tu le touches et autorises le navigateur.",
    rdHit:"Pop et tubes marocains", rdMars:"Sport et commentaire", rdMedina:"Musique et infos", rdMfm:"Musique marocaine", rdManarat:"Coran et émissions", rdPlus:"Musique du Souss",
    navAria:"Navigation principale"
  },
  en: {
    navHome:"Home", navRooms:"Rooms", navGames:"Games", navRadio:"Radio", navMe:"Me",
    brandSub:"Rooms · Games · Radio",
    heroTitle:"A voice room, a mic, and people talking",
    heroSub:"Join a room, take a mic seat, talk to the people listening. Chat, presence, gifts and coins are all in, and games start from inside the room.",
    browseRooms:"Browse rooms", browseGames:"See games", seeAll:"See all", refresh:"Refresh",
    homeLiveTitle:"Rooms open now",
    homeLiveEmpty:"No room open right now. Create one and send the code to your friends.",
    roomsAvailTitle:"Rooms available now",
    roomsAvailSub:"Live list: it only shows rooms other people have open right now. No seeded or demo rooms exist in this app.",
    roomsAvailEmpty:"No room open right now",
    roomsAvailEmptySub:"Rooms only exist once someone creates one or joins with a code. Start one now, or enter a friend's code.",
    roomsMore:"more rooms in Rooms", joinCodeBtn:"Join with a code",
    roomsTitle:"Rooms", roomsLiveTitle:"Rooms open now", roomsLiveWord:"room(s)",
    roomsIntro:"These rooms are real: someone opened them right now from their device, and the list updates itself.",
    roomsNote:"The list is built from room announcements on the same server (Supabase Realtime). A room drops off after 20 s of silence. The code alone is enough to join.",
    roomsEmpty:"No open room right now",
    roomsEmptySub:"You can start one in a minute, or type a code you were given.",
    roomsStartTitle:"No room?", roomsStartBody:"Create one, set your name and share the code or link. The first one in becomes the room host, and any player present can pick and start the game.",
    roomsFree:"free", roomsPlayers:"player(s)", roomsGame:"Game:", roomsJoin:"Join", roomsMine:"Your room", roomsHost:"Host",
    roomsHiddenMine:"hidden from list", roomsFull:"full", roomsJustNow:"now",
    gamesTitle:"Games", gamesPickTitle:"Pick a game and start a room",
    gamesIntro:"Every game is played inside a room, between real players on different devices. Quiz and dominoes: 2 to 4. Draw and guess: 2 to 6.",
    gamesNote:"A game starts inside the room once at least 2 players are connected. Any player present can start or restart a round.",
    gamesPlayThis:"Start a room with this game", gamesInRoom:"played inside a room", gamesMinTwo:"2 players minimum",
    radioTitle:"Radio", radioIntro:"Real Moroccan radio in the browser. Room voice has its own panel at the top of the room.",
    radioNowTitle:"Live", radioNote:"These are public streams. If one does not start, the station may be down or the browser blocked the audio.", radioStop:"Stop", radioPlay:"Listen", radioPlaying:"Playing",
    meTitle:"Me", meIntro:"Your name, the language, and what really works in this preview.",
    nickSave:"Save name", nickSaved:"Name saved", nickEmpty:"Type your name first", renTitle:"Change name", cancel:"Cancel",
    meLang:"Language", meLimitsTitle:"What works and what does not",
    meLimitsBody:"Working: rooms, players and their live state, written chat, the 4 games, and voice inside rooms over LiveKit. Not yet: video, the account/wallet, and publishing on the live site.",
    lobbyToggle:"Show my room in \"Rooms open now\"",
    playerWord:"Player", nickAuto:"Temporary name given, change it in \"Me\"",
    prevBody:"This page is not the live site. Rooms, chat and games really work across devices through Supabase Realtime. Voice runs over LiveKit, and the mic only opens when you tap it and allow the browser.",
    rdHit:"Moroccan pop", rdMars:"Sport and commentary", rdMedina:"Music and news", rdMfm:"Moroccan music", rdManarat:"Quran and shows", rdPlus:"Souss music",
    navAria:"Main navigation"
  }
};
Object.keys(I18N_APP).forEach(function(l){
  if(!I18N[l]) I18N[l] = {};
  Object.keys(I18N_APP[l]).forEach(function(k){ I18N[l][k] = I18N_APP[l][k]; });
/* ===== v3: نصوص المرحلة ===== */
var I18N_STAGE = {
  ar: {
    stageTitle:"المرحلة · مقاعد الميكروفون", micAsk:"طلب الميكروفون", handAsk:"طلب الكلمة", leaveSeat:"اترك المقعد",
    seatFreeShort:"مقعد", seatLockedShort:"مغلق", seatCount:"{a} مقعد", seatTaken:"هذا المقعد مشغول، اختر مقعداً آخر.",
    seatLocked:"المقعد مغلق من المسؤول.", seatAsked:"طلبك وصل للمسؤول، انتظر قليلاً.",
    seatHere:"أنت في هذا المقعد.", listening:"يستمعون", speaking:"على الميكروفون", pending:"طلبات",
    shEmptyTitle:"مقعد فارغ", shLockedTitle:"مقعد مغلق", shMineTitle:"مقعدك", shOtherTitle:"مقعد",
    shSit:"اجلس على هذا المقعد", shAskMicSit:"🎤 طلب الميكروفون — اجلس على الميكروفون", shLock:"أغلق هذا المقعد", shUnlock:"افتح هذا المقعد",
    shGrant:"اسمح بالصوت 🎙️", shRevoke:"اقطع الصوت 🔇", shKick:"أخرج من المقعد", shRemovePlayer:"أزل اللاعب نهائياً", shGhostSeat:"هذا المقعد للاعب لم يدخل أو انقطع اتصاله.", pRemove:"أزل", playerRemoved:"أُزيل اللاعب من الغرفة", adminRemoved:"أُزيل اللاعب بطلب المشرف", adminSeatCleared:"تفرّغ المقعد بطلب المشرف", adminReqSent:"تُرسل طلب التحييد للمضيف", adminDenied:"ليس لديك صلاحية الإشراف", shAdminKick:"فرّغ المقعد (مشرف)", shAdminRemove:"أزل اللاعب (مشرف)", pAdminRemove:"أزل (مشرف)", shLove:"أرسل ❤️", shClose:"أغلق", shMoveSeat:"نقل إلى مقعد آخر", shMoveTo:"المقعد الوجهة", seatMoved:"نُقل العضو إلى مقعده الجديد.", seatMoveBad:"لا يمكن النقل إلى ذلك المقعد.", roleHost:"المضيف", roleMod:"مشرف", roleSpeaker:"متحدث", roleListener:"مستمع",
    micNoSeat:"تحتاج إلى مقعد في المرحلة قبل الميكروفون.", micPending:"طلب الميكروفون الخاص بك يُنتظر الموافقة.",
    micGranted:"اسمح لك المسؤول بالصوت. تحدث الآن.", micRevoked:"قطع المسؤول الصوت.",
    handOn:"وصل طلب الكلمة.", handOff:"أُلغي طلب الكلمة.",
    stageMeta:"{a} على الميكروفون · {b} يستمعون", micOn:"أوقف الميكروفون", micOff:"فعّل الميكروفون", micOn2:"الميكروفون مفعّل"
  },
  fr: {
    stageTitle:"Scène · sièges micro", micAsk:"Demander le micro", handAsk:"Demander la parole", leaveSeat:"Quitter le siège",
    seatFreeShort:"siège", seatLockedShort:"fermé", seatCount:"{a} sièges", seatTaken:"Siège déjà pris, prends-en un autre.",
    seatLocked:"Siège fermé par l'hôte.", seatAsked:"Demande envoyée à l'hôte.",
    seatHere:"Tu es sur ce siège.", listening:"à l'écoute", speaking:"au micro", pending:"demandes",
    shEmptyTitle:"Siège libre", shLockedTitle:"Siège fermé", shMineTitle:"Ton siège", shOtherTitle:"Siège",
    shSit:"Prendre ce siège", shAskMicSit:"🎤 Demander le micro — s'asseoir ici", shLock:"Fermer ce siège", shUnlock:"Ouvrir ce siège",
    shGrant:"Autoriser le micro 🎙️", shRevoke:"Couper le micro 🔇", shKick:"Retirer du siège", shRemovePlayer:"Retirer le joueur complètement", shGhostSeat:"Siège d'un joueur jamais entré ou déconnecté.", pRemove:"Retirer", playerRemoved:"Joueur retiré du salon", shLove:"Envoyer ❤️", shClose:"Fermer", shMoveSeat:"Déplacer vers un autre siège", shMoveTo:"Siège de destination", seatMoved:"Le membre a été déplacé.", seatMoveBad:"Déplacement impossible vers ce siège.", roleHost:"Hôte", roleMod:"Modérateur", roleSpeaker:"Intervenant", roleListener:"Auditeur",
    micNoSeat:"Prends un siège avant le micro.", micPending:"Ta demande de micro attend l'hôte.",
    micGranted:"L'hôte t'a autorisé. Parle.", micRevoked:"Le micro a été coupé par l'hôte.",
    handOn:"Demande de parole envoyée.", handOff:"Demande retirée.",
    stageMeta:"{a} au micro · {b} à l'écoute", micOn:"Couper le micro", micOff:"Activer le micro", micOn2:"Micro actif"
  },
  en: {
    stageTitle:"Stage · mic seats", micAsk:"Ask for mic", handAsk:"Raise hand", leaveSeat:"Leave seat",
    seatFreeShort:"seat", seatLockedShort:"closed", seatCount:"{a} seats", seatTaken:"Seat taken, grab another one.",
    seatLocked:"Seat closed by the host.", seatAsked:"Request sent to the host.",
    seatHere:"You are on this seat.", listening:"listening", speaking:"on mic", pending:"requests",
    shEmptyTitle:"Free seat", shLockedTitle:"Closed seat", shMineTitle:"Your seat", shOtherTitle:"Seat",
    shSit:"Take this seat", shAskMicSit:"🎤 Request mic — sit here", shLock:"Close this seat", shUnlock:"Open this seat",
    shGrant:"Allow mic 🎙️", shRevoke:"Mute 🔇", shKick:"Remove from seat", shRemovePlayer:"Remove player completely", shGhostSeat:"This seat belongs to a player who never entered or disconnected.", pRemove:"Remove", playerRemoved:"Player removed from the room", shLove:"Send ❤️", shClose:"Close", shMoveSeat:"Move to another seat", shMoveTo:"Destination seat", seatMoved:"Member moved to the new seat.", seatMoveBad:"Cannot move to that seat.", roleHost:"Host", roleMod:"Moderator", roleSpeaker:"Speaker", roleListener:"Listener",
    micNoSeat:"Take a seat first.", micPending:"Your mic request is waiting for the host.",
    micGranted:"The host allowed your mic. Talk.", micRevoked:"The host muted you.",
    handOn:"Hand raised.", handOff:"Hand lowered.",
    stageMeta:"{a} on mic · {b} listening", micOn:"Mute", micOff:"Unmute", micOn2:"Mic on"
  }
};
Object.keys(I18N_STAGE).forEach(function(l){
  if(!I18N[l]) I18N[l] = {};
  Object.keys(I18N_STAGE[l]).forEach(function(k){ I18N[l][k] = I18N_STAGE[l][k]; });
});

});


var I18N_G3 = {
  ar: {
    ludoName:"لودو المسار", ludoSub:"مسار واحد سريع، 2-4 لاعبين. زهر واحد ويمرون",
    hcName:"كارت كبير", hcSub:"كوتشينة سريعة: أكبر كارطة تأخذ النقطة",
    spName:"من أسرع", spSub:"سباق إدقاق: من كيلقط أول واحد",
    rollDice:"دوز الزهر", ludoYou:"دورك، دوز الزهر", ludoTurn:"دور {n}…",
    youAre:"أنت", ludoCap:"فرقو 3 خطوات لور",
    hcWait:"كل واحد كيسحب كارطة…", hcWin:"{n} أخذ الجولة", hcTap:"سحب كارطة",
    hcDrew:"سحبت، انتظر الباقيين…", hcRoundDone:"انتهت الجولة",
    spGo:"لقط!", spWait:"ننتظرك…", spWin:"{n} كان أسرع", spWrong:"ليس هي",
    nextRound:"الجولة التالية",
    giftTitle:"هدايا الغرفة", giftCoin:"العملات", giftDemo:"عملات افتراضية، ليست نقوداً حقيقية ولا شراء.",
    gRose:"وردة", gDrum:"دقة", gCrown:"تاج", giftSent:"أرسلت {g} إلى {n}", giftNoCoins:"العملات غير كافية", giftServerErr:"تعذّرت العملية الآن ({e}). لم يتم أي خصم؛ أعد المحاولة.",
    dakkaBtn:"دقة مراكشية", dakkaOff:"أوقف الدقة", dakkaNote:"تسمعها عندك فقط، وليس في الغرفة."
  },
  fr: {
    ludoName:"Ludo express", ludoSub:"Une piste rapide, 2 à 4 joueurs, un dé",
    hcName:"Haute carte", hcSub:"Cartes rapides: la plus haute carte gagne le point",
    spName:"Le plus rapide", spSub:"Duels de réflexes: le premier à taper",
    rollDice:"Lancer le dé", ludoYou:"À toi, lance le dé", ludoTurn:"Tour de {n}…",
    youAre:"toi", ludoCap:"renvoyé 3 cases en arrière",
    hcWait:"Chacun tire une carte…", hcWin:"{n} gagne la manche", hcTap:"Tirer une carte",
    hcDrew:"Carte tirée, attends les autres…", hcRoundDone:"Manche terminée",
    spGo:"Tape !", spWait:"En attente…", spWin:"{n} a été plus rapide", spWrong:"Raté",
    nextRound:"Manche suivante",
    giftTitle:"Cadeaux du salon", giftCoin:"Coins", giftDemo:"Pièces virtuelles, pas d'argent réel.",
    gRose:"Rose", gDrum:"Darbouka", gCrown:"Couronne", giftSent:"{g} envoyé à {n}", giftNoCoins:"Pas assez de coins", giftServerErr:"Opération impossible maintenant ({e}). Aucun débit ; réessayez.",
    dakkaBtn:"Dakka marrakchie", dakkaOff:"Stop dakka", dakkaNote:"Tu l'entends seulement chez toi."
  },
  en: {
    ludoName:"Ludo track", ludoSub:"One fast track, 2 to 4 players, one die",
    hcName:"High card", hcSub:"Fast cards: the highest card takes the point",
    spName:"Fastest tap", spSub:"Reflex duels: first correct tap wins",
    rollDice:"Roll the die", ludoYou:"Your turn, roll", ludoTurn:"{n}'s turn…",
    youAre:"you", ludoCap:"kicked back 3 steps",
    hcWait:"Everyone draws a card…", hcWin:"{n} takes the round", hcTap:"Draw a card",
    hcDrew:"Drawn, waiting for the rest…", hcRoundDone:"Round done",
    spGo:"Tap!", spWait:"Waiting…", spWin:"{n} was faster", spWrong:"Not that one",
    nextRound:"Next round",
    giftTitle:"Room gifts", giftCoin:"Coins", giftDemo:"Virtual coins, not real money, no purchases.",
    gRose:"Rose", gDrum:"Darbouka", gCrown:"Crown", giftSent:"{g} sent to {n}", giftNoCoins:"Not enough coins", giftServerErr:"Operation failed just now ({e}). Nothing was charged; please retry.",
    dakkaBtn:"Marrakech dakka", dakkaOff:"Stop dakka", dakkaNote:"You only hear it on your device."
  }
};
Object.keys(I18N_G3).forEach(function(l){
  if(!I18N[l]) I18N[l] = {};
  Object.keys(I18N_G3[l]).forEach(function(k){ I18N[l][k] = I18N_G3[l][k]; });
});

/* =========================================================
   ترجمة الهدايا الجديدة: المستلم + الكمية + المجموع + أسماء مغربية
   ========================================================= */
var I18N_GF = {
  ar: {
    giftToLbl:"لمن؟", giftQtyLbl:"الكمية؟", giftTotalLbl:"المجموع", giftSendBtn:"أرسل الهدية",
    giftPickFirst:"اختر هدية", giftPickPerson:"اختر شخصاً على الميكروفون", giftNoTarget:"لم يُختَر أي شخص على الميكروفون",
    giftNeedRoom:"تحتاج إلى أن تكون في غرفة لإرسال هدية", giftRecipientsEmpty:"لا يوجد أي شخص جالس على الميكروفون",
    giftSentVerb:"أرسل", giftTo:"لـ", giftReceived:"مجموع الهدايا في هذه الجلسة",
    giftSessionNote:"يظهر مجموع هذه الجلسة عند الجميع على الميكروفون · العملات تجريبية، ليست نقوداً",
    giftQtyCount:"الكمية", giftNotEnough:"العملات غير كافية لهذه الكمية",
    gRose:"وردة", gDrum:"دقة / تعريجة", gCrown:"تاج",
    giftTeapot:"براد أتاي بالنعناع", giftTea:"شاي", giftHoney:"عسل حر", giftDice:"زهر",
    giftTray:"سيني نحاسي", giftTajine:"طاجن", giftStar:"نجمة", giftHorse:"عودة · عود",
    giftZellige:"زليج فاسي", giftOud:"عود (آلة)", giftKasbah:"قصبة", giftKaftan:"قفطان",
    giftBabouche:"بلغة ذهبية", giftBabMarrakech:"باب مراكش", giftCar:"سيارة فاخرة",
    shGiftCount:"عدد الهدايا", shGiftTotal:"قيمة الهدايا", shGiftLast:"آخر هدية", shGiftNone:"لم يتلقَّ أي هدية",
    shGiftSend:"أرسل هدية"
  },
  fr: {
    giftToLbl:"Pour qui ?", giftQtyLbl:"Quantité", giftTotalLbl:"Total", giftSendBtn:"Envoyer",
    giftPickFirst:"Choisis un cadeau", giftPickPerson:"Choisis quelqu'un au micro", giftNoTarget:"Aucun destinataire choisi",
    giftNeedRoom:"Tu dois être dans un salon", giftRecipientsEmpty:"Personne au micro",
    giftSentVerb:"a envoyé", giftTo:"à", giftReceived:"Cadeaux reçus cette session",
    giftSessionNote:"Total de la session, visible par tous · coins de démo, pas d'argent",
    giftQtyCount:"Quantité", giftNotEnough:"Pas assez de coins pour cette quantité",
    gRose:"Rose", gDrum:"Darbouka", gCrown:"Couronne",
    giftTeapot:"Théière à la menthe", giftTea:"Thé", giftHoney:"Miel pur", giftDice:"Dé",
    giftTray:"Plateau en cuivre", giftTajine:"Tajine", giftStar:"Étoile", giftHorse:"Cheval",
    giftZellige:"Zellige de Fès", giftOud:"Oud", giftKasbah:"Kasbah", giftKaftan:"Caftan",
    giftBabouche:"Babouche dorée", giftBabMarrakech:"Porte de Marrakech", giftCar:"Voiture de luxe",
    shGiftCount:"Cadeaux reçus", shGiftTotal:"Valeur reçue", shGiftLast:"Dernier cadeau", shGiftNone:"Aucun cadeau",
    shGiftSend:"Envoyer un cadeau"
  },
  en: {
    giftToLbl:"To who?", giftQtyLbl:"Quantity", giftTotalLbl:"Total", giftSendBtn:"Send gift",
    giftPickFirst:"Pick a gift", giftPickPerson:"Pick someone on mic", giftNoTarget:"No recipient selected",
    giftNeedRoom:"Join a room first", giftRecipientsEmpty:"Nobody on mic yet",
    giftSentVerb:"sent", giftTo:"to", giftReceived:"Gifts received this session",
    giftSessionNote:"Session total, shared with everyone in the room · demo coins, not money",
    giftQtyCount:"Quantity", giftNotEnough:"Not enough coins for this quantity",
    gRose:"Rose", gDrum:"Darbouka", gCrown:"Crown",
    giftTeapot:"Mint teapot", giftTea:"Tea", giftHoney:"Pure honey", giftDice:"Dice",
    giftTray:"Copper tray", giftTajine:"Tajine", giftStar:"Star", giftHorse:"Horse",
    giftZellige:"Fez zellige", giftOud:"Oud", giftKasbah:"Kasbah", giftKaftan:"Kaftan",
    giftBabouche:"Golden babouche", giftBabMarrakech:"Marrakech gate", giftCar:"Luxury car",
    shGiftCount:"Gifts received", shGiftTotal:"Total value", shGiftLast:"Last gift", shGiftNone:"No gifts yet",
    shGiftSend:"Send a gift"
  }
};
Object.keys(I18N_GF).forEach(function(l){
  if(!I18N[l]) I18N[l] = {};
  Object.keys(I18N_GF[l]).forEach(function(k){ I18N[l][k] = I18N_GF[l][k]; });
});

/* =========================================================
   ترجمة إضافية: كروت الألعاب + جدول اللعب + الحالة الصوتية
   ========================================================= */
var I18N_G2 = {
  ar: {
    gamesLibTitle:"اختر لعبة وادخل", gamesLibSub:"كل لعبة تُلعب في غرفة بين أشخاص حقيقيين. يبدأ اللعب فقط عندما يكون اثنان في الداخل.",
    glPlayers:"{n} لاعب", glFast:"سريع", glParty:"جماعي",
    glEnter:"ادخل اللعبة", glSeeRooms:"عرض الغرف",
    rbTitle:"جدول اللعب", roundWord:"الجولة",
    rbHint:"من ليس في اللعبة يتفرج. يُطبَّق التبديل مع الجولة التالية.",
    rbHintLive:"الجولة جارية. إذا أردت اللعب، ادخل في قائمة الجولة التالية.",
    rbIn:"في اللعبة", rbWatch:"يتفرج",
    rbJoin:"ادخل الجولة التالية", rbQueued:"أنت في قائمة الجولة التالية…", rbQueueNote:"عند انتهاء هذه الجولة، تدخل مع المجموعة.",
    rbOut:"تفرّج هذه الجولة فقط", rbInBtn:"ارجع للعب", rbDetails:"التفاصيل",
    rbQueueOk:"دخلت في قائمة الجولة التالية",
    specTitle:"أنت تتفرج في هذه الجولة", specHint:"اللعبة تعمل الآن. إذا أردت اللعب، سجّل نفسك في الجولة التالية.",
    rbOutOk:"أصبحت متفرجاً فقط", rbBackOk:"عدت للعب",
    leaveGame:"اخرج من اللعبة", youShort:"أنت",
    voiceMicOffHint:"الميكروفون متوقف. فعّله ليسمعك الأشخاص في الغرفة.",
    voiceConnectingNote:"جارٍ الاتصال بالصوت… تحتاج إلى السماح للمتصفح بالميكروفون.",
    voiceRetry:"أعد محاولة الصوت",
    joinToast:"{n} دخل الغرفة", leaveToast:"{n} خرج من الغرفة"
  },
  fr: {
    gamesLibTitle:"Choisis un jeu et entre", gamesLibSub:"Chaque jeu se joue dans un salon entre vraies personnes. Ça démarre dès qu'il y a deux joueurs.",
    glPlayers:"{n} joueurs", glFast:"rapide", glParty:"à plusieurs",
    glEnter:"Entrer dans le jeu", glSeeRooms:"Voir les salons",
    rbTitle:"Table de jeu", roundWord:"Manche",
    rbHint:"Ceux qui ne jouent pas regardent. Le changement s'applique à la manche suivante.",
    rbHintLive:"Manche en cours. Pour jouer, inscris-toi pour la suivante.",
    rbIn:"En jeu", rbWatch:"Spectateur",
    rbJoin:"Entrer à la manche suivante", rbQueued:"Tu es sur la liste…", rbQueueNote:"Tu entres dès la fin de cette manche.",
    rbOut:"Regarder seulement cette manche", rbInBtn:"Rejouer", rbDetails:"Détails",
    rbQueueOk:"Inscrit pour la manche suivante",
    specTitle:"Tu regardes cette manche", specHint:"La partie est en cours. Inscris-toi pour la manche suivante.",
    rbOutOk:"Tu es en spectateur", rbBackOk:"Tu rejoues",
    leaveGame:"Quitter le jeu", youShort:"toi",
    voiceMicOffHint:"Micro coupé. Active-le pour qu'on t'entende.",
    voiceConnectingNote:"Connexion audio… autorise le micro dans le navigateur.",
    voiceRetry:"Réessayer l'audio",
    joinToast:"{n} a rejoint", leaveToast:"{n} est parti"
  },
  en: {
    gamesLibTitle:"Pick a game and jump in", gamesLibSub:"Every game runs in a room between real people. It starts once two players are in.",
    glPlayers:"{n} players", glFast:"quick", glParty:"party",
    glEnter:"Enter the game", glSeeRooms:"See rooms",
    rbTitle:"Game table", roundWord:"Round",
    rbHint:"Anyone not playing watches. Changes apply from the next round.",
    rbHintLive:"Round in progress. Want in? Join the queue for the next one.",
    rbIn:"Playing", rbWatch:"Watching",
    rbJoin:"Join next round", rbQueued:"You're on the list…", rbQueueNote:"You're in as soon as this round ends.",
    rbOut:"Watch this round only", rbInBtn:"Play again", rbDetails:"Details",
    rbQueueOk:"You're queued for the next round",
    specTitle:"You are watching this round", specHint:"The round is live. Put yourself in for the next one.",
    rbOutOk:"You're watching now", rbBackOk:"You're back in",
    leaveGame:"Leave the game", youShort:"you",
    voiceMicOffHint:"Mic is off. Turn it on so the room hears you.",
    voiceConnectingNote:"Connecting audio… allow the mic in your browser.",
    voiceRetry:"Retry audio",
    joinToast:"{n} joined the room", leaveToast:"{n} left the room"
  }
};
Object.keys(I18N_G2).forEach(function(l){
  if(!I18N[l]) I18N[l] = {};
  Object.keys(I18N_G2[l]).forEach(function(k){ I18N[l][k] = I18N_G2[l][k]; });
});


var CONTENT = {
  ar:[
    {q:"ما هي عاصمة المغرب؟", a:["الرباط","الدار البيضاء","مراكش"], c:0},
    {q:"كم قارة في العالم؟", a:["5","6","7"], c:2},
    {q:"ما أكبر محيط في العالم؟", a:["المحيط الأطلسي","المحيط الهادئ","المحيط الهندي"], c:1},
    {q:"من كتب رواية «الخبز الحافي»؟", a:["محمد شكري","الطاهر بن جلون","عبد الله العروي"], c:0},
    {q:"كم يوماً في السنة الكبيسة؟", a:["365","366","364"], c:1},
    {q:"ما أطول نهر في إفريقيا؟", a:["الكونغو","النيل","النيجر"], c:1},
    {q:"ما الحيوان المعروف بـ«سفينة الصحراء»؟", a:["الجمل","الحصان","الفيل"], c:0},
    {q:"أين يوجد جامع الكتبية؟", a:["مراكش","فاس","طنجة"], c:0}
  ],
  fr:[
    {q:"Quelle est la capitale du Maroc ?", a:["Rabat","Casablanca","Marrakech"], c:0},
    {q:"Combien y a-t-il de continents ?", a:["5","6","7"], c:2},
    {q:"Quel est le plus grand océan ?", a:["L'Atlantique","Le Pacifique","L'Indien"], c:1},
    {q:"Qui a écrit « Le Pain nu » ?", a:["Mohamed Choukri","Tahar Ben Jelloun","Abdellah Laroui"], c:0},
    {q:"Combien de jours dans une année bissextile ?", a:["365","366","364"], c:1},
    {q:"Quel est le plus long fleuve d'Afrique ?", a:["Le Congo","Le Nil","Le Niger"], c:1},
    {q:"Quel animal est le « vaisseau du désert » ?", a:["Le chameau","Le cheval","L'éléphant"], c:0},
    {q:"Où se trouve la Koutoubia ?", a:["Marrakech","Fès","Tanger"], c:0}
  ],
  en:[
    {q:"What is the capital of Morocco?", a:["Rabat","Casablanca","Marrakech"], c:0},
    {q:"How many continents are there?", a:["5","6","7"], c:2},
    {q:"Which is the largest ocean?", a:["Atlantic","Pacific","Indian"], c:1},
    {q:"Who wrote “For Bread Alone”?", a:["Mohamed Choukri","Tahar Ben Jelloun","Abdellah Laroui"], c:0},
    {q:"How many days are in a leap year?", a:["365","366","364"], c:1},
    {q:"What is Africa's longest river?", a:["Congo","Nile","Niger"], c:1},
    {q:"Which animal is called the “ship of the desert”?", a:["Camel","Horse","Elephant"], c:0},
    {q:"Where is the Koutoubia mosque?", a:["Marrakech","Fes","Tangier"], c:0}
  ]
};

/* =========================================================
   2. حالة التطبيق
   ========================================================= */
var LS_LANG = "bjmp.lang", LS_NICK = "bjmp.nick", SS_PEER = "bjmp.peer", SS_JOIN = "bjmp.joined";
function store(k, v){ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){ return null; } }
function sstore(k, v){ try{ if(v===undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k,v); }catch(e){ return null; } }
function uid(){
  var a = new Uint8Array(9); (window.crypto || window.msCrypto).getRandomValues(a);
  return Array.prototype.map.call(a, function(b){ return ("0"+b.toString(16)).slice(-2); }).join("");
}
function now(){ return Date.now(); }

/* ===== هوية التبويب =====
   عندما تفتح تبويب جديد بـwindow.open ولا «نسخ التبويب»، المتصفح كينسخ sessionStorage،
   فالتبويبين يصبحون عندهم نفس الـpeerId وكل واحد كيطنش رسائل الآخر → الغرفة تبقى 1 لاعب.
   هنا كنعطيو هوية جديدة لأي تبويب غير الأصل. */
function rotateIdentity(){
  app.peerId = uid();
  sstore(SS_PEER, app.peerId);
  app.joined = false; app.hostId = null; app.version = 0; app.seen = {}; app.st = app.st;
  return app.peerId;
}
function dedupeIdentity(){
  var key = "bjmp.tab." + app.peerId;
  var wasUnload = sstore("bjmp.unloading");
  var prev = null;
  try{ prev = JSON.parse(store(key) || "null"); }catch(e){}
  if(wasUnload){ sstore("bjmp.unloading", ""); }
  else if(prev && prev.inst && prev.inst !== app.inst){
    rotateIdentity();
    key = "bjmp.tab." + app.peerId;
  }
  try{ store(key, JSON.stringify({ inst: app.inst, at: now() })); }catch(e){}
}
/* ===== حارس تبويب الغرفة =====
   «لاعب 548» الذي يبقى ديما في الغرفة هو غالبا تبويب منسي/مسترجع فنفس الجهاز:
   عندو نفس الاسم المحفوظة، والرابط ?room= يرجعو وحده إلى الغرفة وكيمشي كيبينغ.
   هنا كنسجلو فـlocalStorage من أول تبويب داخل الغرفة (peer + آخر نبضة).
   تبويب آخر بنفس الرابط ما يدخلش وحده إلا بقي الأول يعمل (نبضة طرية)،
   غير يبقى فالرئيسية والكود معمر — الدخول بالضغط يبقى ممكن.
   التبويبات ?seat=2 (لاعب 2 الصريح) ما يُسجَّلوش وما كيتحجبوش. */
var RTAB_FRESH_MS = 30000;
function rtabKey(code){ return "bjmp.rtab." + code; }
function rtabRegister(code){
  if(!code || app.seat) return;
  try{ store(rtabKey(code), JSON.stringify({ peer:app.peerId, inst:app.inst, seat:false, at:now() })); }catch(e){}
}
function rtabClearMine(){
  if(!app.code || app.seat) return;
  try{
    var rec = JSON.parse(store(rtabKey(app.code)) || "null");
    if(rec && rec.peer === app.peerId) localStorage.removeItem(rtabKey(app.code));
  }catch(e){}
}
function rtabActiveOther(code){
  if(!code || app.seat) return false;
  try{
    var rec = JSON.parse(store(rtabKey(code)) || "null");
    if(!rec || rec.seat || !rec.peer) return false;
    if(rec.peer === app.peerId) return false;
    return (now() - (Number(rec.at) || 0)) < RTAB_FRESH_MS;
  }catch(e){ return false; }
}
window.addEventListener("pagehide", function(){ try{ sstore("bjmp.unloading", "1"); }catch(e){} sendBye(); });
window.addEventListener("beforeunload", function(){ try{ sstore("bjmp.unloading", "1"); }catch(e){} sendBye(); });
window.addEventListener("pageshow", function(ev){
  /* رجوع من bfcache: السوكيت مات غالبا، نعاودو الاتصال بنفس الهوية */
  if(ev.persisted && app.code && (!app.ws || app.ws.readyState !== 1)) netConnect(app.code);
});

var app = {
  lang: (store(LS_LANG) || "ar"),
  nick: (store(LS_NICK) || ""),
  screen: "home",
  peerId: sstore(SS_PEER) || (function(){ var id = uid(); sstore(SS_PEER, id); return id; })(),
  joinedAt: Number(sstore(SS_JOIN) || 0) || (function(){ var t = now(); sstore(SS_JOIN, String(t)); return t; })(),
  code: null,
  isHost: false,
  seat: false,       /* تبويب ثاني لنفس الجهاز (?seat=2) */
  inst: uid(),       /* هوية هذا التحميل للصفحة (كشف التبويب المنسوخ) */
  hostId: null,
  hostSeen: 0,
  st: null,          /* آخر snapshot رسمي */
  version: 0,
  selGame: "xo",
  seen: {},          /* peerId -> آخر مرة استمعناه */
  ws: null,
  conn: "idle",
  joined: false,
  ref: 0,
  retry: 0,
  helloTimer: null,
  claimedAt: 0,
  dismissRound: null,  /* شاشة اللعبة مخفية بيد اللاعب */
  lastStateAt: 0,
  lastPingAt: 0,
  lastToastKey: "",
  lastToastAt: 0,
  sec: null,          /* أسرار الحكم: حجار الدومينو، كلمة الرسم (ليس فالsnapshot) */
  myHand: null,       /* الحجار الخاص بي (خاصة) */
  myWord: "",         /* الكلمة إلا كنت أنا كترسم */
  canvas: [],         /* خطوط الرسم الذي وصلوني */
  domSel: null,       /* حجرة مختارة كتستنى اختيار الجهة */
  handReqAt: 0, wordReqAt: 0, cvReqAt: 0,
  moveSeq: 0, pendingMove: null, moveSeen: {},
  chat: []            /* رسائل الشات فهذا الغرفة: فالذاكرة فقط، ما كتتسجلش */
};
if(!I18N[app.lang]) app.lang = "ar";

function t(key, vars){
  var d = I18N[app.lang] || I18N.ar;
  var s = (d[key] !== undefined) ? d[key] : (I18N.ar[key] !== undefined ? I18N.ar[key] : key);
  if(vars) for(var k in vars) s = s.split("{"+k+"}").join(vars[k]);
  return s;
}
function esc(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}
function $(id){ return document.getElementById(id); }
function showToast(msg){
  var el = $("toast"); el.textContent = msg; el.classList.add("on");
  clearTimeout(showToast._t); showToast._t = setTimeout(function(){ el.classList.remove("on"); }, 2400);
}

/* =========================================================
   3. اللغة والاتجاه
   ========================================================= */
function applyLang(){
  var d = I18N[app.lang];
  document.documentElement.lang = app.lang;
  document.documentElement.dir = d.dir;
  document.querySelectorAll("[data-i18n]").forEach(function(el){ el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach(function(el){ el.placeholder = t(el.dataset.i18nPh); });
  var _lb = $("langBtn"); if(_lb) _lb.textContent = app.lang.toUpperCase();
  renderChat._sig = null;
  if($("joinPanel") && !$("joinPanel").hidden) renderJoinPanel();
  var list = $("notesList");
  if(list) list.innerHTML = '<li><span class="k">✓</span> ' + esc(t("notesWork")) + '</li>' +
                   '<li><span class="k">👥</span> ' + esc(t("notesSolo")) + '</li>' +
                   '<li><span class="k">…</span> ' + esc(t("notesPend")) + '</li>';
  paintConn();
  if(app.screen === "room"){ renderRoom(); try{ renderVoice(); }catch(e){} }
  if(app.screen === "game") renderGame();
  var nl2 = $("notesList2"); if(nl2) nl2.innerHTML = "";
  lastHomeHtml = null; lastRoomsHtml = null;
  if(app.screen === "rooms") renderRoomsTab();
  if(app.screen === "games") renderGamesTab();
  if(app.screen === "radio") renderRadioTab();
  if(app.screen === "me") renderMeTab();
  if(app.screen === "msgs") { try{ renderMsgsTab(); }catch(e){} }
  renderHomeRooms(); paintLobbyUi();
}
(function(){ var _lb2 = $("langBtn"); if(!_lb2) return; _lb2.addEventListener("click", function(){
  var order = ["ar","fr","en"];
  app.lang = order[(order.indexOf(app.lang)+1) % 3];
  store(LS_LANG, app.lang);
  applyLang();
}); })();

/* =========================================================
   4. الشبكة — Supabase Realtime Broadcast (بدون مكتبة)
   ========================================================= */
function topicFor(code){ return "realtime:" + CHAN_PREFIX + code; }

function send(obj){
  if(!app.ws || app.ws.readyState !== 1 || !app.joined) return false;
  try{
    app.ws.send(JSON.stringify({
      topic: topicFor(app.code), event: "broadcast",
      payload: { type: "broadcast", event: "m", payload: obj }, ref: String(++app.ref)
    }));
    return true;
  }catch(e){ return false; }
}

/* ===== حركات اللاعبين الموثوقة: إعادة صيفط حتى التأكيد =====
   المضيف كيحفظ كل seq شافو: الحركة المكررة كيتجاوب عليها بالتأكيد
   دون ما تتأعد (مهم خصوصاً فالسحب الخاص بـ الدومينو والرمي فاللودو). */
var MOVE_TYPES = { xo:1, ludo:1, hc:1, sp:1, ans:1, domplay:1, domdraw:1, dompass:1, dguess:1, rematch:1, start:1 };
function sendMove(obj){
  if(!obj || !obj.t || app.isHost) return false;
  obj.from = app.peerId;
  if(!obj.seq) obj.seq = app.peerId + "-" + (++app.moveSeq) + "-" + now().toString(36);
  app.pendingMove = { msg: obj, until: now() + MOVE_RESEND_MS, next: now() + MOVE_RETRY_MS };
  send(obj);
  return true;
}
function clearPendingMove(seq){
  if(app.pendingMove && (!seq || app.pendingMove.msg.seq === seq)) app.pendingMove = null;
}
function moveResendTick(){
  var p = app.pendingMove; if(!p) return;
  var tn = now();
  if(tn > p.until){ app.pendingMove = null; return; }
  if(app.conn === "live" && app.joined && tn >= p.next){ p.next = tn + MOVE_RETRY_MS; send(p.msg); }
}
function sendMoveAck(m){
  if(!m || !m.seq || !m.from || m.from === app.peerId) return;
  send({ t:"moveack", from:app.peerId, to:m.from, seq:m.seq });
}
function dispatchHostMove(m){
  if(m.t === "start")  return hostStart(m);
  if(m.t === "xo") return hostXO(m);
  if(m.t === "ludo") return hostLudo(m);
  if(m.t === "hc") return hostHC(m);
  if(m.t === "sp") return hostSP(m);
  if(m.t === "ans") return hostAnswer(m);
  if(m.t === "rematch") return hostRematch(m);
  if(m.t === "domplay") return hostDomPlay(m);
  if(m.t === "domdraw") return hostDomDraw(m);
  if(m.t === "dompass") return hostDomPass(m);
  if(m.t === "dguess") return hostDrawGuess(m);
}

/* وداع عند الخروج: قبل ما يسد المتصفح الاتصال (pagehide/beforeunload) */
function sendBye(){
  if(!app.code || !app.joined || !app.ws || app.ws.readyState !== 1) return;
  try{ send({ t:"bye", from:app.peerId }); }catch(e){}
}

function setConn(s){
  app.conn = s; paintConn();
  if(app.screen === "room"){ renderRoom(); try{ renderVoice(); }catch(e){} }
  if(app.screen === "game") renderGame();
}

function paintConn(){
  var map = { idle:["", "connIdle"], connecting:["warn","connConnecting"], live:["live","connLive"],
              reconnecting:["warn","connReconnect"], offline:["dead","connOffline"] };
  var m = map[app.conn] || map.idle;
  var dot = $("connDot"), txt = $("connTxt"), pill = $("connPill");
  if(!dot || !txt || !pill) return;   /* العناصر ليس فالصفحة: ما نطيحوش */
  dot.className = "dot " + m[0];
  txt.textContent = t(m[1]);
  pill.setAttribute("data-conn", app.conn);
  /* نفس الحالة كتتقرا كجملة كاملة للقارئ الصوتي، ماشي غير «متصل» */
  pill.setAttribute("aria-label", t("connAria", { s: t(m[1]) }));
  pill.setAttribute("title", t("connAria", { s: t(m[1]) }));
}

function netConnect(code){
  netClose();
  app.code = code;
  rtabRegister(code);
  setConn("connecting");
  var ws;
  try{ ws = new WebSocket(WS_URL); }catch(e){ setConn("offline"); return; }
  app.ws = ws;
  var done = false;
  var openTimer = setTimeout(function(){ if(!done && app.ws === ws){ setConn("offline"); try{ ws.close(); }catch(e){} } }, 9000);

  ws.onopen = function(){
    done = true; clearTimeout(openTimer);
    try{
      ws.send(JSON.stringify({
        topic: topicFor(code), event: "phx_join",
        payload: { config: { broadcast: { self: false, ack: false }, presence: { key: app.peerId }, private: false } },
        ref: "join"
      }));
    }catch(e){ setConn("offline"); return; }
    /* إيلا ما جاش رد على join، نعاودو نحاولو */
    clearTimeout(app.helloTimer);
    app.helloTimer = setTimeout(function(){
      if(app.ws === ws && !app.joined) setConn("reconnecting");
    }, 8000);
  };
  ws.onmessage = function(ev){
    var msg; try{ msg = JSON.parse(ev.data); }catch(e){ return; }
    if(msg.event === "phx_reply" && msg.ref === "join"){
      var ok = msg.payload && msg.payload.status === "ok";
      if(ok){
        app.joined = true; app.retry = 0;
        clearTimeout(app.helloTimer);
        setConn("live");
        hello();
        try{ voiceEnter(code); }catch(e){}
      }else{
        setConn("offline");
      }
      return;
    }
    if(msg.event === "broadcast" && msg.payload && msg.payload.event === "m"){
      onMsg(msg.payload.payload || {});
      return;
    }
    if(msg.event === "phx_error" || msg.event === "phx_close"){
      onDrop();
    }
  };
  ws.onerror = function(){ /* onclose كيتكلف */ };
  ws.onclose = function(){ if(app.ws === ws) onDrop(); };
}

function netClose(){
  clearTimeout(app.helloTimer);
  app.joined = false;
  if(app.ws){ try{ app.ws.onclose = null; app.ws.close(); }catch(e){} app.ws = null; }
}

function onDrop(){
  app.joined = false;
  if(!app.code) { setConn("idle"); return; }
  setConn(navigator.onLine === false ? "offline" : "reconnecting");
  app.retry = Math.min(app.retry + 1, 6);
  var wait = Math.min(1000 * Math.pow(1.7, app.retry), 12000);
  clearTimeout(onDrop._t);
  onDrop._t = setTimeout(function(){ if(app.code) netConnect(app.code); }, wait);
}

/* دخول / رجوع */
function hello(){
  send({ t:"hello", from:app.peerId, name:app.nick, joinedAt:app.joinedAt, lang:app.lang, wu:myAuthUid() });
  clearTimeout(hello._t);
  hello._t = setTimeout(function(){
    if(!app.joined || app.isHost || app.screen === "home" || !app.code) return;
    if(!app.st){
      /* ما كاين حتى حالة: الغرفة خاوية، ناخدوها */
      becomeHost();
    }else{
      maybeTakeover(true);
    }
  }, 3200);
}

/* =========================================================
   5. بروتوكول الغرفة — المضيف هو الحكم
   ========================================================= */
function players(){ return (app.st && app.st.players) || []; }
function meIsOnline(){ return app.conn === "live"; }
function isOnline(p){ return (now() - (app.seen[p.id] || 0)) < STALE_MS || p.id === app.peerId; }
function isRecent(p){ return p.id === app.peerId || (now() - (app.seen[p.id] || 0)) < RECENT_MS; }
function recentIds(st){
  return ((st && st.order) || []).filter(function(id){
    return id === app.peerId || (now() - (app.seen[id] || 0)) < RECENT_MS;
  });
}
function sortedPlayers(){
  return players().slice().sort(function(a,b){ return (a.joinedAt||0) - (b.joinedAt||0); });
}
function findPlayer(id){ return players().filter(function(p){ return p.id === id; })[0] || null; }
function myIndexInOrder(){
  if(!app.st || !app.st.order) return -1;
  return app.st.order.indexOf(app.peerId);
}

function emptyState(hostId){
  return {
    v: 1, hostId: hostId, phase: "lobby", game: null,
    players: [{ id: app.peerId, name: app.nick || "?", joinedAt: app.joinedAt, score: 0, walletUserId: myAuthUid() }],
    order: [], turn: 0, round: 0,
    xo: null, quiz: null, dom: null, draw: null, result: null, scores: {},
    giftTotals: {}, seatLimit: 20, roomInfo: { name: "", topic: "", announce: "", cover: "", decor: "", style: "chat", country: "MA", privateRoom: false }, banned: {}
  };
}

function snapshot(){
  var s = app.st || emptyState(app.peerId);
  s.v = app.version;
  s.hostId = app.peerId;
  if(!s.roomInfo) s.roomInfo = { name: "", topic: "", announce: "", cover: "", decor: "", style: "chat", country: "MA", privateRoom: false };
  if(!s.banned) s.banned = {};
  s.players = players().map(function(p){
    return { id:p.id, name:p.name, joinedAt:p.joinedAt, score:p.score||0, online:isOnline(p), walletUserId:p.walletUserId||null };
  });
  try{ if(typeof appRadioSync !== "undefined" && appRadioSync) s.radio = { id:appRadioSync.id || null, at:appRadioSync.at || 0, from:appRadioSync.from || "" }; }catch(e){}
  return s;
}

function broadcastState(){
  if(!app.isHost) return;
  app.version++;
  var s = snapshot();
  app.st = s; app.lastStateAt = now();
  send({ t:"state", from:app.peerId, st:s });
  persistHost();
  paint();
}

/* المضيف كيحفظ الحالة فالجهاز: إعادة تحميل الصفحة ما كتضيّعش الجولة */
function persistHost(){
  if(!app.code || !app.isHost || !app.st) return;
  try{
    var sec = app.sec;
    if(sec && sec.draw && sec.draw.strokes && sec.draw.strokes.length > 400){
      sec = { dom: sec.dom, draw: { word: sec.draw.word, used: sec.draw.used, strokes: sec.draw.strokes.slice(-400) } };
    }
    sstore("bjmp.host." + app.code, JSON.stringify({ st: app.st, sec: sec, v: app.version }));
  }catch(e){}
}

function onMsg(m){
  if(!m || m.from === app.peerId) return;
  app.seen[m.from] = now();
  if(app.isHost && app.st && app.st.banned){
    var _bp = findPlayer(m.from), _bw = _bp && _bp.walletUserId, _bad = !!app.st.banned[m.from];
    if(!_bad && _bw){ for(var _bk in app.st.banned){ if(app.st.banned[_bk] && app.st.banned[_bk].wallet === _bw){ _bad = true; break; } } }
    if(_bad) return;
  }
  if(m.t === "roomInfoReq"){ if(app.isHost && window.BHRoomInfo && BHRoomInfo.hostOnReq) BHRoomInfo.hostOnReq(m); return; }
  if(m.t === "seatReq"){ if(app.isHost) hostOnSeatReq(m); return; }
  if(m.t === "radio"){
    if(typeof applyRadioRemote === "function") applyRadioRemote(m);
    if(app.isHost){ try{ broadcastState(); }catch(e){} }  /* الحالة كتحفظ فالسنابشوت للدااتركن جداد */
    return;
  }
  if(m.t === "seatLeave"){ if(app.isHost) hostOnSeatLeave(m); return; }
  if(m.t === "micAsk"){ if(m.to === app.peerId) { app.micAskSentAt = now(); } if(app.isHost) hostOnGrant({ id:m.from, on:true }); return; }
  if(m.t === "micAns"){ if(m.to === app.peerId){ LK_CFG.mutedByMe = false; renderVoice(); } return; }
  if(m.t === "seatAns"){
    if(m.to === app.peerId){
      if(m.ok){ app._seatTapCtx = null; showToast(t("seatAsked")); }
      else if(m.why === "locked"){ app._seatTapCtx = null; showToast(t("seatLocked")); }
      else{
        /* orgseat1229i: «مشغول» غير إلا كان نفس المقعد ظاهر مشغول وقت النقرة وبقي
           ظاهر مشغول من بعد. نقرة على مقعد مرسوم خاوي كتفتح الورقة فوراً؛ إلا رفض
           المضيف بعنوان مقعد باين خاوي هنا (players قديمة/فارغة عند هاد الجهاز بينما
           المضيف كيشوف شاغل) كنعاودو نفتحو الورقة بلا «مشغول» مضللة. عنصر مفقود
           ولا idx غائب ما كيخرجش «مشغول» أبداً — حيدنا fall-through القديم. */
        var _sidx = (typeof m.idx === "number" && isFinite(m.idx)) ? m.idx :
          (app._seatTapCtx && typeof app._seatTapCtx.idx === "number" ? app._seatTapCtx.idx : -1);
        var _ctx = (app._seatTapCtx && _sidx >= 0 && app._seatTapCtx.idx === _sidx &&
          (now() - (app._seatTapCtx.at || 0)) < 120000) ? app._seatTapCtx : null;
        try{ paint(); }catch(e){}
        var _ab = (_sidx >= 0) ? document.querySelector('#seatGrid [data-seat="' + _sidx + '"]') : null;
        var _nowFree = !!(_ab && _ab.classList.contains("free"));
        var _nowLocked = !!(_ab && _ab.classList.contains("locked"));
        var _nowOcc = !!(_ab && !_nowFree && !_nowLocked);
        if(_nowLocked){ showToast(t("seatLocked")); }
        else if(_nowOcc && !(_ctx && _ctx.free)){ showToast(t("seatTaken")); }
        else if(_nowFree && !app.isHost && typeof openSeatAskSheet === "function"){
          app._seatTapCtx = { idx:_sidx, at:now(), free:true, locked:false, occupied:false };
          openSeatAskSheet(_sidx);
        }
        /* إلا ولى مشغول من بعد نقرة على مقعد كان باين خاوي، ولا العنصر ناقص:
           سكوت بلا «مشغول» — النقرة الجاية على مقعد ظاهر مشغول غادي تقولها. */
      }
    }
    return;
  }
  if(m.t === "hand"){ if(app.isHost) hostOnHand(m); return; }
  if(m.t === "adminRemove"){ if(app.isHost) hostOnAdminRemove(m); return; }
  if(m.t === "adminSeatClear"){ if(app.isHost) hostOnAdminSeatClear(m); return; }
  if(m.t === "adminSeatMove"){ if(app.isHost) hostOnAdminSeatMove(m); return; }
  if(m.t === "love"){ loveFxAt(m.idx); return; }
  if(m.t === "gift"){
    var _gi = seatIdxOfId(m.to);
    giftCelebrate(m, _gi, false);
    if(app.isHost) hostOnGift(m);   /* المضيف وحده يضيف فالمجموع */
    return;
  }
  if(m.t === "moveack"){ if(m.to === app.peerId) clearPendingMove(m.seq); return; }
  if(m.t === "ping"){
    touchPeer(m);
    if(app.isHost && now() - app.lastStateAt > 4500) broadcastState();
    return;
  }
  if(m.t === "hello"){
    touchPeer(m);
    if(app.isHost) handleHello(m);
    return;
  }
  if(m.t === "claim"){
    /* واحد كيدعي الغرفة */
    if(app.isHost){
      /* أنا حي: نعاود نعلن راسي، هو كيتنازل */
      app.hostSeen = now(); broadcastState();
    }else if(m.joinedAt < app.joinedAt){
      /* هو أقدم مني: كنخليه */
      app.hostId = m.from;
    }
    return;
  }
  if(m.t === "welcome" && m.to === app.peerId){
    clearTimeout(app.helloTimer);
    adoptState(m.st);
    return;
  }
  if(m.t === "state"){
    if(!m.st) return;
    if(app.isHost && m.from !== app.peerId){
      /* جوج مضيفين: الأقدم (joinedAt) كيربح، والآخر كيتنازل */
      var otherAt = 0;
      (m.st.players || []).forEach(function(p){ if(p.id === m.from) otherAt = p.joinedAt || 0; });
      if(!otherAt) otherAt = Number.MAX_SAFE_INTEGER;
      if(app.joinedAt < otherAt){
        /* أنا الأقدم: نعاود نعلن راسي ونطنش حالته */
        broadcastState();
        return;
      }
      app.isHost = false;
    }
    if(app.hostId && m.st.hostId && m.st.hostId !== app.hostId && app.hostId !== app.peerId){
      /* مضيف جديد معلن: نقبلوه */
    }
    adoptState(m.st);
    return;
  }
  if(m.t === "toast" && m.to === app.peerId){ showToast(m.msg || ""); return; }
  if(m.t === "bye"){
    var bp = findPlayer(m.from);
    delete app.seen[m.from];
    if(app.isHost) hostOnBye(m);   /* المضيف كيفرّغ المقعد الخاص بـ المغادر وكيحذفو من اللاعبين */
    paint();
    if(bp) showToast(t("leaveToast", { n: bp.name || "?" }));
    return;
  }
  if(m.t === "chatVoicePart"){ vmAssemble(m); return; }
  if(m.t === "chat"){
    /* شات نصي فوق نفس القناة: كناخدو النص كما هو وكنقصوه، دون أي تنفيذ */
    var cb = String(m.body == null ? "" : m.body).replace(/\s+/g, " ").trim().slice(0, CHAT_LEN);
    if(!cb) return;
    var cn = String(m.name || (findPlayer(m.from) || {}).name || "?").slice(0, 16);
    pushChat({ from: m.from, name: cn, body: cb, at: m.at || now() });
    return;
  }

  /* ===== رسائل اللعبتين الجديدتين (كلها بشر، دون بوتات) ===== */
  if(m.t === "domhand" && m.to === app.peerId){
    app.myHand = m.hand || [];
    try{ sstore("bjmp.hand." + (app.code||""), JSON.stringify(app.myHand)); }catch(e){}
    try{ sstore("bjmp.hand." + (app.code || ""), JSON.stringify(app.myHand)); }catch(e){}
    paint(); return;
  }
  if(m.t === "dword" && m.to === app.peerId){ app.myWord = m.word || ""; paint(); return; }
  if(m.t === "dcanvas" && m.to === app.peerId){
    app.canvas = m.strokes || [];
    dwReplay(); return;
  }
  if(m.t === "dclear"){ app.canvas = []; dwReplay(); return; }
  if(m.t === "dstroke"){
    var sd = app.st;
    if(!sd || sd.game !== "draw" || !sd.draw) return;
    if(m.from !== sd.draw.drawer) return;          /* غير الذي كيرسم */
    (m.segs || []).forEach(function(s){ app.canvas.push(s); if(dwCanvasEl) dwDrawSeg(s); });
    if(app.isHost && app.sec && app.sec.draw){
      (m.segs || []).forEach(function(s){ app.sec.draw.strokes.push(s); });
      if(app.sec.draw.strokes.length > 2400) app.sec.draw.strokes = app.sec.draw.strokes.slice(-1600);
    }
    return;
  }

  /* أوامر اللعبة: غير المضيف كيخدمها */
  if(app.isHost){
    if(m.seq && MOVE_TYPES[m.t]){
      var mk = m.from + ":" + m.seq;
      if(app.moveSeen && app.moveSeen[mk]){ sendMoveAck(m); return; }
      if(!app.moveSeen) app.moveSeen = {};
      app.moveSeen[mk] = now();
      var _mks = Object.keys(app.moveSeen);
      if(_mks.length > 300){ for(var _mi = 0; _mi < _mks.length - 200; _mi++) delete app.moveSeen[_mks[_mi]]; }
      dispatchHostMove(m);
      sendMoveAck(m);
      return;
    }
    if(m.t === "xo")     return hostXO(m);
    if(m.t === "ludo")   return hostLudo(m);
    if(m.t === "hc")     return hostHC(m);
    if(m.t === "sp")      return hostSP(m);
    if(m.t === "ans")    return hostAnswer(m);
    if(m.t === "start")  return hostStart(m);
    if(m.t === "rematch")return hostRematch(m);
    if(m.t === "domplay")return hostDomPlay(m);
    if(m.t === "domdraw")return hostDomDraw(m);
    if(m.t === "dompass")return hostDomPass(m);
    if(m.t === "domhandreq"){ sendHand(m.from); return; }
    if(m.t === "dguess") return hostDrawGuess(m);
    if(m.t === "dwordreq" && app.sec && app.sec.draw){
      return send({ t:"dword", from:app.peerId, to:m.from, word: app.sec.draw.word });
    }
    if(m.t === "dcanvasreq" && app.sec && app.sec.draw){
      return send({ t:"dcanvas", from:app.peerId, to:m.from, strokes: app.sec.draw.strokes || [] });
    }
    if(m.t === "wantin"){
      var sq = app.st; if(!sq) return;
      if(!findIn(sq.players, m.from)) return;
      sq.out = (sq.out || []).filter(function(x){ return x !== m.from; });
      sq.queue = (sq.queue || []).filter(function(x){ return x !== m.from; });
      if((sq.order || []).indexOf(m.from) === -1) sq.queue.push(m.from);
      app.version++; sq.v = app.version;
      broadcastState();
      send({ t:"toast", to:m.from, msg:t("rbQueueOk") });
      return;
    }
    if(m.t === "wantout"){
      var so = app.st; if(!so) return;
      if(!findIn(so.players, m.from)) return;
      so.out = (so.out || []).filter(function(x){ return x !== m.from; });
      so.queue = (so.queue || []).filter(function(x){ return x !== m.from; });
      if(m.on) so.out.push(m.from);
      app.version++; so.v = app.version;
      broadcastState();
      send({ t:"toast", to:m.from, msg:t(m.on ? "rbOutOk" : "rbBackOk") });
      return;
    }
    if(m.t === "req")    { app.hostSeen = now(); return sendWelcome(m.from); }
  }
}

/* لاعبين قدام مقطوعين: كيتنحاو باش الغرفة ما تتعمرش بالشباح (غير فاللوبي) */
var GHOST_MS = 90000;
/* مقاعد الشباح: شخص خرج من المتصفح (تسد السوكيت دون وداع ولا الوداع ما وصلش)
   يبقى قالس فالمقعد عند المضيف للأبد دون تنقية، حيت الحالة كتأعد تبث كل مرة.
   هنا المضيف كيحرر أي مقعد ما يبقىش صاحبو كيأرسل النبض. */
function pruneGhostSeats(t0){
  var st = app.st; if(!st || !st.seats || !app.isHost) return false;
  var changed = false;
  for(var i=0;i<st.seats.length;i++){
    var r = st.seats[i];
    if(!r || !r.id || r.id === app.peerId) continue;
    var last = app.seen[r.id] || r.at || 0;
    var age = t0 - last;
    /* الصورة كتختفي ملي يمشي النبض (STALE_MS): المقعد خاصو يتفرّغ فالحالة عند المضيف
       فنفس الوقت تقريباً، ليس يبقى ممتلئ فالحالة 30s. الذي ما ادخلش للقائمة أصلاً
       (بلا سجل لاعب) كيتفرّغ بمهلة RECENT_MS كتحمي سباق الوصول الخاص بـ hello/seatReq. */
    if(!findPlayer(r.id)){ if(age > RECENT_MS){ st.seats[i] = null; changed = true; } }
    else if(age > STALE_MS + 3000){ st.seats[i] = null; changed = true; }
  }
  return changed;
}
/* وداع وصل المضيف: فرّغ مقاعد المغادر، وحذفو من اللاعبين إلا ماشي فاللعبة */
function hostOnBye(m){
  if(!app.isHost || !app.st || !m.from) return false;
  var changed = clearSeatsOf(m.from, app.st);
  if(app.st.phase !== "play"){
    var before = players().length;
    app.st.players = players().filter(function(p){ return p.id !== m.from; });
    if(players().length !== before) changed = true;
  }
  if(changed){ app.version++; app.st.v = app.version; broadcastState(); }
  return changed;
}
function pruneGone(){
  if(!app.st || !app.st.players) return false;
  var t0 = now(), changed = false;
  /* المقاعد كتفرّغ فكل الحالات: المقعد حق صوت بوحدو، ما كيقيس الجولة */
  if(pruneGhostSeats(t0)) changed = true;
  /* لاعبين مقطوعين: كيتنحاو غير فاللوبي (فاللعبة ما كنمسحوش حتى لاعب) */
  if(app.st.phase !== "play"){
    app.st.players = app.st.players.filter(function(p){
      if(p.id === app.peerId) return true;
      if((t0 - (app.seen[p.id] || 0)) > GHOST_MS){
        if(clearSeatsOf(p.id, app.st)) changed = true;
        changed = true; return false;
      }
      return true;
    });
  }
  if(changed){ app.version++; app.st.v = app.version; }
  return changed;
}

function touchPeer(m){
  if(!app.st) return;
  if(app.isHost && app.kickedIds && app.kickedIds[m.from]){ delete app.seen[m.from]; return; }
  var p = findPlayer(m.from);
  if(!p && app.isHost){
    pruneGone();
    if(players().length >= MAX_PLAYERS){ send({t:"toast", to:m.from, msg:t("roomFull")}); return; }
    app.st.players.push({ id:m.from, name:(m.name||"?").slice(0,16), joinedAt:m.joinedAt||now(), score:0, online:true, walletUserId:adminWalletUidFromMsg(m) });
    broadcastState();
    showToast(t("joinToast", { n: String(m.name || "?").slice(0,16) }));
  }else if(p && (m.name || m.wu)){
    var _ch = false;
    if(m.name && p.name !== m.name){ p.name = String(m.name).slice(0,16); _ch = true; }
    if(m.wu){ var _u = adminWalletUidFromMsg(m); if(_u && p.walletUserId !== _u){ p.walletUserId = _u; _ch = true; } }
    if(_ch){ if(app.isHost) broadcastState(); else paint(); }
  }
}

function handleHello(m){
  if(m.from === app.peerId) return;
  /* غير المضيف كيجاوب على الترحيب. لاعب عادي ما كيغتصبش الدور
     (كان كيوقع عندما المضيف كيأعد يحمّل الصفحة) */
  if(!app.isHost){
    if(app.hostId && (now() - app.hostSeen) < HOST_GONE_MS) return;
    maybeTakeover(true);
    return;
  }
  if(!app.st){ app.st = emptyState(app.peerId); }
  if(app.kickedIds && app.kickedIds[m.from]) return;
  var p = findPlayer(m.from);
  if(!p){
    pruneGone();
    if(players().length >= MAX_PLAYERS){ send({t:"toast", to:m.from, msg:t("roomFull")}); return; }
    app.st.players.push({ id:m.from, name:(m.name||"?").slice(0,16), joinedAt:m.joinedAt||now(), score:0, online:true, walletUserId:adminWalletUidFromMsg(m) });
  }else{
    p.name = (m.name || p.name || "?").slice(0,16);
    p.walletUserId = adminWalletUidFromMsg(m) || p.walletUserId || null;
    p.online = true;
  }
  app.version++;
  app.st.v = app.version;
  app.st.hostId = app.peerId;
  app.lastStateAt = now();
  sendWelcome(m.from);
  send({ t:"state", from:app.peerId, st:app.st });
  paint();
}

function sendWelcome(to){
  if(!app.isHost) return;
  send({ t:"welcome", from:app.peerId, to:to, st: app.st });
}

function adoptState(st){
  if(!st) return;
  if(app.st && st.hostId === app.hostId && st.v < app.version) return;  /* حالة قديمة */
  var prevGame = app.st ? app.st.game : null;
  if(prevGame !== st.game){
    app.myWord = ""; app.canvas = []; app.domSel = null;
    app.myHand = null;
    if(st.game === "dom"){
      /* إلا تعاود تحمّل الصفحة، الحجار ديالك محفوظين محلياً */
      try{ var raw = sstore("bjmp.hand." + (app.code || "")); if(raw) app.myHand = JSON.parse(raw); }catch(e){ app.myHand = null; }
    }
    if(dwCanvasEl){ dwCanvasEl = null; }
  }
  if(!st.out) st.out = [];
  if(!st.queue) st.queue = [];
  if(app.pendingMove && st.phase === "over" && app.pendingMove.msg.t !== "rematch") app.pendingMove = null;
  if(!st.giftTotals || typeof st.giftTotals !== "object") st.giftTotals = {};
  try{ normSeats(st); }catch(e){}
  app.st = st;
  app.version = st.v || 0;
  app.hostId = st.hostId;
  if(app.hostId === app.peerId) { app.isHost = true; }
  else app.isHost = false;
  app.hostSeen = now();
  try{ if(st.radio && app.peerId !== st.hostId && typeof applyRadioRemote === "function") applyRadioRemote(st.radio); }catch(e){}
  paint();
  resyncPrivate();
}

/* طلب الأسرار الخاصة (اليد/الكلمة/الرسم) بعد إعادة الاتصال — بحد زمني */
function resyncPrivate(){
  var st = app.st;
  if(!st || !st.game || !app.joined) return;
  var tn = now();
  if(st.game === "dom" && st.phase === "play"){
    if(!app.myHand && tn - app.handReqAt > 3000){ app.handReqAt = tn; send({ t:"domhandreq", from:app.peerId }); }
  }
  if(st.game === "draw" && st.draw && st.phase === "play"){
    if(st.draw.drawer === app.peerId && !app.myWord && tn - app.wordReqAt > 3000){ app.wordReqAt = tn; send({ t:"dwordreq", from:app.peerId }); }
    if(st.draw.drawer !== app.peerId && !app.canvas.length && tn - app.cvReqAt > 3000){ app.cvReqAt = tn; send({ t:"dcanvasreq", from:app.peerId }); }
  }
}

/* ===== اختيار مضيف جديد إلا خرج ===== */
function maybeTakeover(force){
  if(!app.code || !app.joined) return;
  if(app.isHost) return;
  if(!app.hostId) return;
  var silent = now() - app.hostSeen;
  if(!force && silent < HOST_GONE_MS) return;
  if(now() - app.claimedAt < 12000) return;
  /* كنتاكدو واش أنا أقدم واحد حي */
  var candidates = players().filter(function(p){
    return p.id !== app.hostId && (isOnline(p) || p.id === app.peerId);
  });
  candidates.sort(function(a,b){ return (a.joinedAt||0) - (b.joinedAt||0); });
  var first = candidates[0];
  if(!first || first.id !== app.peerId) return;
  app.claimedAt = now();
  send({ t:"claim", from:app.peerId, joinedAt:app.joinedAt });
  setTimeout(function(){
    if(app.isHost) return;
    if(now() - app.hostSeen < 2500) return;   /* المضيف رجع */
    becomeHost();
  }, 900);
}

function becomeHost(){
  if(app.isHost) return;
  var base = app.st || emptyState(app.peerId);
  var aborted = false;
  /* واش عندي الحالة الكاملة محفوظة (نفس الجهاز)؟ */
  try{
    var raw = sstore("bjmp.host." + app.code);
    if(raw){
      var saved = JSON.parse(raw);
      if(saved && saved.st && saved.st.hostId === app.peerId){
        base = saved.st;
        app.sec = saved.sec || null;
        app.version = saved.v || 0;
      }
    }
  }catch(e){}
  /* لعبة محتاجة أسرار الحكم وماعنديش: ما نكذبش على اللاعبين، كنوقفو الجولة */
  if(base.phase === "play" && (base.game === "dom" || base.game === "draw") && !(app.sec && app.sec[base.game])){
    base.phase = "lobby"; base.game = null; base.dom = null; base.draw = null;
    base.result = null; base.turn = 0; base.round = 0;
    aborted = true;
  }
  base.hostId = app.peerId;
  base.players = (base.players || []).map(function(p){
    return { id:p.id, name:p.name, joinedAt:p.joinedAt, score:p.score||0, online:isOnline(p), walletUserId:p.walletUserId||null };
  });
  if(!findIn(base.players, app.peerId)){
    base.players.push({ id:app.peerId, name:app.nick||"?", joinedAt:app.joinedAt, score:0, online:true, walletUserId:myAuthUid() });
  }
  app.st = base;
  app.isHost = true;
  app.hostId = app.peerId;
  app.hostSeen = now();
  /* مهلة للمقاعد الموروثة: ما نفرّغوهاش قبل ما يوصلنا نبض أصحابها الحيين */
  try{ normSeats(app.st); app.st.seats.forEach(function(r){ if(r && r.id && r.id !== app.peerId && !app.seen[r.id] && findIn(base.players || [], r.id)) app.seen[r.id] = now(); }); }catch(e){}
  var _pm = app.pendingMove; app.pendingMove = null;
  if(_pm && _pm.msg) dispatchHostMove(_pm.msg);
  broadcastState();
  showToast(aborted ? t("roundAborted") : t("claimNote"));
  paint();
}
function findIn(arr, id){ return arr.filter(function(p){ return p.id === id; })[0] || null; }

/* =========================================================
   6. الحكم (المضيف): XO
   ========================================================= */
var XO_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

function hostStart(m){
  if(["xo","quiz","dom","draw","ludo","hc","sp"].indexOf(m.game) === -1) return;
  /* جولة خدامة: غير الحكم يقدر يعاود البداية من الوسط؛ أي لاعب/متفرج آخر كيتصيفط ليه غير تنبيه دون مسح الجولة */
  if(app.st && app.st.phase === "play" && m.from !== app.peerId){ send({t:"toast", to:m.from, msg:t("roundLive")}); return; }
  var on = players().filter(function(p){ return isOnline(p) && isRecent(p); }).sort(function(a,b){ return (a.joinedAt||0)-(b.joinedAt||0); });
  if(on.length < 2){ send({t:"toast", to:m.from, msg:t("needTwo")}); return; }
  var cap = m.game === "xo" ? 2 : (m.game === "dom" ? DOM_MAX : (m.game === "draw" ? DRAW_MAX : 4));
  if(m.game === "hc" || m.game === "sp") cap = 4;
  /* اللي قال «تفرّج غير» ما كندخلوهش، واللي فليستة الجولة الجاية كيتقدم */
  var outIds = (app.st && app.st.out) || [];
  var queueIds = (app.st && app.st.queue) || [];
  var elig = on.filter(function(p){ return outIds.indexOf(p.id) === -1; });
  var head = queueIds.map(function(id){ return findIn(elig, id); }).filter(Boolean);
  var tail = elig.filter(function(p){ return head.indexOf(p) === -1; });
  var order = head.concat(tail).slice(0, cap).map(function(p){ return p.id; });
  var st = app.st;
  st.game = m.game;
  st.phase = "play";
  st.order = order;
  st.turn = 0;
  st.turnAt = now();
  st.round = 1;
  st.result = null;
  st.scores = {};
  order.forEach(function(id){ st.scores[id] = 0; });
  st.dom = null; st.draw = null; st.ludo = null; st.hc = null; st.sp = null;
  app.myHand = null; app.myWord = ""; app.canvas = []; app.domSel = null;
  if(m.game === "xo"){
    st.xo = { board:["","","","","","","","",""], win:null, draw:false, starter:0 };
    st.quiz = null;
  }else if(m.game === "dom"){
    st.xo = null; st.quiz = null;
    hostStartDom(order);
    return;
  }else if(m.game === "draw"){
    st.xo = null; st.quiz = null;
    hostStartDraw(order);
    return;
  }else if(m.game === "ludo"){
    st.xo = null; st.quiz = null;
    hostStartLudo(order);
    return;
  }else if(m.game === "hc"){
    st.xo = null; st.quiz = null;
    hostStartHC(order);
    return;
  }else if(m.game === "sp"){
    st.xo = null; st.quiz = null;
    hostStartSP(order);
    return;
  }else{
    var pool = ((typeof quizPoolFor === "function") ? quizPoolFor(app) : (CONTENT[app.lang] || CONTENT.ar)).slice();
    /* خلط */
    for(var i = pool.length - 1; i > 0; i--){ var j = Math.floor(Math.random()*(i+1)); var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
    st.quiz = { qids: pool.slice(0, QUIZ_COUNT).map(function(q){ return q.q; }), qi:0,
                answers:{}, reveal:false, deadline: now() + QUIZ_ANSWER_MS, revealAt:0, pool: pool.slice(0, QUIZ_COUNT) };
    st.xo = null;
  }
  broadcastState();
}

function hostXO(m){
  var st = app.st;
  if(!st || st.game !== "xo" || st.phase !== "play") return;
  var cell = m.cell;
  if(typeof cell !== "number" || cell < 0 || cell > 8) return;
  var turnId = st.order[st.turn];
  if(m.from !== turnId){ send({t:"toast", to:m.from, msg:t("notTurn")}); return; }
  if(st.xo.board[cell] !== ""){ send({t:"toast", to:m.from, msg:t("xoTaken")}); return; }

  st.xo.board[cell] = (st.turn === 0) ? "X" : "O";
  var win = null;
  for(var i=0;i<XO_LINES.length;i++){
    var L = XO_LINES[i];
    if(st.xo.board[L[0]] && st.xo.board[L[0]] === st.xo.board[L[1]] && st.xo.board[L[0]] === st.xo.board[L[2]]){ win = L; break; }
  }
  if(win){
    st.xo.win = win;
    st.phase = "over";
    var wid = st.order[st.turn];
    st.scores[wid] = (st.scores[wid] || 0) + 1;
    st.result = { kind:"win", winnerId: wid, line: win };
  }else if(st.xo.board.every(function(c){ return c !== ""; })){
    st.xo.draw = true; st.phase = "over"; st.result = { kind:"draw" };
  }else{
    st.turn = (st.turn + 1) % 2;
    st.turnAt = now();
  }
  broadcastState();
}

/* =========================================================
   7. الحكم (المضيف): الكويز
   ========================================================= */
function hostAnswer(m){
  var st = app.st;
  if(!st || st.game !== "quiz" || st.phase !== "play" || !st.quiz) return;
  if(st.quiz.reveal) return;
  if(st.order.indexOf(m.from) === -1) return;
  if(st.quiz.answers[m.from] !== undefined) return;
  var q = st.quiz.pool[st.quiz.qi];
  if(!q) return;
  if(typeof m.i !== "number" || m.i < 0 || m.i >= q.a.length) return;
  st.quiz.answers[m.from] = m.i;
  /* ما كنتسناوش لاعب خرج: غير الحاضرين دابا */
  var act = recentIds(st);
  var all = act.length > 0 && act.every(function(id){ return st.quiz.answers[id] !== undefined; });
  if(all) revealQuiz();
  else broadcastState();
}

function revealQuiz(){
  var st = app.st, q = st.quiz.pool[st.quiz.qi];
  st.quiz.reveal = true;
  st.quiz.revealAt = now() + QUIZ_REVEAL_MS;
  st.order.forEach(function(id){
    if(st.quiz.answers[id] === q.c) st.scores[id] = (st.scores[id]||0) + 1;
  });
  broadcastState();
}

function hostQuizTick(){
  var st = app.st;
  if(!st || st.game !== "quiz" || st.phase !== "play" || !st.quiz) return;
  if(!st.quiz.reveal){
    var act = recentIds(st);
    var everyone = act.length > 0 && act.every(function(id){ return st.quiz.answers[id] !== undefined; });
    if(everyone || now() >= st.quiz.deadline) revealQuiz();
    return;
  }
  if(now() >= st.quiz.revealAt){
    if(st.quiz.qi + 1 >= QUIZ_COUNT){
      st.phase = "over";
      var best = null, bestScore = -1, tie = false;
      st.order.forEach(function(id){
        var s = st.scores[id] || 0;
        if(s > bestScore){ bestScore = s; best = id; tie = false; }
        else if(s === bestScore){ tie = true; }
      });
      st.result = tie ? { kind:"draw" } : { kind:"win", winnerId: best };
      broadcastState();
    }else{
      st.quiz.qi++;
      st.quiz.answers = {};
      st.quiz.reveal = false;
      st.quiz.deadline = now() + QUIZ_ANSWER_MS;
      st.quiz.revealAt = 0;
      broadcastState();
    }
  }
}

function hostRematch(m){
  var st = app.st;
  if(!st || st.phase !== "over") return;
  if(st.game === "xo"){
    /* اللي سجل راسو فالجولة الجاية كيدخل فهاد الريماتش (نفس منطق hostStart)، دون تصفير النقط */
    var onNow = players().filter(function(pp){ return isOnline(pp) && isRecent(pp); }).sort(function(a,b){ return (a.joinedAt||0)-(b.joinedAt||0); });
    var outIdsR = st.out || [];
    var eligR = onNow.filter(function(pp){ return outIdsR.indexOf(pp.id) === -1; });
    var headR = (st.queue || []).map(function(id){ return findIn(eligR, id); }).filter(Boolean);
    var tailR = eligR.filter(function(pp){ return headR.indexOf(pp) === -1; });
    var newOrder = headR.concat(tailR).slice(0, 2).map(function(pp){ return pp.id; });
    if(newOrder.length === 2){
      st.order = newOrder;
      st.queue = (st.queue || []).filter(function(id){ return newOrder.indexOf(id) === -1; });
      if(!st.scores) st.scores = {};
      newOrder.forEach(function(id){ if(st.scores[id] === undefined) st.scores[id] = 0; });
    }
    st.xo = { board:["","","","","","","","",""], win:null, draw:false };
    st.turn = 0; st.turnAt = now(); st.phase = "play"; st.round++; st.result = null;
    broadcastState();
  }else{
    /* كويز، دومينو، رسم: كنبداو جولة جديدة بنفس اللعبة */
    hostStart({ game: st.game || "quiz", from: m.from });
  }
}


/* =========================================================
   7.5 الحكم (المضيف): دومينو — 2 حتى 4 لاعبين
   الحجار الخاص بـ كل لاعب تُرسل ليه برسالة موجهة، ليس فالـsnapshot
   العمومي، لكي اللعبة تبقى معقولة. (المضيف هو الحكم، والكانال مفتوح.)
   ========================================================= */
var DOM_PIPS = [[], [4], [0,8], [0,4,8], [0,2,6,8], [0,2,4,6,8], [0,2,3,5,6,8]];
var DOM_TURN_MS = 45000;

function domHalfHTML(v){
  var on = DOM_PIPS[v] || [];
  var s = '<span class="domHalf">';
  for(var i=0;i<9;i++) s += '<i' + (on.indexOf(i) !== -1 ? ' class="on"' : '') + '></i>';
  return s + '</span>';
}
function domTileHTML(a, b, cls){
  return '<span class="domTile ' + (cls || "h") + '">' + domHalfHTML(a) + domHalfHTML(b) + '</span>';
}
function domDeck(){
  var d = [];
  for(var a=0;a<=6;a++) for(var b=a;b<=6;b++) d.push({a:a, b:b});
  return d;
}
function domShuffle(arr){
  for(var i=arr.length-1;i>0;i--){ var j = Math.floor(Math.random()*(i+1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
  return arr;
}
function domSum(h){
  var s = 0; (h||[]).forEach(function(t){ s += t.a + t.b; }); return s;
}
function domKey(t){ return t.a + "-" + t.b; }
function domEnds(st){
  var c = st.dom.chain;
  if(!c.length) return { l:null, r:null };
  return { l:c[0].a, r:c[c.length-1].b };
}
function domPlayable(tile, ends){
  if(ends.l === null) return { ok:true, ends:["R"] };
  var e = [];
  if(tile.b === ends.r || tile.a === ends.r) e.push("R");
  if(tile.b === ends.l || tile.a === ends.l) e.push("L");
  return { ok:e.length > 0, ends:e };
}
function domHandOf(id){
  return (app.sec && app.sec.dom && app.sec.dom.hands && app.sec.dom.hands[id]) || [];
}
function sendHand(id){
  if(!app.isHost || !app.sec || !app.sec.dom) return;
  send({ t:"domhand", from:app.peerId, to:id, hand: domHandOf(id) });
}
function toastAll(msg){
  players().forEach(function(p){ if(p.id !== app.peerId) send({ t:"toast", to:p.id, msg:msg }); });
}

function hostStartDom(order){
  var st = app.st;
  var deck = domShuffle(domDeck());
  var hands = {}, pile = [], i;
  order.forEach(function(id){ hands[id] = deck.splice(0, DOM_TILES_PER); });
  pile = deck;
  /* البداية: صاحب أعلى دوبل، وإلا أعلى مجموع نقط */
  var starter = 0, bestD = -1, hasD = false;
  order.forEach(function(id, idx){
    hands[id].forEach(function(t){
      if(t.a === t.b && t.a > bestD){ bestD = t.a; hasD = true; starter = idx; }
    });
  });
  if(!hasD){
    var bestS = -1;
    order.forEach(function(id, idx){
      hands[id].forEach(function(t){ if(t.a + t.b > bestS){ bestS = t.a + t.b; starter = idx; } });
    });
  }
  app.sec = { dom:{ hands:hands, pile:pile, turnAt:now() }, draw:null };
  /* المضيف عندو حجرو دغيا (البث ما كيرجعش لصاحبو) */
  app.myHand = hands[app.peerId] || [];
  try{ sstore("bjmp.hand." + (app.code||""), JSON.stringify(app.myHand)); }catch(e){}
  st.dom = { chain:[], counts:{}, pile:pile.length, passes:0, starter:starter, last:null, reveal:null };
  order.forEach(function(id){ st.dom.counts[id] = hands[id].length; });
  st.turn = starter;
  broadcastState();
  /* صيفط الحجار موجهة، وحدة بوحدة، باش ما يتلاشو فالبث */
  order.forEach(function(id, k){
    setTimeout(function(){ sendHand(id); }, 120 * (k + 1));
  });
  if(starter === st.order.indexOf(app.peerId)) showToast(t("turnYou"));
}

function hostDomPlay(m){
  var st = app.st;
  if(!st || st.game !== "dom" || st.phase !== "play" || !st.dom) return;
  if(!app.sec || !app.sec.dom){ send({ t:"toast", to:m.from, msg:t("roundAborted") }); return; }
  var idx = st.order.indexOf(m.from);
  if(idx === -1) return;
  if(st.turn !== idx){ send({ t:"toast", to:m.from, msg:t("domNotYourTurn") }); return; }
  var hand = domHandOf(m.from);
  var mt = m.tile || {};
  var key = (mt && typeof mt === "object") ? domKey({ a:Number(mt.a), b:Number(mt.b) }) : String(mt);
  var ti = -1;
  for(var i=0;i<hand.length;i++){ if(domKey(hand[i]) === key){ ti = i; break; } }
  if(ti === -1) return;
  var tile = hand[ti];
  var ends = domEnds(st);
  var pl = domPlayable(tile, ends);
  if(!pl.ok){ send({ t:"toast", to:m.from, msg:t("domNoTile") }); return; }
  var wantSide = m.side || m.end;
  var end = (wantSide === "L" || wantSide === "R") ? wantSide : pl.ends[0];
  if(pl.ends.indexOf(end) === -1) end = pl.ends[0];
  var placed;
  if(!st.dom.chain.length){ placed = { a:tile.a, b:tile.b }; }
  else if(end === "R"){ placed = (tile.a === ends.r) ? { a:tile.a, b:tile.b } : { a:tile.b, b:tile.a }; }
  else { placed = (tile.b === ends.l) ? { a:tile.a, b:tile.b } : { a:tile.b, b:tile.a }; }
  hand.splice(ti, 1);
  st.dom.chain.push(placed);
  st.dom.counts[m.from] = hand.length;
  st.dom.passes = 0;
  st.dom.last = { id:m.from, a:placed.a, b:placed.b, end: st.dom.chain.length === 1 ? "S" : end };
  app.sec.dom.turnAt = now(); st.turnAt = now();

  if(hand.length === 0){
    var pts = 0;
    st.order.forEach(function(id){ if(id !== m.from) pts += domSum(domHandOf(id)); });
    st.scores[m.from] = (st.scores[m.from] || 0) + pts;
    st.dom.reveal = domRevealHands();
    st.phase = "over";
    st.result = { kind:"win", winnerId:m.from, why:"empty", pts:pts };
    broadcastState();
    st.order.forEach(function(id){ sendHand(id); });
    return;
  }
  st.turn = (st.turn + 1) % st.order.length;
  broadcastState();
  sendHand(m.from);
}

function domRevealHands(){
  var out = {};
  app.st.order.forEach(function(id){ out[id] = domHandOf(id).slice(); });
  return out;
}

function hostDomDraw(m){
  var st = app.st;
  if(!st || st.game !== "dom" || st.phase !== "play" || !st.dom) return;
  if(!app.sec || !app.sec.dom) return;
  var idx = st.order.indexOf(m.from);
  if(idx === -1) return;
  if(st.turn !== idx){ send({ t:"toast", to:m.from, msg:t("domNotYourTurn") }); return; }
  var hand = domHandOf(m.from);
  var ends = domEnds(st);
  var hasPlay = hand.some(function(x){ return domPlayable(x, ends).ok; });
  if(hasPlay){ send({ t:"toast", to:m.from, msg:t("domPickTile") }); return; }
  if(!app.sec.dom.pile.length){ send({ t:"toast", to:m.from, msg:t("domNoDraw") }); return; }
  hand.push(app.sec.dom.pile.pop());
  st.dom.counts[m.from] = hand.length;
  st.dom.pile = app.sec.dom.pile.length;
  app.sec.dom.turnAt = now(); st.turnAt = now();
  broadcastState();
  sendHand(m.from);
}

function hostDomPass(m){
  var st = app.st;
  if(!st || st.game !== "dom" || st.phase !== "play" || !st.dom) return;
  if(!app.sec || !app.sec.dom) return;
  var idx = st.order.indexOf(m.from);
  if(idx === -1) return;
  if(st.turn !== idx){ send({ t:"toast", to:m.from, msg:t("domNotYourTurn") }); return; }
  var ends = domEnds(st);
  var hasPlay = domHandOf(m.from).some(function(x){ return domPlayable(x, ends).ok; });
  if(hasPlay){ send({ t:"toast", to:m.from, msg:t("domPickTile") }); return; }
  st.dom.passes = (st.dom.passes || 0) + 1;
  app.sec.dom.turnAt = now(); st.turnAt = now();
  if(st.dom.passes >= st.order.length){ domBlockedEnd(); return; }
  st.turn = (st.turn + 1) % st.order.length;
  broadcastState();
}

function domBlockedEnd(){
  var st = app.st;
  var best = null, bestSum = 1e9, tie = false, pips = {};
  st.order.forEach(function(id){
    var s = domSum(domHandOf(id));
    pips[id] = s;
    if(s < bestSum){ bestSum = s; best = id; tie = false; }
    else if(s === bestSum){ tie = true; }
  });
  st.dom.pips = pips;
  st.dom.reveal = domRevealHands();
  st.phase = "over";
  if(tie){
    st.result = { kind:"draw", why:"blocked", pips:pips };
  }else{
    var pts = 0;
    st.order.forEach(function(id){ if(id !== best) pts += domSum(domHandOf(id)); });
    st.scores[best] = (st.scores[best] || 0) + pts;
    st.result = { kind:"win", winnerId:best, why:"blocked", pts:pts, pips:pips };
  }
  broadcastState();
  st.order.forEach(function(id){ sendHand(id); });
}

function domSkipTurn(){
  var st = app.st;
  var id = st.order[st.turn];
  var hand = domHandOf(id);
  var ends = domEnds(st);
  var hasPlay = hand.some(function(x){ return domPlayable(x, ends).ok; });
  if(!hasPlay && app.sec.dom.pile.length){
    hand.push(app.sec.dom.pile.pop());
    st.dom.counts[id] = hand.length;
    st.dom.pile = app.sec.dom.pile.length;
    sendHand(id);
  }
  st.dom.passes = (st.dom.passes || 0) + 1;
  app.sec.dom.turnAt = now(); st.turnAt = now();
  if(st.dom.passes >= st.order.length){ domBlockedEnd(); return; }
  st.turn = (st.turn + 1) % st.order.length;
  broadcastState();
}

function hostDomTick(){
  var st = app.st;
  if(!st || st.game !== "dom" || st.phase !== "play" || !st.dom) return;
  if(!app.sec || !app.sec.dom) return;
  if(now() - (app.sec.dom.turnAt || now()) < DOM_TURN_MS) return;
  toastAll(t("turnTimeout"));
  domSkipTurn();
}

/* =========================================================
   7.6 الحكم (المضيف): ارسم و خمّن — 2 حتى 6 لاعبين
   الكلمة تُرسل غير للرسام. الخطوط كتنتاشر على القناة،
   والمضيف كيخزنها لكي الذي يرجع يلقى اللوحة كاملة.
   ========================================================= */
var DRAW_WORDS = {
  ar: ["شمس","قمر","بيت","شجرة","سيارة","كتاب","قهوة","سمكة","طير","جبل","بحر","مفتاح","ساعة","قلم","أسد","فيل","دجاجة","خبز","موز","تفاحة","كرة","باب","كرسي","هاتف","مظلة","قط","كلب","مقص","حمار","برج","سفينة","طائرة","شاي","نخلة","عصفور","خيمة","حذاء","عين","يد","سحابة","قوس","فانوس","طاجن","حلزون","مغزل"],
  fr: ["soleil","lune","maison","arbre","voiture","livre","café","poisson","oiseau","montagne","mer","clé","montre","stylo","baleine","éléphant","poule","pain","banane","pomme","ballon","porte","chaise","téléphone","parapluie","chat","chien","ciseaux","âne","tour","bateau","avion","thé","palmier","moineau","tente","chaussure","oeil","main","nuage","arc","lampe","tajine","escargot","fuseau"],
  en: ["sun","moon","house","tree","car","book","coffee","fish","bird","mountain","sea","key","watch","pen","whale","elephant","hen","bread","banana","apple","ball","door","chair","phone","umbrella","cat","dog","scissors","donkey","tower","ship","plane","tea","palm","sparrow","tent","shoe","eye","hand","cloud","bow","lamp","tagine","snail","spindle"]
};
var DW_COLORS = ["#1d2b26","#c0392b","#1f6feb","#2e9e5b","#d09a34","#7d3fc4"];
var dwColor = "#1d2b26", dwWidth = 4, dwCanvasEl = null;

function dwNorm(s){
  return String(s || "").toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[\u0623\u0625\u0622]/g, "\u0627").replace(/\u0629/g, "\u0647").replace(/\u0649/g, "\u064A")
    .replace(/[\u00C0-\u00C5]/g, "a").replace(/[\u00C7]/g, "c").replace(/[\u00C8-\u00CB]/g, "e")
    .replace(/[\u00CC-\u00CF]/g, "i").replace(/[\u00D1]/g, "n").replace(/[\u00D2-\u00D6]/g, "o")
    .replace(/[\u00D9-\u00DC]/g, "u").replace(/[\u0152]/g, "oe").replace(/[\u00E6]/g, "ae")
    .replace(/[\s\-\_\.,!?؟،]/g, "");
}
function dwMask(w){
  var out = "";
  for(var i=0;i<w.length;i++){ out += /\s/.test(w.charAt(i)) ? "\u00A0" : "_"; }
  return out;
}

function hostStartDraw(order){
  var st = app.st;
  app.sec = { dom:null, draw:{ word:"", strokes:[], used:[] } };
  st.draw = { drawer:"", mask:"", len:0, round:1, total:order.length, deadline:0, revealAt:0, guessed:{}, log:[], reveal:false, word:"", reason:"" };
  drawBeginRound(0);
}

function drawBeginRound(ri){
  var st = app.st;
  if(!app.sec || !app.sec.draw) return;
  var drawer = st.order[ri % st.order.length];
  var pool = DRAW_WORDS[app.lang] || DRAW_WORDS.ar;
  var avail = pool.filter(function(w){ return app.sec.draw.used.indexOf(w) === -1; });
  if(!avail.length){ app.sec.draw.used = []; avail = pool.slice(); }
  var w = avail[Math.floor(Math.random()*avail.length)];
  app.sec.draw.used.push(w);
  app.sec.draw.word = w;
  app.sec.draw.strokes = [];
  st.draw = { drawer:drawer, mask:dwMask(w), len:w.length, round:ri+1, total:st.order.length,
              deadline: now() + DRAW_SECS*1000, revealAt:0, guessed:{}, log:[], reveal:false, word:"", reason:"" };
  st.round = ri + 1;
  broadcastState();
  send({ t:"dclear", from:app.peerId });
  app.canvas = [];
  if(drawer === app.peerId){ app.myWord = w; }
  else { app.myWord = ""; send({ t:"dword", from:app.peerId, to:drawer, word:w }); }
  paint();
}

function hostDrawGuess(m){
  var st = app.st;
  if(!st || st.game !== "draw" || st.phase !== "play" || !st.draw) return;
  if(!app.sec || !app.sec.draw) return;
  if(m.from === st.draw.drawer) return;
  if(st.order.indexOf(m.from) === -1) return;
  if(st.draw.guessed[m.from]) return;
  if(st.draw.reveal) return;
  var text = String(m.text || "").slice(0, 40);
  if(!text.trim()) return;
  var name = (findPlayer(m.from) || {}).name || "?";
  var ok = dwNorm(text) === dwNorm(app.sec.draw.word);
  if(ok){
    var left = Math.max(0, st.draw.deadline - now());
    var frac = Math.max(0, Math.min(1, left / (DRAW_SECS*1000)));
    var pts = 20 + Math.round(180 * frac);
    st.scores[m.from] = Math.min(DRAW_MAX_PTS, (st.scores[m.from] || 0) + pts);
    st.scores[st.draw.drawer] = Math.min(DRAW_MAX_PTS, (st.scores[st.draw.drawer] || 0) + 60);
    st.draw.guessed[m.from] = true;
    st.draw.log.push({ n:name, g:null, hit:true });
    send({ t:"toast", to:m.from, msg:t("domPts", { n:pts }) });
  }else{
    st.draw.log.push({ n:name, g:text, hit:false });
  }
  if(st.draw.log.length > 10) st.draw.log = st.draw.log.slice(-10);
  var others = st.order.filter(function(id){ return id !== st.draw.drawer; });
  var allGuessed = others.length > 0 && others.every(function(id){ return st.draw.guessed[id]; });
  if(allGuessed) drawReveal("solved");
  else broadcastState();
}

function drawReveal(reason){
  var st = app.st;
  if(!st || !st.draw || !app.sec || !app.sec.draw) return;
  st.draw.reveal = true;
  st.draw.reason = reason;
  st.draw.word = app.sec.draw.word;
  st.draw.revealAt = now() + DRAW_REVEAL_MS;
  broadcastState();
}

function hostDrawTick(){
  var st = app.st;
  if(!st || st.game !== "draw" || !st.draw || !app.sec || !app.sec.draw) return;
  if(st.phase === "play" && !st.draw.reveal){
    var drawerGone = st.draw.drawer !== app.peerId && (now() - (app.seen[st.draw.drawer] || 0) > 22000);
    if(now() >= st.draw.deadline || drawerGone) drawReveal("timeout");
    return;
  }
  if(st.draw.reveal && now() >= st.draw.revealAt){
    if(st.draw.round >= st.draw.total){
      var best = null, bs = -1, tie = false;
      st.order.forEach(function(id){
        var s = st.scores[id] || 0;
        if(s > bs){ bs = s; best = id; tie = false; } else if(s === bs){ tie = true; }
      });
      st.phase = "over";
      st.result = tie ? { kind:"draw" } : { kind:"win", winnerId:best };
      broadcastState();
    }else{
      drawBeginRound(st.draw.round);
    }
  }
}

/* ===== الرسم على الكانفاس ===== */
function dwReplay(){
  var c = dwCanvasEl;
  if(!c) return;
  var g = c.getContext("2d");
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = "#fff8e9"; g.fillRect(0, 0, c.width, c.height);
  (app.canvas || []).forEach(function(s){ dwDrawSeg(s); });
}
function dwDrawSeg(s){
  var c = dwCanvasEl;
  if(!c || !s || !s.p || !s.p.length) return;
  var g = c.getContext("2d");
  g.strokeStyle = s.c || "#1d2b26";
  g.lineWidth = s.w || 4;
  g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath();
  g.moveTo(s.p[0][0]*c.width, s.p[0][1]*c.height);
  for(var i=1;i<s.p.length;i++) g.lineTo(s.p[i][0]*c.width, s.p[i][1]*c.height);
  if(s.p.length === 1) g.lineTo(s.p[0][0]*c.width + 0.4, s.p[0][1]*c.height + 0.4);
  g.stroke();
}
function dwBind(){
  var c = $("dwCanvas");
  if(!c) return;
  dwCanvasEl = c;
  dwReplay();
  var st = app.st;
  if(!st || !st.draw || st.phase !== "play" || st.draw.reveal) return;
  if(st.draw.drawer !== app.peerId) return;
  var cur = null, sent = 0, drawing = false, last = null, flushT = null;
  function pos(ev){
    var r = c.getBoundingClientRect();
    return [ (ev.clientX - r.left) / Math.max(1, r.width), (ev.clientY - r.top) / Math.max(1, r.height) ];
  }
  function flush(){
    flushT = null;
    if(!cur || sent >= cur.p.length) return;
    var from = Math.max(0, sent - 1);
    var segs = [{ c:cur.c, w:cur.w, p: cur.p.slice(from) }];
    sent = cur.p.length;
    send({ t:"dstroke", from:app.peerId, segs:segs });
    if(app.isHost && app.sec && app.sec.draw){
      segs.forEach(function(s){ app.sec.draw.strokes.push(s); });
      if(app.sec.draw.strokes.length > 3000) app.sec.draw.strokes = app.sec.draw.strokes.slice(-2000);
    }
  }
  c.addEventListener("pointerdown", function(ev){
    if(ev.button !== undefined && ev.button !== 0) return;
    ev.preventDefault();
    try{ c.setPointerCapture(ev.pointerId); }catch(e){}
    drawing = true;
    last = pos(ev);
    cur = { c:dwColor, w:dwWidth, p:[last] };
    sent = 0;
    app.canvas.push(cur);
    dwDrawSeg(cur);
    if(flushT) clearTimeout(flushT);
    flushT = setTimeout(flush, 90);
  });
  c.addEventListener("pointermove", function(ev){
    if(!drawing || !cur) return;
    ev.preventDefault();
    var p = pos(ev);
    cur.p.push(p);
    dwDrawSeg({ c:cur.c, w:cur.w, p:[last, p] });
    last = p;
    if(flushT) clearTimeout(flushT);
    flushT = setTimeout(flush, 90);
  });
  function stop(){
    if(!drawing) return;
    drawing = false;
    if(flushT){ clearTimeout(flushT); flush(); }
    else flush();
  }
  c.addEventListener("pointerup", stop);
  c.addEventListener("pointercancel", stop);
  c.addEventListener("pointerleave", function(){ if(drawing) stop(); });
}
function dwClearLocal(){
  app.canvas = [];
  dwReplay();
}

/* =========================================================
   7.7 واجهة اللعبتين الجديدتين
   ========================================================= */
function renderDom(){
  var st = app.st, d = st.dom;
  if(!d) return '<p class="hint">' + esc(t("connReconnect")) + '</p>';
  var ends = domEnds(st);
  var myIdx = st.order.indexOf(app.peerId);
  var iAmIn = myIdx !== -1;
  var myTurn = iAmIn && st.turn === myIdx && st.phase === "play";
  var h = "";

  if(st.phase === "over"){
    var r = st.result || { kind:"draw" };
    var wn = r.winnerId ? (((findPlayer(r.winnerId)) || {}).name || "?") : "";
    var sub = r.kind === "draw" ? t("drawSub")
      : (r.why === "blocked" ? t("domWinLow", { n:wn }) : t("domWinEmpty", { n:wn }));
    h += '<div class="result"><div class="bigE">' + (r.kind === "win" ? "🏆" : "🤝") + '</div>' +
      '<h3>' + esc(r.kind === "win" ? t("winTitle", { n:wn }) : t("drawTitle")) + '</h3>' +
      '<p>' + esc(sub) + (r.why === "blocked" ? ' · ' + esc(t("domBlocked")) : '') + '</p></div>';
  }else{
    var tn = ((findPlayer(st.order[st.turn]) || {}).name) || "?";
    h += '<div class="turnBar"><span class="dot ' + (myTurn ? "live" : "") + '"></span><div class="who">' +
      esc(myTurn ? t("turnYou") : t("turnOf", { n:tn })) + '</div>' +
      (iAmIn ? '' : '<span class="tag spec">' + esc(t("spec")) + '</span>') + '</div>';
  }

  h += '<span class="label" style="margin-top:10px">' + esc(t("domBoard")) + '</span>';
  h += '<div class="domBoard' + (d.chain.length ? '' : ' empty') + '">';
  if(!d.chain.length){
    var sn = ((findPlayer(st.order[d.starter || 0]) || {}).name) || "?";
    h += esc(t("domStarter", { n:sn }));
  }else{
    d.chain.forEach(function(x){ h += domTileHTML(x.a, x.b, "h"); });
  }
  h += '</div>';

  if(d.chain.length){
    h += '<div class="domEnds">' +
      '<span class="endPip">' + domHalfHTML(ends.l) + esc(t("domLeft")) + '</span>' +
      '<span class="endPip">' + esc(t("domRight")) + domHalfHTML(ends.r) + '</span></div>';
  }

  var myHand = app.myHand || [];
  h += '<span class="label" style="margin-top:12px">' + esc(t("domHand")) +
       (myHand.length ? ' <span class="pips">' + myHand.length + '</span>' : '') + '</span>';
  if(!iAmIn){
    h += '<p class="hint">' + esc(t("specNote")) + '</p>';
  }else if(!myHand.length && st.phase === "play"){
    h += '<p class="hint">' + esc(t("connReconnect")) + '</p>';
  }else{
    h += '<div class="domHand">';
    myHand.forEach(function(tile){
      var pl = domPlayable(tile, ends);
      var k = domKey(tile);
      var cls = "domPick" + (pl.ok ? "" : " no") + (app.domSel === k ? " sel" : "");
      var dis = (!myTurn || !pl.ok) ? " disabled" : "";
      h += '<button class="' + cls + '" type="button" data-dom="' + k + '"' + dis + ' aria-label="' + k + '">' +
        domTileHTML(tile.a, tile.b, "h") + '</button>';
    });
    h += '</div>';
  }

  if(st.phase === "play" && iAmIn && myTurn){
    if(app.domSel){
      var _sp = String(app.domSel).split("-");
      var _pl = domPlayable({ a: Number(_sp[0]), b: Number(_sp[1]) }, ends);
      var _disL = (_pl.ends.indexOf("L") === -1) ? " disabled" : "";
      var _disR = (_pl.ends.indexOf("R") === -1) ? " disabled" : "";
      h += '<div class="domBtns">' +
        '<button class="btn primary" type="button" data-domend="L"' + _disL + '>' + esc(t("domLeft")) + '</button>' +
        '<button class="btn primary" type="button" data-domend="R"' + _disR + '>' + esc(t("domRight")) + '</button>' +
        '<button class="btn ghost" type="button" data-domcancel="1">' + esc(t("domCancel")) + '</button></div>';
    }else{
      h += '<div class="domBtns">' +
        '<button class="btn" type="button" data-domdraw="1">' + esc(t("domDrawBtn")) + ' (' + (d.pile || 0) + ')</button>' +
        '<button class="btn ghost" type="button" data-dompass="1">' + esc(t("domPassBtn")) + '</button></div>';
    }
  }

  h += '<div class="scores">';
  st.order.forEach(function(id){
    var p = findPlayer(id) || { name:"?" };
    h += '<span class="sChip">' + esc(p.name) + ' <b>' + ((d.counts && d.counts[id]) || 0) + '</b>' +
      ' <span style="opacity:.7">+' + (st.scores[id] || 0) + '</span></span>';
  });
  h += '</div>';

  if(st.phase === "over" && d.reveal){
    st.order.forEach(function(id){
      var hh = d.reveal[id] || [];
      if(!hh.length) return;
      h += '<div class="pips" style="margin-top:8px">' + esc(((findPlayer(id)) || {}).name || "?") + ' · ' + hh.length + '</div>';
      h += '<div class="miniHand">';
      hh.forEach(function(x){ h += domTileHTML(x.a, x.b, "h"); });
      h += '</div>';
    });
  }

  if(st.phase === "over"){
    h += '<div class="gap"></div>';
    h += '<button class="btn primary" type="button" id="rematchBtn">' + esc(t("rematch")) + '</button>';
  }
  return h;
}

function renderDraw(){
  var st = app.st, d = st.draw;
  if(!d) return '<p class="hint">' + esc(t("connReconnect")) + '</p>';
  var isDrawer = d.drawer === app.peerId;
  var iAmIn = st.order.indexOf(app.peerId) !== -1;
  var h = "";

  h += '<div class="qProg"><span>' + esc(t("drawRoundOf", { a:d.round, b:d.total })) + '</span>' +
    '<span>' + esc(t("scoreTag")) + ': ' + (st.scores[app.peerId] || 0) + '</span></div>';

  if(st.phase === "over"){
    var r = st.result || { kind:"draw" };
    var wn = r.winnerId ? (((findPlayer(r.winnerId)) || {}).name || "?") : "";
    h += '<div class="result"><div class="bigE">' + (r.kind === "win" ? "🏆" : "🤝") + '</div>' +
      '<h3>' + esc(r.kind === "win" ? t("winTitle", { n:wn }) : t("drawTitle")) + '</h3>' +
      '<p>' + esc(r.kind === "win" ? t("scoreTag") + ": " + (st.scores[r.winnerId] || 0) : t("drawSub")) + '</p></div>';
    h += '<div class="scores">';
    st.order.forEach(function(id){
      var p = findPlayer(id) || { name:"?" };
      h += '<span class="sChip">' + esc(p.name) + ' <b>' + (st.scores[id] || 0) + '</b></span>';
    });
    h += '</div>';
    h += '<div class="gap"></div>';
    h += '<button class="btn primary" type="button" id="rematchBtn">' + esc(t("rematch")) + '</button>';
    return h;
  }

  if(d.reveal){
    h += '<div class="dwWord"><span class="w">' + esc(t("drawReveal")) + ': ' + esc(d.word || "") + '</span>' +
      '<span class="m">' + esc(t(d.reason === "timeout" ? "drawTimeout" : "drawSolved")) + '</span></div>';
  }else if(isDrawer){
    h += '<div class="dwWord"><span class="w">' + esc(app.myWord || t("drawYouDraw")) + '</span>' +
      '<span class="m">' + esc(t("drawWordIs")) + '</span></div>';
  }else{
    h += '<div class="dwWord"><span class="m">' + esc(d.mask || "") + '</span>' +
      '<span class="m" style="letter-spacing:0;font-size:11.5px">' + esc(t("drawMask", { n:d.len || 0 })) + '</span></div>';
  }

  var live = st.phase === "play" && !d.reveal;
  h += '<div class="dwWrap' + ((isDrawer && live) ? '' : ' ro') + '">' +
    '<canvas class="dwCanvas" id="dwCanvas" width="640" height="420"></canvas></div>';

  if(isDrawer && live){
    h += '<div class="dwTools">';
    DW_COLORS.forEach(function(c){
      h += '<button class="sw' + (dwColor === c ? ' on' : '') + '" type="button" data-dwcolor="' + c +
        '" style="background:' + c + '" aria-label="' + c + '"></button>';
    });
    h += '<button class="btn sm ghost" type="button" data-dwclear="1">' + esc(t("drawClear")) + '</button>';
    h += '</div>';
  }

  var pct = 0;
  if(d.deadline && live){ pct = Math.max(0, Math.min(100, Math.round(((d.deadline - now()) / (DRAW_SECS*1000)) * 100))); }
  h += '<div class="timerBar"><i id="dwBar" style="width:' + pct + '%"></i></div>';

  if(live){
    if(!iAmIn){
      h += '<p class="hint" style="margin-top:8px">' + esc(t("drawSpectator")) + '</p>';
    }else if(isDrawer){
      h += '<div class="qStatus"><span class="dot live"></span>' + esc(t("drawYouDraw")) + '</div>';
    }else if(d.guessed && d.guessed[app.peerId]){
      h += '<div class="qStatus"><span class="dot live"></span>' + esc(t("drawSolved")) + '</div>';
    }else{
      h += '<div class="dwGuess"><input type="text" id="dwInput" maxlength="40" autocomplete="off" ' +
        'placeholder="' + esc(t("drawGuessPh")) + '" aria-label="' + esc(t("drawGuessPh")) + '">' +
        '<button class="btn primary" type="button" data-dwsend="1">' + esc(t("drawSend")) + '</button></div>';
    }
  }

  h += '<span class="label" style="margin-top:12px">' + esc(t("drawLog")) + '</span>';
  if(!(d.log || []).length){
    h += '<p class="hint">' + esc(t("drawNoGuesses")) + '</p>';
  }else{
    h += '<div class="dwLog">';
    d.log.slice().reverse().forEach(function(g){
      if(g.hit) h += '<div class="g hit">' + esc(t("drawGuessed", { n:g.n })) + '</div>';
      else h += '<div class="g"><b>' + esc(g.n) + '</b> ' + esc(g.g) + '</div>';
    });
    h += '</div>';
  }
  return h;
}

function dwTimerUI(){
  var st = app.st;
  if(!st || st.game !== "draw" || !st.draw) return;
  var bar = $("dwBar");
  if(!bar) return;
  if(st.draw.reveal || st.phase !== "play"){ bar.style.width = "0%"; return; }
  var pct = Math.max(0, Math.min(100, Math.round(((st.draw.deadline - now()) / (DRAW_SECS*1000)) * 100)));
  bar.style.width = pct + "%";
}

/* =========================================================
   8. واجهة
   ========================================================= */
/* =========================================================
   9ب. شات الغرفة — نص فقط، فوق نفس قناة الغرفة
   لا يوجد أي تخزين: الرسائل كتعيش فالذاكرة حتى تخرج من الغرفة.
   ========================================================= */
var CHAT_MAX = 60, CHAT_LEN = 140;
var VOICE_MAX_SECS = 60, VOICE_CHUNK = 48000, VOICE_DATA_MAX = 320000;

function vmMimeOk(mime){
  var base = String(mime || "").split(";")[0].trim().toLowerCase();
  return ["audio/webm","audio/mp4","audio/ogg","audio/mpeg","audio/wav","audio/x-wav","audio/aac"].indexOf(base) >= 0 ? base : "";
}
function vmCleanVoice(v){
  if(!v || typeof v.data !== "string") return null;
  var mime = vmMimeOk(v.mime); if(!mime) return null;
  var data = v.data.replace(/\s+/g, "");
  if(!data || data.length > VOICE_DATA_MAX || !/^[A-Za-z0-9+/=]+$/.test(data)) return null;
  var dur = Math.max(0, Math.min(VOICE_MAX_SECS, Math.round(Number(v.dur) || 0)));
  return { data: data, mime: mime, dur: dur };
}
function vmFmt(sec){
  var s2 = Math.max(0, Math.round(Number(sec) || 0));
  var mm = Math.floor(s2 / 60), rr = s2 % 60;
  return mm + ":" + (rr < 10 ? "0" : "") + rr;
}
function pushChat(m){
  if(!m) return;
  var voice = vmCleanVoice(m.voice);
  if(!m.body && !voice) return;
  app.chat.push({
    from: m.from || "?",
    name: String(m.name || "?").slice(0, 16),
    body: String(m.body || "").slice(0, CHAT_LEN),
    voice: voice,
    at: m.at || now(),
    me: m.from === app.peerId
  });
  if(app.chat.length > CHAT_MAX) app.chat = app.chat.slice(-CHAT_MAX);
  renderChat();
}

function sendChat(){
  var el = $("chatInput"); if(!el) return false;
  var body = String(el.value || "").replace(/\s+/g, " ").trim().slice(0, CHAT_LEN);
  if(!body) return false;
  if(app.conn !== "live" || !app.joined){
    var h = $("chatHint");
    if(h){ h.hidden = false; h.textContent = t("chatOff"); }
    return false;
  }
  var h2 = $("chatHint"); if(h2) h2.hidden = true;
  var nm = String(app.nick || "?").slice(0, 16);
  var at = now();
  pushChat({ from: app.peerId, name: nm, body: body, at: at });
  send({ t: "chat", from: app.peerId, name: nm, body: body, at: at });
  el.value = "";
  /* v5 (28 Dec, preview only): keep the keyboard up after sending.
     On a real phone the tap on Send used to blur the input first
     (keyboard drops, layout jumps), so the click missed and a second
     tap was needed. Refocusing here is synchronous with the send
     gesture; the pointerdown handler below also prevents that blur. */
  try{ el.focus({ preventScroll: true }); }catch(e){ try{ el.focus(); }catch(e2){} }
  return true;
}

function vmHint(msg){
  var h = $("chatHint"); if(h){ h.hidden = false; h.textContent = msg; }
}
function vmAssemble(m){
  if(!m || !m.id) return;
  var id = String(m.id).slice(0, 80), idx = Number(m.idx), parts = Number(m.parts);
  if(!(idx >= 0) || !(parts >= 1 && parts <= 8) || idx >= parts) return;
  var mime = vmMimeOk(m.mime); if(!mime) return;
  var data = String(m.data || "").replace(/\s+/g, "");
  if(!data || data.length > VOICE_CHUNK + 8 || !/^[A-Za-z0-9+/=]+$/.test(data)) return;
  if(!app._vmParts) app._vmParts = {};
  var box = app._vmParts[id];
  if(!box){
    box = app._vmParts[id] = { at: m.at || now(), name: String(m.name || "?").slice(0, 16), dur: m.dur || 0, mime: mime, parts: parts, chunks: new Array(parts) };
    box.timer = setTimeout(function(){ if(app._vmParts) delete app._vmParts[id]; }, 20000);
  }
  if(parts !== box.parts || mime !== box.mime) return;
  box.chunks[idx] = data;
  for(var i = 0; i < box.parts; i++){ if(!box.chunks[i]) return; }
  var full = box.chunks.join("");
  clearTimeout(box.timer); delete app._vmParts[id];
  pushChat({ from: m.from, name: box.name, body: "", voice: { data: full, mime: box.mime, dur: box.dur }, at: box.at });
}
function sendVoiceMessage(blob, dur, mime){
  if(app.conn !== "live" || !app.joined){ vmHint(t("chatOff")); return false; }
  var rd = new FileReader();
  rd.onload = function(){
    try{
      var str = String(rd.result || ""), ci = str.indexOf(",");
      var data = (ci >= 0 ? str.slice(ci + 1) : str).replace(/\s+/g, "");
      if(!data || data.length > VOICE_DATA_MAX){ vmHint(t("vmTooBig")); showToast(t("vmTooBig")); return; }
      var base = vmMimeOk(mime) || vmMimeOk(blob.type);
      if(!base){ vmHint(t("vmNoSupport")); return; }
      var nm = String(app.nick || "?").slice(0, 16), at = now(), id = app.peerId + "-" + at;
      var total = Math.ceil(data.length / VOICE_CHUNK), ok = true;
      for(var i = 0; i < total; i++){
        if(!send({ t: "chatVoicePart", id: id, from: app.peerId, name: nm, at: at, dur: dur, mime: base, idx: i, parts: total, data: data.slice(i * VOICE_CHUNK, (i + 1) * VOICE_CHUNK) })) ok = false;
      }
      if(!ok){ vmHint(t("chatOff")); return; }
      pushChat({ from: app.peerId, name: nm, body: "", voice: { data: data, mime: base, dur: dur }, at: at });
    }catch(e){ vmHint(t("vmNoSupport")); }
  };
  rd.onerror = function(){ vmHint(t("vmNoSupport")); };
  try{ rd.readAsDataURL(blob); }catch(e){ vmHint(t("vmNoSupport")); }
  return true;
}
var VM = { rec: null, stream: null, chunks: [], startedAt: 0, timer: null, discard: false };
function vmShowBar(on){
  var bar = $("voiceRecBar"); if(bar) bar.hidden = !on;
  var b = $("voiceMsgBtn"); if(b) b.disabled = on;
}
function vmStopTracks(){
  if(VM.timer){ clearInterval(VM.timer); VM.timer = null; }
  if(VM.stream){ VM.stream.getTracks().forEach(function(tr){ try{ tr.stop(); }catch(e){} }); VM.stream = null; }
}
function stopVoiceMsg(discard){
  if(VM.rec && VM.rec.state !== "inactive"){ VM.discard = !!discard; try{ VM.rec.stop(); }catch(e){ vmStopTracks(); VM.rec = null; vmShowBar(false); } return; }
  vmStopTracks(); VM.rec = null; vmShowBar(false);
}
function vmOnStop(){
  var recChunks = VM.chunks.slice(), started = VM.startedAt, discard = VM.discard, mime = VM.rec ? VM.rec.mimeType : "";
  VM.rec = null; vmStopTracks(); vmShowBar(false);
  if(discard) return;
  var dur = Math.round((Date.now() - started) / 1000);
  if(!recChunks.length || dur < 1){ vmHint(t("vmEmpty")); return; }
  var blob = new Blob(recChunks, { type: mime || "audio/webm" });
  if(blob.size < 800){ vmHint(t("vmEmpty")); return; }
  sendVoiceMessage(blob, dur, mime || blob.type);
}
function startVoiceMsg(){
  if(VM.rec) return;
  if(app.conn !== "live" || !app.joined){ vmHint(t("chatOff")); return; }
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined"){ vmHint(t("vmNoSupport")); return; }
  var h = $("chatHint"); if(h) h.hidden = true;
  navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function(stream){
    var mime = "", cands = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"], i;
    for(i = 0; i < cands.length; i++){ try{ if(MediaRecorder.isTypeSupported(cands[i])){ mime = cands[i]; break; } }catch(e){} }
    var rec = null;
    try{ rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 16000 } : { audioBitsPerSecond: 16000 }); }
    catch(e){
      try{ rec = new MediaRecorder(stream); }
      catch(e2){ try{ stream.getTracks().forEach(function(tr){ tr.stop(); }); }catch(e3){} vmHint(t("vmNoSupport")); return; }
    }
    VM.stream = stream; VM.rec = rec; VM.chunks = []; VM.discard = false; VM.startedAt = Date.now();
    rec.ondataavailable = function(ev){ if(ev.data && ev.data.size) VM.chunks.push(ev.data); };
    rec.onstop = vmOnStop;
    try{ rec.start(250); }catch(e){ vmStopTracks(); VM.rec = null; vmHint(t("vmNoSupport")); return; }
    vmShowBar(true);
    var lb = $("voiceRecLb"); if(lb) lb.textContent = t("vmRecording");
    var tm = $("voiceRecTime"); if(tm) tm.textContent = vmFmt(0);
    VM.timer = setInterval(function(){
      var el = Math.round((Date.now() - VM.startedAt) / 1000);
      if(tm) tm.textContent = vmFmt(el);
      if(el >= VOICE_MAX_SECS) stopVoiceMsg(false);
    }, 200);
  }).catch(function(){ vmHint(t("vmDenied")); });
}
function renderChat(){
  var box = $("chatList"); if(!box) return;
  var sig = app.chat.length + ":" + (app.chat.length ? app.chat[app.chat.length - 1].at : 0);
  if(renderChat._sig === sig) return;
  renderChat._sig = sig;
  if(!app.chat.length){
    box.innerHTML = '<div class="chatEmpty">' + esc(t("chatEmpty")) + '</div>';
    return;
  }
  var h = "";
  app.chat.forEach(function(m){
    if(m.voice){
      h += '<div class="chatMsg voiceMsg' + (m.me ? " me" : "") + '"><b>' + esc(m.name) + '</b><span class="vmRow"><audio controls preload="metadata" src="data:' + esc(m.voice.mime) + ';base64,' + esc(m.voice.data) + '"></audio><span class="vmDur">' + vmFmt(m.voice.dur) + '</span></span></div>';
    }else{
      h += '<div class="chatMsg' + (m.me ? " me" : "") + '"><b>' + esc(m.name) + '</b>' + esc(m.body) + '</div>';
    }
  });
  box.innerHTML = h;
  box.scrollTop = box.scrollHeight;
}

function paint(){
  if(!app.code && TABS.indexOf(app.screen) === -1) app.screen = "home";
  /* بعد كل تحديث للحالة: نطبقو قرار الصوت ديال المضيف (سماح/قطع) */
  try{ if(LK_CFG.room) applyMicPolicy(); }catch(e){}
  if(app.st && app.st.phase === "play" && app.st.round !== app.dismissRound){ if(app.code) app.screen = "game"; }
  else if(app.code && app.screen !== "game"){ app.screen = "room"; }
  Object.keys(VIEW_IDS).forEach(function(k){ var el = $(VIEW_IDS[k]); if(el) el.hidden = app.screen !== k; });
  document.body.classList.toggle("inroom", !!app.code);
  paintNav();
  if(app.screen === "room"){ renderRoom(); try{ renderVoice(); }catch(e){} }
  if(app.screen === "game") renderGame();
  if(app.screen === "rooms") renderRoomsTab();
  if(app.screen === "games") renderGamesTab();
  if(app.screen === "radio") renderRadioTab();
  if(app.screen === "me") renderMeTab();
  if(app.screen === "msgs") { try{ renderMsgsTab(); }catch(e){} }
  renderHomeRooms();
  paintLobbyToggle();
  /* الهدايا: نفس الكتالوغ فـ giftBox، والورقة كتتحدث مع حالة الغرفة */
  try{ renderGifts(); }catch(e){}
  try{ if(typeof window.__gsRefresh === "function") window.__gsRefresh(); }catch(e){}
}

function goHome(){
  try{ stopVoiceMsg(true); }catch(e){}
  rtabClearMine();
  netClose();
  try{ voiceLeave(); }catch(e){}
  app.code = null; app.st = null; app.isHost = false; app.hostId = null;
  app.version = 0; app.seen = {}; app.joined = false;
  app.chat = []; renderChat._sig = null;
  setConn("idle");
  app.screen = "home"; paint();
  lobbyAnnounce(); paintLobbyUi();
  try{ history.replaceState(null, "", location.pathname); }catch(e){}
}

/* مفتاح سميات الألعاب — مستعمل فشريط الحالة وفاللوبي */
var GAME_NAME_KEY = { xo:"xoName", quiz:"qzName", dom:"domName", draw:"drawName", ludo:"ludoName", hc:"hcName", sp:"spName" };

/* شريط حالة الغرفة — جملة وحدة واضحة كتبدل مع الاتصال وعدد اللاعبين والمرحلة */
function paintRoomState(){
  var box = $("roomState"); if(!box) return;
  var txt = $("roomStateTxt"), dot = $("roomStateDot");
  var online = players().filter(isOnline).length;
  var phase = app.st ? app.st.phase : "lobby";
  var game = app.st ? app.st.game : null;
  var state, msg;
  if(app.conn !== "live"){
    state = "wait";
    msg = t(app.conn === "offline" ? "stateOffline" : "stateConnecting");
  }else if(phase === "play"){
    state = "live";
    msg = t("statePlaying", { g: t(GAME_NAME_KEY[game] || "pickGame") });
  }else if(online < 2){
    state = "alone";
    msg = t("stateAlone");
  }else{
    state = "live";
    msg = t(app.isHost ? "stateLobbyHost" : "stateLobby", { n: online });
  }
  if(box.getAttribute("data-state") !== state) box.setAttribute("data-state", state);
  if(dot) dot.className = "dot " + (state === "live" ? "live" : "warn");
  if(txt && txt.textContent !== msg) txt.textContent = msg;
}

/* ================= الصوت الحقيقي (LiveKit) =================
   الصوت يمر عبر LiveKit. التوكن يأتي من الـWorker الذي كيستعملو
   التطبيق الحي (نفس المشروع). لا يوجد أي سر فهذا الملف:
   المفتاح الذي لتحت منشور أصلاً فالصفحة الحية. */
var LK_CFG = {
  url: "wss://bahjawi-live-47ln490a.livekit.cloud",
  endpoint: "https://lingering-snow-a8bb.karimsoultan618.workers.dev/token",
  key: "APIM6suFnupUcBM",
  cdn: "https://cdn.jsdelivr.net/npm/livekit-client@2.9.0/dist/livekit-client.umd.min.js",
  lib: null, room: null, state: "idle", err: "", mic: false, code: null, speakers: []
};

function lkLoadLib(){
  if(LK_CFG.lib) return Promise.resolve(LK_CFG.lib);
  if(window.LivekitClient){ LK_CFG.lib = window.LivekitClient; return Promise.resolve(LK_CFG.lib); }
  return new Promise(function(res, rej){
    var s = document.createElement("script");
    s.src = LK_CFG.cdn; s.async = true;
    s.onload = function(){ if(window.LivekitClient){ LK_CFG.lib = window.LivekitClient; res(LK_CFG.lib); } else rej(new Error("lib")); };
    s.onerror = function(){ rej(new Error("cdn")); };
    document.head.appendChild(s);
  });
}

function lkSetState(s, err){ LK_CFG.state = s; LK_CFG.err = err || ""; renderVoice(); }

/* =========================================================
   v3 — المرحلة: مقاعد الميكروفون الحقيقية (30 مقعد، متزامنة)
   الحالة كتعيش ف st.seats / st.locked عند المضيف،
   والصوت يمر عبر LiveKit: المقعد كيعطي الحق على الميكروفون.
   ========================================================= */
var SEAT_N = 30; /* السعة القصوى؛ العدد الظاهر كيحدّدو st.seatLimit (20 افتراضي/30) */
function seatLimitOf(st){ var n = parseInt(st && st.seatLimit, 10); return (isFinite(n) && n >= 5 && n <= 30) ? n : 20; } /* comp1229j: المضيف يختار 5..30 بخطوات 5، الافتراضي 20 كما هو */
function seatVisibleCount(st){
  var n = seatLimitOf(st);
  if(!st || !st.seats) return n;
  for(var i = SEAT_N - 1; i >= n; i--){ var r = st.seats[i]; if(r && !seatIsGhost(r)) return i + 1; }
  return n;
}

function normSeats(st){
  if(!st) return;
  if(!st.seats || st.seats.length !== SEAT_N){
    var a = [], old = st.seats || [];
    for(var i=0;i<SEAT_N;i++) a.push(old[i] || null);
    st.seats = a;
  }
  if(!st.locked || typeof st.locked !== "object") st.locked = {};
  return st.seats;
}
function mySeatIdx(){
  var st = app.st; if(!st || !st.seats) return -1;
  for(var i=0;i<st.seats.length;i++){ if(st.seats[i] && st.seats[i].id === app.peerId) return i; }
  return -1;
}
function seatAt(i){ var st=app.st; normSeats(st); return (st && st.seats[i]) || null; }
function firstFreeSeat(){
  var st=app.st; if(!st) return -1; normSeats(st);
  for(var i=0;i<seatLimitOf(st);i++){ if((!st.seats[i] || seatIsGhost(st.seats[i])) && !st.locked[i]) return i; }
  return -1;
}
function seatedIds(){
  var out=[], st=app.st; if(!st||!st.seats) return out;
  for(var i=0;i<st.seats.length;i++){ var sr = st.seats[i]; if(sr && sr.id && !seatIsGhost(sr)) out.push(sr.id); }
  return out;
}

/* فرّغ كل مقاعد شخص واحد (عند المضيف) */
function clearSeatsOf(id, st){
  if(!st || !st.seats || !id) return false;
  var changed = false;
  for(var j=0;j<st.seats.length;j++){
    if(st.seats[j] && st.seats[j].id === id){ st.seats[j] = null; changed = true; }
  }
  return changed;
}
/* مقعد شبحي فهاد الجهاز: صاحبو محذوف من اللاعبين ولا تقطع النبض ديالو */
function seatIsGhost(r){
  if(!r || r.id === app.peerId) return false;
  var p = findPlayer(r.id);
  return !p || !isOnline(p);
}
/* orgseat1229g: مقعد باين معمور/خاوي فهاد الجهاز خاصو يكون بنفس القاعدة فالرندر وفالنقرة.
   المضيف هو صاحب المقاعد: كيفرغ مقعد الذي مشى النبض الخاص به (pruneGhostSeats) وكيبث الحالة.
   فالرندر/النقرة عند الضيف كنعتبرو الشاغل حاضر إلا موجود فبلايرز الخاص بـ آخر حالة، دون seen الخاص بـ
   هذا الجهاز وحده (12s) الذي كان يترك مقعد ظاهر خاوي وهو مشغول عند المضيف، فتخرج «مشغول».
   seatIsGhost تبقى كيف هي لقرار المضيف فالطلبات/الألعاب. */
function seatLooksOccupied(rec){
  if(!rec || !rec.id) return false;
  if(rec.id === app.peerId) return true;
  return !!findPlayer(rec.id);
}

/* --- المضيف: كتابة المقاعد --- */
/* شخص واحد = مقعد واحد: فرّغ كل المقاعد الأخرى ديال نفس الشخص */
function clearOtherSeats(st, id, keepIdx){
  if(!st || !st.seats || !id) return 0;
  var n = 0;
  for(var j=0;j<st.seats.length;j++){
    if(j !== keepIdx && st.seats[j] && st.seats[j].id === id){ st.seats[j] = null; n++; }
  }
  return n;
}
/* إصلاح حالة قديمة فيها نفس الشخص مكرر: خلي أول مقعد وفرّغ التكرار */
function dedupeSeats(st){
  if(!st || !st.seats) return false;
  var seen = {}, changed = false;
  for(var i=0;i<st.seats.length;i++){
    var r = st.seats[i];
    if(!r || !r.id) continue;
    if(seen[r.id]){ st.seats[i] = null; changed = true; }
    else seen[r.id] = 1;
  }
  return changed;
}
function hostSeatSet(i, rec){
  if(!app.isHost || !app.st) return;
  normSeats(app.st);
  if(rec && rec.id) clearOtherSeats(app.st, rec.id, i);
  if(rec && rec.id === app.peerId && !rec.walletUserId) rec.walletUserId = myAuthUid();
  if(rec && !rec.at) rec.at = now();
  app.st.seats[i] = rec; broadcastState();
}
function hostSeatClear(i){
  if(!app.isHost || !app.st) return;
  normSeats(app.st); app.st.seats[i] = null; broadcastState();
}
/* --- إشراف الموقع (Phase 1): ما كنتيقوش حتى فـ claim رتبة جاي من
       الأقران. المرسل كيدّعي غير auth.uid الخاص به (wu)، والمضيف يتحقق
       من الخادم بـ RPC admin_role_of قبل ما ينفذ (hostRemovePlayer /
       hostSeatClear). إلا كان الـRPC لا يوجد بعد (migration ما تطبقش)
       ولا الرد ليس مشرف، كنرفضو fail-closed.
       v3: المرسل يأتيب إثبات مرة وحدة من الخادم بجلسّتو الحقيقية
       (admin_request_proof مربوط بـauth.uid الخاص به في الخادم) والمضيف
       كيستهلكو بـadmin_verify_proof وعاد كيتأكد بـadmin_role_of.
       wu وحده ما يبقىش كافي: نسخ UID مشرف شوهد في الغرفة دون إثبات
       صالح كيترفض، وبلا RPCs الخاص بـ v3 إشراف الغرفة عن بعد كيترفض
       fail-closed حتى يتطبق الـSQL. --- */
function adminWalletUidFromMsg(m){
  var u = m && m.wu;
  return (typeof u === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(u)) ? u : null;
}
function adminMyClaim(){ return (window.BHAdmin ? BHAdmin.myRole() : "member"); } /* للعرض الخاص بـ رتبتي وحدها، من الخادم */
function adminSenderUid(m){
  var p = m ? findPlayer(m.from) : null;
  if(p && p.walletUserId) return p.walletUserId;
  return adminWalletUidFromMsg(m);
}
function adminVerifySenderRole(uid, proofNonce, proofActor){
  try{
    if(!uid || !window.BahjawiServerWallet || typeof window.BahjawiServerWallet.rpc !== "function") return Promise.resolve(null);
    /* v3: دون إثبات خادمي صالح (nonce + فاعل مطابق) ما كاين حتى تنفيذ */
    if(!proofNonce || (proofActor && proofActor !== uid)) return Promise.resolve(null);
    return window.BahjawiServerWallet.rpc("admin_verify_proof", { p_nonce: proofNonce, p_actor: uid }).then(function(pr){
      var prole = pr && pr.ok ? (Array.isArray(pr.data) ? pr.data[0] : pr.data) : null;
      if(prole && typeof prole === "object") prole = prole.role || null;
      if(!(window.BHAdmin && BHAdmin.isModeratorRole(prole))) return null;
      return window.BahjawiServerWallet.rpc("admin_role_of", { p_user: uid }).then(function(r){
        if(!r || !r.ok) return null;
        var role = Array.isArray(r.data) ? r.data[0] : r.data;
        if(role && typeof role === "object") role = role.role || role.admin_role || null;
        return (window.BHAdmin && BHAdmin.isModeratorRole(role)) ? role : null;
      }).catch(function(){ return null; });
    }).catch(function(){ return null; });
  }catch(e){ return Promise.resolve(null); }
}
function hostOnAdminRemove(m){
  if(!app.isHost || !app.st || !m || !m.target || m.target === m.from) return;
  var from = m.from;
  adminVerifySenderRole(adminSenderUid(m), m.proof, m.proofActor).then(function(role){
    if(!app.isHost || !app.st) return;
    if(!role){ send({ t:"toast", to:from, msg:t("adminDenied") }); return; }
    if(hostRemovePlayer(m.target)) send({ t:"toast", to:from, msg:t("adminRemoved") });
  });
}
function hostOnAdminSeatClear(m){
  if(!app.isHost || !app.st || !m) return;
  var i = Number(m.idx);
  if(!(i >= 0 && i < SEAT_N)) return;
  var from = m.from;
  adminVerifySenderRole(adminSenderUid(m), m.proof, m.proofActor).then(function(role){
    if(!app.isHost || !app.st) return;
    if(!role){ send({ t:"toast", to:from, msg:t("adminDenied") }); return; }
    normSeats(app.st);
    var rec = app.st.seats[i];
    if(!rec || rec.id === from) return;
    hostSeatClear(i);
    send({ t:"toast", to:from, msg:t("adminSeatCleared") });
  });
}
function hostMoveSeat(fromIdx,toIdx){
  if(!app.isHost || !app.st) return false;
  var fi=Number(fromIdx), ti=Number(toIdx);
  if(!(isFinite(fi)&&isFinite(ti))) return false;
  fi=Math.floor(fi); ti=Math.floor(ti);
  if(fi===ti || fi<0 || ti<0 || ti>=SEAT_N || ti>=seatLimitOf(app.st)) return false;
  normSeats(app.st);
  var rec=app.st.seats[fi];
  if(!rec || !rec.id) return false;
  if(app.st.locked[ti]) return false;
  var dst=app.st.seats[ti];
  if(dst && !seatIsGhost(dst)) return false;
  app.st.seats[ti]={ id:rec.id, name:rec.name, mic:!!rec.mic, hand:!!rec.hand, walletUserId:(rec.walletUserId||null), at:now() };
  app.st.seats[fi]=null;
  clearOtherSeats(app.st, rec.id, ti);
  app.version++; app.st.v=app.version;
  broadcastState();
  return true;
}
function hostOnAdminSeatMove(m){
  if(!app.isHost || !app.st || !m) return;
  var fi=Number(m.fromIdx), ti=Number(m.toIdx);
  if(!(isFinite(fi)&&isFinite(ti)) || !m.target || m.target===m.from || m.target===app.peerId) return;
  var from=m.from;
  adminVerifySenderRole(adminSenderUid(m), m.proof, m.proofActor).then(function(role){
    if(!app.isHost || !app.st) return;
    if(!role){ send({t:"toast",to:from,msg:t("adminDenied")}); return; }
    normSeats(app.st);
    var rec=app.st.seats[Math.floor(fi)];
    if(!rec || rec.id!==m.target){ send({t:"toast",to:from,msg:t("seatMoveBad")}); return; }
    if(hostMoveSeat(fi,ti)) send({t:"toast",to:from,msg:t("seatMoved")});
    else send({t:"toast",to:from,msg:t("seatMoveBad")});
  });
}
function seatMoveOptionsHtml(fromIdx){
  var st=app.st; if(!st) return "";
  normSeats(st);
  var lim=seatLimitOf(st), opts="";
  for(var j=0;j<lim;j++){
    if(j===fromIdx || st.locked[j]) continue;
    var d=st.seats[j];
    if(d && !seatIsGhost(d)) continue;
    opts+='<option value="'+j+'">#'+(j+1)+'</option>';
  }
  if(!opts) return "";
  return '<div class="shMoveRow"><label>'+esc(t("shMoveTo"))+' <select id="moveSeatSel" class="moveSel" aria-label="'+esc(t("shMoveTo"))+'">'+opts+'</select></label><button class="btn ghost" type="button" data-sh="moveSeat">'+esc(t("shMoveSeat"))+'</button></div>';
}
/* المضيف كيحيّد لاعب نهائياً: مقاعدو + سجل اللاعب (غير فاللوبي، فاللعبة كنخليو الجولة) */
function hostRemovePlayer(id){
  if(!app.isHost || !app.st || !id || id === app.peerId) return false;
  var changed = clearSeatsOf(id, app.st);
  if(app.st.phase !== "play"){
    var before = players().length;
    var _gone = findIn(players(), id);
    app.st.players = players().filter(function(p){ return p.id !== id; });
    if(players().length !== before){ (app.st.banned = app.st.banned || {})[id] = { name: (_gone && _gone.name) || "", at: now(), wallet: (_gone && _gone.walletUserId) || null }; }
    if(players().length !== before) changed = true;
    ["order","out","queue"].forEach(function(k){
      if(app.st[k] && app.st[k].indexOf(id) >= 0){ app.st[k] = app.st[k].filter(function(x){ return x !== id; }); changed = true; }
    });
    if(app.st.scores && app.st.scores[id] !== undefined){ delete app.st.scores[id]; changed = true; }
    if(app.st.giftTotals && app.st.giftTotals[id] !== undefined){ delete app.st.giftTotals[id]; changed = true; }
    if(app.st.turn > 0 && app.st.turn >= ((app.st.order || []).length)) app.st.turn = Math.max(0, (app.st.order || []).length - 1);
    delete app.seen[id];
    (app.kickedIds = app.kickedIds || {})[id] = now(); /* ما يرجعش بنبضة جاية */
  }
  if(changed){ app.version++; app.st.v = app.version; broadcastState(); if(app.st.phase !== "play") send({ t:"toast", to:id, msg:t("playerRemoved") }); }
  return changed;
}
function hostLock(i, on){
  if(!app.isHost || !app.st) return;
  normSeats(app.st);
  if(on) app.st.locked[i] = 1; else delete app.st.locked[i];
  broadcastState();
}
function hostOnSeatReq(m){
  var st = app.st; if(!st) return;
  if(app.kickedIds && app.kickedIds[m.from]) return;
  normSeats(st);
  var i = Number(m.idx);
  if(!(i >= 0 && i < SEAT_N)) return;
  if(st.locked[i]){ send({ t:"seatAns", from:app.peerId, to:m.from, ok:false, why:"locked", idx:i }); return; }
  if(st.seats[i] && st.seats[i].id !== m.from && !seatIsGhost(st.seats[i])){
    var already = mySeatIdxOf(m.from, st);
    if(already >= 0) st.seats[already] = null;
    send({ t:"seatAns", from:app.peerId, to:m.from, ok:false, why:"taken", idx:i });
    broadcastState(); return;
  }
  clearOtherSeats(st, m.from, i);
  st.seats[i] = { id:m.from, name:(m.name || "?"), mic:false, hand:false, walletUserId:(m.wu || null), at:now() };
  send({ t:"seatAns", from:app.peerId, to:m.from, ok:true, idx:i });
  broadcastState();
}
function mySeatIdxOf(id, st){
  if(!st || !st.seats) return -1;
  for(var i=0;i<st.seats.length;i++){ if(st.seats[i] && st.seats[i].id === id) return i; }
  return -1;
}
function hostOnSeatLeave(m){
  var st = app.st; if(!st) return;
  var i = mySeatIdxOf(m.from, st);
  if(i < 0) return;
  st.seats[i] = null; broadcastState();
}
function hostOnGrant(m){
  var st = app.st; if(!st) return;
  normSeats(st);
  var i = mySeatIdxOf(m.id, st);
  if(i < 0) return;
  st.seats[i].mic = !!m.on;
  send({ t:"micAns", from:app.peerId, to:m.id, on:!!m.on });
  broadcastState();
}
function hostOnHand(m){
  var st = app.st; if(!st) return;
  var i = mySeatIdxOf(m.from, st);
  if(i < 0) return;
  st.seats[i].hand = !!m.up;
  broadcastState();
}

/* --- اللاعب: الطلبات --- */
function lkWarm(){
  try{
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    navigator.mediaDevices.getUserMedia({ audio:true }).then(function(st){
      st.getTracks().forEach(function(tr){ try{ tr.stop(); }catch(e){} });
    }).catch(function(){ /* المستخدم رفض ولا لا يوجد ميك */ });
  }catch(e){}
}

function seatTap(i, tappedBtn){
  var st = app.st;
  if(!st){ showToast(t("voiceBody")); return; }
  normSeats(st);
  var rec = st.seats[i];
  if(rec && rec.id === app.peerId){ openSeatSheet(i); return; }
  if(app.isHost || (rec && window.BHAdmin && BHAdmin.canModerateRoom())){ openSeatSheet(i); return; }
  /* orgseat1229i: كنلقط حالة الرندر من نفس الزر اللي تنقر (b فـ shell.js) وقت النقرة.
     زر مرسوم خاوي (.free) كيفتح ورقة طلب الميكروفون فوراً بلا انتظار تحكيم وبلا
     بيانات قديمة؛ «مشغول» غير لزر ظاهر مشغول فديك اللحظة. إلا الزر ناقص كنرجعو
     لبيانات الحالة، وكنسجلو السياق باش seatAns المتأخر يبقى تابع لنفس القاعدة. */
  var _sb = (tappedBtn && tappedBtn.classList) ? tappedBtn :
    document.querySelector('#seatGrid [data-seat="' + i + '"]');
  var _looksFree = !!(_sb && _sb.classList.contains("free"));
  var _looksLocked = !!(_sb && _sb.classList.contains("locked"));
  var _looksOcc = !!(_sb && !_looksFree && !_looksLocked);
  if(!_sb){
    _looksLocked = !!st.locked[i];
    _looksOcc = !!(rec && seatLooksOccupied(rec));
    _looksFree = !_looksLocked && !_looksOcc;
  }
  app._seatTapCtx = { idx:i, at:now(), free:_looksFree, locked:_looksLocked, occupied:_looksOcc };
  if(_looksLocked){ showToast(t("seatLocked")); return; }
  if(_looksOcc){ showToast(t("seatTaken")); return; }
  /* orgtools1229f: النقر على مقعد فارغ كيوري ورقة فيها «طلب مايك — اجلس على الميك».
     التأكيد ينشئ نفس seatReq الذي كان يُرسل نيشان قبل هذا التغيير، دون تغيير فالصوت. */
  openSeatAskSheet(i);
}

function leaveSeat(){
  if(mySeatIdx() < 0) return;
  send({ t:"seatLeave", from:app.peerId });
  if(LK_CFG.room && LK_CFG.room.localParticipant && LK_CFG.room.localParticipant.isMicrophoneEnabled){
    LK_CFG.room.localParticipant.setMicrophoneEnabled(false).catch(function(){});
  }
  closeSeatSheet();
}

function askMic(){
  if(!app.st){ showToast(t("voiceBody")); return; }
  var i = mySeatIdx();
  if(i < 0){
    var free = firstFreeSeat();
    if(free < 0){ showToast(t("micNoSeat")); return; }
    lkWarm();
    if(app.isHost){
      /* المضيف ما كتوصلو رسالتو (self:false): كيقعد وكيعطي لراسو الميك نيشان */
      hostSeatSet(free, { id:app.peerId, name:(app.nick || "?"), mic:true, hand:false });
      showToast(t("micGranted"));
      return;
    }
    send({ t:"seatReq", from:app.peerId, idx:free, name:app.nick, wu:myAuthUid() });
    send({ t:"micAsk", from:app.peerId, want:true });
    showToast(t("seatAsked"));
    return;
  }
  var rec = seatAt(i);
  if(rec && rec.mic){
    toggleMyMic();
  }else{
    lkWarm();
    if(app.isHost){
      hostOnGrant({ id:app.peerId, on:true });
      showToast(t("micGranted"));
      return;
    }
    send({ t:"micAsk", from:app.peerId, want:true });
    showToast(t("micPending"));
  }
}
function toggleMyMic(){
  var room = LK_CFG.room, lp = room && room.localParticipant;
  if(!lp) return;
  LK_CFG.mutedByMe = !!lp.isMicrophoneEnabled;
  lp.setMicrophoneEnabled(!lp.isMicrophoneEnabled).then(renderVoice).catch(function(e){
    LK_CFG.err = String((e && e.message) || e); renderVoice();
  });
}
function toggleHand(){
  var i = mySeatIdx();
  if(i < 0){ showToast(t("micNoSeat")); return; }
  var rec = seatAt(i);
  var up = !(rec && rec.hand);
  send({ t:"hand", from:app.peerId, up:up });
  showToast(t(up ? "handOn" : "handOff"));
}

/* --- الصوت: كيتطبق حسب قرار المضيف --- */
function applyMicPolicy(){
  var room = LK_CFG.room, lp = room && room.localParticipant;
  if(!lp) return;
  var i = mySeatIdx();
  var rec = i >= 0 ? seatAt(i) : null;
  var allowedNow = !!(rec && rec.mic);
  if(allowedNow && !rec._notified){
    rec._notified = true;
    if(app.micAskSentAt && now() - app.micAskSentAt < 20000){ showToast(t("micGranted")); app.micAskSentAt = 0; }
  }
  if(allowedNow){
    if(!lp.isMicrophoneEnabled && !LK_CFG.mutedByMe){
      lp.setMicrophoneEnabled(true).then(renderVoice).catch(function(e){
        LK_CFG.err = String((e && e.message) || e); renderVoice();
      });
    }
  }else{
    LK_CFG.mutedByMe = false;
    if(lp.isMicrophoneEnabled) lp.setMicrophoneEnabled(false).catch(function(){});
  }
}

/* --- ورقة طلب الميكروفون من مقعد فارغ (orgtools1229f) --- */
function openSeatAskSheet(i){
  var box = $("seatSheet"); if(!box) return;
  var h = '<div class="sh">' + esc(t("shEmptyTitle")) + " · #" + (i + 1) + '</div>';
  h += '<button class="btn primary" type="button" data-sh="askSeatMic">' + esc(t("shAskMicSit")) + '</button>';
  h += '<button class="btn ghost sm" type="button" data-sh="close">' + esc(t("shClose")) + '</button>';
  box.innerHTML = h; box.hidden = false;
  box.onclick = function(ev){
    var b = ev.target.closest("[data-sh]"); if(!b) return;
    var a = b.getAttribute("data-sh");
    if(a === "close"){ closeSeatSheet(); return; }
    if(a === "askSeatMic"){
      lkWarm();
      send({ t:"seatReq", from:app.peerId, idx:i, name:app.nick, wu:myAuthUid() });
      showToast(t("seatAsked"));
    }
    closeSeatSheet();
  };
}

/* --- الشيت السفلي للمقعد --- */
function openSeatSheet(i){
  var box = $("seatSheet"); if(!box) return;
  var st = app.st; normSeats(st);
  var rec = st.seats[i], locked = !!st.locked[i];
  var mine = rec && rec.id === app.peerId;
  var h = '<div class="sh">' + esc((rec ? (rec.name || "?") : (locked ? t("shLockedTitle") : t("shEmptyTitle"))) + " · #" + (i + 1)) + '</div>';
  if(rec){
    var _rp=findPlayer(rec.id);
    var _role=(app.hostId && rec.id===app.hostId)?t("roleHost"):((_rp && window.BHAdmin && BHAdmin.isModeratorRole(_rp.adminRole))?t("roleMod"):(rec.mic?t("roleSpeaker"):t("roleListener")));
    h+='<p class="hint" style="margin:4px 0 0">'+esc(_role)+(rec.hand?' · '+esc(t("pending")):'')+'</p>';
  }else if(locked){
    h+='<p class="hint" style="margin:4px 0 0">'+esc(t("seatLocked"))+'</p>';
  }
  if(rec){
    var gt = giftTotalsFor(rec.id);
    var lastG = gt.last ? giftById(gt.last.id) : null;
    h += '<div class="shGifts">' +
      '<div class="shGRow"><span>🎁 ' + esc(t("shGiftCount")) + '</span><b>' + (gt.count || 0) + '</b></div>' +
      '<div class="shGRow"><span>🪙 ' + esc(t("shGiftTotal")) + '</span><b>' + (gt.coins || 0) + '</b></div>' +
      '<div class="shGRow"><span>' + esc(t("shGiftLast")) + '</span><b>' +
        (lastG ? (lastG.ico + " " + esc(giftLabel(lastG)) + " ×" + (gt.last.qty || 1)) : esc(t("shGiftNone"))) + '</b></div>' +
      '<p class="hint" style="margin:4px 0 0">' + esc(t("giftSessionNote")) + '</p>' +
    '</div>';
    if(seatIsGhost(rec)) h += '<p class="hint" style="margin:4px 0 0">' + esc(t("shGhostSeat")) + '</p>';
    if(!mine) h += '<button class="btn primary" type="button" data-sh="gift">🎁 ' + esc(t("shGiftSend")) + '</button>';
  }
  if(app.isHost){
    if(rec && !mine) h += '<button class="btn primary" type="button" data-sh="grant">' + esc(t(rec.mic ? "shRevoke" : "shGrant")) + '</button>';
    if(rec) h += '<button class="btn ghost" type="button" data-sh="love">' + esc(t("shLove")) + '</button>';
    if(rec && !mine) h += '<button class="btn ghost" type="button" data-sh="kick">' + esc(t("shKick")) + '</button>';
    if(rec && !mine && app.st.phase !== "play") h += '<button class="btn ghost" type="button" data-sh="removePlayer">' + esc(t("shRemovePlayer")) + '</button>';
    if(rec) h += seatMoveOptionsHtml(i);
    if(!rec && !mine) h += '<button class="btn primary" type="button" data-sh="sit">' + esc(t("shAskMicSit")) + '</button>';
    if(!rec) h += '<button class="btn ghost" type="button" data-sh="' + (locked ? "unlock" : "lock") + '">' + esc(t(locked ? "shUnlock" : "shLock")) + '</button>';
  }else if(window.BHAdmin && BHAdmin.canModerateRoom() && rec && !mine){
    h += '<p class="hint" style="margin:4px 0 0">مشرف: هذه الأزرار ترسل طلباً إلى المضيف، وهو يتحقق من رتبتك في الخادم قبل التنفيذ.</p>';
    h += '<button class="btn ghost" type="button" data-sh="adminKick">' + esc(t("shAdminKick")) + '</button>';
    h += seatMoveOptionsHtml(i);
    if(app.st.phase !== "play") h += '<button class="btn ghost" type="button" data-sh="adminRemove">' + esc(t("shAdminRemove")) + '</button>';
  }else if(mine){
    h += '<button class="btn ghost" type="button" data-sh="love">' + esc(t("shLove")) + '</button>';
    h += '<button class="btn ghost" type="button" data-sh="stand">' + esc(t("leaveSeat")) + '</button>';
  }
  h += '<button class="btn ghost sm" type="button" data-sh="close">' + esc(t("shClose")) + '</button>';
  box.innerHTML = h; box.hidden = false;
  box.onclick = function(ev){
    var b = ev.target.closest("[data-sh]"); if(!b) return;
    var a = b.getAttribute("data-sh");
    if(a === "close"){ closeSeatSheet(); return; }
    if(a === "grant"){
      var on = !(rec && rec.mic);
      hostSeatSet(i, { id:rec.id, name:rec.name, mic:on, hand:false, walletUserId:(rec.walletUserId || null) });
      send({ t:"micAns", from:app.peerId, to:rec.id, on:on });
    }
    if(a === "kick"){ hostSeatClear(i); }
    if(a === "removePlayer"){ if(hostRemovePlayer(rec.id)) showToast(t("playerRemoved")); }
    if(a === "adminKick"){ if(window.BHAdmin && BHAdmin.requestClearSeat(i)) showToast(t("adminReqSent")); }
    if(a === "adminRemove"){ if(window.BHAdmin && BHAdmin.requestRemovePlayer(rec.id)) showToast(t("adminReqSent")); }
    if(a === "moveSeat"){
      var _sel=document.getElementById("moveSeatSel");
      var _dest=_sel?Number(_sel.value):-1;
      if(app.isHost){ showToast(hostMoveSeat(i,_dest)?t("seatMoved"):t("seatMoveBad")); }
      else if(window.BHAdmin && rec && BHAdmin.requestMoveSeat && BHAdmin.requestMoveSeat(i,_dest,rec.id)){ showToast(t("adminReqSent")); }
      else { showToast(t("adminDenied")); }
    }
    if(a === "lock"){ hostLock(i, true); }
    if(a === "unlock"){ hostLock(i, false); }
    if(a === "askSeatMic"){
      lkWarm();
      send({ t:"seatReq", from:app.peerId, idx:i, name:app.nick, wu:myAuthUid() });
      showToast(t("seatAsked"));
    }
    if(a === "sit"){
      hostSeatSet(i, { id:app.peerId, name:(app.nick || "?"), mic:true, hand:false });
      lkWarm();
    }
    if(a === "love"){ send({ t:"love", from:app.peerId, idx:i }); loveFxAt(i); }
    if(a === "gift"){
      closeSeatSheet();
      if(typeof openGiftsWith === "function") openGiftsWith(null, rec && rec.id);
      return;
    }
    if(a === "stand"){ leaveSeat(); }
    closeSeatSheet();
  };
}
function closeSeatSheet(){ var b = $("seatSheet"); if(b){ b.hidden = true; b.innerHTML = ""; } }

function loveFxAt(i){
  var el = document.querySelector('[data-seat="' + i + '"]');
  if(!el) return;
  var r = el.getBoundingClientRect();
  var d = document.createElement("div");
  d.className = "loveFx"; d.textContent = "❤️";
  d.style.left = (r.left + r.width / 2 - 10) + "px";
  d.style.top = (r.top - 6) + "px";
  document.body.appendChild(d);
  setTimeout(function(){ try{ d.remove(); }catch(e){} }, 1400);
}

/* --- الرسم ديال المرحلة --- */
function renderVoice(){
  var st = app.st;
  if(st) normSeats(st);
  var grid = $("seatGrid");
  if(grid){
    var seats = (st && st.seats) || [], locked = (st && st.locked) || {};
    var mine = mySeatIdx(), spk = LK_CFG.speakers || [];
    var h = "";
    for(var i=0;i<seatVisibleCount(st);i++){
      var r = seats[i];
      if(r && !seatLooksOccupied(r)) r = null;   /* orgseat1229g: الشبح هنا = شاغل ما يبقىش فبلايرز أخر حالة من المضيف */
      if(r){
        var isMe = r.id === app.peerId;
        var speaking = spk.indexOf(r.id) !== -1 || spk.indexOf(r.name) !== -1;
        var gt = giftTotalsFor(r.id).coins || 0;
        var _cpMap = window.__BH_CP_PARTNERS__ || {};
        var _cpInfo = (r.walletUserId && _cpMap[r.walletUserId]) ? _cpMap[r.walletUserId] : null;
        var isHostSeat = !!(app.hostId && r.id === app.hostId);
        var _sp2=findPlayer(r.id); var isModSeat=!isHostSeat && !!(window.BHAdmin && _sp2 && BHAdmin.isModeratorRole(_sp2.adminRole));
        h += '<button class="seatBtn on' + (isMe ? " mine" : "") + (isHostSeat ? " hostseat" : "") + (r.mic ? " live2" : "") + (speaking ? " speaking" : "") +
             '" type="button" data-seat="' + i + '" aria-label="' + esc((r.name || "?") + " " + (r.mic ? t("speaking") : "") +
             (gt ? " · " + gt + " " + t("giftCoin") : "") + (_cpInfo ? " · CP مستوى " + (_cpInfo.level || 1) : "")) + '">' +
             (r.hand ? '<span class="hd2" aria-hidden="true">✋</span>' : "") +
             (isHostSeat ? '<span class="crown2" aria-hidden="true">👑</span>' : "") +
             (isModSeat ? '<span class="mod2" aria-hidden="true" title="' + esc(t("roleMod")) + '">🛡️</span>' : "") +
             (_cpInfo ? '<span class="cpBadge2" aria-hidden="true" title="شريك CP">💞 CP ' + (_cpInfo.level || 1) + '</span>' : "") +
             '<span class="mi2" aria-hidden="true">' + (r.mic ? "🎙️" : "🔇") + '</span>' +
             '<span class="av2" aria-hidden="true">' + esc((r.name || "?").trim().charAt(0).toUpperCase()) + '</span>' +
             '<span class="nm2">' + esc(r.name || "?") + '</span>' +
             (gt ? '<span class="seatGift" title="' + esc(t("giftReceived")) + '">🪙 ' + (gt > 999 ? (Math.round(gt / 100) / 10) + "k" : gt) + '</span>' : "") +
             '</button>';
      }else if(locked[i]){
        h += '<button class="seatBtn locked" type="button" data-seat="' + i + '"><span class="si" aria-hidden="true">🔒</span><span class="lb">' + esc(t("seatLockedShort")) + '</span></button>';
      }else{
        h += '<button class="seatBtn free" type="button" data-seat="' + i + '"><span class="si" aria-hidden="true">🎤</span><span class="lb">' + esc(t("seatFreeShort")) + '</span></button>';
      }
    }
    if(h !== renderVoice._g){ grid.innerHTML = h; renderVoice._g = h; }

    var meta = $("stageMeta");
    if(meta){
      var onMic = 0, pending = 0;
      for(var j2=0;j2<SEAT_N;j2++){ var r2 = seats[j2]; if(r2 && !seatIsGhost(r2)){ if(r2.mic) onMic++; if(r2.hand) pending++; } }
      var listen = players().filter(function(p){ return isOnline(p) && seatedIds().indexOf(p.id) === -1; }).length;
      var mtxt = t("stageMeta", { a:onMic, b:listen });
      if(pending) mtxt += " · " + pending + " " + t("pending");
      if(meta.textContent !== mtxt) meta.textContent = mtxt;
    }
    var lbox = $("listeners");
    if(lbox){
      var chips = '<span class="lChip">👂 ' + esc(t("listening")) + '</span>';
      players().filter(function(p){ return isOnline(p) && seatedIds().indexOf(p.id) === -1; }).forEach(function(p){
        chips += '<span class="lChip">' + esc(p.name || "?") + '</span>';
      });
      if(lbox.innerHTML !== chips) lbox.innerHTML = chips;
    }
  }

  var pill = $("vPill"), pt = $("vPillTxt"), dot = $("vDot");
  var key = LK_CFG.state === "ready" ? "voiceReady" : LK_CFG.state === "connecting" ? "voiceConnecting" : LK_CFG.state === "error" ? "voiceError" : "voiceIdle";
  if(pill) pill.setAttribute("data-state", LK_CFG.state);
  if(pt) pt.textContent = t(key);
  if(dot) dot.className = "dot " + (LK_CFG.state === "ready" ? "live" : LK_CFG.state === "error" ? "bad" : "warn");

  var i2 = mySeatIdx(), rec2 = i2 >= 0 ? seatAt(i2) : null;
  var liveOn = !!(LK_CFG.room && LK_CFG.room.localParticipant && LK_CFG.room.localParticipant.isMicrophoneEnabled);
  var mb = $("micBtn"), mt = $("micBtnTxt");
  if(mb){
    mb.disabled = LK_CFG.state !== "ready" && LK_CFG.state !== "idle";
    mb.setAttribute("aria-pressed", liveOn ? "true" : "false");
    mb.textContent = "🎙️ ";
    var span = document.createElement("span"); span.id = "micBtnTxt";
    span.textContent = rec2 && rec2.mic ? t(liveOn ? "micOn" : "micOff") : t("micAsk");
    mb.appendChild(span);
  }
  var hb = $("handBtn"), ht = $("handBtnTxt");
  if(hb){
    hb.hidden = !(rec2);
    hb.setAttribute("aria-pressed", rec2 && rec2.hand ? "true" : "false");
  }
  var lsb = $("leaveSeatBtn"); if(lsb) lsb.hidden = !(rec2);
  var scb = $("seatCountBtn");
  if(scb){
    scb.hidden = !app.isHost;
    var _sl = seatLimitOf(st);
    scb.textContent = "🪑 " + t("seatCount", { a: _sl });
    scb.onclick = function(){
      if(!app.isHost || !app.st) return;
      var _cur = seatLimitOf(app.st); app.st.seatLimit = (_cur >= 30 ? 5 : _cur + 5);
      broadcastState();
    };
  }

  var hint = $("vHint");
  var hintTxt = t("voiceBody");
  if(LK_CFG.state === "error" && LK_CFG.err) hintTxt = t("voiceError") + ": " + LK_CFG.err;
  else if(LK_CFG.state === "connecting") hintTxt = t("voiceConnectingNote");
  else if(rec2 && !rec2.mic) hintTxt = t("micPending");
  else if(rec2 && rec2.mic && !liveOn) hintTxt = t("micOff2extra") || t("voiceMicOffHint");
  if(hint) hint.textContent = hintTxt;
  var rb = $("vRetry");
  if(rb){
    rb.hidden = LK_CFG.state !== "error";
    rb.textContent = t("voiceRetry");
    rb.onclick = function(){ LK_CFG.err = ""; lkSetState("connecting"); try{ voiceEnter(app.code); }catch(e){} };
  }
  try{ applyMicPolicy(); }catch(e){}
}

function voiceLeave(silent){
  LK_CFG.speakers = [];
  var room = LK_CFG.room; LK_CFG.room = null; LK_CFG.mic = false; LK_CFG.code = null;
  if(room){ try{ room.disconnect(); }catch(e){} }
  var box = $("vAudio"); if(box) box.innerHTML = "";
  if(!silent){ LK_CFG.err = ""; lkSetState("idle"); }
  else renderVoice();
}

function voiceEnter(code){
  if(!code) return;
  if(LK_CFG.room && LK_CFG.code === code) return;
  voiceLeave(true);
  LK_CFG.code = code; LK_CFG.err = "";
  lkSetState("connecting");
  var LK;
  lkLoadLib().then(function(lib){
    LK = lib;
    return fetch(LK_CFG.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ room: code, name: (app.nick || "guest"), key: LK_CFG.key })
    }).then(function(r){ if(!r.ok) throw new Error("token " + r.status); return r.json(); })
      .then(function(j){ if(!j || !j.token) throw new Error("token missing"); return j.token; });
  }).then(function(token){
    if(LK_CFG.code !== code) throw new Error("left");
    var room = new LK.Room({ adaptiveStream: true, dynacast: true });
    room.on(LK.RoomEvent.TrackSubscribed, function(track){
      if(track.kind !== "audio") return;
      var box = $("vAudio"); if(!box) return;
      var el = track.attach(); el.autoplay = true; el.setAttribute("playsinline", ""); box.appendChild(el);
      try{ el.play().catch(function(){}); }catch(e){}
      renderVoice();
    });
    room.on(LK.RoomEvent.TrackUnsubscribed, function(track){ try{ track.detach().forEach(function(el){ el.remove(); }); }catch(e){} renderVoice(); });
    room.on(LK.RoomEvent.ParticipantConnected, function(){ renderVoice(); });
    room.on(LK.RoomEvent.ParticipantDisconnected, function(){ renderVoice(); });
    room.on(LK.RoomEvent.TrackMuted, function(){ renderVoice(); });
    room.on(LK.RoomEvent.TrackUnmuted, function(){ renderVoice(); });
    room.on(LK.RoomEvent.ActiveSpeakersChanged, function(speakers){
      LK_CFG.speakers = (speakers || []).map(function(p){ return p.identity; });
      renderVoice();
    });
    room.on(LK.RoomEvent.Disconnected, function(){ if(LK_CFG.room === room){ LK_CFG.room = null; lkSetState("idle"); } });
    return room.connect(LK_CFG.url, token).then(function(){ return room; });
  }).then(function(room){
    if(LK_CFG.code !== code){ try{ room.disconnect(); }catch(e){} return; }
    LK_CFG.room = room;
    lkSetState("ready");
  }).catch(function(e){
    if(LK_CFG.code === code){
      LK_CFG.room = null;
      lkSetState("error", String((e && e.message) || e));
    }
  });
}

function micToggle(){ askMic(); }
function _unusedMicToggle(){
  var room = LK_CFG.room;
  if(!room){ voiceEnter(app.code); return; }
  var lp = room.localParticipant;
  var on = !!lp.isMicrophoneEnabled;
  lp.setMicrophoneEnabled(!on).then(function(){
    LK_CFG.mic = !on; renderVoice();
  }).catch(function(e){
    LK_CFG.err = String((e && e.message) || e);
    LK_CFG.state = "error"; renderVoice();
  });
}

function renderRoom(){
  /* حالة احتياطية: اللاعب العادي ممكن يكون دون st (المضيف مازال ما وصلش)،
     وبلا هذا السطر الصفحة تزول فالفراغ */
  var st = app.st || { players: [], phase: "lobby", scores: {}, order: [], game: null, hostId: null, round: 0 };
  $("roomCode").textContent = app.code || "------";
  var banner = "";
  if(app.conn !== "live") banner = '<div class="banner"><span class="dot warn"></span>' + esc(t(app.conn === "offline" ? "connOffline" : "connReconnect")) + '</div>';
  else if(app.isHost) banner = '<div class="banner ok"><span class="dot live"></span>' + esc(t("host")) + ' · ' + esc(t("connLive")) + '</div>';
  if(app.seat) banner += '<div class="banner gold" style="margin-top:8px"><span class="dot warn"></span>' + esc(t("seatBadge")) + '</div>';
  $("roomBanner").innerHTML = banner;

  var list = sortedPlayers();
  var html = "";
  if(!list.length){
    html = '<div class="pRow"><div class="pMeta"><div class="pName" style="opacity:.6">' + esc(t("connConnecting")) + '</div></div></div>';
  }
  list.forEach(function(p){
    var on = isOnline(p);
    var stt, scls;
    if(p.id === app.peerId){
      if(app.conn === "live"){ stt = t("onlineLabel"); scls = "on"; }
      else if(app.conn === "offline"){ stt = t("offlineLabel"); scls = "off"; }
      else { stt = t("connectingLabel"); scls = "wait"; }
    }else if(on){ stt = t("onlineLabel"); scls = "on"; }
    else { stt = t("offlineLabel"); scls = "off"; }
    var tags = "";
    if(p.id === st.hostId) tags += '<span class="tag host">' + esc(t("host")) + '</span>';
    if(p.id === app.peerId && window.BHAdmin && BHAdmin.isModeratorRole(BHAdmin.myRole())) tags += '<span class="tag">' + esc(BHAdmin.roleLabel(BHAdmin.myRole())) + '</span>';
    if(p.id === app.peerId) tags += '<span class="tag you">' + esc(t("you")) + '</span>';
    if(st.order && st.order.length && st.order.indexOf(p.id) === -1 && st.phase !== "lobby")
      tags += '<span class="tag spec">' + esc(t("spec")) + '</span>';
    var sc = (st.scores && st.scores[p.id]) || 0;
    html += '<div class="pRow ' + (p.id === app.peerId ? "me " : "") + (on ? "" : "off") + '">' +
      '<div class="pAv">' + esc((p.name || "?").trim().charAt(0).toUpperCase()) + '</div>' +
      '<div class="pMeta"><div class="pName">' + esc(p.name || "?") + '</div>' +
      '<div class="pState ' + scls + '"><span class="dot ' + (scls === "on" ? "live" : (scls === "wait" ? "warn" : "dead")) + '"></span>' + esc(stt) + '</div>' +
      '<div class="pTags">' + tags + '</div></div>' +
      (st.game ? '<span class="pScore">' + sc + '</span>' : '') +
      (app.isHost && p.id !== app.peerId && !on && st.phase !== "play" ? '<button class="btn ghost sm" type="button" data-rmplayer="' + esc(p.id) + '">' + esc(t("pRemove")) + '</button>' : '') +
      (!app.isHost && p.id !== app.peerId && p.id !== st.hostId && st.phase !== "play" && window.BHAdmin && BHAdmin.canModerateRoom() ? '<button class="btn ghost sm" type="button" data-adminrm="' + esc(p.id) + '">' + esc(t("pAdminRemove")) + '</button>' : '') +
      '</div>';
  });
  $("pList").innerHTML = html;
  var _pl = $("pList");
  if(_pl) _pl.onclick = function(ev){
    if(!ev.target || !ev.target.closest) return;
    var b = ev.target.closest("[data-rmplayer]");
    if(b){ if(hostRemovePlayer(b.getAttribute("data-rmplayer"))) showToast(t("playerRemoved")); return; }
    var bm = ev.target.closest("[data-adminrm]");
    if(bm && window.BHAdmin && BHAdmin.requestRemovePlayer(bm.getAttribute("data-adminrm"))) showToast(t("adminReqSent"));
  };
  $("pCount").textContent = t("playersCount", { a: list.length, b: MAX_PLAYERS });
  paintRoomState();
  renderChat();
  $("roomDisc").innerHTML = '<b>' + esc(t("humansNote")) + '</b><br>' + esc(t("fairNote"));

  /* الألعاب: أي لاعب حاضر يقدر يختار ويبدا — المضيف كيبقى غير الحكم الداخلي للحالة، دون تغيير فالبلاصة/الميك/الهدايا/الصوت */
  $("hostBox").hidden = !app.code;
  $("guestBox").hidden = true;
  $("guestHint").textContent = t("waitHost");
  /* وضع التجربة الفردية: بان صريح دون أي بوت */
  var aloneCount = players().filter(isOnline).length;
  var showSolo = aloneCount < 2 && (app.st ? st.phase !== "play" : true);
  $("soloBox").hidden = !showSolo;
  if(showSolo){
    var connBad = app.conn !== "live";
    $("soloTitleEl").textContent = t(connBad ? "soloConnTitle" : "soloTitle");
    $("soloBodyEl").textContent = t(connBad ? "soloConnBody" : "soloBody");
  }
  /* زر «افتح تبويب ثاني»: متاح دايماً داخل الغرفة (ماشي غير ملي تكون بوحدك) */
  $("tabBox").hidden = !app.code;
  $("tabBoxHintEl").textContent = t("tabBoxHint");
  if(app.code && !$("joinPanel").hidden){
    $("joinUrlInput").value = joinUrl(2);
    $("joinOpenLink").setAttribute("href", joinUrl(2));
    if(typeof sizeJoinUrl === "function") sizeJoinUrl();
  }
  {
    var gg = "";
    APP_GAMES.map(function(x){ return [x.key, x.nameKey, x.subKey, x.ico]; }).forEach(function(g){
      gg += '<button class="gCard ' + (app.selGame === g[0] ? "on" : "") + '" type="button" data-pick="' + g[0] + '">' +
        '<span class="gIcon">' + g[3] + '</span><b>' + esc(t(g[1])) + '</b><span>' + esc(t(g[2])) + '</span></button>';
    });
    $("gGrid").innerHTML = gg;
    var onlineCount = players().filter(isOnline).length;
    var readyCount = players().filter(function(p){ return isOnline(p) && isRecent(p); }).length;
    var playing = st.phase === "play";
    $("startBtn").disabled = readyCount < 2 || app.conn !== "live" || (playing && !app.isHost);
    $("startBtn").textContent = playing ? t("startNew") : t("start");
    $("startHint").textContent = playing ? t("roundLive") : (readyCount < 2 ? t("needTwo") : t("startHint"));
    $("resumeBtn").hidden = !playing;
  }
  try{ renderRoundBox(); }catch(e){}
  try{ renderGifts(); }catch(e){}
}

/* جدول اللعب: شكون داخل وشكون يتفرج، مع دخول/خروج واضح.
   roomfix5: شريط رقيق سطر واحد فوق الميكروفونات (بلا ما يغطيهم)، والتفاصيل
   واللائحة كاملة كتفتح غير بالضغط على «التفاصيل». أزرار الانضمام/الخروج
   (rbQueueBtn/rbOutBtn) ونفس رسائل wantin/wantout دون تغيير. */
function renderRoundBox(){
  var box = $("roundBox"); if(!box) return;
  var st = app.st;
  var hideBox = function(){ box.hidden = true; try{ document.body.classList.remove("rbBarOn"); }catch(e){} };
  if(!app.code || !st){ hideBox(); return; }
  var list = players().filter(isOnline);
  if(!list.length) list = players();   /* احتياط: اللاعب الذي ادخل متأخر */
  if(!list.length){ hideBox(); return; }
  box.hidden = false;
  try{ document.body.classList.add("rbBarOn"); }catch(e){}
  var playing = st.phase === "play";
  var order = st.order || [], outIds = st.out || [], queueIds = st.queue || [];
  var iAmIn = playing ? order.indexOf(app.peerId) !== -1 : outIds.indexOf(app.peerId) === -1;
  var amQueued = !iAmIn && queueIds.indexOf(app.peerId) !== -1;
  var amOut = !playing && outIds.indexOf(app.peerId) !== -1;
  var me = null;
  list.forEach(function(p){ if(p.id === app.peerId) me = p; });
  var myWord = iAmIn ? t("rbIn") : (amQueued ? t("rbQueued") : t("rbWatch"));
  var open = !!app.rbOpen;
  var h = '<div class="rbBar"><span class="label rbTitleLbl">' + esc(t("rbTitle")) + '</span>' +
    (playing ? '<span class="chip gold rbRoundChip">' + esc(t("roundWord")) + " " + st.round + '</span>' : '') +
    '<span class="rbMine">' + esc((me && me.name) || "?") + ' · ' + esc(myWord) + '</span>';
  if(!app.isHost){
    if(playing && !iAmIn){
      h += '<button class="btn sm rbAct ' + (amQueued ? "" : "primary") + '" type="button" id="rbQueueBtn"' +
        (amQueued ? " disabled" : "") + '>' + esc(t(amQueued ? "rbQueued" : "rbJoin")) + '</button>';
    }else if(!playing){
      h += '<button class="btn sm rbAct ' + (amOut ? "primary" : "ghost") + '" type="button" id="rbOutBtn">' +
        esc(t(amOut ? "rbInBtn" : "rbOut")) + '</button>';
    }
  }
  h += '<button class="rbToggle" type="button" id="rbToggle" aria-expanded="' + (open ? "true" : "false") + '">' +
    esc(t("rbDetails")) + (open ? ' \u25B4' : ' \u25BE') + '</button></div>';
  h += '<div class="rbDetail" id="rbDetail"' + (open ? "" : " hidden") + '>';
  h += '<p class="hint" style="margin:4px 0 0">' + esc(t(playing ? "rbHintLive" : "rbHint")) + '</p>';
  list.forEach(function(p){
    var inn = playing ? order.indexOf(p.id) !== -1 : outIds.indexOf(p.id) === -1;
    var q = !inn && queueIds.indexOf(p.id) !== -1;
    var word = inn ? t("rbIn") : (q ? t("rbQueued") : t("rbWatch"));
    h += '<div class="rbRow ' + (inn ? "in" : "watch") + '"><span class="nm">' + esc(p.name || "?") +
      (p.id === app.peerId ? ' · ' + esc(t("youShort")) : '') + '</span><span class="st">' + esc(word) + '</span></div>';
  });
  if(!app.isHost && playing && amQueued) h += '<p class="hint" style="margin:6px 0 0">' + esc(t("rbQueueNote")) + '</p>';
  h += '</div>';
  box.innerHTML = h;
  var tg = $("rbToggle");
  if(tg) tg.onclick = function(){
    app.rbOpen = !app.rbOpen;
    var d = $("rbDetail"); if(d) d.hidden = !app.rbOpen;
    this.setAttribute("aria-expanded", app.rbOpen ? "true" : "false");
    this.textContent = t("rbDetails") + (app.rbOpen ? " \u25B4" : " \u25BE");
  };
  var qb = $("rbQueueBtn");
  if(qb) qb.onclick = function(){ this.disabled = true; this.textContent = t("rbQueued"); send({ t:"wantin", from:app.peerId }); };
  var ob = $("rbOutBtn");
  if(ob) ob.onclick = function(){
    var amOut2 = (app.st.out || []).indexOf(app.peerId) !== -1;
    send({ t:"wantout", from:app.peerId, on: amOut2 ? false : true });
  };
}

/* شريط النقط: باين دايماً فوق اللعبة، وكيتحرك ملي كيتزاد النقط */
function renderGameTop(){
  var el = $("gameTop"); if(!el) return;
  var st = app.st;
  if(!st || !st.game){ el.innerHTML = ""; return; }
  var meta = { xo:["⭕","xoName"], quiz:["❓","qzName"], dom:["🁫","domName"], draw:["🎨","drawName"], ludo:["🎲","ludoName"], hc:["🃏","hcName"], sp:["⚡","spName"] }[st.game] || ["🎮","gamesTitle"];
  var ids = (st.order && st.order.length ? st.order : (st.players||[]).map(function(p){ return p.id; }));
  var rows = ids.map(function(id){
    var p = findPlayer(id) || { name:"?" };
    return { id:id, name:p.name || "?", sc:(st.scores && st.scores[id]) || 0 };
  }).sort(function(a,b){ return b.sc - a.sc; });
  app.lastScores = app.lastScores || {};
  var changed = {};
  rows.forEach(function(r){
    var prev = app.lastScores[r.id];
    if(prev !== undefined && r.sc > prev) changed[r.id] = true;
    app.lastScores[r.id] = r.sc;
  });
  var chips = rows.map(function(r){
    return '<span class="sChip2' + (r.id === app.peerId ? " me" : "") + (changed[r.id] ? " bump" : "") + '">' +
      esc(r.name) + ' <b>' + r.sc + '</b></span>';
  }).join("");
  el.innerHTML = '<div class="gtCard"><div class="gtHead"><b><span class="ico">' + meta[0] + '</span>' + esc(t(meta[1])) + '</b>' +
    '<span class="chip gold">' + esc(t("roundWord")) + (st.round ? " " + st.round : "") + '</span></div>' +
    (chips ? '<div class="scoreStrip">' + chips + '</div>' : '') + '</div>';
}

/* تأثير الفوز: قصاصات وردية وذهبية فوق الشاشة (بلا صوت مفاجئ) */
function fxConfetti(){
  var c = document.getElementById("confetti");
  if(!c){ c = document.createElement("canvas"); c.id = "confetti"; document.body.appendChild(c); }
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  c.style.width = innerWidth + "px"; c.style.height = innerHeight + "px";
  var g = c.getContext("2d"); g.scale(dpr, dpr);
  var cols = ["#e9bd58", "#fff8e9", "#c8323e", "#8fd3ae", "#f0c66f"];
  var ps = [];
  for(var i = 0; i < 90; i++){
    ps.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.4,
      vx: (Math.random() - 0.5) * 2.2, vy: 2 + Math.random() * 3.2,
      s: 3 + Math.random() * 4, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.25,
      col: cols[(Math.random() * cols.length) | 0] });
  }
  var t0 = performance.now();
  function frame(t){
    var dt = Math.min(34, t - t0 > 0 ? 16 : 16);
    g.clearRect(0, 0, innerWidth, innerHeight);
    ps.forEach(function(p){
      p.x += p.vx; p.y += p.vy; p.vy += 0.045; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.col;
      g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); g.restore();
    });
    if(t - t0 < 2600) requestAnimationFrame(frame);
    else { g.clearRect(0, 0, innerWidth, innerHeight); }
  }
  requestAnimationFrame(frame);
}

/* شريط المتفرج داخل شاشة اللعبة: باين، ومعه سجل مباشر للجولة الجاية */
function renderSpecBar(){
  var el = $("specBar"); if(!el) return;
  var st = app.st;
  if(!st || !st.game || st.phase !== "play"){
    el.hidden = true; el.innerHTML = ""; return;
  }
  var inOrder = (st.order || []).indexOf(app.peerId) !== -1;
  if(inOrder){ app.specQueued = false; el.hidden = true; el.innerHTML = ""; return; }
  var queued = ((st.queue || []).indexOf(app.peerId) !== -1) || !!app.specQueued;
  el.hidden = false;
  el.innerHTML = '<div class="sbRow"><div class="sbTx"><b>' + esc(t("specTitle")) + '</b><span>' +
    esc(queued ? t("rbQueueNote") : t("specHint")) + '</span></div>' +
    '<button class="btn ' + (queued ? "" : "primary") + '" type="button" id="specQueueBtn"' +
    (queued ? " disabled" : "") + '>' + esc(queued ? t("rbQueued") : t("rbJoin")) + '</button></div>';
  var b = $("specQueueBtn");
  if(b) b.onclick = function(){
    if(!app.code) return;
    app.specQueued = true;
    this.disabled = true; this.textContent = t("rbQueued");
    send({ t:"wantin", from:app.peerId });
  };
}

function renderGame(){
  var st = app.st;
  if(!st || !st.game){ app.screen = "room"; paint(); return; }
  $("gameBanner").innerHTML = app.conn !== "live"
    ? '<div class="banner"><span class="dot warn"></span>' + esc(t("connReconnect")) + '</div>' : '';
  try{ renderSpecBar(); }catch(e){}

  var iAmIn = st.order.indexOf(app.peerId) !== -1;
  var myTurn = iAmIn && st.turn === st.order.indexOf(app.peerId);
  try{ renderGameTop(); }catch(e){}
  if(st.phase === "over" && st.result && st.result.kind === "win" && app.fxFor !== (st.round + "-" + st.result.winnerId)){
    app.fxFor = st.round + "-" + st.result.winnerId;
    try{ fxConfetti(); }catch(e){}
  }
  var html = "";

  if(st.game === "ludo" || st.game === "hc" || st.game === "sp"){
    html += renderNewGame(st, iAmIn, myTurn);
  } else if(st.game === "xo"){
    var board = st.xo.board, win = st.xo.win;
    if(st.phase === "over"){
      var r = st.result || { kind:"draw" };
      var wname = r.winnerId ? (findPlayer(r.winnerId) || {}).name : "";
      html += '<div class="result"><div class="bigE">' + (r.kind === "win" ? "🏆" : "🤝") + '</div>' +
        '<h3>' + esc(r.kind === "win" ? t("winTitle", {n: wname || "?"}) : t("drawTitle")) + '</h3>' +
        '<p>' + esc(r.kind === "win" ? t("winSub", {n: st.round}) : t("drawSub")) + '</p></div>';
    }else{
      var turnId = st.order[st.turn];
      var tname = (findPlayer(turnId) || {}).name || "?";
      html += '<div class="turnBar"><span class="dot ' + (myTurn ? "live" : "") + '"></span><div class="who">' +
        esc(myTurn ? t("turnYou") : t("turnOf", {n: tname})) + '</div>' +
        (iAmIn ? '' : '<span class="tag spec">' + esc(t("spec")) + '</span>') + '</div>';
    }
    html += '<div class="xoBoard" id="xoBoard">';
    for(var i=0;i<9;i++){
      var v = board[i] || "";
      var cls = "xoCell" + (v ? " " + v.toLowerCase() : "") + (win && win.indexOf(i) !== -1 ? " win" : "");
      var dis = (!myTurn || v || st.phase !== "play") ? " disabled" : "";
      /* الخانة اللي فسطر الفوز كتعرف روحها للقارئ الصوتي */
      var lab = t("cellAria", {i:i+1}) + (win && win.indexOf(i) !== -1 ? " · " + t("cellWin") : "");
      html += '<button class="' + cls + '" type="button" data-cell="' + i + '" aria-label="' + esc(lab) + '"' + dis + '>' + (v || "") + '</button>';
    }
    html += '</div>';
    /* النقط */
    html += '<div class="scores">';
    st.order.forEach(function(id){
      var p = findPlayer(id) || { name:"?" };
      html += '<span class="sChip">' + esc(p.name) + ' <b>' + (st.scores[id] || 0) + '</b></span>';
    });
    html += '</div>';
    if(st.phase === "over"){
      html += '<div class="gap"></div>';
      html += '<button class="btn primary" type="button" id="rematchBtn">' + esc(t("rematch")) + '</button>';
    }
  }

  if(st.game === "quiz"){
    var q = st.quiz.pool[st.quiz.qi];
    var mine = st.quiz.answers[app.peerId];
    html += '<div class="qProg"><span>' + esc(t("qProg", {a: Math.min(st.quiz.qi+1, QUIZ_COUNT), b: QUIZ_COUNT})) + '</span>' +
      '<span>' + esc(t("scoreTag")) + ': ' + (st.scores[app.peerId] || 0) + '</span></div>';
    if(st.phase === "over"){
      var r2 = st.result || {kind:"draw"};
      var wn = r2.winnerId ? ((findPlayer(r2.winnerId) || {}).name) : "";
      html += '<div class="result"><div class="bigE">' + (r2.kind === "win" ? "🏆" : "🤝") + '</div>' +
        '<h3>' + esc(r2.kind === "win" ? t("winTitle", {n: wn || "?"}) : t("drawTitle")) + '</h3>' +
        '<p>' + esc(r2.kind === "win" ? t("scoreTag") + ": " + (st.scores[r2.winnerId] || 0) : t("drawSub")) + '</p></div>';
      html += '<div class="scores">';
      st.order.forEach(function(id){
        var p = findPlayer(id) || {name:"?"};
        html += '<span class="sChip">' + esc(p.name) + ' <b>' + (st.scores[id]||0) + '</b></span>';
      });
      html += '</div>';
      html += '<div class="gap"></div>';
      html += '<button class="btn primary" type="button" id="rematchBtn">' + esc(t("rematch")) + '</button>';
    }else{
      html += '<p class="qText">' + esc(q.q) + '</p><div class="qOpts">';
      for(var k=0;k<q.a.length;k++){
        var cls = "qOpt";
        if(st.quiz.reveal){
          if(k === q.c) cls += " correct";
          else if(mine === k) cls += " wrong";
        }else if(mine === k) cls += " picked";
        var dis = (mine !== undefined || st.quiz.reveal || !iAmIn) ? " disabled" : "";
        html += '<button class="' + cls + '" type="button" data-opt="' + k + '"' + dis + '>' +
          '<span class="k">' + String.fromCharCode(65+k) + '</span><span>' + esc(q.a[k]) + '</span></button>';
      }
      html += '</div>';
      var stt = "";
      if(!iAmIn) stt = t("specNote");
      else if(st.quiz.reveal) stt = mine === q.c ? t("correct") : t("wrong");
      else if(mine !== undefined) stt = t("waitOthers");
      else stt = t("qWaiting");
      html += '<div class="qStatus"><span class="dot ' + (st.quiz.reveal ? "live" : "warn") + '"></span>' + esc(stt) + '</div>';
    }
  }

  if(st.game === "dom")  html += renderDom();
  if(st.game === "draw") html += renderDraw();

  $("gameCard").innerHTML = html;
  if(st.game === "draw"){
    dwBind();
    dwTimerUI();
    var gi = $("dwInput");
    if(gi && app.st.draw && !app.st.draw.reveal && app.st.draw.drawer !== app.peerId){
      gi.addEventListener("keydown", function(ev){
        if(ev.key === "Enter"){ ev.preventDefault(); dwSubmitGuess(); }
      });
    }
  }
  var gd = $("gameDisc");
  if(gd){ gd.hidden = false; gd.innerHTML = '<b>' + esc(t("fairNote")) + '</b>'; }
}

function dwSubmitGuess(){
  var inp = $("dwInput");
  if(!inp) return;
  var v = (inp.value || "").trim();
  if(!v) return;
  inp.value = "";
  if(app.isHost) hostDrawGuess({ from: app.peerId, text: v });
  else sendMove({ t:"dguess", from: app.peerId, text: v });
}

/* =========================================================
   9. أحداث الواجهة
   ========================================================= */
function nick(){
  var v = ($("nickInput").value || "").trim();
  return v;
}
function requireNick(){
  var v = nick();
  if(!v){ showToast(t("needNick")); $("nickInput").focus(); return null; }
  app.nick = v.slice(0,16);
  if(!app.seat) store(LS_NICK, app.nick);
  return app.nick;
}
function randCode(){
  var s = "";
  var a = new Uint8Array(CODE_LEN); (window.crypto || window.msCrypto).getRandomValues(a);
  for(var i=0;i<CODE_LEN;i++) s += CODE_ALPHA[a[i] % CODE_ALPHA.length];
  return s;
}

$("createBtn").addEventListener("click", function(){ doCreateRoom(); });

$("joinBtn").addEventListener("click", function(){
  if(!requireNick()) return;
  var ok = doJoinByCode($("codeInput").value);
  if(!ok){ $("homeErr").textContent = t("joinBad"); return; }
  $("homeErr").textContent = "";
});
$("codeInput").addEventListener("input", function(){
  this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,CODE_LEN);
  $("homeErr").textContent = "";
});

$("copyBtn").addEventListener("click", function(){
  var txt = app.code || "";
  copyText(txt, function(ok){ showToast(ok ? t("copied") : txt); });
});
$("shareBtn").addEventListener("click", function(){
  var url = location.origin + location.pathname + "?room=" + (app.code || "");
  if(navigator.share){ navigator.share({ title:"Bahjawi Live", text: app.code, url: url }).catch(function(){}); return; }
  copyText(url, function(ok){ showToast(ok ? t("shareCopied") : url); });
});
function copyText(txt, cb){
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(function(){ cb(true); }, function(){ cb(false); });
      return;
    }
  }catch(e){}
  try{
    var ta = document.createElement("textarea");
    ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = document.execCommand("copy"); document.body.removeChild(ta); cb(ok);
  }catch(e){ cb(false); }
}

/* ===== زر «افتح تبويباً ثانياً (اللاعب 2)» =====
   المشكل الذي كان: فتيليغرام/السفاري/كروم فالهاتف window.open يرجع null (ولا نافذة
   about:blank فارغة)، والكود كان كيعتبرها نجاح ولا يظهر غير toast كيطير من بعد 2.4 ثانية.
   الآن: كنكشفو الحجب بجد، وكنبينو لوحة فيها الرابط كامل + زر نسخ + رابط حقيقي كيتفتح. */
function joinUrl(seat){
  var base = location.href.split("?")[0].split("#")[0];
  return base + "?room=" + encodeURIComponent(app.code || "") + "&seat=" + (seat || 2);
}
function tryOpenTab(url){
  var w = null;
  try{ w = window.open(url, "_blank"); }catch(e){ return { ok:false, why:"threw", w:null }; }
  if(!w) return { ok:false, why:"null", w:null };
  /* مهم: فبعض المتصفحات النافذة كترجع فالحين وهي مازال about:blank
     (النافيغاسيون ما كملاتش)، فما نستطيعوش نحكمو مباشرة. كنتأكدو من بعد. */
  return { ok:true, why:"pending", w:w };
}
function verifyTabLater(res){
  if(!res || !res.ok || !res.w) return;
  var w = res.w;
  setTimeout(function(){
    var closed = false;
    try{ closed = w.closed; }catch(e){ closed = false; }
    if(closed){ showJoinPanel("fail"); return; }
    var href = null, crossOrigin = false;
    try{ href = w.location ? w.location.href : null; }catch(e){ crossOrigin = true; }
    if(!crossOrigin && (href === null || href === "" || href === "about:blank")){
      try{ w.close(); }catch(e){}
      showJoinPanel("fail");
    }
  }, 1500);
}
var joinPanelMode = "fail";
function renderJoinPanel(){
  if(!$("joinTitleEl")) return;
  $("joinTitleEl").textContent = t(joinPanelMode === "ok" ? "joinOkTitle" : "joinFailTitle");
  $("joinSteps").innerHTML = ["joinS1","joinS2","joinS3","joinS4"].map(function(k){
    return "<li>" + esc(t(k)) + "</li>";
  }).join("");
  $("joinCopyBtn").textContent = t("joinCopy");
  $("joinOpenLink").textContent = t("joinOpen");
  $("joinShareBtn").textContent = t("joinShare");
  $("joinShareBtn").hidden = !(navigator.share || navigator.clipboard);
  /* كل مرة كيتبدل النص كنخبيو التنبيه ديال النسخ اليدوي */
  if($("joinHint")) $("joinHint").hidden = true;
}
function sizeJoinUrl(){
  var el = $("joinUrlInput");
  if(!el) return;
  /* textarea: لازم نصفر الطول قبل ما نقراو scrollHeight، وإلا كيرجع طول الصفوف فقط.
     وكنستعملو important حيت قواعد الـCSS فيها !important على height. */
  el.style.setProperty("height", "0px", "important");
  var h = el.scrollHeight;
  el.style.setProperty("height", Math.max(46, h + 2) + "px", "important");
}
function showJoinPanel(mode){
  joinPanelMode = (mode === "ok") ? "ok" : "fail";
  var url = joinUrl(2);
  $("joinUrlInput").value = url;
  $("joinOpenLink").setAttribute("href", url);
  renderJoinPanel();
  $("joinPanel").hidden = false;
  /* ملف محلي (file://): الرابط ماشي صالح لجهاز آخر، فنوضحوها دغيا */
  if(location.protocol === "file:" && $("joinHint")){
    $("joinHint").textContent = t("joinLocal");
    $("joinHint").hidden = false;
  }
  sizeJoinUrl();
  try{ $("joinPanel").scrollIntoView({ block:"nearest", behavior:"smooth" }); }catch(e){}
  if(joinPanelMode === "fail"){
    try{ $("joinUrlInput").focus({ preventScroll:true }); $("joinUrlInput").select(); }catch(e){}
  }
}
function hideJoinPanel(){ $("joinPanel").hidden = true; }
if($("joinUrlInput")){
  ["click","focus","select"].forEach(function(ev){
    $("joinUrlInput").addEventListener(ev, function(){ try{ this.select(); }catch(e){} });
  });
  $("joinCopyBtn").addEventListener("click", function(){
    var btn = this;
    copyText($("joinUrlInput").value, function(ok){
      if(ok){
        btn.textContent = t("joinCopied");
        setTimeout(function(){ btn.textContent = t("joinCopy"); }, 1900);
        showToast(t("joinCopied"));
      }else{
        /* النسخ كيتحجب فملف محلي (file://) ولا فصفحة ماشي https:
           كناتركو تنبيه ثابت (ليس toast كيطير) + كنختارو النص لكي ينسخو بيدو. */
        try{ $("joinUrlInput").focus(); $("joinUrlInput").select(); }catch(e){}
        if($("joinHint")){
          $("joinHint").textContent = t("joinManual");
          $("joinHint").hidden = false;
        }
        showToast(t("joinManual"));
      }
    });
  });
  $("joinShareBtn").addEventListener("click", function(){
    var url = $("joinUrlInput").value || joinUrl(2);
    if(navigator.share){
      navigator.share({ title:"Bahjawi Live", text: app.code || "", url: url }).catch(function(){});
      return;
    }
    copyText(url, function(ok){ showToast(ok ? t("joinCopied") : t("joinManual")); });
  });
  $("joinOpenLink").addEventListener("click", function(){
    /* رابط حقيقي: الضغط عليه إيماءة مستعمل، كيتفتح حتى ملي window.open كيتحجب */
    if(!this.getAttribute("href") || this.getAttribute("href") === "#"){
      this.setAttribute("href", joinUrl(2));
    }
  });
}
$("openTabBtn").addEventListener("click", function(){
  if(!app.code){ showToast(t("needRoom")); return; }
  var res = tryOpenTab(joinUrl(2));
  if(!res.ok){
    /* الحجب بان فوراً: null ولا exception. اللوحة هي الرسالة، دون toast باش ما يغطيهاش */
    showJoinPanel("fail");
    return;
  }
  showJoinPanel("ok");
  verifyTabLater(res);
});

$("startBtn").addEventListener("click", function(){
  app.dismissRound = null;
  if(app.isHost){
    send({ t:"start", from:app.peerId, game: app.selGame });
    hostStart({ game: app.selGame, from: app.peerId });
  }else{
    sendMove({ t:"start", game: app.selGame });
  }
});
$("resumeBtn").addEventListener("click", function(){
  if(!app.st) return;
  app.dismissRound = null;
  app.screen = "game"; paint();
});
if($("micBtn")) $("micBtn").addEventListener("click", micToggle);
$("leaveBtn").addEventListener("click", function(){
  send({ t:"bye", from:app.peerId });
  goHome();
});
$("backBtn").addEventListener("click", function(){
  /* الرجوع إلى الغرفة: إلا كانت اللعبة خدامة كتبقى خدامة، غير نتا كتخرج من الشاشة */
  if(app.st && (app.st.phase === "play" || app.st.phase === "over")){
    app.dismissRound = app.st.round;
    app.screen = "room"; paint();
  }
  else showToast(t("startHint"));
});

$("chatForm").addEventListener("submit", function(ev){ ev.preventDefault(); sendChat(); });
/* v5 keyboard-send fix (preview only, reported on Yassine's real phone
   28 Dec: first tap on Send drops the keyboard, only then can the
   message be sent). Catch the send press at pointerdown and stop it
   blurring the input / shifting the kbOpen layout under the finger,
   so the first tap sends. The submit handler above stays as fallback;
   a duplicate call is a no-op because sendChat clears the input. */
var _csb = $("chatSendBtn");
if(_csb) _csb.addEventListener("pointerdown", function(ev){ ev.preventDefault(); sendChat(); });
var _vmb = $("voiceMsgBtn"); if(_vmb) _vmb.addEventListener("click", function(){ startVoiceMsg(); });
var _vms = $("voiceRecSend"); if(_vms) _vms.addEventListener("click", function(){ stopVoiceMsg(false); });
var _vmc = $("voiceRecCancel"); if(_vmc) _vmc.addEventListener("click", function(){ stopVoiceMsg(true); });
$("chatInput").addEventListener("keydown", function(ev){
  if(ev.key === "Enter"){ ev.preventDefault(); sendChat(); }
});

document.addEventListener("click", function(ev){
  var el = ev.target.closest ? ev.target.closest("[data-cell],[data-opt],[data-pick],[data-ld],[data-hc],[data-hcnext],[data-sp],[data-gift],[data-dakka],[id=rematchBtn],[data-dom],[data-domend],[data-domdraw],[data-dompass],[data-domcancel],[data-dwcolor],[data-dwwidth],[data-dwclear],[data-dwsend]") : null;
  if(!el) return;
  /* ===== ألعاب جديدة ===== */
  if(el.dataset.ld){
    if(app.isHost) hostLudo({ from: app.peerId });
    else sendMove({ t:"ludo", from: app.peerId });
    return;
  }
  if(el.dataset.hc){
    if(app.isHost) hostHC({ from: app.peerId });
    else sendMove({ t:"hc", from: app.peerId });
    return;
  }
  if(el.dataset.hcnext){ hostHCNext(); return; }
  if(el.dataset.sp !== undefined){
    var spi = Number(el.dataset.sp);
    if(app.isHost) hostSP({ from: app.peerId, i: spi });
    else sendMove({ t:"sp", from: app.peerId, i: spi });
    return;
  }
  if(el.dataset.gift){
    /* من giftBox/المتجر: نفتحو الورقة بالهدية مختارة، والمستلم كيتختار من الميك */
    if(typeof openGiftsWith === "function") openGiftsWith(el.dataset.gift);
    else sendGift(el.dataset.gift);
    return;
  }
  if(el.dataset.dakka){ dkToggle(); return; }

  /* ===== دومينو ===== */
  if(el.dataset.dom){
    app.domSel = app.domSel === el.dataset.dom ? null : el.dataset.dom;
    renderGame(); return;
  }
  if(el.dataset.domend){
    var kk = app.domSel; app.domSel = null;
    if(!kk) return;
    var parts = kk.split("-");
    var tile = { a: Number(parts[0]), b: Number(parts[1]) };
    if(app.isHost) hostDomPlay({ from: app.peerId, tile: tile, side: el.dataset.domend });
    else sendMove({ t:"domplay", from: app.peerId, tile: tile, side: el.dataset.domend });
    renderGame(); return;
  }
  if(el.dataset.domdraw){
    if(app.isHost) hostDomDraw({ from: app.peerId });
    else sendMove({ t:"domdraw", from: app.peerId });
    return;
  }
  if(el.dataset.dompass){
    if(app.isHost) hostDomPass({ from: app.peerId });
    else sendMove({ t:"dompass", from: app.peerId });
    return;
  }
  if(el.dataset.domcancel){ app.domSel = null; renderGame(); return; }
  /* ===== ارسم و خمّن ===== */
  if(el.dataset.dwcolor){ dwColor = el.dataset.dwcolor; renderGame(); return; }
  if(el.dataset.dwwidth){ dwWidth = Number(el.dataset.dwwidth); renderGame(); return; }
  if(el.dataset.dwclear){
    app.canvas = [];
    if(app.isHost && app.sec && app.sec.draw){ app.sec.draw.strokes = []; }
    send({ t:"dclear", from: app.peerId });
    dwReplay();
    return;
  }
  if(el.dataset.dwsend){ dwSubmitGuess(); return; }
  if(el.dataset.cell !== undefined && el.dataset.cell !== ""){
    var cell = Number(el.dataset.cell);
    if(app.isHost){ hostXO({ from: app.peerId, cell: cell }); }
    else sendMove({ t:"xo", from: app.peerId, cell: cell });
    return;
  }
  if(el.dataset.opt !== undefined && el.dataset.opt !== ""){
    var i = Number(el.dataset.opt);
    if(app.isHost){ hostAnswer({ from: app.peerId, i: i }); }
    else sendMove({ t:"ans", from: app.peerId, i: i });
    return;
  }
  if(el.dataset.pick){
    app.selGame = el.dataset.pick;
    renderRoom();
    return;
  }
  if(el.id === "rematchBtn"){
    if(app.isHost){ hostRematch({ from: app.peerId }); }
    else sendMove({ t:"rematch", from: app.peerId });
  }
});


/* =========================================================
   PART 2b — ربط عناصر التطبيق الجديدة
   ========================================================= */
if($("homeSeeAll")) $("homeSeeAll").addEventListener("click", function(){ goTab("rooms"); });
Array.prototype.forEach.call(document.querySelectorAll("[data-tab]"), function(b){
  b.addEventListener("click", function(){ goTab(b.dataset.tab); });
});
if($("homeCreate")) $("homeCreate").addEventListener("click", function(){ doCreateRoom(); });
if($("homeJoinCode")) $("homeJoinCode").addEventListener("click", function(){
  var c = $("homeJoinCard"); var f = $("codeInput");
  try{ if(c && c.scrollIntoView) c.scrollIntoView({ behavior:"smooth", block:"center" }); }catch(e){}
  setTimeout(function(){ try{ if(f){ f.focus(); f.select && f.select(); } }catch(e){} }, 120);
});
document.addEventListener("click", function(ev){
  var el = ev.target.closest ? ev.target.closest("[data-joincode],[data-newgame],[data-radio],[data-radio-stop],[data-lang]") : null;
  if(!el) return;
  if(el.dataset.joincode){
    doJoinByCode(el.dataset.joincode);
    return;
  }
  if(el.dataset.newgame){
    doCreateRoom(el.dataset.newgame);
    return;
  }
  if(el.dataset.radio){ radioPlay(el.dataset.radio); return; }
  if(el.dataset.radioStop !== undefined && el.dataset.radioStop !== null && el.hasAttribute("data-radio-stop")){ radioStop(); return; }
  if(el.dataset.lang){
    app.lang = el.dataset.lang;
    store(LS_LANG, app.lang);
    applyLang(); renderMeTab(); renderGamesTab(); renderRoomsTab(); renderHomeRooms(); renderRadioTab();
    return;
  }
});

$("joinBtn2").addEventListener("click", function(){
  var ok = doJoinByCode($("codeInput2").value);
  if(!ok){ $("roomsErr").textContent = t("joinBad"); return; }
  $("roomsErr").textContent = "";
});
$("codeInput2").addEventListener("input", function(){
  this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,CODE_LEN);
  $("roomsErr").textContent = "";
});
$("roomsRefresh").addEventListener("click", function(){
  lobbyConnect();
  lobbyAnnounce();
  paintLobbyUi();
  showToast(t("refresh"));
});
$("roomsCreate").addEventListener("click", function(){ goTab("home"); setTimeout(function(){ try{ $("nickInput").focus(); }catch(e){} }, 80); });
$("radioStopBtn").addEventListener("click", function(){ radioStop(); });
/* غيّر الاسم من داخل الغرفة (اللاعب اللي دخل برابط ما كيلقاش النافبار) */
(function(){
  var rb = $("renBtn"), row = $("renRow"), inp = $("renInput"),
      sv = $("renSave"), cn = $("renCancel");
  if(!rb || !row) return;
  rb.addEventListener("click", function(){
    row.hidden = !row.hidden;
    if(!row.hidden){ inp.value = app.nick || ""; setTimeout(function(){ try{ inp.focus(); inp.select(); }catch(e){} }, 60); }
  });
  cn.addEventListener("click", function(){ row.hidden = true; });
  sv.addEventListener("click", function(){
    var v = (inp.value || "").trim().slice(0,16);
    if(!v){ showToast(t("nickEmpty")); return; }
    app.nick = v;
    store(LS_NICK, app.nick);
    if($("nickInput")) $("nickInput").value = app.nick;
    if($("nickInput2")) $("nickInput2").value = app.nick;
    if(app.code) send({ t:"hello", from:app.peerId, name:app.nick, joinedAt:app.joinedAt, lang:app.lang, wu:myAuthUid() });
    lobbyAnnounce();
    renderHomeRooms();
    row.hidden = true;
    showToast(t("nickSaved"));
    try{ paint(); }catch(e){}
  });
})();

$("nickSave").addEventListener("click", function(){
  var v = ($("nickInput2").value || "").trim();
  if(!v){ showToast(t("nickEmpty")); return; }
  app.nick = v.slice(0,16);
  store(LS_NICK, app.nick);
  if($("nickInput")) $("nickInput").value = app.nick;
  showToast(t("nickSaved"));
  if(app.code) send({ t:"hello", from:app.peerId, name:app.nick, joinedAt:app.joinedAt, lang:app.lang, wu:myAuthUid() });
  lobbyAnnounce();
  renderHomeRooms();
  try{ paint(); }catch(e){}
});
$("nickInput2").addEventListener("input", function(){
  var v = this.value.trim().slice(0,16);
  if(v && $("nickInput")) $("nickInput").value = v;
});
/* مفتاح إظهار الغرفة فاللائحة */
function paintLobbyToggle(){
  var sw = $("lobbyToggle"); if(!sw) return;
  /* shell.js كيتحمّل من بعد هاد الملف: نستناو حتى تكون lobbyHidden معرّفة */
  if(typeof lobbyHidden !== "function") return;
  sw.setAttribute("aria-checked", lobbyHidden() ? "false" : "true");
}
(function(){
  var sw = $("lobbyToggle");
  if(!sw || typeof lobbyHidden !== "function") return;
  function flip(){
    setLobbyHidden(!lobbyHidden());
    paintLobbyToggle();
    paintLobbyUi();
  }
  sw.addEventListener("click", flip);
  sw.addEventListener("keydown", function(ev){ if(ev.key === " " || ev.key === "Enter"){ ev.preventDefault(); flip(); } });
  paintLobbyToggle();
})();


/* =========================================================
   ألعاب جديدة: لودو المسار، كارت كبير، من أسرع
   كلها كيديرها المضيف (مصدر واحد للحقيقة) وكتمشي بالرسائل
   ========================================================= */
var LUDO_N = 24, HC_ROUNDS = 5, SP_ROUNDS = 5;
var CARD_R = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
var CARD_S = [{s:"♠",red:false},{s:"♥",red:true},{s:"♦",red:true},{s:"♣",red:false}];
var SP_POOL = ["🍅","🍊","🍋","🍈","🥁","🫖","🌴","🐪","🕌","🌶️"];

function mirror(o){ return JSON.parse(JSON.stringify(o)); }
function shuffle(a){ a = a.slice(); for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var x=a[i]; a[i]=a[j]; a[j]=x; } return a; }
function cardLabel(c){ return { r: CARD_R[c.r-1], s: CARD_S[c.s].s, red: CARD_S[c.s].red }; }

/* ---------- لودو المسار ---------- */
function hostStartLudo(order){
  var st = app.st;
  st.ludo = { pos:{}, turn:0, dice:0, last:null, msg:"" };
  order.forEach(function(id){ st.ludo.pos[id] = 0; });
  st.turn = 0;
  st.turnAt = now();
  broadcastState();
}
function hostLudo(m){
  var st = app.st;
  if(!st || st.game !== "ludo" || st.phase !== "play" || !st.ludo) return;
  st.ludo = st.ludo || {};
  var L = st.ludo;
  var turnId = st.order[st.turn];
  if(m.from !== turnId){ send({t:"toast", to:m.from, msg:t("notTurn")}); return; }
  var d = 1 + Math.floor(Math.random()*6);
  L.dice = d;
  L.rollSeq = (L.rollSeq || 0) + 1;
  var id = m.from;
  var from = L.pos[id] || 0;
  var to = Math.min(LUDO_N, from + d);
  L.pos[id] = to;
  L.last = { id: id, from: from, to: to, d: d, kicked: null };
  /* شكون كان فهاد البلاصة؟ كيرجع 3 خطوات */
  st.order.forEach(function(o){
    if(o !== id && L.pos[o] === to && to < LUDO_N){ L.pos[o] = Math.max(0, to - 3); L.last.kicked = o; }
  });
  if(to >= LUDO_N){
    st.phase = "over";
    st.scores[id] = (st.scores[id] || 0) + 2;
    st.result = { kind:"win", winnerId: id };
    broadcastState();
    return;
  }
  st.turn = (st.turn + 1) % st.order.length;
  st.turnAt = now();
  broadcastState();
}

/* ---------- كارت كبير ---------- */
function hostStartHC(order){
  var st = app.st;
  st.hc = { cards:{}, round:1, revealed:false, last:null, deadline: now() + HC_TURN_MS, revealAt: 0 };
  st.turn = 0;
  broadcastState();
}
function dealHC(){ 
  var st = app.st; if(!st || !st.hc) return;
  st.hc.cards = {}; st.hc.revealed = false; st.hc.last = null; st.hc.deadline = now() + HC_TURN_MS; st.hc.revealAt = 0;
}
function hostHC(m){
  var st = app.st;
  if(!st || st.game !== "hc" || st.phase !== "play" || !st.hc) return;
  var H = st.hc;
  if(H.revealed) return;
  if(st.order.indexOf(m.from) === -1) return;
  if(H.cards[m.from]) return;
  /* خلط بذرة عادلة: كل واحد كيسحب من رقعة مخدومة */
  var seed = (H.round * 37 + app.version * 7);
  var c = { r: 1 + Math.floor(Math.random()*13), s: Math.floor(Math.random()*4) };
  H.cards[m.from] = c;
  if(st.order.every(function(id){ return H.cards[id]; })) hcFinishRound();
  else broadcastState();
}
function hostHCNext(){
  var st = app.st;
  if(!st || st.game !== "hc" || st.phase !== "play" || !st.hc || !st.hc.revealed) return;
  st.hc.round++; st.hc.cards = {}; st.hc.revealed = false; st.hc.last = null; st.hc.deadline = now() + HC_TURN_MS; st.hc.revealAt = 0;
  broadcastState();
}

/* ---------- شكون أسرع ---------- */
function hostStartSP(order){
  var st = app.st;
  st.sp = { round:1, opts:[], target:0, live:false, winner:null, at:0, roundOver:false, deadline: 0 };
  spNewRound();
  broadcastState();
}
function spNewRound(){
  var st = app.st; if(!st || !st.sp) return;
  var S = st.sp;
  var opts = shuffle(SP_POOL).slice(0, 6);
  S.opts = opts;
  S.target = Math.floor(Math.random()*opts.length);
  S.live = true; S.winner = null; S.roundOver = false; S.at = now(); S.deadline = now() + SP_TURN_MS;
}
function hostSP(m){
  var st = app.st;
  if(!st || st.game !== "sp" || st.phase !== "play" || !st.sp) return;
  var S = st.sp;
  if(!S.live || S.roundOver) return;
  if(st.order.indexOf(m.from) === -1) return;
  if(m.i !== S.target){ send({t:"toast", to:m.from, msg:t("spWrong")}); return; }
  S.live = false; S.roundOver = true; S.winner = m.from;
  st.scores[m.from] = (st.scores[m.from] || 0) + 1;
  spAfterRound();
}

/* ---------- مهلات الألعاب دون حركة (ما توقفش الجولة للأبد) ---------- */
function hostXOTick(){
  var st = app.st;
  if(!st || st.game !== "xo" || st.phase !== "play" || !st.xo || st.xo.win) return;
  if(now() - (st.turnAt || now()) < TURN_TIMEOUT_MS) return;
  toastAll(t("turnTimeout"));
  st.turn = (st.turn + 1) % 2;
  st.turnAt = now();
  broadcastState();
}
function hostLudoTick(){
  var st = app.st;
  if(!st || st.game !== "ludo" || st.phase !== "play" || !st.ludo || !st.order.length) return;
  if(now() - (st.turnAt || now()) < TURN_TIMEOUT_MS) return;
  toastAll(t("turnTimeout"));
  st.turn = (st.turn + 1) % st.order.length;
  st.turnAt = now();
  broadcastState();
}
function hcFinishRound(){
  var st = app.st;
  if(!st || !st.hc) return;
  var H = st.hc;
  var submitted = st.order.filter(function(id){ return H.cards[id]; });
  H.revealed = true;
  H.revealAt = now() + HC_REVEAL_MS;
  if(!submitted.length){
    H.last = { tie:true };
  }else{
    var best = null, bid = null, tie = false;
    submitted.forEach(function(id){
      var cc = H.cards[id];
      var val = cc.r === 1 ? 14 : cc.r;
      if(best === null || val > best){ best = val; bid = id; tie = false; }
      else if(val === best){ tie = true; }
    });
    if(tie){ H.last = { tie:true }; }
    else {
      H.last = { winner: bid, tie:false };
      st.scores[bid] = (st.scores[bid] || 0) + 1;
    }
  }
  if(H.round >= HC_ROUNDS){
    st.phase = "over";
    var bestId = null, bestSc = -1;
    st.order.forEach(function(id){ if((st.scores[id]||0) > bestSc){ bestSc = (st.scores[id]||0); bestId = id; } });
    st.result = { kind:"win", winnerId: bestId };
  }
  broadcastState();
}
function hostHCTick(){
  var st = app.st;
  if(!st || st.game !== "hc" || st.phase !== "play" || !st.hc) return;
  var H = st.hc, tn = now();
  if(!H.revealed && H.deadline && tn >= H.deadline){ toastAll(t("turnTimeout")); hcFinishRound(); return; }
  if(H.revealed && H.round < HC_ROUNDS && H.revealAt && tn >= H.revealAt) hostHCNext();
}
function spAfterRound(){
  var st = app.st;
  if(!st || !st.sp) return;
  var S = st.sp;
  if(S.round >= SP_ROUNDS){
    st.phase = "over";
    var bestId = null, bestSc = -1;
    st.order.forEach(function(id){ if((st.scores[id]||0) > bestSc){ bestSc = (st.scores[id]||0); bestId = id; } });
    st.result = { kind:"win", winnerId: bestId };
    broadcastState();
    return;
  }
  broadcastState();
  setTimeout(function(){
    var st2 = app.st;
    if(!st2 || !st2.sp || st2.phase !== "play" || !st2.sp.roundOver) return;
    st2.sp.round++; spNewRound();
    broadcastState();
  }, 2200);
}
function hostSPTick(){
  var st = app.st;
  if(!st || st.game !== "sp" || st.phase !== "play" || !st.sp) return;
  var S = st.sp;
  if(!S.live || S.roundOver || !S.deadline || now() < S.deadline) return;
  toastAll(t("turnTimeout"));
  S.live = false; S.roundOver = true; S.winner = null;
  spAfterRound();
}

/* ---------- الرسم ---------- */
function newGameResult(st){
  var r = st.result || {};
  var wname = r.winnerId ? ((findPlayer(r.winnerId) || {}).name || "?") : "";
  return '<div class="result"><div class="bigE">' + (r.kind === "win" ? "🏆" : "🤝") + '</div>' +
    '<h3>' + esc(r.kind === "win" ? t("winTitle", { n: wname }) : t("drawTitle")) + '</h3>' +
    '<p>' + esc(t("winSub", { n: st.round || 1 })) + '</p></div>';
}

function renderNewGame(st, iAmIn, myTurn){
  var html = "";
  var over = st.phase === "over";

  /* ===== لودو المسار ===== */
  if(st.game === "ludo"){
    var L = st.ludo || { pos:{}, turn:0, dice:0 };
    if(over) html += newGameResult(st);
    else{
      var turnId = st.order[st.turn];
      var tname = (findPlayer(turnId) || {}).name || "?";
      html += '<div class="turnBar"><span class="dot ' + (myTurn ? "live" : "") + '"></span><div class="who">' +
        esc(myTurn ? t("ludoYou") : t("ludoTurn", { n: tname })) + '</div>' +
        (iAmIn ? '' : '<span class="tag spec">' + esc(t("spec")) + '</span>') + '</div>';
    }
    /* المسار */
    var cells = [];
    var cellMap = {};
    for(var i = 0; i <= LUDO_N; i++){
      cellMap[i] = [];
      st.order.forEach(function(id, idx){
        if((L.pos[id] || 0) === i) cellMap[i].push({ id: id, idx: idx });
      });
    }
    for(var c = 0; c <= LUDO_N; c++){
      var toks = cellMap[c];
      var th = '<div class="ludoCell' + (c === LUDO_N ? " fin" : "") + '">' + (c === LUDO_N ? "🏁" : c);
      toks.forEach(function(tk){
        var nm = (findPlayer(tk.id) || {}).name || "?";
        th += '<span class="tk p' + (tk.idx % 4) + '" title="' + esc(nm) + '">' + esc(nm.slice(0,1)) + '</span>';
      });
      th += '</div>';
      cells.push(th);
    }
    html += '<div class="ludoTrack">' + cells.join("") + '</div>';
    if(!over){
      var dis = (!myTurn) ? " disabled" : "";
      html += '<div class="diceBox"><div class="diceFace' + (L.rollSeq ? " roll" : "") + '">' + (L.dice || "🎲") + '</div>' +
        '<div class="ludoWho">' + esc(L.last ? ((findPlayer(L.last.id)||{}).name || "?") + " " + L.last.d + " → " + L.last.to +
          (L.last.kicked ? " · " + t("ludoCap") : "") : t("ludoSub")) + '</div></div>';
      html += '<div class="gap"></div><button class="btn primary" type="button" data-ld="1"' + dis + '>' + esc(t("rollDice")) + '</button>';
    }
    return html;
  }

  /* ===== كارت كبير ===== */
  if(st.game === "hc"){
    var H = st.hc || { cards:{}, round:1 };
    if(over) html += newGameResult(st);
    else html += '<div class="turnBar"><span class="dot ' + (H.revealed ? "" : "live") + '"></span><div class="who">' +
      esc(t("hcWait")) + '</div><span class="tag">' + esc(t("nextRound") + " " + H.round + "/" + HC_ROUNDS) + '</span></div>';

    html += '<div class="czRow">';
    st.order.forEach(function(id){
      var nm = (findPlayer(id) || {}).name || "?";
      var cc = H.cards[id];
      if(cc){
        var cl = cardLabel(cc);
        html += '<div class="czCard' + (cl.red ? " red" : "") + '"><small>' + esc(nm) + '</small>' +
          '<span class="big">' + cl.r + '</span><span>' + cl.s + '</span></div>';
      }else{
        html += '<div class="czCard"><small>' + esc(nm) + '</small><span class="big">?</span><span>·</span></div>';
      }
    });
    html += '</div>';

    if(H.revealed && H.last){
      html += '<p class="czNote">' + (H.last.tie ? esc(t("drawSub")) :
        esc(t("hcWin", { n: (findPlayer(H.last.winner) || {}).name || "?" }))) + '</p>';
    }
    if(!over){
      var mine = !!(H.cards[app.peerId]);
      if(!H.revealed && iAmIn){
        html += '<div class="gap"></div><button class="btn primary" type="button" data-hc="1"' + (mine ? " disabled" : "") + '>' +
          esc(t(mine ? "hcDrew" : "hcTap")) + '</button>';
      }
      if(H.revealed && app.isHost && H.round < HC_ROUNDS){
        html += '<div class="gap"></div><button class="btn" type="button" data-hcnext="1">' + esc(t("nextRound")) + '</button>';
      }
      if(H.revealed && !app.isHost && H.round < HC_ROUNDS){
        html += '<p class="czNote">' + esc(t("waitHost")) + '</p>';
      }
    }
    return html;
  }

  /* ===== شكون أسرع ===== */
  if(st.game === "sp"){
    var S = st.sp || { round:1, opts:[], target:0, roundOver:false };
    if(over) html += newGameResult(st);
    else html += '<div class="turnBar"><span class="dot ' + (S.roundOver ? "" : "live") + '"></span><div class="who">' +
      esc(S.roundOver ? t("hcRoundDone") : t("spGo")) + '</div><span class="tag">' + S.round + "/" + SP_ROUNDS + '</span></div>';

    if(!over){
      var tgt = S.opts[S.target] || "?";
      html += '<div class="spTarget"><span class="tt">' + tgt + '</span><div class="who">' + esc(t("spSub")) + '</div></div>';
      html += '<div class="spGrid">';
      S.opts.forEach(function(o, i){
        var cls = "spBtn";
        if(S.roundOver && i === S.target) cls += " ok";
        if(S.roundOver && i !== S.target) cls += " no";
        html += '<button class="' + cls + '" type="button" data-sp="' + i + '"' + (S.roundOver || !iAmIn ? " disabled" : "") + '>' + o + '</button>';
      });
      html += '</div>';
      if(S.roundOver && S.winner){
        html += '<p class="czNote">' + esc(t("spWin", { n: (findPlayer(S.winner) || {}).name || "?" })) + '</p>';
      }
      if(!iAmIn) html += '<p class="czNote">' + esc(t("spec")) + '</p>';
    }
    return html;
  }
  return html;
}


/* =========================================================
   الهدايا والعملات + الدقة المراكشية
   العملات تجريبية ومحلية (localStorage) — لا يوجد أي شراء
   ولا نقود حقيقية. الهدية كتنتاشر فالحال لجميع اللاعبين.
   ========================================================= */
/* كتالوغ واحد لكل الهدايا: الورقة + giftBox + المتجر كيقراو من هنا.
   tier: s صغيرة / m متوسطة / p فخمة / g كبيرة (توهج)
   tab:  hot هذه / lucky حظ / lux فخمة
   lb:   الاسم بالدارجة (المصدر الأول)، key: مفتاح الترجمة */
var GIFT_CATALOG = [
  { id:"rose",     ico:"🌹", img:"assets/gifts/rose.webp", cost:10,  key:"gRose",         lb:"وردة",                tab:"hot",   tier:"s" },
  { id:"teapot",   ico:"🫖", img:"assets/gifts/teapot.webp", cost:15,  key:"giftTeapot",    lb:"براد أتاي بالنعناع",  tab:"hot",   tier:"s" },
  { id:"tea",      ico:"🍵", img:"assets/gifts/tea.webp", cost:20,  key:"giftTea",       lb:"شاي",                tab:"hot",   tier:"s" },
  { id:"honey",    ico:"🍯", img:"assets/gifts/honey.webp", cost:25,  key:"giftHoney",     lb:"عسل حر",              tab:"hot",   tier:"s" },
  { id:"dice",     ico:"🎲", img:"assets/gifts/dice.webp", cost:30,  key:"giftDice",      lb:"زهر",                 tab:"hot",   tier:"s" },
  { id:"tray",     ico:"🍽️", img:"assets/gifts/tray.webp", cost:40,  key:"giftTray",      lb:"سيني نحاسي",          tab:"hot",   tier:"m" },
  { id:"drum",     ico:"🥁", img:"assets/gifts/drum.webp", cost:50,  key:"gDrum",         lb:"دقة / تعريجة",        tab:"hot",   tier:"m" },
  { id:"tajine",   ico:"🍲", img:"assets/gifts/tajine.webp", cost:70,  key:"giftTajine",    lb:"طاجن",               tab:"lucky", tier:"m" },
  { id:"star",     ico:"🌟", img:"assets/gifts/star.webp", cost:60,  key:"giftStar",      lb:"نجمة",                tab:"lucky", tier:"m" },
  { id:"horse",    ico:"🐎", img:"assets/gifts/horse.webp", cost:80,  key:"giftHorse",     lb:"عودة · عود",          tab:"lucky", tier:"m" },
  { id:"zellige",  ico:"🧩", img:"assets/gifts/zellige.webp", cost:90,  key:"giftZellige",   lb:"زليج فاسي",           tab:"lucky", tier:"m" },
  { id:"crown",    ico:"👑", img:"assets/gifts/crown.webp", cost:120, key:"gCrown",        lb:"تاج",                 tab:"lux",   tier:"p" },
  { id:"oud",      ico:"🪕", img:"assets/gifts/oud.webp", cost:150, key:"giftOud",       lb:"عود (آلة)",           tab:"lux",   tier:"p" },
  { id:"palace",   ico:"🏯", img:"assets/gifts/palace.webp", cost:200, key:"giftKasbah",    lb:"قصبة",                tab:"lux",   tier:"g" },
  { id:"kaftan",   ico:"👘", img:"assets/gifts/kaftan.webp", cost:250, key:"giftKaftan",    lb:"قفطان",               tab:"lux",   tier:"p" },
  { id:"babouche", ico:"🥿", img:"assets/gifts/babouche.webp", cost:300, key:"giftBabouche",  lb:"بلغة ذهبية",          tab:"lux",   tier:"p" },
  { id:"babmk",    ico:"🕌", img:"assets/gifts/babmk.webp", cost:400, key:"giftBabMarrakech", lb:"باب مراكش",        tab:"lux",   tier:"g" },
  { id:"car",      ico:"🚗", img:"assets/gifts/car.webp", cost:500, key:"giftCar",       lb:"سيارة فاخرة",         tab:"lux",   tier:"g" }
];
/* GIFTS باقية كمرجع للكود القديم، ولكنها نفس المصفوفة ديال الكتالوغ */
var GIFTS = GIFT_CATALOG;
var GIFT_QTY = [1, 5, 10, 66];
var COIN_KEY = "bh_coins_v1";

function giftById(id){
  for(var i=0;i<GIFT_CATALOG.length;i++){ if(GIFT_CATALOG[i].id === id) return GIFT_CATALOG[i]; }
  return null;
}
function giftLabel(g){
  if(!g) return "";
  var v = "";
  try{ v = t(g.key); }catch(e){ v = ""; }
  if(!v || v === g.key) v = g.lb || g.id;
  return v;
}
function giftTier(g){ return (g && g.tier) || "s"; }
/* هدايا واقعية (معاينة interface-simple): صورة assets/gifts بنفس الاسم/الثمن/المنطق،
   والـico يبقى fallback إلا فشلات الصورة. قاعدة دائمة لكل معاينة جاية:
   ما ترجعش الهدايا لإيموجي/placeholder دون نقل هذا الأصول والكود. */
function giftMediaHtml(g){
  if(!g) return "";
  if(g.img){
    return '<img class="giftImg" src="' + esc(g.img) + '" data-ico="' + esc(g.ico || "") + '" alt="" width="96" height="96" loading="lazy" decoding="async" onerror="giftImgFallback(this)">';
  }
  return g.ico || "";
}
function giftImgFallback(img){
  try{
    var t = document.createTextNode(img.getAttribute("data-ico") || "");
    if(img.parentNode) img.parentNode.replaceChild(t, img);
  }catch(e){ try{ img.remove(); }catch(_){} }
}
function giftQtyOk(q){ q = Number(q) || 1; return GIFT_QTY.indexOf(q) !== -1 ? q : 1; }
/* مجموع الهدايا ديال شخص فهاد الغرفة/الجلسة — كيتخزن فحالة الغرفة (المضيف) */
function giftTotalsMap(){
  var st = app.st; if(!st) return {};
  if(!st.giftTotals || typeof st.giftTotals !== "object") st.giftTotals = {};
  return st.giftTotals;
}
function giftTotalsFor(personId){
  if(!personId) return { coins:0, count:0, last:null };
  var m = giftTotalsMap();
  return m[personId] || { coins:0, count:0, last:null };
}
function seatIdxOfId(id){
  var st = app.st; if(!st || !st.seats) return -1;
  for(var i=0;i<st.seats.length;i++){ if(st.seats[i] && st.seats[i].id === id) return i; }
  return -1;
}
function coinsGet(){
  try{ var v = parseInt(localStorage.getItem(COIN_KEY) || "", 10); return isNaN(v) ? 500 : v; }catch(e){ return 500; }
}
function coinsSet(v){ try{ localStorage.setItem(COIN_KEY, String(Math.max(0, v))); }catch(e){} }
function myWalletUserId(){
  try{ if(window.BahjawiServerWallet) return window.BahjawiServerWallet.userId() || null; }catch(e){}
  return null;
}
/* v3: هوية auth الحقيقية ديال هاد الجهاز - نفس UID جلسة Supabase
   (إيميل ولا anonymous، بجوجهم auth.uid حقيقي في الخادم). الـwu الذي
   كيتبعت في الغرفة يأتي غير من هنا. peerId المحلي هوية عرض/اتصال
   ليس هوية صلاحية، وعمر مايأتي الادعاء من رسالة جاية. */
function myAuthUid(){ return myWalletUserId(); }

/* walletfix-complete: الرصيد المعروض في الوضع الخادمي يأتي من محفظة
   الخادم (WV.balance)، وفي الانتظار يظهر «…» بلا رقم قديم. */
function walletDisplayCoins(){
  try{
    var WVd = window.BahjawiServerWallet;
    if(WVd && typeof WVd.mode === "function"){
      var m = WVd.mode();
      if(m === "server" && typeof WVd.balance === "function" && WVd.balance() != null) return WVd.balance();
      if(m === "pending") return null;
    }
  }catch(e){}
  return coinsGet();
}

function renderGifts(){
  var box = $("giftBox"); if(!box) return;
  if(!app.code || !app.st){ box.hidden = true; return; }
  box.hidden = false;
  var coins = walletDisplayCoins();
  var h = '<div class="row" style="justify-content:space-between;align-items:center">' +
    '<span class="label">' + esc(t("giftTitle")) + '</span>' +
    '<span class="coinPill" id="coinPill">🪙 ' + esc(t("giftCoin")) + ' ' + (coins == null ? "…" : coins) + '</span></div>';
  h += '<div class="giftBar">';
  GIFT_CATALOG.forEach(function(g){
    h += '<button class="giftBtn tier-' + giftTier(g) + '" type="button" data-gift="' + esc(g.id) + '"' + (coins == null || coins < g.cost ? " disabled" : "") + '>' +
      '<span class="gi">' + giftMediaHtml(g) + '</span>' + esc(giftLabel(g)) + '<small>' + g.cost + ' 🪙</small></button>';
  });
  h += '</div>';
  h += '<p class="hint" style="margin:8px 0 0">' + esc(t("giftDemo")) + '</p>';
  h += '<div class="gap"></div><button class="btn ghost sm" type="button" data-dakka="1" id="dakkaBtn" style="width:100%">' +
    esc(t(DK.on ? "dakkaOff" : "dakkaBtn")) + '</button>' +
    '<p class="hint" style="margin:6px 0 0">' + esc(t("dakkaNote")) + '</p>';
  if(h !== renderGifts._sig){ box.innerHTML = h; renderGifts._sig = h; }
}

/* إرسال هدية: مستلم + كمية. الخصم مرة وحدة بالمجموع، وما كاينش رصيد سالب. */
async function sendGift(id, toId, qty){
  var g = giftById(id);
  if(!g) return false;
  if(!app.code || !app.st){ showToast(t("giftNeedRoom")); return false; }
  qty = giftQtyOk(qty);
  var st = app.st;
  if(!st.seats) return false;
  var toRec = null, toIdx = -1;
  for(var i=0;i<st.seats.length;i++){
    if(st.seats[i] && st.seats[i].id === toId){ toRec = st.seats[i]; toIdx = i; }
  }
  if(!toRec){ showToast(t("giftNoTarget")); return false; }
  var total = g.cost * qty;
  if(sendGift._busy) return false;                                       /* نقرة مزدوجة ما تأعدش الخصم */
  sendGift._busy = true;
  var _idemKey = "gift-" + app.peerId + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e9).toString(36);
  /* محفظة الخادم: الخصم كيدوز فالـRPC (ذري)، والكاش كيتزامن من الرد. إلا كان الوضع محلي، كنخصمو من الكاش كيفما كان قبل. */
  var srvDone = false;
  var WV = window.BahjawiServerWallet;
  var isServerMode = !!(WV && WV.mode && WV.mode() === "server");
  if(WV && WV.mode && WV.mode() === "pending" && WV.ready){
    try{ await WV.ready; }catch(eReady){}
    isServerMode = !!(WV.mode && WV.mode() === "server");
    if(WV.mode() === "pending"){
      sendGift._busy = false;
      showToast(t("giftServerErr", { e:(WV.state && WV.state.lastError) || "sync" }));
      return false;
    }
  }
  if(isServerMode){
    var syncOk = true;
    try{ await WV.sync(); }catch(eSync){ syncOk = false; }
    if(WV.state && WV.state.lastSyncOk === false) syncOk = false;
    if(!syncOk || WV.mode() !== "server"){
      sendGift._busy = false;
      showToast(t("giftServerErr", { e:(WV.state && WV.state.lastError) || "sync" }));
      return false;
    }
    var serverBal = (typeof WV.balance === "function") ? WV.balance() : null;
    if(serverBal == null){
      sendGift._busy = false;
      showToast(t("giftServerErr", { e:"sync" }));
      return false;
    }
    if(Number(serverBal) < total){
      sendGift._busy = false;
      showToast(t("giftNoCoins"));
      return false;
    }
    var sres = null;
    try{
      sres = await WV.sendGift({
        roomId:app.code, recipientUuid:(toRec.walletUserId || null), giftKey:g.id, qty:qty, idempotencyKey:_idemKey
      });
    }catch(e){ sres = null; }
    if(sres && sres.ok){ srvDone = true; }
    else {
      var sentN = (sres && Number(sres.sent)) || 0;
      if(sentN > 0){ qty = sentN; total = g.cost * sentN; srvDone = true; }
      else {
        sendGift._busy = false;
        showToast((sres && sres.insufficient) ? t("giftNoCoins") : t("giftServerErr", { e:(sres && sres.error) || "server" }));
        return false;
      }
    }
  }
  if(!srvDone){
    if(coinsGet() < total){ sendGift._busy = false; showToast(t("giftNoCoins")); return false; }   /* لا يوجد خصم جزئي */
    coinsSet(coinsGet() - total);                                          /* خصم مرة وحدة */
  }
  sendGift._busy = false;
  var msg = { t:"gift", from:app.peerId, to:toRec.id, id:g.id, qty:qty, total:total };
  /* كتبان للجميع: حتى إلا كان المرسل هو المضيف، خاصها تنتاشر. المضيف كيتعرف على
     رسالتو (m.from === app.peerId) فما كيأعدهاش — حساب المجموع مرة وحدة برك */
  send(msg);
  if(app.isHost) hostOnGift(msg);
  giftCelebrate(msg, toIdx, true);
  try{ renderGifts(); }catch(e){}
  try{ if(typeof paintWalletVal === "function") paintWalletVal(); }catch(e){}
  return true;
}

/* المضيف وحدو كيزيد فالمجموع → ما كاينش عدّ مزدوج (echo) */
function hostOnGift(m){
  var st = app.st; if(!st || !m) return;
  var g = giftById(m.id); if(!g) return;
  if(!m.to) return;
  var qty = giftQtyOk(m.qty);
  if(seatIdxOfId(m.to) < 0) return;                 /* المستلم ما يبقىش في الميكروفون */
  if(!giftTotalsMap) return;
  var map = giftTotalsMap();
  var rec = map[m.to] || { coins:0, count:0, last:null };
  rec.coins = (Number(rec.coins) || 0) + g.cost * qty;
  rec.count = (Number(rec.count) || 0) + qty;
  rec.last = { id:g.id, qty:qty, total:g.cost * qty, at:Date.now(), from:m.from };
  map[m.to] = rec;
  broadcastState();
}

/* توافق مع الكود القديم: giftShow ولى غير هوك (التغذية/البروفايل فـ features.js)
   والبانر ينشئون giftCelebrate — حتى ما يظهرش جوج مرات */
function giftShow(fromId, id){ /* هوك فارغ بقصد */ }

/* =========================================================
   أنيميشن الهدية (خفيف: عنصرين فالدام، دون صور ولا مكتبات)
   يحترم prefers-reduced-motion: بانر دون طيران
   ========================================================= */
function giftReduced(){
  try{ return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }catch(e){ return false; }
}
function giftPersonName(pid){
  if(!pid) return "";
  if(pid === app.peerId) return app.nick || t("youAre");
  var p = findPlayer(pid);
  if(p && p.name) return p.name;
  var st = app.st;
  if(st && st.seats){ for(var i=0;i<st.seats.length;i++){ if(st.seats[i] && st.seats[i].id === pid) return st.seats[i].name || "?"; } }
  return "?";
}
function giftBannerHost(){
  var b = $("giftBanners");
  if(!b){
    b = document.createElement("div");
    b.id = "giftBanners"; b.className = "giftBanners";
    (document.querySelector("#vRoom .wrap") || document.body).appendChild(b);
  }
  return b;
}
/* بانر واحد فكل الغرفة: «فلان صيفط الهدية ×N لفلان» + عدّاد كيدور مرة وحدة */
function giftBanner(fromId, toId, g, qty){
  if(!g) return;
  qty = giftQtyOk(qty);
  var host = giftBannerHost();
  while(host.children.length >= 3) host.removeChild(host.firstChild);
  var el = document.createElement("div");
  el.className = "giftBanner tier-" + giftTier(g);
  el.setAttribute("role", "status");
  var sender = giftPersonName(fromId) || "?";
  var who = toId ? giftPersonName(toId) : "";
  el.innerHTML = '<span class="gbIco" aria-hidden="true">' + giftMediaHtml(g) + '</span>' +
    '<span class="gbTxt"><b>' + esc(sender) + '</b> ' + esc(t("giftSentVerb")) + ' ' +
    esc(giftLabel(g)) + ' <span class="gbQty">×<span class="gbNum">1</span></span>' +
    (who ? ' ' + esc(t("giftTo")) + ' <b>' + esc(who) + '</b>' : '') + '</span>';
  host.appendChild(el);
  var num = el.querySelector(".gbNum");
  if(giftReduced() || !num){
    if(num) num.textContent = String(qty);
  }else{
    /* عدّاد واحد: من 1 حتى الكمية، حركة وحدة */
    var start = 0, dur = Math.max(420, Math.min(900, 260 + qty * 9));
    var t0 = 0;
    var tick = function(ts){
      if(!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var v = Math.max(1, Math.round(p * qty));
      num.textContent = String(v);
      if(p < 1 && el.parentNode) requestAnimationFrame(tick);
      else num.textContent = String(qty);
    };
    requestAnimationFrame(tick);
  }
  setTimeout(function(){ try{ el.remove(); }catch(e){} }, 3600);
}
function giftSeatAvatar(seatIdx){
  if(seatIdx < 0) return null;
  var btn = document.querySelector('#seatGrid [data-seat="' + seatIdx + '"]');
  if(!btn) return null;
  return btn.querySelector(".av2") || btn;
}
function giftBurstAt(el, g){
  if(!el) return;
  var r = el.getBoundingClientRect();
  var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  var ring = document.createElement("div");
  ring.className = "giftBurst tier-" + giftTier(g);
  ring.style.left = cx + "px"; ring.style.top = cy + "px";
  ring.innerHTML = '<span class="gbIco" aria-hidden="true">' + giftMediaHtml(g) + '</span>';
  document.body.appendChild(ring);
  var seatBtn = el.closest ? el.closest(".seatBtn") : null;
  if(seatBtn){
    seatBtn.classList.add("giftPulse");
    setTimeout(function(){ try{ seatBtn.classList.remove("giftPulse"); }catch(e){} }, 1100);
  }
  setTimeout(function(){ try{ ring.remove(); }catch(e){} }, 1200);
}
/* الطيران: من زر الهدية (أو لتحت الشاشة) حتى أفاتار المستلم، عاد وميض صغير */
function giftCelebrate(m, seatIdx, local){
  var g = giftById(m && m.id);
  if(!g) return;
  var qty = giftQtyOk(m.qty);
  try{ if(typeof giftShow === "function") giftShow(m.from, m.id); }catch(e){}   /* هوك التغذية فقط */
  giftBanner(m.from, m.to, g, qty);
  var target = giftSeatAvatar(seatIdx);
  if(giftReduced() || !target || !target.animate){
    giftBurstAt(target, g);
    return;
  }
  var trect = target.getBoundingClientRect();
  var tx = trect.left + trect.width / 2, ty = trect.top + trect.height / 2;
  var sx, sy;
  var btn = local ? $("giftOpen") : null;
  if(btn){
    var br = btn.getBoundingClientRect();
    sx = br.left + br.width / 2; sy = br.top + br.height / 2;
  }else{
    sx = window.innerWidth / 2; sy = window.innerHeight - 24;
  }
  var fly = document.createElement("div");
  fly.className = "giftFly tier-" + giftTier(g);
  fly.innerHTML = '<span class="gbIco" aria-hidden="true">' + giftMediaHtml(g) + '</span>';
  fly.style.left = sx + "px"; fly.style.top = sy + "px";
  document.body.appendChild(fly);
  var dx = tx - sx, dy = ty - sy;
  var anim = fly.animate([
    { transform: "translate(-50%,-50%) scale(.55)", opacity: .2, offset: 0 },
    { transform: "translate(calc(-50% + " + (dx * 0.55) + "px), calc(-50% + " + (dy * 0.55 - 44) + "px)) scale(1.25)", opacity: 1, offset: .55 },
    { transform: "translate(calc(-50% + " + dx + "px), calc(-50% + " + dy + "px)) scale(.7)", opacity: .9, offset: 1 }
  ], { duration: 560, easing: "cubic-bezier(.25,.8,.3,1)" });
  var done = function(){ try{ fly.remove(); }catch(e){} giftBurstAt(target, g); };
  try{ anim.onfinish = done; }catch(e){ setTimeout(done, 580); }
  setTimeout(function(){ try{ if(fly.parentNode) fly.remove(); }catch(e){} }, 900);
}

/* ---------- الدقة المراكشية (WebAudio، عند اللاعب بوحدو) ---------- */
var DK = { ctx:null, on:false, timer:null, step:0 };
function dkInit(){
  if(DK.ctx) return DK.ctx;
  var C = window.AudioContext || window.webkitAudioContext;
  if(!C) return null;
  DK.ctx = new C();
  return DK.ctx;
}
function dkKick(at){
  var c = DK.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(120, at);
  o.frequency.exponentialRampToValueAtTime(48, at + 0.12);
  g.gain.setValueAtTime(0.55, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.2);
  o.connect(g); g.connect(c.destination); o.start(at); o.stop(at + 0.22);
}
function dkClap(at){
  var c = DK.ctx, len = Math.floor(c.sampleRate * 0.09);
  var buf = c.createBuffer(1, len, c.sampleRate), ch = buf.getChannelData(0);
  for(var i=0;i<len;i++){ ch[i] = (Math.random()*2-1) * Math.pow(1 - i/len, 3); }
  var src = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
  f.type = "bandpass"; f.frequency.value = 1600; f.Q.value = 0.9;
  g.gain.value = 0.35;
  src.buffer = buf; src.connect(f); f.connect(g); g.connect(c.destination); src.start(at);
}
function dkToggle(){
  var c = dkInit();
  if(!c) return;
  if(DK.on){
    DK.on = false; clearInterval(DK.timer); DK.timer = null;
    renderGifts(); return;
  }
  if(c.state === "suspended"){ try{ c.resume(); }catch(e){} }
  DK.on = true; DK.step = 0;
  DK.timer = setInterval(function(){
    var at = DK.ctx.currentTime + 0.02, st = DK.step % 8;
    if(st === 0 || st === 3 || st === 4) dkKick(at);
    if(st === 2 || st === 6) dkClap(at);
    if(st === 7) dkKick(at + 0.01);
    DK.step++;
  }, 190);
  renderGifts();
}

var hbSync = 0;
setInterval(function(){
  if(app.isHost && app.st && app.code){
    hbSync = (hbSync + 1) % 3;
    if(hbSync === 0){ try{ broadcastState(); }catch(e){} }
  }
}, 1000);

/* =========================================================
   10. نبضات + مراقبة المضيف
   ========================================================= */
setInterval(function(){
  if(app.joined && app.conn === "live"){
    rtabRegister(app.code);
    send({ t:"ping", from:app.peerId, name:app.nick, joinedAt:app.joinedAt });
  }
}, PING_MS);

setInterval(function(){
  moveResendTick();
  if(!app.code) return;
  if(app.isHost){
    hostQuizTick();
    hostDomTick();
    hostDrawTick();
    hostXOTick();
    hostLudoTick();
    hostHCTick();
    hostSPTick();
    if(pruneGone()) broadcastState();   /* تنقية دورية: مقاعد ولاعبين الشباح كيتحررو بوحدهم */
    if(now() - app.lastStateAt > 5000) broadcastState();
    return;
  }
  maybeTakeover(false);
  if(app.conn === "live" && app.st){
    renderRoomOrGameSoft();
    if(app.st.game === "draw" && app.st.phase === "play" && app.st.draw) dwTimerUI();
  }
}, 1000);

function renderRoomOrGameSoft(){
  if(app.screen === "room"){ renderRoom(); try{ renderVoice(); }catch(e){} }
  else if(app.screen === "game"){
    /* تحديث الحالة/النقط دون ما نعاود نبني كلشي إلا تبدل شي حاجة */
    var sig = JSON.stringify([app.st.v, Object.keys(app.seen).length, players().map(function(p){ return p.id + isOnline(p); }).join(),
      app.st.game, app.st.turn, app.st.phase, app.myHand ? app.myHand.length : -1,
      app.st.dom ? app.st.dom.chain.length + ":" + (app.st.dom.pile || 0) : "",
      app.st.draw ? (app.st.draw.reveal ? "R" : "") + (app.st.draw.log || []).length : "",
      app.st.ludo ? JSON.stringify(app.st.ludo.pos) + ":" + app.st.ludo.dice + ":" + (app.st.ludo.rollSeq || 0) : "",
      app.st.hc ? app.st.hc.round + ":" + Object.keys(app.st.hc.cards || {}).length + ":" + (app.st.hc.revealed ? "R" : "") : "",
      app.st.sp ? app.st.sp.round + ":" + (app.st.sp.roundOver ? "D" : "L") + ":" + app.st.sp.target : ""]);
    if(sig !== renderRoomOrGameSoft._sig){ renderRoomOrGameSoft._sig = sig; renderGame(); }
  }
}

window.addEventListener("online", function(){
  if(app.code && !app.joined) netConnect(app.code);
});
window.addEventListener("offline", function(){ if(app.code) setConn("offline"); });
/* الوداع عند الخروج كيتصيفط من مستمع pagehide/beforeunload لفوق (sendBye) */

