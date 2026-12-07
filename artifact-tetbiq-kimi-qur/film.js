// NeuroPuls: Artifact-ı kompüter tətbiqi kimi qur. 2D frosted-glass cards + simplified app screen and cursor.
// Pure function of time (seconds). No three.js.
import * as M from './lib/motion.js';
import TX from './lang.js';
const { W, H, E, prog, lerp, font, fill } = M;
const C = { ink: '#0F1516', blue: '#5FCBEF', blueD: '#1A88B8', blueL: '#CBEFFA', orange: '#D97757', orangeL: '#F6D2C2', ivory: '#F7F2E8', muted: '#59636A', bar: 'rgba(15,21,22,0.12)', side: '#F1ECE1', grey: '#D9D2C5' };
const SC = [0, 3.4, 8.6, 14.0, 20.2, 25.0, 28.4];
const OUT = SC[6], END = 32.4;
const CLICKS = [10.2, 12.0, 14.7];
const SAFE = { x: 60, y: 220, w: 840 };
const CX = 500;
const c01 = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => x * x * (3 - 2 * x);
const P = (t, a, b) => sm(prog(t, a, b));
const sp = (t, t0, cfg = M.SPRING.bouncy) => (t <= t0 ? 0 : M.spring(t - t0, cfg));
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- headline
function parse(line) { return line.split('*').map((s, i) => [s, i % 2 ? C.orange : C.ink]).filter((s) => s[0]); }
function lineW(ctx, segs) { return segs.reduce((a, s) => a + ctx.measureText(s[0]).width, 0); }
function drawLines(ctx, lines, t, t0, t1, base, y0) {
  ctx.textBaseline = 'alphabetic';
  ctx.font = font(base, 800, 'Display');
  const maxw = Math.max(...lines.map((l) => lineW(ctx, parse(l))));
  const size = Math.min(base, base * SAFE.w / maxw);
  ctx.font = font(size, 800, 'Display');
  const out = E.outQuint(prog(t, t1 - 0.3, t1));
  const fl = 3 * Math.sin(t * 1.7);
  lines.forEach((l, k) => {
    const a = k * 0.09;
    const p = E.outBack(prog(t, t0 + a, t0 + a + 0.55), 1.3);
    if (p <= 0) return;
    const segs = parse(l);
    let x = CX - lineW(ctx, segs) / 2;
    const y = y0 + size + k * size * 1.16 + (1 - p) * 60 - out * 30 + fl;
    ctx.globalAlpha = Math.max(0, Math.min(1, p * 1.6) * (1 - out));
    for (const [str, col] of segs) { ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(str, x, y); x += ctx.measureText(str).width; }
    ctx.globalAlpha = 1;
  });
}

