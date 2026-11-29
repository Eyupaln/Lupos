// ============================================================
//  Lupo · uygulama çekirdeği
//  - durum (XP, seri, kalp) + localStorage
//  - maskot duygu makinesi
//  - ana sayfa / quiz / laboratuvar yönlendirmesi
// ============================================================

const CFG = {
  dayGoal: 60,        // günlük XP hedefi
  heartsMax: 5,
  idleSleepMs: 45000, // bu süre dokunulmazsa Lupo uyur
};

const KEY = "Lupo.os.v1";

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function dayDiff(a, b) {
  if (!a || !b) return 99;
  return Math.round((new Date(b) - new Date(a)) / 86400000);
}

function defaults() {
  return {
    xp: 0,
    streak: 0,
    lastDay: null,
    dayKey: todayKey(),
    dayXp: 0,
    hearts: CFG.heartsMax,
    heartsDay: todayKey(),
    name: "",       // kullanıcının adı (ilk açılışta sorulur)
    done: {},       // ders id -> true
    doneAt: {},     // ders id -> tamamlanma tarihi (günlük hedef listesi için)
    badges: [],
    freeMode: false, // sunum / serbest mod: tüm dersleri açar
    muted: false,
    dailyGoals: ["lesson", "quiz", "lab"],
    dailyGoalIndex: 0,
    dailyGoalPending: null,
    dailyGoalsKey: todayKey(),
    greetDay: null,   // maskot balonu günde yalnızca bir kez açılır
    stats: { correct: 0, wrong: 0, runs: 0, faults: 0, deadlocks: 0 },
  };
}

let S = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return Object.assign(defaults(), JSON.parse(raw));
  } catch (e) { /* bozuk kayıt */ }
  return defaults();
})();

// gün değişince hedef ve kalpler tazelenir
(function rollover() {
  const t = todayKey();
  if (S.dayKey !== t) { S.dayKey = t; S.dayXp = 0; }
  if (S.heartsDay !== t) { S.heartsDay = t; S.hearts = CFG.heartsMax; }
  if (S.dailyGoalsKey !== t) {
    S.dailyGoalsKey = t;
    S.dailyGoalIndex = 0;
    S.dailyGoalPending = null;
  }
})();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
}

// ------------------------------------------------------------
//  KÜÇÜK YARDIMCILAR & SES EFEKTLERİ (SFX)
// ------------------------------------------------------------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const SFX = (() => {
  // Her ses için aday dosyalar: .wav ya da .mp3 olarak bırakman yeterli.
  // Dosya yoksa uygulama sessizce devam eder (hata vermez).
  const FILES = {
    click:   [["assets/sfx/click.wav"], 0.35],
    select:  [["assets/sfx/select.wav"], 0.45],
    open:    [["assets/sfx/open.wav"], 0.45],
    back:    [["assets/sfx/back.wav"], 0.4],
    step:    [["assets/sfx/step.wav"], 0.25],
    correct: [["assets/sfx/correct.wav"], 0.55],
    error:   [["assets/sfx/error.wav"], 0.5],
    boost:   [["assets/sfx/boost.wav"], 0.55],
    win:     [["assets/sfx/win.wav"], 0.6],
    // ---- yeni eklenen sesler (assets/sfx içine atınca otomatik çalışır) ----
    coin:    [["assets/sfx/coin.wav", "assets/sfx/coin.mp3"], 0.38],
    levelup: [["assets/sfx/levelup.wav", "assets/sfx/levelup.mp3"], 0.55],
    unlock:  [["assets/sfx/unlock.wav", "assets/sfx/unlock.mp3"], 0.5],
    heart:   [["assets/sfx/heart.wav", "assets/sfx/heart.mp3"], 0.42],
    swoosh:  [["assets/sfx/swoosh.wav", "assets/sfx/swoosh.mp3"], 0.2],
    toggle:  [["assets/sfx/toggle.wav", "assets/sfx/toggle.mp3"], 0.35],
  };
  const PRELOAD = ["click", "select", "open", "back", "step", "correct", "error", "boost", "win"];
  const cache = {};
  const missing = new Set();
  const lastAt = {};

  function build(name) {
    const [files] = FILES[name];
    const a = new Audio();
    a.preload = "auto";
    let i = 0;
    const tryNext = () => {
      if (i >= files.length) { missing.add(name); return; }
      a.src = files[i++];
      a.load();
    };
    a.addEventListener("error", tryNext);
    tryNext();
    cache[name] = a;
    return a;
  }

  function get(name) {
    if (!FILES[name]) return null;
    if (!cache[name]) build(name);
    return cache[name];
  }

  // yalnızca mevcut sesleri önceden yükle; yeni dosyalar ilk kullanımda denenir
  PRELOAD.forEach(get);

  return {
    play(name, vol) {
      if (S.muted || !FILES[name] || missing.has(name)) return;
      const now = performance.now();
      if (lastAt[name] && now - lastAt[name] < 65) return;
      lastAt[name] = now;
      try {
        const base = get(name);
        if (!base || !base.src) return;
        const node = base.cloneNode();
        node.volume = vol != null ? vol : FILES[name][1];
        node.play().catch(() => {});
      } catch (e) {}
    },
    has(name) { return !!FILES[name] && !missing.has(name); },
  };
})();
window.SFX = SFX;

// Genel buton tıklama sesi (özel sesli aksiyonlar hariç)
document.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn || btn.disabled) return;
  if (btn.id === "btnSound" || btn.classList.contains("opt") || btn.id === "btnCheck" || btn.id === "btnNext") return;
  if (btn.classList.contains("iconbtn")) { SFX.play("back"); return; }
  if (btn.classList.contains("chip")) { SFX.play("select"); return; }
  if (btn.classList.contains("lesson") || btn.classList.contains("btn")) SFX.play("click");
}, true);

document.addEventListener("click", (e) => {
  const btn = e.target.closest("#lClose, #qClose, #screen-lab #back");
  if (!btn) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const destination = btn.closest("#screen-lab") ? "home" : _unitId ? "unit" : "home";
  showExitConfirmation(destination);
}, true);

// ------------------------------------------------------------
//  MASKOT
// ------------------------------------------------------------
const Mascot = {
  el: document.getElementById("mascot"),
  img: document.getElementById("mascotImg"),
  bub: document.getElementById("mascotBubble"),
  timer: null,
  bubTimer: null,
  cur: "idle",

  set(state, text, ms = 2800) {
    this.el.dataset.state = state;
    this.img.src = `assets/poses/${state}.webp`;
    // animasyonu yeniden başlat
    this.img.style.animation = "none";
    void this.img.offsetWidth;
    this.img.style.animation = "";
    this.cur = state;
    if (text) this.say(text, ms);
    clearTimeout(this.timer);
    if (state !== "idle" && state !== "sleeping" && state !== "sad") {
      this.timer = setTimeout(() => this.set("idle"), ms + 600);
    }
    this.wake();
  },

  say(text, ms = 4200) {
    this.bub.textContent = text;
    this.bub.classList.remove("show");
    void this.bub.offsetWidth;
    this.bub.classList.add("show");
    clearTimeout(this.bubTimer);
    this.bubTimer = setTimeout(() => this.bub.classList.remove("show"), ms);
  },

  sleep() {
    this.set("sleeping", pick("sleepy"), 6000);
  },

  wake() {
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => this.sleep(), CFG.idleSleepMs);
  },
};
Mascot.wake();

// Maskot etkileşimi: dokununca konuşur/uyanır, − ile küçültülebilir
$("#mascotImg").addEventListener("click", () => {
  if (Mascot.el.classList.contains("mini")) {
    Mascot.el.classList.remove("mini");
    Mascot.set("happy", pick("wake"), 3200);
    return;
  }
  if (Mascot.cur === "sleeping") Mascot.set("happy", pick("wake"), 3600);
  else Mascot.set("happy", pick("tip"), 3800);
});
$("#mascotMin").addEventListener("click", (e) => {
  e.stopPropagation();
  const mini = Mascot.el.classList.toggle("mini");
  $("#mascotMin").textContent = mini ? "+" : "−";
  $("#mascotMin").title = mini ? "Lupo'ı büyüt" : "Lupo'ı küçült";
  if (mini) Mascot.bub.classList.remove("show");
});

