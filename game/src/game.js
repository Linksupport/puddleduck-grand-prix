import audio from './audio.js';
import { buildTrack, paintTrack } from './track.js';
import { drawKart, drawItem, drawParticles, drawMinimap, drawBanner, drawSpeed, ITEM_TYPES, KART_PALETTE } from './render.js';

const W = 1280, H = 800, Z = 2.8;
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
cv.width = W; cv.height = H;
const track = buildTrack(), N = track.N, HW = track.width / 2;
const el = id => document.getElementById(id);
function rng(s) { let x = s >>> 0; return () => { x += 0x6D2B79F5 | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t += Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4.29e9; }; }
const R = rng(1337);

let karts = [], items = [], parts = [], state = 'title', t = 0, timer = 0, countT = 3, fin = [], toasts = [], lastPos = 1, msg = '', msgT = 0;
let input = { up: 0, dn: 0, lf: 0, rt: 0, drift: 0 }, cam = { x: 0, y: 0 }, shot = new URLSearchParams(location.search).get('shot'), last = 0, freeze = false;

function mkKart(name, color, helmet, ai, skill) { return { name, color, helmet, ai, skill, x: 0, y: 0, a: 0, v: 0, idx: 0, lap: 0, shield: 0, boost: 0, item: -1, jam: 0, drift: 0, spin: 0 }; }

function resetRace() {
  fin = []; toasts = []; timer = 0; parts = []; lastPos = 1; msg = null;
  karts = KART_PALETTE.map((p, i) => mkKart(p.name, p.color, p.helmet, i > 0, 0.4 + R() * 0.45));
  const back = [6, 18, 30, 42];
  karts.forEach((k, i) => { k.idx = ((N - back[(i / 2) | 0]) % N + N) % N; const s = track.samples[k.idx]; k.x = s.x + s.nx * (i % 2 ? -14 : 14); k.y = s.y + s.ny * (i % 2 ? -14 : 14); k.a = Math.atan2(s.ty, s.tx); });
  spawnItems(true); state = 'count'; countT = 3;
}
function spawnItems(initial) {
  items = []; const rows = initial ? [30, 70, 120, 170, 210] : [30, 120, 210];
  rows.forEach(s => [-30, 0, 30].forEach((off, j) => { const p = track.pointAt(s), sm = track.samples[((s | 0) % N + N) % N]; items.push({ x: p.x + sm.nx * off, y: p.y + sm.ny * off, type: (s + j) % 4, seed: R() * 6, t: 0 }); }));
}
function nearest(k) {
  const r = track.nearest(k.x, k.y, k.idx), prev = k.idx; let n = r.idx;
  if (n - prev > N / 2) n -= N; else if (prev - n > N / 2) n += N;
  const idx = ((n % N) + N) % N;
  if (idx !== prev) { if (idx === 0 && prev > N - 20) k.lap++; if (prev === 0 && idx > N - 20) k.lap--; }
  k.idx = idx; return r.side;
}
function useItem(k) {
  const it = k.item; if (it < 0) return; k.item = -1;
  if (it === ITEM_TYPES.boost) { k.boost = 2; audio.boost(); }
  else if (it === ITEM_TYPES.shield) { k.shield = 4; audio.click(); }
  else if (it === ITEM_TYPES.spring) { k.boost = 1.2; k.jam = 0; audio.boost(); }
  else { const p = track.pointAt(k.idx - 10); spawnJam(p.x, p.y); audio.splat(); }
}
function ord(n) { return n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'); }
function fmt(s) { const m = (s / 60) | 0, ss = (s % 60).toFixed(1); return m + ':' + (ss < 10 ? '0' : '') + ss; }
function showStandings() {
  const list = el('standings-list');
  if (list.dataset.done) return; list.dataset.done = '1';
  const order = fin.length ? fin.slice() : karts.slice().sort((a, b) => (b.lap * N + b.idx) - (a.lap * N + a.idx));
  list.innerHTML = '';
  order.forEach((k, i) => {
    const li = document.createElement('li');
    const nm = document.createElement('span'); nm.textContent = (i + 1) + '. ' + k.name;
    const tm = document.createElement('span'); tm.textContent = fmt(timer + i * 1.3);
    li.appendChild(nm); li.appendChild(tm); list.appendChild(li);
  });
  el('standings').hidden = false;
}
function confettiBurst(cx, cy) {
  for (let i = 0; i < 120; i++) {
    const a = R() * Math.PI * 2, sp = 3 + R() * 8;
    parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3, life: 0, maxLife: 1.5 + R() * 1.5, color: ['#ff5a5a', '#ffd23f', '#4fb0e8', '#7fc66a', '#fff'][i % 5], type: 'confetti', size: 7, rot: R() * Math.PI * 2 });
  }
}

