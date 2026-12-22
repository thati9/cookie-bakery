// Cookie Bakery: drawing cookies, toppings, drizzles and jars with canvas.

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function hexToRgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function rgbToHex(c) { return '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function mixHex(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A.map((v, i) => v + (B[i] - v) * t)); }
function shade(hex, amt) { return amt >= 0 ? mixHex(hex, '#ffffff', amt) : mixHex(hex, '#000000', -amt); }

// Size a canvas for sharp drawing and return a context in CSS pixels.
function prepCanvas(cv, w, h) {
  const dpr = window.devicePixelRatio || 1;
  const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}

function cookieGeo(W, H, progress = 1) {
  return { cx: W / 2, cy: H / 2, R: Math.min(W, H) * 0.42 * (0.8 + 0.2 * progress) };
}

function pathPoly(ctx, pts) {
  ctx.beginPath();
  const n = pts.length;
  for (let i = 0; i <= n; i++) {
    const p = pts[i % n], q = pts[(i + 1) % n];
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    if (i === 0) ctx.moveTo(mx, my); else ctx.quadraticCurveTo(p[0], p[1], mx, my);
  }
  ctx.closePath();
}

// One topping piece, centred on (0,0) after translate.
function drawPiece(ctx, shape, x, y, s, colors, rot, r) {
  const c0 = colors[0], c1 = colors[1] || shade(c0, -0.25), c2 = colors[2] || shade(c0, 0.35);
  const pick = () => colors[Math.floor(r() * colors.length)];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  switch (shape) {
    case 'slice': {
      ctx.fillStyle = c0; ctx.beginPath(); ctx.arc(0, 0, s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c1;
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.42, s * 0.08, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'cube': {
      ctx.fillStyle = c0; ctx.beginPath(); ctx.roundRect(-s * 0.6, -s * 0.6, s * 1.2, s * 1.2, s * 0.18); ctx.fill();
      if (colors.length >= 3 && colors[1] !== c0) { ctx.fillStyle = c1; ctx.beginPath(); ctx.roundRect(-s * 0.6, -s * 0.6, s * 1.2, s * 0.35, [s * 0.18, s * 0.18, 0, 0]); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-s * 0.4, -s * 0.15, s * 0.3, s * 0.12);
      break;
    }
    case 'berry': {
      ctx.fillStyle = c0; ctx.beginPath(); ctx.arc(0, 0, s * 0.75, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(s * 0.15, -s * 0.2, s * 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(-s * 0.28, -s * 0.28, s * 0.14, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'raspberry': {
      ctx.fillStyle = c0;
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * s * 0.4, Math.sin(a) * s * 0.4, s * 0.38, 0, Math.PI * 2); ctx.fill(); }
      ctx.beginPath(); ctx.arc(0, 0, s * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(-s * 0.3, -s * 0.3, s * 0.12, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'cherry': {
      ctx.strokeStyle = c1; ctx.lineWidth = s * 0.14; ctx.beginPath(); ctx.moveTo(0, -s * 0.5); ctx.quadraticCurveTo(s * 0.3, -s * 1.1, s * 0.7, -s * 1.2); ctx.stroke();
      ctx.fillStyle = c0; ctx.beginPath(); ctx.arc(0, 0, s * 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(-s * 0.25, -s * 0.25, s * 0.16, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'raisin': {
      ctx.fillStyle = c0; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.8, s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = c1; ctx.lineWidth = s * 0.12; ctx.beginPath(); ctx.moveTo(-s * 0.4, 0); ctx.quadraticCurveTo(0, -s * 0.25, s * 0.4, 0.05); ctx.stroke();
      break;
    }
    case 'peel': {
      ctx.fillStyle = c0; ctx.strokeStyle = c1; ctx.lineWidth = s * 0.1;
      ctx.beginPath(); ctx.roundRect(-s * 0.9, -s * 0.22, s * 1.8, s * 0.44, s * 0.2); ctx.fill(); ctx.stroke();
      break;
    }
    case 'chip': {
      ctx.fillStyle = c0; ctx.beginPath(); ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.9, s * 0.55, 0, s * 0.6); ctx.quadraticCurveTo(-s * 0.9, s * 0.55, 0, -s); ctx.fill();
      ctx.fillStyle = c2; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(-s * 0.2, 0, s * 0.15, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      break;
    }
    case 'chunk': {
      const pts = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const rr = s * (0.55 + r() * 0.45); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      ctx.fillStyle = c0; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c1; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(s * 0.15, s * 0.1, s * 0.18, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      break;
    }
    case 'curl': {
      ctx.strokeStyle = c0; ctx.lineWidth = s * 0.38; ctx.beginPath(); ctx.arc(0, 0, s * 0.6, 0.2, Math.PI * 1.4); ctx.stroke();
      ctx.strokeStyle = c1; ctx.lineWidth = s * 0.1; ctx.beginPath(); ctx.arc(0, 0, s * 0.6, 0.4, Math.PI * 1.2); ctx.stroke();
      break;
    }
    case 'marsh': {
      ctx.fillStyle = c0; ctx.strokeStyle = c1; ctx.lineWidth = s * 0.08;
      ctx.beginPath(); ctx.roundRect(-s * 0.55, -s * 0.4, s * 1.1, s * 0.8, s * 0.3); ctx.fill(); ctx.stroke();
      break;
    }
    case 'sprinkle': {
      ctx.fillStyle = pick(); ctx.beginPath(); ctx.roundRect(-s * 0.7, -s * 0.17, s * 1.4, s * 0.34, s * 0.17); ctx.fill();
      break;
    }
    case 'pearl': {
      ctx.fillStyle = pick(); ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(-s * 0.14, -s * 0.14, s * 0.12, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'gummy': {
      ctx.fillStyle = pick(); ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.ellipse(0, s * 0.25, s * 0.5, s * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -s * 0.5, s * 0.38, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-s * 0.3, -s * 0.8, s * 0.15, 0, Math.PI * 2); ctx.arc(s * 0.3, -s * 0.8, s * 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }
    case 'heart': {
      ctx.fillStyle = pick(); ctx.beginPath();
      ctx.moveTo(0, s * 0.7); ctx.bezierCurveTo(-s * 1.1, 0, -s * 0.5, -s * 0.9, 0, -s * 0.35); ctx.bezierCurveTo(s * 0.5, -s * 0.9, s * 1.1, 0, 0, s * 0.7); ctx.fill();
      break;
    }
    case 'nut': {
      ctx.fillStyle = c0; ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.58, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = c1; ctx.lineWidth = s * 0.1; ctx.beginPath(); ctx.moveTo(-s * 0.6, 0); ctx.lineTo(s * 0.6, 0); ctx.stroke();
      break;
    }
    case 'walnut': {
      ctx.fillStyle = c0;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc((i % 2 ? 1 : -1) * s * 0.35, (i < 2 ? -1 : 1) * s * 0.3, s * 0.45, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = c1; ctx.lineWidth = s * 0.1; ctx.beginPath(); ctx.moveTo(0, -s * 0.7); ctx.lineTo(0, s * 0.7); ctx.stroke();
      break;
    }
    case 'round': {
      ctx.fillStyle = c0; ctx.beginPath(); ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(s * 0.15, s * 0.15, s * 0.2, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'cashew': {
      ctx.strokeStyle = c0; ctx.lineWidth = s * 0.55; ctx.beginPath(); ctx.arc(0, 0, s * 0.55, Math.PI * 0.15, Math.PI * 1.15); ctx.stroke();
      break;
    }
    case 'flake': {
      ctx.fillStyle = c0; ctx.globalAlpha = 0.92; ctx.beginPath();
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const rr = s * (0.4 + r() * 0.6); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      break;
    }
    case 'dust': {
      for (let i = 0; i < 60; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * s; ctx.fillStyle = r() < 0.6 ? c0 : c1; ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, s * 0.025 + 0.4, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'puff': {
      ctx.fillStyle = c0; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.55, s * 0.32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c1; ctx.beginPath(); ctx.ellipse(s * 0.1, s * 0.05, s * 0.2, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'gel': {
      ctx.fillStyle = c0; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.roundRect(-s * 0.5, -s * 0.5, s, s, s * 0.25); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(-s * 0.18, -s * 0.18, s * 0.12, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      break;
    }
    case 'dollop': {
      ctx.rotate(-rot);
      const lv = [[0, s * 0.35, s * 0.75], [0, -s * 0.05, s * 0.55], [0, -s * 0.4, s * 0.32]];
      lv.forEach(([lx, ly, lr], i) => { ctx.fillStyle = i % 2 ? c1 : c0; ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill(); });
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(-s * 0.2, -s * 0.1, s * 0.12, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'flower': {
      ctx.fillStyle = c0;
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(Math.cos(a) * s * 0.45, Math.sin(a) * s * 0.45, s * 0.38, s * 0.24, a, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(0, 0, s * 0.25, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'macaron': {
      ctx.rotate(-rot);
      ctx.fillStyle = c0; ctx.beginPath(); ctx.ellipse(0, -s * 0.28, s * 0.8, s * 0.32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c1; ctx.fillRect(-s * 0.7, -s * 0.12, s * 1.4, s * 0.24);
      ctx.fillStyle = c0; ctx.beginPath(); ctx.ellipse(0, s * 0.28, s * 0.8, s * 0.32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(-s * 0.25, -s * 0.38, s * 0.25, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'star': {
      ctx.fillStyle = pick(); ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? s * 0.42 : s; i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'candle': {
      ctx.rotate(-rot);
      ctx.fillStyle = c1; ctx.fillRect(-s * 0.16, -s * 0.8, s * 0.32, s * 1.1);
      ctx.fillStyle = c0; for (let i = 0; i < 4; i++) ctx.fillRect(-s * 0.16, -s * 0.75 + i * s * 0.28, s * 0.32, s * 0.12);
      ctx.strokeStyle = '#333'; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.moveTo(0, -s * 0.8); ctx.lineTo(0, -s * 0.92); ctx.stroke();
      ctx.fillStyle = colors[2] || '#ffb020'; ctx.beginPath(); ctx.moveTo(0, -s * 1.3); ctx.quadraticCurveTo(s * 0.2, -s * 1.0, 0, -s * 0.9); ctx.quadraticCurveTo(-s * 0.2, -s * 1.0, 0, -s * 1.3); ctx.fill();
      break;
    }
    default: {
      ctx.fillStyle = c0; ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawSpecks(ctx, f, cx, cy, R, r, body) {
  const counts = { chips: 9, chunks: 6, dots: 10, dust: 50, zest: 24, shreds: 16, sugar: 50, fork: 0 };
  const n = counts[f.specks] ?? 8;
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.8;
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    ctx.fillStyle = f.speck;
    switch (f.specks) {
      case 'chips': drawPiece(ctx, 'chip', x, y, R * 0.075, [f.speck], r() * 6, r); break;
      case 'chunks': drawPiece(ctx, 'chunk', x, y, R * 0.08, [f.speck, shade(f.speck, -0.2)], r() * 6, r); break;
      case 'dots': ctx.beginPath(); ctx.arc(x, y, R * 0.045, 0, Math.PI * 2); ctx.fill(); break;
      case 'dust': ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(x, y, R * 0.014 + 0.3, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; break;
      case 'zest': ctx.save(); ctx.translate(x, y); ctx.rotate(r() * 6); ctx.fillRect(-R * 0.03, -R * 0.007, R * 0.06, R * 0.014); ctx.restore(); break;
      case 'shreds': ctx.save(); ctx.translate(x, y); ctx.rotate(r() * 6); ctx.globalAlpha = 0.85; ctx.fillRect(-R * 0.05, -R * 0.009, R * 0.1, R * 0.018); ctx.restore(); ctx.globalAlpha = 1; break;
      case 'sugar': ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(x, y, R * 0.012 + 0.3, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; break;
    }
  }
  if (f.specks === 'fork') {
    ctx.strokeStyle = shade(body, -0.22); ctx.lineWidth = Math.max(1, R * 0.03);
    for (let k = 0; k < 2; k++) {
      for (let i = -2; i <= 2; i++) {
        const o = i * R * 0.2;
        ctx.beginPath();
        if (k === 0) { ctx.moveTo(cx - R * 0.6, cy + o - R * 0.1); ctx.lineTo(cx + R * 0.6, cy + o + R * 0.1); }
        else { ctx.moveTo(cx + o - R * 0.1, cy - R * 0.6); ctx.lineTo(cx + o + R * 0.1, cy + R * 0.6); }
        ctx.stroke();
      }
    }
  }
}

function drawDrizzle(ctx, d, cx, cy, R) {
  const item = DZ[d.id]; if (!item) return;
  const r = mulberry32(d.seed);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.97, 0, Math.PI * 2); ctx.clip();
  const y0 = cy + d.y * R, amp = R * (0.06 + r() * 0.06), tilt = (r() - 0.5) * 0.4;
  const pts = []; const steps = 7;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, x = cx - R * 1.05 + R * 2.1 * t;
    pts.push([x, y0 + (x - cx) * tilt + (i % 2 ? amp : -amp) + (r() - 0.5) * R * 0.06]);
  }
  const line = (w, color, dy) => {
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1] + dy);
    for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2 + dy; ctx.quadraticCurveTo(pts[i][0], pts[i][1] + dy, mx, my); }
    ctx.stroke();
  };
  const w = Math.max(2, R * 0.05);
  line(w, shade(item.color, -0.25), 1);
  line(w, item.color, 0);
  ctx.globalAlpha = 0.45; line(Math.max(1, w * 0.3), '#ffffff', -w * 0.2); ctx.globalAlpha = 1;
  ctx.restore();
}

// A drizzle line drawn freehand by the player.
function drawDrizzlePath(ctx, d, cx, cy, R) {
  const item = DZ[d.id]; if (!item || !d.pts || !d.pts.length) return;
  const pts = d.pts.map(([x, y]) => [cx + x * R, cy + y * R]);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.97, 0, Math.PI * 2); ctx.clip();
  const w = Math.max(2, R * 0.045);
  const line = (lw, color, dy) => {
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1] + dy);
    if (pts.length === 1) ctx.lineTo(pts[0][0] + 0.1, pts[0][1] + dy);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2 + dy;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1] + dy, mx, my);
    }
    if (pts.length > 1) { const l = pts[pts.length - 1]; ctx.lineTo(l[0], l[1] + dy); }
    ctx.stroke();
  };
  line(w, shade(item.color, -0.25), Math.max(1, w * 0.25));
  line(w, item.color, 0);
  ctx.globalAlpha = 0.45; line(Math.max(1, w * 0.3), '#ffffff', -w * 0.2); ctx.globalAlpha = 1;
  ctx.restore();
}

function drawTopping(ctx, t, cx, cy, R) {
  const item = TP[t.id]; if (!item) return;
  const r = mulberry32(t.seed);
  const n = t.n ?? item.count ?? 6, s = R * (item.size || 0.07) * 1.35;
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, dist = n > 1 ? (0.4 + 0.6 * Math.sqrt(r())) * R * 0.14 : 0;
    drawPiece(ctx, item.shape, cx + t.x * R + Math.cos(a) * dist, cy + t.y * R + Math.sin(a) * dist, s, item.colors, r() * Math.PI * 2, r);
  }
}

// The whole cookie. opts: flavour, progress (0 raw to 1 baked), quality, seed, decorations
function renderCookie(ctx, W, H, o) {
  const f = FL[o.flavour] || FLAVOURS[0];
  const p = o.progress ?? 1;
  const q = o.quality || 'lovely';
  const r = mulberry32(o.seed || 1);
  const { cx, cy, R } = cookieGeo(W, H, p);

  const pts = [];
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; const rr = R * (1 + (r() - 0.5) * 0.08); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }

  ctx.fillStyle = 'rgba(140,95,60,.18)';
  ctx.beginPath(); ctx.ellipse(cx, cy + R * 0.1, R * 1.02, R * 0.98, 0, 0, Math.PI * 2); ctx.fill();

  const bakedBase = q === 'decent' ? mixHex(f.baked, f.dough, 0.4) : f.baked;
  const body = mixHex(f.dough, bakedBase, p);
  const g = ctx.createRadialGradient(cx - R * 0.15, cy - R * 0.2, R * 0.1, cx, cy, R);
  g.addColorStop(0, shade(body, 0.1));
  g.addColorStop(0.7, body);
  g.addColorStop(1, shade(body, q === 'perfect' ? -0.28 : -0.18));
  ctx.fillStyle = g; pathPoly(ctx, pts); ctx.fill();

  ctx.save(); pathPoly(ctx, pts); ctx.clip();
  if (p > 0.6) {
    ctx.strokeStyle = shade(body, 0.18); ctx.globalAlpha = 0.35 * (p - 0.6) / 0.4; ctx.lineWidth = Math.max(1, R * 0.025);
    for (let i = 0; i < 5; i++) { const a = r() * 6.28, d = R * (0.2 + r() * 0.5); const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + R * 0.1, y - R * 0.05, x + R * 0.2 * (r() - 0.3), y + R * 0.12); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  drawSpecks(ctx, f, cx, cy, R, r, body);
  if (q === 'perfect' && p >= 1) {
    ctx.strokeStyle = 'rgba(255,240,200,.35)'; ctx.lineWidth = R * 0.06;
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.8, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
  }
  ctx.restore();

  (o.decorations || []).forEach(d => {
    if (d.k === 'p') drawDrizzlePath(ctx, d, cx, cy, R);
    else if (d.k === 'd') drawDrizzle(ctx, d, cx, cy, R);
    else drawTopping(ctx, d, cx, cy, R);
  });
}

function drawCookieOn(cv, w, h, o) {
  const ctx = prepCanvas(cv, w, h);
  renderCookie(ctx, w, h, o);
}

// A jar of toppings or a bottle of drizzle, for the cabinet.
function drawJar(cv, kind, item) {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  const ctx = prepCanvas(cv, w, h);
  const r = mulberry32(hashStr(item.id));
  if (kind === 'topping') {
    const jw = Math.min(w * 0.82, h * 0.85), jh = h * 0.94;
    const x0 = (w - jw) / 2, y0 = h - jh;
    const bodyY = y0 + jh * 0.2, bodyH = jh * 0.8;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x0, bodyY, jw, bodyH, 7); ctx.clip();
    ctx.fillStyle = 'rgba(220,238,246,.55)'; ctx.fillRect(x0, bodyY, jw, bodyH);
    const big = (item.count || 6) <= 1;
    const n = big ? 3 : 14, s = jw * (big ? 0.22 : 0.12);
    for (let i = 0; i < n; i++) {
      const x = x0 + jw * (0.18 + r() * 0.64);
      const y = bodyY + bodyH * (big ? 0.35 + i * 0.22 : 0.4 + r() * 0.55);
      drawPiece(ctx, item.shape, x, y, s, item.colors, r() * 6.28, r);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(140,95,60,.35)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(x0, bodyY, jw, bodyH, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(x0 + 3, bodyY + 4, 3, bodyH * 0.6);
    ctx.fillStyle = '#f4a261'; ctx.beginPath(); ctx.roundRect(x0 + jw * 0.06, y0, jw * 0.88, jh * 0.18, 4); ctx.fill();
    ctx.fillStyle = '#d9822b'; ctx.fillRect(x0 + jw * 0.06, y0 + jh * 0.12, jw * 0.88, jh * 0.04);
  } else {
    const bw = Math.min(w * 0.55, h * 0.5), bh = h * 0.74;
    const x0 = (w - bw) / 2, y0 = h - bh;
    ctx.fillStyle = '#e98a8a';
    ctx.beginPath(); ctx.moveTo(w / 2 - bw * 0.12, y0); ctx.lineTo(w / 2, y0 - h * 0.2); ctx.lineTo(w / 2 + bw * 0.12, y0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d06f6f'; ctx.fillRect(w / 2 - bw * 0.25, y0 - 2, bw * 0.5, 6);
    ctx.fillStyle = item.color; ctx.beginPath(); ctx.roundRect(x0, y0 + 4, bw, bh - 4, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(140,95,60,.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x0 + 2, y0 + bh * 0.45, bw - 4, bh * 0.22);
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x0 + 4, y0 + 10, 3, bh * 0.3);
  }
}

// A plate, seen from above. S = canvas size, the plate fills most of it.
function drawPlate(ctx, S) {
  const c = S / 2, R = S * 0.46;
  ctx.fillStyle = 'rgba(120,80,50,.16)';
  ctx.beginPath(); ctx.ellipse(c, c + R * 0.05, R * 1.01, R * 0.99, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(c - R * 0.2, c - R * 0.25, R * 0.1, c, c, R);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#efe8df');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(140,95,60,.18)'; ctx.lineWidth = Math.max(1, S * 0.006);
  ctx.beginPath(); ctx.arc(c, c, R * 0.74, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#9fd3f0'; ctx.lineWidth = Math.max(1.5, S * 0.012);
  ctx.beginPath(); ctx.arc(c, c, R * 0.93, 0, Math.PI * 2); ctx.stroke();
}
// Crumbs: [{x, y, s, rot, seed}] with x, y, s as fractions of the canvas size
function drawCrumbs(ctx, S, crumbs, color) {
  crumbs.forEach(cr => {
    const r = mulberry32(cr.seed);
    drawPiece(ctx, 'chunk', cr.x * S, cr.y * S, cr.s * S, [color, shade(color, -0.2)], cr.rot, r);
  });
}
// The small "eaten" picture for the shelf: an empty plate with crumbs
function drawEatenPlate(cv, size, b) {
  const ctx = prepCanvas(cv, size, size);
  drawPlate(ctx, size);
  const f = FL[b.flavour] || FLAVOURS[0], r = mulberry32((b.seed || 1) + 99);
  const crumbs = [];
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.3; crumbs.push({ x: 0.5 + Math.cos(a) * d, y: 0.5 + Math.sin(a) * d, s: 0.015 + r() * 0.02, rot: r() * 6, seed: (r() * 1e9) | 0 }); }
  drawCrumbs(ctx, size, crumbs, f.baked);
}