// Lupo'ın söyleyecekleri: her durum için birkaç seçenek
const SAY = {
  greet: ["Selam! Ben Lupo. Birlikte işletim sistemini çözeceğiz. Önce bir rehber kartına göz atalım mı? 🐺",
          "Hoş geldin! Küçük adımlarla ilerleyeceğiz. Sıradaki dersi senin için hazırladım."],
  back: ["Tekrar hoş geldin! Kaldığımız yerden devam edelim.", "Seni bekliyordum! Sıradaki ders hazır."],
  learnStart: ["Önce anlayalım, sonra pratik yaparız. Kartları sırayla oku.", "Acele yok. Her kartta bir fikir var."],
  learnMid: ["Güzel gidiyorsun, bir sonraki kart seni bekliyor.", "Günlük hayattan benzetme kısmını atlama, işe yarar!", "Bu kısım sınavlarda sık çıkar."],
  learnEnd: ["Rehber tamam! Şimdi bilgini quizle sınayalım.", "Bütün kartları gördün. Sıra pratikte."],
  quizStart: ["Hazırsan başlıyoruz. Cevap bilmesen de sorun yok, açıklamayı okuyunca öğrenirsin.", "Quiz zamanı! Kartlarda okuduklarını hatırla."],
  right: ["Doğru! Mantığı yakalamışsın.", "Aynen öyle, devam!", "Bunu biliyorsun!", "Tam isabet 🎯"],
  wrong: ["Yanlış oldu ama açıklama altta, birlikte bakalım.", "Olur böyle, asıl öğrenme hatadan gelir.", "Neredeyse! Altta nedenini yazdım."],
  noHearts: ["Kalpler bitti ama öğrenmeye devam edebilirsin. Yarın yenilenir.", "Kalp kalmadı. Rehber kartlarına dönüp tekrar edelim mi?"],
  win: ["Harika iş çıkardın! 🎉", "Süpersin, bu konu artık sende.", "Çok iyi! Sıradaki derse hazırız."],
  ok: ["İyi bir tur oldu. Hatalı sorulara bir daha bakarsan tam olur.", "Fena değil, bir tekrar daha iyi olur."],
  low: ["Sorun değil. Rehber kartlarına dönüp tekrar deneyelim, bu sefer olur.", "İlk seferde herkes zorlanır. Tekrar edelim."],
  labStart: ["Laboratuvara hoş geldin! Üstteki 💡 Kılavuz düğmesi nasıl kullanacağını anlatır.", "Deney zamanı. Parametreleri değiştir ve ne olduğunu izle."],
  sleepy: ["Biraz dinleneyim… dokununca uyanırım."],
  wake: ["Uyandım! Nerede kalmıştık?", "Hazırım, devam edelim 🐺"],
  tip: ["İpucu: Her laboratuvarda parametreleri değiştirip canlı animasyonu izle!", "Lupo burada, bir sorun olursa 💡 Kılavuz butonuna tıkla.", "Sıradaki adımı görmek için Adım Adım modunu deneyebilirsin 🐺"],
};
const pick = (k) => { const a = SAY[k]; return a[Math.floor(Math.random() * a.length)]; };