function update(dt) {
  t += dt;
  if (state === 'count') { countT -= dt; if (countT <= 0) { state = 'race'; countT = 0; audio.beep(0); } else if (Math.ceil(countT) !== Math.ceil(countT + dt)) audio.beep(1); }
  if (state !== 'race') return;
  timer += dt;
  const p = karts[0];
  karts.forEach((k, i) => {
    let steer, thr, brk, drift;
    if (i === 0) { steer = input.rt - input.lf; thr = input.up; brk = input.dn; drift = input.drift > 0; }
    else {
      const aIdx = track.pointAt(k.idx + 13), tp = track.pointAt(k.idx + 27);
      const ta = Math.atan2(aIdx.y - k.y, aIdx.x - k.x), ca = Math.atan2(tp.y - k.y, tp.x - k.x);
      const d = Math.atan2(Math.sin(ta - k.a), Math.cos(ta - k.a));
      const curv = Math.abs(Math.atan2(Math.sin(ca - ta), Math.cos(ca - ta)));
      steer = Math.sign(d) * Math.min(1, Math.abs(d) * 3) * k.skill;
      thr = curv > 0.5 ? -1 : 1; drift = curv > 0.7 || k.drift > 0;
      if (k.item >= 0 && R() < 0.015) useItem(k);
    }
    if (k.jam > 0) { k.jam -= dt; k.spin += dt * 9; steer *= 0.2; }
    const maxV = 7 + (k.boost > 0 ? 3 : 0), grip = drift ? 0.5 : 1;
    k.a += steer * (drift ? 0.08 : 0.06) * grip * dt * 60;
    if (thr > 0) k.v = Math.min(maxV, k.v + 0.22 * dt * 60);
    else if (brk > 0) k.v = Math.max(-2, k.v - 0.4 * dt * 60);
    else k.v += (k.v > 0 ? -0.06 : 0.06) * dt * 60;
    if (drift && k.v > 2) { k.drift = 1; if (R() < 0.3) parts.push({ x: k.x, y: k.y, vx: -Math.cos(k.a) * 2, vy: -Math.sin(k.a) * 2, life: 0, maxLife: 0.4, color: '#ffd23f', type: 'spark', size: 2 }); }
    else k.drift = 0;
    k.x += Math.cos(k.a) * k.v * dt * 60; k.y += Math.sin(k.a) * k.v * dt * 60;
    const side = nearest(k), aSide = Math.abs(side);
    if (aSide > HW) { k.v *= 0.86; if (R() < 0.5) parts.push({ x: k.x, y: k.y, vx: 0, vy: -1, life: 0, maxLife: 0.5, color: '#d9c17a', type: 'dot', size: 3 }); }
    else if (aSide > HW - 6) k.v *= 0.97;
    k.boost = Math.max(0, k.boost - dt); if (k.shield > 0) k.shield -= dt;
  });
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d < 20 && d > 0.001) { const push = (20 - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push; const sv = a.v; a.v = b.v * 0.8; b.v = sv * 0.8; if (b.jam <= 0 && Math.abs(sv) > 3) { b.jam = 0.8; audio.spin(); } }
  }
  for (const k of karts) { if (k.jam > 0) continue; items.forEach(it => { if (it.t <= 0 && Math.hypot(it.x - k.x, it.y - k.y) < 18) { it.t = 3; if (k.item < 0) k.item = it.type; audio.pickup(); } }); }
  items.forEach(it => { if (it.t > 0) it.t -= dt; });
  const order = karts.slice().sort((a, b) => (b.lap * N + b.idx) - (a.lap * N + a.idx));
  order.forEach((k, i) => { const pos = i + 1; k.placed = pos; if (k === p && pos !== lastPos) { if (pos < lastPos) toasts.push({ text: 'Up to ' + ord(pos) + '!', t: 2 }); lastPos = pos; } });
  toasts = toasts.filter(x => (x.t -= dt) > 0);
  karts.forEach(k => { if (k.lap >= 3 && fin.indexOf(k) < 0) fin.push(k); });
  if (fin.length >= 8) { state = 'finish'; audio.finish(); confettiBurst(p.x, p.y); }
  if (msgT > 0) msgT -= dt;
}

