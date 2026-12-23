// Puddleduck Grand Prix — kart/items/particles/minimap/banner drawing.
// Named exports. No DOM/state; pure canvas drawing.

export const ITEM_TYPES = { boost: 0, shield: 1, jam: 2, spring: 3 };

export const KART_PALETTE = [
  { name: 'You', color: '#ff3b30', helmet: '#ffd23f' },
  { name: 'Daffy', color: '#ff9500', helmet: '#2bb6c4' },
  { name: 'Waddle', color: '#7fc66a', helmet: '#ff5a5a' },
  { name: 'Quackers', color: '#4fb0e8', helmet: '#fff' },
  { name: 'Bill', color: '#b06ae8', helmet: '#ffd23f' },
  { name: 'Puddle', color: '#ff6fa5', helmet: '#7fc66a' },
  { name: 'Sir Quack', color: '#e8e8e8', helmet: '#ff9500' },
  { name: 'Mallard', color: '#8a5a33', helmet: '#4fb0e8' },
];

function rr(ctx, x, y, w, h) { ctx.fillRect(x, y, w, h); }

export function drawKart(ctx, k) {
  const a = k.a + (k.spin || 0);
  ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(a);
  if (k.shield) { ctx.strokeStyle = 'rgba(140,220,255,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke(); }
  // wheels
  ctx.fillStyle = '#222';
  rr(ctx, -11, -9, 6, 12); rr(ctx, 5, -9, 6, 12); rr(ctx, -11, 3, 6, 12); rr(ctx, 5, 3, 6, 12);
  // body
  ctx.fillStyle = k.color; ctx.beginPath();
  ctx.moveTo(-14, -7); ctx.quadraticCurveTo(-16, 0, -14, 7); ctx.lineTo(-6, 9);
  ctx.quadraticCurveTo(8, 10, 13, 6); ctx.quadraticCurveTo(16, 0, 13, -6);
  ctx.quadraticCurveTo(8, -10, -6, -9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(2, 0, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  // duck helmet
  ctx.save(); ctx.translate(3, -3);
  ctx.fillStyle = k.helmet; ctx.beginPath(); ctx.arc(0, -2, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -3, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff9f1a'; ctx.beginPath(); ctx.moveTo(9, -3.5); ctx.lineTo(13, -2.5); ctx.lineTo(9, -1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(6.5, -4, 1.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // boost flames
  if (k.boost) {
    const big = k.boost >= 2;
    const fl = big ? 22 : 13;
    ctx.fillStyle = 'rgba(255,120,0,.95)';
    ctx.beginPath(); ctx.moveTo(-15, -5); ctx.lineTo(-15 - fl - Math.random() * 8, 0); ctx.lineTo(-15, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,60,.95)';
    ctx.beginPath(); ctx.moveTo(-14, -3); ctx.lineTo(-14 - fl * 0.7 - Math.random() * 5, 0); ctx.lineTo(-14, 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.beginPath(); ctx.moveTo(-13, -1.5); ctx.lineTo(-13 - fl * 0.4, 0); ctx.lineTo(-13, 1.5); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawItem(ctx, it, t) {
  if (it.splat) {
    ctx.save(); ctx.translate(it.x, it.y);
    ctx.fillStyle = '#b0102a';
    ctx.beginPath(); ctx.ellipse(0, 0, 16, 11, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, 3, 5, 4, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.beginPath(); ctx.ellipse(-3, -3, 5, 2.5, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  const bob = Math.sin(t * 5 + (it.seed || 0)) * 2;
  ctx.save(); ctx.translate(it.x, it.y + bob); ctx.rotate((it.seed || 0) % 1 - 0.5);
  ctx.fillStyle = '#b06ae8'; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5;
  rr(ctx, -10, -10, 20, 20); ctx.strokeRect(-10, -10, 20, 20);
  ctx.fillStyle = '#ffd23f'; rr(ctx, -10, -2, 20, 4); rr(ctx, -2, -10, 4, 20);
  // icon
  ctx.fillStyle = '#fff';
  const icon = it.type;
  if (icon === ITEM_TYPES.boost) { ctx.beginPath(); ctx.moveTo(-4, 3); ctx.lineTo(1, -2); ctx.lineTo(0, -2); ctx.lineTo(4, -5); ctx.lineTo(3, 0); ctx.lineTo(4, 0); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill(); }
  else if (icon === ITEM_TYPES.shield) { ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 5, Math.PI, 0); ctx.stroke(); rr(ctx, -6, -1, 12, 3); }
  else if (icon === ITEM_TYPES.jam) { ctx.fillStyle = '#ff5a5a'; ctx.beginPath(); ctx.arc(-2, 0, 3.5, 0, Math.PI * 2); ctx.arc(3, 1, 3.5, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-5, 2); ctx.lineTo(-1, -3); ctx.lineTo(1, 1); ctx.lineTo(5, -2); ctx.stroke(); }
  ctx.restore();
}

export function drawParticles(ctx, parts) {
  for (const p of parts) {
    const f = p.life / p.maxLife;
    ctx.globalAlpha = f;
    ctx.fillStyle = p.color;
    const s = (p.size || 3) * f;
    if (p.type === 'spark') { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 3); ctx.strokeStyle = p.color; ctx.lineWidth = 2 * f; ctx.stroke(); }
    else if (p.type === 'confetti') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0); rr(ctx, -s / 2, -s / 3, s, s * 0.66); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

export function drawMinimap(ctx, track, karts, playerIdx, x, y, w, h) {
  const pts = track.samples, N = pts.length;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) { if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x; if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y; }
  const sx = w / (maxX - minX), sy = h / (maxY - minY), s = Math.min(sx, sy);
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(s, s); ctx.translate(-cx, -cy);
  ctx.strokeStyle = '#7fc66a'; ctx.lineWidth = 6 / s; ctx.lineJoin = 'round';
  ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#5a6b7a'; ctx.lineWidth = 3 / s; ctx.stroke();
  karts.forEach((k, i) => {
    ctx.fillStyle = i === playerIdx ? '#fff' : k.color;
    ctx.beginPath(); ctx.arc(k.x, k.y, 2.5 / s, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
  ctx.restore();
}

export function drawBanner(ctx, text, w, h, sub, yFrac) {
  ctx.save();
  const bx = w * 0.5, by = h * (yFrac || 0.42);
  const bw = 340, bh = 92;
  ctx.fillStyle = '#ff5a5a'; ctx.fillRect(bx - bw / 2, by - bh / 2, bw, bh);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(bx - bw / 2 + 7, by - bh / 2 + 7, bw - 14, bh - 14);
  ctx.fillStyle = '#222'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 48px system-ui, sans-serif'; ctx.fillText(text, bx, by - 14);
  if (sub) { ctx.font = 'bold 22px system-ui, sans-serif'; ctx.fillText(sub, bx, by + 22); }
  ctx.restore();
}

export function drawSpeed(ctx, x, y, v, max) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + (Math.min(v, max) / max) * Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(Math.round(v * 10) + '', 0, 1);
  ctx.restore();
}