function toast(msg) {
  let t = $("#toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove("show"), 2200);
}

function esc(v) {
  return String(v == null ? "" : v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function drawStats() {
  [["#statStreak", S.streak], ["#statXp", S.xp], ["#statHearts", S.hearts]].forEach(([sel, v]) => {
    const el = $(sel), b = $("b", el);
    if (b.textContent !== String(v)) {
      b.textContent = v;
      el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump");
    }
  });
}

// konfeti
function confetti(n = 34) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cols = ["#58cc02", "#1cb0f6", "#ce82ff", "#ff9600", "#ffc800", "#ff4b4b"];
  const box = document.createElement("div");
  box.className = "confetti";
  for (let i = 0; i < n; i++) {
    const s = document.createElement("i");
    s.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % 6]};--dx:${(Math.random() - .5) * 160}px;--r:${Math.random() * 720}deg;animation-delay:${Math.random() * .3}s;animation-duration:${1.2 + Math.random() * .9}s`;
    box.appendChild(s);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 2600);
}

// sayıyı 0'dan hedefe say
function countUp(el, to, ms = 700) {
  if (!to || matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = to; return; }
  const t0 = performance.now();
  (function f(t) {
    const p = Math.min(1, (t - t0) / ms);
    el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(f);
  })(t0);
}

// ------------------------------------------------------------
//  XP / GÜN / SERİ
// ------------------------------------------------------------
function addXp(n) {
  S.xp += n;
  const t = todayKey();
  if (S.dayKey !== t) { S.dayKey = t; S.dayXp = 0; }
  S.dayXp += n;
  save();
  drawStats();
  checkDailyGoals();
  if (n > 0) SFX.play("coin", 0.32);
}

function touchDay() {
  const t = todayKey();
  if (S.lastDay === t) return;
  S.streak = dayDiff(S.lastDay, t) === 1 ? S.streak + 1 : 1;
  S.lastDay = t;
  save();
  drawStats();
  if (S.streak > 1) setTimeout(() => Mascot.set("excited", `${S.streak} günlük seri! 🔥`), 800);
}

const DAILY_GOALS = {
  lesson: { title: "1 ders tamamla", short: "Bir ders", xp: 15 },
  quiz: { title: "1 quiz tamamla", short: "Bir quiz", xp: 20 },
  lab: { title: "1 laboratuvar tamamla", short: "Bir laboratuvar", xp: 30 },
  xp: { title: "30 XP kazan", short: "30 XP", xp: 30 },
};

function dailyGoalProgress(goal) {
  const t = todayKey();
  if (goal === "xp") return Math.min(S.dayXp, 30);
  if (goal === "lesson") return ALL_LESSONS.filter((l) => S.done[l.id] && (S.doneAt || {})[l.id] === t).length;
  if (goal === "quiz") return ALL_LESSONS.filter((l) => l.kind === "quiz" && S.done[l.id] && (S.doneAt || {})[l.id] === t).length;
  if (goal === "lab") return ALL_LESSONS.filter((l) => l.kind === "lab" && S.done[l.id] && (S.doneAt || {})[l.id] === t).length;
  return 0;
}

function dailyGoalThreshold(goal) {
  return goal === "xp" ? 30 : 1;
}

function dailyGoalsOverallPct() {
  const goals = Array.isArray(S.dailyGoals) ? S.dailyGoals : [];
  if (!goals.length) return 0;
  if (S.dailyGoalIndex >= goals.length) return 1;

  let totalProgress = S.dailyGoalIndex;
  const activeGoal = goals[S.dailyGoalIndex];
  if (activeGoal) {
    totalProgress += Math.min(1, dailyGoalProgress(activeGoal) / dailyGoalThreshold(activeGoal));
  }
  return Math.min(1, totalProgress / goals.length);
}

function checkDailyGoals() {
  const goals = Array.isArray(S.dailyGoals) ? S.dailyGoals : [];
  if (!goals.length) return;
  if (S.dailyGoalIndex >= goals.length) return;
  const goal = goals[S.dailyGoalIndex];
  if (S.dailyGoalPending === S.dailyGoalIndex) return;
  if (dailyGoalProgress(goal) >= dailyGoalThreshold(goal)) {
    S.dailyGoalPending = S.dailyGoalIndex;
    save();
  }
}

function completeLesson(lesson) {
  const first = !S.done[lesson.id];
  S.done[lesson.id] = true;
  S.doneAt = S.doneAt || {};
  S.doneAt[lesson.id] = todayKey();
  if (first) markUnlock(lesson);
  touchDay();
  if (first) addXp(lesson.xp);
  save();
  renderHome();
  showResult(lesson, first);
}

function badge(id, title) {
  if (S.badges.includes(id)) return;
  S.badges.push(id);
  save();
  SFX.play("boost");
  toast("🏅 Başarım: " + title);
  Mascot.set("excited", "Yeni rozet: " + title);
}

// ------------------------------------------------------------
//  EKRAN YÖNETİMİ
// ------------------------------------------------------------
let _labCleanup = null;
let _introTimer = null;
let _curScreen = "home";
let _loaderTimer = null;

function showAppLoader(ms = 260) {
  const loader = $("#appLoader");
  if (!loader) return;
  clearTimeout(_loaderTimer);
  loader.classList.remove("hidden");
  loader.classList.add("visible");
  _loaderTimer = setTimeout(() => {
    loader.classList.remove("visible");
  }, ms);
}

function go(screen) {
  if (screen !== _curScreen) {
    SFX.play("swoosh", 0.18);
    showAppLoader();
    _curScreen = screen;
  }
  clearTimeout(_introTimer);
  _introTimer = null;
  if (screen !== "lab" && typeof _labCleanup === "function") {
    try { _labCleanup(); } catch (e) {}
    _labCleanup = null;
  }
  // ekran değişirken önceki laboratuvarın kılavuz/onay penceresi açık kalmasın
  const staleOverlay = $("#overlay");
  if (staleOverlay && !staleOverlay.classList.contains("hidden")) closeOverlay();
  if (!["unit", "learn", "quiz", "lab"].includes(screen)) {
    delete document.body.dataset.unitTheme;
  }
  document.body.dataset.screen = screen;
  $$(".screen").forEach((s) => s.classList.remove("active"));
  $(`#screen-${screen}`).classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (screen === "home") renderHome();
  else if (screen === "unit") renderUnit();
}

// ------------------------------------------------------------
//  KİLİT: dersler sırayla açılır (Serbest Mod ile tümü açılabilir)
// ------------------------------------------------------------
let JU = null; // az önce kilidi açılan ders

function isLocked(id) {
  if (S.freeMode) return false;
  const i = ALL_LESSONS.findIndex((l) => l.id === id);
  if (i <= 0 || S.done[id]) return false;
  return !S.done[ALL_LESSONS[i - 1].id];
}
function lockedMsg(id) {
  const i = ALL_LESSONS.findIndex((l) => l.id === id);
  return `Önce “${ALL_LESSONS[i - 1].title}” dersini bitirmen lazım (veya Serbest Mod'u aç).`;
}
function markUnlock(lesson) {
  const i = ALL_LESSONS.findIndex((l) => l.id === lesson.id);
  const nx = ALL_LESSONS[i + 1];
  JU = nx && !S.done[nx.id] ? nx : null;
}

// ------------------------------------------------------------
//  ANA SAYFA — Lupo'nun mağaraya uzanan harita yolu
// ------------------------------------------------------------
const MAP_THEMES = [
  { key: "grass", icon: "🌿", name: "Yeşil Vadi" },
  { key: "desert", icon: "🏜️", name: "Çöl Geçidi" },
  { key: "snow", icon: "❄️", name: "Karlı Zirve" },
];
const MAP_DECOR = {
  grass: [["🌳", 6, 10, 34], ["🌿", 90, 22, 24], ["🌼", 12, 74, 20], ["🦋", 84, 64, 18], ["☀️", 92, 4, 26]],
  desert: [["🌵", 8, 16, 32], ["🏜️", 88, 8, 30], ["🪨", 10, 70, 22], ["☀️", 90, 66, 26], ["🌵", 86, 80, 24]],
  snow: [["❄️", 8, 12, 26], ["🌲", 88, 18, 30], ["⛄", 12, 76, 28], ["❄️", 86, 66, 22], ["🏔️", 90, 4, 28]],
};

function heroMotivation(pct, doneCount, total) {
  if (doneCount >= total) return "Mağaraya ulaştın! Lupo çok mutlu 🎉";
  if (pct >= 1) return "Günlük hedef tamam! Yarın seriyi sürdür 🔥";
  if (pct >= 0.66) return "Neredeyse bitti, son bir gayret! 💪";
  if (pct >= 0.34) return "Yarıladın, böyle devam! 🚀";
  if (pct > 0) return "Güzel başlangıç, devam et! 🐺";
  return "Hadi ilk adımı atalım! 🐺";
}

function drawMapPaths() {
  requestAnimationFrame(() => {
    $$(".map-body").forEach((body) => {
      const svg = $(".map-path", body);
      const nodes = $$(".map-node", body);
      if (!svg || !nodes.length) return;
      const br = body.getBoundingClientRect();
      const pts = nodes.map((n) => {
        const c = $(".node-circle", n) || n;
        const r = c.getBoundingClientRect();
        return { x: r.left + r.width / 2 - br.left, y: r.top + r.height / 2 - br.top };
      });
      const w = Math.max(1, br.width), h = Math.max(1, br.height);
      svg.setAttribute("viewBox", `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`);
      let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const my = (a.y + b.y) / 2;
        d += ` C ${a.x.toFixed(1)} ${my.toFixed(1)}, ${b.x.toFixed(1)} ${my.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      }
      svg.querySelectorAll("path").forEach((p) => p.setAttribute("d", d));

      const wolf = $(".map-wolf", body);
      const nextNode = $(".map-node.next", body);
      if (wolf && nextNode) {
        const c = $(".node-circle", nextNode) || nextNode;
        const r = c.getBoundingClientRect();
        wolf.style.left = (r.left + r.width / 2 - br.left).toFixed(1) + "px";
        wolf.style.top = (r.top - br.top - 4).toFixed(1) + "px";
      }
    });
  });
}

window.addEventListener("resize", () => {
  if (document.body.dataset.screen === "unit") drawMapPaths();
});

// Kullanıcının seçtiği günlük hedefler, sırayla tamamlanır.
function goalChecksHtml() {
  const goals = Array.isArray(S.dailyGoals) ? S.dailyGoals : [];
  if (!goals.length) return `<li><i></i><span>Ayarlardan hedef seç</span></li>`;
  if (S.dailyGoalIndex >= goals.length) {
    return `<li class="on"><i>✓</i><span>Tüm günlük hedefler tamamlandı</span></li>`;
  }
  return goals.map((goal, index) => {
    const done = index < S.dailyGoalIndex;
    const current = index === S.dailyGoalIndex;
    const progress = current ? dailyGoalProgress(goal) : 0;
    const threshold = dailyGoalThreshold(goal);
    const detail = current && threshold > 1 ? ` ${progress}/${threshold}` : "";
    return `<li class="${done ? "on" : current ? "current" : ""}">
      <i>${done ? "✓" : current ? "•" : ""}</i>
      <span>${DAILY_GOALS[goal].title}${detail}</span>
    </li>`;
  }).join("");
}

// Başarımlar: tasarımdaki 4 renkli halka
function achievementsHtml() {
  const doneCount = ALL_LESSONS.filter((l) => S.done[l.id]).length;
  const labDone = ALL_LESSONS.filter((l) => l.kind === "lab" && S.done[l.id]).length;
  const list = [
    { img: "ach-star.svg", label: "XP Yıldızı", need: "100 XP topla", on: S.xp >= 100, cls: "y" },
    { img: "ach-medal.svg", label: "Madalya", need: "3 ders bitir", on: doneCount >= 3, cls: "g" },
    { img: "ach-target.svg", label: "Nişancı", need: "10 doğru cevap ver", on: (S.stats.correct || 0) >= 10, cls: "b" },
    { img: "ach-verified.svg", label: "Onaylı", need: "Bir laboratuvar bitir", on: labDone >= 1, cls: "r" },
  ];
  return list.map((a) => `
    <button class="ach ${a.on ? "on " + a.cls : "off"}" data-label="${a.label}" data-need="${a.need}" data-on="${a.on ? 1 : 0}"
      title="${a.label} · ${a.on ? "kazanıldı" : a.need}" aria-label="${a.label}${a.on ? " kazanıldı" : ""}">
      <img src="assets/figma/${a.img}" alt="">
    </button>`).join("");
}

// Ünite kartları (Lupo'nun Yolu)
function unitCardsHtml() {
  const art = {
    cpu: `<img class="uc-img" src="assets/figma/cpu.svg" alt=""><img class="uc-img uc-clock" src="assets/figma/clock.svg" alt="">`,
    mem: `<img class="uc-img" src="assets/figma/ram.svg" alt="">`,
    conc: `<img class="uc-img" src="assets/figma/lock.png" alt="">`,
  };
  return COURSE.units.map((u, i) => {
    const done = u.lessons.filter((l) => S.done[l.id]).length;
    const pctU = Math.round((done / u.lessons.length) * 100);
    return `
    <button class="unit-card ${done === u.lessons.length ? "done" : ""}" data-unit="${u.id}" aria-label="${u.title}, Ders ${i + 1}, ${done}/${u.lessons.length} tamam">
      <span class="unit-thumb">${art[u.id] || "📘"}</span>
      <b>${u.title}</b>
      <small>Ders ${i + 1} · ${done}/${u.lessons.length}</small>
      <span class="unit-bar" aria-hidden="true"><i style="width:${pctU}%"></i></span>
    </button>`;
  }).join("");
}

function renderHome() {
  const host = $("#screen-home");
  const total = ALL_LESSONS.length;
  const doneCount = ALL_LESSONS.filter((l) => S.done[l.id]).length;
  const pct = dailyGoalsOverallPct();
  const pctTxt = Math.round(pct * 100);
  const allDone = doneCount >= total;
  const name = esc(S.name || "Kaşif");
  const C = 2 * Math.PI * 42;

  host.innerHTML = `
    <header class="home-head">
      <div class="home-hello">
        <h1>Merhaba</h1>
        <p>Bugün ne öğreniyoruz, ${name}?</p>
      </div>
      <button class="home-avatar" id="homeAvatar" title="Profil ve ayarlar" aria-label="Profil ve ayarlar">
        <img src="assets/figma/avatar.svg" alt="">
      </button>
    </header>

    <div class="home-stats">
      <span class="hstat" title="Günlük seri">🔥 <b>${S.streak}</b></span>
      <span class="hstat" title="Toplam XP">⚡ <b>${S.xp}</b></span>
      <span class="hstat" title="Kalp">❤️ <b>${S.hearts}</b></span>
      <button class="hstat hstat-btn" id="homeSound" aria-label="Ses efektlerini aç / kapat" title="Ses">${S.muted ? "🔇" : "🔊"}</button>
    </div>

    <section class="goal-card" aria-label="Günlük hedef">
      <div class="goal-ring">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle class="gr-track" cx="50" cy="50" r="42"></circle>
          <circle class="gr-fill" cx="50" cy="50" r="42" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - pct)).toFixed(1)}"></circle>
        </svg>
        <div class="gr-txt"><b>%${pctTxt}</b></div>
      </div>
      <div class="goal-main">
        <div class="goal-title">
          <span>Günlük Hedef</span>
          <img src="assets/figma/flame.svg" alt="">
        </div>
        <ul class="goal-checks">${goalChecksHtml()}</ul>
      </div>
    </section>

    <section class="home-sec">
      <div class="sec-head"><h2>Başarımlar</h2><i></i></div>
      <div class="ach-row">${achievementsHtml()}</div>
    </section>

    <section class="home-sec">
      <div class="sec-head"><h2>Lupo'nun Yolu</h2><i></i></div>
      <div class="unit-grid">${unitCardsHtml()}</div>
    </section>

    <div class="map-goal ${allDone ? "reached" : ""}">
      <div class="goal-cave" aria-hidden="true">${allDone ? "🏔️" : "🕳️"}</div>
      <div class="goal-copy">
        <small>YOLCULUĞUN SONU</small>
        <b>${allDone ? "Mağaraya ulaştın! 🐺🎉" : "Lupo'nun mağarası"}</b>
        <span>${allDone ? "Tüm üniteler tamamlandı. Lupo artık sıcak mağarasında!" : `Mağaraya ${total - doneCount} adım kaldı. Yolu tamamla, Lupo evine dönsün.`}</span>
      </div>
      <div class="goal-wolf" aria-hidden="true"><img src="assets/poses/${allDone ? "excited" : "idle"}.webp" alt=""></div>
    </div>

    <button class="gear-fab" id="homeGear" aria-label="Ayarlar" title="Ayarlar">
      <img src="assets/figma/gear.svg" alt="">
    </button>
  `;

  $("#homeAvatar").onclick = openSettings;
  $("#homeGear").onclick = openSettings;
  $("#homeSound").onclick = () => {
    S.muted = !S.muted;
    save();
    syncSoundBtn();
    $("#homeSound").textContent = S.muted ? "🔇" : "🔊";
    if (!S.muted) SFX.play("select");
  };
  $$(".unit-card", host).forEach((b) => {
    b.onclick = () => openUnit(b.dataset.unit);
  });
  $$(".ach", host).forEach((b) => {
    b.onclick = () => {
      const on = b.dataset.on === "1";
      toast(on ? `🏅 ${b.dataset.label} kazanıldı!` : `🎯 ${b.dataset.label}: ${b.dataset.need}`);
    };
  });
}

// ------------------------------------------------------------
//  ÜNİTE EKRANI — temalı harita yolu
// ------------------------------------------------------------
let _unitId = null;

function openUnit(id) {
  _unitId = id;
  go("unit");
}

const UNIT_MAPS = {
  cpu: {
    mapBg: "assets/figma/cpu/map-forest.svg",
    nodeRing: "assets/figma/cpu/node.svg",
    sub: "FIFO-SJF-STCF-MLFQ",
    doneText: "Bu ünite tamamlandı ! Sıradaki üniteye geç.",
    slots: [
      { icon: "assets/figma/cpu/icon-book.svg",  side: "right", x: 30,   y: 17.5 },
      { icon: "assets/figma/cpu/icon-quiz.svg",  side: "left",  x: 72,   y: 47   },
      { icon: "assets/figma/cpu/icon-gantt.svg", side: "right", x: 26.5, y: 66.5 },
      { icon: "assets/figma/cpu/icon-mlfq.svg",  side: "left",  x: 78.5, y: 86.5, water: true },
    ],
  },
  mem: {
    mapBg: "assets/figma/mem/map-autumn.svg",
    nodeRing: "assets/figma/mem/node.svg",
    sub: "FIFO-LRU-OPTİMAL-CLOCK",
    doneText: "Bu ünite tamamlandı ! Sonraki üniteye geç.",
    slots: [
      { icon: "assets/figma/mem/icon-learn.svg",  side: "right", x: 40,   y: 12.5 },
      { icon: "assets/figma/cpu/icon-quiz.svg",   side: "left",  x: 70,   y: 39.5 },
      { icon: "assets/figma/mem/icon-lab.svg",    side: "right", x: 25.5, y: 61.5 },
      { icon: "assets/figma/mem/icon-belady.svg", side: "left",  x: 80.5, y: 83.5 },
    ],
  },
  conc: {
    mapBg: "assets/figma/conc/map-winter.svg",
    nodeRing: "assets/figma/conc/node.svg",
    sub: "Mutex · Semaphore · Deadlock",
    doneText: "Tebrikler !! Lupo'yu evine sağ salim bıraktın!",
    slots: [
      { icon: "assets/figma/conc/icon-books.png",   side: "right", x: 39,   y: 12   },
      { icon: "assets/figma/conc/icon-quiz.svg",    side: "left",  x: 69,   y: 36.5 },
      { icon: "assets/figma/conc/icon-phil.svg",    side: "right", x: 24.5, y: 58   },
      { icon: "assets/figma/conc/icon-prodcon.svg", side: "left",  x: 79,   y: 72.5 },
      { icon: "assets/figma/conc/icon-coffman.svg", side: "right", x: 16.5, y: 88.5 },
    ],
  },
};

function renderUnit() {
  const host = $("#screen-unit");
  const u = COURSE.units.find((x) => x.id === _unitId) || COURSE.units[0];
  const ui = COURSE.units.indexOf(u);
  const done = u.lessons.filter((l) => S.done[l.id]).length;
  const next = ALL_LESSONS.find((l) => !S.done[l.id]);
  const allDone = ALL_LESSONS.every((l) => S.done[l.id]);

  const cfg = UNIT_MAPS[u.id];
  if (cfg) {
    document.body.dataset.unitTheme = u.id;
    const unitDone = done === u.lessons.length;
    const nextUnit = COURSE.units[ui + 1];

    const nodesHtml = u.lessons.map((l, li) => {
      const slot = cfg.slots[li] || cfg.slots[cfg.slots.length - 1];
      const ok = !!S.done[l.id];
      const lock = isLocked(l.id);
      const isNext = l.id === (next && next.id) && !allDone;
      const gi = ALL_LESSONS.findIndex((x) => x.id === l.id);
      const prevTitle = gi > 0 ? ALL_LESSONS[gi - 1].title : "";
      const lockReason = lock ? `Önce “${prevTitle}” dersini bitir` : l.title;
      const iconSrc = lock ? "assets/figma/cpu/lock.svg" : slot.icon;

      return `
      <div class="fnode-wrap side-${slot.side}" style="left:${slot.x}%;top:${slot.y}%">
        <button class="fnode ${ok ? "done" : ""} ${lock ? "locked" : ""} ${isNext ? "next" : ""} ${JU && JU.id === l.id ? "unlocked" : ""}"
          data-lesson="${l.id}" ${lock ? `aria-disabled="true" title="${lockReason}"` : `title="${l.title}"`}>
          <img class="fnode-ring" src="${cfg.nodeRing}" alt="" aria-hidden="true">
          <img class="fnode-ico ${lock ? "is-lock" : ""}" src="${iconSrc}" alt="">
          ${isNext ? `<span class="node-ping" aria-hidden="true"></span>` : ""}
        </button>
        <button class="fnode-pill ${slot.water ? "is-water" : ""} ${lock ? "is-locked" : ""}"
          data-lesson="${l.id}" ${lock ? `aria-disabled="true" title="${lockReason}"` : `title="${l.title}"`}>
          <span>${l.title}</span>
        </button>
      </div>`;
    }).join("");

    host.innerHTML = `
      <div class="unit-top unit-top-figma theme-${u.id}">
        <button class="u-back-btn" id="uBack" aria-label="Geri" title="Geri">
          <img src="assets/figma/cpu/arrow.svg" alt="">
        </button>
        <div class="unit-top-copy">
          <small>${u.id === "cpu" ? `Ünite ${ui + 1}` : `ÜNİTE ${ui + 1}`}</small>
          <h2>${u.title}</h2>
          <span>${cfg.sub}</span>
        </div>
        <span class="unit-top-pill figma-pill">${done}/${u.lessons.length}</span>
      </div>

      <section class="forest-map theme-${u.id}" data-unit="${u.id}">
        <img class="forest-bg" src="${cfg.mapBg}" alt="${u.title} haritası">
        <div class="forest-nodes">${nodesHtml}</div>
      </section>

      <div class="unit-banner ${unitDone ? "is-done" : "is-locked"}" ${unitDone ? `id="uNextBanner" role="button" tabindex="0"` : ""}>
        <svg class="banner-jagged" viewBox="0 0 340 54" preserveAspectRatio="none" aria-hidden="true">
          <polygon points="8,8 19,4 31,9 44,3 57,8 71,4 85,9 99,3 114,8 128,4 142,9 156,3 170,8 184,4 198,9 212,3 226,8 240,4 254,9 268,3 282,8 296,4 310,9 324,4 333,9 337,20 333,31 337,43 326,49 313,44 299,50 285,45 271,50 257,44 243,50 229,45 215,50 201,44 187,50 173,45 159,50 145,44 131,50 117,45 103,50 89,44 75,50 61,45 47,50 33,44 19,49 7,43 3,31 7,20"/>
        </svg>
        <span>${unitDone ? cfg.doneText : "Kilitleri açarak bölümü bitir"}</span>
      </div>
    `;

    $("#uBack").onclick = () => go("home");
    if (unitDone) {
      const nb = $("#uNextBanner");
      const goNext = () => (nextUnit ? openUnit(nextUnit.id) : go("home"));
      if (nb) {
        nb.onclick = goNext;
        nb.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goNext(); } };
      }
    }
    $$("[data-lesson]", host).forEach((b) => {
      b.onclick = () => openLesson(b.dataset.lesson);
    });
    return;
  }

  const theme = MAP_THEMES[ui % MAP_THEMES.length];
  const hasNext = next && next.unitId === u.id && !allDone;
  const remaining = ALL_LESSONS.length - ALL_LESSONS.filter((l) => S.done[l.id]).length;

  const rows = u.lessons.map((l, li) => {
    const ok = !!S.done[l.id];
    const isLab = l.kind === "lab";
    const lock = isLocked(l.id);
    const isNext = l.id === (next && next.id) && !allDone;
    const side = li % 2 === 0 ? "left" : "right";
    const tag = isLab ? "LAB" : l.kind === "quiz" ? "QUIZ" : "REHBER";
    const gi = ALL_LESSONS.findIndex((x) => x.id === l.id);
    const prevTitle = gi > 0 ? ALL_LESSONS[gi - 1].title : "";
    const lockReason = lock ? `Önce “${prevTitle}” dersini bitir` : "";

    return `
    <div class="map-row ${side} ${ok ? "is-done" : ""}" data-node-row="${l.id}">
      <button class="map-node ${ok ? "done" : ""} ${lock ? "locked" : ""} ${isNext ? "next" : ""} ${JU && JU.id === l.id ? "unlocked" : ""}"
        data-lesson="${l.id}" ${lock ? `aria-disabled="true" title="${lockReason}"` : `title="${l.title}"`}>
        <span class="node-circle">
          <span class="node-ico">${lock ? "🔒" : l.icon}</span>
          ${isNext ? `<span class="node-ping"></span>` : ""}
          ${ok ? `<span class="node-check" aria-hidden="true">✓</span>` : ""}
        </span>
      </button>
      <div class="map-label">
        <div class="map-label-top">
          <span class="kind-tag ${l.kind}">${tag}</span>
          ${isNext ? `<span class="map-now">ŞİMDİ</span>` : ""}
        </div>
        <b>${l.title}</b>
        <small>${l.desc}</small>
        ${lock ? `<small class="lock-reason">🔒 ${lockReason}</small>` : ""}
        <span class="map-xp ${ok ? "done" : lock ? "locked" : ""}">${lock ? "kilitli" : ok ? "tamamlandı" : "+" + l.xp + " XP"}</span>
      </div>
    </div>`;
  }).join("");

  const decor = (MAP_DECOR[theme.key] || []).map(([e, x, y, s]) =>
    `<span style="left:${x}%;top:${y}%;font-size:${s}px">${e}</span>`).join("");

  host.innerHTML = `
    <div class="unit-top">
      <button class="iconbtn" id="uBack" aria-label="Geri" title="Geri">←</button>
      <div class="unit-top-copy">
        <small>ÜNİTE ${ui + 1} · ${theme.name}</small>
        <h2>${u.title}</h2>
        <span>${u.subtitle}</span>
      </div>
      <span class="unit-top-pill">${done}/${u.lessons.length}</span>
    </div>

    <section class="map-unit theme-${theme.key}" style="--uc:${u.color};--ucd:${u.colorDark}" data-unit="${u.id}">
      <div class="map-body">
        <div class="map-decor" aria-hidden="true">${decor}</div>
        <svg class="map-path" aria-hidden="true" preserveAspectRatio="none">
          <path class="path-under"></path>
          <path class="path-main"></path>
        </svg>
        ${rows}
        ${hasNext ? `<div class="map-wolf" aria-hidden="true"><img src="assets/poses/happy.webp" alt=""></div>` : ""}
      </div>
    </section>

    ${done === u.lessons.length ? `<div class="unit-complete">🎉 Bu ünite tamamlandı! Sıradaki üniteye geçebilirsin.</div>` : ""}

    <div class="map-goal ${allDone ? "reached" : ""}">
      <div class="goal-cave" aria-hidden="true">${allDone ? "🏔️" : "🕳️"}</div>
      <div class="goal-copy">
        <small>YOLCULUĞUN SONU</small>
        <b>${allDone ? "Mağaraya ulaştın! 🐺🎉" : "Lupo'nun mağarası"}</b>
        <span>${allDone ? "Tüm üniteler tamamlandı. Lupo artık sıcak mağarasında!" : `Mağaraya ${remaining} adım kaldı.`}</span>
      </div>
      <div class="goal-wolf" aria-hidden="true"><img src="assets/poses/${allDone ? "excited" : "idle"}.webp" alt=""></div>
    </div>
  `;

  $("#uBack").onclick = () => go("home");
  $$("[data-lesson]", host).forEach((b) => {
    b.onclick = () => openLesson(b.dataset.lesson);
  });
  drawMapPaths();
}

// ------------------------------------------------------------
//  AYARLAR  (Serbest mod · Ses · İlerlemeyi sıfırla)
// ------------------------------------------------------------
const BADGE_TITLES = {
  "kıyaslama": "Algoritma Kıyasçısı",
  "mlfq": "Kuyruk Ustası",
  "tlb": "TLB Kâşifi",
  "deadlock-maker": "Deadlock Yaratıcısı",
  "semafor": "Semafor Ustası",
  "coffman": "Koşul Kırıcı",
};

function closeOverlay() {
  const ov = $("#overlay");
  ov.className = "overlay hidden";
  ov.removeAttribute("role");
  ov.removeAttribute("aria-modal");
  ov.removeAttribute("aria-labelledby");
  ov.removeAttribute("aria-describedby");
  $(".app").inert = false;
}

function showExitConfirmation(destination) {
  const isAz = window.LuposI18n.language === "az";
  const title = isAz ? "Dərsdən çıxmaq istədiyinə əminsən?" : "Dersten çıkmak istediğine emin misin?";
  const message = isAz
    ? "Bu dərsdəki tamamlanmamış irəliləyiş yadda saxlanmayacaq."
    : "Bu dersteki tamamlanmamış ilerleme kaydedilmeyecek.";
  const stay = isAz ? "Dərsdə qal" : "Derste kal";
  const leave = isAz ? "Bəli, çıx" : "Evet, çık";
  const ov = $("#overlay");
  ov.className = "overlay";
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.setAttribute("aria-labelledby", "exitConfirmTitle");
  ov.setAttribute("aria-describedby", "exitConfirmMessage");
  ov.innerHTML = `
    <div class="sheet exit-confirm">
      <img src="assets/poses/thinking.webp" alt="Lupo">
      <h2 id="exitConfirmTitle">${title}</h2>
      <p id="exitConfirmMessage">${message}</p>
      <div class="confirm-actions">
        <button type="button" class="btn ghost" id="exitStay">${stay}</button>
        <button type="button" class="btn danger" id="exitNow">${leave}</button>
      </div>
    </div>`;
  $(".app").inert = true;
  const trigger = document.activeElement;
  const dismiss = () => {
    closeOverlay();
    if (trigger && trigger.isConnected) trigger.focus();
  };
  $("#exitStay").onclick = dismiss;
  $("#exitNow").onclick = () => {
    closeOverlay();
    go(destination);
  };
  ov.onclick = (e) => { if (e.target === ov) dismiss(); };
  $("#exitStay").focus();
}

function languagePickerMarkup(className = "") {
  const language = window.LuposI18n.language;
  return `
    <div class="language-picker ${className}" role="group" aria-label="Dil seçimi">
      <div class="language-picker-copy">
        <b>Dil</b>
        <small>Uygulama dilini seç.</small>
      </div>
      <div class="language-options">
        <button type="button" class="language-option" data-language="tr" aria-pressed="${language === "tr"}">🇹🇷 Türkçe</button>
        <button type="button" class="language-option" data-language="az" aria-pressed="${language === "az"}">🇦🇿 Azərbaycanca</button>
      </div>
    </div>`;
}

function syncLanguagePickers() {
  $$("[data-language]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.language === window.LuposI18n.language));
  });
}

function bindLanguagePickers(root) {
  $$("[data-language]", root).forEach((button) => {
    button.onclick = () => window.LuposI18n.setLanguage(button.dataset.language);
  });
  syncLanguagePickers();
}

document.addEventListener("lupos-language-change", () => {
  syncLanguagePickers();
  if (window.LuposCourse) window.LuposCourse.refresh();
  if (window.LuposLearn) window.LuposLearn.refresh();

  // Tanıtım ekranı açıksa yalnızca metinleri güncelle.
  const onboard = $("#onboard");
  if (onboard && !onboard.classList.contains("hidden")) return;

  const ov = $("#overlay");
  const settingsOpen = ov && !ov.classList.contains("hidden") && !!$(".settings", ov);

  const screen = document.body.dataset.screen;
  if (screen === "unit" && _unitId) renderUnit();
  else if (screen === "home") renderHome();
  else go("home");

  if (settingsOpen) openSettings();
  else if (ov && !ov.classList.contains("hidden")) closeOverlay();
});

function openSettings() {
  const ov = $("#overlay");
  ov.className = "overlay";
  ov.innerHTML = `
    <div class="sheet settings">
      <div class="settings-head">
        <h2>Ayarlar</h2>
        <button class="iconbtn" id="setCloseX" aria-label="Kapat" title="Kapat">✕</button>
      </div>
      <p class="settings-sub">Öğrenme deneyimini kendine göre ayarla.</p>

      <div class="set-row name-row">
        <div>
          <b>Adın</b>
          <small>Ana sayfada seni bu adla selamlarız.</small>
        </div>
      </div>
      <div class="name-edit">
        <input id="setName" type="text" maxlength="20" value="${esc(S.name)}" placeholder="adını yaz…" aria-label="Adın">
        <button class="btn primary" id="setNameSave">Kaydet</button>
      </div>

      ${languagePickerMarkup("settings-language")}

      <div class="daily-goal-picker">
        <div class="daily-goal-head">
          <b>Günlük hedefler</b>
          <small>Hangi sırayla tamamlanacağını seç.</small>
        </div>
        <div class="daily-goal-options" id="dailyGoalOptions">
          ${["lesson","quiz","lab","xp"].map((id) => `
            <button type="button" class="daily-goal-option ${(S.dailyGoals || []).includes(id) ? "selected" : ""}" data-daily-goal="${id}" aria-pressed="${(S.dailyGoals || []).includes(id)}">
              <span>${id === "lesson" ? "📖" : id === "quiz" ? "🧠" : id === "lab" ? "🧪" : "⚡"}</span>
              <b>${DAILY_GOALS[id].title}</b>
            </button>`).join("")}
        </div>
      </div>

      <div class="set-row">
        <div>
          <b>Serbest mod</b>
          <small>Tüm dersler ve laboratuvarlar açık olur. Sunum ve tekrar için idealdir.</small>
        </div>
        <button class="switch ${S.freeMode ? "on" : ""}" id="setFree" role="switch" aria-checked="${S.freeMode}" aria-label="Serbest mod"><i></i></button>
      </div>

      <div class="set-row">
        <div>
          <b>Ses efektleri</b>
          <small>Düğme, doğru cevap ve ödül sesleri.</small>
        </div>
        <button class="switch ${!S.muted ? "on" : ""}" id="setSound" role="switch" aria-checked="${!S.muted}" aria-label="Ses efektleri"><i></i></button>
      </div>

      <div class="set-sep"></div>
      <div class="set-badges">
        <b>Rozetler <span>${S.badges.length}</span></b>
        <div class="chips">
          ${S.badges.length
            ? S.badges.map((b) => `<span class="chip active">🏅 ${BADGE_TITLES[b] || b}</span>`).join("")
            : `<span class="hint">Henüz rozet yok. Laboratuvarları bitirince kazanırsın.</span>`}
        </div>
      </div>

      <div class="set-sep"></div>
      <button class="btn danger wide" id="setReset">İlerlemeyi sıfırla</button>
      <p class="hint" style="text-align:center;margin:8px 0 12px">XP, seri, rozetler ve tamamlanan dersler silinir. Adın korunur.</p>
      <button class="btn ghost wide" id="setClose">Kapat</button>
    </div>`;

  bindLanguagePickers(ov);
  $$("[data-daily-goal]", ov).forEach((button) => {
    button.onclick = () => {
      const id = button.dataset.dailyGoal;
      let goals = Array.isArray(S.dailyGoals) ? [...S.dailyGoals] : [];
      if (goals.includes(id)) {
        goals = goals.filter((item) => item !== id);
      } else if (goals.length < 3) {
        goals.push(id);
      } else {
        toast("En fazla 3 günlük hedef seçebilirsin");
        return;
      }
      S.dailyGoals = goals;
      S.dailyGoalIndex = 0;
      S.dailyGoalPending = null;
      save();
      $$("[data-daily-goal]", ov).forEach((b) => {
        const selected = goals.includes(b.dataset.dailyGoal);
        b.classList.toggle("selected", selected);
        b.setAttribute("aria-pressed", String(selected));
      });
      renderHome();
    };
  });
  $("#setCloseX").onclick = closeOverlay;
  $("#setClose").onclick = closeOverlay;
  const saveName = () => {
    const inp = $("#setName");
    const v = (inp.value || "").trim().slice(0, 20);
    if (!v) {
      inp.focus();
      SFX.play("error");
      toast("Önce adını yaz");
      return;
    }
    S.name = v;
    save();
    SFX.play("select");
    renderHome();
    toast("Adın kaydedildi: " + v);
  };
  $("#setNameSave").onclick = saveName;
  $("#setName").addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); saveName(); }
  });
  $("#setFree").onclick = () => {
    S.freeMode = !S.freeMode;
    save();
    SFX.play("toggle", 0.35);
    const sw = $("#setFree");
    sw.classList.toggle("on", S.freeMode);
    sw.setAttribute("aria-checked", String(S.freeMode));
    renderHome();
    toast(S.freeMode ? "Serbest mod açık: tüm dersler erişilebilir" : "Sıralı mod: dersler adım adım açılır");
    if (S.freeMode) Mascot.set("excited", "Serbest mod açık! İstediğin laboratuvara doğrudan girebilirsin 🔓", 3800);
    else Mascot.set("thinking", "Sıralı mod aktif: dersler adım adım açılır.", 3000);
  };
  $("#setSound").onclick = () => {
    S.muted = !S.muted;
    save();
    syncSoundBtn();
    const sw = $("#setSound");
    sw.classList.toggle("on", !S.muted);
    sw.setAttribute("aria-checked", String(!S.muted));
    if (!S.muted) { SFX.play("toggle", 0.35); SFX.play("select"); }
  };
  $("#setReset").onclick = confirmReset;
  ov.onclick = (e) => { if (e.target === ov) closeOverlay(); };
}

function confirmReset() {
  const ov = $("#overlay");
  ov.className = "overlay";
  ov.innerHTML = `
    <div class="sheet">
      <img src="assets/poses/sad.webp" alt="">
      <h2>Emin misin?</h2>
      <p>Tüm ilerleme, XP, seri ve rozetler silinecek. Bu işlem geri alınamaz.</p>
      <div class="confirm-actions">
        <button class="btn ghost" id="resetCancel">Vazgeç</button>
        <button class="btn danger" id="resetYes">Evet, sıfırla</button>
      </div>
    </div>`;
  $("#resetCancel").onclick = openSettings;
  $("#resetYes").onclick = () => {
    const keepName = S.name;
    S = defaults();
    S.name = keepName;
    save();
    drawStats();
    syncSoundBtn();
    renderHome();
    closeOverlay();
    toast("İlerleme sıfırlandı");
    Mascot.set("idle", "Temiz bir sayfa! Baştan başlayalım 🐺", 3600);
  };
}

// ------------------------------------------------------------
//  DERS AÇMA
// ------------------------------------------------------------
function applyLessonTheme(lesson) {
  const unit = lesson.unitId || COURSE.units.find((u) => u.lessons.some((l) => l.id === lesson.id))?.id;
  if (unit === "mem" || unit === "conc" || unit === "cpu") {
    document.body.dataset.unitTheme = unit;
  }
}

function openLesson(id) {
  const lesson = ALL_LESSONS.find((l) => l.id === id);
  if (!lesson) return;
  if (isLocked(id)) {
    SFX.play("error");
    Mascot.set("confused", lockedMsg(id), 4200);
    toast("🔒 Bu ders henüz kilitli");
    return;
  }
  applyLessonTheme(lesson);
  SFX.play("open");
  if (lesson.kind === "learn") startLearn(lesson);
  else if (lesson.kind === "quiz") startQuiz(lesson);
  else openLab(lesson);
}

// ------------------------------------------------------------
//  ÖĞREN (konu anlatımı kartları)
// ------------------------------------------------------------
let L = null;

function startLearn(lesson) {
  L = { lesson, slides: LEARN[lesson.learn], i: 0, dir: 1 };
  go("learn");
  Mascot.set("thinking", pick("learnStart"), 4200);
  renderLearn();
}

function renderLearn() {
  const host = $("#screen-learn");
  const sl = L.slides[L.i];
  const last = L.i === L.slides.length - 1;
  const pct = ((L.i + 1) / L.slides.length) * 100;

  host.innerHTML = `
    <div class="content learn-content">
    <div class="quiz-head">
      <button class="iconbtn" id="lClose" title="Çık" aria-label="Çık">✕</button>
      <div class="progress"><i style="width:${pct}%"></i></div>
      <div class="hearts" style="color:var(--blue)">${L.i + 1}/${L.slides.length}</div>
    </div>
    <article class="learn-card ${L.dir > 0 ? "from-r" : "from-l"}">
      <div class="learn-emoji">${sl.e}</div>
      <h2>${sl.t}</h2>
      <p class="learn-p">${sl.p}</p>
      ${sl.viz || ""}
      ${sl.life ? `<div class="life"><b>🏠 Günlük hayatta</b><span>${sl.life}</span></div>` : ""}
      ${sl.keys ? `<div class="keys"><b>Aklında kalsın</b><ul>${sl.keys.map((k) => `<li>${k}</li>`).join("")}</ul></div>` : ""}
    </article>
    </div>
    <div class="learn-nav">
      <button class="btn ghost" id="lPrev" ${L.i === 0 ? "disabled" : ""}>GERİ</button>
      <button class="btn primary" id="lNext">${last ? "REHBERİ BİTİR" : "SONRAKİ"}</button>
    </div>`;

  $("#lPrev").onclick = () => { L.i--; L.dir = -1; renderLearn(); };
  $("#lNext").onclick = () => {
    if (!last) {
      L.i++; L.dir = 1; renderLearn();
      if (L.i % 2 === 1) Mascot.say(pick("learnMid"), 3600);
    } else {
      Mascot.set("excited", pick("learnEnd"));
      completeLesson(L.lesson);
    }
  };
  const content = $(".learn-content", host);
  if (content) content.scrollTop = 0;
}

// ------------------------------------------------------------
//  QUIZ
// ------------------------------------------------------------
let Q = null;

function startQuiz(lesson) {
  Q = { lesson, i: 0, sel: null, answered: false, correct: 0, total: lesson.questions.length };
  go("quiz");
  Mascot.set("idle", pick("quizStart"));
  renderQuiz();
}

function renderQuiz() {
  const host = $("#screen-quiz");
  const q = Q.lesson.questions[Q.i];
  const pct = (Q.i / Q.total) * 100;

  host.innerHTML = `
    <div class="content quiz-content">
    <div class="quiz-head">
      <button class="iconbtn" id="qClose" title="Çık">✕</button>
      <div class="progress"><i style="width:${pct}%"></i></div>
      <div class="hearts">❤️ ${S.hearts}</div>
    </div>

    <div class="q-card">
      <div class="q-tag">${Q.lesson.title} · soru ${Q.i + 1}/${Q.total}</div>
      <div class="q-text">${q.q}</div>
    </div>

    <div class="options" id="opts">
      ${q.opts.map((o, k) => `
        <button class="opt" data-k="${k}">
          <span class="key">${"ABCD"[k]}</span><span>${o}</span>
        </button>`).join("")}
    </div>

    <div id="fbHost"></div>
    </div>
    <div class="quiz-actionbar" id="quizActionbar">
      <button class="btn primary wide" id="btnCheck" disabled>KONTROL ET</button>
    </div>
  `;

  $$("#opts .opt").forEach((b) => {
    b.onclick = () => {
      if (Q.answered) return;
      Q.sel = +b.dataset.k;
      $$("#opts .opt").forEach((x) => x.classList.remove("sel"));
      b.classList.add("sel");
      SFX.play("select");
      $("#btnCheck").disabled = false;
    };
  });

  $("#btnCheck").onclick = () => checkQuiz();
  const content = $(".quiz-content", host);
  if (content) content.scrollTop = 0;
}

function checkQuiz() {
  if (Q.answered || Q.sel == null) return;
  Q.answered = true;
  const q = Q.lesson.questions[Q.i];
  const ok = Q.sel === q.a;
  const opts = $$("#opts .opt");

  opts.forEach((b) => {
    const k = +b.dataset.k;
    b.disabled = true;
    if (k === q.a) b.classList.add("ok");
    else if (k === Q.sel) b.classList.add("no");
    b.classList.remove("sel");
  });

  if (ok) {
    Q.correct++;
    S.stats.correct++;
    SFX.play("correct");
    Mascot.set("happy", pick("right"));
  } else {
    S.stats.wrong++;
    S.hearts = Math.max(0, S.hearts - 1);
    SFX.play(S.hearts === 0 ? "error" : "heart", 0.45);
    Mascot.set("sad", S.hearts === 0 ? pick("noHearts") : pick("wrong"), 4200);
  }
  save();
  drawStats();

  $("#fbHost").innerHTML = `
    <div class="feedback ${ok ? "" : "bad"}">
      <b>${ok ? "✅ Doğru!" : "❌ Doğru cevap: " + q.opts[q.a]}</b>
      <p>${q.why}</p>
    </div>`;

  $("#quizActionbar").innerHTML = `<button class="btn primary wide" id="btnNext">${Q.i + 1 < Q.total ? "DEVAM" : "BİTİR"}</button>`;
  $("#btnNext").onclick = nextQuiz;
  $("#btnNext").focus();
}

function nextQuiz() {
  if (Q.i + 1 < Q.total) {
    Q.i++;
    Q.sel = null;
    Q.answered = false;
    renderQuiz();
  } else {
    finishQuiz();
  }
}

function finishQuiz() {
  const acc = Q.correct / Q.total;
  const bonus = acc === 1 ? 10 : 0;
  const first = !S.done[Q.lesson.id];
  S.done[Q.lesson.id] = true;
  S.doneAt = S.doneAt || {};
  S.doneAt[Q.lesson.id] = todayKey();
  if (first) markUnlock(Q.lesson);
  touchDay();
  if (first) addXp(Q.lesson.xp + bonus);
  save();
  checkDailyGoals();
  showResult(Q.lesson, first, { acc, extra: bonus });
}

// ------------------------------------------------------------
//  LABORATUVAR
// ------------------------------------------------------------
function openLab(lesson) {
  if (typeof _labCleanup === "function") {
    try { _labCleanup(); } catch (e) {}
    _labCleanup = null;
  }
  go("lab");
  $("#screen-lab").innerHTML = "";
  Mascot.set("thinking", "Laboratuvar hazırlanıyor…");

  const ctx = {
    mode: lesson.mode || null,
    lesson,
    react: (state, text, ms) => Mascot.set(state, text, ms),
    say: (text, ms) => Mascot.say(text, ms),
    toast,
    addXp,
    badge,
    stats: S.stats,
    save,
    sfx: (name, vol) => SFX.play(name, vol),
    onLeave: (fn) => { _labCleanup = fn; },
    complete: () => completeLesson(lesson),
  };

  const api = window.LABS && window.LABS[lesson.lab];
  if (!api) {
    $("#screen-lab").innerHTML = `<div class="panel"><h3>Hata</h3><p class="hint">Bu laboratuvar (${lesson.lab}) yüklenemedi.</p></div>`;
    return;
  }
  api($("#screen-lab"), ctx);

  const intro = LAB_INTRO[lesson.id];
  if (intro) {
    const head = $("#screen-lab .lab-head");
    if (head) {
      const hb = document.createElement("button");
      hb.type = "button";
      hb.className = "lab-help-btn";
      hb.textContent = "💡 Kılavuz";
      hb.onclick = () => showIntro(intro);
      const xp = $(".xp", head);
      if (xp) head.insertBefore(hb, xp);
      else head.appendChild(hb);
    }
    clearTimeout(_introTimer);
    _introTimer = setTimeout(() => {
      if (document.body.dataset.screen === "lab") showLabDialogue(intro);
    }, 350);
  }
}

function showLabDialogue(intro) {
  const lines = intro.steps || [];
  if (!lines.length) return;

  const ov = $("#overlay");
  const app = $(".app");
  ov.className = "overlay lab-dialogue-overlay";
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.setAttribute("aria-label", intro.t);
  ov.tabIndex = -1;
  ov.innerHTML = `
    <div class="lab-dialogue-stage">
      <img class="lab-dialogue-mascot" id="labDialogueMascot" src="assets/poses/thinking.webp" alt="Lupo">
      <p class="lab-dialogue-bubble" id="labDialogueText" aria-live="polite"></p>
    </div>`;
  app.inert = true;
  ov.focus();

  let index = 0;
  const showNext = () => {
    _introTimer = null;
    if (document.body.dataset.screen !== "lab" || !ov.classList.contains("lab-dialogue-overlay")) {
      app.inert = false;
      return;
    }
    if (index >= lines.length) {
      ov.className = "overlay hidden";
      ov.removeAttribute("role");
      ov.removeAttribute("aria-modal");
      ov.removeAttribute("aria-label");
      ov.removeAttribute("tabindex");
      app.inert = false;
      Mascot.bub.classList.remove("show");
      Mascot.set("idle");
      return;
    }

    const line = lines[index];
    $("#labDialogueText", ov).textContent = line;
    $("#labDialogueMascot", ov).src = `assets/poses/${["thinking", "happy", "excited"][index % 3]}.webp`;
    index++;
    const wordCount = line.trim().split(/\s+/).length;
    _introTimer = setTimeout(showNext, Math.max(2600, Math.min(5200, wordCount * 260)));
  };
  showNext();
}

function showIntro(intro) {
  const ov = $("#overlay");
  ov.className = "overlay";
  ov.innerHTML = `
    <div class="sheet intro">
      <img src="assets/poses/thinking.webp" alt="">
      <h2>${intro.t}</h2>
      <ol>${intro.steps.map((s) => `<li>${s}</li>`).join("")}</ol>
      <p class="goal">${intro.goal}</p>
      <button class="btn primary wide" id="ovNext">ANLADIM, BAŞLA</button>
    </div>`;
  $("#ovNext").onclick = () => { ov.className = "overlay hidden"; Mascot.set("happy", pick("labStart"), 3600); };
  ov.onclick = (e) => { if (e.target === ov) ov.className = "overlay hidden"; };
}

// ------------------------------------------------------------
//  SONUÇ KARTI
// ------------------------------------------------------------
function showResult(lesson, first, extra = {}) {
  const ov = $("#overlay");
  const isLearn = lesson.kind === "learn";
  const allCourseDone = ALL_LESSONS.every((item) => S.done[item.id]);
  const acc = extra.acc != null ? Math.round(extra.acc * 100) : 100;
  const state = acc >= 80 ? "excited" : acc >= 50 ? "happy" : "sad";
  const xp = first ? lesson.xp + (extra.extra || 0) : 0;
  const goalIndex = S.dailyGoalPending;
  const goalCompleted = goalIndex != null && goalIndex === S.dailyGoalIndex;

  ov.className = "overlay";
  ov.innerHTML = `
    <div class="sheet">
      ${goalCompleted ? '<div class="flame-sticker" aria-label="Günlük hedef tamamlandı"><span>🔥</span><i></i></div>' : `<img src="assets/poses/${state}.webp" alt="">`}
      <h2>${goalCompleted ? "Günlük hedef tamamlandı!" : isLearn ? "Rehber tamam!" : acc >= 80 ? "Süpersin!" : acc >= 50 ? "İyi gidiyorsun" : "Biraz daha pratik"}</h2>
      <p>${goalCompleted ? DAILY_GOALS[S.dailyGoals[goalIndex]].title : `${lesson.title} · ${first ? "ilk tamamlama" : "tekrar"}`}</p>
      <div class="chips2">
        <span><b id="xpNum">+${xp}</b>XP</span>
        ${isLearn ? "" : `<span><b>%${acc}</b>doğruluk</span>`}
        <span><b>${S.streak}🔥</b>seri</span>
      </div>
      <button class="btn primary wide" id="ovNext">${allCourseDone ? "ANA SAYFAYA DÖN" : "DEVAM"}</button>
    </div>`;

  Mascot.set(state, isLearn ? pick("learnEnd") : acc >= 80 ? pick("win") : acc >= 50 ? pick("ok") : pick("low"), 4200);
  SFX.play(first && xp > 0 ? "levelup" : acc >= 80 ? "win" : "correct");
  if (xp) countUp($("#xpNum"), xp);
  if (acc >= 80) confetti();
  $("#ovNext").onclick = () => {
    if (goalCompleted) {
      S.dailyGoalIndex = goalIndex + 1;
      S.dailyGoalPending = null;
      save();
    }
    ov.className = "overlay hidden";
    go(allCourseDone ? "home" : _unitId ? "unit" : "home");
    const unit = COURSE.units.find((x) => x.lessons.some((l) => l.id === lesson.id));
    const isLastInUnit = unit && unit.lessons[unit.lessons.length - 1].id === lesson.id;
    const unitDone = unit && unit.lessons.every((l) => S.done[l.id]);
    if (isLastInUnit || unitDone) {
      setTimeout(() => {
        confetti();
        SFX.play("win", 0.55);
      }, 220);
    }
    if (JU) {
      const j = JU;
      setTimeout(() => {
        SFX.play("unlock", 0.5);
        Mascot.set("excited", `Yeni ders açıldı: ${j.title} 🔓`, 4200);
        JU = null;
        const el = $(`[data-lesson="${j.id}"]`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 500);
    }
  };
}

// klavye kısayolları (quiz)
document.addEventListener("keydown", (e) => {
  if (document.body.dataset.screen === "learn") {
    if (e.key === "ArrowRight" || e.key === "Enter") $("#lNext")?.click();
    if (e.key === "ArrowLeft") $("#lPrev")?.click();
    return;
  }
  if (document.body.dataset.screen !== "quiz") return;
  const k = e.key.toUpperCase();
  if ("ABCD".includes(k) && !Q?.answered) {
    const b = $(`#opts .opt[data-k="${"ABCD".indexOf(k)}"]`);
    if (b) b.click();
  }
  if (e.key === "Enter") {
    if ($("#btnNext")) $("#btnNext").click();
    else if ($("#btnCheck") && !$("#btnCheck").disabled) $("#btnCheck").click();
  }
});

