// Reglas de Apagón. No dibuja nada: genera cuartos, mueve al personaje y avisa con eventos.
(function () {
  const G = window.G, KEY = 'apagon_save_v1';
  const subs = {}; G.on = (n, f) => (subs[n] = subs[n] || []).push(f); G.emit = (n, d) => { for (const f of subs[n] || []) f(d); };
  G.rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  G.today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const K = G.K = { CANDLES: 3, STEP: 0.15, SLIDE: 0.085, MATCH: 0.45, RETRY: 0.8, MATCH_MAX: 3, FIRE: 2.4, FIRE_ON: 1.05 };
  const DIR = G.DIR = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  G.THEMES = ['Salón', 'Biblioteca', 'Cocina', 'Sótano', 'Ático'];

  // ---- partida guardada ----
  const fresh = () => ({ apagon: 1, lastSeen: 0, best: { tormenta: 0 }, daily: { day: 0, best: 0, tries: 0 }, bestDaily: 0, games: 0, rooms: 0, falls: 0, matches: 0, turns: 0, skin: 'amarillo', seen: ['amarillo'], music: 0.6, sfx: 0.8, rain: 0.5, mode: 'tormenta', players: 2 });
  G.load = () => {
    const s = fresh();
    try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) for (const k in s) if (o[k] !== undefined) s[k] = s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) ? Object.assign(s[k], o[k]) : o[k]; } catch (e) { console.warn('partida ilegible', e); }
    G.state = s; dayCheck(); if (!G.SKINS.some(k => k.id === s.skin)) s.skin = 'amarillo';
  };
  function dayCheck() { const d = G.today(); if (G.state.daily.day !== d) G.state.daily = { day: d, best: 0, tries: 0 }; }
  G.save = () => { G.state.lastSeen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(G.state)); } catch (e) { console.warn(e); } };
  G.bestOf = m => { if (m === 'diario') { dayCheck(); return G.state.daily.best; } return m === 'tormenta' ? G.state.best.tormenta : 0; };
  const top = s => Math.max(s.best.tormenta, s.bestDaily);
  // Personajes: se ganan jugando, nunca se compran
  G.SKINS = [
    { id: 'amarillo', name: 'Impermeable', how: '', need: 0, val: () => 0 },
    { id: 'explorador', name: 'Exploradora', how: 'cruza 3 cuartos en una partida', need: 3, val: top },
    { id: 'pijama', name: 'Pijama', how: 'cruza 5 cuartos en una partida', need: 5, val: top },
    { id: 'gato', name: 'Gato', how: 'cruza 30 cuartos en total', need: 30, val: s => s.rooms },
    { id: 'bruja', name: 'Bruja', how: 'cruza 8 cuartos en una partida', need: 8, val: top },
    { id: 'esqueleto', name: 'Esqueleto', how: 'cae en 25 trampas', need: 25, val: s => s.falls },
    { id: 'detective', name: 'Detective', how: 'usa 20 cerillos', need: 20, val: s => s.matches },
    { id: 'calabaza', name: 'Calabaza', how: 'cruza 12 cuartos en una partida', need: 12, val: top },
    { id: 'fantasma', name: 'Fantasma', how: 'cruza 6 cuartos en un Reto del día', need: 6, val: s => s.bestDaily },
    { id: 'buzo', name: 'Buzo', how: 'cruza 16 cuartos en una partida', need: 16, val: top },
    { id: 'vampiro', name: 'Vampiro', how: 'cruza 150 cuartos en total', need: 150, val: s => s.rooms },
    { id: 'caballero', name: 'Caballero', how: 'cruza 22 cuartos en una partida', need: 22, val: top },
  ];
  G.unlock = () => { const S = G.state, n = G.SKINS.filter(k => k.val(S) >= k.need && !S.seen.includes(k.id)); for (const k of n) S.seen.push(k.id); return n; };

  // ---- generador ----
  const SIZE = [[5, 4], [5, 5], [5, 5], [6, 5], [6, 5], [6, 6], [6, 6], [7, 6], [7, 6], [7, 6], [7, 7], [7, 7], [7, 7], [7, 7], [7, 7], [7, 7], [7, 7], [7, 7], [8, 7]];
  // Primero se inventa un camino seguro y después se llena el resto de trampas: siempre se puede cruzar.
  // Recorrido más corto entre dos casillas pisando solo las que cumplen ok
  function shortest(C, R, a, b, ok) {
    const from = new Map([[a, -1]]), q = [a];
    for (let h = 0; h < q.length; h++) { const i = q[h]; if (i === b) { const o = []; for (let k = i; k >= 0; k = from.get(k)) o.push(k); return o.reverse(); } const c = i % C, r = Math.floor(i / C); for (const d of Object.values(DIR)) { const x = c + d[0], y = r + d[1], j = y * C + x; if (x >= 0 && y >= 0 && x < C && y < R && !from.has(j) && ok(j)) { from.set(j, i); q.push(j); } } }
    return null;
  }
  G.makeRoom = (n, seed) => {
    const rnd = G.rng(seed), int = k => Math.floor(rnd() * k), pick = a => a[int(a.length)], [C, R] = SIZE[Math.min(n, SIZE.length) - 1], id = (c, r) => r * C + c;
    const theme = Math.floor((n - 1) / 5) % 5, late = n > 25, start = { c: int(C), r: R - 1 }; let ex; do ex = int(C); while (C > 3 && Math.abs(ex - start.c) < 1); const exit = { c: ex, r: 0 };
    const want = Math.abs(ex - start.c) + R + Math.min(11, 1 + Math.floor(n * 0.5)); let path = null, bestD = 1e9;
    for (let k = 0; k < 160; k++) {
      const seen = new Set([id(start.c, start.r)]), p = [[start.c, start.r]]; let guard = 0;
      while (guard++ < 400) {
        const [c, r] = p[p.length - 1]; if (c === ex && r === 0) break;
        const o = Object.values(DIR).map(d => [c + d[0], r + d[1]]).filter(q => q[0] >= 0 && q[1] >= 0 && q[0] < C && q[1] < R && !seen.has(id(q[0], q[1])));
        if (!o.length) { p.pop(); if (!p.length) break; continue; } const q = pick(o); seen.add(id(q[0], q[1])); p.push(q);
      }
      if (!p.length) continue; const own = new Set(p.map(q => id(q[0], q[1]))), sh = shortest(C, R, id(start.c, start.r), id(ex, 0), j => own.has(j)).map(j => [j % C, Math.floor(j / C)]); // sin atajos dentro del propio camino
      const d = Math.abs(sh.length - want); if (d < bestD) { bestD = d; path = sh; }
    }
    const cells = Array(C * R).fill('.'), on = new Set(path.map(q => id(q[0], q[1]))), L = path.length, dens = Math.min(0.88, 0.5 + n * 0.028);
    const has = t => theme === t || (late ? rnd() < 0.5 : n > 10 && t < theme && rnd() < 0.3), ext = { podrida: has(1), fuego: has(2), agua: has(3), arana: has(4) };
    for (let i = 0; i < C * R; i++) if (!on.has(i) && rnd() < dens) { let t = rnd() < 0.55 ? 'pico' : 'hoyo'; if (ext.podrida && rnd() < 0.2) t = 'podrida'; else if (ext.fuego && rnd() < 0.18) t = 'fuego'; else if (ext.agua && rnd() < 0.18) t = 'agua'; cells[i] = t; }
    const mid = []; for (let i = 2; i < L - 1; i++) mid.push(i); for (let i = mid.length - 1; i > 0; i--) { const j = int(i + 1); [mid[i], mid[j]] = [mid[j], mid[i]]; }
    const at = i => id(path[i][0], path[i][1]), put = (t, k, ok) => { for (const i of mid) { if (k <= 0) break; if (cells[at(i)] === '.' && ok(i)) { cells[at(i)] = t; k--; } } };
    const straight = i => path[i + 1] && path[i][0] - path[i - 1][0] === path[i + 1][0] - path[i][0] && path[i][1] - path[i - 1][1] === path[i + 1][1] - path[i][1];
    const nof = i => cells[at(i - 1)] !== 'fuego' && (!path[i + 1] || cells[at(i + 1)] !== 'fuego');
    if (ext.agua) put('agua', 1 + int(3), i => straight(i) && nof(i)); if (ext.podrida) put('podrida', 2 + int(3), () => true);
    if (ext.fuego) put('fuego', 1 + int(2), i => nof(i) && cells[at(i - 1)] !== 'agua' && cells[at(i + 1)] !== 'agua');
    const spiders = [];
    if (ext.arana) for (let k = 0; k < 60 && spiders.length < (n % 5 > 2 || late ? 2 : 1); k++) {
      const len = 3 + int(2), v = rnd() < 0.5, c0 = int(v ? C : C - len + 1), r0 = int(v ? R - len + 1 : R); if (c0 < 0 || r0 < 0) continue; const line = []; for (let i = 0; i < len; i++) line.push([c0 + (v ? 0 : i), r0 + (v ? i : 0)]);
      const cross = line.filter(q => on.has(id(q[0], q[1]))).length, near = line.some(q => Math.abs(q[0] - start.c) + Math.abs(q[1] - start.r) < 2 || (q[0] === ex && q[1] === 0)); const x = path.findIndex(q => line.some(z => z[0] === q[0] && z[1] === q[1])), tight = [-2, -1, 1, 2].some(d => path[x + d] && /fuego|agua/.test(cells[at(x + d)])); if (cross !== 1 || near || tight || spiders.some(s => Math.abs(s.x - x) < 3) || spiders.some(s => s.line.some(a => line.some(b => a[0] === b[0] && a[1] === b[1])))) continue;
      for (const q of line) cells[id(q[0], q[1])] = '.'; spiders.push({ line, x, every: Math.max(0.68, 1.05 - n * 0.012), off: rnd() * 6 });
    }
    let match = null;
    if (n >= 2 && rnd() < 0.4) { const o = []; for (let i = 1; i < L - 1; i++) if (cells[at(i)] === '.') for (const d of Object.values(DIR)) { const c = path[i][0] + d[0], r = path[i][1] + d[1]; if (c >= 0 && r >= 0 && c < C && r < R && !on.has(id(c, r)) && !spiders.some(s => s.line.some(q => q[0] === c && q[1] === r))) o.push([c, r]); } if (o.length) { const q = pick(o); cells[id(q[0], q[1])] = '.'; match = { c: q[0], r: q[1] }; } }
    // Tapa los atajos: si se puede llegar por un recorrido más corto que el camino, pone una trampa en él
    const fixed = new Set(spiders.flatMap(s => s.line.map(q => id(q[0], q[1])))); if (match) fixed.add(id(match.c, match.r));
    for (let k = 0; k < 40; k++) { const w = shortest(C, R, id(start.c, start.r), id(ex, 0), j => cells[j] !== 'pico' && cells[j] !== 'hoyo'); if (w.length >= L) break; const o = w.filter(j => !on.has(j) && !fixed.has(j)); if (!o.length) break; cells[pick(o)] = rnd() < 0.55 ? 'pico' : 'hoyo'; }
    return { n, C, R, theme, cells, start, exit, path, spiders, match, seed, look: Math.max(0.85, 1.6 + (C * R - 20) * 0.016 - (n - 1) * 0.036), shadow: n >= 4 ? { delay: spiders.length * 1.5 + Math.max(3, 4.6 - (n - 4) * 0.08), every: Math.max(0.36, 0.66 - (n - 4) * 0.014) } : null };
  };
  // Posición de una araña: va y viene por su línea en tiempo real
  G.spiderAt = (s, t) => { const L = s.line.length - 1, x = (t / s.every + s.off) % (2 * L), i = Math.floor(x), f = x - i, a = i <= L ? i : 2 * L - i, j = i + 1, b = j <= L ? j : 2 * L - j, e = f < 0.45 ? 0 : (f - 0.45) / 0.55, k = e * e * (3 - 2 * e); return { c: s.line[a][0] + (s.line[b][0] - s.line[a][0]) * k, r: s.line[a][1] + (s.line[b][1] - s.line[a][1]) * k, move: e > 0 && e < 1 }; };
  // Hornilla: 0 apagada, entre 0 y 1 avisando, 1 encendida
  G.fireAt = (i, t) => { const x = (t + i * 0.37) % K.FIRE; return x < K.FIRE_ON ? 1 : x > K.FIRE - 0.35 ? (x - K.FIRE + 0.35) / 0.35 * 0.6 : 0; };

  // ---- partida ----
  const seedOf = (run, n) => (Math.imul(run.seed, 7919) + n * 104729 + (run.players ? run.cur * 15485863 : 0)) >>> 0;
  G.start = (mode, o) => {
    o = o || {}; const run = G.run = { mode, demo: !!o.demo, seed: mode === 'diario' ? G.today() : (o.seed || Math.floor(Math.random() * 1e9)), n: 1, candles: K.CANDLES, matches: 1, done: 0, state: '', t: 0, over: false, best0: G.bestOf(mode), record: false, usedMatches: 0, falls: 0, bot: 0 };
    if (mode === 'turnos') { run.players = Array.from({ length: o.players || 2 }, (_, i) => ({ i, candles: 2, rooms: 0, matches: 1 })); run.cur = 0; run.best0 = 0; }
    enter(run, false); G.emit('empieza', run); if (run.players) setState(run, 'turno'); return run;
  };
  function setState(run, s) { run.state = s; run.t = 0; G.emit('estado', s); }
  function enter(run, again) {
    if (!again) run.room = G.makeRoom(run.n, seedOf(run, run.n)); const q = run.room;
    run.cells = q.cells.slice(); run.rt = again ? run.rt : 0; run.again = again; run.look = q.look * (again ? K.RETRY : 1); if (!again) run.match = q.match; run.flash = 0; run.queue = null; run.dark = 0; run.shadow = -1; run.near = 0;
    run.p = { c: q.start.c, r: q.start.r, fc: q.start.c, fr: q.start.r, a: 1, dur: K.STEP, dir: 'u', bump: 0, bd: null, steps: 0 }; run.trail = [[q.start.c, q.start.r]];
    setState(run, 'entra'); G.emit('cuarto', { run, room: q, again });
  }
  const cell = (run, c, r) => run.cells[r * run.room.C + c];
  const DEADLY = { pico: 1, hoyo: 1 };
  function sense(run) { const p = run.p, q = run.room; let k = 0; for (const d of Object.values(DIR)) { const c = p.c + d[0], r = p.r + d[1]; if (c >= 0 && r >= 0 && c < q.C && r < q.R && DEADLY[cell(run, c, r)]) k++; } run.near = k; }
  G.press = d => { const run = G.run; if (!run || run.demo || run.state !== 'oscuro') return; run.queue = d; };
  G.useMatch = () => { const run = G.run; if (!run || run.state !== 'oscuro' || run.flash > 0) return false; if (run.matches <= 0) { G.emit('sincerillo'); return false; } run.matches--; run.usedMatches++; if (!run.demo) G.state.matches++; run.flash = K.MATCH; G.emit('cerillo', run); return true; };
  function step(run, d, slide) {
    const p = run.p, q = run.room, c = p.c + DIR[d][0], r = p.r + DIR[d][1]; p.dir = d;
    if (p.c === q.exit.c && p.r === 0 && d === 'u') return leave(run);
    if (c < 0 || r < 0 || c >= q.C || r >= q.R) { if (!slide) { p.bump = 0.18; p.bd = d; G.emit('pared', p); } return false; }
    const i = p.r * q.C + p.c; if (run.cells[i] === 'podrida') { run.cells[i] = 'hoyo'; G.emit('rompe', { c: p.c, r: p.r }); }
    p.fc = p.c; p.fr = p.r; p.c = c; p.r = r; p.a = 0; p.dur = slide ? K.SLIDE : K.STEP; p.slide = !!slide; p.steps++; run.trail.push([c, r]); G.emit(slide ? 'resbala' : 'paso', p); return true;
  }
  function arrive(run) {
    const p = run.p, q = run.room, t = cell(run, p.c, p.r); sense(run);
    if (DEADLY[t]) return die(run, t);
    if (run.match && run.match.c === p.c && run.match.r === p.r) { run.match = null; run.matches = Math.min(K.MATCH_MAX, run.matches + 1); G.emit('toma', p); }
    if (p.c === q.exit.c && p.r === 0) return leave(run);
    if (t === 'agua') { if (step(run, p.dir, true)) return; }
    if (t === 'podrida') G.emit('cruje', p);
  }
  function leave(run) {
    run.done++; run.p.dir = 'u'; if (run.players) run.players[run.cur].rooms++; else if (!run.demo) { G.state.rooms++; if (run.done > run.best0 && !run.record && run.best0 > 0) { run.record = true; G.emit('record', run); } keep(run); }
    if (!run.players && run.n % 5 === 0 && run.candles < K.CANDLES) { run.candles++; G.emit('vela', run); }
    G.emit('cruza', run); setState(run, 'sale'); return true;
  }
  // El récord se guarda al cruzar, para no perderlo si se sale a media partida
  function keep(run) { const S = G.state; if (run.mode === 'diario') { dayCheck(); S.daily.best = Math.max(S.daily.best, run.done); S.bestDaily = Math.max(S.bestDaily, run.done); } else S.best.tormenta = Math.max(S.best.tormenta, run.done); G.save(); }
  function die(run, why) {
    if (run.state !== 'oscuro') return; run.why = why; run.falls++; run.p.deadA = 0; if (run.players) run.players[run.cur].candles--; else { run.candles--; if (!run.demo) G.state.falls++; }
    G.emit('muere', { run, why }); setState(run, 'muere');
  }
  function nextTurn(run) {
    const P = run.players, last = run.cur; let i = last + 1; while (i < P.length && P[i].candles <= 0) i++;
    if (i >= P.length) { const alive = P.filter(p => p.candles > 0); if (alive.length <= 1) return finish(run); run.n++; i = P.indexOf(alive[0]); }
    P[last].matches = run.matches; run.cur = i; run.matches = P[i].matches; run.candles = P[i].candles; enter(run, false); setState(run, 'turno');
  }
  G.jump = (run, n) => { run.n = n; enter(run, false); };
  G.beginTurn = () => { if (G.run && G.run.state === 'turno') { setState(G.run, 'entra'); } };
  function finish(run) {
    run.over = true; run.state = 'fin'; run.unlocked = [];
    if (!run.demo) {
      const S = G.state; S.games++;
      if (run.players) { S.turns++; const a = run.players.filter(p => p.candles > 0), m = Math.max(...run.players.map(p => p.rooms)); run.winners = a.length ? a : run.players.filter(p => p.rooms === m); }
      else { run.newBest = run.done > run.best0; if (run.mode === 'diario') { dayCheck(); S.daily.tries++; } keep(run); }
      run.unlocked = G.unlock(); G.save();
    }
    G.emit('fin', run);
  }
  // Luz del relámpago, de 0 a 1: parpadea al caer y se apaga de golpe
  G.lightOf = run => {
    const t = run.t; if (run.state === 'mira') { const L = run.look, e = L - t; return t < 0.05 ? t / 0.05 : t < 0.11 ? 0.45 : e < 0.16 ? Math.max(0, e / 0.16) : 1; }
    if (run.state === 'muere') return t < 0.05 ? 0.4 : t < 0.1 ? 0.7 : t > 1.45 ? Math.max(0, 1 - (t - 1.45) / 0.15) : 1;
    if (run.flash > 0) return Math.min(1, (K.MATCH - run.flash) / 0.05, run.flash / 0.15) * 0.9; return 0;
  };
  G.step = (run, dt) => {
    if (run.over || run.state === 'turno') return; run.t += dt; run.rt += dt; const p = run.p;
    if (run.state === 'entra') { if (run.t >= (run.again ? 0.7 : 1.25)) { setState(run, 'mira'); G.emit('rayo', run); } return; }
    if (run.state === 'mira') { if (run.t >= run.look) { setState(run, 'oscuro'); sense(run); } return; }
    if (run.state === 'sale') { if (run.t >= 0.95) { if (run.players) return nextTurn(run); run.n++; enter(run, false); } return; }
    if (run.state === 'muere') { p.deadA += dt; if (run.t >= 1.6) { if (run.players) return nextTurn(run); if (run.candles > 0) enter(run, true); else finish(run); } return; }
    // a oscuras
    run.dark += dt; run.flash = Math.max(0, run.flash - dt); p.bump = Math.max(0, p.bump - dt); if (run.demo || run.auto) bot(run, dt);
    if (p.a < 1) { p.a = Math.min(1, p.a + dt / p.dur); if (p.a >= 1) { arrive(run); if (run.state !== 'oscuro') return; } }
    if (p.a >= 1 && run.queue) { const d = run.queue; run.queue = null; step(run, d); if (run.state !== 'oscuro') return; }
    const here = p.a >= 0.55 ? [p.c, p.r] : [p.fc, p.fr];
    if (cell(run, here[0], here[1]) === 'fuego' && G.fireAt(here[1] * run.room.C + here[0], run.rt) === 1) return die(run, 'fuego');
    const k = Math.min(1, p.a), x = p.fc + (p.c - p.fc) * k, y = p.fr + (p.r - p.fr) * k;
    for (const s of run.room.spiders) { const q = G.spiderAt(s, run.rt); if (Math.hypot(q.c - x, q.r - y) < 0.52) return die(run, 'arana'); }
    const sh = run.room.shadow; if (sh && run.dark > sh.delay) { const i = Math.floor((run.dark - sh.delay) / sh.every); if (i !== run.shadow) { run.shadow = i; G.emit(i === 0 ? 'sombra' : 'acecha', run); } if (i >= run.trail.length - 1 && p.a >= 1 && (i > 0 || run.dark > sh.delay + sh.every * 0.9)) return die(run, 'sombra'); }
  };
  // Juega solo: se usa en el fondo del menú y para probar que los cuartos se pueden cruzar
  function bot(run, dt) {
    run.bot -= dt; const p = run.p, q = run.room; if (p.a < 1 || run.bot > 0) return; const i = q.path.findIndex(a => a[0] === p.c && a[1] === p.r), nx = q.path[i + 1]; if (!nx) { run.queue = 'u'; return; }
    const id = nx[1] * q.C + nx[0]; if (run.cells[id] === 'fuego') { const x = (run.rt + id * 0.37) % K.FIRE; if (x < K.FIRE_ON + 0.03 || x > K.FIRE - 0.75) return; }
    for (const s of q.spiders) for (const t of [0.1, 0.25, 0.4, 0.55]) { const a = G.spiderAt(s, run.rt + t); if (Math.hypot(a.c - nx[0], a.r - nx[1]) < 0.75) return; }
    run.queue = Object.keys(DIR).find(d => DIR[d][0] === nx[0] - p.c && DIR[d][1] === nx[1] - p.r); run.bot = run.demo ? 0.3 : 0.12;
    if (run.demo && run.n > 2 && Math.random() < 0.05) run.queue = 'udlr'[Math.floor(Math.random() * 4)];
  }
})();
