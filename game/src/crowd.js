// crowd.js — the stands: four banks of seeded fans around the pitch who
// idle, ride a travelling wave, and erupt when a goal goes in. Confetti
// in the scoring team's colours lives here too.
'use strict';
window.AE = window.AE || {};

function standRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

AE.makeCrowd = function (rng) {
  const fans = [];
  const palette = ['#f4f6f8', '#ffd23f', '#38bdf8', '#fb923c', '#f472b6', '#a3e635',
    '#f87171', '#c4b5fd', '#5eead4', '#fde68a', '#93c5fd', '#fca5a5'];
  const bands = [
    { x: 66, y: 44, w: 1148, h: 30 },     // north stand
    { x: 66, y: 726, w: 1148, h: 30 },    // south stand
    { x: 26, y: 158, w: 38, h: 484 },     // west end, behind the goal
    { x: 1216, y: 158, w: 38, h: 484 },   // east end, behind the goal
  ];
  for (const b of bands) {
    for (let x = b.x + 5; x < b.x + b.w - 3; x += 11) {
      for (let y = b.y + 5; y < b.y + b.h - 3; y += 11) {
        fans.push({
          x: x + rng() * 4, y: y + rng() * 4,
          c: palette[Math.floor(rng() * palette.length)],
          phase: rng() * Math.PI * 2,
          row: rng(),
          r: 2.7 + rng() * 1.2,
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

AE.eruptCrowd = function (state, rng, team) {
  state.crowd.excitement = 1;
  const colors = team === 'ember'
    ? ['#fb923c', '#ef4444', '#ffffff', '#ffd23f', '#fca5a5']
    : ['#38bdf8', '#2563eb', '#ffffff', '#ffd23f', '#93c5fd'];
  for (let i = 0; i < 170; i++) {
    const fromNorth = rng() < 0.5;
    state.crowd.confetti.push({
      x: 90 + rng() * 1100, y: fromNorth ? 26 + rng() * 70 : 700 + rng() * 66,
      vx: (rng() - 0.5) * 90, vy: (fromNorth ? 1 : -1) * (26 + rng() * 85),
      spin: rng() * 6.28, spinV: (rng() - 0.5) * 9,
      life: 2.4 + rng() * 1.6,
      c: colors[Math.floor(rng() * colors.length)],
      s: 4 + rng() * 5,
    });
  }
};

function drawStandPanel(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#3b4a5e');
  g.addColorStop(0.55, '#26313f');
  g.addColorStop(1, '#18222e');
  ctx.fillStyle = g;
  standRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawBanner(ctx, x, y, w, text, from, to) {
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  ctx.fillStyle = g;
  standRect(ctx, x, y, w, 19, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x + 5, y + 2, w - 10, 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 10.5);
}

// The ad boards ring the pitch on the bowl's rim, so they are drawn
// after the ground itself: big gradient boards in full team colours.
AE.drawBoards = function (ctx) {
  drawBanner(ctx, 250, 79, 360, 'COME ON AZURE', '#1d4ed8', '#38bdf8');
  drawBanner(ctx, 690, 79, 330, 'UP THE EMBER', '#ea580c', '#f43f5e');
  drawBanner(ctx, 690, 703, 360, 'EMBER TILL FULL TIME', '#ea580c', '#f43f5e');
  drawBanner(ctx, 250, 703, 330, 'AZURE AWAY END', '#1d4ed8', '#38bdf8');
};

AE.drawCrowd = function (ctx, state) {
  const t = state.realTime;
  const ex = state.crowd.excitement;
  const amp = 1 + ex * 4.5;
  const speed = 2 + ex * 7;
  // The four stand shells.
  drawStandPanel(ctx, 48, 34, 1184, 66);
  drawStandPanel(ctx, 48, 700, 1184, 66);
  drawStandPanel(ctx, 12, 140, 62, 520);
  drawStandPanel(ctx, 1206, 140, 62, 520);
  // The fans: bright dots that bounce, and ride a travelling wave when
  // the ground is excited.
  for (const f of state.crowd.fans) {
    let bob = Math.abs(Math.sin(t * speed + f.phase)) * amp * (0.4 + f.row * 0.6);
    if (ex > 0.3) {
      bob += Math.max(0, Math.sin(t * 4.4 - f.x * 0.016 - f.y * 0.006)) * ex * 4.5;
    }
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(f.x, f.y - bob, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // LED fascia strips: a team-colour gradient glowing along the front
  // of each main stand, like a broadcast ad board.
  const led = ctx.createLinearGradient(48, 0, 1232, 0);
  led.addColorStop(0, '#2563eb');
  led.addColorStop(0.5, '#ffd23f');
  led.addColorStop(1, '#ea580c');
  ctx.fillStyle = led;
  ctx.fillRect(48, 96, 1184, 4);
  ctx.fillRect(48, 700, 1184, 4);
  // Confetti on top of everything in the stands.
  for (const c of state.crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.spin);
    ctx.fillStyle = c.c;
    ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2);
    ctx.restore();
  }
};
