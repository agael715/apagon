// Sonido de Apagón, todo sintetizado: lluvia, truenos, pasos que rechinan, latidos y una caja de música.
(function () {
  const G = window.G, S = G.Sound = {}; let A = null, mus, sfx, amb, nb, nextT = 0, stepN = 0, beatT = 0;
  S.unlock = () => {
    if (A) { if (A.state === 'suspended') A.resume(); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const co = A.createDynamicsCompressor(); co.threshold.value = -16; co.ratio.value = 5; co.connect(A.destination); mus = A.createGain(); sfx = A.createGain(); amb = A.createGain(); for (const g of [mus, sfx, amb]) g.connect(co);
    const n = A.sampleRate * 3; nb = A.createBuffer(1, n, A.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // fondo de lluvia: rumor grave y lejano (sin siseo), con los extremos fundidos para que el ciclo no se note
    const m = A.sampleRate * 8, x = A.sampleRate, bb = A.createBuffer(1, m, A.sampleRate), b = bb.getChannelData(0), raw = new Float32Array(m + x); let y = 0;
    for (let i = 0; i < m + x; i++) { y = y * 0.985 + (Math.random() * 2 - 1) * 0.06; raw[i] = y; } for (let i = 0; i < m; i++) { const k = i / x; b[i] = k < 1 ? raw[i] * Math.sqrt(k) + raw[m + i] * Math.sqrt(1 - k) : raw[i]; }
    const src = A.createBufferSource(), lp = A.createBiquadFilter(), bg = A.createGain(); src.buffer = bb; src.loop = true; lp.type = 'lowpass'; lp.frequency.value = 420; bg.gain.value = 0.1; src.connect(lp); lp.connect(bg); bg.connect(amb); src.start();
    S.volume(); nextT = A.currentTime + 0.2; setInterval(sched, 50);
  };
  S.volume = () => { if (!A) return; const t = A.currentTime; mus.gain.setTargetAtTime(G.state.music * 0.6, t, 0.05); sfx.gain.setTargetAtTime(G.state.sfx, t, 0.05); amb.gain.setTargetAtTime(G.paused ? 0 : G.state.rain, t, 0.2); };
  function tone(t, f, d, type, v, to, f2, cut) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); let n = o; if (cut) { const b = A.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = cut; o.connect(b); n = b; } n.connect(g); g.connect(to || sfx); o.start(t); o.stop(t + d + 0.03); }
  function hiss(t, d, v, f, type, f2) { const s = A.createBufferSource(), g = A.createGain(), b = A.createBiquadFilter(); s.buffer = nb; b.type = type || 'lowpass'; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(sfx); s.start(t, Math.random() * 1.2, Math.min(1.7, d + 0.02)); }
  const box = (t, m, v) => { const f = 440 * Math.pow(2, (m - 69) / 12); tone(t, f, 1.4, 'sine', v, mus); tone(t, f * 3, 0.5, 'sine', v * 0.25, mus); };
  // caja de música en la menor, lenta y con huecos
  const MEL = [76, 0, 72, 0, 71, 0, 69, 0, 72, 0, 0, 0, 68, 0, 0, 0, 69, 0, 72, 0, 76, 0, 81, 0, 80, 0, 0, 0, 76, 0, 0, 0, 77, 0, 74, 0, 72, 0, 71, 0, 74, 0, 0, 0, 69, 0, 0, 0, 71, 0, 68, 0, 64, 0, 68, 0, 69, 0, 0, 0, 0, 0, 0, 0], BASS = [45, 45, 52, 45, 50, 45, 52, 45];
  // una gota: 'plic' corto y redondo que sube un poco de tono, en un lugar distinto cada vez
  function drop(t) { const o = A.createOscillator(), g = A.createGain(), p = A.createStereoPanner(), near = Math.random() < 0.12, f = near ? 420 + Math.random() * 380 : 700 + Math.random() * 900, d = near ? 0.09 : 0.035 + Math.random() * 0.03; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.45, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((near ? 0.045 : 0.018) * (0.4 + Math.random() * 0.6), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d); p.pan.value = Math.random() * 1.6 - 0.8; o.connect(g); g.connect(p); p.connect(amb); o.start(t); o.stop(t + d + 0.02); }
  let dropT = 0;
  function sched() {
    if (!G.paused && G.state.rain > 0) { const n = A.currentTime; if (dropT < n) dropT = n; while (dropT < n + 0.12) { drop(dropT); dropT += -Math.log(1 - Math.random()) / 16; } }
    const r = G.run, now = A.currentTime; if (now > nextT + 0.5) nextT = now + 0.05;
    while (nextT < now + 0.15) { const i = stepN % 64, quiet = r && !r.demo && r.state === 'oscuro'; if (!G.paused) { if (MEL[i] && (!quiet || i % 8 === 0)) box(nextT, MEL[i], quiet ? 0.03 : 0.06); if (i % 8 === 0) tone(nextT, 440 * Math.pow(2, (BASS[i / 8] - 69) / 12), 1.9, 'triangle', 0.09, mus, 0, 300); } nextT += 0.21; stepN++; }
    // latido: más rápido cuantas más trampas tienes pegadas
    if (r && !r.demo && !G.paused && r.state === 'oscuro' && now > beatT) { const k = r.near; tone(now, 58, 0.16, 'sine', 0.22 + k * 0.1, sfx, 38); tone(now + 0.17, 50, 0.16, 'sine', 0.15 + k * 0.08, sfx, 34); beatT = now + [1.25, 0.95, 0.68, 0.48, 0.42][k]; }
  }
  const on = (n, f) => G.on(n, d => { if (A && !(G.run && G.run.demo)) f(d, A.currentTime); });
  const thunder = (t, v) => { hiss(t, 0.18, v * 0.9, 5200, 'lowpass', 700); hiss(t + 0.05, 1.6, v, 420, 'lowpass', 70); hiss(t + 0.55, 1.5, v * 0.5, 200, 'lowpass', 60); tone(t, 62, 1.2, 'sine', v * 0.5, sfx, 28); };
  on('cuarto', (d, t) => hiss(t + 0.15, 1.1, d.again ? 0.12 : 0.22, 130, 'lowpass', 60)); on('rayo', (d, t) => thunder(t, 0.6));
  on('estado', (s, t) => { if (s === 'oscuro') tone(t, 240, 0.25, 'triangle', 0.1, null, 90); });
  on('paso', (p, t) => { const f = 150 + ((p.c * 37 + p.r * 53) % 7) * 16; hiss(t, 0.07, 0.3, 480); if ((p.c * 3 + p.r * 5) % 4 === 0) tone(t + 0.03, f * 2.2, 0.2, 'sawtooth', 0.022, null, f * 2.9, 1500); });
  on('resbala', (d, t) => { hiss(t, 0.18, 0.18, 2600, 'bandpass'); tone(t, 700, 0.14, 'sine', 0.06, null, 1100); }); on('pared', (d, t) => { tone(t, 110, 0.12, 'square', 0.12, null, 60, 500); hiss(t, 0.06, 0.2, 700); });
  on('cruje', (d, t) => { for (let i = 0; i < 4; i++) hiss(t + i * 0.05, 0.05, 0.3, 1500, 'bandpass'); }); on('rompe', (d, t) => { hiss(t, 0.3, 0.5, 1300, 'lowpass', 200); tone(t + 0.05, 180, 0.3, 'square', 0.08, null, 60, 700); });
  on('toma', (d, t) => [76, 81, 88].forEach((m, i) => tone(t + i * 0.07, 440 * Math.pow(2, (m - 69) / 12), 0.3, 'triangle', 0.18))); on('cerillo', (d, t) => { hiss(t, 0.35, 0.4, 3600, 'highpass'); }); on('sincerillo', (d, t) => tone(t, 180, 0.15, 'square', 0.06, null, 120, 700));
  on('cruza', (d, t) => { hiss(t, 0.5, 0.12, 700, 'bandpass', 1500); [69, 72, 76, 81].forEach((m, i) => tone(t + 0.1 + i * 0.08, 440 * Math.pow(2, (m - 69) / 12), 0.45, 'triangle', 0.17)); }); on('vela', (d, t) => [81, 85, 88].forEach((m, i) => tone(t + 0.45 + i * 0.09, 440 * Math.pow(2, (m - 69) / 12), 0.5, 'sine', 0.2)));
  on('record', (d, t) => [76, 81, 85, 88, 93].forEach((m, i) => tone(t + 0.4 + i * 0.08, 440 * Math.pow(2, (m - 69) / 12), 0.5, 'triangle', 0.16)));
  on('sombra', (d, t) => { tone(t, 90, 1.4, 'sawtooth', 0.16, null, 140, 500); tone(t, 95, 1.4, 'sawtooth', 0.16, null, 133, 500); }); on('acecha', (d, t) => tone(t, 72, 0.3, 'sine', 0.13, null, 48));
  on('muere', (d, t) => { thunder(t, 0.55); if (d.why === 'hoyo') tone(t + 0.35, 900, 0.8, 'sine', 0.2, null, 140); else if (d.why === 'pico') { tone(t, 1500, 0.09, 'square', 0.12, null, 500); tone(t + 0.05, 500, 0.4, 'triangle', 0.2, null, 1100); } else if (d.why === 'fuego') hiss(t, 0.8, 0.5, 2400, 'bandpass', 600); else tone(t, 700, 0.6, 'sawtooth', 0.14, null, 90, 1600); });
  on('fin', (d, t) => [69, 68, 67, 64].forEach((m, i) => tone(t + i * 0.2, 440 * Math.pow(2, (m - 69) / 12), 0.7, 'triangle', 0.15)));
  S.click = () => { if (A) tone(A.currentTime, 520, 0.08, 'triangle', 0.12, null, 700); };
})();
