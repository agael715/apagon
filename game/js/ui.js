// Pantallas, controles y bucle principal de Apagón.
(function () {
  const G = window.G, K = G.K, D = G.Draw, $ = id => document.getElementById(id);
  const MODES = { tormenta: ['Tormenta', 'Cuartos sin fin, cada vez más difíciles'], diario: ['Reto del día', 'Hoy todos cruzan los mismos cuartos'], turnos: ['Por turnos', 'De 2 a 4 personas en esta computadora'] };
  const WHY = { pico: 'Pisaste los picos', hoyo: 'Caíste en un hoyo', fuego: 'Te quemó la hornilla', arana: 'Te atrapó la araña', sombra: 'La sombra siguió tus huellas y te alcanzó' };
  const VELA = on => `<svg class="vela ${on ? '' : 'no'}" viewBox="0 0 20 34" aria-hidden="true"><path class="llama" d="M10 1C14 7 15 9 15 12A5 5 0 0 1 5 12C5 9 6 7 10 1Z" fill="#ffc93c"/><rect x="5" y="17" width="10" height="16" rx="2" fill="#f3ead8"/></svg>`;
  const CER = on => `<svg class="cer ${on ? '' : 'no'}" viewBox="0 0 10 34" aria-hidden="true"><rect x="3.500" y="10" width="3" height="23" rx="1" fill="#e8c893"/><ellipse cx="5" cy="8" rx="4" ry="6" fill="#ff6a4d"/></svg>`;
  let last = 0, hs = '', demoN = 0, touch = null; G.paused = false;

  function show(id) { for (const e of document.querySelectorAll('.pant')) e.classList.toggle('ver', e.id === id); G.sceneName = id || 'juego'; $('hud').classList.toggle('ver', !id || id === 'pausa'); document.body.classList.toggle('jugando', !id); }
  function title() { G.paused = false; G.Sound.volume(); demo(); show('titulo'); paint(); }
  function demo() { G.start('tormenta', { demo: true, seed: 11 + demoN++ * 977 }); const n = [1, 6, 11, 16, 21][demoN % 5]; if (n > 1) G.jump(G.run, n); }
  const skinText = k => G.state.seen.includes(k.id) ? (G.state.skin === k.id ? 'Tu personaje: ' : '') + k.name : `${k.name}: ${k.how} (llevas ${k.val(G.state)})`;
  const cur = () => G.SKINS.find(k => k.id === G.state.skin);
  function paint() {
    const S = G.state;
    $('modos').innerHTML = Object.entries(MODES).map(([k, m]) => `<button class="modo ${S.mode === k ? 'on' : ''}" data-m="${k}"><b>${m[0]}</b><span>${m[1]}</span><i>${k === 'turnos' ? '' : (k === 'diario' ? 'Hoy' : 'Récord') + ': ' + G.bestOf(k)}</i></button>`).join('');
    $('jug').classList.toggle('ver', S.mode === 'turnos'); $('jug').innerHTML = '<span>Jugadores</span>' + [2, 3, 4].map(n => `<button class="num ${S.players === n ? 'on' : ''}" data-p="${n}">${n}</button>`).join('');
    $('skins').innerHTML = G.SKINS.map(k => { const ok = S.seen.includes(k.id); return `<button class="skin ${S.skin === k.id ? 'on' : ''} ${ok ? '' : 'no'}" data-s="${k.id}" aria-label="${k.name}${ok ? '' : ', bloqueado: ' + k.how}"><canvas width="120" height="150"></canvas></button>`; }).join('');
    $('skin-t').textContent = skinText(cur()) + ` · ${S.seen.length} de ${G.SKINS.length}`; $('ver').textContent = 'versión ' + G.VERSION_NAME; $('v-mus').value = S.music * 100; $('v-sfx').value = S.sfx * 100; $('v-llu').value = S.rain * 100; anim(0);
  }
  let skT = 0; function anim(dt) { skT += dt; document.querySelectorAll('#skins .skin').forEach((b, i) => { if (b.classList.contains('no') && b.hecho) return; b.hecho = true; const x = b.querySelector('canvas').getContext('2d'), on = b.classList.contains('on'); x.clearRect(0, 0, 120, 150); G.person(x, 60, 138, 1.62, b.dataset.s, { dir: 'd', walk: on ? (skT * 1.6) % 1 : 0, foot: Math.floor(skT * 1.6) % 2, t: skT + i, blink: (skT + i * 0.7) % 3 < 0.1, look: [Math.sin(skT * 0.9 + i), 0.3] }); }); }
  function play() { G.jugado = true; G.Sound.unlock(); G.paused = false; const m = G.state.mode; G.start(m, { players: G.state.players }); hs = ''; if (m === 'turnos') turn(); else show(''); G.Sound.volume(); }
  function turn() { const r = G.run, p = r.players[r.cur]; $('t-n').textContent = 'Jugador ' + (r.cur + 1); $('t-c').innerHTML = 'Cuarto ' + r.n; $('t-l').innerHTML = marks(r); face($('t-f'), ['amarillo', 'gato', 'bruja', 'buzo'][r.cur]); show('turno'); }
  const marks = r => r.players.map((p, i) => `<div class="${i === r.cur && !r.over ? 'on' : ''} ${p.candles <= 0 ? 'fuera' : ''}"><b>Jugador ${i + 1}</b><span>${p.rooms} ${p.rooms === 1 ? 'cuarto' : 'cuartos'}</span><span class="vs">${VELA(p.candles > 0)}${VELA(p.candles > 1)}</span></div>`).join('');
  const face = (cv, id, scared) => { const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); G.person(x, cv.width / 2, cv.height - 14, cv.height / 84, id, { dir: 'd', t: 1, scared: scared || 0, look: [0, 0.2] }); };
  function pause(v) { const r = G.run; if (!r || r.demo || r.over || r.state === 'turno') return; G.paused = v; show(v ? 'pausa' : ''); G.Sound.volume(); }
  function results() {
    const r = G.run; if (r.players) { const w = r.winners; $('f-t').textContent = w.length === 1 ? `¡Gana Jugador ${w[0].i + 1}!` : 'Empate'; $('f-n').textContent = ''; $('f-l').textContent = ''; $('f-w').innerHTML = `<div id="t-l2" class="marca">${marks(r)}</div>`; face($('f-f'), ['amarillo', 'gato', 'bruja', 'buzo'][w[0].i]); }
    else { const falta = r.best0 - r.done; $('f-t').textContent = r.newBest ? '¡Nuevo récord!' : falta === 0 && r.done ? 'Igualaste tu récord' : falta === 1 ? '¡A un cuarto de tu récord!' : `Te quedaste en el cuarto ${r.n}`; $('f-n').textContent = r.done; $('f-l').textContent = r.done === 1 ? 'cuarto cruzado' : 'cuartos cruzados'; $('f-w').textContent = `${WHY[r.why]} · ${G.THEMES[r.room.theme]} · ${r.mode === 'diario' ? 'mejor de hoy' : 'récord'}: ${G.bestOf(r.mode)}`; face($('f-f'), G.state.skin, r.newBest ? 0 : 2); }
    $('f-u').innerHTML = (r.unlocked || []).map(k => `<div>Nuevo personaje: <b>${k.name}</b></div>`).join(''); $('f-c').style.display = r.mode === 'diario' ? '' : 'none'; $('f-c').textContent = 'Copiar resultado'; $('final').classList.toggle('record', !!r.newBest || !!r.players); show('final');
  }
  function hud() {
    const r = G.run; if (!r || r.demo) return; const h = [r.n, r.candles, r.matches, r.done, r.mode, r.cur, r.state].join(); if (h === hs) return; const old = hs; hs = h; $('h-c').textContent = 'Cuarto ' + r.n; $('h-t').textContent = r.players ? `Jugador ${r.cur + 1}` : G.THEMES[r.room.theme];
    $('h-v').innerHTML = [0, 1, 2].slice(0, r.players ? 2 : 3).map(i => VELA(i < r.candles)).join(''); $('h-m').innerHTML = [0, 1, 2].map(i => CER(i < r.matches)).join('') + '<span>Espacio</span>'; $('h-m').classList.toggle('lista', r.state === 'oscuro' && r.matches > 0);
    $('h-r').innerHTML = r.players ? '' : `${r.mode === 'diario' ? 'Mejor de hoy' : 'Récord'} <b>${Math.max(r.best0, r.done)}</b>`;
  }
  const TIP = { 1: { entra: 'Va a caer un rayo. ¡Prepárate para mirar!', mira: 'Memoriza el camino a la puerta', oscuro: 'Camina con las flechas hasta la puerta' }, 2: { oscuro: 'Espacio enciende un cerillo: ves todo por un instante' }, 6: { mira: 'Las tablas rotas aguantan un solo paso' }, 4: { oscuro: 'No te quedes quieto: una sombra seguirá tus huellas' }, 11: { mira: 'Las hornillas se prenden y se apagan', oscuro: 'Pasa cuando la hornilla se apague' }, 16: { mira: 'En los charcos te resbalas hasta salir' }, 21: { mira: 'La araña va y viene por su línea', oscuro: 'Fíjate en sus ojos rojos' } };
  function tip() { const r = G.run; let t = ''; if (r && !r.demo && !r.players && G.sceneName === 'juego') { const k = TIP[r.n]; if (k && (r.n > 2 ? G.state.best.tormenta < r.n + 4 : G.state.games < 6)) t = k[r.state] || ''; } if ($('pista').textContent !== t) $('pista').textContent = t; }

  // ---- controles ----
  const KEYS = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  addEventListener('keydown', e => {
    if (/^(Arrow|Space)/.test(e.code) && e.target.type !== 'range') e.preventDefault(); if (e.repeat) return; const s = G.sceneName, go = e.code === 'Space' || e.code === 'Enter';
    if (s === 'juego') { if (KEYS[e.code]) G.press(KEYS[e.code]); else if (e.code === 'Space') G.useMatch(); else if (e.code === 'Escape' || e.code === 'KeyP') pause(true); return; }
    if (go) e.preventDefault(); if (s === 'titulo' && go) play(); else if (s === 'turno') { if (go) begin(); else if (e.code === 'Escape') title(); } else if (s === 'final') { if (go || e.code === 'KeyR') play(); else if (e.code === 'Escape') title(); } else if (s === 'pausa' && (go || e.code === 'Escape' || e.code === 'KeyP')) pause(false);
  });
  function begin() { G.Sound.unlock(); show(''); G.beginTurn(); }
  const cv = $('lienzo'); cv.addEventListener('pointerdown', e => {
    G.Sound.unlock(); if (G.sceneName !== 'juego') return; const p = G.run.p, q = D.toCell(e.clientX, e.clientY), a = q[0] - p.c, b = q[1] - p.r; if (!a && !b) return; G.press(Math.abs(a) > Math.abs(b) ? (a > 0 ? 'r' : 'l') : b > 0 ? 'd' : 'u');
  });
  addEventListener('blur', () => { if (G.sceneName === 'juego') pause(true); });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; G.Sound.unlock(); G.Sound.click(); b.blur(); const S = G.state, q = b.dataset;
    if (q.m) { if (S.mode === q.m && q.m !== 'turnos') return play(); S.mode = q.m; G.save(); paint(); } else if (q.p) { S.players = +q.p; G.save(); paint(); }
    else if (q.s) { const k = G.SKINS.find(x => x.id === q.s); if (S.seen.includes(k.id)) { S.skin = k.id; G.save(); paint(); } else $('skin-t').textContent = skinText(k); }
    else if (q.a === 'jugar') play(); else if (q.a === 'menu') title(); else if (q.a === 'seguir') pause(false); else if (q.a === 'turno') begin(); else if (q.a === 'cerillo') G.useMatch();
    else if (q.a === 'copiar') { const d = new Date(), t = document.createElement('textarea'); t.value = `APAGÓN, reto del ${d.getDate()}/${d.getMonth() + 1}: crucé ${S.daily.best} cuartos a oscuras. ¿Me ganas?`; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); b.textContent = '¡Copiado!'; }
  });
  $('skins').addEventListener('pointerover', e => { const b = e.target.closest('.skin'); if (b) $('skin-t').textContent = skinText(G.SKINS.find(k => k.id === b.dataset.s)); }); $('skins').addEventListener('pointerleave', () => { $('skin-t').textContent = skinText(cur()); });
  for (const [id, k] of [['v-mus', 'music'], ['v-sfx', 'sfx'], ['v-llu', 'rain']]) $(id).addEventListener('input', e => { G.state[k] = e.target.value / 100; G.Sound.volume(); G.save(); });

  // ---- bucle ----
  G.tick = dt => {
    const r = G.run; if (!G.paused) { let t = dt; while (t > 0) { G.step(r, Math.min(t, 1 / 60)); t -= 1 / 60; } }
    if (r.demo && G.sceneName === 'titulo' && (r.over || r.done >= 2)) { if (r.over || r.state === 'entra') demo(); }
    if (G.sceneName === 'juego') { if (r.over) { results(); } else if (r.state === 'turno') turn(); }
    if (G.sceneName === 'titulo') anim(dt); hud(); tip(); D.frame(G.run, G.paused ? 0 : dt);
  };
  function loop(t) { requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (!G.hold) G.tick(dt); }
  G.load(); if (G.unlock().length) G.save(); D.init(cv); title(); requestAnimationFrame(loop);
})();
