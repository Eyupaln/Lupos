// ============================================================
//  LAB · CPU Zamanlama  (FIFO / SJF / STCF / RR / MLFQ)
//  İki laboratuvar: LABS.sched  ve  LABS.mlfq
// ============================================================

(function () {
  const PALETTE = ["#58cc02", "#1cb0f6", "#ce82ff", "#ff9600", "#ff4b4b", "#ffc800", "#00bfa5", "#7c6bff"];
  const colorOf = (id, procs) => {
    const p = procs.find((x) => x.id === id);
    if (p && p.color) return p.color;
    const idx = procs.findIndex((x) => x.id === id);
    return PALETTE[(idx >= 0 ? idx : 0) % PALETTE.length];
  };
  const withColors = (list) => list.map((p, i) => ({ ...p, color: PALETTE[i % PALETTE.length] }));
  const nextColor = (procs) => {
    const used = new Set(procs.map((p) => p.color));
    return PALETTE.find((c) => !used.has(c)) || PALETTE[procs.length % PALETTE.length];
  };

  // ---------------- çekirdek simülasyon ----------------
  function simulate(algo, procs, opt = {}) {
    const q = opt.q || 2;
    const quanta = opt.quanta || [2, 4, 8];
    const boostEvery = opt.boost || 0;

    const ps = procs.map((p, i) => ({
      id: p.id, arrival: p.arrival, burst: p.burst, idx: i,
      rem: p.burst, first: -1, done: -1, level: 0,
    }));
    const byId = Object.fromEntries(ps.map((p) => [p.id, p]));
    const blocks = [];
    const ticks = [];       // {t, id|null, level, rem, readyIds}
    const snapshots = [];   // MLFQ adım görüntüleri (tick t sırasında ve sonrasında)
    let t = 0;
    let completed = 0;
    let demotions = 0, boosts = 0;

    const openBlock = (id, level) => {
      const last = blocks[blocks.length - 1];
      if (last && last.id === id && last.level === level && last.end === t) last.end = t + 1;
      else blocks.push({ id, start: t, end: t + 1, level });
    };

    const runOneTick = (p, readyIds) => {
      if (p.first < 0) p.first = t;
      p.rem--;
      ticks.push({ t, id: p.id, level: p.level, rem: p.rem, readyIds });
      openBlock(p.id, p.level);
      t++;
      if (p.rem === 0) { p.done = t; completed++; return true; }
      return false;
    };

    const idleTick = () => {
      ticks.push({ t, id: null, level: 0, rem: 0, readyIds: [] });
      t++;
    };

    if (algo === "FIFO" || algo === "SJF") {
      const left = ps.slice();
      while (left.length) {
        const ready = left.filter((p) => p.arrival <= t);
        if (!ready.length) { idleTick(); continue; }
        const pick = algo === "FIFO"
          ? ready.sort((a, b) => a.arrival - b.arrival || a.idx - b.idx)[0]
          : ready.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival || a.idx - b.idx)[0];
        left.splice(left.indexOf(pick), 1);
        while (pick.rem > 0) {
          const waiting = left.filter((x) => x.arrival <= t).map((x) => x.id);
          runOneTick(pick, waiting);
        }
      }
    } else if (algo === "STCF") {
      while (completed < ps.length) {
        const ready = ps.filter((p) => p.arrival <= t && p.rem > 0);
        if (!ready.length) { idleTick(); continue; }
        ready.sort((a, b) => a.rem - b.rem || a.arrival - b.arrival || a.idx - b.idx);
        const pick = ready[0];
        const waiting = ready.slice(1).map((x) => x.id);
        runOneTick(pick, waiting);
      }
    } else if (algo === "RR") {
      const pending = ps.slice().sort((a, b) => a.arrival - b.arrival || a.idx - b.idx);
      let ai = 0;
      const queue = [];
      let cur = null, qLeft = 0;
      while (completed < ps.length) {
        while (ai < pending.length && pending[ai].arrival <= t) queue.push(pending[ai++]);
        if (!cur) {
          if (!queue.length) { idleTick(); continue; }
          cur = queue.shift();
          qLeft = q;
        }
        const waiting = queue.map((x) => x.id);
        const finished = runOneTick(cur, waiting);
        qLeft--;
        while (ai < pending.length && pending[ai].arrival <= t) queue.push(pending[ai++]);
        if (finished) { cur = null; }
        else if (qLeft === 0) { queue.push(cur); cur = null; }
      }
    } else if (algo === "MLFQ") {
      const pending = ps.slice().sort((a, b) => a.arrival - b.arrival || a.idx - b.idx);
      let ai = 0;
      const levels = [[], [], []];
      let cur = null, qLeft = 0, qTotal = quanta[0];

      while (completed < ps.length) {
        let boostedNow = false;
        let demotedId = null;
        let demotedTo = -1;

        // Priority Boost: çalışan süreç dahil herkes Q0'a döner
        if (boostEvery > 0 && t > 0 && t % boostEvery === 0) {
          const all = [];
          if (cur) { all.push(cur); cur = null; qLeft = 0; }
          for (let l = 0; l < 3; l++) { all.push(...levels[l]); levels[l] = []; }
          if (all.length > 0) {
            all.sort((a, b) => a.arrival - b.arrival || a.idx - b.idx);
            for (const p of all) { p.level = 0; levels[0].push(p); }
            boosts++;
            boostedNow = true;
          }
        }

        while (ai < pending.length && pending[ai].arrival <= t) {
          const p = pending[ai++];
          p.level = 0;
          levels[0].push(p);
        }

        if (!cur) {
          const lv = levels.findIndex((l) => l.length);
          if (lv < 0) {
            snapshots.push({
              t, running: null, runLevel: -1, qUsed: 0, qTotal: 0,
              queues: levels.map((l) => l.map((p) => p.id)),
              boostedNow, demotedId: null, demotedTo: -1,
            });
            idleTick();
            continue;
          }
          cur = levels[lv].shift();
          qTotal = quanta[cur.level] || quanta[0];
          qLeft = qTotal;
        }

        const runId = cur.id;
        const runLevel = cur.level;
        const qUsedBefore = qTotal - qLeft;
        // Kuyruk görüntüsünü bu tick başlangıcı için kaydet (çalışan + kuyruklardakiler)
        const queuesStart = levels.map((l) => l.map((p) => p.id));

        const waiting = levels.flat().map((x) => x.id);
        const finished = runOneTick(cur, waiting);
        qLeft--;

        // Yeni gelenleri t sonrası için sıraya ekle
        while (ai < pending.length && pending[ai].arrival <= t) {
          const p = pending[ai++];
          p.level = 0;
          levels[0].push(p);
        }

        if (finished) {
          cur = null;
        } else if (qLeft === 0) {
          if (cur.level < 2) {
            cur.level++;
            demotions++;
            demotedId = cur.id;
            demotedTo = cur.level;
          }
          levels[cur.level].push(cur);
          cur = null;
        } else {
          // Daha yüksek kuyrukta yeni gelen/boostlanan varsa kes (preempt)
          const higherNonEmpty = levels.slice(0, cur.level).some((l) => l.length > 0);
          if (higherNonEmpty) {
            levels[cur.level].unshift(cur);
            cur = null;
          }
        }

        snapshots.push({
          t: t - 1,
          running: runId,
          runLevel,
          qUsed: qUsedBefore + 1,
          qTotal,
          queues: queuesStart,
          queuesAfter: levels.map((l) => l.map((p) => p.id)),
          boostedNow,
          demotedId,
          demotedTo,
        });
      }
    }

    const perProc = ps.map((p) => ({
      id: p.id,
      arrival: p.arrival,
      burst: p.burst,
      first: p.first,
      done: p.done,
      turnaround: p.done - p.arrival,
      response: p.first - p.arrival,
      waiting: p.done - p.arrival - p.burst,
    }));
    const avg = (k) => perProc.reduce((s, x) => s + x[k], 0) / (perProc.length || 1);
    const total = t;

    return {
      algo, blocks, ticks, snapshots,
      perProc, total,
      avgTurnaround: avg("turnaround"),
      avgResponse: avg("response"),
      avgWaiting: avg("waiting"),
      contextSwitches: Math.max(0, blocks.length - ps.length),
      demotions, boosts,
    };
  }

  // ---------------- gantt çizimi (playhead destekli) ----------------
  function ganttHtml(res, procs, curT = null) {
    const total = Math.max(1, res.total);
    const unit = Math.max(22, Math.min(54, 620 / total));
    const W = total * unit;

    const blocks = res.blocks.map((b) => {
      const c = b.id ? colorOf(b.id, procs) : "#ddd";
      const w = (b.end - b.start) * unit;
      const label = b.id || "boşta";
      let cls = b.id ? "blk" : "blk idle";
      if (curT !== null) {
        if (b.start > curT) cls += " dim";
        else if (curT >= b.start && curT < b.end) cls += " now";
      }
      return `<div class="${cls}" style="left:${b.start * unit}px;width:${w}px;background:${c}"
        title="${label} · ${b.start}–${b.end}" aria-label="${label}, ${b.start} ile ${b.end} arası">${w > 13 ? label : ""}</div>`;
    }).join("");

    const step = total <= 24 ? 1 : total <= 48 ? 2 : Math.ceil(total / 24);
    let ticks = "";
    for (let i = 0; i <= total; i += step) {
      ticks += `<div class="tick" style="left:${i * unit}px">${i}</div>`;
    }
    const playhead = curT !== null
      ? `<div class="playhead" data-t="t=${curT}" style="left:${Math.min(total, curT) * unit}px"></div>`
      : "";

    return `<div class="gantt-wrap"><div class="gantt" style="width:${W}px">${ticks}${blocks}${playhead}</div></div>`;
  }

  function metricsHtml(res, procs) {
    const best = (v) => (v < 0.001 ? "good" : "");
    return `
      <div class="metrics">
        <div class="metric ${best(res.avgTurnaround)}"><b>${res.avgTurnaround.toFixed(1)}</b><small>Ort. tamamlanma</small></div>
        <div class="metric ${best(res.avgResponse)}"><b>${res.avgResponse.toFixed(1)}</b><small>Ort. yanıt</small></div>
        <div class="metric"><b>${res.avgWaiting.toFixed(1)}</b><small>Ort. bekleme</small></div>
      </div>
      <p class="hint">Bağlam geçişi: <b>${res.contextSwitches}</b> · Toplam süre: <b>${res.total}</b> birim</p>
      <table class="tbl" style="margin-top:8px">
        <thead><tr><th>Süreç</th><th>Geliş</th><th>Süre</th><th>Yanıt</th><th>Tamamlanma</th></tr></thead>
        <tbody>
          ${res.perProc.map((p) => `<tr>
            <td><span class="pdot" style="background:${colorOf(p.id, procs)}"></span><b>${p.id}</b></td>
            <td>${p.arrival}</td><td>${p.burst}</td><td>${p.response}</td><td>${p.turnaround}</td>
          </tr>`).join("")}
        </tbody>
      </table>`;
  }

  // ============================================================
  //  LAB 1 · GANTT LABORATUVARI
  // ============================================================
  window.LABS = window.LABS || {};
  window.LABS.sched = function (root, ctx) {
    let procs = withColors([
      { id: "P1", arrival: 0, burst: 8 },
      { id: "P2", arrival: 1, burst: 4 },
      { id: "P3", arrival: 2, burst: 2 },
      { id: "P4", arrival: 3, burst: 1 },
    ]);
    let algo = "FIFO";
    let q = 2;
    let ran = new Set();
    let res = null;
    let curT = 0;
    let playTimer = null;
    let speedMs = 260;

    function stopPlay() {
      clearInterval(playTimer);
      playTimer = null;
    }
    ctx.onLeave(stopPlay);

    root.innerHTML = `
      <div class="lab-head">
        <button class="iconbtn" id="back">←</button>
        <h2>Gantt Laboratuvarı</h2>
        <span class="xp">+${ctx.lesson.xp} XP</span>
      </div>

      <div class="lab-tabs" role="tablist" aria-label="Laboratuvar adımları">
        <button class="lab-tab active" data-tab="setup" role="tab" aria-selected="true">1 · Süreçler</button>
        <button class="lab-tab" data-tab="run" role="tab" aria-selected="false">2 · Algoritma</button>
        <button class="lab-tab" data-tab="result" role="tab" aria-selected="false">3 · Sonuç</button>
      </div>

      <section class="lab-tabpanel active" data-panel="setup">
        <div class="panel">
          <h3>1 · Süreçler</h3>
          <table class="tbl">
            <thead><tr><th></th><th>Geliş (arrival)</th><th>CPU süresi (burst)</th><th></th></tr></thead>
            <tbody id="rows"></tbody>
          </table>
          <div class="rowbtns">
            <button class="btn ghost small" id="add">+ Süreç ekle</button>
            <button class="btn ghost small" data-preset="klasik">Klasik örnek</button>
            <button class="btn ghost small" data-preset="konvoy">Konvoy etkisi</button>
            <button class="btn ghost small" data-preset="ayni">Aynı anda başlayan</button>
          </div>
          <p class="hint">Değerleri değiştirdiğinde Gantt şeması ve ortalamalar anında güncellenir.</p>
        </div>
      </section>

      <section class="lab-tabpanel" data-panel="run">
        <div class="panel">
          <h3>2 · Algoritma</h3>
          <div class="chips" id="algos">
            ${["FIFO", "SJF", "STCF", "RR", "MLFQ"].map((a) => `<button class="chip ${a === algo ? "active" : ""}" data-algo="${a}">${a}</button>`).join("")}
          </div>
          <div id="algoOpts"></div>
          <p class="hint">Algoritmayı seç, alttaki <b>▶ Çalıştır</b> düğmesine bas. Sonuç sekmesinde Gantt ve metrikler görünür.</p>
        </div>
      </section>

      <section class="lab-tabpanel" data-panel="result">
        <div id="out"></div>
      </section>

      <div class="lab-actionbar" role="toolbar" aria-label="Laboratuvar eylemleri">
        <button class="btn primary" id="run">▶ Çalıştır</button>
        <button class="icon-act" id="step" title="Bir adım ilerlet" aria-label="Bir adım ilerlet">⏭</button>
        <button class="icon-act" id="speedBtn" title="Oynatma hızı: 1x" aria-label="Oynatma hızı">1x</button>
        <button class="icon-act" id="cmp" title="Tüm algoritmaları kıyasla" aria-label="Tüm algoritmaları kıyasla">⚖</button>
        <button class="btn small" id="finish" disabled title="En az 2 algoritma çalıştır">Bitir</button>
      </div>
    `;

    const rowsEl = $("#rows", root);
    const outEl = $("#out", root);
    const tabs = $$(".lab-tab", root);
    const panels = $$(".lab-tabpanel", root);

    function setTab(name) {
      tabs.forEach((b) => {
        const on = b.dataset.tab === name;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", String(on));
      });
      panels.forEach((p) => p.classList.toggle("active", p.dataset.panel === name));
    }
    tabs.forEach((b) => { b.onclick = () => setTab(b.dataset.tab); });

    function drawRows() {
      rowsEl.innerHTML = procs.map((p, i) => `
        <tr data-i="${i}">
          <td><span class="pdot" style="background:${p.color || PALETTE[i % PALETTE.length]}"></span><b>${p.id}</b></td>
          <td><input type="number" min="0" max="40" value="${p.arrival}" data-k="arrival"></td>
          <td><input type="number" min="1" max="30" value="${p.burst}" data-k="burst"></td>
          <td><button class="del" title="Sil">✕</button></td>
        </tr>`).join("");
    }

    function drawOpts() {
      const o = $("#algoOpts", root);
      if (algo === "RR") {
        o.innerHTML = `<div class="rowbtns" style="align-items:center">
          <span class="hint" style="margin:0">Quantum:</span>
          <input type="number" id="quant" min="1" max="8" value="${q}" style="width:64px;padding:7px 8px;border:2px solid var(--line);border-radius:9px;font-weight:800">
        </div>`;
        $("#quant", root).oninput = (e) => {
          q = Math.max(1, +e.target.value || 1);
          refreshLive(false);
        };
      } else if (algo === "MLFQ") {
        o.innerHTML = `<p class="hint">Kuyruklar: Q0 (2t) → Q1 (4t) → Q2 (8t). Tam quantum harcayan süreç alt kuyruğa düşer. Ayrıntılı kuyruk görünümü için <b>MLFQ Simülatörü</b> dersini aç.</p>`;
      } else if (algo === "SJF" || algo === "STCF") {
        o.innerHTML = `<p class="hint">${algo === "SJF"
          ? "SJF kesintisizdir: seçilen iş bitene kadar çalışır."
          : "STCF kesintilidir: daha kısa kalan süreli iş gelirse CPU'yu devralır."}</p>`;
      } else {
        o.innerHTML = `<p class="hint">FIFO kesintisizdir: gelen iş sırayla, bitene kadar çalışır.</p>`;
      }
    }

    function compute(a) {
      return simulate(a, procs, { q, quanta: [2, 4, 8], boost: 0 });
    }

    function renderStage(tIdx) {
      const tick = res.ticks[Math.min(tIdx, Math.max(0, res.ticks.length - 1))];
      const stageEl = $("#cpuStage", outEl);
      const ganttHost = $("#ganttHost", outEl);
      const scrub = $("#schedScrub", outEl);
      const tLbl = $("#schedTime", outEl);
      if (!stageEl || !ganttHost) return;

      const finished = tIdx >= res.total;
      const activeHtml = finished
        ? `<span class="hint" style="margin:0;color:var(--green-d)">✅ Tüm süreçler tamamlandı!</span>`
        : tick && tick.id
          ? `<span class="cpu-pill" style="background:${colorOf(tick.id, procs)}">${tick.id} · kalan ${tick.rem}t</span>`
          : `<span class="hint" style="margin:0">CPU boşta (idle)</span>`;

      const readyIds = finished || !tick ? [] : tick.readyIds;
      const readyHtml = readyIds.length
        ? readyIds.map((id) => `<span class="pchip" style="background:${colorOf(id, procs)}">${id}</span>`).join("")
        : `<span class="hint" style="margin:0">Kuyruk boş</span>`;

      stageEl.innerHTML = `
        <div class="cpu-box"><small>CPU'da çalışan</small><div class="cpu-active">${activeHtml}</div></div>
        <div class="ready-box"><small>Hazır kuyruk (Ready)</small><div class="chips">${readyHtml}</div></div>`;

      ganttHost.innerHTML = ganttHtml(res, procs, finished ? res.total : tIdx);
      if (scrub) scrub.value = tIdx;
      if (tLbl) tLbl.textContent = `t = ${tIdx} / ${res.total}`;
    }

    function show(newRes, startT = null) {
      res = newRes;
      curT = startT !== null ? startT : res.total;
      outEl.innerHTML = `
        <div class="panel">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <h3 style="margin:0">${res.algo} · Gantt şeması</h3>
            <span id="schedTime" style="font-size:12px;font-weight:900;color:var(--blue)">t = ${curT} / ${res.total}</span>
          </div>
          <div class="cpu-stage" id="cpuStage"></div>
          <div id="ganttHost"></div>
          <input class="time-slider" id="schedScrub" type="range" min="0" max="${res.total}" value="${curT}">
          <div class="legend">
            ${procs.map((p, i) => `<span><i style="background:${p.color || PALETTE[i % PALETTE.length]}"></i>${p.id}</span>`).join("")}
            <span><i style="background:#ececec"></i>boşta</span>
          </div>
        </div>
        <div class="panel"><h3>Metrikler</h3>${metricsHtml(res, procs)}</div>`;

      renderStage(curT);
      $("#schedScrub", outEl).oninput = (e) => {
        stopPlay();
        curT = +e.target.value;
        renderStage(curT);
      };
    }

    function markRan(a) {
      ran.add(a);
      ctx.stats.runs = (ctx.stats.runs || 0) + 1;
      ctx.save();
      const btn = $("#finish", root);
      if (ran.size >= 2) {
        btn.disabled = false;
        btn.textContent = "Bitir ✓";
        btn.title = "Laboratuvarı tamamla (+" + ctx.lesson.xp + " XP)";
        btn.classList.add("ready");
      }
    }

    function refreshLive(showComment = true) {
      stopPlay();
      const r = compute(algo);
      show(r, r.total);
      if (showComment) {
        if (algo === "FIFO") ctx.react("thinking", "FIFO sırayla çalıştırır; konvoy etkisine dikkat et.");
        else if (algo === "SJF") ctx.react("happy", "SJF en kısa işi öne alır. Turnaround'a bak!");
        else if (algo === "STCF") ctx.react("happy", "STCF daha kısa iş gelince çalışanı kesip devralır.");
        else if (algo === "RR") ctx.react("thinking", `Quantum ${q}: küçükse yanıt süresi harika, büyükse FIFO'ya yaklaşır.`);
        else ctx.react("thinking", "MLFQ'da işler aşağı kuyruklara düşer; ayrıntı için MLFQ laboratuvarına bak.");
      }
    }

    function playAnim() {
      stopPlay();
      const r = compute(algo);
      markRan(algo);
      show(r, 0);
      setTab("result");
      curT = 0;
      playTimer = setInterval(() => {
        curT++;
        if (curT > res.total) {
          stopPlay();
          ctx.sfx("correct", 0.45);
          ctx.react("happy", `${algo} tamamlandı! Ort. Tamamlanma: ${res.avgTurnaround.toFixed(1)}, Ort. Yanıt: ${res.avgResponse.toFixed(1)}`);
          return;
        }
        ctx.sfx("step", 0.16);
        renderStage(curT);
      }, speedMs);
    }

    function compareAll() {
      stopPlay();
      const algos = ["FIFO", "SJF", "STCF", "RR", "MLFQ"];
      const results = algos.map((a) => compute(a));
      const bestT = Math.min(...results.map((r) => r.avgTurnaround));
      const bestR = Math.min(...results.map((r) => r.avgResponse));
      const maxT = Math.max(...results.map((r) => r.avgTurnaround), 1);
      const maxR = Math.max(...results.map((r) => r.avgResponse), 1);

      outEl.innerHTML = `
        <div class="panel">
          <h3>Algoritma kıyaslaması (Tamamlanma & Yanıt Süreleri)</h3>
          <div class="cmp-grid">
            <div class="cmp-card">
              <h4>⏱ Ort. Tamamlanma (Turnaround) ↓ daha iyi</h4>
              <div class="bars">
                ${results.map((r) => `
                  <div class="bar-row">
                    <span class="lbl">${r.algo}</span>
                    <span class="track"><i class="fill" style="width:${(r.avgTurnaround / maxT) * 100}%;
                      background:${r.avgTurnaround === bestT ? "var(--green)" : "var(--blue)"}"></i></span>
                    <span class="val">${r.avgTurnaround.toFixed(1)}</span>
                  </div>`).join("")}
              </div>
            </div>
            <div class="cmp-card">
              <h4>⚡ Ort. Yanıt Süresi (Response) ↓ daha iyi</h4>
              <div class="bars">
                ${results.map((r) => `
                  <div class="bar-row">
                    <span class="lbl">${r.algo}</span>
                    <span class="track"><i class="fill" style="width:${Math.max(4, (r.avgResponse / maxR) * 100)}%;
                      background:${r.avgResponse === bestR ? "var(--green)" : "var(--purple)"}"></i></span>
                    <span class="val">${r.avgResponse.toFixed(1)}</span>
                  </div>`).join("")}
              </div>
            </div>
          </div>

          <table class="tbl" style="margin-top:14px">
            <thead><tr><th>Algoritma</th><th>Ort. Tamamlanma</th><th>Ort. Yanıt</th><th>Ort. Bekleme</th><th>Geçiş</th></tr></thead>
            <tbody>
              ${results.map((r) => `<tr>
                <td><b>${r.algo}</b></td>
                <td style="color:${r.avgTurnaround === bestT ? "var(--green-d)" : "inherit"};font-weight:900">${r.avgTurnaround.toFixed(1)} ${r.avgTurnaround === bestT ? "🏆" : ""}</td>
                <td style="color:${r.avgResponse === bestR ? "var(--green-d)" : "inherit"};font-weight:900">${r.avgResponse.toFixed(1)} ${r.avgResponse === bestR ? "🏆" : ""}</td>
                <td>${r.avgWaiting.toFixed(1)}</td>
                <td>${r.contextSwitches}</td>
              </tr>`).join("")}
            </tbody>
          </table>
          <p class="hint">🏆 Yeşil = o metrikte en iyi. Dikkat: STCF/SJF turnaround'da, RR/MLFQ ise yanıt süresinde öne çıkar.</p>
        </div>`;

      setTab("result");
      ctx.react("excited", "İki grafik de hazır! Turnaround'da STCF/SJF, yanıt süresinde RR yarışıyor.");
      ctx.badge("kıyaslama", "Algoritma Kıyasçısı");
      markRan("compare");
    }

    // olaylar
    $("#back", root).onclick = () => { stopPlay(); go("home"); };
    $("#add", root).onclick = () => {
      if (procs.length >= 8) return ctx.toast("En fazla 8 süreç");
      procs.push({ id: "P" + (procs.length + 1), arrival: 0, burst: 3, color: nextColor(procs) });
      drawRows();
      refreshLive(false);
    };
    rowsEl.addEventListener("input", (e) => {
      const tr = e.target.closest("tr");
      if (!tr) return;
      const i = +tr.dataset.i;
      const k = e.target.dataset.k;
      if (!k) return;
      const v = Math.max(k === "burst" ? 1 : 0, Math.min(40, +e.target.value || 0));
      procs[i][k] = v;
      refreshLive(false);
    });
    rowsEl.addEventListener("click", (e) => {
      if (!e.target.classList.contains("del")) return;
      if (procs.length <= 1) return ctx.toast("En az 1 süreç gerekli");
      const i = +e.target.closest("tr").dataset.i;
      procs.splice(i, 1);
      procs.forEach((p, k) => (p.id = "P" + (k + 1)));
      drawRows();
      refreshLive(false);
    });
    $$("[data-preset]", root).forEach((b) => {
      b.onclick = () => {
        const p = b.dataset.preset;
        if (p === "klasik") procs = withColors([
          { id: "P1", arrival: 0, burst: 3 }, { id: "P2", arrival: 0, burst: 4 }, { id: "P3", arrival: 0, burst: 5 }]);
        if (p === "konvoy") procs = withColors([
          { id: "P1", arrival: 0, burst: 18 }, { id: "P2", arrival: 1, burst: 3 }, { id: "P3", arrival: 2, burst: 2 }]);
        if (p === "ayni") procs = withColors([
          { id: "P1", arrival: 0, burst: 7 }, { id: "P2", arrival: 0, burst: 2 },
          { id: "P3", arrival: 0, burst: 1 }, { id: "P4", arrival: 0, burst: 4 }]);
        drawRows();
        refreshLive(false);
        ctx.react("thinking", "Örnek yüklendi! Şimdi ▶ Çalıştır veya ⚖ kıyasla düğmesini kullan.");
      };
    });
    $$("[data-algo]", root).forEach((b) => {
      b.onclick = () => {
        algo = b.dataset.algo;
        $$("[data-algo]", root).forEach((x) => x.classList.toggle("active", x === b));
        drawOpts();
        markRan(algo);
        refreshLive(true);
      };
    });
    $("#run", root).onclick = playAnim;
    $("#step", root).onclick = () => {
      stopPlay();
      if (!res || res.algo !== algo) {
        res = compute(algo);
        markRan(algo);
        show(res, 0);
        setTab("result");
        return;
      }
      if (curT >= res.total) curT = 0;
      else curT++;
      setTab("result");
      renderStage(curT);
    };
    $("#speedBtn", root).onclick = () => {
      speedMs = speedMs === 260 ? 120 : 260;
      $("#speedBtn", root).textContent = speedMs === 120 ? "2x" : "1x";
      $("#speedBtn", root).title = "Oynatma hızı: " + (speedMs === 120 ? "2x" : "1x");
    };
    $("#cmp", root).onclick = compareAll;
    $("#finish", root).onclick = () => ctx.complete();

    drawRows();
    drawOpts();
    refreshLive(false);
    $("#finish", root).disabled = true;
    $("#finish", root).textContent = "Bitir";
    ctx.react("idle", "Süreçleri düzenle, sonra ▶ Çalıştır ile Gantt'ın akışını izle.");
  };

  // ============================================================
  //  LAB 2 · MLFQ SİMÜLATÖRÜ (kuyruk düşme & priority boost animasyonu)
  // ============================================================
  window.LABS.mlfq = function (root, ctx) {
    let procs = withColors([
      { id: "P1", arrival: 0, burst: 14 },
      { id: "P2", arrival: 0, burst: 6 },
      { id: "P3", arrival: 3, burst: 4 },
    ]);
    let boostOn = true;
    let boost = 12;
    let res = null;
    let timer = null;
    let curT = 0;
    let playing = false;

    function stop() {
      clearInterval(timer);
      timer = null;
      playing = false;
      const pb = $("#play", root);
      if (pb) pb.textContent = "▶▶ OYNAT";
    }
    ctx.onLeave(stop);

    root.innerHTML = `
      <div class="lab-head">
        <button class="iconbtn" id="back">←</button>
        <h2>MLFQ Simülatörü</h2>
        <span class="xp">+${ctx.lesson.xp} XP</span>
      </div>

      <div class="panel">
        <h3>1 · Süreçler</h3>
        <table class="tbl">
          <thead><tr><th></th><th>Geliş</th><th>CPU süresi</th><th></th></tr></thead>
          <tbody id="rows"></tbody>
        </table>
        <div class="rowbtns">
          <button class="btn ghost small" id="add">+ Süreç ekle</button>
          <button class="btn ghost small" data-p="mix">Uzun + Kısa işler</button>
          <button class="btn ghost small" data-p="starve">Açlık senaryosu</button>
        </div>
      </div>

      <div class="panel">
        <h3>2 · Kurallar ve Priority Boost</h3>
        <div class="chips">
          <span class="chip active">Q0 · quantum 2</span>
          <span class="chip active">Q1 · quantum 4</span>
          <span class="chip active">Q2 · quantum 8</span>
          <button class="chip active" id="boostToggle">⚡ Priority Boost: AÇIK</button>
        </div>
        <div class="rowbtns" id="boostRow" style="align-items:center">
          <span class="hint" style="margin:0">Boost aralığı: her</span>
          <input type="number" id="boost" min="4" max="50" step="2" value="${boost}"
            style="width:70px;padding:7px 8px;border:2px solid var(--line);border-radius:9px;font-weight:800">
          <span class="hint" style="margin:0">birimde bir tüm işler Q0'a döner</span>
        </div>
        <div class="rowbtns">
          <button class="btn primary small" id="play">▶▶ OYNAT</button>
          <button class="btn ghost small" id="stepB">◀</button>
          <button class="btn ghost small" id="stepF">▶</button>
          <button class="btn ghost small" id="run">↻ En Baştan</button>
        </div>
      </div>

      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <h3 style="margin:0">Kuyruk durumu & CPU</h3>
          <span id="tLabel" style="color:var(--blue);font-weight:900;font-size:13px">t = 0</span>
        </div>
        <div class="cpu-box" style="margin-bottom:10px" id="mlfqCpu"></div>
        <div class="queues" id="queues"></div>
        <div id="mlfqEvent"></div>
        <input class="time-slider" id="scrub" type="range" min="0" max="0" value="0">
        <p class="hint">Quantum bitince süreç alt kuyruğa düşer (↓). Priority Boost anında tüm bekleyenler tekrar <b>Q0</b>'a fırlar!</p>
      </div>

      <div id="out"></div>

      <div class="panel" style="text-align:center">
        <button class="btn primary wide" id="finish" disabled>LABORATUVARI TAMAMLA (+${ctx.lesson.xp} XP)</button>
      </div>
    `;

    const rowsEl = $("#rows", root);
    const outEl = $("#out", root);
    const qEl = $("#queues", root);
    const scrub = $("#scrub", root);
    const tLabel = $("#tLabel", root);

    function drawRows() {
      rowsEl.innerHTML = procs.map((p, i) => `<tr data-i="${i}">
        <td><span class="pdot" style="background:${p.color || PALETTE[i % PALETTE.length]}"></span><b>${p.id}</b></td>
        <td><input type="number" min="0" max="30" value="${p.arrival}" data-k="arrival"></td>
        <td><input type="number" min="1" max="30" value="${p.burst}" data-k="burst"></td>
        <td><button class="del" title="Sil">✕</button></td>
      </tr>`).join("");
    }

    function drawFrame(t) {
      curT = Math.max(0, Math.min(t, res.total));
      const finished = curT >= res.total;
      const snap = res.snapshots[Math.min(curT, Math.max(0, res.snapshots.length - 1))];

      // CPU kutusu
      const cpuEl = $("#mlfqCpu", root);
      if (finished || !snap || !snap.running) {
        cpuEl.innerHTML = `<small>CPU (aktif)</small><div class="cpu-active"><span class="hint" style="margin:0">${finished ? "✅ Tüm işler tamamlandı!" : "CPU boşta"}</span></div>`;
      } else {
        const pips = Array.from({ length: snap.qTotal }, (_, i) =>
          `<i class="q-pip ${i < snap.qUsed ? "used" : "on"}"></i>`).join("");
        cpuEl.innerHTML = `
          <small>CPU (aktif · Q${snap.runLevel})</small>
          <div class="cpu-active">
            <span class="cpu-pill" style="background:${colorOf(snap.running, procs)}">${snap.running} ▶ (Q${snap.runLevel})</span>
            <div class="q-pips" title="Quantum kullanımı">${pips}</div>
            <span class="hint" style="margin:0">${snap.qUsed}/${snap.qTotal}t</span>
          </div>`;
      }

      // Kuyruklar
      const queues = finished ? [[], [], []] : (snap ? snap.queues : [[], [], []]);
      const boostHit = !finished && snap && snap.boostedNow;
      qEl.innerHTML = [0, 1, 2].map((lv) => {
        const chips = queues[lv].map((id) => {
          const cls = boostHit && lv === 0 ? "pchip boosted" : "pchip";
          return `<span class="${cls}" style="background:${colorOf(id, procs)}">${id}</span>`;
        });
        if (!finished && snap && snap.runLevel === lv && snap.running) {
          chips.unshift(`<span class="pchip" style="background:${colorOf(snap.running, procs)};box-shadow:0 0 0 2.5px #fff,0 0 0 4.5px ${colorOf(snap.running, procs)}">${snap.running} ▶</span>`);
        }
        return `
        <div class="qline ${boostHit && lv === 0 ? "boost-hit" : ""}">
          <span class="tag">Q${lv} · ${[2, 4, 8][lv]}t</span>
          <span class="lane">${chips.join("") || '<span class="hint" style="margin:0;opacity:.6">boş</span>'}</span>
        </div>`;
      }).join("");

      // Olay bandı (boost / demote)
      const evEl = $("#mlfqEvent", root);
      if (!finished && snap && snap.boostedNow) {
        evEl.innerHTML = `<div class="event-banner boost">⚡ PRIORITY BOOST (t=${curT})! Tüm bekleyen süreçler en üst kuyruğa (Q0) yükseldi.</div>`;
      } else if (!finished && snap && snap.demotedId) {
        evEl.innerHTML = `<div class="event-banner demote">⬇️ ${snap.demotedId} quantumu tüketti → Q${snap.demotedTo} kuyruğuna düşüyor.</div>`;
      } else {
        evEl.innerHTML = "";
      }

      tLabel.textContent = `t = ${curT} / ${res.total}`;
      scrub.value = curT;

      const ganttHost = $("#mlfqGantt", outEl);
      if (ganttHost) ganttHost.innerHTML = ganttHtml(res, procs, curT);
    }

    function recompute(jumpTo = 0) {
      stop();
      res = simulate("MLFQ", procs, { quanta: [2, 4, 8], boost: boostOn ? boost : 0 });
      outEl.innerHTML = `
        <div class="panel">
          <h3>Gantt şeması (imleç ile senkron)</h3>
          <div id="mlfqGantt"></div>
          <div class="metrics" style="margin-top:10px">
            <div class="metric"><b>${res.demotions}</b><small>Alt kuyruğa düşme</small></div>
            <div class="metric good"><b>${res.boosts}</b><small>Priority Boost</small></div>
            <div class="metric"><b>${res.avgResponse.toFixed(1)}</b><small>Ort. yanıt</small></div>
          </div>
        </div>`;
      scrub.max = res.total;
      drawFrame(jumpTo);
    }

    function startPlay() {
      if (playing) { stop(); return; }
      if (!res) recompute(0);
      if (curT >= res.total) curT = 0;
      playing = true;
      $("#play", root).textContent = "⏸ DURAKLAT";
      $("#finish", root).disabled = false;
      ctx.badge("mlfq", "Kuyruk Ustası");

      timer = setInterval(() => {
        if (curT >= res.total) {
          stop();
          ctx.sfx("correct", 0.45);
          ctx.react("excited", boostOn
            ? `Simülasyon bitti! ${res.boosts} boost ile açlık önlendi.`
            : "Boost kapalıydı: alt kuyruktaki uzun işlerin nasıl geciktiğini gördün mü?");
          return;
        }
        drawFrame(curT);
        const snap = res.snapshots[curT];
        if (snap?.boostedNow) { ctx.sfx("boost", 0.5); ctx.react("excited", "⚡ Priority Boost! Herkes Q0'a fırladı!"); }
        else if (snap?.demotedId) { ctx.sfx("step", 0.24); ctx.react("thinking", `${snap.demotedId} quantumu bitirdi, Q${snap.demotedTo}'a düştü.`); }
        else {
          ctx.sfx("step", 0.13);
          if (!boostOn && snap?.queues[2]?.length > 0 && curT > 8) ctx.react("hungry", "Boost kapalı! Q2'deki işler açlık çekebilir…");
        }
        curT++;
      }, 320);
    }

    rowsEl.addEventListener("input", (e) => {
      const tr = e.target.closest("tr");
      const k = e.target.dataset.k;
      if (!tr || !k) return;
      procs[+tr.dataset.i][k] = Math.max(k === "burst" ? 1 : 0, Math.min(35, +e.target.value || 0));
      recompute(0);
    });
    rowsEl.addEventListener("click", (e) => {
      if (!e.target.classList.contains("del")) return;
      if (procs.length <= 1) return ctx.toast("En az 1 süreç gerekli");
      procs.splice(+e.target.closest("tr").dataset.i, 1);
      procs.forEach((p, k) => (p.id = "P" + (k + 1)));
      drawRows();
      recompute(0);
    });
    $("#add", root).onclick = () => {
      if (procs.length >= 6) return ctx.toast("En fazla 6 süreç");
      procs.push({ id: "P" + (procs.length + 1), arrival: 0, burst: 4, color: nextColor(procs) });
      drawRows();
      recompute(0);
    };
    $$("[data-p]", root).forEach((b) => {
      b.onclick = () => {
        if (b.dataset.p === "mix") {
          procs = withColors([{ id: "P1", arrival: 0, burst: 16 }, { id: "P2", arrival: 2, burst: 2 }, { id: "P3", arrival: 5, burst: 2 }]);
          boostOn = true; boost = 12;
        } else {
          procs = withColors([{ id: "P1", arrival: 0, burst: 18 }, { id: "P2", arrival: 2, burst: 3 }, { id: "P3", arrival: 4, burst: 3 }, { id: "P4", arrival: 6, burst: 3 }]);
          boostOn = false;
        }
        $("#boost", root).value = boost;
        $("#boostToggle", root).classList.toggle("active", boostOn);
        $("#boostToggle", root).textContent = boostOn ? "⚡ Priority Boost: AÇIK" : "⚡ Priority Boost: KAPALI";
        $("#boostRow", root).style.display = boostOn ? "flex" : "none";
        drawRows();
        recompute(0);
        ctx.react(boostOn ? "happy" : "hungry", boostOn ? "Uzun ve kısa işler birlikte: ▶▶ OYNAT'a bas!" : "Boost kapalı: açlık senaryosunu izle!");
      };
    });

    $("#boostToggle", root).onclick = () => {
      boostOn = !boostOn;
      $("#boostToggle", root).classList.toggle("active", boostOn);
      $("#boostToggle", root).textContent = boostOn ? "⚡ Priority Boost: AÇIK" : "⚡ Priority Boost: KAPALI";
      $("#boostRow", root).style.display = boostOn ? "flex" : "none";
      recompute(0);
      $("#finish", root).disabled = false;
    };
    $("#boost", root).oninput = (e) => {
      boost = Math.max(4, +e.target.value || 4);
      recompute(0);
    };

    $("#play", root).onclick = startPlay;
    $("#run", root).onclick = () => { recompute(0); startPlay(); };
    $("#stepB", root).onclick = () => { stop(); drawFrame(curT - 1); };
    $("#stepF", root).onclick = () => { stop(); $("#finish", root).disabled = false; drawFrame(curT + 1); };
    scrub.oninput = (e) => { stop(); $("#finish", root).disabled = false; drawFrame(+e.target.value); };
    $("#back", root).onclick = () => { stop(); go("home"); };
    $("#finish", root).onclick = () => ctx.complete();

    drawRows();
    recompute(0);
  };
})();
