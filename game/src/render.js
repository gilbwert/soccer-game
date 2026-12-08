// render.js — everything the judge sees, in a modern broadcast language:
// a floodlit stadium bowl, glassy graphics with team-colour chips, clean
// geometric players with shirt numbers, and big gradient moments.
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

function glassPanel(ctx, x, y, w, h, r) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(16,24,34,0.92)');
  g.addColorStop(1, 'rgba(10,15,22,0.84)');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function clockText(state) {
  const s = Math.floor(state.clock);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return mm + ':' + ss;
}

const TEAM_STYLE = {
  azure: { name: 'AZURE', main: '#2f7fe0', from: '#2563eb', to: '#38bdf8', soft: 'rgba(56,189,248,' },
  ember: { name: 'EMBER', main: '#e4572e', from: '#ea580c', to: '#f43f5e', soft: 'rgba(249,115,22,' },
};

function drawPlayer(ctx, state, p) {
  const kit = AE.KITS[p.team];
  const style = TEAM_STYLE[p.team];
  const shirt = p.role === 'GK' ? kit.gk : kit.shirt;
  const speed = Math.abs(p.vx) + Math.abs(p.vy);
  const running = speed > 12;
  const phase = state.realTime * 14 + p.idx * 1.7 + (p.team === 'ember' ? 2 : 0);
  const stride = running ? Math.sin(phase) * 5 : 0;
  const bob = running ? Math.abs(Math.sin(phase)) * 1.7 : 0;
  const y = p.y - bob;
  // Soft drop shadow on the grass.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 13, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball carrier glows in his team's colour.
  if (state.ball.owner === p && state.phase === 'play') {
    const pulse = 19 + Math.sin(state.realTime * 5) * 1.6;
    ctx.fillStyle = style.soft + '0.16)';
    ctx.beginPath();
    ctx.arc(p.x, p.y + 2, pulse + 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = style.soft + '0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 2, pulse, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (p.celebrate > 0) {
    ctx.strokeStyle = 'rgba(255,210,63,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 2, 21 + Math.sin(state.realTime * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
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
  // Legs, swinging with the run.
  ctx.strokeStyle = kit.socks;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x, y + 4); ctx.lineTo(p.x + stride, p.y + 13);
  ctx.moveTo(p.x, y + 4); ctx.lineTo(p.x - stride, p.y + 13);
  ctx.stroke();
  if (p.celebrate > 0) {
    // Arms to the sky.
    ctx.strokeStyle = shirt;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x - 3, y - 2); ctx.lineTo(p.x - 11, y - 16);
    ctx.moveTo(p.x + 3, y - 2); ctx.lineTo(p.x + 11, y - 16);
    ctx.stroke();
  }
  // Body: a clean disc lit from above, ringed by the shorts colour, with
  // the shirt number carried on the back.
  const bg = ctx.createRadialGradient(p.x - 4, y - 5, 2, p.x, y, 14);
  bg.addColorStop(0, shirt);
  bg.addColorStop(1, shirt);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(p.x, y, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath();
  ctx.ellipse(p.x - 4, y - 6, 6, 3.6, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = kit.shorts;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, y, 12.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = p.role === 'GK' && p.team === 'azure' ? '#17301f' : '#ffffff';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(AE.KIT_NUMBERS[p.idx]), p.x, y + 0.5);
  // Head, tipped toward the way he faces.
  ctx.fillStyle = '#eec39a';
  ctx.beginPath();
  ctx.arc(p.x + Math.cos(p.face) * 8.5, y + Math.sin(p.face) * 8.5, 3.6, 0, Math.PI * 2);
  ctx.fill();
  if (state.human === p && state.phase === 'play') {
    const mbob = Math.sin(state.realTime * 6) * 3;
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 2, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - 31 + mbob);
    ctx.lineTo(p.x + 6, p.y - 31 + mbob);
    ctx.lineTo(p.x, p.y - 23 + mbob);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBall(ctx, state) {
  const b = state.ball;
  // The streak a struck ball leaves behind it.
  const n = b.trail.length;
  for (let i = 0; i < n; i++) {
    const pt = b.trail[i];
    const f = (i + 1) / n;
    ctx.fillStyle = 'rgba(255,255,255,' + (f * 0.30).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, AE.BALL_R * (0.35 + 0.6 * f), 0, Math.PI * 2);
    ctx.fill();
  }
  const lift = b.z * 0.55;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 6, 8 + b.z * 0.05, 3.5 + b.z * 0.02, 0, 0, Math.PI * 2);
  ctx.fill();
  const r = AE.BALL_R * (1 + b.z * 0.004);
  const bg = ctx.createRadialGradient(b.x - r * 0.35, (b.y - lift) - r * 0.35, r * 0.2, b.x, b.y - lift, r * 1.15);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(1, '#d9dde2');
  ctx.fillStyle = bg;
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

function teamChip(ctx, x, y, w, team) {
  const st = TEAM_STYLE[team];
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, st.from);
  g.addColorStop(1, st.to);
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(st.name, x + w / 2, y + 15);
}

