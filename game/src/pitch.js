// pitch.js — the ground: geometry constants every other file plays on, and
// the drawing of grass stripes, line markings and the two goals.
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

AE.drawPitch = function (ctx) {
  const P = AE.PITCH;
  // Mowing stripes, alternating down the length of the ground.
  const bands = 12, bw = P.w / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2e8b3f' : '#278238';
    ctx.fillRect(P.x + i * bw, P.y, bw + 1, P.h);
  }
  // Apron around the lines.
  ctx.fillStyle = '#22702f';
  ctx.fillRect(P.x - 14, P.y - 14, P.w + 28, P.h + 28);
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2e8b3f' : '#278238';
    ctx.fillRect(P.x + i * bw, P.y, bw + 1, P.h);
  }
  // Grass grain: a fixed-seed speckle so the surface is not flat colour,
  // identical on every frame and every machine.
  let s = 987654321;
  const grain = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let i = 0; i < 300; i++) ctx.fillRect(P.x + grain() * P.w, P.y + grain() * P.h, 2, 2);
  ctx.fillStyle = 'rgba(0,40,0,0.05)';
  for (let i = 0; i < 300; i++) ctx.fillRect(P.x + grain() * P.w, P.y + grain() * P.h, 2, 2);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(P.x, P.y, P.w, P.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(AE.CENTER.x, P.y); ctx.lineTo(AE.CENTER.x, P.y + P.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(AE.CENTER.x, AE.CENTER.y, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(AE.CENTER.x, AE.CENTER.y, 4, 0, Math.PI * 2);
  ctx.fill();

  for (const side of [-1, 1]) {
    const gx = side < 0 ? P.x : P.x + P.w;
    const inward = -side; // direction into the pitch
    // Penalty box and six-yard box.
    ctx.strokeRect(
      side < 0 ? gx : gx - P.boxW, P.y + (P.h - P.boxH) / 2, P.boxW, P.boxH);
    ctx.strokeRect(
      side < 0 ? gx : gx - P.smallW, P.y + (P.h - P.smallH) / 2, P.smallW, P.smallH);
    // Penalty spot and arc.
    const spotX = gx + inward * 104;
    ctx.beginPath();
    ctx.arc(spotX, AE.CENTER.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, AE.CENTER.y, 62,
      side < 0 ? -0.93 : Math.PI - 0.93, side < 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    // The goal itself: posts, crossbar and a meshed net behind the line.
    const gy = AE.CENTER.y - P.goalW / 2;
    ctx.fillStyle = 'rgba(230,238,244,0.35)';
    ctx.fillRect(side < 0 ? gx - P.goalDepth : gx, gy, P.goalDepth, P.goalW);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let m = 0; m <= 4; m++) {
      const mx = side < 0 ? gx - P.goalDepth + (P.goalDepth / 4) * m : gx + (P.goalDepth / 4) * m;
      ctx.beginPath(); ctx.moveTo(mx, gy); ctx.lineTo(mx, gy + P.goalW); ctx.stroke();
    }
    for (let m = 0; m <= 4; m++) {
      const my = gy + (P.goalW / 4) * m;
      ctx.beginPath();
      ctx.moveTo(side < 0 ? gx - P.goalDepth : gx, my);
      ctx.lineTo(side < 0 ? gx : gx + P.goalDepth, my);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + P.goalW);
    ctx.stroke();
  }
  // Corner arcs.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  const corners = [
    [P.x, P.y, 0], [P.x + P.w, P.y, Math.PI / 2],
    [P.x + P.w, P.y + P.h, Math.PI], [P.x, P.y + P.h, -Math.PI / 2],
  ];
  for (const [cx, cy, a0] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
};
