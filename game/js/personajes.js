// Los personajes. Se dibujan parados en (0,0), unos 62 de alto; k los escala.
// Cada uno tiene: piernas, torso (tela con textura), manos, cabeza, y lo que carga. Todo tiene frente, lado y espalda.
(function () {
  const G = window.G, TAU = Math.PI * 2, INK = '#1a1230', memo = new Map();
  const mix = (a, b, k) => { const id = a + b + k; let r = memo.get(id); if (!r) { const f = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), p = f(a), q = f(b); r = '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); memo.set(id, r); } return r; };
  // lo que se está dibujando en este momento
  let x, o, side, back, t, sw, lean, up, hx, burn, fr;
  const C = c => (burn ? mix(c, '#17121d', 0.86) : c), dk = (c, k) => mix(c, '#1a1038', k || 0.26), lt = (c, k) => mix(c, '#ffffff', k || 0.3), B = () => x.beginPath();
  const F = c => { x.fillStyle = C(c); x.fill(); }, L = (c, w, f) => { x.strokeStyle = C(c); x.lineWidth = w; B(); f(); x.stroke(); };
  const el = (a, b, rx, ry, c, r) => { B(); x.ellipse(a, b, rx, ry, r || 0, 0, TAU); F(c); };
  const pts = (...p) => () => { x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); };
  const oval = (a, b, rx, ry, r) => () => x.ellipse(a, b, rx, ry, r || 0, 0, TAU), box = (a, b, w, h, r) => () => x.roundRect(a, b, w, h, r || 0);
  // figura con volumen: sombra del lado derecho, contorno del mismo color y textura recortada adentro
  const V = (f, c, d, tex) => {
    d = d === undefined ? 2.6 : d; x.save(); B(); f(); F(dk(c)); x.clip(); x.translate(-d, -d * 0.55); B(); f(); F(c); x.translate(d, d * 0.55); if (tex) tex(); x.restore(); L(dk(c, 0.5), 0.9, f);
  };
  const brillo = (a, b, rx, ry, r, al) => { x.save(); x.globalAlpha *= al || 0.35; el(a, b, rx, ry, '#ffffff', r); x.restore(); };

  // ---- texturas (se recortan a la figura) ----
  const azar = i => { const v = Math.sin(i * 127.1 + 31.7) * 43758.5; return v - Math.floor(v); };
  const tex = {
    // tela tejida: hilos cruzados
    tela: (c, a) => () => { x.save(); x.globalAlpha *= a || 0.5; L(dk(c, 0.2), 0.45, () => { for (let i = -24; i < 24; i += 2.4) { x.moveTo(i, -30); x.lineTo(i + 3, 2); } }); L(lt(c, 0.28), 0.4, () => { for (let j = -30; j < 2; j += 2.2) { x.moveTo(-20, j); x.lineTo(20, j + 0.8); } }); x.restore(); },
    // punto de lana: hileras de V
    lana: (c, y0, y1) => () => { L(dk(c, 0.24), 0.6, () => { for (let j = y0; j < y1; j += 2.6) for (let i = -24; i < 26; i += 3) { x.moveTo(i, j); x.lineTo(i + 1.5, j + 1.6); x.lineTo(i + 3, j); } }); },
    // pelo corto
    pelo: (c, cx, cy, rx, ry, n) => () => { for (const [z, col] of [[0, dk(c, 0.26)], [1, lt(c, 0.26)]]) L(col, 0.6, () => { for (let i = z; i < n; i += 2) { const a = azar(i) * TAU, r = Math.sqrt(azar(i + 99)), X = cx + Math.cos(a) * rx * r, Y = cy + Math.sin(a) * ry * r; x.moveTo(X, Y); x.lineTo(X + (X - cx) * 0.09, Y + 2.4); } }); },
    // rayones y brillo de metal
    metal: (c, cx, cy, r) => () => { L(lt(c, 0.45), 0.5, () => { for (let i = 0; i < 9; i++) { const X = cx + (azar(i) - 0.5) * r * 2, Y = cy + (azar(i + 40) - 0.5) * r * 2; x.moveTo(X, Y); x.lineTo(X + 2 + azar(i + 7) * 2, Y - 1.6); } }); L(dk(c, 0.3), 0.45, () => { for (let i = 0; i < 7; i++) { const X = cx + (azar(i + 60) - 0.5) * r * 2, Y = cy + (azar(i + 80) - 0.5) * r * 2; x.moveTo(X, Y); x.lineTo(X + 2.4, Y + 1); } }); },
    // poros y manchitas
    puntos: (c, cx, cy, rx, ry, n) => () => { for (let i = 0; i < n; i++) { const a = azar(i + 5) * TAU, r = Math.sqrt(azar(i + 55)); el(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, 0.45 + azar(i) * 0.35, 0.45, i % 3 ? dk(c, 0.22) : lt(c, 0.3)); } },
  };
  // puntadas
  const costura = (c, f) => { x.save(); x.setLineDash([1.7, 1.5]); L(c, 0.75, f); x.restore(); };
  const parche = (a, b, z, c, r) => { x.save(); x.translate(a, b); x.rotate(r || 0); B(); x.roundRect(-z, -z, z * 2, z * 2, 0.8); F(c); costura(lt(c, 0.6), () => x.rect(-z + 0.7, -z + 0.7, z * 2 - 1.4, z * 2 - 1.4)); x.restore(); };
  const boton = (a, b, c, r) => { r = r || 1.5; el(a + 0.3, b + 0.4, r, r, dk(c, 0.5)); el(a, b, r, r, c); el(a - 0.4, b, 0.32, 0.32, dk(c, 0.6)); el(a + 0.5, b, 0.32, 0.32, dk(c, 0.6)); };
  const estrella = (a, b, r, c) => { B(); for (let i = 0; i < 10; i++) { const n = i * TAU / 10 - TAU / 4, z = i % 2 ? r * 0.45 : r; x.lineTo(a + Math.cos(n) * z, b + Math.sin(n) * z); } x.closePath(); F(c); };

  // ---- partes comunes ----
  const TOR = () => { x.moveTo(-10, -28); x.quadraticCurveTo(0, -30, 10, -28); x.quadraticCurveTo(13, -18, 15, -5); x.quadraticCurveTo(0, 2, -15, -5); x.quadraticCurveTo(-13, -18, -10, -28); x.closePath(); };
  function torso(c, tx, det) { x.save(); x.transform(1, 0, lean / 23, 1, 28 * lean / 23, 0); V(TOR, c, 3, tx); x.save(); B(); TOR(); x.clip(); det(); x.restore(); x.restore(); }
  const mano = (e, c) => { const X = e * (14 + sw * 0.2 * e), Y = -11 + up; el(X, Y, 3.5, 3.5, dk(c, 0.5)); el(X, Y, 2.8, 2.8, c); el(X - 0.8, Y - 0.8, 1.2, 1, lt(c, 0.35)); };
  function brazo(e, c, puno, hand) { const X = e * (14 + sw * 0.2 * e), f = () => { x.moveTo(e * 10.5, -24); x.quadraticCurveTo(e * 14, -20 + up * 0.4, X, -14 + up); }; L(dk(c, 0.5), 7.8, f); L(c, 6.2, f); L(lt(c, 0.22), 1.6, () => { x.moveTo(e * 10.5 - 1.4, -23); x.quadraticCurveTo(e * 14 - 1.4, -20 + up * 0.4, X - 1.4, -15 + up); }); L(dk(c, 0.3), 0.7, () => { x.moveTo(e * 11 - 1, -19 + up * 0.4); x.lineTo(e * 14.5, -18.4 + up * 0.5); }); if (puno) L(puno, 2, () => { x.moveTo(X - 3, -13.4 + up); x.lineTo(X + 3, -13.4 + up); }); if (hand) mano(e, hand); }
  function bota(X, Y, c, suela, det) { x.save(); x.translate(X, Y); V(box(-4.2, -7, 8.4, 8.6, 3), c, 1.6); B(); x.roundRect(-4.6, 0, 9.2, 2.2, 1); F(suela || dk(c, 0.55)); brillo(-1.6, -4.4, 1.1, 1.7, 0.3, 0.4); if (det) det(); x.restore(); }
  const mia = () => (back ? -1 : side || 1), en = (e, f) => { x.save(); x.translate(e * (14 + sw * 0.2 * e), -11 + up); f(); x.restore(); }; // lo que lleva en la mano
  function mejillas(c) { if (back) return; x.save(); x.globalAlpha *= 0.55; for (const e of [-1, 1]) el(hx + fr + e * 8.6, -32.5, 2.3, 1.5, c); x.restore(); }
  function ojos(cy, q) {
    q = q || {}; const cx = hx + fr, big = o.scared > 1 ? 1.22 : 1, lx = o.look ? o.look[0] : side, ly = o.look ? o.look[1] : o.dir === 'd' ? 0.6 : 0;
    for (const e of [-1, 1]) {
      const ex = cx + e * (q.sep || 4.7); if (o.blink) { x.strokeStyle = q.cierra || INK; x.lineWidth = 1.3; B(); x.arc(ex, cy - 0.6, 2.7, 0.35, Math.PI - 0.35); x.stroke(); continue; }
      B(); x.ellipse(ex, cy, 4.3 * big, 5 * big, 0, 0, TAU); x.fillStyle = q.aro || 'rgba(26,18,48,.42)'; x.fill(); B(); x.ellipse(ex, cy, 3.7 * big, 4.4 * big, 0, 0, TAU); x.fillStyle = burn ? '#fff' : q.blanco || '#fff'; x.fill();
      const pX = ex + lx * 1.4, pY = cy + ly * 1.3, z = o.scared > 1 ? 0.72 : 1; if (q.iris && !burn) { B(); x.ellipse(pX, pY, 2.7 * z, 3 * z, 0, 0, TAU); x.fillStyle = q.iris; x.fill(); } B(); x.ellipse(pX, pY, (q.gato ? 1 : q.iris ? 1.6 : 2) * z, (q.gato ? 2.6 : q.iris ? 1.9 : 2.4) * z, 0, 0, TAU); x.fillStyle = INK; x.fill(); B(); x.arc(pX - 0.8, pY - 1, 0.75, 0, TAU); x.fillStyle = '#fff'; x.fill();
      if (q.ceja) L(q.ceja, 1.5, () => { const a = o.scared > 1 ? -1.6 : q.serio ? 1.2 : -0.2; x.moveTo(ex - e * 3, cy - 6.4 * big + a); x.lineTo(ex + e * 3.2, cy - 6.4 * big - (o.scared > 1 ? -0.8 : 0.4)); });
    }
  }
  function boca(y, c) { const cx = hx + fr; if (o.scared > 1) { el(cx, y, 2.2, 2.9, c || INK); el(cx, y + 1.3, 1.3, 1.1, '#d1495b'); } else L(c || INK, 1.3, () => { x.moveTo(cx - 2.8, y - 1); x.quadraticCurveTo(cx, y + (o.scared ? -1 : 1.5), cx + 2.8, y - 1); }); }
  const nariz = (c, z) => el(hx + fr + side * 1.2, -34.2, z || 1.5, z ? z * 0.85 : 1.2, c);
  function cabeza(c, tx) { V(oval(hx, -38, 13.6, 13), c, 2.6, tx); }
  function pelo(c, f) { V(f, c, 2, () => L(dk(c, 0.35), 0.6, () => { for (let i = -14; i <= 14; i += 3) { x.moveTo(hx + i * 0.6, -54); x.quadraticCurveTo(hx + i * 1.1, -42, hx + i, -24); } })); }
  const nuca = c => pelo(c, oval(hx, -38, 14, 13.4));

  // ---- los doce ----
  const S = {
    amarillo: {
      bota: (X, Y) => bota(X, Y, '#d1495b', '#6d1f32', () => L('#ef8a94', 1, () => { x.moveTo(-3.6, -5.6); x.lineTo(3.6, -5.6); })), brazo: ['#ffc93c', '#fff0b8', '#f1c9a0'],
      cuerpo() {
        torso('#ffc93c', () => { L('#ffe08a', 1.1, () => { for (const a of [-9, -3, 5, 11]) { x.moveTo(a * 0.7, -26); x.quadraticCurveTo(a, -14, a * 1.15, 0); } }); L('#e2a41f', 0.8, () => { for (const a of [-6, 2, 8]) { x.moveTo(a * 0.8, -20); x.quadraticCurveTo(a * 1.2, -10, a * 1.1, 0); } }); }, () => {
          L('#fff5cf', 2.4, () => { x.moveTo(-16, -7.6); x.quadraticCurveTo(0, -1.4, 16, -7.6); }); costura('#c98a12', () => { x.moveTo(-16, -9.6); x.quadraticCurveTo(0, -3.4, 16, -9.6); });
          if (back) { L('#d99a1a', 1.2, () => { x.moveTo(0, -20); x.lineTo(0, 0); }); return; }
          const f = side * 3; L('#d99a1a', 1.6, () => { x.moveTo(f, -26); x.lineTo(f, 0); }); for (const y of [-21, -14.5]) { L('#8a5a1a', 1.3, () => { x.moveTo(f - 3, y); x.lineTo(f + 3, y); }); boton(f + 3.2, y, '#a8683f', 1.3); }
          B(); x.roundRect(f - 11, -14, 7, 6.6, 1.2); F('#f0b424'); // ranita en el bolsillo
          el(f - 9.4, -17, 1.7, 1.8, '#5fae57'); el(f - 5.6, -17, 1.7, 1.8, '#5fae57'); el(f - 7.5, -15, 3.4, 2.7, '#6cc263'); el(f - 9.3, -17.2, 0.75, 0.8, INK); el(f - 5.7, -17.2, 0.75, 0.8, INK); L('#2f6b34', 0.7, () => { x.moveTo(f - 9, -14.6); x.quadraticCurveTo(f - 7.5, -13.7, f - 6, -14.6); }); B(); x.roundRect(f - 11, -13.4, 7, 6, 1.2); F('#ffd563'); costura('#c98a12', () => { x.moveTo(f - 10.5, -12); x.lineTo(f - 4.5, -12); });
        });
      },
      cabeza() {
        const cap = () => { x.moveTo(-15 + hx, -31); x.bezierCurveTo(-18 + hx, -48, -7 + hx, -55, hx - side * 5, -61); x.bezierCurveTo(7 + hx, -55, 18 + hx, -48, 15 + hx, -31); x.quadraticCurveTo(hx, -21, -15 + hx, -31); };
        V(cap, '#ffc93c', 3, () => L('#e2a41f', 0.9, () => { x.moveTo(hx - side * 5, -61); x.quadraticCurveTo(hx - 12, -48, hx - 11, -27); x.moveTo(hx - side * 5, -61); x.quadraticCurveTo(hx + 12, -48, hx + 11, -27); if (back) { x.moveTo(hx, -60); x.lineTo(hx, -24); } }));
        if (!back) { V(oval(hx + fr * 0.8, -37, 12.4, 10.8), '#ffdc75', 1); el(hx + fr * 0.8, -37, 10.9, 9.4, '#4a2f4c'); el(hx + fr * 0.8 + 0.5, -35.8, 10, 8.2, '#e9b98f'); mejillas('#e8737a'); B(); x.ellipse(hx + fr * 0.8, -44, 7.5, 2.8, 0, 0, Math.PI); F('#7a4a30'); }
        for (const [a, b] of [[-10, -46], [8, -51], [12, -39], [-4, -54]]) { B(); x.ellipse(hx + a, b, 0.9, 1.5, 0, 0, TAU); x.fillStyle = 'rgba(255,255,255,.75)'; x.fill(); }
        const g = (t * 0.7) % 1; if (!burn) { B(); x.ellipse(hx - 14, -29 + g * 22, 0.9, 1.7, 0, 0, TAU); x.fillStyle = `rgba(190,228,255,${0.9 - g * 0.8})`; x.fill(); }
      },
      cara() { ojos(-37.6); boca(-29.6); },
    },
    explorador: {
      bota: (X, Y) => bota(X, Y, '#7a5233', '#2f1d10', () => L('#e8d3a4', 0.8, () => { for (const y of [-4.6, -2.6]) { x.moveTo(-1.6, y); x.lineTo(1.8, y + 0.9); } })), brazo: ['#e3c98f', '#b8935a', '#e2a679'],
      detras() { if (!back) { V(box(-13 - side * 5, -29, 26, 21, 5), '#7a8f4f', 2); V(box(-13 - side * 5, -34, 26, 6, 3), '#b0645a', 1.4); } },
      cuerpo() {
        torso('#e3c98f', tex.tela('#e3c98f', 0.6), () => {
          B(); x.rect(-20, -9.5, 40, 12); F('#66794a'); L('#4c5c36', 0.7, () => { for (let i = -16; i < 18; i += 3.4) { x.moveTo(i * 0.85, -9); x.lineTo(i, 1); } }); B(); x.rect(-20, -11.6, 40, 3.2); F('#5a3820'); if (back) return;
          const f = side * 3; B(); x.roundRect(f - 2.4, -12.4, 4.8, 4.6, 1); F('#e8b84a'); B(); x.rect(f - 1.1, -11.2, 2.2, 2.2); F('#5a3820'); L('#c4a566', 1, () => { x.moveTo(f, -26); x.lineTo(f, -12); }); L('#9c6b3c', 2.4, () => { x.moveTo(-9, -29); x.lineTo(-10, -12); x.moveTo(9, -29); x.lineTo(10, -12); });
          for (const e of [-1, 1]) { B(); x.roundRect(f + e * 5.6 - 2.6, -20.4, 5.2, 5, 0.8); F('#d1b374'); L('#a2824a', 0.7, () => { x.moveTo(f + e * 5.6 - 2.6, -18.6); x.lineTo(f + e * 5.6, -17.4); x.lineTo(f + e * 5.6 + 2.6, -18.6); }); }
          B(); pts(-8 + f, -29, 8 + f, -29, 1 + f, -21.5)(); F('#d1495b'); for (const a of [-3, 1, 4]) el(f + a, -26.6, 0.6, 0.6, '#ffd9d9');
        });
        if (back) { V(box(-12, -29, 24, 21, 5), '#7a8f4f', 2.4, tex.tela('#7a8f4f', 0.7)); V(box(-8, -20, 16, 10, 2.5), '#8ea45e', 1.4); costura('#dfe6b4', () => { x.moveTo(-6.5, -17); x.lineTo(6.5, -17); }); boton(0, -14.6, '#e8b84a', 1.4); V(box(-14, -35, 28, 7, 3.5), '#b0645a', 1.6, () => L('#e6b0a4', 1, () => { for (const a of [-9, -7, 7, 9]) { x.moveTo(a, -36); x.lineTo(a, -27); } })); }
      },
      mano(e) { en(e, () => { V(box(-4.6, -4.6, 4, 7, 1.4), '#4a4f66', 1); V(box(0.4, -4.6, 4, 7, 1.4), '#4a4f66', 1); el(-2.6, 2.6, 1.9, 1, '#9fdcff'); el(2.4, 2.6, 1.9, 1, '#9fdcff'); }); },
      cabeza() {
        for (const e of back ? [-1, 1] : side ? [-side] : [-1, 1]) { const s1 = Math.sin(t * 2.4 + e) * 0.8 - side * sw * 0.3; for (let i = 0; i < 3; i++) V(oval(hx + e * (12.6 + i * 0.7) + s1 * i * 0.5, -30 + i * 4.6, 3.1 - i * 0.35, 3), '#8a4f2c', 1); el(hx + e * 14.4 + s1, -17.6, 1.9, 1.3, '#d1495b'); }
        if (back) nuca('#8a4f2c'); else { cabeza('#eebc90'); pelo('#8a4f2c', () => { x.moveTo(hx - 14, -36); x.quadraticCurveTo(hx - 13, -52, hx, -52); x.quadraticCurveTo(hx + 13, -52, hx + 14, -36); x.quadraticCurveTo(hx + 9, -44, hx + 2 + fr, -44); x.quadraticCurveTo(hx - 8, -44, hx - 14, -36); }); mejillas('#e07a68'); for (const e of [-1, 1]) for (const [a, b] of [[7.4, -34], [9.4, -34.6], [8.3, -32.4]]) el(hx + fr + e * a, b, 0.45, 0.45, '#b06a44'); nariz('#d99468'); }
        V(oval(hx, -46.5, 20, 5.2), '#d8bd84', 1.6, tex.tela('#d8bd84', 0.5)); const c2 = () => { x.moveTo(hx - 13, -47.5); x.bezierCurveTo(hx - 13, -64, hx + 13, -64, hx + 13, -47.5); x.quadraticCurveTo(hx, -43.6, hx - 13, -47.5); }; V(c2, '#efdcae', 2.8, () => L('#c9ab6c', 0.9, () => { for (const a of [-8, 0, 8]) { x.moveTo(hx, -61); x.quadraticCurveTo(hx + a * 1.2, -55, hx + a, -46); } })); L('#8a5f3b', 2.6, () => { x.moveTo(hx - 12.6, -49.4); x.quadraticCurveTo(hx, -45.4, hx + 12.6, -49.4); }); el(hx, -60, 1.7, 1.2, '#c9ab6c'); if (!back) boton(hx + fr, -47.6, '#e8b84a', 1.6);
      },
      cara() { ojos(-37.4, { iris: '#5f8f4a', ceja: '#6b3a1f' }); boca(-29.6); },
    },
    pijama: {
      bota: (X, Y, e) => { V(oval(X, Y - 2.4, 5, 4.3), '#f4f1ff', 1.4, tex.pelo('#f4f1ff', X, Y - 2, 5, 4, 14)); if (!back) { for (const a of [-1.7, 1.7]) { V(oval(X + a, Y - 7, 1.3, 3, a * 0.12), '#f4f1ff', 0.6); el(X + a, Y - 6.8, 0.55, 1.8, '#ff9ab8'); } el(X - 1.6, Y - 2.8, 0.6, 0.7, INK); el(X + 1.6, Y - 2.8, 0.6, 0.7, INK); el(X, Y - 1.4, 0.8, 0.6, '#ff7a9c'); } }, brazo: ['#8fc7f2', '#ffffff', '#f2c39c'],
      cuerpo() { torso('#8fc7f2', () => { L('#a9d6f8', 2.2, () => { for (let i = -15; i < 17; i += 5) { x.moveTo(i * 0.7, -30); x.lineTo(i * 1.05, 2); } }); tex.tela('#8fc7f2', 0.35)(); }, () => { for (const [a, b, r] of [[-9, -19, 1.9], [8, -22, 1.6], [10, -9, 2], [-10, -8, 1.7], [-3.5, -12, 1.4], [4, -4, 1.5]]) estrella(a, b, r, '#fff3b0'); L('#ffffff', 2.2, () => { x.moveTo(-16, -4.6); x.quadraticCurveTo(0, 2, 16, -4.6); }); if (back) return; const f = side * 3; L('#ffffff', 1.5, () => { x.moveTo(f, -26); x.lineTo(f, 0); }); for (const y of [-20, -13, -6]) boton(f + 2.6, y, '#ffffff'); for (const e of [-1, 1]) { B(); pts(f, -24, f + e * 9, -27.5, f + e * 6.5, -21.4)(); F('#ffffff'); } }); },
      mano(e) { en(e, () => { x.rotate(Math.sin(t * 2.2) * 0.08 + e * 0.1); const c = '#b57a45'; for (const a of [-1, 1]) { V(oval(a * 2.7, 9.6, 1.9, 2.4), c, 0.8); V(oval(a * 3.7, 4.6, 1.5, 2.4, a * -0.6), c, 0.8); V(oval(a * 2.9, -4, 1.7, 1.7), c, 0.6); } V(oval(0, 5.6, 3.7, 4.2), c, 1.2, tex.pelo(c, 0, 5.6, 3.6, 4, 14)); el(0, 6.2, 2.1, 2.6, '#e3b780'); V(oval(0, -1.2, 4, 3.5), c, 1.2, tex.pelo(c, 0, -1, 4, 3.4, 14)); if (!back) { el(0, 0, 1.8, 1.4, '#e3b780'); el(0, -0.6, 0.7, 0.5, INK); el(-1.6, -1.9, 0.6, 0.6, INK); boton(1.6, -1.9, '#8fc7f2', 1); } costura('#6b4122', () => { x.moveTo(0, 2.6); x.lineTo(0, 9); }); }); },
      cabeza() {
        if (back) nuca('#7a4a30'); else { cabeza('#f6cfae'); pelo('#7a4a30', () => { x.moveTo(hx - 13.8, -38); x.lineTo(hx - 13, -47); x.lineTo(hx + 13, -47); x.lineTo(hx + 13.8, -38); x.lineTo(hx + 10, -43); x.lineTo(hx + 6, -40.6); x.lineTo(hx + 1, -43.4); x.lineTo(hx - 5, -40.6); x.lineTo(hx - 10, -43); x.closePath(); }); mejillas('#f08a8a'); nariz('#e3a27c'); }
        const a = Math.sin(t * 3) * 2 - side * 6; V(() => { x.moveTo(hx - 14, -44); x.quadraticCurveTo(hx - 4, -68, hx + 15 + a, -60); x.quadraticCurveTo(hx + 20 + a, -52, hx + 17 + a, -48); x.quadraticCurveTo(hx + 12 + a * 0.5, -54, hx + 14, -44); x.closePath(); }, '#4f8fd6', 2.4, () => { L('#7fb4ec', 2.4, () => { for (const b of [-6, 3, 12]) { x.moveTo(hx + b, -40); x.quadraticCurveTo(hx + b + 1, -54, hx + b + 9 + a, -66); } }); estrella(hx - 4, -51, 1.7, '#fff3b0'); estrella(hx + 8 + a * 0.5, -56, 1.6, '#fff3b0'); });
        V(box(hx - 15, -47, 30, 6.4, 3.2), '#ffffff', 1.4, tex.lana('#ffffff', -48, -40)); V(oval(hx + 18 + a, -46, 4.2, 4.2), '#ffffff', 1.4, tex.pelo('#e6e2f8', hx + 18 + a, -46.5, 4, 4, 16));
      },
      cara() { ojos(-36.8, { iris: '#4f8fd6', ceja: '#6b3f28' }); boca(-29.2); },
    },
    gato: {
      bota: (X, Y) => { V(oval(X, Y - 2.6, 4.8, 4.6), '#efe6ff', 1.4); L('#a99bc8', 0.8, () => { for (const a of [-1.5, 1.5]) { x.moveTo(X + a, Y - 0.6); x.lineTo(X + a, Y + 1.6); } }); }, brazo: ['#8c7bb8', '#8c7bb8', '#efe6ff'],
      detras() { const f = Math.sin(t * 2.6) * 4, e = side ? -side : 1; L('#4a3f70', 6.4, () => { x.moveTo(e * 9, -7); x.bezierCurveTo(e * 26, -4, e * 18 + f, -22, e * 25 + f, -30); }); L('#8c7bb8', 4.8, () => { x.moveTo(e * 9, -7); x.bezierCurveTo(e * 26, -4, e * 18 + f, -22, e * 25 + f, -30); }); L('#efe6ff', 4.6, () => { x.moveTo(e * 24 + f, -26.4); x.lineTo(e * 25 + f, -30); }); },
      cuerpo() { torso('#8c7bb8', tex.pelo('#8c7bb8', 0, -13, 15, 16, 80), () => { if (back) { L('#64548f', 2.2, () => { for (const y of [-23, -16.6, -10]) { x.moveTo(-6, y); x.quadraticCurveTo(0, y + 3, 6, y); } }); return; } el(side * 4, -10, 8, 10.6, '#d8cdf0'); tex.pelo('#d8cdf0', side * 4, -10, 7.4, 10, 36)(); L('#64548f', 2, () => { for (const y of [-17, -11]) for (const e of [-1, 1]) { x.moveTo(e * 17, y); x.lineTo(e * 10.6, y + 1.6); } }); }); V(box(-10 + hx, -29.4, 20, 4.2, 2), '#d1495b', 1); if (!back) { V(oval(hx + fr * 0.6, -24, 2.9, 2.9), '#ffc93c', 1); L('#8a5a1a', 0.9, () => { x.moveTo(hx + fr * 0.6 - 2, -23.6); x.lineTo(hx + fr * 0.6 + 2, -23.6); }); el(hx + fr * 0.6, -22.4, 0.7, 0.7, '#6b3f10'); } },
      cabeza() {
        for (const e of [-1, 1]) { const q = Math.sin(t * 2 + e) * 0.8 - (o.scared > 1 ? -4 : 0), z = e * (o.scared > 1 ? 4 : 0); V(pts(e * 14.4 + hx, -41, e * 12.6 + hx + z, -62 + q, e * 2.6 + hx, -50), '#8c7bb8', 1.6); if (!back) { B(); pts(e * 11.8 + hx, -46, e * 11 + hx + z, -57 + q, e * 5.6 + hx, -50.4)(); F('#ff9ad0'); L('#efe6ff', 0.8, () => { x.moveTo(e * 6.6 + hx, -48); x.lineTo(e * 9 + hx, -53); x.moveTo(e * 8 + hx, -47); x.lineTo(e * 10.4 + hx, -51); }); } }
        V(oval(hx, -38.5, 15.6, 13.6), '#8c7bb8', 2.8, tex.pelo('#8c7bb8', hx, -39, 15, 13, 80)); L('#64548f', 2.1, () => { for (const a of [-4.4, 0, 4.4]) { x.moveTo(hx + a * (back ? 1.4 : 1), -51.4 + Math.abs(a) * 0.2); x.lineTo(hx + a * 0.8, back ? -43 : -46.4); } if (!back) for (const e of [-1, 1]) { x.moveTo(hx + e * 15.2, -39); x.lineTo(hx + e * 12, -38.4); x.moveTo(hx + e * 14.4, -34); x.lineTo(hx + e * 11.6, -34.4); } }); if (back) return;
        const cx = hx + fr; el(cx - 2.6, -30.8, 4.1, 3.4, '#efe6ff'); el(cx + 2.6, -30.8, 4.1, 3.4, '#efe6ff');
      },
      cara() { const cx = hx + fr; ojos(-39, { iris: '#c9e04a', gato: true, sep: 5.4 }); B(); pts(cx - 1.9, -33.6, cx + 1.9, -33.6, cx, -31.6)(); F('#ff7ab0'); if (o.scared > 1) boca(-28.6); else L(INK, 1, () => { x.moveTo(cx - 3, -30.2); x.quadraticCurveTo(cx - 1.2, -28.6, cx, -31.4); x.quadraticCurveTo(cx + 1.2, -28.6, cx + 3, -30.2); }); L('#ffffff', 0.65, () => { for (const e of [-1, 1]) for (const a of [-1.6, 0.2, 2]) { x.moveTo(cx + e * 5.6, -31.4 + a * 0.4); x.lineTo(cx + e * 15, -32.4 + a * 1.7); } }); },
    },
    bruja: {
      bota: (X, Y, e) => { L('#f3ead8', 4.6, () => { x.moveTo(X, Y - 7); x.lineTo(X, Y - 3); }); L('#e07a2c', 1.3, () => { x.moveTo(X - 2.2, Y - 5.6); x.lineTo(X + 2.2, Y - 5.6); }); const d = side || e; V(() => { x.moveTo(X - 4 * d, Y - 4.4); x.lineTo(X + 2 * d, Y - 4.4); x.quadraticCurveTo(X + 5 * d, Y - 1.6, X + 7.6 * d, Y - 3.4); x.quadraticCurveTo(X + 7 * d, Y + 1.8, X + 2 * d, Y + 1.8); x.lineTo(X - 4 * d, Y + 1.8); x.closePath(); }, '#33204a', 1.2); B(); x.rect(X - 1.8, Y - 3.6, 3.2, 2.6); F('#ffb52e'); }, brazo: ['#7a3fa0', '#ffb52e', '#b9d98f'],
      cuerpo() { torso('#7a3fa0', () => { tex.tela('#7a3fa0', 0.45)(); L('#5c2b7d', 1.3, () => { for (const a of [-9, -4, 5, 10]) { x.moveTo(a * 0.7, -14); x.quadraticCurveTo(a, -8, a * 1.2, 2); } }); }, () => { for (const [a, b, r] of [[-9, -7, 1.7], [9.4, -9, 1.9], [5, -4, 1.3]]) estrella(a, b, r, '#ffd277'); L('#ffb52e', 1.6, () => { x.moveTo(-16, -4.8); for (let i = 0; i <= 8; i++) x.lineTo(-16 + i * 4, i % 2 ? -1.4 : -4.4 + Math.sin(i / 8 * Math.PI) * 2.6); }); B(); x.rect(-20, -17, 40, 3); F('#33204a'); if (back) return; const f = side * 3; V(box(f - 3, -18.4, 6, 5.6, 1), '#ffb52e', 1); B(); x.rect(f - 1.2, -16.8, 2.4, 2.4); F('#33204a'); L('#c79be0', 0.9, () => { x.moveTo(f - 3, -27); x.lineTo(f + 3, -23); x.moveTo(f + 3, -27); x.lineTo(f - 3, -23); x.moveTo(f - 2.4, -22.4); x.lineTo(f + 2.4, -19.6); }); parche(f - 8.6, -9.6, 2.7, '#4f9a78', 0.2); }); },
      mano(e) { en(e, () => { x.rotate(e * 0.08); L('#4a2c17', 3.4, () => { x.moveTo(0, -23); x.lineTo(0, 4); }); L('#a8703c', 2.2, () => { x.moveTo(0, -23); x.lineTo(0, 4); }); L('#7d4e26', 0.5, () => { x.moveTo(0.5, -20); x.lineTo(0.3, -12); x.moveTo(-0.4, -9); x.lineTo(-0.2, -2); }); V(() => { x.moveTo(-1.8, 2); x.lineTo(1.8, 2); x.quadraticCurveTo(5.6, 6, 4.8, 12.4); x.lineTo(2.4, 11); x.lineTo(0.4, 12.8); x.lineTo(-2, 11); x.lineTo(-4.6, 12.4); x.quadraticCurveTo(-5.6, 6, -1.8, 2); }, '#e0b04f', 1.6, () => L('#9c7426', 0.6, () => { for (const a of [-3, -1.5, 0, 1.5, 3]) { x.moveTo(a * 0.4, 2); x.lineTo(a * 1.3, 13); } })); L('#d1495b', 1.4, () => { x.moveTo(-2.6, 4.2); x.lineTo(2.6, 4.2); }); }); mano(e, '#b9d98f'); },
      cabeza() {
        const c = '#e07a2c', m = Math.sin(t * 2) * 0.8; if (back) pelo(c, () => { x.moveTo(hx - 15, -44); x.bezierCurveTo(hx - 21, -30, hx - 13 + m, -22, hx - 15 + m, -14); x.lineTo(hx - 8 + m, -18); x.lineTo(hx + m, -13); x.lineTo(hx + 8 + m, -18); x.lineTo(hx + 15 + m, -14); x.bezierCurveTo(hx + 13 + m, -22, hx + 21, -30, hx + 15, -44); x.closePath(); }); else { cabeza('#c6e09a', tex.puntos('#c6e09a', hx, -38, 12, 11, 16)); for (const e of [-1, 1]) pelo(c, () => { x.moveTo(hx + e * 8, -48); x.bezierCurveTo(hx + e * 21, -42, hx + e * 12, -32, hx + e * 18 + m, -21); x.quadraticCurveTo(hx + e * 12, -22, hx + e * 10.4, -29); x.quadraticCurveTo(hx + e * 11.4, -40, hx + e * 6, -45); x.closePath(); }); mejillas('#8fbf5f'); nariz('#9cc56d', 2); el(hx + fr + 6.4, -29.4, 0.9, 0.9, '#7fa552'); }
        const h = '#4d2368', p = Math.sin(t * 2), X = hx + 9 - side * 9; V(oval(hx, -46.6, 23, 5.6), h, 1.8, tex.tela(h, 0.8)); V(() => { x.moveTo(hx - 13, -47.6); x.quadraticCurveTo(hx - 6, -64, hx - 1, -67); x.quadraticCurveTo(X - 3, -76 + p, X, -74 + p); x.quadraticCurveTo(hx + 6, -68, hx + 7, -62); x.quadraticCurveTo(hx + 10, -56, hx + 13, -47.6); x.quadraticCurveTo(hx, -43, hx - 13, -47.6); }, h, 2.4, () => { L('#351448', 1, () => { x.moveTo(hx - 5, -60); x.quadraticCurveTo(hx + 1, -58, hx + 6, -61); x.moveTo(hx - 2, -66); x.quadraticCurveTo(hx + 2, -64, hx + 6, -66); }); L('#6d3a8c', 0.6, () => { for (let i = -10; i < 12; i += 3) { x.moveTo(hx + i, -46); x.lineTo(hx + i * 0.5, -66); } }); });
        L('#ffb52e', 3, () => { x.moveTo(hx - 12.4, -49.6); x.quadraticCurveTo(hx, -45, hx + 12.4, -49.6); }); if (!back) { V(box(hx + fr - 2.8, -50.4, 5.6, 5, 0.8), '#ffe08a', 0.8); B(); x.rect(hx + fr - 1.2, -49.2, 2.4, 2.6); F(h); } parche(hx - 4.6, -55, 2.2, '#8c4aa8', -0.3);
        L('#e8dcf5', 0.5, () => { x.moveTo(X, -74 + p); x.lineTo(X + 1, -65 + p * 2); }); el(X + 1, -64 + p * 2, 1.7, 1.6, '#2a1838'); L('#2a1838', 0.5, () => { for (const e of [-1, 1]) for (const a of [-1, 0.4, 1.8]) { x.moveTo(X + 1, -64 + p * 2); x.lineTo(X + 1 + e * 3.2, -64 + p * 2 + a); } });
      },
      cara() { ojos(-37.4, { iris: '#a04fd0', ceja: '#9c4a14' }); boca(-29.4); if (o.scared <= 1) { B(); x.rect(hx + fr + 0.4, -29, 1.4, 1.5); F('#fff'); } },
    },
    esqueleto: {
      bota: (X, Y) => { L('#efeaff', 2.6, () => { x.moveTo(X, Y - 8); x.lineTo(X, Y - 2); }); V(() => { x.ellipse(X, Y - 0.6, 4.6, 2.5, 0, 0, TAU); }, '#efeaff', 1); L('#9a92bb', 0.7, () => { for (const a of [-2.2, 0, 2.2]) { x.moveTo(X + a, Y - 0.4); x.lineTo(X + a, Y + 1.6); } }); }, brazo: ['#3a3158', '#5b4f82', null],
      cuerpo() { torso('#3a3158', tex.lana('#3a3158', -30, 2), () => { const f = side * 3, h = '#efeaff'; el(f, -15, 9, 12, '#1d1730'); L(h, 2.2, () => { x.moveTo(f, -27); x.lineTo(f, -4); }); for (const [y, w] of [[-23, 6.4], [-18.8, 7.4], [-14.6, 7], [-10.6, 5.4]]) for (const e of [-1, 1]) { L('#8d85ad', 2.7, () => { x.moveTo(f + e, y + 0.5); x.quadraticCurveTo(f + e * w, y - 0.7, f + e * w, y + 2.7); }); L(h, 1.8, () => { x.moveTo(f + e, y); x.quadraticCurveTo(f + e * w, y - 1.2, f + e * w, y + 2.2); }); } for (const e of [-1, 1]) el(f + e * 3, -5, 2.8, 2, h); if (!back) for (const e of [-1, 1]) L('#5b4f82', 1.6, () => { x.moveTo(f + e * 9.4, -28); x.quadraticCurveTo(f + e * 10.6, -14, f + e * 9, 0); }); }); if (!back) { const f = hx + fr * 0.6; for (const e of [-1, 1]) V(pts(f, -25.4, f + e * 6.4, -28.6, f + e * 6.4, -22), '#d1495b', 0.8); V(box(f - 1.6, -27.2, 3.2, 3.6, 1), '#ef6f7f', 0.6); } },
      mano(e) { en(e, () => { for (const [a, b] of [[-2.2, 3.4], [0, 4.2], [2.2, 3.4]]) L('#efeaff', 1.3, () => { x.moveTo(a * 0.4, 0); x.lineTo(a, b); }); el(0, 0, 2.5, 2.2, '#efeaff'); }); }, dos: true,
      cabeza() {
        const c = '#efeaff'; V(() => { x.ellipse(hx, -40, 13.8, 12.4, 0, 0, TAU); }, c, 3, tex.puntos('#d8d0ee', hx, -40, 12, 11, 20)); L('#9a92bb', 0.9, () => { x.moveTo(hx - 7, -51); x.lineTo(hx - 5, -47.6); x.lineTo(hx - 7.4, -46); x.lineTo(hx - 5.4, -43.6); }); if (back) { L('#c2b9de', 1, () => { x.moveTo(hx - 9, -34); x.quadraticCurveTo(hx, -30, hx + 9, -34); }); return; }
        const cx = hx + fr * 0.8; V(box(cx - 7.4, -31.6, 14.8, 7.4, 2.6), c, 1.4); el(cx - 9, -33.4, 2.2, 1.5, '#cfc6e8'); el(cx + 9, -33.4, 2.2, 1.5, '#cfc6e8');
      },
      cara() {
        const cx = hx + fr, z = o.scared > 1 ? 1.16 : 1, lx = o.look ? o.look[0] : side, ly = o.look ? o.look[1] : 0.6; for (const e of [-1, 1]) { el(cx + e * 5, -39, 4.4 * z, 4.8 * z, '#241a38', e * -0.12); if (!o.blink) { B(); x.arc(cx + e * 5 + lx * 1.5, -39 + ly, 2.9, 0, TAU); x.fillStyle = 'rgba(255,214,90,.35)'; x.fill(); B(); x.arc(cx + e * 5 + lx * 1.5, -39 + ly, 1.6, 0, TAU); x.fillStyle = '#ffe66b'; x.fill(); } }
        B(); pts(cx - 1.7, -31.8, cx, -35, cx + 1.7, -31.8)(); F('#241a38'); const m = o.scared > 1 ? 2.4 : 0; if (m) { B(); x.roundRect(cx - 5, -29.4, 10, 3.6, 1.4); F('#241a38'); } L('#6d6390', 0.9, () => { if (!m) { x.moveTo(cx - 5.6, -28.2); x.lineTo(cx + 5.6, -28.2); } for (const a of [-3.8, -1.3, 1.3, 3.8]) { x.moveTo(cx + a, -29.8); x.lineTo(cx + a, -26.2); } });
      },
    },
    detective: {
      bota: (X, Y) => bota(X, Y, '#4a2f24', '#1c120d', () => L('#8a5f48', 0.8, () => { x.moveTo(-3, -2.4); x.quadraticCurveTo(0, -4, 3, -2.4); })), brazo: ['#a98a63', '#7b603f', '#e0ab80'],
      cuerpo() {
        torso('#a98a63', () => { tex.tela('#a98a63', 0.55)(); L('#c4a67c', 0.7, () => { for (let i = -18; i < 20; i += 6) { x.moveTo(i, -30); x.lineTo(i, 2); } }); L('#8a6c48', 0.7, () => { for (let j = -26; j < 0; j += 6) { x.moveTo(-18, j); x.lineTo(18, j); } }); }, () => {
          B(); x.rect(-20, -14.6, 40, 3.6); F('#6e5335'); if (back) { L('#7b603f', 1.2, () => { x.moveTo(0, -11); x.lineTo(0, 2); }); for (const e of [-1, 1]) boton(e * 4, -12.8, '#3b2c22', 1.2); return; } const f = side * 3;
          B(); pts(f - 5, -30, f + 5, -30, f, -17)(); F('#f3ead8'); B(); pts(f - 1.4, -27, f + 1.4, -27, f + 1.9, -18.6, f, -16, f - 1.9, -18.6)(); F('#a83246'); L('#e07a86', 0.6, () => { x.moveTo(f - 1.6, -21); x.lineTo(f + 1.6, -23); x.moveTo(f - 1.6, -18.6); x.lineTo(f + 1.6, -20.6); });
          for (const e of [-1, 1]) V(pts(f + e * 3, -30, f + e * 9, -28, f + e * 9.4, -22, f + e * 6.4, -21.6, f + e * 6, -19.6, f, -15), '#bb9b72', 0.9); L('#7b603f', 1.1, () => { x.moveTo(f, -15); x.lineTo(f, 0); }); V(box(f - 2.6, -15.6, 5.2, 5.4, 0.8), '#e8b84a', 0.7); B(); x.rect(f - 1.2, -14, 2.4, 2.2); F('#6e5335'); for (const y of [-7.4, -3.4]) for (const e of [-1, 1]) boton(f + e * 3.8, y, '#3b2c22', 1.1); L('#7b603f', 1, () => { x.moveTo(f - 11.4, -7); x.lineTo(f - 6.6, -8.4); x.moveTo(f + 11.4, -7); x.lineTo(f + 6.6, -8.4); });
        });
      },
      mano(e) { en(e, () => { x.rotate(e * 0.35); L('#3b2416', 2.6, () => { x.moveTo(0, 2); x.lineTo(0, -5); }); B(); x.arc(0, -10, 5, 0, TAU); x.fillStyle = burn ? '#2a2430' : 'rgba(180,228,255,.55)'; x.fill(); L('#6e5019', 2.5, () => x.arc(0, -10, 5, 0, TAU)); L('#e8b84a', 1.5, () => x.arc(0, -10, 5, 0, TAU)); L('#ffffff', 1, () => x.arc(0, -10, 3.2, 3.5, 4.6)); }); mano(e, '#e0ab80'); },
      cabeza() {
        if (back) nuca('#3b2c22'); else { cabeza('#e8b98f', tex.puntos('#e8b98f', hx + fr, -29.6, 9, 3, 18)); for (const e of [-1, 1]) pelo('#3b2c22', box(hx + e * 12.2 - 1.8, -44, 3.6, 9, 1.4)); mejillas('#d98a6c'); nariz('#cf9468', 2); }
        const h = '#54606e'; V(() => x.ellipse(hx, -46.4, 20.5, 5.2, side * 0.05, 0, TAU), h, 1.7, tex.tela(h, 0.7)); V(() => { x.moveTo(hx - 12.6, -47); x.quadraticCurveTo(hx - 13, -62, hx - 5, -61.4); x.quadraticCurveTo(hx, -57, hx + 5, -61.4); x.quadraticCurveTo(hx + 13, -62, hx + 12.6, -47); x.quadraticCurveTo(hx, -42.6, hx - 12.6, -47); }, h, 2.6, () => { tex.tela(h, 0.7)(); x.translate(0, -30); tex.tela(h, 0.7)(); x.translate(0, 30); L('#3a4450', 1.2, () => { x.moveTo(hx, -59); x.quadraticCurveTo(hx - 1.4, -55, hx, -52); }); }); L('#262d36', 3.2, () => { x.moveTo(hx - 12, -49.6); x.quadraticCurveTo(hx, -45.4, hx + 12, -49.6); }); V(() => x.ellipse(hx + 10, -54, 1.7, 5, 0.35, 0, TAU), '#d1495b', 0.8, () => L('#ffd0d0', 0.5, () => { x.moveTo(hx + 8.6, -50); x.lineTo(hx + 11.6, -58); }));
      },
      cara() { ojos(-38, { iris: '#7a5230', ceja: '#2c2019', serio: true }); const cx = hx + fr; for (const e of [-1, 1]) { B(); x.moveTo(cx, -32.4); x.quadraticCurveTo(cx + e * 4, -33, cx + e * 7.4, -29.6 - (o.scared > 1 ? 1.6 : 0)); x.quadraticCurveTo(cx + e * 3.6, -29, cx, -30.6); F('#3b2c22'); } if (o.scared > 1) boca(-27.8); else L(INK, 1.1, () => { x.moveTo(cx - 1.8, -28.4); x.lineTo(cx + 1.8, -28.4); }); },
    },
    calabaza: {
      bota: (X, Y) => { L('#e0b04f', 1, () => { for (const a of [-3, -1, 1, 3]) { x.moveTo(X + a * 0.7, Y - 5); x.lineTo(X + a * 1.3, Y - 9); } }); bota(X, Y + 0, '#6b4526', '#2c1a0c', () => parche(0.6, -3, 1.7, '#a8703c', 0.3)); }, brazo: ['#4a8a55', '#e0b04f', '#d9a94a'],
      cuerpo() {
        torso('#4a8a55', () => { L('#6aa873', 2.6, () => { for (let i = -15; i < 18; i += 6) { x.moveTo(i * 0.8, -30); x.lineTo(i * 1.05, 2); } }); x.save(); x.globalAlpha *= 0.55; L('#2c5a36', 2.4, () => { for (let j = -25; j < 0; j += 6) { x.moveTo(-18, j); x.lineTo(18, j); } }); x.restore(); tex.tela('#4a8a55', 0.4)(); }, () => { const f = side * 3; L('#b98a3a', 2.6, () => { x.moveTo(-16, -11.4); x.quadraticCurveTo(0, -8, 16, -11.4); }); L('#7d5a1e', 0.7, () => { for (let i = -14; i < 15; i += 2.4) { x.moveTo(i, -11.6 + (1 - i * i / 220) * 2.6); x.lineTo(i + 1.2, -9.4 + (1 - i * i / 220) * 2.6); } }); if (!back) { parche(f - 7, -18.6, 3, '#c9693a', -0.15); parche(f + 8, -5.6, 2.6, '#4f78b0', 0.2); for (const y of [-23, -16]) boton(f + 1.6, y, '#e8b84a'); L('#b98a3a', 1.3, () => { x.moveTo(f, -9); x.lineTo(f - 2, -4); x.moveTo(f, -9); x.lineTo(f + 2.4, -4.6); }); } else parche(5, -20, 3, '#c9693a', 0.2); });
        L('#e8bf62', 1.2, () => { for (let i = -9; i <= 9; i += 2.2) { x.moveTo(i * 0.8, -28); x.lineTo(i * 1.3, -23.6 + azar(i + 20) * 2); } });
      },
      cabeza() {
        const c = '#ff8c2e', g = tex.puntos('#ff8c2e', hx, -40, 16, 13, 34); for (const [a, r, q] of [[-9.4, 7.4, '#dd6a18'], [9.4, 7.4, '#dd6a18'], [-5, 8, '#f07c22'], [5, 8, '#f07c22'], [0, 7.4, c]]) V(oval(a + hx, -40, r, a ? 13 : 13.8), q, 1.8, g); brillo(hx - 6, -48, 1.6, 3.4, 0.4, 0.4);
        V(() => { x.moveTo(hx - 3.4, -52); x.quadraticCurveTo(hx - 1.6, -57, hx - 4 - side * 2, -61); x.lineTo(hx + 1.4 - side * 2, -62); x.quadraticCurveTo(hx + 2, -57, hx + 3.6, -52); x.closePath(); }, '#5a8a3f', 1.2, () => L('#33591f', 0.7, () => { x.moveTo(hx - 0.6, -52); x.lineTo(hx - 1.6 - side * 2, -61); x.moveTo(hx + 1.4, -52); x.lineTo(hx + 0.2 - side * 2, -61); }));
        V(() => { x.moveTo(hx + 2, -53.4); x.quadraticCurveTo(hx + 6, -61, hx + 13, -58.4); x.quadraticCurveTo(hx + 12, -52, hx + 2, -53.4); }, '#6fae4a', 1, () => L('#33591f', 0.6, () => { x.moveTo(hx + 2, -53.4); x.lineTo(hx + 12, -57.6); })); L('#5a8a3f', 1.1, () => { x.moveTo(hx - 3, -53.4); x.bezierCurveTo(hx - 10, -60, hx - 13, -53, hx - 9.6, -52.4); x.bezierCurveTo(hx - 7.4, -52.4, hx - 9, -56, hx - 11.4, -55); });
      },
      cara() {
        const cx = hx + fr, lx = o.look ? o.look[0] : side, ly = o.look ? o.look[1] : 0.6, fl = burn ? '#fff' : mix('#ffd84a', '#fff3b0', Math.round((0.5 + 0.5 * Math.sin(t * 9) * Math.sin(t * 5.3)) * 10) / 10), z = o.scared > 1 ? 1.2 : 1;
        for (const e of [-1, 1]) { const ex = cx + e * 5.6, f = q => () => { x.moveTo(ex - 4.4 * q * z, -36.4 + q); x.quadraticCurveTo(ex - e * 0.6, -36 - 11.6 * q * z, ex + e * 0.6, -36 - 7.4 * q * z); x.quadraticCurveTo(ex + 4.6 * q * z, -40 * 1, ex + 4.4 * q * z, -36.4 + q); x.quadraticCurveTo(ex, -34 + q, ex - 4.4 * q * z, -36.4 + q); }; if (o.blink) { L('#5a2408', 1.8, () => { x.moveTo(ex - 3.4, -38); x.lineTo(ex + 3.4, -38); }); continue; } B(); f(1.12)(); F('#7a2f0a'); B(); f(0.9)(); x.fillStyle = fl; x.fill(); B(); x.ellipse(ex + lx * 1.4, -38.6 + ly, 1.7, 2.1, 0, 0, TAU); x.fillStyle = INK; x.fill(); }
        B(); pts(cx - 1.6, -32.6, cx, -35, cx + 1.6, -32.6)(); F('#7a2f0a'); const m = o.scared > 1 ? pts(cx - 4, -30.6, cx - 1.4, -31.4, cx, -30, cx + 1.4, -31.4, cx + 4, -30.6, cx + 2.6, -26, cx - 2.6, -26) : pts(cx - 8.4, -32.2, cx - 5, -30, cx - 3.6, -31.2, cx - 1.8, -29.2, cx, -30.4, cx + 1.8, -29.2, cx + 3.6, -31.2, cx + 5, -30, cx + 8.4, -32.2, cx + 4.4, -27.2, cx + 1.8, -28, cx, -26.6, cx - 1.8, -28, cx - 4.4, -27.2); L('#7a2f0a', 1.8, m); B(); m(); x.fillStyle = fl; x.fill();
      },
    },
    fantasma: {
      bota: (X, Y) => bota(X, Y, '#d1495b', '#ffffff', () => L('#ffffff', 0.9, () => { x.moveTo(-2, -3.4); x.lineTo(2, -2.4); x.moveTo(-2, -1.6); x.lineTo(2, -3.8); })),
      todo() {
        const c = '#f2f0ff', a = up * 0.9, w = i => Math.sin(t * 5 + i) * 0.9; V(() => { x.moveTo(-13.6, -36); x.bezierCurveTo(-15, -63, 15, -63, 13.6, -36); x.bezierCurveTo(14, -30, 19, -26 + a, 21, -18 + a); x.quadraticCurveTo(19, -15 + a, 15.4, -17 + a * 0.6); x.quadraticCurveTo(16, -10, 17 + lean, -5); for (let i = 1; i < 8; i++) x.quadraticCurveTo(17 + lean - i * 4.25 + 2.1, (i % 2 ? 1 : -4) + w(i), 17 + lean - i * 4.25, -3.4 + w(i) * 0.5); x.lineTo(-17 + lean, -5); x.quadraticCurveTo(-16, -10, -15.4, -17 + a * 0.6); x.quadraticCurveTo(-19, -15 + a, -21, -18 + a); x.bezierCurveTo(-19, -26 + a, -14, -30, -13.6, -36); }, c, 3.4, () => {
          tex.tela(c, 0.5)(); x.translate(0, -30); tex.tela(c, 0.5)(); x.translate(0, 30); L('#c2bbe8', 1.5, () => { for (const [p, q, r] of [[-10, -26, -12], [-4, -20, -5], [4.6, -22, 6], [10, -27, 12.4]]) { x.moveTo(p, q); x.quadraticCurveTo(p + 1, -10, r + lean, -3); } x.moveTo(-9, -52); x.quadraticCurveTo(-12, -46, -11.4, -40); });
          for (const [p, q] of [[-12, -9], [11, -12], [2, -8], [-6, -16], [9, -50], [-7, -54]]) { for (let i = 0; i < 5; i++) el(p + Math.cos(i * TAU / 5) * 1.3, q + Math.sin(i * TAU / 5) * 1.3, 0.9, 0.9, '#a9c4f5'); el(p, q, 0.8, 0.8, '#ffd277'); }
        }); parche(back ? -6 : 8.6 + side * 2, -22, 3.1, '#8fa6e8', 0.18); costura('#a79fd6', () => { x.moveTo(-16 + lean, -7); x.quadraticCurveTo(lean, -4, 16 + lean, -7); }); if (back) return;
        const lx = side * 4; for (const e of [-1, 1]) { const ex = lx + e * 5.4, z = o.scared > 1 ? 1.25 : 1; el(ex, -41, 3.9 * z, 5.4 * z, '#2a2148'); costura('#a79fd6', () => x.ellipse(ex, -41, 5 * z, 6.6 * z, 0, 0, TAU)); if (!o.blink) { const q = o.look ? o.look : [side, 0.5]; B(); x.ellipse(ex + q[0] * 1.2, -41 + q[1], 2, 2.4, 0, 0, TAU); x.fillStyle = '#ffffff'; x.fill(); B(); x.arc(ex + q[0] * 1.8, -41 + q[1] * 1.3, 1.1, 0, TAU); x.fillStyle = INK; x.fill(); } } x.save(); x.globalAlpha *= 0.6; for (const e of [-1, 1]) el(lx + e * 10, -34, 2.4, 1.5, '#ff9ab8'); x.restore(); el(lx, -31.6, 2.2, o.scared > 1 ? 4 : 1.7, '#2a2148');
      },
    },
    buzo: {
      bota: (X, Y) => bota(X, Y, '#7a7f8f', '#3a3f4e', () => { L('#c98a3a', 1.5, () => { x.moveTo(-4, -4.4); x.lineTo(4, -4.4); }); el(-2.4, -1.8, 0.6, 0.6, '#c9ced9'); el(2.4, -1.8, 0.6, 0.6, '#c9ced9'); }), brazo: ['#2f7f86', '#c98a3a', '#e0a24a'],
      cuerpo() {
        torso('#2f7f86', () => { tex.tela('#2f7f86', 0.55)(); L('#1f6067', 1, () => { for (const [a, b] of [[-11, -20], [-10, -8], [8, -20], [9, -9]]) { x.moveTo(a, b); x.quadraticCurveTo(a + 3, b + 1.6, a + 5, b); } }); }, () => { const f = side * 3; B(); x.rect(-20, -13, 40, 4); F('#4a3020'); for (const a of back ? [-8, 0, 8] : [-9, 9]) V(box(f + a - 2.6, -14, 5.2, 6.2, 1), '#8b91a3', 0.9, tex.metal('#8b91a3', f + a, -11, 3)); costura('#7fc4c4', () => { x.moveTo(-9, -27); x.lineTo(-12, 0); x.moveTo(9, -27); x.lineTo(12, 0); }); if (!back) { V(box(f - 2.6, -13.8, 5.2, 5.6, 1), '#e8b84a', 0.8); V(oval(f, -20, 3.4, 3.4), '#f3ead8', 0.8); L('#d1495b', 0.9, () => { x.moveTo(f, -20); x.lineTo(f + Math.cos(t * 1.3 - 2) * 2.4, -20 + Math.sin(t * 1.3 - 2) * 2.4); }); L('#8a5a1a', 1, () => x.arc(f, -20, 3.4, 0, TAU)); } parche(-10.6, -4.6, 2.2, '#4fa0a0', 0.2); });
        if (back) { V(box(-7.4, -28, 6.6, 17, 3), '#d9a13f', 1.6, tex.metal('#d9a13f', -4, -20, 6)); V(box(0.8, -28, 6.6, 17, 3), '#d9a13f', 1.6, tex.metal('#d9a13f', 4, -20, 6)); L('#3a3f4e', 1.8, () => { x.moveTo(-8, -17); x.lineTo(8, -17); }); }
      },
      cabeza() {
        const c = '#d99a4a'; L('#2c2c3c', 3.2, () => { x.moveTo(hx + 9, -48); x.bezierCurveTo(hx + 22, -54, hx + 21, -34, 11, -24); }); L('#5b5f74', 1, () => { x.moveTo(hx + 9, -48.6); x.bezierCurveTo(hx + 21, -54, hx + 20, -34, 10.6, -25); }); V(box(hx - 3.4, -58.4, 6.8, 5.4, 1.4), '#b5782f', 1); V(box(hx - 5, -60, 10, 2.8, 1.2), '#e8b86a', 0.8);
        V(oval(hx, -39.5, 16, 15.4), c, 3.4, () => { tex.metal(c, hx, -40, 14)(); if (back) L('#a8702c', 1, () => { x.moveTo(hx, -55); x.lineTo(hx, -26); x.moveTo(hx - 16, -40); x.quadraticCurveTo(hx, -36, hx + 16, -40); }); }); brillo(hx - 8, -49, 2, 4.6, 0.7, 0.5); V(box(-14.6, -28.6, 29.2, 6.4, 3), '#b5782f', 1.4); for (const a of [-11.6, -7, -2.4, 2.4, 7, 11.6]) { el(a, -25.3, 1.1, 1.1, '#6e4414'); el(a - 0.2, -25.6, 0.8, 0.8, '#f3cf8a'); } for (const e of [-1, 1]) { V(oval(hx + e * 14.4, -39, 3, 4.6), '#b5782f', 0.9); el(hx + e * 14.4, -39, 1.5, 2.8, '#28566e'); }
        const g = (t * 0.55) % 1; if (!burn) { x.lineWidth = 0.9; x.strokeStyle = `rgba(200,240,255,${0.9 - g * 0.9})`; for (const [a, b, r] of [[0, 0, 1.6], [3, 7, 1.1]]) { B(); x.arc(hx + a + Math.sin(g * 9 + a) * 1.6, -61 - g * 12 + b * (1 - g), r, 0, TAU); x.stroke(); } } if (back) return;
        const cx = hx + fr; V(oval(cx, -39, 11.8, 10.8), '#f3c886', 1.4); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.39; el(cx + Math.cos(a) * 10.6, -39 + Math.sin(a) * 9.7, 0.9, 0.9, '#8a5a1a'); } el(cx, -39, 9.4, 8.6, '#1d4a63'); el(cx, -37.4, 8, 6.4, '#e8b98f'); el(cx, -43.4, 6.6, 2.7, '#3b2c22'); x.save(); B(); x.ellipse(cx, -39, 9.4, 8.6, 0, 0, TAU); x.clip(); el(cx, -29.6, 11, 3.4, '#3f8fb5'); x.restore();
      },
      cara() { const cx = hx + fr; ojos(-38.6, { sep: 4.2, iris: '#2f7f86' }); if (o.scared > 1) boca(-32.2); x.save(); B(); x.ellipse(cx, -39, 9.4, 8.6, 0, 0, TAU); x.clip(); x.globalAlpha *= 0.28; B(); pts(cx - 9, -36, cx - 1, -48, cx + 3, -48, cx - 6, -33)(); x.fillStyle = '#fff'; x.fill(); x.restore(); },
    },
    vampiro: {
      bota: (X, Y) => bota(X, Y, '#241833', '#0f0a18', () => brillo(1, -4, 1.8, 0.8, 0, 0.5)), brazo: ['#33243f', '#f3ead8', '#e4dcf3'],
      detras() { const m = Math.sin(t * 2.2) * 1.2; V(() => { x.moveTo(-9, -28); x.quadraticCurveTo(-23 + lean, -10, -20 + lean + m, -0.5); for (let i = 1; i <= 5; i++) x.quadraticCurveTo(-20 + lean + i * 8 - 4 + m, -6, -20 + lean + i * 8 + m, -0.5); x.quadraticCurveTo(23 + lean, -10, 9, -28); x.closePath(); }, '#a3233f', 2.4, () => L('#74152b', 1.4, () => { for (const a of [-14, -9, 9, 14]) { x.moveTo(a * 0.6, -26); x.quadraticCurveTo(a, -12, a * 1.2 + lean, 0); } })); if (!back) this.murcielago(); },
      murcielago() { const X = -side * 24 + (side ? 0 : 22) + Math.sin(t * 1.7) * 3, Y = -54 + Math.sin(t * 2.9) * 3, w = Math.sin(t * 16) * 3.4; for (const e of [-1, 1]) { B(); x.moveTo(X, Y); x.quadraticCurveTo(X + e * 4, Y - 4 - w, X + e * 8.4, Y - w); x.quadraticCurveTo(X + e * 6, Y - w * 0.4, X + e * 5, Y + 2 - w * 0.3); x.quadraticCurveTo(X + e * 3, Y + 0.4, X, Y + 2); F('#33203f'); } el(X, Y, 2.1, 2.3, '#4a2f5c'); B(); pts(X - 2, Y - 1, X - 1.5, Y - 3.8, X - 0.2, Y - 1.8)(); F('#4a2f5c'); B(); pts(X + 2, Y - 1, X + 1.5, Y - 3.8, X + 0.2, Y - 1.8)(); F('#4a2f5c'); el(X - 0.8, Y - 0.3, 0.5, 0.5, '#ffe66b'); el(X + 0.8, Y - 0.3, 0.5, 0.5, '#ffe66b'); },
      cuerpo() {
        torso('#33243f', tex.tela('#33243f', 0.7), () => { if (back) return; const f = side * 3; B(); pts(f - 5.4, -30, f + 5.4, -30, f + 5.4, -9, f, -5, f - 5.4, -9)(); F('#a3233f'); L('#cf5a70', 0.7, () => { for (const a of [-4, -2, 2, 4]) for (let y = -26; y < -8; y += 4) { x.moveTo(f + a - 1, y); x.lineTo(f + a, y - 1.4); x.lineTo(f + a + 1, y); x.lineTo(f + a, y + 1.4); x.closePath(); } }); L('#6e1428', 0.9, () => { x.moveTo(f, -24); x.lineTo(f, -5); }); for (const y of [-17, -12]) boton(f, y, '#e8b84a', 1.2); L('#e8b84a', 0.8, () => { x.moveTo(f, -13); x.quadraticCurveTo(f + 4, -9, f + 8, -13); }); for (const [y, w] of [[-26, 3.6], [-23.4, 3], [-21, 2.2]]) V(() => { x.moveTo(f - w, y - 1.4); x.lineTo(f + w, y - 1.4); x.lineTo(f + w * 0.6, y + 1.8); x.lineTo(f, y + 0.8); x.lineTo(f - w * 0.6, y + 1.8); x.closePath(); }, '#f7f2ff', 0.5); });
        if (back) { const m = Math.sin(t * 2.2) * 1.2; V(() => { x.moveTo(-11, -29); x.quadraticCurveTo(-23, -10, -20 + m, -1); for (let i = 1; i <= 5; i++) x.quadraticCurveTo(-24 + i * 8 + m, -6, -20 + i * 8 + m, -1); x.quadraticCurveTo(23, -10, 11, -29); x.closePath(); }, '#4a2f5c', 3, () => { tex.tela('#4a2f5c', 0.8)(); L('#2c1a3a', 1.3, () => { for (const a of [-12, -5, 5, 12]) { x.moveTo(a * 0.6, -26); x.quadraticCurveTo(a, -12, a * 1.2, 0); } }); }); el(0, -14, 1.8, 2.2, '#a3233f'); B(); for (const e of [-1, 1]) { x.moveTo(0, -15); x.quadraticCurveTo(e * 4, -19, e * 8, -15.4); x.quadraticCurveTo(e * 5.6, -14.6, e * 4.6, -12); x.quadraticCurveTo(e * 2.6, -13.6, 0, -12.4); } F('#d1495b'); }
      },
      cabeza() {
        const n = back ? '#3a2a52' : '#1f1430', q = () => { for (const e of [-1, 1]) V(() => { x.moveTo(e * 2.6, -24.4); x.quadraticCurveTo(e * 11, -26, e * 17.4, -39); x.quadraticCurveTo(e * 18, -29, e * 12.6, -21.4); x.closePath(); }, back ? '#4a2f5c' : '#a3233f', 1.2); }; if (!back) for (const e of [-1, 1]) V(pts(hx + e * 12, -41, hx + e * 18.6, -45.6, hx + e * 13, -34), '#e4dcf3', 1);
        if (back) nuca(n); else { cabeza('#ece6f8'); x.save(); x.globalAlpha *= 0.4; for (const e of [-1, 1]) el(hx + fr + e * 4.7, -36.6, 5, 5.6, '#9a7fb8'); x.restore(); V(() => { x.moveTo(hx - 14.2, -36); x.bezierCurveTo(hx - 17, -56, hx + 17, -56, hx + 14.2, -36); x.quadraticCurveTo(hx + 12, -43, hx + 8, -46); x.lineTo(hx + fr, -40.6 - (side ? 2 : 3)); x.lineTo(hx - 8, -46); x.quadraticCurveTo(hx - 12, -43, hx - 14.2, -36); }, n, 2, () => L('#574379', 1, () => { for (const a of [-9, -5, 5, 9]) { x.moveTo(hx + a * 0.4, -47); x.quadraticCurveTo(hx + a, -53, hx + a * 1.4, -44); } })); nariz('#cbbfe0'); } q(); if (!back) { V(oval(hx + fr * 0.5, -23.6, 2.3, 2.6), '#d1304a', 0.8); L('#e8b84a', 0.9, () => x.ellipse(hx + fr * 0.5, -23.6, 2.6, 2.9, 0, 0, TAU)); brillo(hx + fr * 0.5 - 0.7, -24.6, 0.7, 0.8, 0, 0.9); }
      },
      cara() { const cx = hx + fr, y = -29.4; ojos(-37.4, { iris: '#c9304a', ceja: '#1f1430', serio: true }); if (o.scared > 1) boca(y); else L('#7a2038', 1.4, () => { x.moveTo(cx - 4.6, y - 1); x.quadraticCurveTo(cx, y + 1.4, cx + 4.6, y - 1); }); for (const e of [-2.7, 2.7]) { B(); pts(cx + e - 1, y - 0.5, cx + e + 1, y - 0.5, cx + e, y + 2.8)(); F('#ffffff'); } },
    },
    caballero: {
      bota: (X, Y) => bota(X, Y, '#8d9ab8', '#3d4763', () => L('#5f6b8a', 0.9, () => { for (const y of [-5, -3, -1]) { x.moveTo(-4, y); x.quadraticCurveTo(0, y + 1.4, 4, y); } })), brazo: ['#8d9ab8', '#e8b84a', '#5f6b8a'],
      detras() { if (!back) V(() => { const m = Math.sin(t * 2.4) * 1.3; x.moveTo(-9, -27); x.lineTo(-17 - side * 3 + m, -2); x.lineTo(17 - side * 3 + m, -2); x.lineTo(9, -27); x.closePath(); }, '#9c2f45', 2); },
      cuerpo() {
        torso('#8d9ab8', () => { L('#6a7695', 0.8, () => { for (let j = -28; j < 2; j += 2.6) for (let i = -18; i < 18; i += 3) { const a = i + (Math.round(j / 2.6) % 2 ? 1.5 : 0); x.moveTo(a + 1.5, j); x.arc(a, j, 1.5, 0, Math.PI); } }); }, () => {
          if (back) return; const f = side * 3; B(); pts(f - 7, -30, f + 7, -30, f + 8.4, -2, f + 4, 0, f, -3.4, f - 4, 0, f - 8.4, -2)(); F('#d1495b'); L('#e8b84a', 1, () => { x.moveTo(f - 7, -29); x.lineTo(f - 8.2, -2); x.moveTo(f + 7, -29); x.lineTo(f + 8.2, -2); }); x.save(); x.globalAlpha *= 0.5; L('#9c2f45', 0.6, () => { for (let j = -28; j < 0; j += 2.2) { x.moveTo(f - 7, j); x.lineTo(f + 7, j); } }); x.restore();
          B(); x.roundRect(f - 1.8, -19, 3.6, 7.4, 0.8); F('#f3ead8'); B(); x.moveTo(f, -25.4); x.quadraticCurveTo(f + 3.2, -21.4, f, -19.6); x.quadraticCurveTo(f - 3.2, -21.4, f, -25.4); F('#ffd34d'); B(); x.rect(-20, -10.6, 40, 2.8); F('#4a3020'); V(box(f - 2.2, -11.6, 4.4, 4.6, 0.8), '#e8b84a', 0.6);
        });
        if (back) V(() => { const m = Math.sin(t * 2.4) * 1.3; x.moveTo(-11, -29); x.quadraticCurveTo(0, -26, 11, -29); x.lineTo(17 + m, -2); x.quadraticCurveTo(m, 2, -17 + m, -2); x.closePath(); }, '#b83a50', 3, () => { tex.tela('#b83a50', 0.6)(); L('#7d2236', 1.2, () => { for (const a of [-9, -3, 4, 10]) { x.moveTo(a * 0.6, -26); x.lineTo(a * 1.3, 0); } }); L('#e8b84a', 1.4, () => { x.moveTo(-18, -4.4); x.quadraticCurveTo(0, -0.6, 18, -4.4); }); });
      },
      hombros() { for (const e of [-1, 1]) { V(oval(e * 11.6, -24.4, 5.2, 4.4, e * 0.3), '#b9c4dd', 1.4, tex.metal('#b9c4dd', e * 11.6, -24, 4)); el(e * 12, -23.6, 0.9, 0.9, '#5f6b8a'); } },
      mano(e) { en(e, () => { x.rotate(e * 0.5); L('#4d5872', 3.8, () => { x.moveTo(0, -4); x.lineTo(0, -24); }); L('#dfe7f5', 2.6, () => { x.moveTo(0, -4); x.lineTo(0, -24); }); L('#97a5c4', 0.8, () => { x.moveTo(0.3, -5); x.lineTo(0.3, -22); }); B(); pts(-1.9, -23.6, 1.9, -23.6, 0, -28)(); F('#dfe7f5'); L('#8a5a1a', 3.2, () => { x.moveTo(-4.6, -3.6); x.lineTo(4.6, -3.6); }); L('#e8b84a', 2, () => { x.moveTo(-4.6, -3.6); x.lineTo(4.6, -3.6); }); L('#4a3020', 2.6, () => { x.moveTo(0, -2.6); x.lineTo(0, 3.4); }); el(0, 4.4, 1.7, 1.7, '#e8b84a'); }); mano(e, '#5f6b8a'); },
      cabeza() {
        const m = Math.sin(t * 5) * 1.4, c = '#b9c4dd'; for (const [z, q] of [[0, '#8f2438'], [3.4, '#d1495b'], [6.4, '#ef7a86']]) { B(); x.moveTo(hx + 1, -55); x.bezierCurveTo(hx + 2 - side * 6, -74 + z, hx - 14 - side * 8, -72 + z, hx - 18 - side * 6 + z * 0.8, -53 + m + z * 0.4); x.bezierCurveTo(hx - 12 - side * 5, -61 + z, hx - 5, -62 + z * 0.6, hx - 2, -54); x.closePath(); F(q); }
        const y = () => { x.moveTo(-14.4 + hx, -27.4); x.lineTo(-14.4 + hx, -42); x.arc(hx, -42, 14.4, Math.PI, TAU); x.lineTo(14.4 + hx, -27.4); x.quadraticCurveTo(hx, -22, -14.4 + hx, -27.4); }; V(y, c, 3.2, tex.metal(c, hx, -41, 13)); L('#e8b84a', 2.2, () => { x.moveTo(hx + fr * 0.6, -56.2); x.quadraticCurveTo(hx + fr * 0.8, -50, hx + fr * 0.8, back ? -25 : -44.6); }); brillo(hx - 9, -49, 1.7, 5, 0.5, 0.65); if (back) { L('#5f6b8a', 1, () => { x.moveTo(hx - 14, -33); x.quadraticCurveTo(hx, -29, hx + 14, -33); }); return; }
        const cx = hx + fr * 0.8; V(box(cx - 13, -45, 26, 12, 3.4), '#97a5c4', 1.2); el(0, 0, 0, 0, INK); B(); x.roundRect(cx - 11.4, -43.4, 22.8, 8.8, 2.8); F('#141a30'); L('#4d5872', 1.4, () => { for (const a of [-6, -3, 0, 3, 6]) { x.moveTo(cx + a, -31); x.lineTo(cx + a, -27.6); } }); for (const e of [-1, 1]) { el(cx + e * 11.6, -30.6, 1.3, 1.3, '#4d5872'); el(cx + e * 11.6 - 0.3, -31, 0.7, 0.7, '#f1f5ff'); }
      },
      cara() { const cx = hx + fr * 0.8, lx = o.look ? o.look[0] : side, ly = o.look ? o.look[1] : 0.5, z = o.scared > 1 ? 1.25 : 1; for (const e of [-1, 1]) { B(); x.ellipse(cx + e * 4.8, -39, 3.2, o.blink ? 0.5 : 3.6 * z, 0, 0, TAU); x.fillStyle = '#ffffff'; x.fill(); if (!o.blink) { B(); x.ellipse(cx + e * 4.8 + lx * 1.2, -39 + ly, 1.6, 2, 0, 0, TAU); x.fillStyle = INK; x.fill(); } } },
    },
  };

  // o: { dir, walk 0..1 (fase del paso), t, scared 0..3, burnt, blink, look:[x,y] }
  G.person = (X0, X, Y, k, id, q) => {
    x = X0; o = q; t = o.t || 0; burn = !!o.burnt; const s = S[id] || S.amarillo; back = o.dir === 'u' && !o.scaredFace; side = o.dir === 'l' ? -1 : o.dir === 'r' ? 1 : 0;
    const w = o.walk || 0, hop = Math.sin(w * Math.PI) * 5, br = Math.sin(t * 3) * 0.6, sh = o.scared > 1 ? Math.sin(t * 46) * 0.7 : 0; sw = Math.sin(w * Math.PI) * 6; lean = -side * sw * 0.5; up = o.scared > 1 && !back ? -9 : 0; hx = side * 2; fr = side * 4;
    x.save(); x.translate(X + sh * k, Y); x.scale(k, k); x.lineJoin = 'round'; x.lineCap = 'round';
    s.bota(-6 + side * sw * 0.7, -(o.foot ? hop * 0.5 : 0), -1); s.bota(6 - side * sw * 0.7, -(o.foot ? 0 : hop * 0.5), 1);
    x.translate(0, -hop + br * 0.4); x.rotate(side * w * (1 - w) * 0.35);
    if (s.todo) s.todo(); else {
      const [c, p, h] = s.brazo, e0 = side ? -side : 0, m = mia(); if (s.detras) s.detras(); if (e0) brazo(e0, c, p, h); if (s.dos && e0) s.mano(e0); s.cuerpo();
      for (const e of [-1, 1]) if (e !== e0) { brazo(e, c, p, h); if (s.mano && (s.dos || e === m)) s.mano(e); } if (s.hombros) s.hombros(); s.cabeza(); if (!back) s.cara();
    }
    if (burn) { x.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const a = (t * 0.8 + i / 3) % 1; x.strokeStyle = `rgba(150,140,165,${0.6 * (1 - a)})`; B(); x.moveTo(-8 + i * 8, -56 - a * 16); x.quadraticCurveTo(-4 + i * 8, -60 - a * 16, -8 + i * 8, -64 - a * 16); x.stroke(); } }
    if (!back && o.scared > 1) { const a = (t * 1.4) % 1, cx = hx + fr + 13, cy = -44 + a * 8; x.globalAlpha *= 1 - a; B(); x.moveTo(cx, cy - 3); x.quadraticCurveTo(cx + 4, cy + 3, cx, cy + 4); x.quadraticCurveTo(cx - 4, cy + 3, cx, cy - 3); x.fillStyle = '#9fdcff'; x.fill(); }
    x.restore();
  };
})();