function drawHud(ctx, state) {
  // The broadcast bar: glassy, with team-colour chips and a big score.
  glassPanel(ctx, 340, 8, 600, 46, 13);
  teamChip(ctx, 354, 17, 92, 'azure');
  teamChip(ctx, 834, 17, 92, 'ember');
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.score.azure + '  —  ' + state.score.ember, 640, 32);
  // Clock and half in their own pill beneath the bar.
  glassPanel(ctx, 538, 60, 204, 25, 12);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(560, 72.5, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8eef4';
  ctx.font = '700 13.5px system-ui, sans-serif';
  ctx.fillText((state.half === 1 ? '1ST HALF' : '2ND HALF') + '  ·  ' + clockText(state), 648, 73.5);
  // The cup badge, top left.
  glassPanel(ctx, 14, 10, 200, 34, 10);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(31, 27, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8eef4';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FIVE-A-SIDE CUP', 44, 28);
  // The human's stamina, a slim modern bar top right.
  if (state.human) {
    glassPanel(ctx, 1046, 10, 220, 34, 10);
    ctx.fillStyle = 'rgba(232,238,244,0.75)';
    ctx.font = '800 9px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STAMINA', 1058, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, 1058, 26, 196, 8, 4);
    ctx.fill();
    const w = Math.max(0, 196 * state.human.stamina);
    if (w > 1) {
      const g = ctx.createLinearGradient(1058, 0, 1254, 0);
      if (state.human.stamina > 0.35) { g.addColorStop(0, '#22c55e'); g.addColorStop(1, '#a3e635'); }
      else { g.addColorStop(0, '#ef4444'); g.addColorStop(1, '#f97316'); }
      ctx.fillStyle = g;
      roundRect(ctx, 1058, 26, w, 8, 4);
      ctx.fill();
    }
  }
  // Controls hint along the bottom.
  ctx.fillStyle = 'rgba(232,238,244,0.60)';
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / Arrows — Move  ·  Shift — Sprint  ·  J / Click — Pass  ·  K / Space — Shoot', 640, 786);
}

function banner(ctx, title, sub, accent) {
  const band = ctx.createLinearGradient(0, 288, 0, 512);
  band.addColorStop(0, 'rgba(5,8,12,0)');
  band.addColorStop(0.5, 'rgba(5,8,12,0.60)');
  band.addColorStop(1, 'rgba(5,8,12,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 288, 1280, 224);
  const tg = ctx.createLinearGradient(0, 336, 0, 424);
  tg.addColorStop(0, '#ffffff');
  tg.addColorStop(1, accent);
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 26;
  ctx.fillStyle = tg;
  ctx.font = '900 88px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 640, 384);
  ctx.restore();
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 25px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sub, 640, 452);
  }
}

