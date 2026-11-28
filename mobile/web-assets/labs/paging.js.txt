// ============================================================
//  LAB · Sanal Bellek / Sayfa Değiştirme
//  FIFO · LRU · Optimal · Clock  +  TLB  +  Belady grafiği
//  Mod: normal | "belady" (anomali görevi)
// ============================================================

(function () {
  const ALGOS = [
    { id: "FIFO", name: "FIFO" },
    { id: "LRU", name: "LRU" },
    { id: "OPT", name: "Optimal" },
    { id: "CLOCK", name: "Clock (2nd Chance)" },
  ];

  // ---------------- çekirdek simülasyon ----------------
  function simulatePaging(ref, F, algo) {
    const slots = new Array(F).fill(null);
    const meta = new Map(); // page -> {last, ref, loaded}
    const steps = [];
    let hand = 0;

    for (let i = 0; i < ref.length; i++) {
      const p = ref[i];
      const pos = slots.indexOf(p);
      let fault = false;
      let victim = null;
      let idx = pos;
      const handBefore = hand;

      if (pos >= 0) {
        const m = meta.get(p);
        m.last = i;
        m.ref = 1;
      } else {
        fault = true;
        idx = slots.indexOf(null);
        if (idx < 0) {
          if (algo === "FIFO") {
            let best = 0;
            for (let s = 1; s < F; s++) if (meta.get(slots[s]).loaded < meta.get(slots[best]).loaded) best = s;
            idx = best;
          } else if (algo === "LRU") {
            let best = 0;
            for (let s = 1; s < F; s++) if (meta.get(slots[s]).last < meta.get(slots[best]).last) best = s;
            idx = best;
          } else if (algo === "OPT") {
            let best = 0, bestNext = -1;
            for (let s = 0; s < F; s++) {
              const q = slots[s];
              let next = Infinity;
              for (let j = i + 1; j < ref.length; j++) if (ref[j] === q) { next = j; break; }
              if (next > bestNext) { bestNext = next; best = s; }
            }
            idx = best;
          } else { // CLOCK
            let guard = 0;
            while (guard++ < F * 4) {
              const q = slots[hand];
              if (meta.get(q).ref === 0) break;
              meta.get(q).ref = 0;
              hand = (hand + 1) % F;
            }
            idx = hand;
            hand = (hand + 1) % F;
          }
          victim = slots[idx];
          meta.delete(victim);
        }
        slots[idx] = p;
        meta.set(p, { last: i, ref: 1, loaded: i });
      }

      // Her slot için o anki meta bilgisini kopyala
      const slotMeta = slots.map((pg) => {
        if (pg == null) return null;
        const m = meta.get(pg);
        let nextUse = Infinity;
        for (let j = i + 1; j < ref.length; j++) if (ref[j] === pg) { nextUse = j + 1; break; }
        return { ref: m.ref, last: m.last + 1, loaded: m.loaded + 1, nextUse };
      });

      steps.push({
        i, page: p, fault, victim,
        slots: slots.slice(),
        slotMeta,
        idx,
        handBefore,
        hand,
      });
    }
    return { steps, faults: steps.filter((s) => s.fault).length, hits: steps.filter((s) => !s.fault).length, F, algo };
  }

  // TLB (4 giriş, LRU ile tahliye)
  function simulateTlb(ref, size = 4) {
    const entries = [];
    let hits = 0, misses = 0;
    const states = [];

    for (let i = 0; i < ref.length; i++) {
      const p = ref[i];
      const hit = entries.findIndex((e) => e.page === p) >= 0;
      if (hit) {
        const e = entries.find((x) => x.page === p);
        e.last = i;
        hits++;
      } else {
        misses++;
        if (entries.length >= size) {
          entries.sort((a, b) => a.last - b.last);
          entries.shift();
        }
        entries.push({ page: p, last: i });
      }
      states.push({ i, hit, list: entries.map((e) => e.page) });
    }
    return { hits, misses, states };
  }

  function faultsFor(ref, F, algo) {
    return simulatePaging(ref, F, algo).faults;
  }

  // ---------------- grafik (Belady + 4 algoritma) ----------------
  function drawChart(canvas, ref) {
    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || canvas.parentElement.clientWidth || 320;
    const cssH = 190;
    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    canvas.style.height = cssH + "px";
    const g = canvas.getContext("2d");
    g.scale(dpr, dpr);
    g.clearRect(0, 0, cssW, cssH);

    const series = {
      FIFO: { color: "#ff4b4b", data: [] },
      CLOCK: { color: "#ce82ff", data: [] },
      LRU: { color: "#1cb0f6", data: [] },
      OPT: { color: "#58cc02", data: [] },
    };
    const frames = [1, 2, 3, 4, 5, 6, 7];
    frames.forEach((f) => {
      for (const k of Object.keys(series)) series[k].data.push(faultsFor(ref, f, k));
    });

    const padL = 32, padR = 16, padT = 22, padB = 26;
    const w = cssW - padL - padR;
    const h = cssH - padT - padB;
    const maxY = Math.max(...Object.values(series).flatMap((s) => s.data), 2);

    g.strokeStyle = "#eef1f4";
    g.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (h * i) / 4;
      g.beginPath(); g.moveTo(padL, y); g.lineTo(padL + w, y); g.stroke();
      g.fillStyle = "#94a3b8";
      g.font = "bold 9px Nunito, sans-serif";
      g.fillText(String(Math.round(maxY - (maxY * i) / 4)), 6, y + 3);
    }

    const xOf = (i) => padL + (w * i) / (frames.length - 1);
    const yOf = (v) => padT + h - (h * v) / maxY;

    // Belady anomalisi bölgesi vurgusu
    const fifo = series.FIFO.data;
    for (let i = 1; i < fifo.length; i++) {
      if (fifo[i] > fifo[i - 1]) {
        const x1 = xOf(i - 1), x2 = xOf(i);
        g.fillStyle = "rgba(255,75,75,.11)";
        g.fillRect(x1, padT, x2 - x1, h);
        g.fillStyle = "#d33131";
        g.font = "900 9.5px Nunito, sans-serif";
        g.fillText("⚠️ Belady +" + (fifo[i] - fifo[i - 1]), x1 + 4, padT + 12);
      }
    }

    g.fillStyle = "#94a3b8";
    g.font = "bold 10px Nunito, sans-serif";
    frames.forEach((f, i) => g.fillText(f + "ç", xOf(i) - 6, cssH - 7));

    for (const [name, s] of Object.entries(series)) {
      g.strokeStyle = s.color;
      g.lineWidth = name === "FIFO" ? 2.8 : 2.1;
      g.beginPath();
      s.data.forEach((v, i) => (i ? g.lineTo(xOf(i), yOf(v)) : g.moveTo(xOf(i), yOf(v))));
      g.stroke();
      s.data.forEach((v, i) => {
        g.fillStyle = s.color;
        g.beginPath(); g.arc(xOf(i), yOf(v), name === "FIFO" ? 3.8 : 3, 0, Math.PI * 2); g.fill();
        if (name === "FIFO") {
          g.fillStyle = "#c92a2a";
          g.font = "900 9.5px Nunito, sans-serif";
          g.fillText(String(v), xOf(i) - 4, yOf(v) - 7);
        }
      });
    }
  }

  // ============================================================
  //  LAB
  // ============================================================
  window.LABS = window.LABS || {};
  window.LABS.paging = function (root, ctx) {
    const beladyMode = ctx.mode === "belady";
    let ref = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
    let F = 3;
    let algo = "FIFO";
    let tlbOn = false;
    let res = null;
    let tlb = null;
    let step = 0;
    let seenFrames = new Set([3]);
    let playTimer = null;

    function stopPlay() {
      clearInterval(playTimer);
      playTimer = null;
      const pb = $("#playBtn", root);
      if (pb) pb.textContent = "▶ Oynat";
    }
    ctx.onLeave(stopPlay);

    root.innerHTML = `
      <div class="lab-head">
        <button class="iconbtn" id="back">←</button>
        <h2>${beladyMode ? "Belady Anomalisi" : "Sayfa Değiştirme"}</h2>
        <span class="xp">+${ctx.lesson.xp} XP</span>
      </div>

      <div class="panel">
        <h3>1 · Referans dizisi (sanal sayfa istekleri)</h3>
        <input class="refstring" id="refInput" value="${ref.join(", ")}">
        <div class="rowbtns">
          <button class="btn ghost small" data-ref="belady">Belady Dizisi</button>
          <button class="btn ghost small" data-ref="local">Yerellik (Locality)</button>
          <button class="btn ghost small" data-ref="loop">Döngü (Thrashing)</button>
        </div>
      </div>

      <div class="panel">
        <h3>2 · Fiziksel çerçeve (Frame) & Algoritma</h3>
        <div class="chips" id="frames">
          ${[1, 2, 3, 4, 5, 6].map((f) => `<button class="chip ${f === F ? "active" : ""}" data-f="${f}">${f} çerçeve</button>`).join("")}
        </div>
        <h3 style="margin-top:14px">Algoritma</h3>
        <div class="chips" id="algos">
          ${ALGOS.map((a) => `<button class="chip ${a.id === algo ? "active" : ""}" data-a="${a.id}">${a.name}</button>`).join("")}
        </div>
      </div>

      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <h3 style="margin:0">3 · Canlı Bellek (RAM) & Zaman Çizelgesi</h3>
          <span style="font-size:12px;font-weight:900;color:var(--blue)" id="stepInfo">t = 1 / ${ref.length}</span>
        </div>
        <div id="liveStep"></div>
        <div class="rowbtns" style="align-items:center;margin-bottom:10px">
          <button class="btn primary small" id="playBtn">▶ Oynat</button>
          <button class="btn ghost small" id="prev">◀ Geri</button>
          <button class="btn ghost small" id="next">▶ İleri</button>
          <button class="chip" id="tlbBtn" style="margin-left:auto">TLB: kapalı</button>
        </div>
        <div class="memgrid" id="grid"></div>
        <div class="legend">
          <span><i style="background:#58cc02"></i>İsabet (Hit)</span>
          <span><i style="background:#ff4b4b"></i>Sayfa Hatası / Değişim</span>
          <span><i style="background:#eaf4ff"></i>RAM'deki diğer sayfalar</span>
        </div>
      </div>

      <div class="panel">
        <h3>İstatistik <span id="algoName" style="color:var(--blue)"></span></h3>
        <div class="metrics">
          <div class="metric bad"><b id="mFault">0</b><small>sayfa hatası</small></div>
          <div class="metric good"><b id="mHit">0</b><small>isabet (hit)</small></div>
          <div class="metric"><b id="mRate">0%</b><small>hata oranı</small></div>
        </div>
        <div id="tlbPanel"></div>
      </div>

      <div class="panel">
        <h3>${beladyMode ? "Belady Anomalisi: FIFO'da çerçeve ↑ iken hata ↑" : "Çerçeve sayısı — hata karşılaştırması"}</h3>
        <canvas id="chart"></canvas>
        <div class="legend">
          <span><i style="background:#ff4b4b"></i>FIFO</span>
          <span><i style="background:#ce82ff"></i>Clock</span>
          <span><i style="background:#1cb0f6"></i>LRU</span>
          <span><i style="background:#58cc02"></i>Optimal</span>
        </div>
        <p class="hint" id="chartNote"></p>
      </div>

      <div class="panel" style="text-align:center">
        <button class="btn primary wide" id="finish" ${beladyMode ? "disabled" : ""}>
          ${beladyMode ? "3 ve 4 ÇERÇEVEYİ KIYASLA" : "LABORATUVARI TAMAMLA (+" + ctx.lesson.xp + " XP)"}
        </button>
      </div>
    `;

    const gridEl = $("#grid", root);
    const chart = $("#chart", root);

    function parseRef() {
      const parts = $("#refInput", root).value.split(/[,\s]+/).map((x) => parseInt(x, 10)).filter((x) => !isNaN(x) && x >= 0);
      return parts.slice(0, 24);
    }

    function renderLiveStep() {
      const st = res.steps[step];
      const tlbSt = tlb.states[step];
      const msg = !st.fault
        ? `<span style="color:var(--green-d)">✅ İSABET (HIT): Sayfa ${st.page} zaten Çerçeve ${st.idx + 1}'de!</span>`
        : st.victim != null
          ? `<span style="color:var(--red-d)">💥 SAYFA HATASI (FAULT): Kurban <b>Sayfa ${st.victim}</b> diske atıldı → <b>Sayfa ${st.page}</b> Çerçeve ${st.idx + 1}'e yüklendi.</span>`
          : `<span style="color:var(--red-d)">💥 SAYFA HATASI (FAULT): <b>Sayfa ${st.page}</b> boş Çerçeve ${st.idx + 1}'e yüklendi.</span>`;

      const tlbLine = tlbOn
        ? `<div style="margin-top:4px;font-size:11.5px;font-weight:800;color:${tlbSt.hit ? "var(--green-d)" : "#7b4fa8"}">
            ${tlbSt.hit ? "⚡ TLB HIT: Sayfa tablosuna inmeden hızlı çeviri!" : "🔍 TLB MISS: Sayfa tablosuna bakıldı."}
          </div>`
        : "";

      const cards = st.slots.map((val, s) => {
        const m = st.slotMeta[s];
        const touched = s === st.idx;
        const cls = touched ? (st.fault ? "fault-slot" : "hit-slot") : "";
        const handCls = algo === "CLOCK" && st.hand === s ? "clock-hand" : "";
        let metaTxt = "boş";
        if (m) {
          if (algo === "CLOCK") metaTxt = `R = ${m.ref}`;
          else if (algo === "LRU") metaTxt = `son: t${m.last}`;
          else if (algo === "FIFO") metaTxt = `giriş: t${m.loaded}`;
          else metaTxt = m.nextUse === Infinity ? "sonraki: ∞" : `sonraki: t${m.nextUse}`;
        }
        return `
          <div class="frame-card ${cls} ${handCls}">
            <div class="f-lbl">Çerçeve ${s + 1}</div>
            <div class="f-val">${val == null ? "–" : val}</div>
            <div class="f-meta">${metaTxt}</div>
          </div>`;
      }).join("");

      $("#liveStep", root).innerHTML = `
        <div class="step-flow">
          <div class="req-badge"><small>SAYFA</small>${st.page}</div>
          <div style="font-size:12.5px;font-weight:800;line-height:1.4">
            ${msg}
            ${tlbLine}
          </div>
        </div>
        <div class="frames-row">${cards}</div>`;
    }

    function renderGrid() {
      const n = ref.length;
      const head = `<tr><th></th>${ref.map((p, i) => `<th data-step="${i}" style="cursor:pointer;${i === step ? "color:var(--blue);font-size:11px" : ""}">${i + 1}</th>`).join("")}</tr>`;
      const seq = `<tr><td class="cell" style="background:#fff;border:0;min-width:44px;font-size:10px;color:#94a3b8">istek</td>
        ${ref.map((p, i) => `<td data-step="${i}" class="cell ${i === step ? "cur" : ""}" style="cursor:pointer;background:#fff;border:0;color:${i === step ? "var(--blue)" : "#64748b"}">${p}</td>`).join("")}</tr>`;

      const slotsHtml = [];
      for (let s = 0; s < F; s++) {
        let row = `<tr><td class="cell" style="background:#fff;border:0;font-size:9.5px;color:#94a3b8;min-width:44px">kare ${s + 1}</td>`;
        for (let i = 0; i < n; i++) {
          const st = res.steps[i];
          const v = st.slots[s];
          const isCur = i === step;
          const isTouched = s === st.idx;
          let cls = v == null ? "cell" : "cell on";
          if (isTouched) cls += st.fault ? " target-fault" : " target-hit";
          row += `<td data-step="${i}" style="cursor:pointer" class="${cls} ${isCur ? "cur" : ""}">${v == null ? "–" : v}</td>`;
        }
        row += "</tr>";
        slotsHtml.push(row);
      }
      gridEl.innerHTML = `<table>${head}${seq}${slotsHtml.join("")}</table>`;
    }

    function renderStats() {
      const upTo = res.steps.slice(0, step + 1);
      const faults = upTo.filter((s) => s.fault).length;
      const hits = upTo.length - faults;
      $("#mFault", root).textContent = faults;
      $("#mHit", root).textContent = hits;
      $("#mRate", root).textContent = upTo.length ? Math.round((faults / upTo.length) * 100) + "%" : "0%";
      $("#algoName", root).textContent = "· " + algo;
      $("#stepInfo", root).textContent = `t = ${step + 1} / ${ref.length} · sayfa: ${ref[step]}`;

      if (tlbOn) {
        const st = tlb.states[step];
        const prefix = tlb.states.slice(0, step + 1);
        const th = prefix.filter((s) => s.hit).length;
        const hitPct = Math.round((th / prefix.length) * 100);
        $("#tlbPanel", root).innerHTML = `
          <div style="margin-top:10px;padding:10px 12px;background:#faf7ff;border:2px solid #efe6fb;border-radius:14px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <b style="font-size:11.5px;color:#7b4fa8">TLB Önbelleği · 4 giriş (LRU)</b>
              <span style="font-size:11.5px;font-weight:900;color:${st.hit ? "var(--green-d)" : "var(--red-d)"}">
                ${st.hit ? "TLB HIT ✓" : "TLB MISS ✗"}</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${st.list.map((p) => `<span class="pchip" style="background:#a877d8">Sayfa ${p}</span>`).join("") || '<span class="hint" style="margin:0">boş</span>'}
            </div>
            <div class="bar-row" style="margin-top:8px;grid-template-columns:76px 1fr 44px">
              <span class="lbl">TLB İsabet</span>
              <span class="track"><i class="fill" style="width:${hitPct}%;background:var(--purple)"></i></span>
              <span class="val">%${hitPct}</span>
            </div>
            <p class="hint" style="margin:6px 0 0">İsabet: <b>${th}</b> · Iskalama: <b>${prefix.length - th}</b></p>
          </div>`;
      } else {
        $("#tlbPanel", root).innerHTML = "";
      }
    }

    function renderAllStep() {
      renderLiveStep();
      renderGrid();
      renderStats();
    }

    function recompute() {
      res = simulatePaging(ref, F, algo);
      tlb = simulateTlb(ref, 4);
      step = Math.min(step, ref.length - 1);
      renderAllStep();
      drawChart(chart, ref);

      const f3 = faultsFor(ref, 3, "FIFO");
      const f4 = faultsFor(ref, 4, "FIFO");
      const anomaly = f4 > f3;
      $("#chartNote", root).innerHTML = anomaly
        ? `⚠️ <b>Belady Anomalisi yakalandı!</b> FIFO: 3 çerçeve → <b>${f3}</b> hata, 4 çerçeve → <b>${f4}</b> hata (RAM arttı ama hata da arttı!).`
        : `FIFO: 3 çerçeve → <b>${f3}</b> hata, 4 çerçeve → <b>${f4}</b> hata. Belady anomalisi için 'Belady Dizisi'ni dene.`;

      if (beladyMode) {
        const btn = $("#finish", root);
        if (seenFrames.has(3) && seenFrames.has(4) && algo === "FIFO") {
          btn.disabled = false;
          btn.textContent = "ANOMALİYİ GÖRDÜM · TAMAMLA (+" + ctx.lesson.xp + " XP)";
        }
      }
    }

    // olaylar
    $("#back", root).onclick = () => { stopPlay(); go("home"); };
    $("#refInput", root).onchange = () => {
      stopPlay();
      const r = parseRef();
      if (r.length < 4) return ctx.toast("En az 4 erişim gir");
      ref = r;
      step = 0;
      recompute();
    };
    $$("[data-ref]", root).forEach((b) => {
      b.onclick = () => {
        stopPlay();
        if (b.dataset.ref === "belady") ref = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
        if (b.dataset.ref === "local") ref = [1, 2, 1, 2, 3, 4, 3, 4, 1, 2, 3, 4];
        if (b.dataset.ref === "loop") ref = [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2];
        $("#refInput", root).value = ref.join(", ");
        step = 0;
        recompute();
      };
    });
    $$("#frames [data-f]", root).forEach((b) => {
      b.onclick = () => {
        stopPlay();
        F = +b.dataset.f;
        seenFrames.add(F);
        $$("#frames [data-f]", root).forEach((x) => x.classList.toggle("active", x === b));
        recompute();
        if (beladyMode) ctx.react("thinking", `${F} çerçeveyle FIFO: ${faultsFor(ref, F, "FIFO")} hata. Grafiğe bak.`);
      };
    });
    $$("#algos [data-a]", root).forEach((b) => {
      b.onclick = () => {
        stopPlay();
        algo = b.dataset.a;
        $$("#algos [data-a]", root).forEach((x) => x.classList.toggle("active", x === b));
        recompute();
        const names = {
          FIFO: "FIFO en eski gelen sayfayı atar.",
          LRU: "LRU en uzun süredir kullanılmayanı atar.",
          OPT: "Optimal geleceği bilir; kıyas ölçütüdür.",
          CLOCK: "Clock R=1 bitine ikinci şans verir, R=0 görünce çıkarır!",
        };
        ctx.react("thinking", names[algo]);
      };
    });
    gridEl.addEventListener("click", (e) => {
      const td = e.target.closest("[data-step]");
      if (!td) return;
      stopPlay();
      step = +td.dataset.step;
      renderAllStep();
    });
    $("#prev", root).onclick = () => { stopPlay(); step = Math.max(0, step - 1); renderAllStep(); };
    $("#next", root).onclick = () => {
      stopPlay();
      step = Math.min(ref.length - 1, step + 1);
      renderAllStep();
      ctx.sfx(res.steps[step].fault ? "error" : "correct", 0.28);
    };
    $("#playBtn", root).onclick = () => {
      if (playTimer) { stopPlay(); return; }
      if (step >= ref.length - 1) step = 0;
      renderAllStep();
      $("#playBtn", root).textContent = "⏸ Duraklat";
      playTimer = setInterval(() => {
        if (step >= ref.length - 1) {
          stopPlay();
          ctx.sfx("win", 0.45);
          ctx.react("happy", `${algo} tamamlandı: ${res.faults} sayfa hatası, ${res.hits} isabet!`);
          return;
        }
        step++;
        renderAllStep();
        ctx.sfx(res.steps[step].fault ? "error" : "step", res.steps[step].fault ? 0.25 : 0.18);
      }, 560);
    };
    $("#tlbBtn", root).onclick = () => {
      tlbOn = !tlbOn;
      $("#tlbBtn", root).textContent = "TLB: " + (tlbOn ? "açık" : "kapalı");
      $("#tlbBtn", root).classList.toggle("active", tlbOn);
      renderAllStep();
      if (tlbOn) {
        ctx.sfx("boost", 0.4);
        ctx.react("happy", "TLB devrede: önce önbelleğe bakıyoruz, yoksa sayfa tablosuna iniyoruz.");
        ctx.badge("tlb", "TLB Kâşifi");
      }
    };
    $("#finish", root).onclick = () => ctx.complete();

    recompute();
    ctx.react("idle", beladyMode
      ? "Hedef: FIFO'da 3 ve 4 çerçeveyi kıyasla. Grafikteki kırmızı Belady vurgusuna bak!"
      : "▶ Oynat'a bas ve sayfaların RAM çerçevelerine girişini canlı izle.");
  };
})();
