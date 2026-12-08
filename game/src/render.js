// render.js — everything the judge sees: stands, pitch, players, the ball in
// flight, the scoreboard and clock, and the big moments as banners.
'use strict';
window.AE = window.AE || {};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function clockText(state) {
  const s = Math.floor(state.clock);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return mm + ':' + ss;
}

function drawPlayer(ctx, state, p) {
  const kit = AE.KITS[p.team];
  const shirt = p.role === 'GK' ? kit.gk : kit.shirt;
  const running = Math.abs(p.vx) + Math.abs(p.vy) > 12;
  const stride = running ? Math.sin(state.realTime * 14 + p.idx * 1.7 + (p.team === 'ember' ? 2 : 0)) * 5 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (p.role === 'GK' && p.dive > 0) {
    // Full stretch: body thrown sideways across the goal, gloves at the end.
    const dx = p.diveDx, dy = p.diveDy;
    const ex = p.x + dx * 10, ey = p.y + dy * 10;
    ctx.strokeStyle = kit.gk;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x - dx * 12, p.y - dy * 12);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.fillStyle = '#eec39a';
    ctx.beginPath();
    ctx.arc(p.x - dx * 13, p.y - dy * 13, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + dx * 7, ey + dy * 7, 5, 0, Math.PI * 2);
    ctx.arc(ex + dx * 3, ey + dy * 3 - 7, 4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Legs.
  ctx.strokeStyle = kit.shorts;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y + 4); ctx.lineTo(p.x + stride, p.y + 13);
  ctx.moveTo(p.x, p.y + 4); ctx.lineTo(p.x - stride, p.y + 13);
  ctx.stroke();
  if (p.celebrate > 0) {
    // Arms to the sky.
    ctx.strokeStyle = shirt;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x - 3, p.y - 2); ctx.lineTo(p.x - 11, p.y - 16);
    ctx.moveTo(p.x + 3, p.y - 2); ctx.lineTo(p.x + 11, p.y - 16);
    ctx.stroke();
  }
  // Body and head.
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kit.shorts;
  ctx.fillRect(p.x - 12, p.y + 3, 24, 6);
  ctx.fillStyle = '#eec39a';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 3, 6, 0, Math.PI * 2);
  ctx.fill();
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(p.face) * 15, p.y + Math.sin(p.face) * 15);
  ctx.stroke();
  if (state.human === p && state.phase === 'play') {
    const bob = Math.sin(state.realTime * 6) * 3;
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - 30 + bob);
    ctx.lineTo(p.x + 6, p.y - 30 + bob);
    ctx.lineTo(p.x, p.y - 22 + bob);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBall(ctx, state) {
  const b = state.ball;
  const lift = b.z * 0.55;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 6, 8 + b.z * 0.05, 3.5 + b.z * 0.02, 0, 0, Math.PI * 2);
  ctx.fill();
  const r = AE.BALL_R * (1 + b.z * 0.004);
  ctx.fillStyle = '#f7f7f2';
  ctx.beginPath();
  ctx.arc(b.x, b.y - lift, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22252a';
  const spots = [[0, 0], [-4.4, -3.4], [4.4, -3.4], [-3.6, 4.2], [3.6, 4.2]];
  for (const [sx, sy] of spots) {
    ctx.beginPath();
    ctx.arc(b.x + sx * (r / AE.BALL_R), (b.y - lift) + sy * (r / AE.BALL_R), r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHud(ctx, state) {
  // Scoreboard, top centre: teams, score, half and clock.
  ctx.fillStyle = 'rgba(10,14,18,0.88)';
  roundRect(ctx, 415, 6, 450, 34, 8);
  ctx.fill();
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7db4f0';
  ctx.fillText('AZURE', 492, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(state.score.azure + ' — ' + state.score.ember, 640, 24);
  ctx.fillStyle = '#f0935c';
  ctx.fillText('EMBER', 788, 24);
  // The clock sits in its own pill under the board, small and clear.
  ctx.fillStyle = 'rgba(10,14,18,0.75)';
  roundRect(ctx, 583, 42, 114, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#e8eef4';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText((state.half === 1 ? '1ST HALF' : '2ND HALF') + ' ' + clockText(state), 640, 54);
  // The human's stamina, top right of the board.
  if (state.human) {
    ctx.fillStyle = 'rgba(10,14,18,0.75)';
    roundRect(ctx, 1064, 8, 150, 16, 5);
    ctx.fill();
    ctx.fillStyle = state.human.stamina > 0.35 ? '#7dc95d' : '#e4572e';
    roundRect(ctx, 1067, 11, 144 * state.human.stamina, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#e8eef4';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STAMINA', 1067, 33);
  }
  // Controls hint along the bottom.
  ctx.fillStyle = 'rgba(232,238,244,0.66)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Move WASD / arrows · Sprint Shift · Pass J or click · Shoot K or Space', 640, 782);
}

function banner(ctx, title, sub, accent) {
  ctx.fillStyle = 'rgba(8,12,16,0.55)';
  ctx.fillRect(0, 300, 1280, 200);
  ctx.fillStyle = accent;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 640, 382);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(sub, 640, 452);
  }
}

AE.drawGame = function (ctx, state) {
  ctx.fillStyle = '#1a222b';
  ctx.fillRect(0, 0, 1280, 800);
  AE.drawCrowd(ctx, state);
  AE.drawPitch(ctx);
  const everyone = [...state.teams.azure, ...state.teams.ember]
    .sort((a, b) => a.y - b.y);
  for (const p of everyone) drawPlayer(ctx, state, p);
  drawBall(ctx, state);
  drawHud(ctx, state);

  if (state.phase === 'goal') {
    banner(ctx, 'GOAL!', state.lastScorer === 'azure' ? 'Azure scores!' : 'Ember scores!', '#ffd23f');
  } else if (state.phase === 'halftime') {
    banner(ctx, 'HALF TIME', 'Azure ' + state.score.azure + ' — ' + state.score.ember + ' Ember', '#ffffff');
  } else if (state.phase === 'fulltime') {
    const s = state.score;
    const verdict = s.azure > s.ember ? 'Azure win the match!' : (s.ember > s.azure ? 'Ember win the match!' : 'Honours even.');
    banner(ctx, 'FULL TIME', 'Azure ' + s.azure + ' — ' + s.ember + ' Ember · ' + verdict, '#ffffff');
  } else if (state.phase === 'title') {
    ctx.fillStyle = 'rgba(8,12,16,0.72)';
    ctx.fillRect(0, 0, 1280, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7db4f0';
    ctx.font = 'bold 76px system-ui, sans-serif';
    ctx.fillText('AZURE', 470, 268);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('vs', 640, 272);
    ctx.fillStyle = '#f0935c';
    ctx.font = 'bold 76px system-ui, sans-serif';
    ctx.fillText('EMBER', 812, 268);
    ctx.fillStyle = '#e8eef4';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Five-a-side. Two halves. First to brag.', 640, 348);
    ctx.fillText('You play Azure: WASD / arrows to move, Shift to sprint,', 640, 428);
    ctx.fillText('J or click to pass, K or Space to shoot.', 640, 460);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Click or press Enter to kick off', 640, 540);
  }
};
