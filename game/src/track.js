// Puddleduck Grand Prix — track geometry + scenery painting.
// Exports: buildTrack(), paintTrack(ctx, view).

const CP = [
  [-520, 250], [-120, 250], [300, 250], [600, 190], [640, -20], [600, -230],
  [360, -320], [60, -330], [-260, -250], [-480, -120], [-560, 40], [-600, 160],
];

function cr(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

let globalTrack = null;

export function buildTrack() {
  const N = 260, m = CP.length, pts = [];
  for (let j = 0; j < N; j++) {
    const t = (j / N) * m, i = Math.floor(t), f = t - i;
    const p0 = CP[(i - 1 + m) % m], p1 = CP[i % m], p2 = CP[(i + 1) % m], p3 = CP[(i + 2) % m];
    pts.push([cr(p0[0], p1[0], p2[0], p3[0], f), cr(p0[1], p1[1], p2[1], p3[1], f)]);
  }
  const samples = pts.map((p, j) => {
    const a = pts[(j - 1 + N) % N], b = pts[(j + 1) % N];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L;
    return { x: p[0], y: p[1], tx, ty, nx: -ty, ny: tx };
  });
  const width = 92;
  const track = {
    samples, width, N,
    pointAt(s) {
      s = ((s % N) + N) % N; const i = Math.floor(s), f = s - i;
      const a = samples[i], b = samples[(i + 1) % N];
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
    },
    nearest(x, y, last) {
      last = last | 0; const R = 26; let bi = last, bd = Infinity;
      for (let k = last - R; k <= last + R; k++) {
        const i = ((k % N) + N) % N, s = samples[i];
        const dx = x - s.x, dy = y - s.y, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; bi = i; }
      }
      const s = samples[bi];
      return { idx: bi, dist: Math.sqrt(bd), side: (x - s.x) * s.nx + (y - s.y) * s.ny };
    },
  };
  globalTrack = track;
  return track;
}

function pathOf(samples) {
  const p = new Path2D();
  samples.forEach((s, i) => (i ? p.lineTo(s.x, s.y) : p.moveTo(s.x, s.y)));
  p.closePath();
  return p;
}