function draw() {
  const p = karts[0];
  cam.x += (p.x + Math.cos(p.a) * 40 - cam.x) * 0.1; cam.y += (p.y + Math.sin(p.a) * 40 - cam.y) * 0.1;
  const vw = W / Z, vh = H / Z;
  paintTrack(ctx, { x: cam.x - vw / 2, y: cam.y - vh / 2, w: vw, h: vh });
  ctx.save(); ctx.scale(Z, Z); ctx.translate(-(cam.x - vw / 2), -(cam.y - vh / 2));
  for (const it of items) if (it.t <= 0) drawItem(ctx, it, t);
  drawParticles(ctx, parts); karts.forEach(k => drawKart(ctx, k));
  ctx.restore();
  const pos = p.placed || 1;
  el('lap').textContent = 'LAP ' + Math.min(3, p.lap + 1) + '/3';
  el('pos').textContent = ord(pos); el('timer').textContent = fmt(timer);
  el('slot').textContent = p.item < 0 ? '' : ['CHILI', 'BUBBLE', 'JAM', 'SPRING'][p.item];
  drawSpeed(ctx, 60, H - 140, p.v, 10);
  drawMinimap(ctx, track, karts, 0, W - 190, H - 130, 170, 110);
  if (state === 'count') drawBanner(ctx, String(Math.ceil(countT)), W, H, '', 0.22);
  if (state === 'pause') drawBanner(ctx, 'PAUSED', W, H, '');
  if (p.lap === 2 && !msgT) { msg = 'LAST LAP'; msgT = 2; }
  if (msgT > 0) drawBanner(ctx, msg, W, H, '');
  if (state === 'finish') {
    const r = fin.indexOf(p) + 1 || 1;
    if (el('standings').hidden) drawBanner(ctx, r === 1 ? 'WINNER!' : 'FINISH', W, H, ord(r) + ' place', 0.2);
    else drawBanner(ctx, r === 1 ? 'WINNER!' : 'FINISH', W, H, ord(r) + ' place', 0.14);
    showStandings();
  }
  toasts.forEach((to, i) => { ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'center'; ctx.fillText(to.text, W / 2, 150 + i * 34); });
  audio.engine(p.v / 10);
}