// ---------------------------------------------------------------- primitives
function shadow(ctx, k = 1) { ctx.shadowColor = `rgba(15,21,22,${0.10 + 0.06 * k})`; ctx.shadowBlur = 26 + 26 * k; ctx.shadowOffsetY = 10 + 14 * k; }
function noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
// frosted glass card: translucent white over the tinted blobs, light sheen, thin deep-blue rim
function glass(ctx, x, y, w, h, r, lift = 0) {
  ctx.save();
  shadow(ctx, 0.4 + lift);
  ctx.fillStyle = 'rgba(255,255,255,0.66)'; M.rrect(ctx, x, y, w, h, r); ctx.fill();
  noShadow(ctx);
  const g = ctx.createLinearGradient(x, y, x + w * 0.6, y + h);
  g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(0.45, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(203,239,250,0.35)');
  ctx.fillStyle = g; M.rrect(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(26,136,184,0.55)'; ctx.lineWidth = 3; M.rrect(ctx, x, y, w, h, r); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2; M.rrect(ctx, x + 4, y + 4, w - 8, h - 8, r - 4); ctx.stroke();
  ctx.restore();
}
// to-do list content of the artifact (the "mini app"): heading bar + rows with checkboxes
function todo(ctx, x, y, w, t, rows, extra = 0, flash = 0) {
  ctx.save();
  ctx.fillStyle = C.ink; M.rrect(ctx, x, y, w * 0.46, 22, 11); ctx.fill();
  ctx.fillStyle = C.orange; M.rrect(ctx, x, y + 38, w * 0.22, 12, 6); ctx.fill();
  const n = rows.length + (extra > 0 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const ry = y + 92 + i * 72, isNew = i === rows.length;
    const done = isNew ? 0 : rows[i];
    if (isNew && flash > 0) { ctx.fillStyle = `rgba(217,119,87,${0.22 * flash})`; M.rrect(ctx, x - 12, ry - 14, w + 24, 64, 16); ctx.fill(); }
    ctx.globalAlpha = isNew ? c01(extra * 3) : 1;
    ctx.lineWidth = 4; ctx.strokeStyle = C.blueD;
    if (done > 0) { ctx.fillStyle = C.blueD; M.rrect(ctx, x, ry, 36, 36, 9); ctx.fill(); const s = E.outBack(c01(done), 2); ctx.save(); ctx.translate(x + 18, ry + 18); ctx.scale(s, s); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-3, 7); ctx.lineTo(10, -7); ctx.stroke(); ctx.restore(); }
    else { ctx.fillStyle = '#FFFFFF'; M.rrect(ctx, x, ry, 36, 36, 9); ctx.fill(); ctx.stroke(); }
    const bw = (w - 60) * [0.78, 0.6, 0.7, 0.52][i % 4] * (isNew ? c01(extra) : 1);
    ctx.fillStyle = done > 0.5 ? 'rgba(15,21,22,0.22)' : 'rgba(15,21,22,0.42)';
    M.rrect(ctx, x + 56, ry + 10, bw, 16, 8); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
// generic app icon (no brand): blue tile with a white checklist and an orange tick
function icon(ctx, cx, cy, s, glow = 0) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s / 100, s / 100);
  if (glow > 0) { ctx.fillStyle = `rgba(95,203,239,${0.35 * glow})`; ctx.beginPath(); ctx.arc(0, 0, 78 + 8 * glow, 0, TAU); ctx.fill(); }
  shadow(ctx, 0.2);
  const g = ctx.createLinearGradient(-50, -50, 50, 50); g.addColorStop(0, C.blue); g.addColorStop(1, C.blueD);
  ctx.fillStyle = g; M.rrect(ctx, -50, -50, 100, 100, 26); ctx.fill(); noShadow(ctx);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; M.rrect(ctx, -50, -50, 100, 44, 26); ctx.fill();
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 3; i++) { M.rrect(ctx, -8, -26 + i * 22, 36, 9, 4.5); ctx.fill(); ctx.beginPath(); ctx.arc(-24, -21.5 + i * 22, 6, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = C.orange; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-31, -22); ctx.lineTo(-24, -14); ctx.lineTo(-10, -32); ctx.stroke();
  ctx.restore();
}
// main Claude Desktop window, simplified: neutral chat on the left, artifact glass card on the right
const MW = { x: 80, y: 560, w: 840, h: 720 };
const ART = { x: 470, y: 640, w: 420, h: 600 };
function mainWindow(ctx, t, artA, cardDrawn) {
  const { x, y, w, h } = MW;
  ctx.save();
  shadow(ctx, 0.5);
  ctx.fillStyle = '#FFFFFF'; M.rrect(ctx, x, y, w, h, 28); ctx.fill(); noShadow(ctx);
  ctx.save(); M.rrect(ctx, x, y, w, h, 28); ctx.clip();
  ctx.fillStyle = C.side; ctx.fillRect(x, y, w, 58);
  [0, 1, 2].forEach((i) => { ctx.fillStyle = C.grey; ctx.beginPath(); ctx.arc(x + 32 + i * 30, y + 29, 9, 0, TAU); ctx.fill(); });
  ctx.fillStyle = C.ink; ctx.font = font(28, 700, 'Display'); ctx.textAlign = 'center'; ctx.fillText('Claude', x + w / 2, y + 39);
  ctx.fillStyle = 'rgba(15,21,22,0.07)'; ctx.fillRect(x, y + 58, w, 2);
  // chat column: user bubble + assistant lines + input
  const cx0 = x + 30;
  ctx.fillStyle = C.blueL; M.rrect(ctx, cx0 + 120, y + 100, 230, 64, 22); ctx.fill();
  ctx.fillStyle = 'rgba(26,136,184,0.45)'; M.rrect(ctx, cx0 + 146, y + 124, 170, 16, 8); ctx.fill();
  ctx.fillStyle = C.bar; [[0, 300], [1, 250], [2, 280], [3, 180]].forEach(([i, bw]) => { M.rrect(ctx, cx0, y + 200 + i * 40, bw, 18, 9); ctx.fill(); });
  // little artifact chip in the chat that points at the panel
  ctx.fillStyle = '#F7F4EE'; M.rrect(ctx, cx0, y + 380, 330, 86, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(26,136,184,0.45)'; ctx.lineWidth = 2.5; M.rrect(ctx, cx0, y + 380, 330, 86, 18); ctx.stroke();
  icon(ctx, cx0 + 44, y + 423, 52);
  ctx.fillStyle = C.bar; M.rrect(ctx, cx0 + 86, y + 404, 170, 16, 8); ctx.fill(); M.rrect(ctx, cx0 + 86, y + 430, 110, 14, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(15,21,22,0.16)'; ctx.lineWidth = 3; M.rrect(ctx, cx0, y + h - 110, 350, 80, 24); ctx.stroke();
  ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(cx0 + 314, y + h - 70, 18, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.restore();
}
function artifactCard(ctx, t, r, k, lift, rows, extra, flash, ownBar) {
  // r = rect; k = appear scale; ownBar 0..1 grows a title bar (stand-alone window)
  if (k <= 0.001) return;
  ctx.save();
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.scale(k, k); ctx.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
  glass(ctx, r.x, r.y, r.w, r.h, 30, lift);
  const bar = 58 * ownBar;
  if (ownBar > 0.01) {
    ctx.save(); M.rrect(ctx, r.x, r.y, r.w, r.h, 30); ctx.clip();
    ctx.globalAlpha = ownBar; ctx.fillStyle = 'rgba(241,236,225,0.9)'; ctx.fillRect(r.x, r.y, r.w, bar);
    [0, 1, 2].forEach((i) => { ctx.fillStyle = C.grey; ctx.beginPath(); ctx.arc(r.x + 30 + i * 28, r.y + bar / 2, 8, 0, TAU); ctx.fill(); });
    icon(ctx, r.x + r.w - 40, r.y + bar / 2, 38 * ownBar);
    ctx.restore();
  } else {
    // header menu button (three dots)
    ctx.fillStyle = 'rgba(15,21,22,0.06)'; M.rrect(ctx, r.x + r.w - 76, r.y + 18, 56, 44, 14); ctx.fill();
    ctx.fillStyle = C.ink; [0, 1, 2].forEach((i) => { ctx.beginPath(); ctx.arc(r.x + r.w - 62 + i * 14, r.y + 40, 4.5, 0, TAU); ctx.fill(); });
  }
  const pad = r.w * 0.1;
  todo(ctx, r.x + pad, r.y + 30 + bar + (ownBar > 0.01 ? 10 : 50), r.w - pad * 2, t, rows, extra, flash);
  ctx.restore();
}
// dropdown + install dialog
function dropdown(ctx, t, k, hover) {
  if (k <= 0.001) return;
  const x = 560, y = 712, w = 330, ih = 70;
  ctx.save(); ctx.globalAlpha = c01(k * 1.5);
  ctx.translate(x + w, y); ctx.scale(lerp(0.85, 1, k), lerp(0.85, 1, k)); ctx.translate(-(x + w), -y);
  shadow(ctx, 0.6); ctx.fillStyle = '#FFFFFF'; M.rrect(ctx, x, y, w, ih * 3 + 20, 20); ctx.fill(); noShadow(ctx);
  for (let i = 0; i < 2; i++) { ctx.fillStyle = C.bar; M.rrect(ctx, x + 30, y + 10 + i * ih + 27, [150, 120][i], 16, 8); ctx.fill(); }
  const iy = y + 10 + 2 * ih;
  if (hover > 0) { ctx.fillStyle = `rgba(95,203,239,${0.35 * hover})`; M.rrect(ctx, x + 10, iy + 4, w - 20, ih - 8, 14); ctx.fill(); }
  ctx.fillStyle = C.ink; ctx.font = font(32, 700, 'Display'); ctx.textAlign = 'left'; ctx.fillText('Install as app', x + 30, iy + 46);
  ctx.restore();
}
function dialog(ctx, t, k, press) {
  if (k <= 0.001) return;
  ctx.save();
  ctx.globalAlpha = c01(k); ctx.fillStyle = 'rgba(15,21,22,0.22)'; M.rrect(ctx, MW.x, MW.y, MW.w, MW.h, 28); ctx.fill();
  const cx = CX, cy = 920;
  ctx.translate(cx, cy); ctx.scale(k, k);
  shadow(ctx, 0.8); ctx.fillStyle = '#FFFFFF'; M.rrect(ctx, -290, -190, 580, 380, 30); ctx.fill(); noShadow(ctx);
  icon(ctx, 0, -100, 96);
  ctx.fillStyle = C.bar; M.rrect(ctx, -150, -22, 300, 20, 10); ctx.fill(); M.rrect(ctx, -110, 14, 220, 16, 8); ctx.fill();
  ctx.fillStyle = '#EFEAE0'; M.rrect(ctx, -250, 74, 220, 74, 37); ctx.fill();
  ctx.save(); ctx.translate(140, 111); ctx.scale(press, press);
  ctx.fillStyle = C.orange; M.rrect(ctx, -110, -37, 220, 74, 37); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = font(32, 700, 'Display'); ctx.textAlign = 'center'; ctx.fillText('Install', 0, 11);
  ctx.restore();
  ctx.restore();
}
// cursor (frame coords)
const CUR = [[8.9, 300, 1180], [9.9, 866, 682], [10.6, 866, 682], [11.3, 852, 884], [12.15, 852, 884], [13.3, 640, 1035], [15.0, 640, 1035], [15.5, 760, 1120]];
function cursorAt(t) {
  if (t <= CUR[0][0]) return [CUR[0][1], CUR[0][2]];
  for (let i = 0; i < CUR.length - 1; i++) { const [a, ax, ay] = CUR[i], [b, bx, by] = CUR[i + 1]; if (t <= b) { const p = E.inOutCubic(prog(t, a, b)); return [lerp(ax, bx, p), lerp(ay, by, p)]; } }
  const l = CUR[CUR.length - 1]; return [l[1], l[2]];
}
function cursor(ctx, t, a) {
  if (a <= 0) return;
  let [x, y] = cursorAt(t);
  x += 3 * Math.sin(t * 2.3); y += 2 * Math.cos(t * 1.9);
  let s = 1;
  ctx.save(); ctx.globalAlpha = a;
  for (const c of CLICKS) { const d = t - c; if (d >= 0 && d < 0.18) s = 1 - 0.18 * Math.sin(d / 0.18 * Math.PI); if (d >= 0 && d < 0.45) { const r = 14 + d / 0.45 * 46; ctx.strokeStyle = `rgba(217,119,87,${1 - d / 0.45})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); } }
  ctx.translate(x, y); ctx.scale(1.6 * s, 1.6 * s);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 34); ctx.lineTo(9, 26); ctx.lineTo(15, 40); ctx.lineTo(21, 37); ctx.lineTo(15, 24); ctx.lineTo(27, 24); ctx.closePath();
  ctx.fillStyle = C.ink; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
}
// dock with neutral tiles + the new app icon
const DOCK = { x: 230, y: 1238, w: 540, h: 110 };
function dock(ctx, t, k, iconP, glow) {
  if (k <= 0.001) return;
  ctx.save(); ctx.globalAlpha = c01(k); ctx.translate(0, (1 - k) * 80);
  glass(ctx, DOCK.x, DOCK.y, DOCK.w, DOCK.h, 32, 0);
  for (let i = 0; i < 4; i++) { const ix = DOCK.x + 70 + i * 100; ctx.fillStyle = ['#D9D2C5', '#E5DFD3', '#CFC8BA', '#E0D9CC'][i]; M.rrect(ctx, ix - 36, DOCK.y + 19, 72, 72, 20); ctx.fill(); }
  ctx.restore();
}
const SLOT = [DOCK.x + 470, DOCK.y + 55];
// pencil (2D, brand ink + orange tip)
function pencil(ctx, x, y, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(-0.75);
  shadow(ctx, 0.2);
  ctx.fillStyle = C.blueD; M.rrect(ctx, 0, -11, 120, 22, 4); ctx.fill(); noShadow(ctx);
  ctx.fillStyle = C.ink; ctx.fillRect(120, -11, 16, 22);
  ctx.fillStyle = C.orangeL; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(-26, 0); ctx.lineTo(0, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(-17, -4); ctx.lineTo(-26, 0); ctx.lineTo(-17, 4); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// laptop silhouette; taskbar = Mac-like centred dock or Windows-like full-width bar (no logos)
function laptop(ctx, cx, cy, w, kind, t, k, glow) {
  if (k <= 0.001) return;
  const h = w * 0.64;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  shadow(ctx, 0.5);
  ctx.fillStyle = C.ink; M.rrect(ctx, -w / 2, -h, w, h, 22); ctx.fill(); noShadow(ctx);
  ctx.fillStyle = '#FBF8F2'; M.rrect(ctx, -w / 2 + 14, -h + 14, w - 28, h - 28, 10); ctx.fill();
  const g = ctx.createRadialGradient(-w * 0.15, -h * 0.6, 0, -w * 0.15, -h * 0.6, w * 0.5); g.addColorStop(0, 'rgba(95,203,239,0.35)'); g.addColorStop(1, 'rgba(95,203,239,0)'); ctx.fillStyle = g; ctx.fillRect(-w / 2 + 14, -h + 14, w - 28, h - 28);
  // a small app window on screen
  ctx.fillStyle = '#FFFFFF'; M.rrect(ctx, -w * 0.26, -h * 0.78, w * 0.52, h * 0.44, 10); ctx.fill();
  ctx.fillStyle = C.bar; M.rrect(ctx, -w * 0.2, -h * 0.66, w * 0.3, 10, 5); ctx.fill(); M.rrect(ctx, -w * 0.2, -h * 0.56, w * 0.22, 10, 5); ctx.fill();
  const by = -h * 0.17, ts = w * 0.1;
  if (kind === 'mac') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; M.rrect(ctx, -w * 0.3, by - ts * 0.62, w * 0.6, ts * 1.24, ts * 0.4); ctx.fill();
    ctx.strokeStyle = 'rgba(26,136,184,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 3; i++) { ctx.fillStyle = C.grey; M.rrect(ctx, -w * 0.22 + i * ts * 1.25 - ts / 2, by - ts / 2, ts, ts, ts * 0.28); ctx.fill(); }
    icon(ctx, w * 0.19, by, ts * (1 + 0.06 * glow), glow);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(-w / 2 + 14, by - ts * 0.62, w - 28, ts * 1.24);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = C.grey; M.rrect(ctx, -ts * 2.2 + i * ts * 1.25 - ts / 2, by - ts / 2, ts, ts, ts * 0.22); ctx.fill(); }
    icon(ctx, ts * 1.55, by, ts * (1 + 0.06 * glow), glow);
  }
  ctx.fillStyle = '#C9C2B4'; ctx.beginPath(); ctx.moveTo(-w / 2 - 30, 0); ctx.lineTo(w / 2 + 30, 0); ctx.lineTo(w / 2 + 10, 26); ctx.lineTo(-w / 2 - 10, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#B5AD9D'; M.rrect(ctx, -40, 0, 80, 9, 4); ctx.fill();
  ctx.restore();
}
function src(ctx, t, a, b) {
  const al = E.outQuint(prog(t, a, a + 0.6)) * (1 - prog(t, b - 0.3, b));
  ctx.globalAlpha = al * 0.8; ctx.fillStyle = C.ink; ctx.font = font(28, 500, 'UI'); ctx.textAlign = 'center'; ctx.fillText(TX.src, CX, 1385); ctx.globalAlpha = 1;
}
const lerpR = (a, b, p) => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), w: lerp(a.w, b.w, p), h: lerp(a.h, b.h, p) });
const STAND = { x: 575, y: 650, w: 345, h: 520 };

// ---------------------------------------------------------------- film
M.film({
  fonts: [font(100, 800, 'Display'), font(40, 500, 'UI'), font(40, 700, 'Display')],
  images: { logo: 'assets/logo.png' },
  samples: 1,
  hits: CLICKS.map((c) => [c, 'click', 'click']),
  draw(ctx, u, t, IMG) {
    fill(ctx, C.ivory);
    const bl = (x, y, r, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(247,242,232,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; };
    bl(W * (0.25 + 0.08 * Math.sin(t * 0.45)), H * (0.55 + 0.03 * Math.cos(t * 0.4)), 680, '#BDE8F7', 0.75);
    bl(W * (0.8 - 0.08 * Math.cos(t * 0.38)), H * (0.42 + 0.03 * Math.sin(t * 0.5)), 560, '#F6D2C2', 0.6);
    if (t >= OUT) { outro(ctx, t, IMG); return; }
    const Y0 = SAFE.y + 26;

    // ---- hook: title only
    if (t < SC[1]) { drawLines(ctx, TX.hook, t, 0.05, SC[1], 108, 560); return; }

    // ---- story scenes 2–5 share one stage
    if (t < SC[5]) {
      const fadeOut = 1 - P(t, SC[5] - 0.35, SC[5]);
      ctx.save(); ctx.globalAlpha = fadeOut;
      const bob = 5 * Math.sin(t * 1.4);
      // main window: in at S2, shrinks to the left in S4
      const mk = sp(t, SC[1] + 0.05);
      const shrink = E.inOutCubic(prog(t, 15.2, 16.5));
      ctx.save();
      const ms = lerp(1, 0.58, shrink);
      ctx.translate(MW.x, 920 + bob); ctx.scale(ms * mk, ms * mk); ctx.translate(-MW.x, -920);
      ctx.globalAlpha = fadeOut * c01(mk) * lerp(1, 0.9, shrink);
      mainWindow(ctx, t);
      // the artifact stays inside the main window too (the same artifact)
      const rows = [P(t, 5.6, 5.9), P(t, 6.4, 6.7), 0];
      const extraL = prog(t, 21.0, 22.2), extraR = prog(t, 23.3, 23.7);
      const ak = sp(t, SC[1] + 0.6);
      // before the lift the card in the panel is the one we interact with
      if (t < 15.15) artifactCard(ctx, t, ART, ak, 0, rows, 0, 0, 0);
      else artifactCard(ctx, t, ART, 1, 0, rows, extraL, 0, 0);
      dropdown(ctx, t, (t >= 10.25 && t < 12.1) ? sp(t, 10.25, M.SPRING.snappy || M.SPRING.bouncy) : 0, P(t, 11.1, 11.35));
      const dk = t < 12.1 ? 0 : t < 14.85 ? sp(t, 12.1) : 1 - P(t, 14.85, 15.15);
      const press = t >= 14.7 && t < 14.86 ? 0.93 : 1;
      dialog(ctx, t, dk, press);
      ctx.restore();

      // pencil writes the new row on the in-window card (S5)
      if (t > 20.4 && t < 23.0) {
        const pa = P(t, 20.5, 20.8) * (1 - P(t, 22.5, 22.9));
        const ox = MW.x + (ART.x + 0.1 * ART.w + 56 - MW.x) * 0.58, oy = 920 + (ART.y + 80 + 92 + 3 * 72 + 18 - 920) * 0.58;
        const px = ox + 0.58 * (ART.w * 0.8 - 60) * 0.52 * c01(extraL) + 6 * Math.sin(t * 22) * (extraL > 0 && extraL < 1 ? 1 : 0);
        pencil(ctx, px + 8, oy - 6 + bob, pa);
      }
      // sync pulse from the in-window card to the stand-alone app
      if (t > 22.2 && t < 24.4) {
        const q = E.inOutCubic(prog(t, 22.3, 23.3));
        const a0 = [MW.x + (ART.x + ART.w / 2 - MW.x) * 0.58, 920 + (ART.y - 920) * 0.58 + bob], a3 = [STAND.x + STAND.w / 2, STAND.y + bob * 0.6];
        const a1 = [a0[0] + 40, a0[1] - 190], a2 = [a3[0] - 40, a3[1] - 190];
        const bp = (uu) => { const m = 1 - uu; return [0, 1].map((i) => m * m * m * a0[i] + 3 * m * m * uu * a1[i] + 3 * m * uu * uu * a2[i] + uu * uu * uu * a3[i]); };
        const la = P(t, 22.2, 22.4) * (1 - P(t, 23.9, 24.4));
        ctx.save(); ctx.globalAlpha = fadeOut * la; ctx.strokeStyle = 'rgba(26,136,184,0.55)'; ctx.lineWidth = 5; ctx.setLineDash([2, 16]); ctx.lineCap = 'round';
        ctx.beginPath(); for (let j = 0; j <= 40; j++) { const [x, y] = bp(j / 40); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.setLineDash([]);
        const [dx, dy] = bp(q); ctx.fillStyle = 'rgba(217,119,87,0.25)'; ctx.beginPath(); ctx.arc(dx, dy, 22, 0, TAU); ctx.fill(); ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(dx, dy, 11, 0, TAU); ctx.fill();
        ctx.restore();
      }

      // stand-alone app: the card lifts out of the panel and becomes its own window (S4)
      if (t >= 15.15) {
        const lp = E.inOutCubic(prog(t, 15.15, 16.5));
        const lift = Math.sin(Math.PI * lp);
        const r = lerpR(ART, STAND, lp); r.y += bob * 0.6 - lift * 40;
        const rows = [1, 1, 0];
        const flash = (t > 23.3 ? 1 - prog(t, 23.6, 24.6) : 0);
        artifactCard(ctx, t, r, 1, 0.3 + lift, rows, extraR, flash, P(t, 15.8, 16.5));
      }
      // dock + icon flying in
      const dkp = sp(t, 15.7, M.SPRING.bouncy);
      dock(ctx, t, t < 15.7 ? 0 : dkp, 0, 0);
      if (t > 16.4) {
        const fp = prog(t, 16.4, 17.2);
        const from = [STAND.x + STAND.w - 40, STAND.y + 29], to = SLOT;
        const x = lerp(from[0], to[0], E.inOutCubic(fp)), y = lerp(from[1], to[1], E.inCubic(fp)) - Math.sin(Math.PI * fp) * 120;
        const land = sp(t, 17.2, M.SPRING.bouncy);
        const s = fp < 1 ? lerp(38, 74, fp) : 74 * (1 + 0.18 * (1 - land) * Math.sin((t - 17.2) * 18));
        const gl = (t > 23.6 && t < 24.8) ? Math.sin(Math.PI * prog(t, 23.6, 24.8)) : (t > 17.2 ? 0.25 + 0.15 * Math.sin(t * 3) : 0);
        icon(ctx, x, y + (fp >= 1 ? 2 * Math.sin(t * 2.2) : 0), s, gl);
        if (fp >= 1) { ctx.fillStyle = C.orange; ctx.globalAlpha = fadeOut * c01(land); ctx.beginPath(); ctx.arc(SLOT[0], DOCK.y + 102, 5, 0, TAU); ctx.fill(); ctx.globalAlpha = fadeOut; }
      }
      cursor(ctx, t, P(t, 8.9, 9.2) * (1 - P(t, 15.2, 15.6)));
      ctx.restore();

      if (t < SC[2]) drawLines(ctx, TX.s2, t, SC[1], SC[2], 86, Y0);
      else if (t < SC[3]) drawLines(ctx, TX.s3, t, SC[2], SC[3], 86, Y0);
      else if (t < SC[4]) drawLines(ctx, TX.s4, t, SC[3], SC[4], 86, Y0);
      else drawLines(ctx, TX.s5, t, SC[4], SC[5], 86, Y0);
      return;
    }

    // ---- scene 6: confirmation fact — two laptops, every plan
    drawLines(ctx, TX.s6, t, SC[5], OUT, 86, Y0);
    const k1 = sp(t, SC[5] + 0.15), k2 = sp(t, SC[5] + 0.35);
    const g1 = 0.5 + 0.5 * Math.sin((t - SC[5]) * 3.2), g2 = 0.5 + 0.5 * Math.sin((t - SC[5]) * 3.2 + 1.2);
    const out6 = 1 - P(t, OUT - 0.3, OUT);
    ctx.save(); ctx.globalAlpha = out6;
    laptop(ctx, 284, 1030 + 5 * Math.sin(t * 1.5), 380, 'mac', t, k1, g1);
    laptop(ctx, 716, 1030 + 5 * Math.sin(t * 1.5 + 1), 380, 'win', t, k2, g2);
    ctx.fillStyle = C.ink; ctx.font = font(40, 700, 'Display'); ctx.textAlign = 'center';
    ctx.globalAlpha = out6 * c01(k1); ctx.fillText('Mac', 284, 1150);
    ctx.globalAlpha = out6 * c01(k2); ctx.fillText('Windows', 716, 1150);
    ctx.restore();
    src(ctx, t, SC[5] + 1.0, OUT);
  },
});

function outro(ctx, t, IMG) {
  const Tt = t - OUT;
  const ease = (a, b) => E.outCubic(prog(Tt, a, b));
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const km = ease(0, 0.7);
  glass(ctx, CX - 380, 330 + (1 - km) * 30, 760, 280, 40, 0.2 * km);
  ctx.globalAlpha = km; if (IMG.logo) { const lw = 620 * (0.96 + 0.04 * km) * (1 + 0.025 * Math.sin(Tt * 3.2)), lh = lw * (356 / 1200); ctx.drawImage(IMG.logo, CX - lw / 2, 470 - lh / 2 + (1 - km) * 30, lw, lh); }
  const l1 = 'Beyond automation,', l2a = 'into ', l2b = 'transformation.';
  ctx.font = font(76, 800, 'Display');
  const fs = Math.min(76, 76 * 820 / Math.max(ctx.measureText(l1).width, ctx.measureText(l2a + l2b).width));
  ctx.font = font(fs, 800, 'Display');
  const a1 = ease(0.3, 0.9), a2 = ease(0.45, 1.05);
  ctx.globalAlpha = a1; ctx.fillStyle = C.ink; ctx.fillText(l1, CX, 730 + (1 - a1) * 26);
  const w2 = ctx.measureText(l2a + l2b).width, x2 = CX - w2 / 2;
  ctx.globalAlpha = a2; ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.fillText(l2a, x2, 730 + fs * 1.12 + (1 - a2) * 26);
  ctx.fillStyle = C.orange; ctx.fillText(l2b, x2 + ctx.measureText(l2a).width, 730 + fs * 1.12 + (1 - a2) * 26);
  ctx.textAlign = 'center'; ctx.globalAlpha = 1;
  const ey = 910, pts = [[110, ey], [420, ey], [450, ey - 18], [478, ey + 26], [505, ey - 70], [532, ey + 40], [556, ey], [890, ey]];
  const pe = ease(0.7, 1.5);
  if (pe > 0) {
    const total = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
    const walk = (q) => { let acc = 0; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay); if (acc + L >= q) { const f = (q - acc) / L; return [i, [ax + (bx - ax) * f, ay + (by - ay) * f]]; } acc += L; } return [pts.length - 1, pts[pts.length - 1]]; };
    const [ie, end] = walk(pe * total);
    ctx.strokeStyle = C.blueD; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(...pts[0]); for (let i = 1; i < ie; i++) ctx.lineTo(...pts[i]); ctx.lineTo(...end); ctx.stroke();
    const [, tip] = walk((Tt > 1.5 ? ((Tt - 1.5) * 0.45 % 1) : pe) * total);
    ctx.fillStyle = 'rgba(217,119,87,0.25)'; ctx.beginPath(); ctx.arc(tip[0], tip[1], 16, 0, TAU); ctx.fill(); ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(tip[0], tip[1], 8, 0, TAU); ctx.fill();
  }
  const kc = ease(1.2, 1.8), cy = 1000 + (1 - kc) * 30;
  if (kc > 0) {
    ctx.save(); ctx.globalAlpha = kc; shadow(ctx, 0.4); ctx.fillStyle = '#FFFFFF'; M.rrect(ctx, 120, cy, 760, 214, 34); ctx.fill(); noShadow(ctx); ctx.restore();
    ctx.globalAlpha = kc;
    ctx.fillStyle = C.ink; ctx.font = font(50, 700, 'Display'); ctx.fillText('Aynur Farajova, Ph.D.', CX, cy + 82);
    ctx.fillStyle = C.muted; ctx.font = font(30, 500, 'UI'); ctx.fillText(TX.founder, CX, cy + 132);
    ctx.fillStyle = C.blueD; ctx.font = font(30, 700, 'Display'); ctx.fillText('@neuropuls.agency', CX, cy + 182);
  }
  const kk = ease(1.7, 2.2);
  ctx.globalAlpha = kk; ctx.font = font(28, 500, 'UI'); const cw = ctx.measureText(TX.soft).width + 56;
  ctx.strokeStyle = 'rgba(15,21,22,0.16)'; ctx.lineWidth = 2; M.rrect(ctx, CX - cw / 2, 1278, cw, 58, 29); ctx.stroke();
  ctx.fillStyle = C.ink; ctx.fillText(TX.soft, CX, 1317);
  ctx.globalAlpha = 1;
}