function palm(ctx, x, y, sc, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-2.5, -2, 5, 18);
  ctx.fillStyle = '#2f8f4e';
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 - Math.PI / 2;
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * 9, Math.sin(a) * 9 - 6, 13, 5, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function umbrella(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#b06a3a'; ctx.fillRect(-2, 0, 4, 20);
  const R = 16, n = 6;
  for (let i = 0; i < n; i++) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, i * Math.PI / n, (i + 1) * Math.PI / n); ctx.closePath();
    ctx.fillStyle = i % 2 ? '#ff5a5a' : '#fff'; ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function duck(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.ellipse(0, 0, 9, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(8, -4, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff9f1a';
  ctx.beginPath(); ctx.moveTo(12, -4); ctx.lineTo(18, -3); ctx.lineTo(12, -1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(9, -5, 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function tyreStack(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#26262a';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(0, -4 - i * 7, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a4a50'; ctx.beginPath(); ctx.arc(0, -4 - i * 7, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#26262a';
  }
  ctx.restore();
}

function beachHut(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#f2d9a0'; ctx.fillRect(-12, -8, 24, 16);
  ctx.fillStyle = '#ff5a5a'; ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(0, -18); ctx.lineTo(14, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-14, -8, 28, 2);
  ctx.fillStyle = '#5a6b7a'; ctx.fillRect(-3, 8, 6, 6);
  ctx.restore();
}

function gantry(ctx, x, y, w, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = '#f3f3ef'; ctx.fillRect(-w / 2, -26, w, 6);
  ctx.fillRect(-w / 2, 20, w, 6);
  ctx.fillStyle = '#e8483c'; ctx.fillRect(-w / 2, -20, w, 3);
  ctx.fillStyle = '#26262a'; ctx.fillRect(-4, -26, 8, 52);
  ctx.fillStyle = '#ff5a5a'; ctx.fillRect(-4, -26, 8, 6);
  ctx.fillStyle = '#26262a'; ctx.fillRect(-w / 2 - 3, -26, 6, 52); ctx.fillRect(w / 2 - 3, -26, 6, 52);
  // chequer strip
  ctx.fillStyle = '#111';
  for (let i = 0; i < Math.floor(w / 8); i++) { if (i % 2) continue; ctx.fillRect(-w / 2 + i * 8, -20, 8, 3); }
  ctx.restore();
}

function grandstand(ctx, x, y, w) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#e8eef2'; ctx.fillRect(0, 0, w, 12);
  for (let i = 0; i < w; i += 8) { ctx.fillStyle = '#ff5a5a'; ctx.fillRect(i, 0, 4, 12); }
  ctx.fillStyle = '#c9d2db'; ctx.fillRect(0, 12, w, 28);
  ctx.fillStyle = '#4a5560';
  for (let i = 0; i < w; i += 6) for (let r = 0; r < 2; r++) {
    ctx.beginPath(); ctx.arc(i + 3 + r * 3, 18 + r * 9, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function bunting(ctx, x1, y1, x2, y2, sag) {
  ctx.save(); const n = 10;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    const ax = x1 + (x2 - x1) * t0, ay = y1 + (y2 - y1) * t0 + Math.sin(t0 * Math.PI) * sag;
    const bx = x1 + (x2 - x1) * t1, by = y1 + (y2 - y1) * t1 + Math.sin(t1 * Math.PI) * sag;
    ctx.fillStyle = ['#ff5a5a', '#ffd23f', '#4fb0e8', '#7fc66a'][i % 4];
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
    ctx.lineTo((ax + bx) / 2, (ay + by) / 2 + 9); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function paintTrack(ctx, view) {
  const { samples, width: W } = globalTrack;
  const cw = ctx.canvas.width, chh = ctx.canvas.height;
  ctx.save();
  ctx.clearRect(0, 0, cw, chh);
  ctx.scale(cw / view.w, chh / view.h);
  ctx.translate(-view.x, -view.y);

  // sea
  ctx.fillStyle = '#2bb6c4';
  ctx.fillRect(view.x, view.y, view.w, view.h);

  const path = pathOf(samples);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // foam ring + sand boardwalk
  ctx.strokeStyle = '#d7f2f4'; ctx.lineWidth = W * 4.9; ctx.stroke(path);
  ctx.strokeStyle = '#f2d9a0'; ctx.lineWidth = W * 4.2; ctx.stroke(path);

  // green infield
  ctx.fillStyle = '#7fc66a'; ctx.fill(path);
  ctx.strokeStyle = '#7fc66a'; ctx.lineWidth = W * 3.0; ctx.stroke(path);

  // kerbs red/white
  ctx.strokeStyle = '#e8483c'; ctx.lineWidth = W + 12; ctx.stroke(path);
  ctx.strokeStyle = '#fff'; ctx.setLineDash([14, 14]); ctx.lineWidth = W + 12; ctx.stroke(path);
  ctx.setLineDash([]);
  ctx.strokeStyle = '#e8483c'; ctx.setLineDash([14, 14]); ctx.lineDashOffset = 14; ctx.lineWidth = W + 12; ctx.stroke(path);
  ctx.setLineDash([]); ctx.lineDashOffset = 0;

  // asphalt + edge lines
  ctx.strokeStyle = '#5a6b7a'; ctx.lineWidth = W; ctx.stroke(path);
  ctx.strokeStyle = '#f3f3ef'; ctx.lineWidth = W - 6; ctx.stroke(path);
  ctx.strokeStyle = '#5a6b7a'; ctx.lineWidth = W - 14; ctx.stroke(path);

  // chequered start/finish at sample 0
  const s0 = samples[0];
  const s0a = Math.atan2(s0.ty, s0.tx);
  ctx.save(); ctx.translate(s0.x, s0.y); ctx.rotate(s0a);
  const cols = 6, cell = W / cols, rows = 2;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#f3f3ef' : '#111';
    ctx.fillRect(-cell * rows + r * cell, -W / 2 + c * cell, cell, cell);
  }
  ctx.restore();

  // start gantry over the finish line
  gantry(ctx, s0.x + s0.tx * 30, s0.y + s0.ty * 30, 110, s0a);

  // decorations
  grandstand(ctx, -390, 148, 230);
  bunting(ctx, -500, 186, 300, 186, 14);
  duck(ctx, -610, 165, 1.4);
  duck(ctx, 430, 320, 1.5);
  palm(ctx, 0, 40, 1.2, 0.2);
  palm(ctx, 220, -60, 1.0, -0.3);
  palm(ctx, -220, -20, 1.3, 0.5);
  palm(ctx, 60, -180, 1.1, -0.1);
  palm(ctx, -60, -200, 0.9, 0.4);
  palm(ctx, -300, 60, 1.1, -0.2);
  palm(ctx, 330, -220, 1.2, 0.3);
  umbrella(ctx, 490, 130, 1.0);
  umbrella(ctx, 540, -40, 0.9);
  umbrella(ctx, -480, -40, 1.0);
  umbrella(ctx, -430, -170, 0.85);
  umbrella(ctx, 200, 300, 0.9);
  umbrella(ctx, -250, 120, 0.8);
  umbrella(ctx, 120, 300, 0.95);
  beachHut(ctx, 430, 260, 1.0);
  beachHut(ctx, -500, 240, 0.9);
  beachHut(ctx, 150, -250, 0.85);
  tyreStack(ctx, 500, 60, 1.0);
  tyreStack(ctx, -540, 60, 1.1);
  tyreStack(ctx, 40, -220, 0.9);
  duck(ctx, -320, 120, 1.0);
  duck(ctx, 300, -160, 0.9);
  duck(ctx, -140, -300, 1.1);

  ctx.restore();
}
