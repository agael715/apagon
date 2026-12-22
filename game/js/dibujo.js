// Dibujo de Apagón: la mansión en vista 3D. Cada cuarto se pinta dos veces (con y sin luz) y el relámpago mezcla una con otra.
(function () {
  const G = window.G, K = G.K, TAU = Math.PI * 2, D = G.Draw = {}, INK = '#140f26';
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1;
  // Cuarto girado 22°: las flechas siguen sintiéndose derechas y se ve la altura de las cosas
  const U = [0.927, 0.225], V = [-0.375, 0.556], WH = 1.62;
  const TH = [
    { a: '#a9a4e6', b: '#8f89d3', w1: '#7068ba', w2: '#5a51a0', tr: '#3d3674', s1: '#5a539c', s2: '#463f82', bg: ['#34326c', '#141230'], gl: '#cfd4ff' },
    { a: '#cf9b69', b: '#bd8857', w1: '#3f7a68', w2: '#306354', tr: '#214639', s1: '#8a5f3b', s2: '#6d4a2d', bg: ['#234a4c', '#0c1c22'], gl: '#ffe9c4' },
    { a: '#ece2cc', b: '#86b5ae', w1: '#cf7f63', w2: '#b1674e', tr: '#74402f', s1: '#8c7f6a', s2: '#6d6250', bg: ['#55323c', '#1d1018'], gl: '#fff1da' },
    { a: '#8b9ab6', b: '#7a89a6', w1: '#566684', w2: '#45536e', tr: '#2c374c', s1: '#525f7a', s2: '#404b62', bg: ['#263b52', '#0a141f'], gl: '#cfeaff' },
    { a: '#c49d7a', b: '#b28b69', w1: '#80604f', w2: '#6a4e40', tr: '#443026', s1: '#85644b', s2: '#694d39', bg: ['#4a3446', '#170f1a'], gl: '#ffe6d1' },
  ];
  let cv, c, vw = 0, vh = 0, dpr = 1, s = 100, ox = 0, oy = 0, time = 0, L = 0, shake = 0, lit = null, dark = null, room = null, run = null, dirty = true, eyes = [], decor = null, iris = 1, irisX = 0, irisY = 0, bolt = null, thunder = 0, candleA = 1;
  const parts = [], texts = [], puffs = [], rain = [], bits = [];
  const P = (a, b, z) => [ox + (a * U[0] + b * V[0]) * s, oy + (a * U[1] + b * V[1] - (z || 0)) * s];
  D.P = (a, b, z) => P(a, b, z);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), out3 = k => 1 - Math.pow(1 - k, 3), back = k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
  const poly = (x, p, f) => { x.beginPath(); for (const q of p) x.lineTo(q[0], q[1]); x.closePath(); x.fillStyle = f; x.fill(); };
  const quad = (x, a, b, w, h, f, z) => poly(x, [P(a, b, z), P(a + w, b, z), P(a + w, b + h, z), P(a, b + h, z)], f);
  const mix = (h1, h2, k) => { const f = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = f(h1), b = f(h2); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`; };
  const glowC = {}; const glow = col => { if (glowC[col]) return glowC[col]; const g = document.createElement('canvas'); g.width = g.height = 128; const x = g.getContext('2d'), n = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, `rgba(${n},${Math.pow(1 - i / 8, 2)})`); x.fillStyle = q; x.fillRect(0, 0, 128, 128); return (glowC[col] = g); };
  const halo = (X, Y, rx, ry, col, a) => { if (a <= 0) return; c.globalAlpha = Math.min(1, a); c.drawImage(glow(col), X - rx, Y - ry, rx * 2, ry * 2); c.globalAlpha = 1; };

  D.init = canvas => { cv = canvas; c = cv.getContext('2d', { alpha: false }); D.resize(); addEventListener('resize', D.resize); for (let i = 0; i < 130; i++) rain.push({ x: Math.random(), y: Math.random(), z: 0.4 + Math.random() * 0.6 }); };
  D.resize = () => { dpr = Math.min(devicePixelRatio || 1, 2); vw = Math.max(320, innerWidth); vh = Math.max(240, innerHeight); cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); fit(); };
  function fit() {
    dirty = true; if (!room) return; const top = 78, bot = 34, w = room.C * U[0] - room.R * V[0], h = room.C * U[1] + room.R * V[1] + WH + 0.2;
    s = Math.min((vw - 60) / w, (vh - top - bot) / h, 150); ox = (vw - w * s) / 2 - room.R * V[0] * s; oy = top + (vh - top - bot - h * s) / 2 + WH * s;
  }
  // Coordenadas de pared: x a lo largo, y hacia arriba
  const onB = (x, f) => { x.save(); x.transform(U[0] * s, U[1] * s, 0, -s, ox, oy); f(x); x.restore(); };
  const onL = (x, f) => { x.save(); x.transform(V[0] * s, V[1] * s, 0, -s, ox, oy); f(x); x.restore(); };
  const onF = (x, f) => { x.save(); x.transform(U[0] * s, U[1] * s, V[0] * s, V[1] * s, ox, oy); f(x); x.restore(); };
  const R = (x, a, b, w, h, f, r) => { x.fillStyle = f; x.beginPath(); if (r) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); x.fill(); };
  const E = (x, a, b, rx, ry, f) => { x.fillStyle = f; x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, TAU); x.fill(); };

  // ---- adornos de pared (centrados en x, de abajo hacia arriba) ----
  const LOOK = [['#e6d5c5', '#6b3f5c', '#7a3040'], ['#d9e0c8', '#3a3f5c', '#2f4a6b'], ['#f0cfae', '#c9772f', '#3f6b4a'], ['#cfd6ea', '#d8d8e8', '#4a3a5c']];
  function painting(x, m, w, i) {
    const k = LOOK[i % 4], y = 0.62, h = 0.76, a = m - 0.31; R(x, a, y, 0.62, h, '#c98f4a', 0.03); R(x, a + 0.03, y + 0.03, 0.56, h - 0.06, '#e8b566', 0.02); R(x, a + 0.065, y + 0.065, 0.49, h - 0.13, '#3a2f5c');
    x.save(); x.beginPath(); x.rect(a + 0.065, y + 0.065, 0.49, h - 0.13); x.clip(); E(x, m, y + 0.06, 0.22, 0.2, k[2]); E(x, m, y + 0.4, 0.12, 0.155, k[0]); x.fillStyle = k[1]; x.beginPath();
    if (i % 4 === 0) { x.ellipse(m, y + 0.5, 0.135, 0.09, 0, 0, Math.PI); x.fill(); E(x, m, y + 0.62, 0.06, 0.06, k[1]); } else if (i % 4 === 1) { x.rect(m - 0.1, y + 0.52, 0.2, 0.13); x.rect(m - 0.16, y + 0.5, 0.32, 0.035); x.fill(); } else if (i % 4 === 2) { x.ellipse(m, y + 0.31, 0.11, 0.09, 0, 0, TAU); x.fill(); E(x, m, y + 0.36, 0.05, 0.03, k[0]); } else { x.ellipse(m, y + 0.5, 0.14, 0.08, 0, 0, Math.PI); x.fill(); E(x, m - 0.12, y + 0.4, 0.035, 0.1, k[1]); E(x, m + 0.12, y + 0.4, 0.035, 0.1, k[1]); }
    x.restore(); eyes.push({ w, x: m, y: y + 0.42, i });
  }
  function shelf(x, m) { R(x, m - 0.42, 0, 0.84, 1.36, '#5c3a22'); const col = ['#d1495b', '#e8b566', '#4f8fd6', '#7fb069', '#b07bd6', '#efe6d2']; const r = G.rng(Math.floor(m * 97) + 5); for (let j = 0; j < 4; j++) { const y = 0.06 + j * 0.325; R(x, m - 0.37, y, 0.74, 0.28, '#2e1c10'); let a = m - 0.36; while (a < m + 0.3) { const w = 0.045 + r() * 0.04, h = 0.17 + r() * 0.09; if (r() < 0.88) R(x, a, y, w, h, col[Math.floor(r() * 6)]); a += w + 0.006; } } }
  function pans(x, m) { R(x, m - 0.4, 1.28, 0.8, 0.035, '#4a3a34'); for (const [d, r, f] of [[-0.26, 0.12, '#5b6472'], [0.02, 0.09, '#d99a4a'], [0.27, 0.13, '#3f4652']]) { R(x, m + d - 0.012, 1.02, 0.024, 0.27, '#2c2622'); E(x, m + d, 0.95, r, r, f); E(x, m + d, 0.95, r * 0.7, r * 0.7, mixC(f)); } R(x, m - 0.42, 0, 0.84, 0.6, '#e9dfc9'); R(x, m - 0.45, 0.58, 0.9, 0.06, '#8a5a3a'); R(x, m - 0.36, 0.08, 0.32, 0.42, '#d3c6aa', 0.02); R(x, m + 0.04, 0.08, 0.32, 0.42, '#d3c6aa', 0.02); E(x, m - 0.08, 0.3, 0.02, 0.02, '#8a5a3a'); E(x, m + 0.08, 0.3, 0.02, 0.02, '#8a5a3a'); }
  const mixC = f => mix(f, '#ffffff', 0.18);
  function pipes(x, m) { x.lineCap = 'round'; x.strokeStyle = '#a8683f'; x.lineWidth = 0.09; x.beginPath(); x.moveTo(m - 0.5, 1.22); x.lineTo(m + 0.1, 1.22); x.lineTo(m + 0.1, 0.5); x.stroke(); x.strokeStyle = '#c98556'; x.lineWidth = 0.03; x.beginPath(); x.moveTo(m - 0.5, 1.24); x.lineTo(m + 0.08, 1.24); x.stroke(); R(x, m - 0.38, 0, 0.6, 0.62, '#7a4f30', 0.08); for (const y of [0.12, 0.42]) R(x, m - 0.4, y, 0.64, 0.06, '#3b4358'); x.strokeStyle = '#d1495b'; x.lineWidth = 0.035; x.beginPath(); x.arc(m + 0.1, 0.92, 0.1, 0, TAU); x.moveTo(m, 0.92); x.lineTo(m + 0.2, 0.92); x.moveTo(m + 0.1, 0.82); x.lineTo(m + 0.1, 1.02); x.stroke(); }
  function boxes(x, m) { R(x, m - 0.4, 0, 0.5, 0.44, '#c08d5c'); R(x, m - 0.19, 0, 0.09, 0.44, '#e3c08e'); R(x, m - 0.28, 0.44, 0.38, 0.32, '#a87646'); R(x, m - 0.12, 0.44, 0.07, 0.32, '#d8b27e'); E(x, m + 0.27, 0.16, 0.14, 0.16, '#7e6fb0'); E(x, m + 0.27, 0.42, 0.09, 0.11, '#e6d5c5'); eyes.push({ w: x.__w, x: m + 0.27, y: 0.44, i: 9, k: 0.7 }); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 0.012; x.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 4 * Math.PI / 2; x.moveTo(m - 0.46, 1.6); x.lineTo(m - 0.46 + Math.cos(a) * 0.5, 1.6 - Math.sin(a) * 0.5); } for (const r of [0.18, 0.32, 0.44]) for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI / 2, b = (i + 1) / 4 * Math.PI / 2; x.moveTo(m - 0.46 + Math.cos(a) * r, 1.6 - Math.sin(a) * r); x.quadraticCurveTo(m - 0.46 + Math.cos((a + b) / 2) * r * 0.86, 1.6 - Math.sin((a + b) / 2) * r * 0.86, m - 0.46 + Math.cos(b) * r, 1.6 - Math.sin(b) * r); } x.stroke(); }
  function clock(x, m) { R(x, m - 0.2, 0, 0.4, 1.3, '#6b3f2a', 0.03); E(x, m, 1.28, 0.22, 0.16, '#6b3f2a'); E(x, m, 1.1, 0.15, 0.15, '#f5ead2'); R(x, m - 0.12, 0.16, 0.24, 0.66, '#35203a'); x.strokeStyle = INK; x.lineWidth = 0.02; x.beginPath(); x.moveTo(m, 1.1); x.lineTo(m, 1.21); x.moveTo(m, 1.1); x.lineTo(m + 0.07, 1.06); x.stroke(); x.strokeStyle = '#e8b566'; x.beginPath(); x.moveTo(m, 0.8); x.lineTo(m + 0.04, 0.36); x.stroke(); E(x, m + 0.04, 0.34, 0.05, 0.05, '#e8b566'); }
  const DECO = [clock, shelf, pans, pipes, boxes];
  function windowAt(x, a, w, on) {
    R(x, a - 0.06, 0.52, w + 0.12, 0.98, on ? '#322b63' : '#0a0916'); R(x, a, 0.58, w, 0.86, on ? '#eef6ff' : '#1d1f42');
    if (on) { x.fillStyle = '#ffc93c'; x.beginPath(); for (const q of [[0.62, 1.44], [0.34, 1.02], [0.5, 1.02], [0.3, 0.62], [0.7, 1.12], [0.54, 1.12], [0.8, 1.44]]) x.lineTo(a + q[0] * w, q[1]); x.closePath(); x.fill(); }
    x.fillStyle = on ? '#322b63' : '#0a0916'; x.fillRect(a + w / 2 - 0.02, 0.58, 0.04, 0.86); x.fillRect(a, 1.0, w, 0.04); R(x, a - 0.1, 0.46, w + 0.2, 0.07, on ? '#c9c4f2' : '#17152c');
  }

  // ---- cuarto fijo ----
  function plan() {
    const e = room.exit.c, free = []; for (let i = 0; i < room.C; i++) if (i !== e) free.push(i); let w = null; for (let i = 0; i < room.C - 1; i++) if (i !== e && i + 1 !== e && (w === null || Math.abs(i + 0.5 - room.C / 2) < Math.abs(w + 0.5 - room.C / 2))) w = i;
    decor = { win: w, back: free.filter(i => w === null || (i !== w && i !== w + 1)), rnd: room.seed % 7 };
  }
  function shell(x, on) {
    const t = TH[room.theme], C = room.C, Rr = room.R, col = (k) => on ? t[k] : mix(t[k], '#0d0b1c', k[0] === 'w' ? 0.9 : k === 'tr' ? 0.95 : 0.86);
    poly(x, [P(0, 0, WH), P(C, 0, WH), P(C, 0), P(0, 0)], col('w1')); poly(x, [P(0, 0, WH), P(0, Rr, WH), P(0, Rr), P(0, 0)], col('w2'));
    const wall = (n, b) => y => { y.fillStyle = col('tr'); y.globalAlpha = on ? 0.35 : 0.5; for (let i = 0; i < n; i++) if (room.theme === 3) { for (let j = 0; j < 5; j++) y.fillRect(i + (j % 2) * 0.5, 0.1 + j * 0.32, 0.02, 0.3); y.fillRect(i, 0.4, 1, 0.02); y.fillRect(i, 1.04, 1, 0.02); y.fillRect(i, 0.72, 1, 0.02); } else if (room.theme === 4) { for (let j = 0; j < 4; j++) y.fillRect(i, 0.36 + j * 0.34, 1, 0.022); } else for (const d of [0.25, 0.75]) y.fillRect(i + d - 0.09, 0.44, 0.18, 1.12); y.globalAlpha = 1; y.fillStyle = col('tr'); y.fillRect(0, 0, n, 0.1); if (room.theme !== 3) y.fillRect(0, 0.38, n, 0.05); y.fillRect(0, WH - 0.06, n, 0.06); if (room.theme === 4) for (let i = 0; i <= n; i++) y.fillRect(i - 0.05, 0, 0.1, WH); };
    onB(x, wall(C)); onL(x, wall(Rr)); if (on) eyes = [];
    if (decor.win !== null) onB(x, y => windowAt(y, decor.win + 0.32, 1.36, on));
    const deco = (y, m, i, w) => { y.__w = w; if ((i + decor.rnd) % 2) painting(y, m, w, i + decor.rnd); else DECO[room.theme](y, m); };
    const draw = y => decor.back.forEach((i, j) => deco(y, i + 0.5, j, 'b')), drawL = y => { for (let j = 0; j < Rr; j++) deco(y, j + 0.5, j + 1, 'l'); };
    if (on) { onB(x, draw); onL(x, drawL); } else { const keep = eyes; x.save(); onB(x, draw); onL(x, drawL); x.restore(); eyes = keep; poly(x, [P(0, 0, WH), P(C, 0, WH), P(C, 0), P(0, 0)], 'rgba(11,9,24,.9)'); poly(x, [P(0, 0, WH), P(0, Rr, WH), P(0, Rr), P(0, 0)], 'rgba(9,8,20,.92)'); if (decor.win !== null) onB(x, y => windowAt(y, decor.win + 0.32, 1.36, false)); }
    // puerta
    onB(x, y => { const a = room.exit.c + 0.1; R(y, a - 0.04, 0, 0.88, 1.3, on ? '#3b2748' : '#120d1c', 0.05); R(y, a + 0.04, 0, 0.72, 1.2, on ? '#ff9d4d' : '#7a4520', 0.04); R(y, a + 0.13, 0.06, 0.54, 1.05, on ? '#ffd9a0' : '#c47a37', 0.03); });
    // borde del piso
    poly(x, [P(0, Rr), P(C, Rr), P(C, Rr, -0.26), P(0, Rr, -0.26)], col('s1')); poly(x, [P(C, 0), P(C, Rr), P(C, Rr, -0.26), P(C, 0, -0.26)], col('s2'));
    for (let r = 0; r < Rr; r++) for (let a = 0; a < C; a++) {
      const f = (a + r) % 2 ? 'b' : 'a'; quad(x, a, r, 1.004, 1.004, col(f));
      onF(x, y => { y.strokeStyle = on ? 'rgba(20,12,40,.14)' : 'rgba(255,255,255,.028)'; y.lineWidth = 0.022; if (room.theme === 1 || room.theme === 4) { y.beginPath(); for (const d of [0.25, 0.5, 0.75]) { y.moveTo(a, r + d); y.lineTo(a + 1, r + d); } y.moveTo(a + (r % 2 ? 0.3 : 0.7), r + 0.25); y.lineTo(a + (r % 2 ? 0.3 : 0.7), r + 0.5); y.stroke(); } y.strokeRect(a + 0.02, r + 0.02, 0.96, 0.96); });
    }
    if (on) { onF(x, y => { if (decor.win !== null) { const a = decor.win + 0.4; y.beginPath(); for (const q of [[a, 0], [a + 1.2, 0], [a + 2.4, Math.min(Rr, 3.4)], [a + 1.2, Math.min(Rr, 3.4)]]) y.lineTo(Math.min(C, q[0]), q[1]); y.closePath(); y.fillStyle = 'rgba(255,255,255,.26)'; y.fill(); } y.fillStyle = 'rgba(20,10,40,.16)'; y.fillRect(0, 0, C, 0.12); y.fillRect(0, 0, 0.1, Rr); }); for (let r = 0; r < Rr; r++) for (let a = 0; a < C; a++) flat(x, a, r, run.cells[r * C + a]); }
  }
  // trampas a ras de piso (solo se ven con luz)
  function flat(x, a, r, t) {
    const Q = (f, m, z) => quad(x, a + m, r + m, 1 - 2 * m, 1 - 2 * m, f, z), m = 0.07;
    if (t === 'hoyo') { Q('#0a0716', m); poly(x, [P(a + m, r + m), P(a + 1 - m, r + m), P(a + 1 - m, r + 0.4), P(a + 0.36, r + 0.4)], '#3a3168'); poly(x, [P(a + m, r + m), P(a + 0.36, r + 0.4), P(a + 0.36, r + 1 - m), P(a + m, r + 1 - m)], '#2a234f'); quad(x, a + 0.36, r + 0.4, 0.57, 0.53, '#0a0716'); }
    if (t === 'pico') { Q('#3c3468', m); Q('#4d4482', m + 0.05); }
    if (t === 'podrida') { Q('#6e4b2e', 0.04); onF(x, y => { y.fillStyle = '#9a6f48'; for (const d of [0.08, 0.37, 0.66]) y.fillRect(a + 0.07, r + d, 0.86, 0.24); y.strokeStyle = '#22130a'; y.lineWidth = 0.045; y.lineJoin = 'round'; y.beginPath(); for (const q of [[0.12, 0.3], [0.32, 0.46], [0.42, 0.36], [0.6, 0.58], [0.9, 0.5]]) y.lineTo(a + q[0], r + q[1]); y.moveTo(a + 0.42, r + 0.36); y.lineTo(a + 0.5, r + 0.12); y.moveTo(a + 0.6, r + 0.58); y.lineTo(a + 0.52, r + 0.88); y.stroke(); }); }
    if (t === 'agua') { onF(x, y => { y.fillStyle = '#2f9fd6'; y.beginPath(); y.ellipse(a + 0.5, r + 0.5, 0.45, 0.42, 0.3, 0, TAU); y.fill(); y.fillStyle = '#6fd0f5'; y.beginPath(); y.ellipse(a + 0.48, r + 0.47, 0.34, 0.3, 0.3, 0, TAU); y.fill(); y.strokeStyle = '#e8fbff'; y.lineWidth = 0.045; y.lineCap = 'round'; y.beginPath(); y.moveTo(a + 0.3, r + 0.42); y.lineTo(a + 0.5, r + 0.36); y.moveTo(a + 0.5, r + 0.62); y.lineTo(a + 0.66, r + 0.56); y.stroke(); }); }
    if (t === 'fuego') { Q('#241c30', m); onF(x, y => { y.strokeStyle = '#7d7494'; y.lineWidth = 0.05; y.beginPath(); for (const d of [0.26, 0.42, 0.58, 0.74]) { y.moveTo(a + d, r + 0.14); y.lineTo(a + d, r + 0.86); } y.stroke(); y.strokeStyle = '#ff7a3c'; y.lineWidth = 0.045; y.beginPath(); y.arc(a + 0.5, r + 0.5, 0.27, 0, TAU); y.stroke(); }); }
  }
  function bake() {
    dirty = false; const mk = o => { const g = o || document.createElement('canvas'); g.width = cv.width; g.height = cv.height; const x = g.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return g; };
    lit = mk(lit); shell(lit.getContext('2d'), true); dark = mk(dark); shell(dark.getContext('2d'), false);
  }

  // ---- eventos ----
  const at = (a, b, z) => P(a + 0.5, b + 0.5, z || 0);
  function spray(X, Y, col, n, v, life, size, grav) { for (let i = 0; i < n && parts.length < 300; i++) { const a = Math.random() * TAU, w = v * (0.3 + Math.random()); parts.push({ x: X, y: Y, vx: Math.cos(a) * w, vy: Math.sin(a) * w * 0.7 - v * 0.5, l: life * (0.6 + Math.random() * 0.6), m: life, c: col, s: size * (0.5 + Math.random()), g: grav || 0 }); } }
  const say = (X, Y, t, col, z, d) => texts.push({ x: X, y: Y, t, c: col, z, d: d || 1.1, a: 0 });
  D.clear = () => { parts.length = texts.length = puffs.length = bits.length = 0; shake = 0; };
  G.on('cuarto', d => { run = d.run; room = d.room; D.clear(); plan(); fit(); });
  G.on('rayo', () => { shake = Math.max(shake, 9); thunder = 1; });
  G.on('rompe', d => { dirty = true; const q = at(d.c, d.r); spray(q[0], q[1], '#9a6f48', 12, 130, 0.7, 7, 500); });
  G.on('paso', p => { const q = at(p.fc, p.fr); puffs.push({ x: q[0], y: q[1], a: 0 }); });
  G.on('pared', () => { shake = Math.max(shake, 3); });
  G.on('toma', p => { const q = at(p.c, p.r, 1); say(q[0], q[1], '+1 cerillo', '#ffc93c', 24); });
  G.on('cerillo', () => { const p = run.p, q = at(p.c, p.r, 0.6); spray(q[0], q[1], '#ffc93c', 16, 170, 0.5, 5); });
  G.on('sincerillo', () => { const p = run.p, q = at(p.c, p.r, 1); say(q[0], q[1], 'Sin cerillos', '#c9c2ea', 20); });
  G.on('vela', () => { const q = at(room.exit.c, 0, 1.2); say(q[0], q[1], '¡Recuperas una vela!', '#ffc93c', 26, 1.4); });
  G.on('record', () => { say(vw / 2, vh * 0.3, '¡Nuevo récord!', '#ffc93c', 46, 1.6); });
  G.on('sombra', () => { const q = at(room.start.c, room.start.r, 1); say(q[0], q[1], '¡Algo sigue tus huellas!', '#ff7a8c', 24, 1.8); });
  G.on('cruza', () => { const q = at(room.exit.c, 0, 0.5); spray(q[0], q[1], '#ffd9a0', 26, 190, 0.9, 6); });
  G.on('muere', d => { shake = 16; const p = run.p, q = at(p.c, p.r, 0.3); if (d.why === 'pico') spray(q[0], q[1], '#ffffff', 22, 230, 0.8, 7, 400); if (d.why === 'fuego') spray(q[0], q[1], '#ff9d4d', 34, 240, 0.9, 7, -200); if (d.why === 'arana' || d.why === 'sombra') spray(q[0], q[1], d.why === 'arana' ? '#efeaff' : '#7a5bd6', 30, 230, 0.9, 7); });

  // ---- cosas que se levantan del piso ----
  function spikes(a, r, up) { const b = [[0.5, 0.24], [0.24, 0.5], [0.76, 0.5], [0.5, 0.76]]; for (const d of b) { const q = P(a + d[0], r + d[1]), w = s * 0.085, h = s * 0.44 * up; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(q[0] - w, q[1]); c.lineTo(q[0], q[1] - h); c.lineTo(q[0], q[1] + w * 0.5); c.fill(); c.fillStyle = '#b8b0ea'; c.beginPath(); c.moveTo(q[0] + w, q[1]); c.lineTo(q[0], q[1] - h); c.lineTo(q[0], q[1] + w * 0.5); c.fill(); } }
  function flames(a, r, k) { const q = at(a, r); for (const [z, col] of [[1, '#ff6a2c'], [0.7, '#ffb52e'], [0.4, '#fff3b0']]) { c.fillStyle = col; c.beginPath(); const w = s * 0.3 * z, h = s * 0.85 * z * k; c.moveTo(q[0] - w, q[1]); for (let i = 0; i <= 6; i++) { const f = i / 6, y = i % 2 ? h * (0.72 + 0.28 * Math.sin(time * 13 + i * 2 + a)) : h * 0.4; c.lineTo(q[0] - w + f * 2 * w + Math.sin(time * 9 + i) * 3, q[1] - y * Math.sin(Math.PI * (0.12 + f * 0.76))); } c.lineTo(q[0] + w, q[1]); c.quadraticCurveTo(q[0], q[1] + w * 0.6, q[0] - w, q[1]); c.fill(); } }
  function spider(q, L2, mv) {
    const p = at(q.c, q.r), k = s / 100, y = p[1] - 17 * k - Math.abs(Math.sin(time * 12)) * (mv ? 4 : 1) * k; if (L2 > 0.02) { c.globalAlpha = L2; c.strokeStyle = '#2a1838'; c.lineWidth = 4 * k; c.lineCap = 'round'; c.beginPath(); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const f = Math.sin(time * 14 + i * 1.7 + e) * (mv ? 5 : 1.5), X = p[0] + e * (24 + i * 4) * k, Y = p[1] + (-10 + i * 7 + f * 0.4) * k; c.moveTo(p[0] + e * 8 * k, y); c.quadraticCurveTo(p[0] + e * 20 * k, y - 22 * k, X + f * k * 0.5, Y); } c.stroke(); c.fillStyle = '#4d2f6b'; c.beginPath(); c.ellipse(p[0], y - 4 * k, 19 * k, 16 * k, 0, 0, TAU); c.fill(); c.fillStyle = '#d1495b'; c.beginPath(); c.ellipse(p[0], y - 12 * k, 6 * k, 4 * k, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
    halo(p[0], y, 34 * k, 26 * k, '#ff4f64', (1 - L2) * 0.55); for (const [e, z, d] of [[-7, 4.4, 0], [7, 4.4, 0], [-13, 2.4, -5], [13, 2.4, -5]]) { c.fillStyle = L2 > 0.5 ? '#fff' : '#ff5f6f'; c.beginPath(); c.arc(p[0] + e * k, y + d * k, z * k, 0, TAU); c.fill(); if (z > 3) { c.fillStyle = INK; c.beginPath(); c.arc(p[0] + e * k, y + d * k + 1 * k, 1.8 * k, 0, TAU); c.fill(); } }
  }
  function shade(X, Y, k, a) { c.save(); c.globalAlpha = a; c.translate(X, Y); c.scale(k, k); c.globalAlpha = a * 0.9; c.drawImage(glow('#7a4fe0'), -52, -90, 104, 124); c.globalAlpha = a; c.fillStyle = '#0d0818'; c.beginPath(); c.moveTo(-17, -30); c.bezierCurveTo(-18, -72, 18, -72, 17, -30); for (let i = 0; i <= 8; i++) c.lineTo(21 - i * 5.25, (i % 2 ? -8 : 4) + Math.sin(time * 6 + i) * 3); c.closePath(); c.fill(); c.fillStyle = '#ffffff'; for (const e of [-1, 1]) { c.beginPath(); c.moveTo(e * 3, -40); c.quadraticCurveTo(e * 12, -50, e * 13, -42); c.quadraticCurveTo(e * 8, -35, e * 3, -40); c.fill(); } c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-8, -28); for (let i = 1; i <= 6; i++) c.lineTo(-8 + i * 2.7, i % 2 ? -25 : -29); c.stroke(); c.restore(); }
  function footprint(i, a) { const q = run.trail[i], n = run.trail[i + 1]; if (!n) return; const p = at(q[0], q[1]), ang = Math.atan2((n[0] - q[0]) * U[1] + (n[1] - q[1]) * V[1], (n[0] - q[0]) * U[0] + (n[1] - q[1]) * V[0]), k = s / 100; c.globalAlpha = a; c.fillStyle = '#ffc93c'; for (const e of [-1, 1]) { c.beginPath(); c.ellipse(p[0] - Math.sin(ang) * e * 7 * k + Math.cos(ang) * e * 5 * k, p[1] + Math.cos(ang) * e * 6 * k + Math.sin(ang) * e * 4 * k, 8 * k, 4.5 * k, ang, 0, TAU); c.fill(); } c.globalAlpha = 1; }

  function hero(z) {
    const p = run.p, k = s / 64, a = Math.min(1, p.a), e = p.slide ? a : a * a * (3 - 2 * a); let x = p.fc + (p.c - p.fc) * e, y = p.fr + (p.r - p.fr) * e, zz = 0, al = 1, kk = k, o = { dir: p.dir, walk: p.slide ? 0 : a < 1 ? a : 0, t: time, scared: run.state === 'oscuro' ? run.near : 0, blink: time % 3.1 < 0.1, foot: p.steps % 2 };
    if (p.bump > 0) { const d = G.DIR[p.bd], f = Math.sin(p.bump / 0.18 * Math.PI) * 0.16; x += d[0] * f; y += d[1] * f; }
    if (run.state === 'entra') { const f = run.again ? 1 : clamp((run.t - 0.25) / 0.4, 0, 1); y += (1 - out3(f)) * 0.9; al = f; o.walk = f < 1 ? (f * 2) % 1 : 0; o.look = [0, -0.6]; o.dir = 'd'; }
    if (run.state === 'mira') { o.dir = 'd'; o.look = [Math.sin(run.t * 9), -0.7]; }
    if (run.state === 'sale') { const f = clamp(run.t / 0.55, 0, 1); y -= f * 0.75; al = 1 - clamp((run.t - 0.3) / 0.25, 0, 1); o.walk = (f * 3) % 1; o.dir = 'u'; }
    let soul = 0; if (run.state === 'muere' || run.state === 'fin') {
      const t = run.state === 'fin' ? 9 : run.t; o.dir = 'd'; o.scared = 3; o.scaredFace = true; o.walk = 0; x = p.c; y = p.r;
      if (run.why === 'hoyo') { const f = clamp((t - 0.35) / 0.5, 0, 1); zz = t < 0.35 ? Math.sin(t / 0.35 * Math.PI) * 0.12 : -f * f * 1.1; kk = k * (1 - f * 0.55); al = 1 - clamp((f - 0.5) / 0.5, 0, 1); }
      else if (run.why === 'pico') { zz = t < 0.6 ? Math.sin(Math.min(1, t / 0.6) * Math.PI) * 1.05 : 0; al = 1 - clamp((t - 0.45) / 0.15, 0, 1); soul = clamp((t - 0.55) / 1, 0, 1); }
      else if (run.why === 'fuego') { o.burnt = true; o.scared = t > 0.8 ? 0 : 3; o.blink = (t * 5) % 1 < 0.3; al = 1 - clamp((t - 1.3) / 0.2, 0, 1); }
      else { al = 1 - clamp((t - 0.12) / 0.2, 0, 1); soul = clamp((t - 0.2) / 1.2, 0, 1); }
    }
    const q = at(x, y); if (al > 0) { if (zz >= 0) { c.globalAlpha = 0.32 * al; c.fillStyle = '#000'; c.beginPath(); c.ellipse(q[0], q[1] + 1, 17 * k, 8 * k, 0, 0, TAU); c.fill(); } c.globalAlpha = al; const h = at(x, y, zz); G.person(c, h[0], h[1], kk * 0.98, z || (run.demo ? 'amarillo' : run.players ? ['amarillo', 'gato', 'bruja', 'buzo'][run.cur] : G.state.skin), o); c.globalAlpha = 1; }
    if (soul > 0 && soul < 1) { const h = at(p.c, p.r, 0.3 + soul * 1.3); c.save(); c.globalAlpha = (1 - soul) * 0.9; c.translate(h[0] + Math.sin(soul * 9) * 8, h[1]); c.scale(k * 0.62, k * 0.62); c.fillStyle = '#eaf6ff'; c.beginPath(); c.moveTo(-14, 0); c.bezierCurveTo(-16, -40, 16, -40, 14, 0); c.lineTo(7, -6); c.lineTo(0, 2); c.lineTo(-7, -6); c.closePath(); c.fill(); c.fillStyle = INK; for (const e of [-5, 5]) { c.beginPath(); c.ellipse(e, -20, 2.5, 4, 0, 0, TAU); c.fill(); } c.restore(); }
    return q;
  }

  // ---- cuadro completo ----
  D.frame = (r, dt) => {
    run = r; if (!room) return; time += dt; if (dirty) bake(); L = G.lightOf(run); const t = TH[room.theme], k = s / 100, demo = run.demo; thunder = Math.max(0, thunder - dt * 1.2); shake *= Math.exp(-dt * 7);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; const g = c.createLinearGradient(0, 0, 0, vh); g.addColorStop(0, mix('#0d0c1c', '#3f4178', L * 0.9)); g.addColorStop(1, mix('#070612', '#1c1a3c', L)); c.fillStyle = g; c.fillRect(0, 0, vw, vh);
    if (L > 0.05) halo(vw * 0.5, 0, vw * 0.7, vh * 0.7, '#8f9bff', L * 0.35);
    c.strokeStyle = mix('#2a2950', '#aab4f5', L); c.lineCap = 'round'; for (let z = 0; z < 2; z++) { c.lineWidth = z ? 1.8 : 1.1; c.globalAlpha = z ? 0.55 : 0.32; c.beginPath(); for (const d of rain) if ((d.z > 0.7) === !!z) { d.y += dt * (1.3 + d.z); if (d.y > 1.05) { d.y = -0.05; d.x = Math.random(); } const X = (d.x * 1.15 - d.y * 0.08) * vw, Y = d.y * vh; c.moveTo(X, Y); c.lineTo(X - 5 * d.z, Y + 20 * d.z); } c.stroke(); } c.globalAlpha = 1;
    c.save(); c.translate(Math.sin(time * 71) * shake * calm, Math.cos(time * 83) * shake * calm);
    if (L < 1) c.drawImage(dark, 0, 0, vw, vh); if (L > 0) { c.globalAlpha = L; c.drawImage(lit, 0, 0, vw, vh); c.globalAlpha = 1; }
    // resplandor de la puerta, gotas en la ventana
    const dr = P(room.exit.c + 0.5, 0.5), open = run.state === 'sale' ? 1 : 0; c.globalCompositeOperation = 'lighter'; halo(dr[0], dr[1], s * (0.95 + 0.05 * Math.sin(time * 3)), s * 0.6, '#ff9d4d', (0.3 + open * 0.5) * (1 - L * 0.5)); const dh = P(room.exit.c + 0.5, 0, 0.6); halo(dh[0], dh[1], s * 0.75, s * 0.95, '#ff9d4d', (0.32 + open * 0.6) * (1 - L * 0.6)); c.globalCompositeOperation = 'source-over';
    if (decor.win !== null) onB(c, y => { y.strokeStyle = L > 0.5 ? '#9fb4e8' : '#4a4f8a'; y.lineWidth = 0.014; y.beginPath(); for (let i = 0; i < 9; i++) { const X = decor.win + 0.4 + (i * 0.37) % 1.2, Y = 1.4 - ((time * (0.5 + i * 0.09) + i * 0.3) % 1) * 0.74; y.moveTo(X, Y); y.lineTo(X, Y - 0.07); } y.stroke(); });
    // ojos de los cuadros: te siguen
    const p = run.p, hx = p.fc + (p.c - p.fc) * Math.min(1, p.a) + 0.5, hy = p.fr + (p.r - p.fr) * Math.min(1, p.a) + 0.5;
    for (const e of eyes) { const f = y => { const z = e.k || 1, bl = (time * 0.6 + e.i * 1.3 + e.x) % 4 < 0.12 ? 0.15 : 1, dx = e.w === 'b' ? clamp((hx - e.x) / 3, -1, 1) : clamp((hy - e.x) / 3, -1, 1); for (const q of [-1, 1]) { E(y, e.x + q * 0.05 * z, e.y, 0.036 * z, 0.045 * z * bl, L > 0.4 ? '#ffffff' : '#ffe08a'); E(y, e.x + q * 0.05 * z + dx * 0.016 * z, e.y - 0.014 * z, 0.016 * z, 0.02 * z * bl, INK); } }; (e.w === 'b' ? onB : onL)(c, f); }
    // piso a oscuras: brillo alrededor y huellas
    const hq = P(hx, hy); if (run.state !== 'fin') { halo(hq[0], hq[1], s * 1.05, s * 0.6, '#8f7be0', (1 - L) * 0.3); } if (run.trail.length > 1) for (let i = Math.max(0, run.trail.length - 14); i < run.trail.length - 1; i++) footprint(i, (0.18 + 0.6 * (1 - (run.trail.length - 2 - i) / 14)) * (1 - L * 0.4));
    for (let i = puffs.length - 1; i >= 0; i--) { const q = puffs[i]; q.a += dt * 3; if (q.a >= 1) { puffs.splice(i, 1); continue; } c.globalAlpha = 0.22 * (1 - q.a); c.fillStyle = '#cfc8ee'; for (const e of [-1, 1]) { c.beginPath(); c.ellipse(q.x + e * (8 + q.a * 16) * k, q.y - q.a * 6 * k, (4 + q.a * 6) * k, (3 + q.a * 4) * k, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; }
    // lo que tiene altura, de atrás hacia adelante
    const list = [], C = room.C, dead = run.state === 'muere' || run.state === 'fin';
    for (let i = 0; i < run.cells.length; i++) { const a = i % C, b = Math.floor(i / C), z = (a + 0.5) * U[1] + (b + 0.5) * V[1]; if (run.cells[i] === 'pico' && L > 0) list.push([z, () => { c.globalAlpha = L; spikes(a, b, dead && run.why === 'pico' && p.c === a && p.r === b ? 1.35 : 1); c.globalAlpha = 1; }]); if (run.cells[i] === 'fuego') { const f = run.state === 'entra' ? 0 : G.fireAt(i, run.rt); if (f > 0) list.push([z, () => { const q = at(a, b); c.globalCompositeOperation = 'lighter'; halo(q[0], q[1] - s * 0.2, s * 0.9 * f, s * 0.7 * f, '#ff7a2c', 0.55 * f); c.globalCompositeOperation = 'source-over'; if (f === 1) flames(a, b, 1); else flames(a, b, 0.3 * f); }]); } }
    if (run.match) { const m = run.match; list.push([(m.c + 0.5) * U[1] + (m.r + 0.5) * V[1], () => { if (L <= 0) return; const q = at(m.c, m.r, 0.22 + Math.sin(time * 4) * 0.05); c.save(); c.globalAlpha = L; c.translate(q[0], q[1]); c.scale(k, k); c.rotate(-0.15); c.fillStyle = '#d1495b'; c.beginPath(); c.roundRect(-19, -11, 38, 24, 4); c.fill(); c.fillStyle = '#ffc93c'; c.beginPath(); c.roundRect(-13, -6, 26, 14, 2); c.fill(); c.strokeStyle = '#fff3d6'; c.lineWidth = 3.5; c.beginPath(); for (const e of [-9, 0, 9]) { c.moveTo(e, -11); c.lineTo(e + 2, -23); } c.stroke(); c.fillStyle = '#ff7a3c'; for (const e of [-9, 0, 9]) { c.beginPath(); c.arc(e + 2, -24, 3.6, 0, TAU); c.fill(); } c.restore(); }]); }
    for (const z of room.spiders) { const q = G.spiderAt(z, run.rt); if (run.state !== 'entra') list.push([(q.c + 0.5) * U[1] + (q.r + 0.5) * V[1], () => spider(q, L, q.move)]); }
    if (run.shadow >= 0 && room.shadow && (run.state === 'oscuro' || run.state === 'muere')) { const f = run.state === 'oscuro' ? clamp((run.dark - room.shadow.delay) / room.shadow.every - run.shadow, 0, 1) : 1, i = Math.min(run.shadow, run.trail.length - 1), a = run.trail[Math.max(0, i - 1)], b = run.trail[i], e = out3(f), X = a[0] + (b[0] - a[0]) * e, Y = a[1] + (b[1] - a[1]) * e, q = at(X, Y); list.push([(X + 0.5) * U[1] + (Y + 0.5) * V[1] + 0.001, () => shade(q[0], q[1] - 4 * k - Math.sin(time * 4) * 3 * k, s / 66, run.shadow === 0 ? f : 1)]); }
    let hy2 = hy; if (run.state === 'sale') hy2 = 0.2; list.push([hx * U[1] + hy2 * V[1] + 0.002, () => hero()]); list.sort((a, b) => a[0] - b[0]); for (const q of list) q[1]();
    // cerillo encendido
    if (run.flash > 0) { const q = P(hx + 0.3, hy, 0.62); c.globalCompositeOperation = 'lighter'; halo(q[0], q[1], s * 0.8, s * 0.8, '#ffb52e', 0.8); c.globalCompositeOperation = 'source-over'; E(c, q[0], q[1], 4 * k, 7 * k, '#fff3b0'); }
    for (let i = parts.length - 1; i >= 0; i--) { const o = parts[i]; o.l -= dt; if (o.l <= 0) { parts.splice(i, 1); continue; } o.vy += o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; c.globalAlpha = Math.min(1, o.l / o.m * 1.5); c.fillStyle = o.c; const z = o.s * k * Math.min(1, o.l / o.m + 0.3); c.beginPath(); c.arc(o.x, o.y, z / 2, 0, TAU); c.fill(); } c.globalAlpha = 1;
    c.restore();
    if (L > 0) { const f = run.state === 'mira' ? Math.max(0, 1 - run.t / 0.22) : run.state === 'muere' ? Math.max(0, 1 - run.t / 0.2) * 0.8 : 0; if (f > 0) { c.globalAlpha = f * 0.55 * Math.max(0.4, calm); c.fillStyle = '#eef2ff'; c.fillRect(0, 0, vw, vh); c.globalAlpha = 1; } }
    // círculo que se cierra al salir y se abre al entrar
    if (!demo) { let f = 1; if (run.state === 'sale') { f = 1 - clamp((run.t - 0.45) / 0.45, 0, 1); const q = P(room.exit.c + 0.5, 0, 0.5); irisX = q[0]; irisY = q[1]; } else if (run.state === 'entra') { f = clamp(run.t / (run.again ? 0.3 : 0.5), 0, 1); const q = at(room.start.c, room.start.r, 0.4); irisX = q[0]; irisY = q[1]; } else if (run.state === 'muere') { f = 1 - clamp((run.t - 1.42) / 0.16, 0, 1); const q = at(p.c, p.r, 0.4); irisX = q[0]; irisY = q[1]; } if (f < 1) { const rr = Math.hypot(vw, vh) * f * f; c.fillStyle = '#05040c'; c.beginPath(); c.rect(0, 0, vw, vh); c.arc(irisX, irisY, rr, 0, TAU, true); c.fill(); } }
    if (!demo) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; for (let i = texts.length - 1; i >= 0; i--) { const q = texts[i]; q.a += dt; const a = q.a / q.d; if (a >= 1) { texts.splice(i, 1); continue; } c.font = `700 ${q.z}px ${D.FONT}`; const w = c.measureText(q.t).width / 2 + 14, z = Math.max(0.01, back(Math.min(1, q.a / 0.2))); c.save(); c.globalAlpha = a > 0.7 ? (1 - a) / 0.3 : 1; c.translate(clamp(q.x, w, vw - w), Math.max(100, q.y - out3(a) * 34)); c.scale(z, z); c.lineWidth = 7; c.strokeStyle = 'rgba(8,6,20,.85)'; c.strokeText(q.t, 0, 0); c.fillStyle = q.c; c.fillText(q.t, 0, 0); c.restore(); } } else texts.length = 0;
  };
  D.FONT = '"Sitka Heading", "Sitka Text", Constantia, Georgia, serif';
  // casilla bajo el puntero
  D.toCell = (X, Y) => { const a = (X - ox) / s, b = (Y - oy) / s, d = U[0] * V[1] - U[1] * V[0]; return [Math.floor((a * V[1] - b * V[0]) / d), Math.floor((U[0] * b - U[1] * a) / d)]; };
})();
