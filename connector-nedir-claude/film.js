// NeuroPuls: Connector nədir. Flat 2D: Claude hub, app cards, connector lines + simulated Claude screen.
// Pure function of time.
import * as M from './lib/motion.js';
import TX from './lang.js';
const { W, H, E, prog, lerp, springU, SPRING, font, fill, hash01 } = M;
const C = { ink: '#0F1516', blue: '#5FCBEF', blue2: '#BDE8F7', blueD: '#1A88B8', orange: '#D97757', ivory: '#F7F2E8', muted: '#59636A', side: '#F1ECE1' };
const SC = [0, 4, 9, 15.0, 19.5, 25.5, 29.5];
const CLICKS = [10.3, 11.4, 12.3, 13.2, 14.6];
const SAFE = { x: 60, y: 220, w: 840 };
const CX = 500;
const c01 = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => x * x * (3 - 2 * x);
const P = (t, a, b) => sm(prog(t, a, b));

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
  lines.forEach((l, k) => {
    const a = k * 0.09;
    const p = E.outBack(prog(t, t0 + a, t0 + a + 0.55), 1.3);
    if (p <= 0) return;
    const segs = parse(l);
    let x = CX - lineW(ctx, segs) / 2;
    const y = y0 + size + k * size * 1.16 + (1 - p) * 60 - out * 30;
    ctx.globalAlpha = Math.max(0, Math.min(1, p * 1.6) * (1 - out));
    for (const [str, col] of segs) { ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(str, x, y); x += ctx.measureText(str).width; }
    ctx.globalAlpha = 1;
  });
}


function lockBadge(ctx, x, y, s, open) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(open ? 6 : 0, -6, 9, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = C.orange; M.rrect(ctx, -12, -6, 24, 20, 4); ctx.fill();
  ctx.restore();
}