// herhangi bir dokunuş maskotu uyandırır
document.addEventListener("pointerdown", () => {
  if (Mascot.cur === "sleeping") Mascot.set("happy", pick("wake"));
  else Mascot.wake();
});

// ------------------------------------------------------------
//  İLK AÇILIŞ — Lupos tanıtımı + ad sorma
// ------------------------------------------------------------
let _onboarding = false;

function showOnboarding() {
  const el = $("#onboard");
  if (!el) return;
  _onboarding = true;
  let step = 0;

  function renderStep() {
    el.className = "onboard";
    if (step === 0) {
      el.innerHTML = `
        <div class="ob-inner ob-welcome">
          <img class="ob-wolf ob-wolf-enter" src="assets/poses/happy.webp" alt="Lupo">
          <div class="ob-copy"><b>Merhaba, ben Lupo!</b><p>İşletim sistemlerini küçük adımlarla birlikte öğreneceğiz.</p></div>
          <label class="ob-name-label" for="obName">Adın nedir?</label>
          <form class="ob-form" id="obForm" autocomplete="off">
            <input id="obName" type="text" maxlength="20" value="${esc(S.name)}" placeholder="Adını yaz…" aria-label="Adın" enterkeyhint="go">
            ${languagePickerMarkup("onboard-language")}
            <button class="ob-send" type="submit">Devam</button>
          </form>
        </div>`;
      bindLanguagePickers(el);
      $("#obForm").onsubmit = (event) => {
        event.preventDefault();
        const v = ($("#obName").value || "").trim().slice(0, 20);
        if (!v) { $("#obName").focus(); SFX.play("error"); return; }
        if (!window.LuposI18n.hasChoice()) window.LuposI18n.setLanguage(window.LuposI18n.language);
        S.name = v;
        save();
        step = 1;
        renderStep();
      };
      setTimeout(() => { if (!S.name) $("#obName")?.focus(); }, 300);
      return;
    }
    if (step === 1) {
      el.innerHTML = `
        <div class="ob-inner ob-goals">
          <img class="ob-wolf ob-wolf-enter" src="assets/poses/thinking.webp" alt="Lupo">
          <div class="ob-copy"><b>Bugünlük hedefini belirle</b><p>En fazla 3 hedef seç. Hedefler sırayla tamamlanacak.</p></div>
          <div class="ob-goal-options">
            ${["lesson","quiz","lab","xp"].map((id) => `
              <button type="button" class="ob-goal-option ${(S.dailyGoals || []).includes(id) ? "selected" : ""}" data-ob-goal="${id}" aria-pressed="${(S.dailyGoals || []).includes(id)}">
                <span>${id === "lesson" ? "📖" : id === "quiz" ? "🧠" : id === "lab" ? "🧪" : "⚡"}</span><b>${DAILY_GOALS[id].title}</b>
              </button>`).join("")}
          </div>
          <button class="ob-send" id="obGoalsNext">Devam</button>
        </div>`;
      $$("[data-ob-goal]", el).forEach((button) => {
        button.onclick = () => {
          const id = button.dataset.obGoal;
          let goals = Array.isArray(S.dailyGoals) ? [...S.dailyGoals] : [];
          if (goals.includes(id)) goals = goals.filter((item) => item !== id);
          else if (goals.length < 3) goals.push(id);
          else { toast("En fazla 3 günlük hedef seçebilirsin"); return; }
          S.dailyGoals = goals;
          save();
          $$("[data-ob-goal]", el).forEach((b) => {
            const selected = goals.includes(b.dataset.obGoal);
            b.classList.toggle("selected", selected);
            b.setAttribute("aria-pressed", String(selected));
          });
        };
      });
      $("#obGoalsNext").onclick = () => { step = 2; renderStep(); };
      return;
    }
    el.innerHTML = `
      <div class="ob-inner ob-tour">
        <img class="ob-wolf ob-wolf-enter" src="assets/poses/excited.webp" alt="Lupo">
        <div class="ob-copy"><b>Nasıl çalışıyoruz?</b><p>Rehber kartlarını oku, quizlerle bilgini ölç ve laboratuvarlarda sistemi canlı izle.</p></div>
        <div class="ob-tour-list">
          <div><span>📖</span><b>Rehber</b><small>Konuyu kısa kartlarla öğren.</small></div>
          <div><span>🧠</span><b>Quiz</b><small>Cevaplarını kontrol et ve tekrar et.</small></div>
          <div><span>🧪</span><b>Laboratuvar</b><small>Parametreleri değiştirip canlı dene.</small></div>
        </div>
        <button class="ob-send" id="obFinish">Başlayalım</button>
      </div>`;
    $("#obFinish").onclick = () => {
      S.dailyGoalIndex = 0;
      S.dailyGoalPending = null;
      S.dailyGoalsKey = todayKey();
      save();
      SFX.play("levelup", 0.5);
      _onboarding = false;
      el.classList.add("closing");
      setTimeout(() => { el.className = "onboard hidden"; }, 320);
      renderHome();
      toast("Hoş geldin, " + S.name + "! 🐺");
    };
  }
  renderStep();
}

