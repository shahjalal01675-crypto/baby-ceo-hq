(function () {
  "use strict";

  const DATA = window.BABY_CEO_DATA || { pillars: [], missions: [] };
  const STORAGE_KEY = "baby_ceo_city_3d_v3";

  const SHOP_CATALOG = [
    { id: "crown", emoji: "👑", name_en: "Golden 3D Crown", name_bn: "সোনার মুকুট", cost: 30 },
    { id: "rocket", emoji: "🚀", name_en: "Super Rocket Pad", name_bn: "সুপার রকেট", cost: 40 },
    { id: "trophy", emoji: "🏆", name_en: "Office Trophy", name_bn: "অফিস ট্রফি", cost: 50 },
    { id: "puppy", emoji: "🐶", name_en: "Follow Puppy", name_bn: "সঙ্গী কুকুরছানা", cost: 60 },
    { id: "bonsai", emoji: "🌿", name_en: "Office Bonsai", name_bn: "ম্যাজিক গাছ", cost: 25 },
    { id: "carpet", emoji: "⭐", name_en: "Star CEO Carpet", name_bn: "তারার কার্পেট", cost: 35 },
  ];

  const DECISION_PAIRS = [
    { a_en: "Blue Team", a_bn: "নীল দল", a_ico: "🔵", b_en: "Red Team", b_bn: "লাল দল", b_ico: "🔴" },
    { a_en: "Apple Power", a_bn: "আপেল শক্তি", a_ico: "🍎", b_en: "Banana Boost", b_bn: "কলা বুস্ট", b_ico: "🍌" },
    { a_en: "Blocks First", a_bn: "আগে ব্লক", a_ico: "🧱", b_en: "Books First", b_bn: "আগে বই", b_ico: "📚" },
    { a_en: "Fast Cheetah", a_bn: "দ্রুত চিতা", a_ico: "🐆", b_en: "Slow Turtle", b_bn: "ধীর কচ্ছপ", b_ico: "🐢" },
    { a_en: "Save Coins", a_bn: "কয়েন জমাও", a_ico: "🏦", b_en: "Share Gift", b_bn: "উপহার ভাগ", b_ico: "🎁" },
  ];

  const SORT_TOKENS = [
    { color: "red", shape: "round", emoji: "🔴", en: "Red Circle", bn: "লাল গোল" },
    { color: "blue", shape: "round", emoji: "🔵", en: "Blue Circle", bn: "নীল গোল" },
    { color: "red", shape: "square", emoji: "🟥", en: "Red Square", bn: "লাল চারকোনা" },
    { color: "blue", shape: "square", emoji: "🟦", en: "Blue Square", bn: "নীল চারকোনা" },
  ];

  const MEMORY_POOL = [
    { emoji: "🍎", en: "Apple", bn: "আপেল" },
    { emoji: "🚀", en: "Rocket", bn: "রকেট" },
    { emoji: "🚗", en: "Car", bn: "গাড়ি" },
    { emoji: "🧸", en: "Teddy", bn: "টেডি" },
    { emoji: "⚽", en: "Ball", bn: "বল" },
    { emoji: "⭐", en: "Star", bn: "তারা" },
    { emoji: "🍌", en: "Banana", bn: "কলা" },
    { emoji: "🐶", en: "Puppy", bn: "কুকুরছানা" },
  ];

  const I18N = {
    en: {
      listen: "Listen", goto: "Go There", hint: "Hint", done: "I Did It!",
      approvedLbl: "Approved", streakLbl: "Day Streak", earnedLbl: "Earned",
      welcome: "Welcome to Baby CEO City 3D! Use the joystick to walk, drive your car, or follow the golden arrow!",
      sentParent: "Awesome work! Ask Mom or Dad to tap 🔒 Parent to stamp & unlock coins!",
      nightOn: "Vice City Night Mode ON! Streetlamps glowing!",
      nightOff: "Good morning! Sunny day in Baby CEO City!",
      buy: "Buy", owned: "✅ Unlocked",
      noPending: "No missions waiting. Child taps 'I Did It!' after completing a real-life habit.",
      stampWord: "APPROVED!",
    },
    bn: {
      listen: "শুনো", goto: "সেখানে যাও", hint: "হিন্ট", done: "শেষ!",
      approvedLbl: "সম্পন্ন", streakLbl: "টানা দিন", earnedLbl: "মোট কয়েন",
      welcome: "বেবি সিইও থ্রিডি শহরে স্বাগতম! জয়স্টিক দিয়ে হাঁটো, গাড়ি চালাও, আর সোনালী তীর দেখে মিশন খেলো!",
      sentParent: "দারুণ কাজ! কয়েন পেতে বাবা বা মাকে 🔒 বাটনে ট্যাপ করে সিল মারতে বলো!",
      nightOn: "শহরে রাত নেমেছে! রাস্তার বাতি জ্বলে উঠেছে!",
      nightOff: "শুভ সকাল বস! বেবি সিইও শহরে রোদ উঠেছে!",
      buy: "কিনুন", owned: "✅ চালু আছে",
      noPending: "কোনো কাজ অপেক্ষায় নেই। বাস্তবে কাজ শেষ করে 'শেষ!' বাটনে ট্যাপ করুন।",
      stampWord: "সফল!",
    },
  };

  function tr(enTxt, bnTxt) {
    return state.lang === "bn" ? bnTxt : enTxt;
  }

  function defaultState() {
    return {
      coins: 30,
      totalEarned: 30,
      streak: 1,
      lastApproveDate: "",
      lang: "en",
      pin: "1234",
      soundEnabled: true,
      nightMode: false,
      activeId: "MIS_001",
      activeLevel: 1,
      owned: [],
      completedCounts: {},
      weekHistory: {},
      pending: [],
      customMissions: [],
      designLayout: [
        { id: "beanbag", x: -16.5, z: -13.5, rot: 0, color: 0xffbe0b },
        { id: "bookshelf", x: -15.5, z: -16.8, rot: 0, color: 0xb0763d },
        { id: "bonsai", x: 31.0, z: 13.0, rot: 0, color: 0x10b981 },
      ],
    };
  }

  let state = loadState();
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? Object.assign(defaultState(), JSON.parse(raw)) : defaultState();
    } catch (e) {
      return defaultState();
    }
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function allMissions() {
    return [...state.customMissions, ...DATA.missions];
  }
  function getMission(id) {
    return allMissions().find((m) => m.id === id) || allMissions()[0];
  }
  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  // ---------------------------------------------------------
  // SFX & Bilingual Voice Engine (MP3 -> AndroidTTS -> Web Speech)
  // ---------------------------------------------------------
  const sfxCache = {};
  ["btn_pop", "coin_ding", "gavel_knock", "stamp_slam", "rocket_launch", "curtain_whoosh", "correct_chime", "try_again", "fanfare", "tick_soft"]
    .forEach((n) => { const a = new Audio(`${n}.wav`); a.preload = "auto"; sfxCache[n] = a; });

  function playSfx(name) {
    if (!state.soundEnabled) return;
    try {
      const base = sfxCache[name];
      if (base) {
        const clone = base.cloneNode(true);
        clone.volume = 0.88;
        clone.play().catch(() => {});
      }
    } catch (e) {}
  }

  let currentVoiceAudio = null;
  let bubbleTimer = null;

  function showBubble(text, ms) {
    const el = document.getElementById("speech-bubble");
    el.textContent = text;
    el.classList.remove("hidden");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => el.classList.add("hidden"), ms || 4600);
  }

  function stopVoice() {
    if (currentVoiceAudio) { try { currentVoiceAudio.pause(); } catch (e) {} currentVoiceAudio = null; }
    try { if (window.AndroidTTS && window.AndroidTTS.stop) window.AndroidTTS.stop(); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }

  function speak(text, langCode, mp3Path) {
    const L = langCode || state.lang;
    showBubble(text, Math.max(4200, Math.min(8200, text.length * 64)));
    if (!state.soundEnabled) return;
    stopVoice();

    let fellBack = false;
    const speakNativeOrWeb = () => {
      if (fellBack) return;
      fellBack = true;
      try {
        if (window.AndroidTTS && typeof window.AndroidTTS.speak === "function") {
          window.AndroidTTS.speak(text, L === "bn" ? "bn-BD" : "en-US");
          return;
        }
      } catch (e) {}
      if ("speechSynthesis" in window) {
        try {
          const u = new SpeechSynthesisUtterance(text);
          u.lang = L === "bn" ? "bn-BD" : "en-US";
          u.rate = L === "bn" ? 0.90 : 0.96;
          u.pitch = 1.1;
          const voices = window.speechSynthesis.getVoices() || [];
          const match = voices.find((v) => (v.lang || "").toLowerCase().startsWith(L));
          if (match) u.voice = match;
          window.speechSynthesis.speak(u);
        } catch (e) {}
      }
    };

    if (mp3Path) {
      try {
        const audio = new Audio(mp3Path);
        currentVoiceAudio = audio;
        audio.onerror = speakNativeOrWeb;
        const p = audio.play();
        if (p && typeof p.catch === "function") p.catch(speakNativeOrWeb);
        return;
      } catch (e) { speakNativeOrWeb(); return; }
    }
    speakNativeOrWeb();
  }

  // ---------------------------------------------------------
  // 2D Confetti & Giant Rubber Stamp FX
  // ---------------------------------------------------------
  const confCanvas = document.getElementById("confetti-canvas");
  const confCtx = confCanvas.getContext("2d");
  let particles = [], confAnim = null;

  function resizeConfetti() { confCanvas.width = window.innerWidth; confCanvas.height = window.innerHeight; }
  resizeConfetti();
  window.addEventListener("resize", resizeConfetti);

  function launchConfetti() {
    const colors = ["#ffd447", "#ff6b6b", "#06d6a0", "#4ecdc4", "#7b61ff", "#ffffff"];
    particles = [];
    for (let i = 0; i < 85; i++) {
      particles.push({
        x: confCanvas.width * 0.5 + (Math.random() - 0.5) * 140,
        y: confCanvas.height * 0.42,
        vx: (Math.random() - 0.5) * 12, vy: -7 - Math.random() * 11,
        size: 6 + Math.random() * 8, rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 0.25, color: colors[i % colors.length], life: 1.0,
      });
    }
    if (!confAnim) tickConfetti();
  }

  function tickConfetti() {
    confCtx.clearRect(0, 0, confCanvas.width, confCanvas.height);
    particles = particles.filter((p) => p.life > 0.02);
    particles.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.34; p.rot += p.vrot; p.life -= 0.012;
      confCtx.save(); confCtx.globalAlpha = Math.max(0, p.life);
      confCtx.translate(p.x, p.y); confCtx.rotate(p.rot);
      confCtx.fillStyle = p.color; confCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      confCtx.restore();
    });
    if (particles.length > 0) confAnim = requestAnimationFrame(tickConfetti);
    else confAnim = null;
  }

  let celebTimeout = null;
  function triggerCelebration(stampText) {
    playSfx("stamp_slam");
    setTimeout(() => playSfx("coin_ding"), 180);
    launchConfetti();
    if (world) world.triggerCelebration();
    const fx = document.getElementById("stamp-fx");
    document.getElementById("stamp-text").textContent = stampText || I18N[state.lang].stampWord;
    fx.classList.add("show");
    clearTimeout(celebTimeout);
    celebTimeout = setTimeout(() => fx.classList.remove("show"), 1650);
  }

  // ---------------------------------------------------------
  // 3D World Initialization & Context Action Sync
  // ---------------------------------------------------------
  let world = null;
  let lastCtxKey = "";

  function init3DWorld() {
    if (typeof window.THREE === "undefined" || typeof window.BabyCEOWorld === "undefined") {
      setTimeout(init3DWorld, 120);
      return;
    }
    world = new window.BabyCEOWorld(document.getElementById("world-canvas"), {
      onSfx: playSfx,
      onFeedback: (en, bn) => showBubble(tr(en, bn), 4200),
      onMissionHUD: () => refreshMissionBar(),
      onOpenMiniGame: () => openMiniGame(getMission(state.activeId)),
      onDesignChanged: (layout) => { state.designLayout = layout; saveState(); },
      onMission3DComplete: () => {
        const bonus = 10;
        state.coins += bonus;
        state.totalEarned += bonus;
        saveState();
        refreshUI();
        triggerCelebration(`+${bonus}🪙`);
        speak(tr(
          "3D Mission Completed! +10 Bonus Coins! Now do it in real life and tap I Did It!",
          "থ্রিডি মিশন সফল! +১০ বোনাস কয়েন! এবার বাস্তবেও কাজটি করে 'শেষ!' বাটনে ট্যাপ করো!"
        ));
      },
      onFrameTick: () => {
        if (!world) return;
        const act = world.getContextAction();
        const key = `${act.type}_${act.en}_${state.lang}`;
        if (key !== lastCtxKey) {
          lastCtxKey = key;
          document.getElementById("act-ico").textContent = act.ico;
          document.getElementById("act-lbl").textContent = tr(act.en, act.bn);
          const btn = document.getElementById("btn-action");
          if (act.type === "drive_car" || act.type === "exit_car") {
            btn.style.background = "linear-gradient(145deg,#ff6b6b,#ff9f1c)";
            btn.style.color = "#fff";
          } else if (["grab","drop","sort_drop","choose","build_step","talk_npc","pour_step","sweep_step","wipe_step","wash_step","plant_step","exercise_step","art_step","playdough_step","music_step","bank_step","checkout_step","ramp_step","science_step","cook_step","laundry_step","memory_step","patience_step"].includes(act.type)) {
            btn.style.background = "linear-gradient(145deg,#ffe066,#ffbe0b)";
            btn.style.color = "#2b1600";
          } else {
            btn.style.background = "linear-gradient(145deg,#06d6a0,#00b4d8)";
            btn.style.color = "#052e23";
          }
        }
      },
    });

    world.setMinimapCanvas(document.getElementById("minimap"));
    world.setNightMode(!!state.nightMode);
    world.applyOwnedUpgrades(state.owned);
    world.loadDesignLayout(state.designLayout);
    world.loadMission(getMission(state.activeId));
    refreshUI();
  }

  // ---------------------------------------------------------
  // Touch Virtual Joystick (Left Thumb)
  // ---------------------------------------------------------
  (function bindJoystick() {
    const zone = document.getElementById("joy-zone");
    const knob = document.getElementById("joy-knob");
    const maxR = 42;
    let activeId = null;

    function updateStick(clientX, clientY) {
      const rect = zone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      if (world) world.setJoystick(dx / maxR, dy / maxR);
    }

    function resetStick() {
      activeId = null;
      knob.style.transform = "translate(0px, 0px)";
      if (world) world.setJoystick(0, 0);
    }

    zone.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      activeId = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      updateStick(e.clientX, e.clientY);
    });
    zone.addEventListener("pointermove", (e) => {
      if (e.pointerId !== activeId) return;
      e.stopPropagation();
      updateStick(e.clientX, e.clientY);
    });
    zone.addEventListener("pointerup", (e) => { if (e.pointerId === activeId) resetStick(); });
    zone.addEventListener("pointercancel", (e) => { if (e.pointerId === activeId) resetStick(); });
  })();

  // ---------------------------------------------------------
  // HUD & Mission Bar Refresh
  // ---------------------------------------------------------
  function refreshMissionBar() {
    const m = getMission(state.activeId);
    if (!m) return;
    const L = state.lang;
    const isLv2 = state.activeLevel === 2;
    const coinsVal = isLv2 ? m.level_2_coins : m.level_1_coins;
    const lp = m[L] || m.en;
    const s3 = m.scene3d || { zone: "playroom", interaction: "deliver" };
    const status = world ? world.getMissionStatusText() : { zoneEn: s3.zone, zoneBn: s3.zone, progress: 0, goal: 1 };

    const pill = document.getElementById("m-pillar-pill");
    pill.textContent = `${m.icon || "⭐"} ${L === "bn" ? status.zoneBn : status.zoneEn} • ${status.progress}/${status.goal}`;
    pill.style.background = m.color || "#3d7eff";

    const lvBtn = document.getElementById("btn-lv");
    lvBtn.textContent = `LV ${state.activeLevel} • +${coinsVal}`;
    lvBtn.style.background = isLv2 ? "#ff9f1c" : "#e2e8f0";

    document.getElementById("m-title").textContent = `#${m.num || "★"} ${lp.title}`;
    document.getElementById("m-desc").textContent = isLv2 ? lp.level_2_twist : lp.description;
  }

  function refreshUI() {
    const L = state.lang;
    const t = I18N[L];
    document.getElementById("hud-coins").textContent = state.coins;
    document.getElementById("hud-streak").textContent = state.streak;
    document.getElementById("btn-en").classList.toggle("active", L === "en");
    document.getElementById("btn-bn").classList.toggle("active", L === "bn");
    document.getElementById("btn-sound").textContent = state.soundEnabled ? "🔊" : "🔇";
    document.getElementById("btn-night").textContent = state.nightMode ? "🌙" : "☀️";

    const dot = document.getElementById("pending-dot");
    dot.textContent = state.pending.length;
    dot.classList.toggle("show", state.pending.length > 0);

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (t[k]) el.textContent = t[k];
    });
    refreshMissionBar();
  }

  // ---------------------------------------------------------
  // Room & Office Designer Controls
  // ---------------------------------------------------------
  function buildDesignerCatalog() {
    const el = document.getElementById("des-catalog");
    if (!window.Props3D) return;
    el.innerHTML = window.Props3D.DESIGN_ITEMS.map((it) => `
      <button class="des-item-btn" data-place="${it.id}">${it.emoji} ${tr(it.en, it.bn)}</button>
    `).join("");
    el.querySelectorAll("[data-place]").forEach((b) => {
      b.onclick = () => {
        if (!world) return;
        state.designLayout = world.placeDesignItem(b.dataset.place);
        saveState();
      };
    });
  }

  function setDesignerOpen(on) {
    if (!world) return;
    world.setDesignMode(on);
    document.getElementById("btn-design").classList.toggle("design-on", on);
    document.getElementById("designer-bar").classList.toggle("open", on);
    document.getElementById("joy-zone").style.display = on ? "none" : "flex";
    document.querySelector(".right-controls").style.display = on ? "none" : "flex";
    if (on) {
      buildDesignerCatalog();
      showBubble(tr("Room & Office Designer ON! Pick furniture below & tap the floor to move it!", "রুম ও অফিস ডিজাইনার চালু! নিচ থেকে ফার্নিচার নিয়ে মেঝেতে ট্যাপ করে বসাও!"), 5200);
    }
  }

  document.getElementById("btn-design").onclick = () => {
    playSfx("btn_pop");
    setDesignerOpen(!document.getElementById("designer-bar").classList.contains("open"));
  };
  document.getElementById("des-rot").onclick = () => { if (world) { state.designLayout = world.rotateDesignItem(); saveState(); } };
  document.getElementById("des-col").onclick = () => { if (world) { state.designLayout = world.recolorDesignItem(); saveState(); } };
  document.getElementById("des-del").onclick = () => { if (world) { state.designLayout = world.deleteSelectedDesignItem(); saveState(); } };
  document.getElementById("des-done").onclick = () => { playSfx("correct_chime"); setDesignerOpen(false); };

  // ---------------------------------------------------------
  // 4 Interactive Quick Mini-Games (Also connected to 3D Rocket!)
  // ---------------------------------------------------------
  let mgTimers = [];
  function clearMgTimers() { mgTimers.forEach((id) => { clearTimeout(id); clearInterval(id); }); mgTimers = []; }
  function closeMiniGame() {
    clearMgTimers();
    stopVoice();
    document.getElementById("modal-minigame").classList.remove("open");
    document.getElementById("mg-sheet").classList.remove("dark");
  }
  document.getElementById("mg-close").onclick = () => { playSfx("btn_pop"); closeMiniGame(); };

  function awardMiniGameBonus(bonus) {
    state.coins += bonus;
    state.totalEarned += bonus;
    saveState();
    refreshUI();
    closeMiniGame();
    triggerCelebration(`+${bonus}🪙`);
  }

  function openMiniGame(mission) {
    clearMgTimers();
    const sheet = document.getElementById("mg-sheet");
    const titleEl = document.getElementById("mg-title");
    const body = document.getElementById("mg-body");
    sheet.classList.remove("dark");
    body.innerHTML = "";
    document.getElementById("modal-minigame").classList.add("open");

    const inter = (mission.scene3d && mission.scene3d.interaction) || mission.minigame || "decide";
    if (inter === "sort" || mission.minigame === "sorting") renderSortingGame(mission, titleEl, body);
    else if (inter === "memory" || mission.minigame === "memory") renderMemoryGame(mission, titleEl, body);
    else if (inter === "patience" || mission.minigame === "patience") renderPatienceGame(mission, titleEl, body, sheet);
    else renderDecisionGame(mission, titleEl, body);
  }

  function renderDecisionGame(mission, titleEl, body) {
    titleEl.textContent = tr("⚖️ Boardroom Decision!", "⚖️ সিইও সিদ্ধান্ত বোর্ড!");
    const pair = DECISION_PAIRS[(Number(mission.num) || 1) % DECISION_PAIRS.length];
    const lp = mission[state.lang] || mission.en;
    body.innerHTML = `
      <div class="mg-big-icon" id="mg-gavel">🔨</div>
      <div style="font-size:14px;font-weight:800;color:var(--muted);margin-bottom:4px;">${tr("Tap your favorite choice!", "তোমার পছন্দের অপশনটি বাছাই করো!")}</div>
      <div style="font-size:16px;font-weight:900;margin-bottom:8px;">${lp.title}</div>
      <div class="mg-choice-grid">
        <button class="mg-choice-btn" id="mg-opt-a" style="background:#3d7eff;"><span class="big">${pair.a_ico}</span><span>${tr(pair.a_en, pair.a_bn)}</span></button>
        <button class="mg-choice-btn" id="mg-opt-b" style="background:#ff6b6b;"><span class="big">${pair.b_ico}</span><span>${tr(pair.b_en, pair.b_bn)}</span></button>
      </div>
      <div id="mg-fb" style="font-size:15px;font-weight:900;color:#059669;min-height:24px;"></div>
    `;
    const pick = (name) => {
      document.getElementById("mg-opt-a").disabled = true;
      document.getElementById("mg-opt-b").disabled = true;
      playSfx("gavel_knock");
      const msg = tr(`Decision Locked: ${name}! +5 Coins!`, `সিদ্ধান্ত পাকা: ${name}! +৫ কয়েন!`);
      document.getElementById("mg-fb").textContent = "🔨 " + msg;
      speak(msg);
      mgTimers.push(setTimeout(() => awardMiniGameBonus(5), 1300));
    };
    document.getElementById("mg-opt-a").onclick = () => pick(tr(pair.a_en, pair.a_bn));
    document.getElementById("mg-opt-b").onclick = () => pick(tr(pair.b_en, pair.b_bn));
  }

  function renderSortingGame(mission, titleEl, body) {
    titleEl.textContent = tr("🧩 Rule-Switch Sorting", "🧩 নিয়ম বদলে সাজানো");
    let rule = "color", score = 0, current = SORT_TOKENS[0];
    const target = 6;
    body.innerHTML = `
      <div class="mg-rule-banner" id="mg-rule"></div>
      <div class="mg-big-icon" id="mg-token" style="font-size:80px;">🔴</div>
      <div class="mg-choice-grid">
        <button class="mg-choice-btn" id="mg-bin-l"></button>
        <button class="mg-choice-btn" id="mg-bin-r"></button>
      </div>
      <div id="mg-sort-fb" style="font-size:14px;font-weight:900;min-height:22px;"></div>
    `;
    const ruleEl = document.getElementById("mg-rule"), tokEl = document.getElementById("mg-token");
    const binL = document.getElementById("mg-bin-l"), binR = document.getElementById("mg-bin-r"), fb = document.getElementById("mg-sort-fb");
    function paintRule() {
      if (rule === "color") {
        ruleEl.classList.remove("flipped");
        ruleEl.textContent = tr(`RULE: COLOR 🎨 (${score}/${target})`, `নিয়ম: রঙ 🎨 (${score}/${target})`);
        binL.style.background = "#ef476f"; binR.style.background = "#3d7eff";
        binL.innerHTML = `<span class="big">🔴🟥</span><span>${tr("RED", "লাল")}</span>`;
        binR.innerHTML = `<span class="big">🔵🟦</span><span>${tr("BLUE", "নীল")}</span>`;
      } else {
        ruleEl.classList.add("flipped");
        ruleEl.textContent = tr(`SWITCHED! SHAPE 🔄 (${score}/${target})`, `নিয়ম বদল! আকার 🔄 (${score}/${target})`);
        binL.style.background = "#7b61ff"; binR.style.background = "#00b4d8";
        binL.innerHTML = `<span class="big">🔴🔵</span><span>${tr("ROUND", "গোল")}</span>`;
        binR.innerHTML = `<span class="big">🟥🟦</span><span>${tr("SQUARE", "চারকোনা")}</span>`;
      }
    }
    function nextToken() { current = SORT_TOKENS[Math.floor(Math.random() * SORT_TOKENS.length)]; tokEl.textContent = current.emoji; }
    function check(side) {
      const ok = rule === "color"
        ? (side === "left" && current.color === "red") || (side === "right" && current.color === "blue")
        : (side === "left" && current.shape === "round") || (side === "right" && current.shape === "square");
      if (ok) {
        score++; playSfx("correct_chime"); fb.style.color = "#059669"; fb.textContent = tr("Great job! ⭐", "দারুণ বস! ⭐");
        if (score === 3 && rule === "color") { rule = "shape"; playSfx("curtain_whoosh"); speak(tr("Rule switch! Now sort by shape!", "নিয়ম বদল! এবার আকার দেখে সাজাও!")); }
        paintRule();
        if (score >= target) { binL.disabled = binR.disabled = true; playSfx("fanfare"); mgTimers.push(setTimeout(() => awardMiniGameBonus(10), 1100)); return; }
        nextToken();
      } else { playSfx("try_again"); fb.style.color = "#ef476f"; fb.textContent = tr("Check the rule banner!", "উপরের নিয়ম দেখে আবার চেষ্টা করো!"); }
    }
    binL.onclick = () => check("left"); binR.onclick = () => check("right");
    paintRule(); nextToken();
  }

  function renderMemoryGame(mission, titleEl, body) {
    titleEl.textContent = tr("🧠 What's Missing?", "🧠 কোনটা গায়েব হলো?");
    const shuffled = [...MEMORY_POOL].sort(() => Math.random() - 0.5).slice(0, 4);
    const missing = shuffled[Math.floor(Math.random() * 4)];
    body.innerHTML = `
      <div id="mg-mem-msg" style="font-size:14px;font-weight:900;">${tr("Remember all 4 items!", "৪টি জিনিস মনে রাখো!")}</div>
      <div class="mg-progress"><div class="mg-progress-fill" id="mg-mem-bar" style="width:100%;"></div></div>
      <div class="mg-tray" id="mg-mem-tray">${shuffled.map((x) => `<span>${x.emoji}</span>`).join("")}</div>
      <div class="mg-choice-grid" id="mg-mem-ans"></div>
    `;
    let pct = 100;
    const bar = document.getElementById("mg-mem-bar");
    const iv = setInterval(() => {
      pct -= 2.5; bar.style.width = `${Math.max(0, pct)}%`;
      if (pct <= 0) {
        clearInterval(iv); playSfx("curtain_whoosh");
        document.getElementById("mg-mem-tray").innerHTML = shuffled.map((x) => `<span>${x.en === missing.en ? "❓" : x.emoji}</span>`).join("");
        const msgEl = document.getElementById("mg-mem-msg");
        msgEl.textContent = tr("Which item vanished?", "কোনটা গায়েব হয়েছে?");
        const ans = document.getElementById("mg-mem-ans");
        ans.innerHTML = shuffled.map((x, idx) => `<button class="mg-choice-btn" data-idx="${idx}" style="background:#7b61ff;padding:12px;"><span class="big" style="font-size:34px;">${x.emoji}</span><span>${tr(x.en, x.bn)}</span></button>`).join("");
        ans.querySelectorAll("button").forEach((btn) => {
          btn.onclick = () => {
            const pick = shuffled[Number(btn.dataset.idx)];
            if (pick.en === missing.en) { playSfx("fanfare"); msgEl.style.color = "#059669"; msgEl.textContent = tr("SUPER MEMORY! +10 Coins!", "সুপার মেমোরি! +১০ কয়েন!"); mgTimers.push(setTimeout(() => awardMiniGameBonus(10), 1100)); }
            else { playSfx("try_again"); msgEl.style.color = "#ef476f"; msgEl.textContent = tr("Try again!", "আবার দেখো!"); }
          };
        });
      }
    }, 100);
    mgTimers.push(iv);
  }

  function renderPatienceGame(mission, titleEl, body, sheet) {
    sheet.classList.add("dark");
    titleEl.textContent = tr("🚀 Rocket Patience Timer", "🚀 রকেট ধৈর্য টাইমার");
    let totalSec = 15, rem = 15, running = false, breathT = 0;
    body.innerHTML = `
      <div class="dur-row">
        <button class="dur-btn active" data-sec="15">${tr("15s", "১৫ সে.")}</button>
        <button class="dur-btn" data-sec="30">${tr("30s", "৩০ সে.")}</button>
        <button class="dur-btn" data-sec="60">${tr("60s", "৬০ সে.")}</button>
      </div>
      <div class="mg-big-icon" id="mg-rocket">🚀</div>
      <div id="mg-clock" style="font-size:40px;font-weight:900;color:#ffd447;">00:15</div>
      <div class="mg-progress"><div class="mg-progress-fill" id="mg-fuel" style="width:0%;"></div></div>
      <div class="breath-orb" id="mg-orb">${tr("Breathe", "শ্বাস")}</div>
      <button class="btn-gold" id="mg-start-rocket" style="width:100%;padding:12px;">${tr("Start Countdown!", "শুরু করো!")}</button>
    `;
    const clockEl = document.getElementById("mg-clock"), fuelEl = document.getElementById("mg-fuel"), orbEl = document.getElementById("mg-orb"), startBtn = document.getElementById("mg-start-rocket");
    function paintClock() { const s = Math.ceil(rem); clockEl.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }
    body.querySelectorAll(".dur-btn").forEach((b) => {
      b.onclick = () => { if (running) return; body.querySelectorAll(".dur-btn").forEach((x) => x.classList.remove("active")); b.classList.add("active"); totalSec = rem = Number(b.dataset.sec); paintClock(); };
    });
    startBtn.onclick = () => {
      if (running) return;
      running = true; startBtn.disabled = true;
      let prev = Math.ceil(rem);
      const iv = setInterval(() => {
        rem = Math.max(0, rem - 0.1); breathT += 0.1;
        const wave = Math.sin(breathT * 1.4);
        orbEl.style.transform = `scale(${1 + wave * 0.22})`;
        orbEl.textContent = wave > 0 ? tr("Breathe In", "শ্বাস নাও") : tr("Breathe Out", "শ্বাস ছাড়ো");
        fuelEl.style.width = `${((totalSec - rem) / totalSec) * 100}%`;
        paintClock();
        const w = Math.ceil(rem);
        if (w !== prev && w <= 5 && w > 0) playSfx("tick_soft");
        prev = w;
        if (rem <= 0) {
          clearInterval(iv);
          if (world) { world.teleportToZone("rooftop"); world.launch3DRocket(); }
          awardMiniGameBonus(10);
        }
      }, 100);
      mgTimers.push(iv);
    };
  }

  // ---------------------------------------------------------
  // 1,000 Missions Deck, Shop, Stats & Parent Control Center
  // ---------------------------------------------------------
  let deckPillar = "all", deckLevel = 1;

  function renderMissionDeck() {
    document.getElementById("deck-heading").textContent = tr("📋 1,000 3D Missions (500 × 2)", "📋 ১,০০০ থ্রিডি মিশন (৫০০ × ২)");
    const lvBtn = document.getElementById("deck-lv-toggle");
    lvBtn.textContent = deckLevel === 1 ? "LV 1 (+10)" : "LV 2 (+25)";

    const fb = document.getElementById("deck-filters");
    fb.innerHTML = `<button class="chip-filter ${deckPillar === "all" ? "active" : ""}" data-p="all">${tr("All", "সব")} (${allMissions().length})</button>` +
      DATA.pillars.map((p) => `<button class="chip-filter ${deckPillar === p.key ? "active" : ""}" data-p="${p.key}">${p.icon} ${tr(p.name_en, p.name_bn)}</button>`).join("");
    fb.querySelectorAll("button").forEach((b) => { b.onclick = () => { playSfx("btn_pop"); deckPillar = b.dataset.p; renderMissionDeck(); }; });

    const q = (document.getElementById("deck-search").value || "").toLowerCase().trim();
    const filtered = allMissions().filter((m) => {
      if (deckPillar !== "all" && m.pillar !== deckPillar) return false;
      if (!q) return true;
      return `${m.id} ${m.en.title} ${m.bn.title} ${(m.scene3d && m.scene3d.zone) || ""}`.toLowerCase().includes(q);
    });

    const listEl = document.getElementById("deck-list");
    listEl.innerHTML = filtered.slice(0, 120).map((m) => {
      const doneC = state.completedCounts[m.id] || 0;
      const lp = m[state.lang] || m.en;
      const zKey = (m.scene3d && m.scene3d.zone) || "playroom";
      const zObj = (world && world.ZONES[zKey]) || { en: zKey, bn: zKey };
      return `
        <div class="mission-row ${doneC > 0 ? "done" : ""}">
          <div>
            <div style="font-size:10px;font-weight:900;color:${m.color || "#3d7eff"};">
              ${m.icon || "⭐"} ${m.id} • 📍 ${tr(zObj.en, zObj.bn)} ${doneC > 0 ? `• ✅×${doneC}` : ""}
            </div>
            <div style="font-weight:900;font-size:13px;">${lp.title}</div>
          </div>
          <button class="btn-primary" style="padding:6px 10px;font-size:12px;" data-pick="${m.id}">${tr("Play 3D", "খেলো")}</button>
        </div>
      `;
    }).join("") || `<p style="text-align:center;color:var(--muted);">${tr("No matching missions.", "কোনো মিশন পাওয়া যায়নি।")}</p>`;

    listEl.querySelectorAll("[data-pick]").forEach((btn) => {
      btn.onclick = () => {
        playSfx("btn_pop");
        state.activeId = btn.dataset.pick;
        state.activeLevel = deckLevel;
        saveState();
        const m = getMission(state.activeId);
        if (world) {
          world.loadMission(m);
          if (m.scene3d && m.scene3d.zone) world.teleportToZone(m.scene3d.zone);
        }
        refreshUI();
        closeModals();
        document.getElementById("btn-listen").click();
      };
    });
  }

  document.getElementById("deck-search").addEventListener("input", renderMissionDeck);
  document.getElementById("deck-lv-toggle").onclick = () => { playSfx("btn_pop"); deckLevel = deckLevel === 1 ? 2 : 1; renderMissionDeck(); };

  function renderShop() {
    document.getElementById("shop-heading").textContent = tr("🛒 3D HQ Upgrade Shop", "🛒 থ্রিডি অফিস দোকান");
    document.getElementById("shop-balance").textContent = tr(`Your Balance: 🪙 ${state.coins} CEO Coins`, `তোমার কয়েন: 🪙 ${state.coins} টি`);
    const grid = document.getElementById("shop-grid");
    grid.innerHTML = SHOP_CATALOG.map((it) => {
      const owned = state.owned.includes(it.id);
      const canBuy = !owned && state.coins >= it.cost;
      return `
        <div class="shop-card ${owned ? "owned" : ""}">
          <div class="shop-emoji">${it.emoji}</div>
          <div style="font-weight:900;font-size:13px;margin:5px 0;">${tr(it.name_en, it.name_bn)}</div>
          <button class="btn-gold" style="width:100%;padding:7px;font-size:12px;${owned || !canBuy ? "background:#d6dde9;color:#64748b;" : ""}"
            data-buy="${it.id}" ${owned || !canBuy ? "disabled" : ""}>
            ${owned ? I18N[state.lang].owned : `${I18N[state.lang].buy} • 🪙 ${it.cost}`}
          </button>
        </div>
      `;
    }).join("");
    grid.querySelectorAll("[data-buy]").forEach((b) => {
      b.onclick = () => {
        const it = SHOP_CATALOG.find((x) => x.id === b.dataset.buy);
        if (!it || state.owned.includes(it.id) || state.coins < it.cost) return;
        state.coins -= it.cost;
        state.owned.push(it.id);
        saveState();
        if (world) world.applyOwnedUpgrades(state.owned);
        refreshUI();
        renderShop();
        closeModals();
        triggerCelebration(tr("3D UNLOCKED!", "চালু হলো!"));
      };
    });
  }

  function renderStats() {
    document.getElementById("stats-heading").textContent = tr("🏆 CEO Habit Progress", "🏆 সিইও অভ্যাসের অগ্রগতি");
    document.getElementById("week-lbl").textContent = tr("Last 7 Days", "গত ৭ দিন");
    const totalApproved = Object.values(state.completedCounts).reduce((a, b) => a + b, 0);
    document.getElementById("st-done").textContent = totalApproved;
    document.getElementById("st-streak").textContent = state.streak;
    document.getElementById("st-coins").textContent = state.totalEarned;

    let cells = "";
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const hit = (state.weekHistory[iso] || 0) > 0;
      cells += `<div class="day-cell ${hit ? "hit" : ""}"><div>${String(d.getDate()).padStart(2, "0")}</div><div>${hit ? "⭐" : "·"}</div></div>`;
    }
    document.getElementById("week-strip").innerHTML = cells;

    document.getElementById("pillar-bars").innerHTML = DATA.pillars.map((p) => {
      const ids = DATA.missions.filter((m) => m.pillar === p.key).map((m) => m.id);
      const done = ids.filter((id) => (state.completedCounts[id] || 0) > 0).length;
      const pct = Math.min(100, Math.round((done / Math.max(1, ids.length)) * 100));
      return `<div class="bar-wrap"><div class="bar-top"><span>${p.icon} ${tr(p.name_en, p.name_bn)}</span><span>${done}/${ids.length}</span></div><div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${p.color};"></div></div></div>`;
    }).join("");
  }

  // Parent Control Center
  function approveEntry(entry) {
    state.coins += entry.coins;
    state.totalEarned += entry.coins;
    state.completedCounts[entry.id] = (state.completedCounts[entry.id] || 0) + 1;
    const today = todayISO();
    state.weekHistory[today] = (state.weekHistory[today] || 0) + 1;
    if (state.lastApproveDate !== today) {
      state.streak = state.lastApproveDate ? state.streak + 1 : Math.max(1, state.streak);
      state.lastApproveDate = today;
    }
    state.pending = state.pending.filter((p) => p.uid !== entry.uid);
    saveState();
    refreshUI();
    renderParentApprovals();
    closeModals();
    triggerCelebration(tr(`APPROVED! +${entry.coins}`, `সফল! +${entry.coins}`));
    speak(tr(`Stamp it! Mission approved! You earned ${entry.coins} CEO coins!`, `সিল মেরে দাও! মিশন সফল! তুমি ${entry.coins} টি সিইও কয়েন জিতেছো!`));
  }

  function renderParentApprovals() {
    const pl = document.getElementById("pending-list");
    if (state.pending.length === 0) {
      pl.innerHTML = `<p style="font-size:13px;color:var(--muted);margin:4px 0 8px;">${I18N[state.lang].noPending}</p>`;
      return;
    }
    pl.innerHTML = state.pending.map((p) => `
      <div class="pending-card">
        <div>
          <div style="font-weight:900;font-size:13px;">${state.lang === "bn" ? p.title_bn : p.title_en}</div>
          <div style="font-size:11px;font-weight:800;color:#b45309;">LV ${p.level} • +🪙 ${p.coins}</div>
        </div>
        <button class="btn-success" style="padding:7px 11px;font-size:12px;" data-approve="${p.uid}">${tr("Stamp ✅", "সিল ✅")}</button>
      </div>
    `).join("");
    pl.querySelectorAll("[data-approve]").forEach((b) => {
      b.onclick = () => {
        const entry = state.pending.find((x) => String(x.uid) === b.dataset.approve);
        if (entry) approveEntry(entry);
      };
    });
  }

  function renderParentForm() {
    document.getElementById("f-pillar").innerHTML = DATA.pillars.map((p) => `<option value="${p.key}">${p.icon} ${p.name_en} (${p.name_bn})</option>`).join("");
    document.getElementById("custom-cnt").textContent = state.customMissions.length;
    const cl = document.getElementById("custom-list");
    if (state.customMissions.length === 0) {
      cl.innerHTML = `<p style="font-size:12px;color:var(--muted);margin:0;">${tr("No custom 3D activities added yet.", "এখনও কোনো পারিবারিক কাজ যোগ করা হয়নি।")}</p>`;
      return;
    }
    cl.innerHTML = state.customMissions.map((m) => `
      <div class="mission-row">
        <div>
          <div style="font-weight:900;font-size:12px;">${m.icon || "⭐"} ${m.en.title} / ${m.bn.title}</div>
          <div style="font-size:10px;color:var(--muted);">📍 ${(m.scene3d && m.scene3d.zone) || "playroom"} • ${(m.scene3d && m.scene3d.interaction) || "deliver"} • +${m.level_1_coins}🪙</div>
        </div>
        <button class="btn-danger" style="padding:5px 9px;font-size:11px;" data-del-custom="${m.id}">✕</button>
      </div>
    `).join("");
    cl.querySelectorAll("[data-del-custom]").forEach((b) => {
      b.onclick = () => {
        state.customMissions = state.customMissions.filter((x) => x.id !== b.dataset.delCustom);
        if (state.activeId === b.dataset.delCustom) state.activeId = "MIS_001";
        saveState();
        if (world) world.loadMission(getMission(state.activeId));
        refreshUI();
        renderParentForm();
      };
    });
  }

  document.querySelectorAll(".ptab-btn").forEach((btn) => {
    btn.onclick = () => {
      playSfx("btn_pop");
      document.querySelectorAll(".ptab-btn").forEach((x) => x.classList.remove("active"));
      btn.classList.add("active");
      const tab = btn.dataset.ptab;
      document.getElementById("pview-approvals").style.display = tab === "approvals" ? "block" : "none";
      document.getElementById("pview-form").style.display = tab === "form" ? "block" : "none";
      document.getElementById("pview-settings").style.display = tab === "settings" ? "block" : "none";
      if (tab === "approvals") renderParentApprovals();
      if (tab === "form") renderParentForm();
    };
  });

  document.getElementById("btn-save-activity").onclick = () => {
    const titleEn = document.getElementById("f-title-en").value.trim();
    if (!titleEn) { playSfx("try_again"); alert("Please enter an English Activity Title."); return; }
    const titleBn = document.getElementById("f-title-bn").value.trim() || titleEn;
    const pillarKey = document.getElementById("f-pillar").value;
    const pObj = DATA.pillars.find((p) => p.key === pillarKey) || DATA.pillars[0];
    const zone = document.getElementById("f-zone").value || "playroom";
    const interaction = document.getElementById("f-interaction").value || "laundry_hang";
    const npc = document.getElementById("f-npc").value || "none";
    const descEn = document.getElementById("f-desc-en").value.trim() || titleEn;
    const descBn = document.getElementById("f-desc-bn").value.trim() || `বস, আজকের পারিবারিক মিশন: ${titleBn}`;
    const hintEn = document.getElementById("f-hint-en").value.trim() || "Follow the golden arrow in Baby CEO City!";
    const hintBn = document.getElementById("f-hint-bn").value.trim() || "সোনালী তীর দেখে কাজটি শেষ করো!";
    const c1 = Math.max(5, Number(document.getElementById("f-c1").value) || 15);
    const c2 = Math.max(10, Number(document.getElementById("f-c2").value) || 30);

    const cid = `CUS_${String(state.customMissions.length + 1).padStart(3, "0")}`;
    const customM = {
      id: cid, num: 500 + state.customMissions.length + 1,
      pillar: pillarKey, pillar_en: pObj.name_en, pillar_bn: pObj.name_bn,
      color: pObj.color, icon: pObj.icon, minigame: interaction === "sort" ? "sorting" : interaction,
      level_1_coins: c1, level_2_coins: c2,
      scene3d: { zone, interaction, props: ["backpack", "cup_blue", "apple"], target: "ceo_desk", npc, role_hat: "none", count: 3 },
      en: { title: titleEn, description: descEn, voice_instruction: `Family Mission! ${descEn}`, voice_hint: hintEn, level_2_twist: "Complete it with zero reminders!", audio_file: "", hint_audio_file: "" },
      bn: { title: titleBn, description: descBn, voice_instruction: descBn, voice_hint: hintBn, level_2_twist: "লেভেল ২ চ্যালেঞ্জ: কেউ বলার আগেই নিজে শেষ করো!", audio_file: "", hint_audio_file: "" },
    };
    state.customMissions.unshift(customM);
    state.activeId = cid;
    state.activeLevel = 1;
    saveState();
    if (world) { world.loadMission(customM); world.teleportToZone(zone); }
    refreshUI();
    ["f-title-en", "f-title-bn", "f-desc-en", "f-desc-bn", "f-hint-en", "f-hint-bn"].forEach((id) => { document.getElementById(id).value = ""; });
    playSfx("correct_chime");
    renderParentForm();
    closeModals();
    document.getElementById("btn-listen").click();
  };

  // ---------------------------------------------------------
  // Wire All Buttons & Quick Travel
  // ---------------------------------------------------------
  function closeModals() {
    document.querySelectorAll(".modal").forEach((m) => m.classList.remove("open"));
  }
  document.querySelectorAll("[data-close]").forEach((b) => { b.onclick = () => { playSfx("btn_pop"); closeModals(); }; });

  document.getElementById("btn-action").onclick = () => { if (world) world.triggerContextAction(); };
  document.getElementById("nav-cam").onclick = () => { playSfx("btn_pop"); if (world) world.resetCamera(); };
  document.getElementById("nav-missions").onclick = () => { playSfx("btn_pop"); deckLevel = state.activeLevel; renderMissionDeck(); document.getElementById("modal-missions").classList.add("open"); };
  document.getElementById("nav-game").onclick = () => { playSfx("btn_pop"); openMiniGame(getMission(state.activeId)); };
  document.getElementById("nav-shop").onclick = () => { playSfx("btn_pop"); renderShop(); document.getElementById("modal-shop").classList.add("open"); };
  document.getElementById("nav-stats").onclick = () => { playSfx("btn_pop"); renderStats(); document.getElementById("modal-stats").classList.add("open"); };

  document.querySelectorAll("[data-jump]").forEach((b) => {
    b.onclick = () => {
      playSfx("btn_pop");
      if (!world) return;
      const dest = b.dataset.jump;
      if (dest === "car") world.teleportToCar();
      else world.teleportToZone(dest);
    };
  });

  document.getElementById("btn-goto").onclick = () => {
    playSfx("btn_pop");
    const m = getMission(state.activeId);
    if (world && m && m.scene3d && m.scene3d.zone) {
      world.teleportToZone(m.scene3d.zone);
    }
  };

  document.getElementById("btn-en").onclick = () => { playSfx("btn_pop"); state.lang = "en"; saveState(); refreshUI(); speak("English voice active!", "en"); };
  document.getElementById("btn-bn").onclick = () => { playSfx("btn_pop"); state.lang = "bn"; saveState(); refreshUI(); speak("বাংলা ভয়েস চালু হয়েছে, বস!", "bn"); };
  document.getElementById("btn-sound").onclick = () => { state.soundEnabled = !state.soundEnabled; if (!state.soundEnabled) stopVoice(); saveState(); refreshUI(); };
  document.getElementById("btn-night").onclick = () => {
    playSfx("btn_pop");
    state.nightMode = !state.nightMode;
    saveState();
    if (world) world.setNightMode(state.nightMode);
    refreshUI();
    speak(state.nightMode ? I18N[state.lang].nightOn : I18N[state.lang].nightOff);
  };

  document.getElementById("btn-lv").onclick = () => { playSfx("btn_pop"); state.activeLevel = state.activeLevel === 1 ? 2 : 1; saveState(); refreshUI(); };
  document.getElementById("btn-next").onclick = () => {
    playSfx("btn_pop");
    const list = allMissions();
    const idx = list.findIndex((m) => m.id === state.activeId);
    state.activeId = list[(idx + 1) % list.length].id;
    saveState();
    if (world) world.loadMission(getMission(state.activeId));
    refreshUI();
  };

  document.getElementById("btn-listen").onclick = () => {
    const m = getMission(state.activeId);
    const lp = m[state.lang] || m.en;
    const txt = state.activeLevel === 2 ? `${lp.voice_instruction} ${lp.level_2_twist}` : lp.voice_instruction;
    const mp3 = state.activeLevel === 1 ? lp.audio_file : "";
    if (world) world.jumpAndWave();
    speak(txt, state.lang, mp3);
  };

  document.getElementById("btn-hint").onclick = () => {
    playSfx("btn_pop");
    const m = getMission(state.activeId);
    const lp = m[state.lang] || m.en;
    speak(lp.voice_hint, state.lang, lp.hint_audio_file);
  };

  document.getElementById("btn-done").onclick = () => {
    const m = getMission(state.activeId);
    const coins = state.activeLevel === 2 ? m.level_2_coins : m.level_1_coins;
    state.pending.unshift({ uid: Date.now() + Math.floor(Math.random() * 999), id: m.id, level: state.activeLevel, title_en: m.en.title, title_bn: m.bn.title, coins });
    saveState();
    refreshUI();
    playSfx("correct_chime");
    speak(I18N[state.lang].sentParent);
  };

  document.getElementById("btn-parent").onclick = () => {
    playSfx("btn_pop");
    document.getElementById("pin-input").value = "";
    document.getElementById("pin-err").textContent = "";
    document.getElementById("modal-pin").classList.add("open");
  };

  document.getElementById("btn-pin-ok").onclick = () => {
    if (document.getElementById("pin-input").value === state.pin) {
      playSfx("btn_pop");
      document.getElementById("modal-pin").classList.remove("open");
      renderParentApprovals();
      renderParentForm();
      document.getElementById("modal-parent").classList.add("open");
    } else {
      playSfx("try_again");
      document.getElementById("pin-err").textContent = tr("Wrong PIN. Default is 1234.", "ভুল পিন! ডিফল্ট পিন হলো 1234।");
    }
  };

  document.getElementById("btn-quick-approve").onclick = () => {
    const m = getMission(state.activeId);
    const coins = state.activeLevel === 2 ? m.level_2_coins : m.level_1_coins;
    approveEntry({ uid: Date.now(), id: m.id, level: state.activeLevel, title_en: m.en.title, title_bn: m.bn.title, coins });
  };
  document.getElementById("btn-bonus-20").onclick = () => { state.coins += 20; state.totalEarned += 20; saveState(); refreshUI(); closeModals(); triggerCelebration("+20🪙"); };
  document.getElementById("btn-change-pin").onclick = () => {
    const np = prompt(tr("Enter new 4-digit Parent PIN:", "নতুন ৪ সংখ্যার পিন লিখুন:"), state.pin);
    if (np && /^\d{4}$/.test(np)) { state.pin = np; saveState(); alert(tr("PIN updated!", "পিন পরিবর্তন হয়েছে!")); }
  };
  document.getElementById("btn-export-json").onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `baby-ceo-city-3d-backup-${todayISO()}.json`; a.click();
    URL.revokeObjectURL(url);
  };
  document.getElementById("btn-reset-data").onclick = () => {
    if (confirm(tr("Reset coins, unlocked upgrades, and 3D room designs?", "সব কয়েন, উপহার ও থ্রিডি রুম ডিজাইন রিসেট করবেন?"))) {
      state = defaultState(); saveState();
      if (world) { world.applyOwnedUpgrades([]); world.loadDesignLayout(state.designLayout); }
      refreshUI(); closeModals();
    }
  };

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

  refreshUI();
  init3DWorld();
  setTimeout(() => showBubble(I18N[state.lang].welcome, 6000), 900);
})();