// ---------------------------------------------------------------- simulated Claude screen
const SW = 800, SH = 700;            // screen inner size (local px)
const MON = { x: 100, y: 490 };      // screen top-left in frame at scale 1
let ui = null;
function drawUI(t) {
  if (!ui) { ui = document.createElement('canvas'); ui.width = SW; ui.height = SH; }
  const g = ui.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.textBaseline = 'alphabetic';
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, SW, SH);
  const s1 = t >= CLICKS[0], s2 = t >= CLICKS[1], s3 = t >= CLICKS[2], s4 = t >= CLICKS[3] && t < CLICKS[4] + 0.12, done = t >= CLICKS[4] + 0.12;
  // top bar
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, SW, 76);
  g.fillStyle = C.ink; g.font = font(36, 800, 'Display'); g.textAlign = 'left'; g.fillText('Claude', 28, 51);
  g.fillStyle = C.blue2; g.beginPath(); g.arc(SW - 44, 38, 20, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(15,21,22,0.08)'; g.fillRect(0, 76, SW, 2);
  // sidebar
  g.fillStyle = C.side; g.fillRect(0, 78, 250, SH - 78);
  const items = ['New chat', 'Chats', 'Projects', 'Plugins'];
  items.forEach((it, i) => {
    const y = 150 + i * 76;
    if (i === 3 && s1) { const p = E.outBack(prog(t, CLICKS[0], CLICKS[0] + 0.25), 1.6); g.fillStyle = C.blue2; M.rrect(g, 14, y - 42, 222 * Math.max(0.2, p), 60, 14); g.fill(); }
    g.fillStyle = i === 3 && s1 ? C.ink : C.muted; g.font = i === 3 && s1 ? font(33, 700, 'Display') : font(34, 500, 'UI'); g.fillText(it, 34, y);
  });
  const MX = 280;
  if (!s1) {
    // empty chat
    g.fillStyle = 'rgba(15,21,22,0.10)'; M.rrect(g, MX + 10, 250, 260, 22, 11); g.fill(); M.rrect(g, MX + 10, 290, 180, 22, 11); g.fill();
    g.strokeStyle = 'rgba(15,21,22,0.18)'; g.lineWidth = 3; M.rrect(g, MX, 470, 490, 110, 24); g.stroke();
    g.fillStyle = C.orange; g.beginPath(); g.arc(MX + 440, 545, 22, 0, Math.PI * 2); g.fill();
  } else {
    const a = E.outQuint(prog(t, CLICKS[0], CLICKS[0] + 0.4));
    g.globalAlpha = a;
    g.fillStyle = C.ink; g.font = font(44, 800, 'Display'); g.fillText('Plugins', MX, 150 + (1 - a) * 20);
    // tabs
    g.font = font(34, 500, 'UI'); const tabs = ['All', 'Connectors']; let tx = MX;
    tabs.forEach((tb, i) => {
      const act = i === 1 ? s2 : !s2; g.fillStyle = act ? C.ink : C.muted; g.font = act ? font(33, 700, 'Display') : font(34, 500, 'UI'); g.fillText(tb, tx, 220);
      const w = g.measureText(tb).width; if (act) { g.fillStyle = C.orange; g.fillRect(tx, 234, w, 5); } tx += w + 44;
    });
    g.fillStyle = 'rgba(15,21,22,0.08)'; g.fillRect(MX, 240, SW - MX - 24, 2);
    if (!s2) {
      for (let i = 0; i < 3; i++) { g.fillStyle = '#F4F1EA'; M.rrect(g, MX, 270 + i * 130, 496, 110, 18); g.fill(); g.fillStyle = 'rgba(15,21,22,0.10)'; M.rrect(g, MX + 100, 305 + i * 130, 220, 18, 9); g.fill(); M.rrect(g, MX + 100, 337 + i * 130, 150, 16, 8); g.fill(); g.fillStyle = 'rgba(15,21,22,0.12)'; M.rrect(g, MX + 20, 290 + i * 130, 64, 64, 14); g.fill(); }
    } else {
      const apps = [['Gmail', C.orange, 'G'], ['Google Drive', C.blue, 'D'], ['Slack', '#7C8B93', 'S']];
      apps.forEach(([nm, col, ch], i) => {
        const pa = E.outBack(prog(t, CLICKS[1] + 0.1 + i * 0.12, CLICKS[1] + 0.5 + i * 0.12), 1.4); if (pa <= 0) return;
        const y = 270 + i * 130, sel = i === 0 && s3;
        g.save(); g.globalAlpha = a * Math.min(1, pa); g.translate(0, (1 - pa) * 30);
        g.fillStyle = sel ? '#EAF7FC' : '#F7F4EE'; M.rrect(g, MX, y, 496, 110, 18); g.fill();
        if (sel) { g.strokeStyle = C.blue; g.lineWidth = 4; M.rrect(g, MX, y, 496, 110, 18); g.stroke(); }
        g.fillStyle = col; M.rrect(g, MX + 20, y + 23, 64, 64, 16); g.fill();
        g.fillStyle = '#FFFFFF'; g.font = font(36, 800, 'Display'); g.textAlign = 'center'; g.fillText(ch, MX + 52, y + 68);
        g.textAlign = 'left'; g.fillStyle = C.ink; g.font = font(34, 700, 'Display'); g.fillText(nm, MX + 104, y + 67);
        if (i === 0) {
          if (done) {
            const pd = E.outBack(prog(t, CLICKS[4] + 0.12, CLICKS[4] + 0.5), 1.8);
            g.fillStyle = C.blueD; g.beginPath(); g.arc(MX + 440, y + 55, 26 * pd, 0, Math.PI * 2); g.fill();
            g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
            if (pd > 0.5) { g.beginPath(); g.moveTo(MX + 428, y + 56); g.lineTo(MX + 437, y + 65); g.lineTo(MX + 453, y + 46); g.stroke(); }
          } else if (s3) {
            const pb = E.outBack(prog(t, CLICKS[2], CLICKS[2] + 0.3), 1.6);
            const press = t >= CLICKS[3] && t < CLICKS[3] + 0.15 ? 0.94 : 1;
            g.save(); g.translate(MX + 408, y + 55); g.scale(pb * press, pb * press);
            g.fillStyle = C.ink; M.rrect(g, -78, -30, 156, 60, 30); g.fill();
            g.fillStyle = '#fff'; g.font = font(30, 700, 'Display'); g.textAlign = 'center'; g.fillText('Connect', 0, 11); g.restore();
          }
        }
        g.restore();
      });
    }
    g.globalAlpha = 1;
  }
  // sign-in modal
  if (s4) {
    const pm = E.outBack(prog(t, CLICKS[3] + 0.15, CLICKS[3] + 0.5), 1.4);
    g.fillStyle = `rgba(15,21,22,${0.35 * c01(pm)})`; g.fillRect(0, 0, SW, SH);
    g.save(); g.translate(SW / 2, 400); g.scale(pm, pm);
    g.fillStyle = '#FFFFFF'; M.rrect(g, -300, -170, 600, 340, 28); g.fill();
    g.fillStyle = C.orange; M.rrect(g, -32, -140, 64, 64, 16); g.fill(); g.fillStyle = '#fff'; g.font = font(36, 800, 'Display'); g.textAlign = 'center'; g.fillText('G', 0, -94);
    g.fillStyle = C.ink; g.font = font(34, 700, 'Display'); g.fillText('Allow Claude to use', 0, -20); g.fillText('your Gmail account', 0, 24);
    const press = t >= CLICKS[4] && t < CLICKS[4] + 0.15 ? 0.94 : 1;
    g.fillStyle = '#EFEAE0'; M.rrect(g, -250, 70, 220, 66, 33); g.fill(); g.fillStyle = C.muted; g.font = font(30, 600, 'Display'); g.fillText('Cancel', -140, 114);
    g.save(); g.translate(140, 103); g.scale(press, press); g.fillStyle = C.orange; M.rrect(g, -110, -33, 220, 66, 33); g.fill(); g.fillStyle = '#fff'; g.font = font(30, 700, 'Display'); g.fillText('Allow', 0, 11); g.restore();
    g.restore();
  }
  return ui;
}
// cursor path in screen-local coords
const CUR = [[9.6, 640, 620], [9.85, 640, 620], [10.15, 100, 375], [10.6, 100, 375], [11.15, 470, 214], [11.6, 470, 214], [12.1, 520, 345], [12.45, 520, 345], [12.95, 690, 326], [13.45, 690, 326], [14.35, 545, 500], [14.85, 545, 500], [15.3, 660, 600]];
function cursorAt(t) {
  if (t <= CUR[0][0]) return [CUR[0][1], CUR[0][2]];
  for (let i = 0; i < CUR.length - 1; i++) { const [a, ax, ay] = CUR[i], [b, bx, by] = CUR[i + 1]; if (t <= b) { const p = E.inOutCubic(prog(t, a, b)); return [lerp(ax, bx, p), lerp(ay, by, p)]; } }
  const l = CUR[CUR.length - 1]; return [l[1], l[2]];
}
function cursor(ctx, x, y, t) {
  let s = 1; for (const c of CLICKS) { const d = t - c; if (d >= 0 && d < 0.18) s = 1 - 0.18 * Math.sin(d / 0.18 * Math.PI); if (d >= 0 && d < 0.45) { const r = 14 + d / 0.45 * 46; ctx.strokeStyle = `rgba(217,119,87,${1 - d / 0.45})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); } }
  ctx.save(); ctx.translate(x, y); ctx.scale(1.5 * s, 1.5 * s);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 34); ctx.lineTo(9, 26); ctx.lineTo(15, 40); ctx.lineTo(21, 37); ctx.lineTo(15, 24); ctx.lineTo(27, 24); ctx.closePath();
  ctx.fillStyle = C.ink; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
}
function monitor(ctx, t, k, alpha) {
  if (k <= 0.001 || alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha;
  const cx = 500, cy = 860; ctx.translate(cx, cy); ctx.scale(k * 0.95, k * 0.95); ctx.translate(-cx - 12, -cy);
  const x0 = MON.x - 22, y0 = MON.y - 22, w = SW + 44, h = SH + 44, dx = 26, dy = -16;
  // stand (low-poly)
  ctx.fillStyle = '#C9C2B4'; ctx.beginPath(); ctx.moveTo(470, y0 + h); ctx.lineTo(530, y0 + h); ctx.lineTo(545, 1290); ctx.lineTo(455, 1290); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#B5AD9D'; ctx.beginPath(); ctx.moveTo(380, 1290); ctx.lineTo(620, 1290); ctx.lineTo(640, 1318); ctx.lineTo(360, 1318); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#D8D1C2'; ctx.beginPath(); ctx.moveTo(360, 1318); ctx.lineTo(640, 1318); ctx.lineTo(640, 1330); ctx.lineTo(360, 1330); ctx.closePath(); ctx.fill();
  // depth faces
  ctx.fillStyle = '#26312F'; ctx.beginPath(); ctx.moveTo(x0 + w, y0); ctx.lineTo(x0 + w + dx, y0 + dy); ctx.lineTo(x0 + w + dx, y0 + h + dy); ctx.lineTo(x0 + w, y0 + h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3A4744'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + dx, y0 + dy); ctx.lineTo(x0 + w + dx, y0 + dy); ctx.lineTo(x0 + w, y0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(15,21,22,0.10)'; M.rrect(ctx, x0 + 10, y0 + 20, w, h, 22); ctx.fill();
  ctx.fillStyle = C.ink; M.rrect(ctx, x0, y0, w, h, 22); ctx.fill();
  ctx.save(); M.rrect(ctx, MON.x, MON.y, SW, SH, 10); ctx.clip(); ctx.drawImage(drawUI(t), MON.x, MON.y); ctx.restore();
  const [cxl, cyl] = cursorAt(t);
  if (t > 9.55 && t < 15.4) cursor(ctx, MON.x + cxl, MON.y + cyl, t);
  ctx.restore();
}
function steps(ctx, t, a) {
  if (a <= 0) return;
  const act = t < 12.0 ? 0 : t < 14.0 ? 1 : 2;
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.strokeStyle = 'rgba(15,21,22,0.15)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(360, 330); ctx.lineTo(640, 330); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const x = 360 + i * 140, on = i === act, dn = i < act;
    const r = on ? 46 + 3 * Math.sin(t * 6) : 38;
    ctx.fillStyle = on ? C.orange : dn ? C.blue : '#FFFFFF'; ctx.beginPath(); ctx.arc(x, 330, r, 0, Math.PI * 2); ctx.fill();
    if (!on && !dn) { ctx.strokeStyle = 'rgba(15,21,22,0.2)'; ctx.lineWidth = 4; ctx.stroke(); }
    ctx.fillStyle = on || dn ? '#FFFFFF' : C.muted; ctx.font = font(on ? 50 : 42, 800, 'Display'); ctx.fillText(String(i + 1), x, 330 + (on ? 18 : 15));
  }
  ctx.restore();
}
function src(ctx, t, a, b) {
  const al = E.outQuint(prog(t, a, a + 0.6)) * (1 - prog(t, b - 0.3, b));
  ctx.globalAlpha = al * 0.75; ctx.fillStyle = C.ink; ctx.font = font(30, 500, 'UI'); ctx.textAlign = 'center'; ctx.fillText(TX.src, CX, 1385); ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- 2D hub scene
const HUB = { x: CX, y: 720 };
const APPS = [
  { name: 'Gmail', ch: 'G', col: C.orange, x: 200, y: 1110 },
  { name: 'Slack', ch: 'S', col: '#6F8189', x: CX, y: 1195 },
  { name: 'Drive', ch: 'D', col: C.blue, x: 800, y: 1110 },
];
const ORDER = [0, 2, 1]; // bridge index (Gmail, Drive, Slack) -> APPS index
function bez(i) { // connector curve from hub to app card top
  const a = APPS[i], x0 = HUB.x + (a.x - HUB.x) * 0.25, y0 = HUB.y + 120, x3 = a.x, y3 = a.y - 112;
  return [[x0, y0], [x0 + (x3 - x0) * 0.1, y0 + 170], [x3, y3 - 170], [x3, y3]];
}
const bp = (P4, u) => { const m = 1 - u; return [0, 1].map((k) => m * m * m * P4[0][k] + 3 * m * m * u * P4[1][k] + 3 * m * u * u * P4[2][k] + u * u * u * P4[3][k]); };
function connector(ctx, i, p, done, t, k) {
  if (p <= 0.001) return;
  const P4 = bez(i), N = 48;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(95,203,239,0.22)'; ctx.lineWidth = 26; ctx.beginPath();
  for (let j = 0; j <= N * p; j++) { const [x, y] = bp(P4, j / N); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  ctx.strokeStyle = done ? C.blue : '#8FDBF3'; ctx.lineWidth = 10; ctx.setLineDash(done ? [] : [2, 22]); ctx.lineWidth = done ? 10 : 12;
  ctx.beginPath(); for (let j = 0; j <= N * p; j++) { const [x, y] = bp(P4, j / N); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.setLineDash([]);
  const dot = (u, r) => { const [x, y] = bp(P4, u); ctx.fillStyle = 'rgba(217,119,87,0.25)'; ctx.beginPath(); ctx.arc(x, y, r * 2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
  if (done) { for (let j = 0; j < 2; j++) dot((t * 0.45 + k * 0.3 + j * 0.5) % 1, 10); }
  else dot(p, 10 + 2 * Math.sin(t * 8));
}
function appCard(ctx, a, k, label, lit, t) {
  if (k <= 0.001) return;
  ctx.save(); ctx.translate(a.x, a.y); ctx.scale(k, k);
  ctx.shadowColor = 'rgba(15,21,22,0.12)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#FFFFFF'; M.rrect(ctx, -105, -112, 210, 224, 40); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  if (lit) { ctx.strokeStyle = C.blue; ctx.lineWidth = 6; M.rrect(ctx, -105, -112, 210, 224, 40); ctx.stroke(); }
  ctx.fillStyle = a.col; M.rrect(ctx, -52, -82, 104, 104, 28); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; M.rrect(ctx, -52, -82, 104, 46, 28); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.font = font(60, 800, 'Display'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(a.ch, 0, -8);
  ctx.globalAlpha *= label; ctx.fillStyle = C.ink; ctx.font = font(34, 700, 'Display'); ctx.fillText(a.name, 0, 76);
  ctx.restore();
}
function hub(ctx, IMG, t, k) {
  if (k <= 0.001) return;
  const y = HUB.y + 10 * Math.sin(t * 1.8);
  for (let j = 0; j < 2; j++) { const ph = (t * 0.5 + j * 0.5) % 1; ctx.globalAlpha = (1 - ph) * 0.35 * Math.min(1, k); ctx.strokeStyle = C.orange; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(HUB.x, y, 150 + ph * 110, 0, Math.PI * 2); ctx.stroke(); }
  ctx.globalAlpha = Math.min(1, k);
  ctx.fillStyle = 'rgba(15,21,22,0.10)'; ctx.beginPath(); ctx.ellipse(HUB.x, HUB.y + 175, 120 * (1 - 0.06 * Math.sin(t * 1.8)), 20, 0, 0, Math.PI * 2); ctx.fill();
  const sz = 300 * k; if (IMG.claude) ctx.drawImage(IMG.claude, HUB.x - sz / 2, y - sz / 2, sz, sz);
  ctx.globalAlpha = 1;
}
function lockBadge2(ctx, x, y, k) {
  if (k <= 0.001) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.shadowColor = 'rgba(15,21,22,0.15)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -6, 10, Math.PI, 0); ctx.lineTo(10, 2); ctx.moveTo(-10, -6); ctx.lineTo(-10, 2); ctx.stroke();
  ctx.fillStyle = C.orange; M.rrect(ctx, -14, -2, 28, 22, 5); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- film
M.film({
  fonts: [font(100, 800, 'Display'), font(40, 500, 'UI'), font(40, 700, 'Display'), font(40, 600, 'Display')],
  images: { logo: 'assets/logo.png', claude: 'assets/claude.png' },
  samples: 1,
  hits: CLICKS.map((c) => [c, 'click', 'click']),
  draw(ctx, u, t, IMG) {
    fill(ctx, C.ivory);
    const bl = (x, y, r, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; };
    if (t >= SC[5]) { outro(ctx, t, IMG); return; }
    bl(W * (0.2 + 0.05 * Math.sin(t * 0.3)), H * 0.62, 700, '#BDE8F7', 0.55);
    bl(W * (0.85 - 0.05 * Math.cos(t * 0.25)), H * 0.3, 600, '#F6D2C2', 0.45);
    // faint dot grid
    ctx.fillStyle = 'rgba(15,21,22,0.05)'; for (let gy = 560; gy < 1400; gy += 48) for (let gx = 84; gx < 940; gx += 48) { ctx.beginPath(); ctx.arc(gx, gy, 2.4, 0, Math.PI * 2); ctx.fill(); }
    const Y0 = SAFE.y + 20;

    const inS = P(t, 9.0, 9.8), outS = P(t, 15.3, 16.2), sim = inS * (1 - outS);
    const popAt = (d) => Math.max(0, springU(t, 0.08 + d, SPRING.bouncy));
    const grow = (a, b) => E.inOutCubic(prog(t, a, b));
    const bridge = [
      t < 16.2 ? 0.55 * grow(4.6, 6.6) : lerp(0.55, 1, grow(16.2, 17.2)),
      lerp(0.55 * grow(4.8, 6.8), 1, grow(19.8, 20.8)),
      lerp(0.55 * grow(5.0, 7.0), 1, grow(20.1, 21.1)),
    ];
    const s = lerp(1, 0.62, sim), dy = lerp(0, 260, sim);
    ctx.save(); ctx.globalAlpha = lerp(1, 0.22, sim);
    ctx.translate(CX, 950 + dy); ctx.scale(s, s); ctx.translate(-CX, -950);
    const base = ctx.globalAlpha;
    ORDER.forEach((ai, bi) => { ctx.globalAlpha = base; connector(ctx, ai, bridge[bi], bridge[bi] >= 1, t, bi); });
    ctx.globalAlpha = base; hub(ctx, IMG, t, popAt(0));
    const la = t < 4.3 ? 0 : E.outQuint(prog(t, 4.3, 4.9));
    ORDER.forEach((ai, bi) => { ctx.globalAlpha = base; appCard(ctx, APPS[ai], popAt(0.35 + bi * 0.12), la, bridge[bi] >= 1, t); });
    const lk = t < 21.4 ? [0, 0, 0] : [0, 1, 2].map((i) => Math.max(0, springU(t, 21.4 + i * 0.25, SPRING.bouncy)));
    ORDER.forEach((ai, bi) => { const [x, y] = bp(bez(ai), 0.78); ctx.globalAlpha = base; lockBadge2(ctx, x, y, lk[bi]); });
    ctx.restore(); ctx.globalAlpha = 1;

    if (t < SC[1]) drawLines(ctx, TX.hook, t, 0.05, SC[1], 92, Y0);
    else if (t < SC[2]) drawLines(ctx, TX.s2, t, SC[1], SC[2], 86, Y0);
    else if (t < SC[4]) {
      const mk = springU(t, 9.0, SPRING.bouncy), mo = P(t, 15.3, 15.9);
      if (t < 16) monitor(ctx, t, Math.max(0, mk) * lerp(1, 0.25, mo), 1 - mo);
      steps(ctx, t, E.outQuint(prog(t, 9.3, 9.8)) * (1 - P(t, 14.75, 15.0)));
      if (t > 15.0) drawLines(ctx, TX.s4, t, 15.0, SC[4], 86, Y0);
    } else { drawLines(ctx, TX.s5, t, SC[4], SC[5], 86, Y0); src(ctx, t, SC[4] + 0.8, SC[5]); }
  },
});

function outro(ctx, t, IMG) {
  const t0 = SC[5], T = t - t0;
  const ease = (a, b) => E.outCubic(prog(T, a, b));
  const blob = (x, y, r, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(247,242,232,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; };
  blob(260, 560, 620, '#CFEFFA', 0.55); blob(820, 1150, 560, '#F8DCCD', 0.5);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  // full NeuroPuls logo
  const km = ease(0, 0.7);
  ctx.globalAlpha = km; if (IMG.logo) { const lw = 620 * (0.96 + 0.04 * km), lh = lw * (356 / 1200); ctx.drawImage(IMG.logo, CX - lw / 2, 470 - lh / 2 + (1 - km) * 16, lw, lh); }
  // slogan as the hero
  const l1 = 'Beyond automation,', l2a = 'into ', l2b = 'transformation.';
  ctx.font = font(76, 800, 'Display');
  const fs = Math.min(76, 76 * 820 / Math.max(ctx.measureText(l1).width, ctx.measureText(l2a + l2b).width));
  ctx.font = font(fs, 800, 'Display');
  const a1 = ease(0.3, 0.9), a2 = ease(0.45, 1.05);
  ctx.globalAlpha = a1; ctx.fillStyle = C.ink; ctx.fillText(l1, CX, 720 + (1 - a1) * 26);
  const w2 = ctx.measureText(l2a + l2b).width, x2 = CX - w2 / 2;
  ctx.globalAlpha = a2; ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.fillText(l2a, x2, 720 + fs * 1.12 + (1 - a2) * 26);
  ctx.fillStyle = C.orange; ctx.fillText(l2b, x2 + ctx.measureText(l2a).width, 720 + fs * 1.12 + (1 - a2) * 26);
  ctx.textAlign = 'center';
  // ECG pulse line (brand signature)
  const ey = 900, pts = [[110, ey], [420, ey], [450, ey - 18], [478, ey + 26], [505, ey - 70], [532, ey + 40], [556, ey], [890, ey]];
  const total = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  const pe = ease(0.7, 1.5) * total;
  const gr = ctx.createLinearGradient(110, 0, 890, 0); gr.addColorStop(0, C.blue); gr.addColorStop(1, C.orange);
  ctx.globalAlpha = 1; ctx.strokeStyle = gr; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  let acc = 0, tip = pts[0]; ctx.beginPath(); ctx.moveTo(...pts[0]);
  for (let i = 1; i < pts.length && pe > 0; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay);
    if (acc + L <= pe) { ctx.lineTo(bx, by); tip = [bx, by]; acc += L; } else { const f = (pe - acc) / L; tip = [ax + (bx - ax) * f, ay + (by - ay) * f]; ctx.lineTo(...tip); break; }
  }
  if (pe > 0) ctx.stroke();
  if (pe > 0) { ctx.fillStyle = 'rgba(217,119,87,0.25)'; ctx.beginPath(); ctx.arc(tip[0], tip[1], 16, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(tip[0], tip[1], 8, 0, Math.PI * 2); ctx.fill(); }
  // signature card
  const kc = ease(1.2, 1.8), cy = 990 + (1 - kc) * 30;
  ctx.globalAlpha = kc; ctx.fillStyle = '#FFFFFF'; ctx.shadowColor = 'rgba(15,21,22,0.10)'; ctx.shadowBlur = 44; ctx.shadowOffsetY = 14;
  M.rrect(ctx, 120, cy, 760, 214, 34); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = C.ink; ctx.font = font(50, 700, 'Display'); ctx.fillText('Aynur Farajova, Ph.D.', CX, cy + 82);
  ctx.fillStyle = C.muted; ctx.font = font(30, 500, 'UI'); ctx.fillText(TX.founder, CX, cy + 132);
  ctx.fillStyle = C.blueD; ctx.font = font(30, 700, 'Display'); ctx.fillText('@neuropuls.agency', CX, cy + 182);
  // daily chip
  const kk = ease(1.7, 2.2);
  ctx.globalAlpha = kk; ctx.font = font(28, 500, 'UI'); const cw = ctx.measureText(TX.soft).width + 56;
  ctx.strokeStyle = 'rgba(15,21,22,0.16)'; ctx.lineWidth = 2; M.rrect(ctx, CX - cw / 2, 1268, cw, 58, 29); ctx.stroke();
  ctx.fillStyle = C.ink; ctx.fillText(TX.soft, CX, 1307);
  ctx.globalAlpha = 1;
}