// ------------------------------------------------------------
//  BAŞLAT
// ------------------------------------------------------------
function syncSoundBtn() {
  const b = $("#btnSound");
  if (!b) return;
  b.textContent = S.muted ? "🔇" : "🔊";
  b.classList.toggle("muted", !!S.muted);
  b.title = S.muted ? "Ses efektlerini aç" : "Ses efektlerini kapat";
}
$("#btnSound").onclick = () => {
  S.muted = !S.muted;
  save();
  syncSoundBtn();
  if (!S.muted) SFX.play("select");
};
$("#btnSettings").onclick = openSettings;
syncSoundBtn();

drawStats();
go("home");
showAppLoader(1100);
setTimeout(() => {
  const loader = $("#appLoader");
  if (loader) loader.classList.add("hidden");
}, 1120);
if (!S.name || !window.LuposI18n.hasChoice()) showOnboarding();

// Maskot balonu yalnızca günün ilk girişinde açılır; sonra yer kaplamaz.
const firstToday = S.greetDay !== todayKey();
S.greetDay = todayKey();
save();
setTimeout(() => {
  if (_onboarding) return;
  if (firstToday) {
    Mascot.set("idle", Object.keys(S.done).length ? pick("back") : pick("greet"), 5200);
  } else {
    Mascot.set("idle");
  }
}, 600);
