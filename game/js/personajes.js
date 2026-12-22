// Los personajes. Se dibujan parados en (0,0), unos 62 de alto; k los escala.
(function () {
  const G = window.G, TAU = Math.PI * 2, INK = '#1a1230';
  // cuerpo, línea, botas, cara (piel o sombra), y qué lleva en la cabeza
  const S = {
    amarillo: { b: '#ffc93c', l: '#d99a1a', f: '#d1495b', c: '#3a2440', h: 'capucha' },
    explorador: { b: '#c8a15a', l: '#8f6d34', f: '#6b4a2f', c: '#f1c9a0', h: 'sombrero', hc: '#a87f42', hb: '#5a3d22' },
    pijama: { b: '#8fc7f2', l: '#ffffff', f: '#f7f7ff', c: '#f6cfae', h: 'gorro' },
    gato: { b: '#8c7bb8', l: '#6c5c97', f: '#f0e6ff', c: '#3a2a52', h: 'gato' },
    bruja: { b: '#7a3fa0', l: '#ffb52e', f: '#2a1838', c: '#cfe8a9', h: 'bruja' },
    esqueleto: { b: '#2b2540', l: '#efeaff', f: '#efeaff', c: '#efeaff', h: 'craneo' },
    detective: { b: '#b79a78', l: '#7d6346', f: '#3b2c22', c: '#e8b98f', h: 'sombrero', hc: '#8a7052', hb: '#3b2c22' },
    calabaza: { b: '#3f7a4a', l: '#2c5a36', f: '#5a3d22', c: '#ff8c2e', h: 'calabaza' },
    fantasma: { b: '#f2f0ff', l: '#cfcaf0', f: '#f2f0ff', c: '#f2f0ff', h: 'sabana' },
    buzo: { b: '#2f7f86', l: '#1d5a60', f: '#c98a3a', c: '#183f55', h: 'casco' },
    vampiro: { b: '#2a1d38', l: '#d1495b', f: '#1a1024', c: '#e9e2f5', h: 'vampiro' },
    caballero: { b: '#8d9ab8', l: '#5f6b8a', f: '#5f6b8a', c: '#1f2740', h: 'yelmo' },
  };
  // o: { dir, walk 0..1 (fase del paso), t, scared 0..3, burnt, blink, look:[x,y] }
  G.person = (x, X, Y, k, id, o) => {
    const s = o.burnt ? { b: '#2a2430', l: '#1a1520', f: '#1a1520', c: '#1a1520', h: 'capucha' } : S[id] || S.amarillo, back = o.dir === 'u' && !o.scaredFace, side = o.dir === 'l' ? -1 : o.dir === 'r' ? 1 : 0;
    const w = o.walk || 0, hop = Math.sin(w * Math.PI) * 5, sw = Math.sin(w * Math.PI) * 6, br = Math.sin(o.t * 3) * 0.6, sh = o.scared > 1 ? Math.sin(o.t * 46) * 0.7 : 0;
    const F = c => { x.fillStyle = c; x.fill(); }, B = () => x.beginPath(), el = (a, b, rx, ry, c, r) => { B(); x.ellipse(a, b, rx, ry, r || 0, 0, TAU); F(c); };
    x.save(); x.translate(X + sh * k, Y); x.scale(k, k); x.lineJoin = 'round'; x.lineCap = 'round';
    if (s.h !== 'sabana') { x.fillStyle = s.f; B(); x.roundRect(-10 + side * sw * 0.7, -7 - (o.foot ? hop * 0.5 : 0), 8, 9, 3); x.fill(); B(); x.roundRect(2 - side * sw * 0.7, -7 - (o.foot ? 0 : hop * 0.5), 8, 9, 3); x.fill(); }
    x.translate(0, -hop + br * 0.4); x.rotate(side * w * (1 - w) * 0.35);
    // cuerpo
    const lean = -side * sw * 0.5;
    if (s.h === 'sabana') { B(); x.moveTo(-14, -34); x.bezierCurveTo(-15, -62, 15, -62, 14, -34); x.lineTo(17 + lean, 0); for (let i = 0; i <= 8; i++) x.lineTo(17 + lean - i * 4.25, (i % 2 ? -4 : 1) + Math.sin(o.t * 5 + i) * 1.2); x.closePath(); F(s.b); if (!back) { const lx = side * 3; el(-5 + lx, -40, 3.2, o.blink ? 0.6 : 5 + (o.scared > 1 ? 1.5 : 0), INK); el(6 + lx, -40, 3.2, o.blink ? 0.6 : 5 + (o.scared > 1 ? 1.5 : 0), INK); el(0.5 + lx, -29, 2.6, o.scared > 1 ? 4 : 1.8, INK); } x.restore(); return; }
    if (s.h === 'vampiro') { B(); x.moveTo(-9, -27); x.quadraticCurveTo(-24 + lean, -8, -19 + lean, 0); x.lineTo(19 + lean, 0); x.quadraticCurveTo(24 + lean, -8, 9, -27); x.closePath(); F(back ? s.b : '#8e1f3a'); }
    B(); x.moveTo(-10, -28); x.lineTo(10, -28); x.lineTo(15 + lean, -5); x.quadraticCurveTo(lean, 2, -15 + lean, -5); x.closePath(); F(s.b);
    if (!back && s.h !== 'craneo') { x.strokeStyle = s.l; x.lineWidth = 2; B(); x.moveTo(side * 3, -22); x.lineTo(side * 3 + lean, -3); x.stroke(); for (const y of [-18, -11]) el(side * 3 + 3, y, 1.3, 1.3, s.l); }
    if (s.h === 'craneo' && !back) { x.strokeStyle = s.l; x.lineWidth = 2.2; for (const y of [-20, -15, -10]) { B(); x.moveTo(-6, y); x.quadraticCurveTo(0, y + 3, 6, y); x.stroke(); } }
    if (s.h === 'yelmo' && !back) { B(); x.moveTo(-5, -22); x.lineTo(5, -22); x.lineTo(5, -14); x.lineTo(0, -8); x.lineTo(-5, -14); x.closePath(); F('#d1495b'); }
    // brazos
    x.strokeStyle = s.b; x.lineWidth = 6.5; const up = o.scared > 1 && !back ? -9 : 0; B(); x.moveTo(-11, -24); x.lineTo(-14 - sw * 0.2, -13 + up); x.moveTo(11, -24); x.lineTo(14 + sw * 0.2, -13 + up); x.stroke(); if (s.h !== 'capucha') { el(-14 - sw * 0.2, -11 + up, 3, 3, s.h === 'craneo' ? s.c : s.h === 'calabaza' ? s.b : s.h === 'casco' ? s.f : s.c); el(14 + sw * 0.2, -11 + up, 3, 3, s.h === 'craneo' ? s.c : s.h === 'calabaza' ? s.b : s.h === 'casco' ? s.f : s.c); }
    // cabeza
    const hx = side * 2, face = (cx, cy, rx, ry) => { if (!back) el(cx + side * 3, cy, rx, ry, s.c); };
    if (s.h === 'capucha' || s.h === 'gato') {
      if (s.h === 'gato') for (const e of [-1, 1]) { B(); x.moveTo(e * 14 + hx, -40); x.lineTo(e * 12 + hx, -61 + Math.sin(o.t * 2 + e) * 0.8); x.lineTo(e * 3 + hx, -51); x.closePath(); F(s.b); if (!back) { B(); x.moveTo(e * 11.5 + hx, -46); x.lineTo(e * 10.8 + hx, -56); x.lineTo(e * 6 + hx, -51); x.closePath(); F('#ff9ad0'); } }
      B(); if (s.h === 'gato') x.ellipse(hx, -39, 15.5, 14, 0, 0, TAU); else { x.moveTo(-15 + hx, -32); x.bezierCurveTo(-17 + hx, -48, -7 + hx, -54, hx - side * 5, -60); x.bezierCurveTo(7 + hx, -54, 17 + hx, -48, 15 + hx, -32); x.quadraticCurveTo(hx, -21, -15 + hx, -32); } F(s.b); face(hx, -37, 11, 9.5);
      if (s.h === 'gato' && back) { x.strokeStyle = s.b; x.lineWidth = 5; B(); x.moveTo(8, -5); x.quadraticCurveTo(24, -8, 20 + Math.sin(o.t * 4) * 3, -24); x.stroke(); }
    } else if (s.h === 'calabaza') { for (const [a, r] of [[-8, 9], [8, 9], [0, 11]]) el(a + hx, -40, r, 14, a ? '#e8741c' : s.c); B(); x.roundRect(hx - 2.5, -60, 5, 9, 2); F('#3f7a4a'); }
    else if (s.h === 'casco') { el(hx, -39, 16, 15.5, '#d99a4a'); B(); x.roundRect(-14, -28, 28, 6, 3); F('#b5782f'); if (!back) { el(hx + side * 4, -39, 11.5, 10.5, '#f3c886'); el(hx + side * 4, -39, 9.5, 8.8, s.c); } for (const e of [-1, 1]) el(hx + e * 14, -39, 2.6, 4, '#b5782f'); }
    else if (s.h === 'yelmo') { B(); x.moveTo(hx, -56); x.quadraticCurveTo(hx - side * 14 - 4, -72, hx - 14 - side * 6, -56 + Math.sin(o.t * 5) * 1.5); x.quadraticCurveTo(hx - 6, -60, hx, -54); F('#d1495b'); B(); x.moveTo(-14 + hx, -28); x.lineTo(-14 + hx, -42); x.arc(hx, -42, 14, Math.PI, TAU); x.lineTo(14 + hx, -28); x.quadraticCurveTo(hx, -23, -14 + hx, -28); F('#b9c4dd'); if (!back) { B(); x.roundRect(hx - 12 + side * 3, -43, 24, 10, 3); F(s.c); x.strokeStyle = s.l; x.lineWidth = 1.6; B(); for (const a of [-5, 0, 5]) { x.moveTo(hx + a + side * 3, -31); x.lineTo(hx + a + side * 3, -28); } x.stroke(); } }
    else {
      el(hx, -38, 13.5, 13, back ? (s.h === 'bruja' ? '#e07a2c' : s.h === 'vampiro' ? '#1a1024' : s.h === 'craneo' ? s.c : '#5a3a28') : s.c);
      if (s.h === 'craneo' && !back) { B(); x.roundRect(hx - 7 + side * 2, -30, 14, 6, 2); F(s.c); x.strokeStyle = '#8d85ad'; x.lineWidth = 1.2; B(); for (const a of [-3, 0, 3]) { x.moveTo(hx + a + side * 2, -28); x.lineTo(hx + a + side * 2, -25); } x.stroke(); }
      if (s.h === 'sombrero') { if (!back) { B(); x.arc(hx, -40, 13.6, Math.PI, TAU); F('#5a3a28'); } el(hx, -46, 21, 5.5, s.hc); B(); x.moveTo(hx - 12, -46); x.quadraticCurveTo(hx - 12, -62, hx - 4, -60); x.quadraticCurveTo(hx, -57, hx + 4, -60); x.quadraticCurveTo(hx + 12, -62, hx + 12, -46); x.quadraticCurveTo(hx, -42, hx - 12, -46); F(s.hc); B(); x.moveTo(hx - 12, -50); x.quadraticCurveTo(hx, -46, hx + 12, -50); x.lineTo(hx + 12, -46); x.quadraticCurveTo(hx, -42, hx - 12, -46); F(s.hb); }
      if (s.h === 'gorro') { const a = Math.sin(o.t * 3) * 2 - side * 6; B(); x.moveTo(hx - 14, -43); x.quadraticCurveTo(hx, -66, hx + 15 + a, -60); x.quadraticCurveTo(hx + 17 + a, -52, hx + 14, -43); F('#4f8fd6'); B(); x.roundRect(hx - 15, -46, 30, 6, 3); F('#ffffff'); el(hx + 18 + a, -56, 4, 4, '#ffffff'); }
      if (s.h === 'bruja') { if (!back) for (const e of [-1, 1]) { B(); x.moveTo(hx + e * 12, -46); x.quadraticCurveTo(hx + e * 18, -34, hx + e * 13, -26); x.lineTo(hx + e * 9, -34); F('#e07a2c'); } el(hx, -47, 23, 5.5, '#4d2368'); B(); x.moveTo(hx - 13, -48); x.quadraticCurveTo(hx - 5, -66, hx + 8 - side * 8, -74 + Math.sin(o.t * 2)); x.quadraticCurveTo(hx + 4, -64, hx + 13, -48); x.quadraticCurveTo(hx, -44, hx - 13, -48); F('#4d2368'); B(); x.moveTo(hx - 12, -51); x.quadraticCurveTo(hx, -46, hx + 12, -51); x.lineTo(hx + 13, -48); x.quadraticCurveTo(hx, -43, hx - 13, -48); F('#ffb52e'); }
      if (s.h === 'vampiro') { B(); x.moveTo(hx - 14, -38); x.quadraticCurveTo(hx - 15, -53, hx, -53); x.quadraticCurveTo(hx + 15, -53, hx + 14, -38); x.lineTo(hx + 8, -45); x.lineTo(hx + side * 3, -40); x.lineTo(hx - 8, -45); x.closePath(); F('#1a1024'); for (const e of [-1, 1]) { B(); x.moveTo(e * 3, -25); x.lineTo(e * 15, -35); x.lineTo(e * 13, -22); x.closePath(); F('#8e1f3a'); } }
    }
    // cara
    if (!back) {
      const cx = hx + side * 4, cy = s.h === 'calabaza' ? -40 : -37.5, big = o.scared > 1 ? 1.25 : 1, lx = o.look ? o.look[0] : side, ly = o.look ? o.look[1] : o.dir === 'd' ? 0.6 : 0, dark = s.h === 'craneo';
      for (const e of [-1, 1]) { const ex = cx + e * 4.6; if (dark) { el(ex, cy, 3.8 * big, 4.4 * big, INK); if (!o.blink) el(ex + lx * 1.4, cy + ly, 1.5, 1.5, '#ffe66b'); continue; } el(ex, cy, 3.7 * big, (o.blink ? 0.5 : 4.4 * big), o.burnt ? '#fff' : '#ffffff'); if (!o.blink) el(ex + lx * 1.5, cy + ly * 1.4, o.scared > 1 ? 1.4 : 1.9, o.scared > 1 ? 1.6 : 2.3, INK); }
      const my = cy + 8, mc = s.c === '#3a2440' || s.c === '#3a2a52' || s.c === '#183f55' || s.c === '#1a1520' ? '#ffffff' : INK;
      if (s.h !== 'yelmo' && !dark) { if (o.scared > 1) el(cx, my, 2, 2.6, mc); else if (s.h === 'vampiro') { x.strokeStyle = INK; x.lineWidth = 1.4; B(); x.moveTo(cx - 4, my - 1); x.quadraticCurveTo(cx, my + 1, cx + 4, my - 1); x.stroke(); for (const e of [-2.5, 2.5]) { B(); x.moveTo(cx + e - 1, my - 0.5); x.lineTo(cx + e, my + 2.6); x.lineTo(cx + e + 1, my - 0.5); F('#fff'); } } else if (s.h === 'gato') { el(cx, my - 2.4, 1.5, 1.1, '#ff9ad0'); } else { x.strokeStyle = mc; x.lineWidth = 1.3; B(); x.moveTo(cx - 2.4, my - 1); x.quadraticCurveTo(cx, my + (o.scared ? -1 : 1), cx + 2.4, my - 1); x.stroke(); } }
      if (o.scared > 1) { B(); const a = (o.t * 1.4) % 1; x.globalAlpha = 1 - a; x.moveTo(cx + 12, cy - 6 + a * 8); x.quadraticCurveTo(cx + 16, cy + a * 8, cx + 12, cy + 1 + a * 8); x.quadraticCurveTo(cx + 8, cy + a * 8, cx + 12, cy - 6 + a * 8); F('#9fdcff'); x.globalAlpha = 1; }
    }
    x.restore();
  };
})();
