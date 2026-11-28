/* Browser side of the starter-clip renderer. scripts/generate-starter-clips.mjs loads this file into a
   1080x1920 page, calls init(spec) once, then frame(t) for every frame. A frame depends only on t (seconds),
   so rendering the same spec twice gives the same video. */
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (k) => 1 - Math.pow(1 - clamp(k), 3);
  const ar = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
  const rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
  const S = (tag, attrs, parent) => {
    const el = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs || {})) el.setAttribute(key, String(value));
    if (parent) parent.appendChild(el);
    return el;
  };
  const D = (css, parent, text) => {
    const el = document.createElement("div");
    Object.assign(el.style, { position: "absolute" }, css || {});
    if (text !== undefined) el.textContent = text;
    if (parent) parent.appendChild(el);
    return el;
  };

  const FONT = {
    plex: "'Plex', sans-serif",
    cairo: "'Cairo', sans-serif",
    lalezar: "'Lalezar', sans-serif",
    reem: "'Reem', sans-serif",
  };

  const THEMES = {
    navy: { bg: ["#101a4a", "#03050f"], accent: "#fbbf24", ink: "#f8fafc", mute: "#a5b4fc", pale: "#1e293b", chipInk: "#0b1236" },
    teal: { bg: ["#0f5b56", "#041a19"], accent: "#fb923c", ink: "#ecfeff", mute: "#99f6e4", pale: "#134e4a", chipInk: "#041a19" },
    crimson: { bg: ["#2a0a10", "#050102"], accent: "#fb7185", ink: "#fff1f2", mute: "#fda4af", pale: "#3f0d17", chipInk: "#1a0307" },
    lavender: { bg: ["#f5f0ff", "#e2d8ff"], accent: "#7c3aed", ink: "#1e1b4b", mute: "#5b4bb5", pale: "#ffffff", chipInk: "#ffffff" },
    parchment: { bg: ["#f7ecd6", "#e4cc9e"], accent: "#8a4b1f", ink: "#3b2412", mute: "#6b4a2f", pale: "#fff8ea", chipInk: "#fff8ea" },
    sky: { bg: ["#1d4ed8", "#0b1f4d"], accent: "#fde68a", ink: "#f8fafc", mute: "#dbeafe", pale: "#e0f2fe", chipInk: "#0b1f4d" },
    violetNeon: { bg: ["#1b0a35", "#05020c"], accent: "#c084fc", ink: "#f5f3ff", mute: "#c4b5fd", pale: "#2e1065", chipInk: "#14072a" },
    pinkPaper: { bg: ["#fff7fb", "#ffe1f0"], accent: "#db2777", ink: "#3b0a2a", mute: "#9d174d", pale: "#ffffff", chipInk: "#ffffff" },
    goldBlack: { bg: ["#20180a", "#050505"], accent: "#f5c451", ink: "#fdf6e3", mute: "#d6b56a", pale: "#2a200c", chipInk: "#1a1405" },
    forest: { bg: ["#14532d", "#06190f"], accent: "#a3e635", ink: "#f0fdf4", mute: "#bbf7d0", pale: "#dcfce7", chipInk: "#06190f" },
    deepBlue: { bg: ["#0b2a66", "#010610"], accent: "#fcd34d", ink: "#eef6ff", mute: "#93c5fd", pale: "#dbeafe", chipInk: "#03112b" },
    cyanBlack: { bg: ["#0a2230", "#020509"], accent: "#22d3ee", ink: "#e0f7ff", mute: "#7dd3fc", pale: "#083344", chipInk: "#020509" },
  };

  const TPL = {};

  /* Space: the sun, an orbiting earth, and a light pulse that takes about 8 minutes 20 seconds to arrive. */
  TPL.orbit = ({ svg, ui, pal }) => {
    const cx = 540, cy = 1280, R = 300;
    const rnd = rng(11);
    const defs = S("defs", {}, svg);
    const sunGrad = S("radialGradient", { id: "sunGlow" }, defs);
    S("stop", { offset: "0", "stop-color": "#fff7d1" }, sunGrad);
    S("stop", { offset: "0.5", "stop-color": "#fbbf24" }, sunGrad);
    S("stop", { offset: "1", "stop-color": "#f97316", "stop-opacity": "0" }, sunGrad);
    for (let i = 0; i < 90; i++) {
      S("circle", { cx: rnd() * 1080, cy: rnd() * 1920, r: 0.8 + rnd() * 2.4, fill: "#ffffff", "fill-opacity": 0.25 + rnd() * 0.6 }, svg);
    }
    const glow = S("circle", { cx, cy, r: 210, fill: "url(#sunGlow)" }, svg);
    S("circle", { cx, cy, r: 105, fill: "#fbbf24" }, svg);
    S("ellipse", { cx, cy, rx: R, ry: R, fill: "none", stroke: pal.ink, "stroke-opacity": 0.22, "stroke-width": 3, "stroke-dasharray": "8 14" }, svg);
    const earth = S("circle", { r: 40, fill: "#38bdf8" }, svg);
    const land = S("ellipse", { rx: 17, ry: 11, fill: "#22c55e" }, svg);
    const beam = S("line", { stroke: "#fde68a", "stroke-width": 5, "stroke-linecap": "round", "stroke-opacity": 0 }, svg);
    const photon = S("circle", { r: 11, fill: "#ffffff", opacity: 0 }, svg);
    const clock = D({ left: "0", right: "0", top: "1640px", textAlign: "center", fontSize: "84px", fontWeight: "700", color: pal.accent, direction: "ltr", fontVariantNumeric: "tabular-nums" }, ui, "00:00");
    return (t) => {
      const angle = t * 0.3 - 1.4;
      const ex = cx + R * Math.cos(angle), ey = cy + R * Math.sin(angle);
      earth.setAttribute("cx", ex.toFixed(1));
      earth.setAttribute("cy", ey.toFixed(1));
      land.setAttribute("cx", (ex - 10).toFixed(1));
      land.setAttribute("cy", (ey + 6).toFixed(1));
      glow.setAttribute("r", (210 + 12 * Math.sin(t * 2)).toFixed(1));
      const p = prog(t, 1.0, 7.5);
      const sx = cx + 120;
      const px = lerp(sx, ex, p), py = lerp(cy, ey, p);
      beam.setAttribute("x1", sx);
      beam.setAttribute("y1", cy);
      beam.setAttribute("x2", px.toFixed(1));
      beam.setAttribute("y2", py.toFixed(1));
      beam.setAttribute("stroke-opacity", p > 0 ? 0.85 : 0);
      photon.setAttribute("cx", px.toFixed(1));
      photon.setAttribute("cy", py.toFixed(1));
      photon.setAttribute("opacity", p > 0 && p < 1 ? 1 : 0);
      const secs = Math.round(p * 500);
      clock.textContent = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
    };
  };

  /* Science: a thermometer fills to 100 degrees, then the water boils and steam rises. */
  TPL.thermo = ({ svg, ui, pal }) => {
    const x = 540, top = 380, bottom = 940, w = 110, bulbY = 1040;
    S("rect", { x: x - w / 2, y: top - 30, width: w, height: bottom - top + 60, rx: w / 2, fill: pal.ink, "fill-opacity": 0.07, stroke: pal.ink, "stroke-opacity": 0.45, "stroke-width": 5 }, svg);
    S("circle", { cx: x, cy: bulbY, r: 112, fill: pal.ink, "fill-opacity": 0.07, stroke: pal.ink, "stroke-opacity": 0.45, "stroke-width": 5 }, svg);
    const liquid = S("rect", { x: x - w / 2 + 14, y: bottom, width: w - 28, height: 0, rx: 34, fill: "#fb7185" }, svg);
    S("circle", { cx: x, cy: bulbY, r: 94, fill: "#fb7185" }, svg);
    for (let deg = 20; deg <= 100; deg += 20) {
      const y = bottom - ((deg - 20) / 80) * (bottom - top);
      S("line", { x1: x + w / 2 + 10, y1: y, x2: x + w / 2 + 42, y2: y, stroke: pal.ink, "stroke-opacity": 0.6, "stroke-width": 4 }, svg);
      D({ left: `${x + w / 2 + 56}px`, top: `${y - 28}px`, fontSize: "38px", color: pal.mute, direction: "ltr" }, ui, String(deg));
    }
    const readout = D({ left: "120px", top: "520px", fontSize: "150px", fontWeight: "700", color: pal.accent, direction: "ltr", fontVariantNumeric: "tabular-nums" }, ui, "٢٠°");
    const rnd = rng(5);
    const bubbles = [];
    for (let i = 0; i < 18; i++) {
      bubbles.push({ el: S("circle", { r: 5 + rnd() * 9, fill: "#ffffff", "fill-opacity": 0 }, svg), ox: (rnd() - 0.5) * 60, ph: rnd(), sp: 90 + rnd() * 120 });
    }
    const steam = [0, 1, 2].map(() => S("path", { d: "M0 0", fill: "none", stroke: pal.ink, "stroke-opacity": 0, "stroke-width": 8, "stroke-linecap": "round" }, svg));
    return (t) => {
      const T = 20 + 80 * ease(prog(t, 0.8, 6.0));
      const h = ((T - 20) / 80) * (bottom - top);
      liquid.setAttribute("y", (bottom - h).toFixed(1));
      liquid.setAttribute("height", h.toFixed(1));
      readout.textContent = `${ar(Math.round(T))}°`;
      const boil = prog(t, 6.0, 7.0);
      const span = bottom - top - 40;
      for (const b of bubbles) {
        const y = bottom - 20 - ((t * b.sp + b.ph * span) % span);
        b.el.setAttribute("cx", (x + b.ox).toFixed(1));
        b.el.setAttribute("cy", y.toFixed(1));
        b.el.setAttribute("fill-opacity", (0.7 * boil).toFixed(3));
      }
      steam.forEach((p, i) => {
        const s = prog(t, 6.6 + i * 0.2, 9.0);
        const bx = x + (i - 1) * 42;
        const wave = Math.sin(t * 3 + i) * 20;
        p.setAttribute("d", `M ${bx} ${top - 50} C ${bx + wave} ${top - 110}, ${bx - wave} ${top - 170}, ${bx} ${top - 230}`);
        p.setAttribute("stroke-opacity", (0.4 * s).toFixed(3));
      });
    };
  };

  /* Health: a heartbeat trace is drawn across the screen while the heart pulses. */
  TPL.ecg = ({ svg, ui, pal, font }) => {
    const x0 = 70, x1 = 1010, base = 1180;
    for (let x = x0; x <= x1; x += 47) S("line", { x1: x, y1: 930, x2: x, y2: 1430, stroke: pal.ink, "stroke-opacity": 0.06, "stroke-width": 2 }, svg);
    for (let y = 930; y <= 1430; y += 50) S("line", { x1: x0, y1: y, x2: x1, y2: y, stroke: pal.ink, "stroke-opacity": 0.06, "stroke-width": 2 }, svg);
    const bump = (u, c, w, a) => a * Math.exp(-Math.pow((u - c) / w, 2));
    const beat = (u) => bump(u, 0.12, 0.035, 22) - bump(u, 0.3, 0.012, 26) + bump(u, 0.345, 0.008, 165) - bump(u, 0.385, 0.012, 34) + bump(u, 0.62, 0.07, 46);
    const N = 1100, beats = 5;
    let d = "";
    for (let i = 0; i <= N; i++) {
      const x = x0 + ((x1 - x0) * i) / N;
      const u = ((i / N) * beats) % 1;
      d += `${i ? "L" : "M"}${x.toFixed(1)} ${(base - beat(u)).toFixed(1)}`;
    }
    const path = S("path", { d, fill: "none", stroke: pal.accent, "stroke-width": 9, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
    const len = path.getTotalLength();
    path.setAttribute("stroke-dasharray", `${len} ${len}`);
    const heart = S("path", { d: "M50 88 C15 60 0 40 0 25 C0 10 12 0 27 0 C37 0 46 6 50 14 C54 6 63 0 73 0 C88 0 100 10 100 25 C100 40 85 60 50 88 Z", fill: pal.accent }, svg);
    const bpm = D({ left: "0", right: "0", top: "1480px", textAlign: "center", fontSize: "90px", fontWeight: "700", color: pal.accent, opacity: 0, fontFamily: font }, ui, `${ar(72)}`);
    return (t) => {
      path.setAttribute("stroke-dashoffset", (len * (1 - ease(prog(t, 0.4, 4.2)))).toFixed(1));
      const pulse = Math.max(0, Math.sin(2 * Math.PI * 1.2 * t));
      heart.setAttribute("transform", `translate(540 900) scale(${(1.6 + 0.12 * pulse).toFixed(3)}) translate(-50 -50)`);
      bpm.style.opacity = String(prog(t, 3.6, 4.6));
    };
  };

  /* Math: a circle wrapped by a diameter; three diameters and a fraction lie along a line, giving pi. */
  TPL.pi = ({ svg, ui, pal, font }) => {
    const cx = 540, cy = 1080, r = 150, unit = 2 * r;
    const ring = S("circle", { cx, cy, r, fill: "none", stroke: pal.accent, "stroke-width": 12 }, svg);
    const C = 2 * Math.PI * r;
    ring.setAttribute("stroke-dasharray", `${C} ${C}`);
    const diameter = S("line", { x1: cx - r, y1: cy, x2: cx + r, y2: cy, stroke: pal.accent, "stroke-width": 8, "stroke-linecap": "round", opacity: 0 }, svg);
    const lineY = 1420, startX = cx - (Math.PI * unit) / 2;
    const bars = [0, 1, 2].map((i) => S("rect", { x: startX + i * unit, y: lineY, width: 0, height: 46, rx: 14, fill: pal.accent }, svg));
    const partWidth = 0.14159 * unit;
    const part = S("rect", { x: startX + 3 * unit, y: lineY, width: 0, height: 46, rx: 12, fill: pal.mute }, svg);
    const tags = [0, 1, 2].map((i) => D({ left: `${startX + i * unit}px`, top: `${lineY - 76}px`, width: `${unit}px`, textAlign: "center", fontSize: "42px", color: pal.mute, fontFamily: font, opacity: 0 }, ui, "قطر"));
    const partCenter = startX + 3 * unit + partWidth / 2;
    const partTag = D({ left: `${partCenter - 80}px`, top: `${lineY - 76}px`, width: "160px", textAlign: "center", fontSize: "42px", color: pal.mute, fontFamily: font, opacity: 0 }, ui, "٠٫١٤");
    const piLabel = D({ left: `${cx + 170}px`, top: `${cy - 110}px`, width: "240px", textAlign: "center", fontSize: "170px", fontWeight: "700", color: pal.ink, fontFamily: font, opacity: 0 }, ui, "π");
    return (t) => {
      ring.setAttribute("stroke-dashoffset", (C * (1 - ease(prog(t, 0.3, 1.9)))).toFixed(1));
      diameter.setAttribute("opacity", prog(t, 1.9, 2.4).toFixed(3));
      piLabel.style.opacity = String(prog(t, 0.6, 1.4));
      bars.forEach((b, i) => {
        b.setAttribute("width", ((unit - 8) * ease(prog(t, 2.6 + i * 0.6, 3.1 + i * 0.6))).toFixed(1));
      });
      tags.forEach((tag, i) => {
        tag.style.opacity = String(prog(t, 2.6 + i * 0.6, 3.0 + i * 0.6));
      });
      part.setAttribute("width", (partWidth * ease(prog(t, 4.4, 4.9))).toFixed(2));
      partTag.style.opacity = String(prog(t, 4.9, 5.4));
    };
  };

  /* History: a vertical timeline. Two events appear, then the gap between them is shown. */
  TPL.timeline = ({ svg, ui, pal, font }) => {
    const x = 300, y0 = 840, y1 = 1720, L = y1 - y0;
    const spine = S("line", { x1: x, y1: y0, x2: x, y2: y1, stroke: pal.accent, "stroke-width": 10, "stroke-linecap": "round" }, svg);
    spine.setAttribute("stroke-dasharray", `${L} ${L}`);
    const events = [
      { y: 1000, at: 1.3, year: "١٩٦١", text: "أول إنسان في الفضاء: يوري غاغارين" },
      { y: 1400, at: 4.0, year: "١٩٦٩", text: "أول إنسان على سطح القمر: نيل آرمسترونغ" },
    ];
    const dots = [];
    const labels = [];
    for (const e of events) {
      dots.push(S("circle", { cx: x, cy: e.y, r: 30, fill: pal.accent, "fill-opacity": 0, stroke: pal.bg[1], "stroke-width": 8 }, svg));
      const box = D({ left: `${x + 70}px`, top: `${e.y - 70}px`, width: "680px", direction: "rtl", textAlign: "right", opacity: 0 }, ui);
      D({ position: "relative", fontSize: "104px", fontWeight: "700", color: pal.accent, lineHeight: "1.1", fontFamily: font }, box, e.year);
      D({ position: "relative", fontSize: "48px", color: pal.ink, marginTop: "8px", lineHeight: "1.45", fontFamily: font }, box, e.text);
      labels.push(box);
    }
    const gap = D({ left: `${x + 70}px`, top: "1180px", width: "680px", direction: "rtl", textAlign: "right", fontSize: "56px", color: pal.mute, fontFamily: font, opacity: 0 }, ui, "٨ سنوات فقط بين الحدثين");
    return (t) => {
      spine.setAttribute("stroke-dashoffset", (L * (1 - ease(prog(t, 0.2, 1.6)))).toFixed(1));
      events.forEach((e, i) => {
        const k = prog(t, e.at, e.at + 0.5);
        dots[i].setAttribute("fill-opacity", k.toFixed(3));
        labels[i].style.opacity = String(k);
        labels[i].style.transform = `translateY(${((1 - ease(k)) * 24).toFixed(1)}px)`;
      });
      gap.style.opacity = String(prog(t, 6.4, 7.2));
    };
  };

  /* Geography: a climber walks up a mountain while the altitude counts up to 8849 metres. */
  TPL.elevation = ({ svg, ui, pal, font }) => {
    const base = 1720, peak = 900;
    const path = [[180, base], [380, 1420], [520, 1200], [640, peak], [760, 1210], [900, base]];
    S("polygon", { points: path.map((p) => p.join(",")).join(" "), fill: "#f8fafc", "fill-opacity": 0.92 }, svg);
    S("polygon", { points: "598,1010 640,900 682,1010 662,1036 640,1014 618,1036", fill: "#ffffff" }, svg);
    for (let m = 0; m <= 8000; m += 1000) {
      const y = base - (m / 8849) * (base - peak);
      S("line", { x1: 960, y1: y, x2: 990, y2: y, stroke: pal.ink, "stroke-opacity": 0.55, "stroke-width": 4 }, svg);
    }
    S("line", { x1: 960, y1: base, x2: 960, y2: peak, stroke: pal.ink, "stroke-opacity": 0.35, "stroke-width": 3 }, svg);
    const clouds = [0, 1, 2].map((i) => S("ellipse", { cy: 1100 + i * 120, rx: 150 - i * 20, ry: 42, fill: "#ffffff", "fill-opacity": 0.5 }, svg));
    const climber = S("circle", { r: 16, fill: pal.accent, stroke: "#ffffff", "stroke-width": 5 }, svg);
    const segLen = [];
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      const L = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      segLen.push(L);
      total += L;
    }
    const pointAt = (k) => {
      let target = k * total;
      for (let i = 1; i < path.length; i++) {
        const L = segLen[i - 1];
        if (target <= L) {
          const f = L === 0 ? 0 : target / L;
          return [lerp(path[i - 1][0], path[i][0], f), lerp(path[i - 1][1], path[i][1], f)];
        }
        target -= L;
      }
      return path[path.length - 1];
    };
    const alt = D({ left: "690px", top: "780px", fontSize: "96px", fontWeight: "700", color: pal.accent, fontFamily: font, direction: "rtl" }, ui, "٠ م");
    return (t) => {
      const k = ease(prog(t, 1.0, 7.0));
      const [px, py] = pointAt(k);
      climber.setAttribute("cx", px.toFixed(1));
      climber.setAttribute("cy", py.toFixed(1));
      alt.textContent = `${ar(Math.round(k * 8849))} م`;
      clouds.forEach((c, i) => {
        const x = ((t * (30 + i * 12) + i * 400) % 1300) - 110;
        c.setAttribute("cx", x.toFixed(1));
      });
    };
  };

  /* AI: a question is typed on a neon card, then three chips explain how models learn. */
  TPL.typewriter = ({ svg, ui, pal, font, spec }) => {
    for (let x = 0; x <= 1080; x += 90) S("line", { x1: x, y1: 0, x2: x, y2: 1920, stroke: pal.accent, "stroke-opacity": 0.08, "stroke-width": 2 }, svg);
    for (let y = 0; y <= 1920; y += 90) S("line", { x1: 0, y1: y, x2: 1080, y2: y, stroke: pal.accent, "stroke-opacity": 0.08, "stroke-width": 2 }, svg);
    const card = D({ left: "80px", right: "80px", top: "380px", height: "660px", borderRadius: "40px", background: "rgba(8,4,22,0.78)", border: `3px solid ${pal.accent}`, boxShadow: `0 0 90px ${pal.accent}55`, padding: "70px 60px", boxSizing: "border-box", direction: "rtl", textAlign: "right", fontFamily: font, fontSize: "70px", lineHeight: "1.7", color: pal.ink }, ui);
    const typed = D({ position: "relative" }, card, "");
    const chips = ["أمثلة كثيرة", "بيانات ضخمة", "تخمين محسوب"].map((text) => D({ position: "relative", display: "inline-block", margin: "24px 14px 0 0", padding: "12px 28px", borderRadius: "999px", border: `2px solid ${pal.accent}`, color: pal.accent, fontSize: "40px", opacity: 0 }, card, text));
    const full = spec.headline;
    return (t) => {
      const n = Math.floor(prog(t, 0.5, 5.4) * full.length);
      const cursor = n < full.length || Math.floor(t * 2.5) % 2 === 0 ? "▍" : "";
      typed.textContent = full.slice(0, n) + cursor;
      chips.forEach((chip, i) => {
        chip.style.opacity = String(prog(t, 6.0 + i * 0.5, 6.6 + i * 0.5));
      });
    };
  };

  /* Math: a grid of numbers appears; the prime numbers light up one after another. */
  TPL.sieve = ({ ui, pal, font }) => {
    const cols = 6, rows = 8, size = 112, gap = 12;
    const x0 = (1080 - (cols * size + (cols - 1) * gap)) / 2, y0 = 800;
    const isPrime = (n) => {
      if (n < 2) return false;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
      return true;
    };
    const tiles = [];
    for (let i = 1; i <= cols * rows; i++) {
      const row = Math.floor((i - 1) / cols), col = (i - 1) % cols;
      const el = D({ left: `${x0 + col * (size + gap)}px`, top: `${y0 + row * (size + gap)}px`, width: `${size}px`, height: `${size}px`, borderRadius: "24px", display: "grid", placeItems: "center", fontSize: "50px", fontWeight: "700", color: pal.mute, border: `2px solid ${pal.accent}55`, fontFamily: font, transform: "scale(0)" }, ui, ar(i));
      tiles.push({ el, prime: isPrime(i) });
    }
    const primes = tiles.filter((tile) => tile.prime);
    return (t) => {
      tiles.forEach((tile, i) => {
        tile.el.style.transform = `scale(${ease(prog(t, 0.4 + i * 0.03, 0.9 + i * 0.03)).toFixed(3)})`;
      });
      primes.forEach((tile, k) => {
        const on = t > 3.4 + k * 0.4;
        tile.el.style.background = on ? pal.accent : "transparent";
        tile.el.style.color = on ? "#ffffff" : pal.mute;
        tile.el.style.borderColor = on ? pal.accent : `${pal.accent}55`;
      });
    };
  };

  /* Science: a periodic-table tile flips into view, showing the symbol Au and its Latin origin. */
  TPL.tile = ({ ui, pal, font }) => {
    const size = 540, x = (1080 - size) / 2, y = 360;
    const card = D({ left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px`, borderRadius: "44px", background: "linear-gradient(160deg, #3a2c0e, #0b0b0b 70%)", border: `5px solid ${pal.accent}`, boxShadow: `0 0 120px ${pal.accent}55`, transform: "rotateY(90deg)", transformStyle: "preserve-3d", color: pal.accent, direction: "ltr" }, ui);
    D({ left: "40px", top: "26px", fontSize: "76px", fontWeight: "700", fontFamily: FONT.plex }, card, "79");
    D({ left: "0", right: "0", top: "100px", textAlign: "center", fontSize: "250px", fontWeight: "700", lineHeight: "1", fontFamily: FONT.lalezar }, card, "Au");
    D({ left: "0", right: "0", bottom: "34px", textAlign: "center", fontSize: "96px", fontFamily: FONT.lalezar, direction: "rtl" }, card, "ذهب");
    const latin = D({ left: "0", right: "0", top: `${y + size + 60}px`, textAlign: "center", fontSize: "84px", fontWeight: "700", color: pal.ink, letterSpacing: "6px", opacity: 0, fontFamily: font, direction: "ltr" }, ui, "aurum");
    const bar = D({ left: `${x + size / 2 - 160}px`, top: `${y + size + 170}px`, width: "320px", height: "6px", borderRadius: "3px", background: pal.accent, transform: "scaleX(0)", transformOrigin: "left center" }, ui);
    return (t) => {
      card.style.transform = `rotateY(${((1 - ease(prog(t, 0.4, 1.6))) * 90).toFixed(2)}deg)`;
      latin.style.opacity = String(prog(t, 3.6, 4.4));
      bar.style.transform = `scaleX(${prog(t, 4.2, 5.4).toFixed(3)})`;
    };
  };

  /* Nature: inputs flow into a leaf, and sugar and oxygen flow out. */
  TPL.flow = ({ svg, ui, pal, font }) => {
    const cx = 540, cy = 640;
    const leaf = S("path", { d: "M0,-130 C120,-130 185,-45 185,0 C185,45 120,130 0,130 C-120,130 -185,45 -185,0 C-185,-45 -120,-130 0,-130 Z", transform: `translate(${cx} ${cy}) rotate(-18) scale(0.9)`, fill: pal.accent, opacity: 0 }, svg);
    const vein = S("path", { d: "M-140,0 L140,0", transform: `translate(${cx} ${cy}) rotate(-18) scale(0.9)`, stroke: pal.bg[1], "stroke-width": 7, "stroke-linecap": "round", opacity: 0 }, svg);
    const inputs = [["ضوء الشمس", 420], ["الماء", 640], ["ثاني أكسيد الكربون", 860]];
    const outputs = [["سكر", 440], ["أكسجين", 800]];
    const arrowIn = inputs.map(([, y]) => S("path", { d: `M340 ${y + 40} C 360 ${y + 40}, 360 ${cy}, ${cx - 166} ${cy}`, pathLength: "1", fill: "none", stroke: pal.accent, "stroke-width": 8, "stroke-linecap": "round", "stroke-dasharray": "1 1", "stroke-dashoffset": 1 }, svg));
    const arrowOut = outputs.map(([, y]) => S("path", { d: `M ${cx + 166} ${cy} C 740 ${cy}, 740 ${y + 40}, 760 ${y + 40}`, pathLength: "1", fill: "none", stroke: pal.accent, "stroke-width": 8, "stroke-linecap": "round", "stroke-dasharray": "1 1", "stroke-dashoffset": 1 }, svg));
    const boxes = [
      ...inputs.map(([text, y]) => D({ left: "40px", top: `${y}px`, width: "300px", padding: "20px 16px", borderRadius: "28px", background: pal.pale, color: pal.bg[1], fontSize: "42px", fontWeight: "700", textAlign: "center", fontFamily: font, opacity: 0 }, ui, text)),
      ...outputs.map(([text, y]) => D({ left: "760px", top: `${y}px`, width: "280px", padding: "20px 16px", borderRadius: "28px", background: pal.accent, color: pal.bg[1], fontSize: "42px", fontWeight: "700", textAlign: "center", fontFamily: font, opacity: 0 }, ui, text)),
    ];
    const place = (el, k) => {
      el.style.opacity = String(k);
      el.style.transform = `translateY(${((1 - k) * 24).toFixed(1)}px)`;
    };
    return (t) => {
      leaf.setAttribute("opacity", prog(t, 2.0, 2.8).toFixed(3));
      vein.setAttribute("opacity", (0.6 * prog(t, 2.4, 3.0)).toFixed(3));
      inputs.forEach((_, i) => {
        place(boxes[i], ease(prog(t, 0.4 + i * 0.35, 0.9 + i * 0.35)));
        arrowIn[i].setAttribute("stroke-dashoffset", (1 - prog(t, 1.0 + i * 0.35, 1.9 + i * 0.35)).toFixed(3));
      });
      outputs.forEach((_, j) => {
        place(boxes[inputs.length + j], ease(prog(t, 3.8 + j * 0.4, 4.3 + j * 0.4)));
        arrowOut[j].setAttribute("stroke-dashoffset", (1 - prog(t, 3.4 + j * 0.4, 4.2 + j * 0.4)).toFixed(3));
      });
    };
  };

  /* Geography: a rotating globe, lit on one side. The meridians turn, so the spin is visible. */
  TPL.globe = ({ svg, ui, pal, font }) => {
    const cx = 540, cy = 1300, R = 360;
    const defs = S("defs", {}, svg);
    const grad = S("radialGradient", { id: "globeGrad", cx: "35%", cy: "40%", r: "75%" }, defs);
    S("stop", { offset: "0", "stop-color": "#bae6fd" }, grad);
    S("stop", { offset: "0.55", "stop-color": "#2563eb" }, grad);
    S("stop", { offset: "1", "stop-color": "#0b1d4a" }, grad);
    const clip = S("clipPath", { id: "globeClip" }, defs);
    S("circle", { cx, cy, r: R }, clip);
    S("circle", { cx, cy, r: R + 22, fill: "none", stroke: pal.accent, "stroke-opacity": 0.3, "stroke-width": 16 }, svg);
    S("circle", { cx, cy, r: R, fill: "url(#globeGrad)" }, svg);
    const g = S("g", { "clip-path": "url(#globeClip)" }, svg);
    const meridians = [0, 1, 2, 3, 4, 5].map(() => S("ellipse", { cx, cy, rx: R, ry: R, fill: "none", stroke: "#e0f2fe", "stroke-opacity": 0.25, "stroke-width": 3 }, g));
    for (let k = -3; k <= 3; k++) {
      const dy = (k * R) / 4;
      const half = Math.sqrt(R * R - dy * dy);
      S("line", { x1: cx - half, y1: cy + dy, x2: cx + half, y2: cy + dy, stroke: "#e0f2fe", "stroke-opacity": 0.2, "stroke-width": 3 }, g);
    }
    S("rect", { x: cx, y: cy - R, width: R, height: 2 * R, fill: "#000000", "fill-opacity": 0.62 }, g);
    D({ left: `${cx - 380}px`, top: `${cy - R - 90}px`, width: "300px", textAlign: "center", fontSize: "48px", color: pal.accent, fontFamily: font }, ui, "نهار");
    D({ left: `${cx + 110}px`, top: `${cy - R - 90}px`, width: "300px", textAlign: "center", fontSize: "48px", color: pal.mute, fontFamily: font }, ui, "ليل");
    return (t) => {
      meridians.forEach((m, i) => {
        const ang = i * (Math.PI / 6) + t * 0.6;
        m.setAttribute("rx", Math.max(6, Math.abs(Math.cos(ang)) * R).toFixed(1));
      });
    };
  };

  /* Technology: light pulses travel along a glass fibre; the speed bars compare fibre and vacuum. */
  TPL.fiber = ({ svg, ui, pal, font }) => {
    const x0 = 80, x1 = 1000, yBand = 540, hBand = 84, span = x1 - x0;
    S("rect", { x: x0, y: yBand, width: span, height: hBand, rx: hBand / 2, fill: pal.accent, "fill-opacity": 0.12, stroke: pal.accent, "stroke-opacity": 0.6, "stroke-width": 3 }, svg);
    const rnd = rng(9);
    const pulses = [];
    for (let i = 0; i < 16; i++) pulses.push({ el: S("circle", { r: 9 + rnd() * 5, fill: pal.accent }, svg), ph: i / 16 });
    const yV = 820, yF = 940;
    D({ left: `${x0}px`, top: `${yV - 80}px`, fontSize: "46px", color: pal.mute, fontFamily: font }, ui, "في الفراغ: نحو ٣٠٠ ألف كم في الثانية");
    const barV = S("rect", { x: x0, y: yV, width: 0, height: 56, rx: 28, fill: pal.mute, "fill-opacity": 0.7 }, svg);
    D({ left: `${x0}px`, top: `${yF - 80}px`, fontSize: "46px", color: pal.accent, fontFamily: font }, ui, "داخل الألياف: نحو ٢٠٠ ألف كم في الثانية");
    const barF = S("rect", { x: x0, y: yF, width: 0, height: 56, rx: 28, fill: pal.accent }, svg);
    return (t) => {
      for (const p of pulses) {
        const u = (t * 0.45 + p.ph) % 1;
        p.el.setAttribute("cx", (x0 + 40 + u * (span - 80)).toFixed(1));
        p.el.setAttribute("cy", (yBand + hBand / 2).toFixed(1));
        p.el.setAttribute("opacity", Math.sin(Math.PI * u).toFixed(3));
      }
      barV.setAttribute("width", (span * ease(prog(t, 1.2, 2.6))).toFixed(1));
      barF.setAttribute("width", (span * 0.667 * ease(prog(t, 3.0, 4.4))).toFixed(1));
    };
  };

  let render = () => {};

  window.init = (spec) => {
    const pal = THEMES[spec.theme];
    const top = spec.layout === "top";
    $("bg").style.background = `radial-gradient(120% 80% at 50% ${top ? 75 : 35}%, ${pal.bg[0]} 0%, ${pal.bg[1]} 100%)`;
    $("stage").style.color = pal.ink;
    const chip = $("chip");
    chip.textContent = spec.categoryName;
    chip.style.background = pal.accent;
    chip.style.color = pal.chipInk;
    const text = $("text");
    if (top) {
      text.style.top = "250px";
      text.style.bottom = "auto";
    } else {
      text.style.bottom = "250px";
      text.style.top = "auto";
    }
    const head = $("head"), body = $("body");
    head.textContent = spec.headline;
    body.textContent = spec.body;
    head.style.fontFamily = FONT[spec.font];
    body.style.fontFamily = FONT[spec.font];
    head.style.fontWeight = spec.font === "lalezar" ? "400" : "700";
    head.style.color = pal.ink;
    body.style.color = pal.mute;
    if (spec.hideHead) head.style.display = "none";
    render = TPL[spec.template]({ svg: $("art"), ui: $("ui"), pal, font: FONT[spec.font], spec });
  };

  window.frame = (t) => {
    render(t);
    const h = ease(prog(t, 0.2, 1.0));
    const b = ease(prog(t, 0.45, 1.25));
    $("head").style.opacity = String(h);
    $("head").style.transform = `translateY(${((1 - h) * 26).toFixed(1)}px)`;
    $("body").style.opacity = String(b);
    $("body").style.transform = `translateY(${((1 - b) * 26).toFixed(1)}px)`;
    const f = t < 0.5 ? 1 - t / 0.5 : t > 9.5 ? (t - 9.5) / 0.5 : 0;
    $("fade").style.opacity = String(clamp(f));
  };
})();