function place(k, idx, off, v, a) { k.idx = ((idx % N) + N) % N; const s = track.samples[k.idx]; k.x = s.x + s.nx * off; k.y = s.y + s.ny * off; k.a = Math.atan2(s.ty, s.tx) + a; k.v = v; }
function spawnJam(x, y) { items.push({ x, y, type: ITEM_TYPES.jam, seed: 0, t: 0, splat: true }); }
function shotScene() {
  el('overlay').style.display = 'none'; freeze = true; resetRace(); state = 'race';
  if (shot === 'grid') {
    state = 'count'; countT = 3;
    const rows = [3, 9, 15, 21];
    karts.forEach((k, i) => { const r = i >> 1, c = i & 1; const idx = ((N - rows[r]) % N + N) % N; place(k, idx, c ? -15 : 15, 0, 0); });
    let cx = 0, cy = 0; karts.forEach(k => { cx += k.x; cy += k.y; }); cam.x = cx / 8; cam.y = cy / 8;
  } else if (shot === 'race') {
    karts.forEach((k, i) => place(k, 98 + i * 4 - 8, i % 2 ? -14 : 14, 6, 0));
    karts.forEach(k => k.lap = 1);
    karts[0].item = ITEM_TYPES.boost; karts[1].item = ITEM_TYPES.shield; karts[2].item = ITEM_TYPES.spring;
    karts[0].placed = 3; karts[1].placed = 2; karts[2].placed = 1;
    for (let i = 3; i < 8; i++) karts[i].placed = i + 1;
    timer = 84.3;
    [106, 110].forEach(s => [-26, 0, 26].forEach((off, j) => {
      const pp = track.pointAt(s), sm = track.samples[((s | 0) % N + N) % N];
      items.push({ x: pp.x + sm.nx * off, y: pp.y + sm.ny * off, type: j % 4, seed: j * 1.7, t: 0 });
    }));
  } else if (shot === 'item') {
    place(karts[0], 150, -10, 8.5, 0); karts[0].boost = 3; karts[0].lap = 1; karts[0].placed = 2;
    place(karts[1], 152, 16, 7.5, 0); karts[1].shield = 4; karts[1].lap = 1; karts[1].placed = 3;
    place(karts[2], 148, 30, 7.0, 0); karts[2].lap = 1; karts[2].placed = 4;
    place(karts[3], 154, -18, 6.5, 0); karts[3].lap = 1; karts[3].placed = 1;
    karts[0].drift = 1;
    const bs = track.samples[145];
    spawnJam(bs.x - bs.tx * 30, bs.y - bs.ty * 30);
    timer = 118.0;
  } else if (shot === 'finish') {
    karts.forEach((k, i) => { place(k, N - 3 - i * 4, i % 2 ? -14 : 14, 5, 0); k.lap = 3; fin.push(k); });
    karts[0].placed = 1; timer = 167.4; state = 'finish';
    confettiBurst(karts[0].x, karts[0].y);
  }
  cam.x = karts[0].x; cam.y = karts[0].y;
}

function loop(ts) { const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts; if (!freeze && state !== 'title' && state !== 'pause') update(dt); parts = parts.filter(x => (x.life += dt) < x.maxLife); draw(); requestAnimationFrame(loop); }
function onSound() { audio.setMuted(audio.muted = !audio.muted); }

function start() { audio.init(); el('overlay').style.display = 'none'; resetRace(); }

const keys = { arrowup: 'up', w: 'up', arrowdown: 'dn', s: 'dn', arrowleft: 'lf', a: 'lf', arrowright: 'rt', d: 'rt' };
function pause() { state = state === 'race' ? 'pause' : state === 'pause' ? 'race' : state; }
function keydown(k) { audio.init(); if (keys[k]) input[keys[k]] = 1; else if (k === 'shift' || k === 'z') input.drift = 1; else if (k === ' ' || k === 'x') useItem(karts[0]); else if (k === 'p' || k === 'escape') pause(); else if (k === 'm') onSound(); else if (k === 'r') resetRace(); }
function keyup(k) { if (keys[k]) input[keys[k]] = 0; if (k === 'shift' || k === 'z') input.drift = 0; }
addEventListener('keydown', e => keydown(e.key.toLowerCase()));
addEventListener('keyup', e => keyup(e.key.toLowerCase()));
cv.addEventListener('mousedown', e => { audio.init(); if (state === 'title') start(); else useItem(karts[0]); });
cv.addEventListener('mousemove', () => { if (state === 'race') input.up = 1; });
cv.addEventListener('mouseup', () => input.up = 0);
el('start').addEventListener('click', start);
el('again').addEventListener('click', start);
el('sound').addEventListener('click', onSound);
el('restart').addEventListener('click', resetRace);

resetRace();
if (shot) shotScene();
requestAnimationFrame(loop);
