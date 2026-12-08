// pitch.js — the ground: geometry constants every other file plays on, and
// the drawing of the stadium surround, gradient grass, mowing stripes,
// line markings and the two goals (whose nets ripple when a goal goes in).
'use strict';
window.AE = window.AE || {};

AE.PITCH = {
  x: 110, y: 104, w: 1060, h: 592,          // the white-lined rectangle
  goalW: 96,                                 // goal mouth height
  goalDepth: 26,                             // net box behind each line
  boxW: 150, boxH: 300,                      // penalty box
  smallW: 56, smallH: 150,                   // six-yard box
};
AE.CENTER = { x: AE.PITCH.x + AE.PITCH.w / 2, y: AE.PITCH.y + AE.PITCH.h / 2 };

AE.goalCenter = function (side) {
  const P = AE.PITCH;
  const gx = side < 0 ? P.x : P.x + P.w;
  return { x: gx, y: P.y + P.h / 2 };
};

function pitchRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

AE.drawPitch = function (ctx, state) {
  const P = AE.PITCH;
  // The surround the pitch sits in: a darker apron with a soft rim, so
  // the ground reads as a stadium bowl floor, not a floating rectangle.
  const sg = ctx.createLinearGradient(0, P.y - 30, 0, P.y + P.h + 30);
  sg.addColorStop(0, '#1d7a37');
  sg.addColorStop(1, '#14532a');
  ctx.fillStyle = sg;
  pitchRoundRect(ctx, P.x - 30, P.y - 30, P.w + 60, P.h + 60, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Grass: a rich vertical gradient under alternating mowing stripes,
  // each stripe carrying a whisper of its own brightness so the surface
  // feels grown, not printed.
  const g = ctx.createLinearGradient(0, P.y, 0, P.y + P.h);
  g.addColorStop(0, '#31a349');
  g.addColorStop(0.5, '#2c9440');
  g.addColorStop(1, '#258038');
  ctx.fillStyle = g;
  ctx.fillRect(P.x, P.y, P.w, P.h);
  const bands = 14, bw = P.w / bands;
  for (let i = 0; i < bands; i++) {
    const jitter = ((i * 37) % 5) * 0.006;
    ctx.fillStyle = i % 2 === 0
      ? 'rgba(255,255,255,' + (0.045 + jitter) + ')'
      : 'rgba(0,50,0,' + (0.045 + jitter) + ')';
    ctx.fillRect(P.x + i * bw, P.y, bw + 1, P.h);
  }
  // A pool of floodlight in the middle of the ground.
  const pool = ctx.createRadialGradient(AE.CENTER.x, AE.CENTER.y, 60, AE.CENTER.x, AE.CENTER.y, 430);
  pool.addColorStop(0, 'rgba(255,255,240,0.09)');
  pool.addColorStop(1, 'rgba(255,255,240,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(P.x, P.y, P.w, P.h);
  // Grass grain: a fixed-seed speckle so the surface is not flat colour,
  // identical on every frame and every machine.
  let s = 987654321;
  const grain = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 300; i++) ctx.fillRect(P.x + grain() * P.w, P.y + grain() * P.h, 2, 2);
  ctx.fillStyle = 'rgba(0,40,0,0.05)';
  for (let i = 0; i < 300; i++) ctx.fillRect(P.x + grain() * P.w, P.y + grain() * P.h, 2, 2);
  // The corners of the ground fall gently into shade.
  const shade = ctx.createRadialGradient(AE.CENTER.x, AE.CENTER.y, P.h * 0.42, AE.CENTER.x, AE.CENTER.y, P.w * 0.62);
  shade.addColorStop(0, 'rgba(0,30,0,0)');
  shade.addColorStop(1, 'rgba(0,30,0,0.16)');
  ctx.fillStyle = shade;
  ctx.fillRect(P.x, P.y, P.w, P.h);

  // Markings, painted on: crisp white over a soft shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(P.x, P.y, P.w, P.h);
  ctx.beginPath();
  ctx.moveTo(AE.CENTER.x, P.y); ctx.lineTo(AE.CENTER.x, P.y + P.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(AE.CENTER.x, AE.CENTER.y, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(AE.CENTER.x, AE.CENTER.y, 4, 0, Math.PI * 2);
  ctx.fill();

  const hit = state && state.netHit ? state.netHit : null;
  for (const side of [-1, 1]) {
    const gx = side < 0 ? P.x : P.x + P.w;
    const inward = -side; // direction into the pitch
    const outward = side; // direction into the net
    ctx.strokeRect(
      side < 0 ? gx : gx - P.boxW, P.y + (P.h - P.boxH) / 2, P.boxW, P.boxH);
    ctx.strokeRect(
      side < 0 ? gx : gx - P.smallW, P.y + (P.h - P.smallH) / 2, P.smallW, P.smallH);
    const spotX = gx + inward * 104;
    ctx.beginPath();
    ctx.arc(spotX, AE.CENTER.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, AE.CENTER.y, 62,
      side < 0 ? -0.93 : Math.PI - 0.93, side < 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    // The goal: a meshed net behind the line that bulges when a shot
    // has just crashed into it, and posts with a floodlit glow.
    const gy = AE.CENTER.y - P.goalW / 2;
    const isHit = hit && ((side > 0) === hit.right);
    const ripple = isHit
      ? Math.sin(hit.t * 24) * 8 * Math.max(0, 1 - hit.t / 0.95)
      : 0;
    const bulge = (yy) => ripple * Math.sin(Math.PI * (yy - gy) / P.goalW);
    const netG = ctx.createLinearGradient(gx, 0, gx + outward * P.goalDepth, 0);
    netG.addColorStop(0, 'rgba(235,242,248,0.30)');
    netG.addColorStop(1, 'rgba(235,242,248,0.12)');
    ctx.fillStyle = netG;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    for (let yy = gy; yy <= gy + P.goalW; yy += 12) ctx.lineTo(gx + outward * P.goalDepth + bulge(yy), yy);
    ctx.lineTo(gx, gy + P.goalW);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let m = 0; m <= 4; m++) {
      const frac = m / 4;
      ctx.beginPath();
      for (let yy = gy; yy <= gy + P.goalW; yy += 12) {
        const xx = gx + outward * P.goalDepth * frac + bulge(yy) * frac;
        if (yy === gy) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
    for (let m = 0; m <= 4; m++) {
      const my = gy + (P.goalW / 4) * m;
      ctx.beginPath();
      ctx.moveTo(gx, my);
      ctx.lineTo(gx + outward * P.goalDepth + bulge(my), my);
      ctx.stroke();
    }
    ctx.shadowBlur = 5;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.shadowColor = 'rgba(255,255,255,0.55)';
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + P.goalW);
    ctx.stroke();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 5;
  }
  // Corner arcs.
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 3.5;
  const corners = [
    [P.x, P.y, 0], [P.x + P.w, P.y, Math.PI / 2],
    [P.x + P.w, P.y + P.h, Math.PI], [P.x, P.y + P.h, -Math.PI / 2],
  ];
  for (const [cx, cy, a0] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
  ctx.restore();
};
