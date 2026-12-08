// crowd.js — the stands: two banks of seeded fans around the pitch who idle,
// wave, and erupt when a goal goes in. Confetti lives here too.
'use strict';
window.AE = window.AE || {};

AE.makeCrowd = function (rng) {
  const fans = [];
  const palette = ['#e8c07d', '#c95d4e', '#5d8ac9', '#7dc95d', '#e8e3d8', '#8a6dc9', '#d98cb3', '#4ec9b0'];
  const bands = [
    { x: 60, y: 46, w: 1160, h: 44 },     // north stand
    { x: 60, y: 710, w: 1160, h: 44 },    // south stand
  ];
  for (const b of bands) {
    for (let x = b.x + 6; x < b.x + b.w - 4; x += 11) {
      for (let y = b.y + 6; y < b.y + b.h - 4; y += 11) {
        fans.push({
          x: x + rng() * 4, y: y + rng() * 4,
          c: palette[Math.floor(rng() * palette.length)],
          phase: rng() * Math.PI * 2,
          row: rng(),
        });
      }
    }
  }
  return { fans, excitement: 0.12, confetti: [] };
};

AE.updateCrowd = function (state, dt) {
  const crowd = state.crowd;
  crowd.excitement = Math.max(0.12, crowd.excitement - dt * 0.11);
  for (let i = crowd.confetti.length - 1; i >= 0; i--) {
    const c = crowd.confetti[i];
    c.x += c.vx * dt; c.y += c.vy * dt;
    c.vy += 190 * dt; c.vx *= (1 - 0.6 * dt);
    c.spin += c.spinV * dt; c.life -= dt;
    if (c.life <= 0 || c.y > 790) crowd.confetti.splice(i, 1);
  }
};

AE.eruptCrowd = function (state, rng) {
  state.crowd.excitement = 1;
  const colors = ['#ffd23f', '#2f7fe0', '#e4572e', '#ffffff', '#7dc95d'];
  for (let i = 0; i < 130; i++) {
    state.crowd.confetti.push({
      x: 90 + rng() * 1100, y: 30 + rng() * 90,
      vx: (rng() - 0.5) * 90, vy: 30 + rng() * 90,
      spin: rng() * 6.28, spinV: (rng() - 0.5) * 9,
      life: 2.4 + rng() * 1.6,
      c: colors[Math.floor(rng() * colors.length)],
      s: 4 + rng() * 5,
    });
  }
};

AE.drawCrowd = function (ctx, state) {
  const t = state.realTime;
  const amp = 1 + state.crowd.excitement * 4.5;
  const speed = 2 + state.crowd.excitement * 7;
  ctx.fillStyle = '#26313b';
  ctx.fillRect(52, 40, 1176, 56);
  ctx.fillRect(52, 704, 1176, 56);
  for (const f of state.crowd.fans) {
    const bob = Math.abs(Math.sin(t * speed + f.phase)) * amp * (0.4 + f.row * 0.6);
    ctx.fillStyle = f.c;
    ctx.fillRect(f.x, f.y - bob, 6, 7);
  }
  for (const c of state.crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.spin);
    ctx.fillStyle = c.c;
    ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2);
    ctx.restore();
  }
  // Front-row banners the home fans hold up in each stand.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillStyle = '#123a6b';
  ctx.fillRect(290, 73, 320, 14);
  ctx.fillStyle = '#dbeafe';
  ctx.fillText('COME ON AZURE', 450, 80.5);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(700, 73, 260, 14);
  ctx.fillStyle = '#3a2b00';
  ctx.fillText('UP THE EMBER', 830, 80.5);
  ctx.fillStyle = '#571f0e';
  ctx.fillRect(670, 715, 320, 14);
  ctx.fillStyle = '#ffe3d3';
  ctx.fillText('EMBER TILL FULL TIME', 830, 722.5);
  ctx.fillStyle = '#0d2a4d';
  ctx.fillRect(320, 715, 260, 14);
  ctx.fillStyle = '#dbeafe';
  ctx.fillText('AZURE AWAY END', 450, 722.5);
};