function drawTitle(ctx, state) {
  const shade = ctx.createLinearGradient(0, 0, 0, 800);
  shade.addColorStop(0, 'rgba(5,9,15,0.86)');
  shade.addColorStop(1, 'rgba(5,9,15,0.95)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1280, 800);
  const glowA = ctx.createRadialGradient(430, 300, 40, 430, 300, 430);
  glowA.addColorStop(0, 'rgba(37,99,235,0.30)');
  glowA.addColorStop(1, 'rgba(37,99,235,0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, 1280, 800);
  const glowE = ctx.createRadialGradient(850, 300, 40, 850, 300, 430);
  glowE.addColorStop(0, 'rgba(234,88,12,0.30)');
  glowE.addColorStop(1, 'rgba(234,88,12,0)');
  ctx.fillStyle = glowE;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // A big match ball as the cover mark.
  ctx.save();
  ctx.shadowColor = 'rgba(255,255,255,0.35)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#f7f7f2';
  ctx.beginPath();
  ctx.arc(640, 148, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#22252a';
  const spots = [[0, 0], [-16, -12], [16, -12], [-13, 15], [13, 15], [0, -20], [0, 21]];
  for (const [sx, sy] of spots) {
    ctx.beginPath();
    ctx.arc(640 + sx, 148 + sy, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // The wordmark: two gradient team names around a gold VS badge.
  const ga = ctx.createLinearGradient(0, 238, 0, 322);
  ga.addColorStop(0, '#bae6fd');
  ga.addColorStop(1, '#2563eb');
  ctx.fillStyle = ga;
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText('AZURE', 446, 282);
  const ge = ctx.createLinearGradient(0, 238, 0, 322);
  ge.addColorStop(0, '#fed7aa');
  ge.addColorStop(1, '#ea580c');
  ctx.fillStyle = ge;
  ctx.fillText('EMBER', 834, 282);
  const badge = ctx.createLinearGradient(0, 256, 0, 308);
  badge.addColorStop(0, '#fde68a');
  badge.addColorStop(1, '#f59e0b');
  ctx.fillStyle = badge;
  ctx.beginPath();
  ctx.arc(640, 282, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#231a00';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText('VS', 640, 283);
  ctx.fillStyle = '#e8eef4';
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillText('Five-a-side. Two halves. First to brag.', 640, 356);
  // The controls, on one glass card.
  glassPanel(ctx, 360, 404, 560, 72, 14);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 16.5px system-ui, sans-serif';
  ctx.fillText('You play Azure — WASD / arrows to move, Shift to sprint,', 640, 428);
  ctx.fillText('J or click to pass, K or Space to shoot.', 640, 454);
  // The kick-off button, gently pulsing.
  const pulse = 0.88 + Math.sin(state.realTime * 3.2) * 0.12;
  ctx.save();
  ctx.globalAlpha = pulse;
  const btn = ctx.createLinearGradient(0, 516, 0, 566);
  btn.addColorStop(0, '#fde68a');
  btn.addColorStop(1, '#f59e0b');
  ctx.fillStyle = btn;
  roundRect(ctx, 472, 516, 336, 50, 25);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#231a00';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO KICK OFF', 640, 542);
}

AE.drawGame = function (ctx, state) {
  // Deep stadium night behind everything.
  const bg = ctx.createLinearGradient(0, 0, 0, 800);
  bg.addColorStop(0, '#0c1420');
  bg.addColorStop(1, '#05080d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 800);
  // Floodlight bloom washing in from the corners.
  for (const [fx, fy] of [[120, 40], [1160, 40], [120, 760], [1160, 760]]) {
    const fg = ctx.createRadialGradient(fx, fy, 10, fx, fy, 380);
    fg.addColorStop(0, 'rgba(255,246,205,0.13)');
    fg.addColorStop(1, 'rgba(255,246,205,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, 1280, 800);
  }
  AE.drawCrowd(ctx, state);
  AE.drawPitch(ctx, state);
  AE.drawBoards(ctx);
  const everyone = [...state.teams.azure, ...state.teams.ember]
    .sort((a, b) => a.y - b.y);
  for (const p of everyone) drawPlayer(ctx, state, p);
  drawBall(ctx, state);
  // The ground falls off at the edges of the frame.
  const vg = ctx.createRadialGradient(640, 400, 480, 640, 400, 920);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.30)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 1280, 800);
  // A goal lights the whole ground up for a moment.
  if (state.goalFlash > 0) {
    const fl = ctx.createRadialGradient(state.ball.x, state.ball.y, 20, state.ball.x, state.ball.y, 430);
    fl.addColorStop(0, 'rgba(255,240,190,' + (state.goalFlash * 0.32).toFixed(3) + ')');
    fl.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = fl;
    ctx.fillRect(0, 0, 1280, 800);
  }
  drawHud(ctx, state);

  if (state.phase === 'goal') {
    banner(ctx, 'GOAL!', state.lastScorer === 'azure' ? 'Azure scores!' : 'Ember scores!', '#ffd23f');
  } else if (state.phase === 'halftime') {
    banner(ctx, 'HALF TIME', 'Azure ' + state.score.azure + ' — ' + state.score.ember + ' Ember', '#7dd3fc');
  } else if (state.phase === 'fulltime') {
    const s = state.score;
    const verdict = s.azure > s.ember ? 'Azure wins the match!' : (s.ember > s.azure ? 'Ember wins the match!' : 'Honours even.');
    banner(ctx, 'FULL TIME', 'Azure ' + s.azure + ' — ' + s.ember + ' Ember · ' + verdict, '#7dd3fc');
  } else if (state.phase === 'title') {
    drawTitle(ctx, state);
  }
};
