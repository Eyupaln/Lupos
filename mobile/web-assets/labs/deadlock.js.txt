// ============================================================
//  LAB · Eşzamanlılık
//  1) LABS.phil    : Yemek yiyen filozoflar (Deadlock · Livelock · Lock Ordering · Waiter)
//  2) LABS.prodcon : Üretici-Tüketici (Bounded Buffer · Mutex · Semaforlar)
//  3) LABS.coffman : Deadlock'un 4 koşulu
// ============================================================

(function () {
  // ============================================================
  //  LAB 1 · FİLOZOFLAR
  // ============================================================
  window.LABS = window.LABS || {};
  window.LABS.phil = function (root, ctx) {
    const N = 5;
    let mode = "naive";            // naive | livelock | order | waiter
    let forks = Array(N).fill(null);
    let ph = [];
    let meals = 0, deadlocks = 0, livelockCycles = 0, ticks = 0;
    let timer = null, deadlocked = false, livelocked = false;
    let logs = [];

    const NAMES = ["P1", "P2", "P3", "P4", "P5"];
    const EMO = { think: "🤔", hungry: "😋", eat: "🍝", wait: "⏳" };
    const LABEL = { think: "Düşünüyor", hungry: "Aç", eat: "Yiyor", wait: "Bekliyor" };

    ctx.onLeave(() => clearInterval(timer));

    function reset(keepCounters = false) {
      clearInterval(timer);
      forks = Array(N).fill(null);
      ph = Array.from({ length: N }, () => ({
        state: "think", hold: [], want: null, left: 0, stage: 0,
        wait: 1 + Math.floor(Math.random() * 2),
      }));
      deadlocked = false;
      livelocked = false;
      livelockCycles = 0;
      if (!keepCounters) { logs = []; ticks = 0; }
      $("#sceneMsg", root).innerHTML = "";
      draw();
      start();
    }

    function log(msg) {
      const t = String(ticks).padStart(2, "0");
      logs.unshift(`<div>[t=${t}] ${msg}</div>`);
      logs = logs.slice(0, 45);
      const el = $("#log", root);
      if (el) el.innerHTML = logs.join("");
    }

    function release(i) {
      const p = ph[i];
      for (const f of p.hold) if (forks[f] === i) forks[f] = null;
      p.hold = [];
      p.want = null;
      p.stage = 0;
    }

    function tick() {
      if (deadlocked) return;
      ticks++;

      // yemek bitir / düşün
      ph.forEach((p, i) => {
        if (p.state === "eat") {
          p.left--;
          if (p.left <= 0) {
            release(i);
            p.state = "think";
            p.wait = 1 + Math.floor(Math.random() * 3);
            meals++;
            ctx.sfx("step", 0.16);
            log(`${NAMES[i]} yemeğini bitirdi ve çatalları bıraktı.`);
          }
        } else if (p.state === "think") {
          p.wait--;
          if (p.wait <= 0) p.state = "hungry";
        }
      });

      const activeDiners = () => ph.filter((p) => p.stage > 0 || p.state === "eat").length;
      let anyDroppedForLivelock = false;

      for (let i = 0; i < N; i++) {
        const p = ph[i];
        if (p.state !== "hungry" && p.state !== "wait") continue;

        const l = i, r = (i + 1) % N;
        const first = mode === "order" ? Math.min(l, r) : l;
        const second = mode === "order" ? Math.max(l, r) : r;

        if (p.stage === 0) {
          if (mode === "waiter" && activeDiners() >= 4) {
            p.want = null;
            p.state = "wait";
            continue;
          }
          if (forks[first] === null) {
            forks[first] = i;
            p.hold.push(first);
            p.stage = 1;
            p.want = second;
            p.state = "hungry";
            log(`${NAMES[i]} ${first + 1}. çatalı aldı.`);
          } else {
            p.want = first;
            p.state = "wait";
          }
        } else {
          if (forks[second] === null) {
            forks[second] = i;
            p.hold.push(second);
            p.want = null;
            p.stage = 0;
            p.state = "eat";
            p.left = 2 + Math.floor(Math.random() * 2);
            log(`${NAMES[i]} iki çatalı da aldı, yiyor! 🍝`);
          } else {
            p.want = second;
            if (mode === "livelock") {
              // Geri çekilme: herkes aynı anda bırakıp tekrar dener -> Livelock
              release(i);
              p.state = "hungry";
              anyDroppedForLivelock = true;
              log(`🌀 ${NAMES[i]} ${second + 1}. çatalı dolu görünce elindekini bıraktı.`);
            } else {
              if (p.state !== "wait") {
                log(`${NAMES[i]} ${first + 1}. çatalı tutuyor, ${second + 1}. çatalı bekliyor…`);
              }
              p.state = "wait";
            }
          }
        }
      }

      // Livelock tespiti
      if (mode === "livelock" && anyDroppedForLivelock && meals === 0) {
        livelockCycles++;
        if (livelockCycles >= 4 && !livelocked) {
          livelocked = true;
          ctx.sfx("error", 0.45);
          ctx.react("confused", "Livelock! Herkes sürekli çatal alıp bırakıyor ama kimse yiyemiyor!");
          $("#sceneMsg", root).innerHTML = `
            <div class="banner-warn" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <span>🌀 <b>LIVELOCK!</b> Herkes hareket ediyor, sıfır ilerleme.</span>
              <button class="btn primary small" id="fixOrderFromLive">🔧 Lock Ordering ile Çöz</button>
            </div>`;
          $("#fixOrderFromLive", root).onclick = () => switchMode("order");
        }
      }

      // Deadlock tespiti
      const allHeld = forks.every((f) => f !== null);
      const allWaiting = ph.every((p) => p.state === "wait");
      if (allHeld && allWaiting) {
        deadlocked = true;
        deadlocks++;
        clearInterval(timer);
        log("⛔ TÜM ÇATALLAR TUTULUYOR, HERKES BEKLİYOR → DEADLOCK!");
        ctx.stats.deadlocks = (ctx.stats.deadlocks || 0) + 1;
        ctx.save();
        ctx.sfx("error", 0.55);
        ctx.react("sad", "Deadlock! Döngüsel bekleme oluştu: herkes 1 çatal tutup diğerini bekliyor.");
        ctx.badge("deadlock-maker", "Deadlock Yaratıcısı");
        draw();
        showBanner();
        checkFinish();
        return;
      }

      draw();
      checkFinish();
    }

    function checkFinish() {
      if (deadlocks > 0 && (mode === "order" || mode === "waiter") && meals >= 2) {
        const b = $("#finish", root);
        if (b) { b.disabled = false; b.textContent = "Bitir ✓ (+" + ctx.lesson.xp + " XP)"; }
      }
    }

    const MODE_HELP = {
      naive: "Herkes önce sol çatalı alır, sonra sağdakini ister. Beş kişi aynı anda acıkırsa herkes bir çatal tutup diğerini bekler → deadlock.",
      livelock: "İkinci çatal doluysa elindekini bırakıp yeniden dener. Herkes aynı anda yaparsa hareket vardır ama ilerleme yoktur → livelock.",
      order: "Herkes önce küçük numaralı çatalı alır. Bekleme zinciri döngü kuramaz → deadlock engellenir.",
      waiter: "Aynı anda en fazla 4 kişi çatal alabilir. Beş çatalın en az biri her zaman boşta kalır → deadlock engellenir.",
    };

    function updateModeHelp() {
      const el = $("#philModeHelp", root);
      if (el) el.textContent = MODE_HELP[mode] || "";
    }

    function updateMission() {
      const set = (name, done) => {
        const el = $(`.pm-step[data-step="${name}"]`, root);
        if (el) el.classList.toggle("done", !!done);
      };
      set("deadlock", deadlocks > 0);
      set("fix", deadlocks > 0 && (mode === "order" || mode === "waiter"));
      set("eat", meals >= 2);
    }

    function updateExplain() {
      const el = $("#philExplain", root);
      if (!el) return;
      let txt;
      if (deadlocked) txt = "⛔ <b>Deadlock:</b> Beş filozof da birer çatal tutuyor ve diğerini bekliyor. Kimse çatalını bırakmadığı için döngü kırılamıyor.";
      else if (livelocked) txt = "🌀 <b>Livelock:</b> Herkes elindekini bırakıp yeniden deniyor. Hareket var ama kimse yemek yiyemiyor.";
      else if (mode === "order") txt = "🔧 <b>Lock Ordering:</b> Herkes önce küçük numaralı çatalı alıyor. Döngüsel bekleme oluşamıyor, deadlock engelleniyor.";
      else if (mode === "waiter") txt = "🎩 <b>Max 4 kişi:</b> Aynı anda en fazla dört filozof çatal alabiliyor. En az bir çatal boşta kaldığı için döngü kurulamıyor.";
      else txt = "🍝 <b>Naif mod:</b> Herkes önce sol çatalı, sonra sağdakini istiyor. Beş kişi aynı anda acıkırsa döngü oluşabilir.";
      el.innerHTML = txt;
    }

    function stepOnce() {
      if (deadlocked) return;
      clearInterval(timer);
      timer = null;
      const pb = $("#pause", root);
      if (pb) pb.textContent = "▶ Devam";
      tick();
    }

    function switchMode(nextMode) {
      mode = nextMode;
      $$("#modes .chip", root).forEach((x) => x.classList.toggle("active", x.dataset.m === nextMode));
      $("#sceneMsg", root).innerHTML = "";
      updateModeHelp();
      updateExplain();
      if (nextMode === "order") {
        ctx.sfx("boost", 0.45);
        log("🔧 Lock Ordering aktif: herkes önce küçük numaralı çatalı alır (döngü kırılır).");
        ctx.react("happy", "Lock Ordering devrede! P5 artık Çatal 5 yerine Çatal 1'i istiyor, döngü imkânsız!");
      } else if (nextMode === "waiter") {
        ctx.sfx("boost", 0.45);
        log("🔧 Garson (Semafor=4) aktif: aynı anda en fazla 4 kişi çatal alabilir.");
        ctx.react("happy", "Semafor=4 devrede: her zaman en az bir çatal boşta kalır!");
      } else if (nextMode === "livelock") {
        log("🌀 Geri Çekilme modu: ikinci çatal doluysa herkes elindekini bırakır.");
        ctx.react("thinking", "Şimdi 'Hepsi acıksın'a basıp Livelock'u gör!");
      } else {
        ctx.react("thinking", "Naif mod: önce sol, sonra sağ çatal. Deadlock riskine dikkat!");
      }
      reset(true);
    }

    function showBanner() {
      const el = $("#sceneMsg", root);
      el.innerHTML = `
        <div class="banner-bad" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <span>⛔ <b>DEADLOCK!</b> Döngüsel bekleme: P1→P2→P3→P4→P5→P1.</span>
          <button class="btn primary small" id="fixNow">🔧 Lock Ordering ile Çöz</button>
        </div>`;
      $("#fixNow", root).onclick = () => switchMode("order");
    }

    function pos(i, r) {
      const a = (-90 + i * (360 / N)) * (Math.PI / 180);
      return { x: 50 + Math.cos(a) * r, y: 50 + Math.sin(a) * r };
    }

    function draw() {
      let svgHtml = "";
      if (deadlocked) {
        svgHtml += `<circle cx="50" cy="50" r="36" fill="none" stroke="rgba(255,75,75,.38)" stroke-width="2.5" stroke-dasharray="4 3"/>`;
      }

      ph.forEach((p, i) => {
        const el = $(`#ph${i}`, root);
        if (!el) return;
        el.className = "phil " + (p.state === "wait" ? "waiting" : p.state);
        el.querySelector(".face").textContent = EMO[p.state] || "🤔";
        el.querySelector(".p-badge").textContent = p.hold.length === 1 && p.state !== "eat"
          ? `1 çatal · ${LABEL[p.state]}`
          : LABEL[p.state];

        const pPos = pos(i, 37);
        // Tutulan çatal çizgisi
        p.hold.forEach((f) => {
          const fBase = pos(f + 0.5, 36);
          const fx = fBase.x + (pPos.x - fBase.x) * 0.34;
          const fy = fBase.y + (pPos.y - fBase.y) * 0.34;
          svgHtml += `<line x1="${pPos.x}" y1="${pPos.y}" x2="${fx}" y2="${fy}" stroke="${p.state === "eat" ? "#58cc02" : "#1cb0f6"}" stroke-width="1.6" stroke-linecap="round"/>`;
        });
        // Beklenen çatal kesikli oku
        if (p.want !== null && p.state === "wait") {
          const fBase = pos(p.want + 0.5, 36);
          const owner = forks[p.want];
          let tx = fBase.x, ty = fBase.y;
          if (owner !== null) {
            const oPos = pos(owner, 37);
            tx = fBase.x + (oPos.x - fBase.x) * 0.34;
            ty = fBase.y + (oPos.y - fBase.y) * 0.34;
          }
          svgHtml += `<line x1="${pPos.x}" y1="${pPos.y}" x2="${tx}" y2="${ty}" stroke="${deadlocked ? "#ff4b4b" : "#ff9600"}" stroke-width="1.3" stroke-dasharray="2.2 1.8"/>`;
        }
      });

      for (let j = 0; j < N; j++) {
        const el = $(`#fk${j}`, root);
        if (!el) continue;
        const base = pos(j + 0.5, 36);
        const owner = forks[j];
        if (owner !== null) {
          const oPos = pos(owner, 37);
          el.style.left = (base.x + (oPos.x - base.x) * 0.34) + "%";
          el.style.top = (base.y + (oPos.y - base.y) * 0.34) + "%";
          el.classList.add("held");
        } else {
          el.style.left = base.x + "%";
          el.style.top = base.y + "%";
          el.classList.remove("held");
        }
        el.classList.toggle("wanted", ph.some((p) => p.state === "wait" && p.want === j));
      }

      const svg = $("#tableSvg", root);
      if (svg) svg.innerHTML = svgHtml;

      const st = $("#stats2", root);
      if (st) st.innerHTML = `🍝 ${meals} yemek · ⛔ ${deadlocks} deadlock · ⏱ ${ticks} tick`;

      updateMission();
      updateExplain();
    }

    // sahne
    const figs = Array.from({ length: N }, (_, i) => {
      const p = pos(i, 37);
      return `<div class="phil thinking" id="ph${i}" style="left:${p.x}%;top:${p.y}%" aria-label="Filozof ${NAMES[i]}">
        <span class="p-badge">Düşünüyor</span>
        <span class="face">🤔</span>
        <span class="nm">${NAMES[i]}</span>
      </div>`;
    }).join("");

    const forkEls = Array.from({ length: N }, (_, j) => {
      const p = pos(j + 0.5, 36);
      return `<div class="fork" id="fk${j}" style="left:${p.x}%;top:${p.y}%" title="Çatal ${j + 1}" aria-label="Çatal ${j + 1}">
        <span class="fk-emoji">🍴</span><span class="fk-no">${j + 1}</span>
      </div>`;
    }).join("");

    root.innerHTML = `
      <div class="lab-head">
        <button class="iconbtn" id="back">←</button>
        <h2>Yemek Yiyen Filozoflar</h2>
        <span class="xp">+${ctx.lesson.xp} XP</span>
      </div>

      <div class="panel phil-mission-panel">
        <h3>Görevin · 3 adım</h3>
        <div class="phil-mission">
          <div class="pm-step" data-step="deadlock">
            <span class="pm-no">1</span>
            <div><b>Deadlock yarat</b><small>Naif modda “Hepsi acıksın”a bas.</small></div>
          </div>
          <div class="pm-step" data-step="fix">
            <span class="pm-no">2</span>
            <div><b>Çözümü uygula</b><small>Lock Ordering veya Max 4 seç.</small></div>
          </div>
          <div class="pm-step" data-step="eat">
            <span class="pm-no">3</span>
            <div><b>2 yemek gör</b><small>Çözüm gerçekten çalışıyor mu?</small></div>
          </div>
        </div>
      </div>

      <div class="panel">
        <h3>1 · Strateji seç</h3>
        <div class="chips phil-modes" id="modes">
          <button class="chip active" data-m="naive">🍝 Naif</button>
          <button class="chip" data-m="livelock">🌀 Geri Çekil</button>
          <button class="chip" data-m="order">🔧 Lock Ordering</button>
          <button class="chip" data-m="waiter">🎩 Max 4 kişi</button>
        </div>
        <p class="phil-mode-help" id="philModeHelp"></p>
        <div class="rowbtns">
          <button class="btn primary small" id="starve">😋 Hepsi acıksın</button>
          <button class="btn ghost small" id="step">⏭ +1 adım</button>
          <button class="btn ghost small" id="pause">⏸ Duraklat</button>
          <button class="btn ghost small" id="reset">↺ Sıfırla</button>
        </div>
      </div>

      <div class="panel">
        <h3>2 · Masa</h3>
        <div class="table-scene" aria-label="Beş filozof ve beş çatalın masa çevresindeki durumu">
          <div class="scene-ring"></div>
          <div class="scene-plate" aria-hidden="true">🍝</div>
          <svg class="table-svg" id="tableSvg" viewBox="0 0 100 100"></svg>
          ${forkEls}
          ${figs}
        </div>
        <div class="phil-legend">
          <span><i class="lg-hold"></i> tutulan çatal</span>
          <span><i class="lg-want"></i> beklenen çatal</span>
          <span><i class="lg-free"></i> boş çatal</span>
        </div>
        <div id="sceneMsg" style="margin-top:12px"></div>
        <div id="stats2" style="text-align:center;font-size:12px;font-weight:900;color:#6b7583;margin-top:8px"></div>
        <div class="phil-explain" id="philExplain"></div>
      </div>

      <div class="panel">
        <h3>Olay kaydı</h3>
        <div class="log" id="log"></div>
      </div>

      <div class="panel" style="text-align:center">
        <button class="btn primary wide" id="finish" disabled>ÖNCE DEADLOCK YARAT, SONRA ÇÖZ</button>
      </div>
    `;

    function start() {
      clearInterval(timer);
      timer = setInterval(tick, 650);
    }

    $$("#modes .chip", root).forEach((b) => {
      b.onclick = () => switchMode(b.dataset.m);
    });
    $("#starve", root).onclick = () => {
      clearInterval(timer);
      forks = Array(N).fill(null);
      ph.forEach((p) => { p.hold = []; p.want = null; p.stage = 0; p.state = "hungry"; p.left = 0; p.wait = 0; });
      deadlocked = false;
      livelocked = false;
      livelockCycles = 0;
      $("#sceneMsg", root).innerHTML = "";
      ctx.react("hungry", "5 filozof aynı anda acıktı! Bakalım çatallar nasıl paylaşılacak…");
      log("😋 Beş filozof aynı anda acıktı!");
      draw();
      start();
    };
    $("#pause", root).onclick = () => {
      if (deadlocked) return;
      if (timer) { clearInterval(timer); timer = null; $("#pause", root).textContent = "▶ Devam"; }
      else { start(); $("#pause", root).textContent = "⏸ Duraklat"; }
    };
    $("#step", root).onclick = stepOnce;
    $("#reset", root).onclick = () => { meals = 0; deadlocks = 0; reset(false); };
    $("#back", root).onclick = () => { clearInterval(timer); go("home"); };
    $("#finish", root).onclick = () => ctx.complete();

    reset(false);
    updateModeHelp();
    ctx.react("idle", "Görev: önce Naif modda deadlock'u yarat, sonra çözümü uygula. +1 adım ile yavaşça izleyebilirsin.");
  };

  // ============================================================
  //  LAB 2 · ÜRETİCİ-TÜKETİCİ (Bounded Buffer & Semaforlar)
  // ============================================================
  window.LABS.prodcon = function (root, ctx) {
    const CAP = 5;
    let buf = [];
    let syncOn = false;
    let prodRate = 2; // her 2 tick'te bir üretmeye çalış
    let consRate = 3; // her 3 tick'te bir tüketmeye çalış
    let tickCount = 0;
    let nextId = 1;
    let produced = 0, consumed = 0, races = 0;
    let timer = null;
    let seenUnsafe = false, seenSafe = false;

    ctx.onLeave(() => clearInterval(timer));

    root.innerHTML = `
      <div class="lab-head">
        <button class="iconbtn" id="back">←</button>
        <h2>Üretici-Tüketici & Semaforlar</h2>
        <span class="xp">+${ctx.lesson.xp} XP</span>
      </div>

      <div class="panel">
        <h3>1 · Senkronizasyon Kontrolü</h3>
        <div class="chips">
          <button class="chip active" id="modeUnsafe">⚠️ Korumasız (Race Condition)</button>
          <button class="chip" id="modeSafe">🛡️ Mutex + Semafor (empty/full)</button>
        </div>
        <div class="rowbtns" style="align-items:center">
          <span class="hint" style="margin:0">Üretici hızı:</span>
          <button class="btn ghost small" id="pFast">Hızlı</button>
          <span class="hint" style="margin:0">Tüketici hızı:</span>
          <button class="btn ghost small" id="cFast">Normal</button>
        </div>
        <div class="rowbtns">
          <button class="btn primary small" id="pcStep">⏱ +1 Adım</button>
          <button class="btn ghost small" id="pcPlay">⏸ Duraklat</button>
          <button class="btn ghost small" id="pcReset">↺ Sıfırla</button>
        </div>
      </div>

      <div class="panel">
        <h3>2 · Sınırlı Tampon (Bounded Buffer · Kapasite 5)</h3>
        <div class="pc-stage">
          <div class="pc-actor" id="prodBox">
            <div style="font-size:26px">🏭</div>
            <b>Üretici</b>
            <div class="hint" id="prodState">Hazır</div>
          </div>
          <div>
            <div class="buffer-slots" id="bufSlots"></div>
            <div class="sem-pills" id="semPills"></div>
          </div>
          <div class="pc-actor" id="consBox">
            <div style="font-size:26px">🛒</div>
            <b>Tüketici</b>
            <div class="hint" id="consState">Hazır</div>
          </div>
        </div>
        <div id="pcAlert" style="margin-top:10px"></div>
      </div>

      <div class="panel">
        <h3>İstatistik</h3>
        <div class="metrics">
          <div class="metric good"><b id="pcProd">0</b><small>Üretilen</small></div>
          <div class="metric"><b id="pcCons">0</b><small>Tüketilen</small></div>
          <div class="metric bad"><b id="pcRace">0</b><small>Taşma / Hata</small></div>
        </div>
      </div>

      <div class="panel" style="text-align:center">
        <button class="btn primary wide" id="finish" disabled>İKİ MODU DA TEST ET (KORUMASIZ & GÜVENLİ)</button>
      </div>
    `;

    function render(pStatus = "Bekliyor", cStatus = "Bekliyor", pCls = "", cCls = "", alertHtml = "") {
      $("#bufSlots", root).innerHTML = Array.from({ length: CAP }, (_, i) => {
        const v = buf[i];
        return `<div class="buf-slot ${v ? "full" : ""}">${v || "·"}</div>`;
      }).join("");

      const empty = Math.max(0, CAP - buf.length);
      const full = buf.length;
      $("#semPills", root).innerHTML = `
        <div class="sem-pill"><span>mutex</span><b>${syncOn ? "1 (açık)" : "YOK"}</b></div>
        <div class="sem-pill"><span>empty</span><b>${syncOn ? empty : "–"}</b></div>
        <div class="sem-pill"><span>full</span><b>${syncOn ? full : "–"}</b></div>`;

      const pb = $("#prodBox", root);
      const cb = $("#consBox", root);
      pb.className = "pc-actor " + pCls;
      cb.className = "pc-actor " + cCls;
      $("#prodState", root).textContent = pStatus;
      $("#consState", root).textContent = cStatus;
      $("#pcProd", root).textContent = produced;
      $("#pcCons", root).textContent = consumed;
      $("#pcRace", root).textContent = races;
      $("#pcAlert", root).innerHTML = alertHtml;

      if (syncOn) seenSafe = true; else seenUnsafe = true;
      if (seenUnsafe && seenSafe && (produced >= 3 || races >= 1)) {
        const b = $("#finish", root);
        b.disabled = false;
        b.textContent = "LABORATUVARI TAMAMLA (+" + ctx.lesson.xp + " XP)";
      }
    }

    function step() {
      tickCount++;
      const tryProd = tickCount % prodRate === 0;
      const tryCons = tickCount % consRate === 0;
      let pSt = "Bekliyor", cSt = "Bekliyor", pCls = "", cCls = "", alert = "";

      if (tryProd) {
        if (syncOn) {
          if (buf.length < CAP) {
            const item = "#" + nextId++;
            buf.push(item);
            produced++;
            pSt = `sem_wait(empty) → ${item} koydu`;
            pCls = "active";
          } else {
            pSt = "empty=0 → Güvenle uyuyor ⏳";
            pCls = "blocked";
          }
        } else {
          if (buf.length >= CAP) {
            races++;
            pSt = "💥 Buffer Taşması! Veri üzerine yazıldı!";
            pCls = "error";
            alert = `<div class="banner-bad">⚠️ Race Condition / Buffer Overflow! Semafor olmadığı için üretici dolu tampona yazdı.</div>`;
            ctx.sfx("error", 0.35);
            ctx.react("sad", "Tampon taştı! Semafor olmadan üretici durmayı bilmiyor.");
          } else {
            const item = "#" + nextId++;
            buf.push(item);
            produced++;
            pSt = `${item} koydu`;
            pCls = "active";
            ctx.sfx("step", 0.14);
          }
        }
      }

      if (tryCons) {
        if (syncOn) {
          if (buf.length > 0) {
            const got = buf.shift();
            consumed++;
            cSt = `sem_wait(full) → ${got} aldı`;
            cCls = "active";
          } else {
            cSt = "full=0 → Güvenle bekliyor ⏳";
            cCls = "blocked";
          }
        } else {
          if (buf.length === 0) {
            races++;
            cSt = "💥 Boş Tampondan Çöp Okundu!";
            cCls = "error";
            alert = `<div class="banner-bad">⚠️ Underflow Hatası! Tampon boşken tüketici okumaya çalıştı.</div>`;
          } else {
            const got = buf.shift();
            consumed++;
            cSt = `${got} aldı`;
            cCls = "active";
          }
        }
      }

      if (syncOn && !alert && (pCls === "blocked" || cCls === "blocked")) {
        alert = `<div class="banner-ok">🛡️ Semaforlar devrede: empty/full sınırı aşılmıyor, mutex veri yarışını engelliyor.</div>`;
      }
      render(pSt, cSt, pCls, cCls, alert);
    }

    function start() {
      clearInterval(timer);
      timer = setInterval(step, 700);
      $("#pcPlay", root).textContent = "⏸ Duraklat";
    }

    $("#modeUnsafe", root).onclick = () => {
      syncOn = false;
      $("#modeUnsafe", root).classList.add("active");
      $("#modeSafe", root).classList.remove("active");
      ctx.react("thinking", "Korumasız mod: taşma veya boş okuma hatasını izle!");
      render();
    };
    $("#modeSafe", root).onclick = () => {
      syncOn = true;
      $("#modeSafe", root).classList.add("active");
      $("#modeUnsafe", root).classList.remove("active");
      ctx.sfx("boost", 0.45);
      ctx.react("happy", "Mutex + empty/full semaforları aktif! Artık hiç hata olmayacak.");
      ctx.badge("semafor", "Semafor Ustası");
      render();
    };
    $("#pFast", root).onclick = () => {
      prodRate = prodRate === 2 ? 1 : 2;
      $("#pFast", root).textContent = prodRate === 1 ? "Çok Hızlı" : "Hızlı";
    };
    $("#cFast", root).onclick = () => {
      consRate = consRate === 3 ? 1 : 3;
      $("#cFast", root).textContent = consRate === 1 ? "Çok Hızlı" : "Normal";
    };
    $("#pcStep", root).onclick = () => { clearInterval(timer); timer = null; $("#pcPlay", root).textContent = "▶ Oynat"; step(); };
    $("#pcPlay", root).onclick = () => {
      if (timer) { clearInterval(timer); timer = null; $("#pcPlay", root).textContent = "▶ Oynat"; }
      else start();
    };
    $("#pcReset", root).onclick = () => { buf = []; produced = 0; consumed = 0; races = 0; tickCount = 0; render(); };
    $("#back", root).onclick = () => { clearInterval(timer); go("home"); };
    $("#finish", root).onclick = () => ctx.complete();

    render();
    start();
    ctx.react("idle", "Önce korumasız modda taşmayı gör, sonra 🛡️ Mutex + Semafor modunu aç!");
  };

  // ============================================================
  //  LAB 3 · DEADLOCK'UN 4 KOŞULU
  // ============================================================
  window.LABS.coffman = function (root, ctx) {
    const COND = [
      { k: "mutex", title: "Karşılıklı dışlama", desc: "Kaynak aynı anda tek süreç tarafından kullanılabilir.",
        fix: "Kaynak paylaşılabilir yapılırsa (örn. salt-okunur dosya) bu koşul kalkar." },
      { k: "hold", title: "Tut ve bekle", desc: "Süreç bir kaynağı tutarken diğerini beklemeye devam eder.",
        fix: "Ya hepsini al ya hiçbirini: kilitleri atomik olarak topluca edin." },
      { k: "nopre", title: "Kesme yok", desc: "Tutulan kaynak zorla geri alınamaz.",
        fix: "Kaynağı geri alma (preemption) mekanizması eklenirse kilit çözülür." },
      { k: "circ", title: "Döngüsel bekleme", desc: "Bekleme zinciri bir döngü oluşturur: A→B→A.",
        fix: "Kaynak sıralaması (lock ordering): herkes aynı sırayla kilit alırsa döngü kurulamaz." },
    ];

    let on = { mutex: true, hold: true, nopre: true, circ: true };
    let seenDeadlock = false, seenSafe = false;

    root.innerHTML = `
      <div class="lab-head">
        <button class="iconbtn" id="back">←</button>
        <h2>Deadlock'un 4 Koşulu</h2>
        <span class="xp">+${ctx.lesson.xp} XP</span>
      </div>

      <div class="panel">
        <h3>Koşullar</h3>
        <div id="conds" style="display:grid;gap:8px"></div>
        <p class="hint">Deadlock için dördü birlikte sağlanmalı. Birini kapat, sistem kurtulur.</p>
      </div>

      <div class="panel">
        <h3>Durum</h3>
        <div id="status"></div>
        <div style="margin-top:12px">${diagram()}</div>
      </div>

      <div class="panel" id="explain"></div>

      <div class="panel" style="text-align:center">
        <button class="btn primary wide" id="finish" disabled>İKİ DURUMU DA GÖR</button>
      </div>
    `;

    function diagram() {
      const dead = Object.values(on).every(Boolean);
      const col = dead ? "#ff4b4b" : "#58cc02";
      const arrow = (x1, y1, x2, y2, c, dash) =>
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2.6"
          ${dash ? 'stroke-dasharray="5 4"' : ""} marker-end="url(#arr)"/>`;
      return `
        <svg viewBox="0 0 300 190" style="width:100%;max-width:340px;display:block;margin:0 auto">
          <defs>
            <marker id="arr" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 z" fill="#8a8a8a"/>
            </marker>
          </defs>

          ${arrow(210, 45, 94, 45, col)}
          ${arrow(90, 145, 206, 145, col)}
          ${arrow(70, 67, 70, 121, "#ff9600")}
          ${dead ? arrow(230, 121, 230, 69, "#ff4b4b") : ""}

          <circle cx="70" cy="45" r="21" fill="#fff" stroke="${col}" stroke-width="2.6"/>
          <text x="70" y="50" text-anchor="middle" font-size="12" font-weight="900" fill="#3c3c3c">P1</text>
          <circle cx="230" cy="145" r="21" fill="#fff" stroke="${col}" stroke-width="2.6"/>
          <text x="230" y="150" text-anchor="middle" font-size="12" font-weight="900" fill="#3c3c3c">P2</text>
          <rect x="210" y="32" width="40" height="26" rx="7" fill="#eef7ff" stroke="${col}" stroke-width="2.6"/>
          <text x="230" y="50" text-anchor="middle" font-size="11" font-weight="900" fill="#2b7cb8">R1</text>
          <rect x="50" y="132" width="40" height="26" rx="7" fill="#eef7ff" stroke="${col}" stroke-width="2.6"/>
          <text x="70" y="150" text-anchor="middle" font-size="11" font-weight="900" fill="#2b7cb8">R2</text>

          <text x="150" y="184" text-anchor="middle" font-size="9.5" font-weight="800" fill="#a0a0a0">
            ${dead ? "P1→R2→P2→R1→P1 : döngü kapandı" : "P1 bekliyor, P2 çalışıyor: döngü yok"}
          </text>
        </svg>`;
    }

    function draw() {
      $("#conds", root).innerHTML = COND.map((c) => `
        <button class="opt ${on[c.k] ? "sel" : ""}" data-k="${c.k}" style="border-color:${on[c.k] ? "var(--green)" : "var(--line)"}">
          <span class="key" style="background:${on[c.k] ? "var(--green)" : "#f2f2f2"};color:${on[c.k] ? "#fff" : "#999"}">${on[c.k] ? "✓" : "✕"}</span>
          <span style="flex:1">
            <b style="display:block;font-size:12.5px">${c.title}</b>
            <small style="color:var(--ink-soft);font-weight:700">${c.desc}</small>
          </span>
        </button>`).join("");

      const dead = Object.values(on).every(Boolean);
      if (dead) seenDeadlock = true; else seenSafe = true;

      $("#status", root).innerHTML = dead
        ? `<div class="banner-bad">⛔ Dört koşul da sağlanıyor → <b>deadlock mümkün</b>. P1 R2'yi, P2 R1'i bekliyor; döngü kapanmış.</div>`
        : `<div class="banner-ok">✅ En az bir koşul kırık → <b>deadlock oluşamaz</b>. Döngü kurulamıyor.</div>`;

      const off = COND.filter((c) => !on[c.k]);
      $("#explain", root).innerHTML = dead
        ? `<h3>Nasıl kurtuluruz?</h3><p class="hint">Koşullardan birini kapat: paylaşılabilir kaynak, topluca edinme, kaynak geri alma veya numaralı kilit sırası.</p>`
        : `<h3>Kırılan koşul</h3><p class="hint">${off.map((c) => `<b>${c.title}:</b> ${c.fix}`).join("<br>")}</p>`;

      const svgHost = $("#status", root).nextElementSibling;
      if (svgHost) svgHost.innerHTML = diagram();

      const btn = $("#finish", root);
      if (seenDeadlock && seenSafe) {
        btn.disabled = false;
        btn.textContent = "TAMAMLA (+" + ctx.lesson.xp + " XP)";
      }
    }

    $("#conds", root).addEventListener("click", (e) => {
      const b = e.target.closest("[data-k]");
      if (!b) return;
      const k = b.dataset.k;
      on[k] = !on[k];
      draw();
      if (Object.values(on).every(Boolean)) ctx.react("sad", "Dört koşul tamam: sistem kilitlenmeye hazır.");
      else ctx.react("happy", "Bir koşul kırıldı, artık deadlock imkânsız.");
      if (seenDeadlock && seenSafe) ctx.badge("coffman", "Koşul Kırıcı");
    });
    $("#back", root).onclick = () => go("home");
    $("#finish", root).onclick = () => ctx.complete();

    draw();
    ctx.react("idle", "Dört koşulun hepsi açıkken deadlock mümkün. Birini kapatıp farkı gör.");
  };
})();
