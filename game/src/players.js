// players.js — the ten footballers: formations, stamina, the AI that shapes
// a move (support runs, pressing, goalkeeping) and the human's boots.
'use strict';
window.AE = window.AE || {};

AE.KITS = {
  azure: { shirt: '#2f7fe0', shorts: '#123a6b', socks: '#2f7fe0', gk: '#ffd23f' },
  ember: { shirt: '#e4572e', shorts: '#571f0e', socks: '#e4572e', gk: '#9b5de5' },
};

// Shirt numbers by formation index: keeper 1, defenders 2 and 3, the
// midfielder 8, the striker 9 — the classic five-a-side set.
AE.KIT_NUMBERS = [1, 2, 3, 8, 9];

// Formation spots as fractions of the pitch, for a team attacking +x.
AE.FORMATION = [
  { role: 'GK', fx: 0.035, fy: 0.50 },
  { role: 'DEF', fx: 0.22, fy: 0.28 },
  { role: 'DEF', fx: 0.22, fy: 0.72 },
  { role: 'MID', fx: 0.46, fy: 0.50 },
  { role: 'FWD', fx: 0.66, fy: 0.50 },
];

AE.homeSpot = function (state, team, spot) {
  const P = AE.PITCH;
  const dir = state.dirs[team];
  const fx = dir > 0 ? spot.fx : 1 - spot.fx;
  return { x: P.x + fx * P.w, y: P.y + spot.fy * P.h };
};

AE.makeTeam = function (state, team) {
  return AE.FORMATION.map((spot, i) => {
    const home = AE.homeSpot(state, team, spot);
    return {
      team, role: spot.role, idx: i, spot,
      x: home.x, y: home.y, vx: 0, vy: 0, home,
      face: team === 'azure' ? 0 : Math.PI,
      stamina: 1, kickCd: 0, tackleCd: 0, holdT: 0, celebrate: 0,
      dive: 0, diveDx: 0, diveDy: 0,
    };
  });
};

AE.refreshHomes = function (state) {
  for (const team of ['azure', 'ember']) {
    for (const p of state.teams[team]) p.home = AE.homeSpot(state, team, p.spot);
  }
};

AE.resetFormation = function (state) {
  AE.refreshHomes(state);
  for (const team of ['azure', 'ember']) {
    for (const p of state.teams[team]) {
      p.x = p.home.x; p.y = p.home.y;
      p.vx = 0; p.vy = 0;
      p.face = state.dirs[team] > 0 ? 0 : Math.PI;
      p.stamina = Math.min(1, p.stamina + 0.4);
      p.celebrate = 0; p.holdT = 0; p.dive = 0;
    }
  }
};

function baseSpeed(p) {
  const role = { GK: 150, DEF: 168, MID: 178, FWD: 188 }[p.role];
  return role * (0.74 + 0.26 * p.stamina);
}

function movePlayer(state, p, tx, ty, speed, dt) {
  AE.steer(p, tx, ty, speed, dt);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (Math.abs(p.vx) + Math.abs(p.vy) > 4) p.face = Math.atan2(p.vy, p.vx);
  const P = AE.PITCH;
  p.x = AE.clamp(p.x, P.x - 30, P.x + P.w + 30);
  p.y = AE.clamp(p.y, P.y - 26, P.y + P.h + 26);
  const sprinting = Math.sqrt(p.vx * p.vx + p.vy * p.vy) > baseSpeed(p) + 24;
  p.stamina = AE.clamp(p.stamina + (sprinting ? -0.16 * dt : 0.055 * dt), 0.15, 1);
}

// The teammate a carrier should find: ahead, open, and toward the aim.
AE.bestPassTarget = function (state, from, aimAngle) {
  const dir = state.dirs[from.team];
  let best = null, bestScore = -Infinity;
  for (const p of state.teams[from.team]) {
    if (p === from || p.role === 'GK') continue;
    const d = AE.dist(from.x, from.y, p.x, p.y);
    if (d < 26 || d > 430) continue;
    const a = AE.angleTo(from.x, from.y, p.x, p.y);
    let align = Math.cos(a - aimAngle);
    if (aimAngle === null || aimAngle === undefined) {
      align = ((p.x - from.x) * dir) / Math.max(d, 1) * 0.5 + 0.5;
    }
    const opp = AE.nearestOpponent(state, p, 60);
    const openness = opp ? AE.dist(p.x, p.y, opp.x, opp.y) / 60 : 1;
    let score = align * 1.6 + openness * 0.9 - d / 480;
    if (state.ball.lastFrom === p) score -= 1.5; // never the instant return ball
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
};

function carrierBrain(state, p, dt) {
  const rng = state.rng;
  const dir = state.dirs[p.team];
  const goal = AE.goalCenter(dir);
  const dGoal = AE.dist(p.x, p.y, goal.x, goal.y);
  const presser = AE.nearestOpponent(state, p, 66);
  p.kickCd -= dt;
  if (p.role === 'GK') {
    p.holdT += dt;
    if (p.holdT > 0.8) { p.holdT = 0; AE.puntBall(state, p, rng); }
    return;
  }
  if (p.kickCd <= 0) {
    if (dGoal < 295 && Math.abs(p.y - goal.y) < 190) {
      AE.shootBall(state, p, rng);
      return;
    }
    if (presser || dGoal > 560 || rng() < 0.012) {
      const target = AE.bestPassTarget(state, p, Math.atan2(goal.y - p.y, goal.x - p.x));
      if (target && (presser || AE.dist(p.x, p.y, target.x, target.y) > 90)) {
        AE.passBall(state, p, target);
        return;
      }
    }
  }
  // Dribble: at the goal, veering away from the nearest marker.
  let tx = goal.x, ty = goal.y + Math.sin(state.realTime * 0.7 + p.idx * 2.1) * 60;
  if (presser) {
    const away = AE.angleTo(presser.x, presser.y, p.x, p.y);
    tx = p.x + Math.cos(away) * 60 + dir * 70;
    ty = p.y + Math.sin(away) * 60;
  }
  const hurry = presser && AE.dist(p.x, p.y, presser.x, presser.y) < 44;
  movePlayer(state, p, tx, ty, baseSpeed(p) * (hurry ? 1.36 : 1.06), dt);
}

function chaserBrain(state, p, dt) {
  // Press the carrier, or step into the lane of a pass meant for the other side.
  const b = state.ball;
  let tx = b.x, ty = b.y;
  if (!b.owner && b.intent && b.intent.team !== p.team) {
    tx = (b.x + b.intent.x) / 2; ty = (b.y + b.intent.y) / 2;
  }
  movePlayer(state, p, tx, ty, baseSpeed(p) * 1.13, dt);
  // The tackle itself: close enough, off cooldown, a lunge that can poke
  // free. A challenge from behind the carrier's shoulder rarely wins it —
  // that is what lets a dribble survive long enough to become an attack.
  const carrier = b.owner;
  p.tackleCd -= dt;
  if (carrier && carrier.team !== p.team && p.tackleCd <= 0 &&
      AE.dist(p.x, p.y, carrier.x, carrier.y) < 21) {
    p.tackleCd = 1.25;
    const behind = Math.cos(carrier.face) * (p.x - carrier.x) + Math.sin(carrier.face) * (p.y - carrier.y) < -4;
    if (state.rng() < (behind ? 0.26 : 0.5)) {
      const a = state.rng() * Math.PI * 2;
      AE.looseBall(state, Math.cos(a) * 130, Math.sin(a) * 130);
      state.ball.lastTouch = p.team;
    }
  }
}

// A shot on its way: loose, fast, no pass intended, and its line extended
// crosses this keeper's goal near the mouth. Returns where it will cross.
function incomingShot(state, p) {
  const b = state.ball;
  if (b.owner || b.intent) return null;
  const P = AE.PITCH;
  const gx = state.dirs[p.team] > 0 ? P.x : P.x + P.w;
  const toward = gx === P.x ? b.vx < -240 : b.vx > 240;
  if (!toward || Math.abs(b.x - gx) > 215) return null;
  const t = (gx - b.x) / b.vx;
  if (t < 0) return null;
  const yAt = b.y + b.vy * t;
  if (Math.abs(yAt - AE.CENTER.y) > P.goalW / 2 + 36) return null;
  return { gx, yAt };
}

function shapeBrain(state, p, dt) {
  // Off the ball and not pressing: hold a shape shifted toward the ball,
  // goal-side when defending, spread wide when our team has it.
  const b = state.ball;
  const P = AE.PITCH;
  const shift = (b.x - AE.CENTER.x) / P.w;
  let tx = p.home.x + shift * 120;
  let ty = p.home.y + (b.y - AE.CENTER.y) * 0.18;
  if (b.owner && b.owner.team === p.team && p.role !== 'GK') {
    tx += state.dirs[p.team] * 46; // offer a forward option
  }
  if (p.role === 'GK') {
    const gx = state.dirs[p.team] > 0 ? P.x : P.x + P.w;
    tx = gx + state.dirs[p.team] * 16;
    ty = AE.clamp(b.y, AE.CENTER.y - 62, AE.CENTER.y + 62);
    // A shot is coming: dive across the line toward where it will cross.
    const shot = incomingShot(state, p);
    if (shot) {
      ty = AE.clamp(shot.yAt, AE.CENTER.y - P.goalW / 2 - 12, AE.CENTER.y + P.goalW / 2 + 12);
      if (Math.abs(ty - p.y) > 5) {
        p.dive = Math.max(p.dive, 0.38);
        p.diveDx = 0; p.diveDy = ty > p.y ? 1 : -1;
      }
      movePlayer(state, p, tx, ty, baseSpeed(p) * 1.95, dt);
      return;
    }
    // Sweep up a ball rolling free toward our goal.
    if (!b.owner && Math.abs(b.x - gx) < 90 && Math.abs(b.y - AE.CENTER.y) < 120) {
      tx = b.x; ty = b.y;
    }
  }
  movePlayer(state, p, tx, ty, baseSpeed(p) * 0.92, dt);
}

AE.updatePlayers = function (state, dt) {
  const b = state.ball;
  for (const team of ['azure', 'ember']) {
    const players = state.teams[team];
    // Who presses: the two nearest outfielders to the ball.
    const sorted = players
      .filter((p) => p.role !== 'GK')
      .sort((m, n) => AE.dist(m.x, m.y, b.x, b.y) - AE.dist(n.x, n.y, b.x, b.y));
    const pressers = new Set();
    if (!b.owner || b.owner.team !== team) {
      pressers.add(sorted[0]);
      // A second presser joins only once the carrier has crossed halfway —
      // deep in their own half a team gets room to build an attack.
      const deep = b.owner && (b.x - AE.CENTER.x) * state.dirs[b.owner.team] < -60;
      if (!deep) pressers.add(sorted[1]);
    }
    for (const p of players) {
      p.kickCd -= dt; p.tackleCd -= dt;
      if (p.dive > 0) p.dive -= dt;
      if (p.celebrate > 0) { p.celebrate -= dt; p.vx = 0; p.vy = 0; continue; }
      if (state.human === p && state.phase === 'play') continue; // input drives them
      if (state.phase === 'setpiece' && state.setpiece && state.setpiece.taker === p && b.owner !== p) {
        // The restart is this player's to take: go and fetch the ball first.
        // (Without this a throw-in or corner waits forever — nobody comes.)
        if (AE.dist(p.x, p.y, b.x, b.y) < 18) {
          AE.givePossession(state, p);
          p.vx = 0; p.vy = 0;
        } else {
          movePlayer(state, p, b.x, b.y, baseSpeed(p) * 1.18, dt);
        }
        continue;
      }
      if (b.owner === p) {
        // Off live play (a set piece is being set up) the taker just waits
        // with the ball; the match restarts it. In play, the carrier brain.
        if (state.phase !== 'play') { p.vx = 0; p.vy = 0; p.face = state.dirs[p.team] > 0 ? 0 : Math.PI; continue; }
        carrierBrain(state, p, dt);
        continue;
      }
      if (b.intent === p && state.phase === 'play') {
        movePlayer(state, p, b.x, b.y, baseSpeed(p) * 1.12, dt);
        continue;
      }
      if (state.phase === 'play' && pressers.has(p)) { chaserBrain(state, p, dt); continue; }
      shapeBrain(state, p, dt);
    }
  }
};

// The human's boots: arrows/WASD to run, Shift to sprint, J/click to pass,
// K/Space to shoot. Aim is the mouse when it has moved, else the run.
AE.applyControl = function (state, p, dt) {
  const input = state.input;
  let mx = 0, my = 0;
  if (input.keys.has('arrowleft') || input.keys.has('a')) mx -= 1;
  if (input.keys.has('arrowright') || input.keys.has('d')) mx += 1;
  if (input.keys.has('arrowup') || input.keys.has('w')) my -= 1;
  if (input.keys.has('arrowdown') || input.keys.has('s')) my += 1;
  const sprint = (input.keys.has('shift') || input.keys.has('l')) && p.stamina > 0.2;
  const mag = Math.sqrt(mx * mx + my * my);
  if (mag > 0) {
    const sp = baseSpeed(p) * (sprint ? 1.34 : 1.05);
    p.vx = (mx / mag) * sp; p.vy = (my / mag) * sp;
    p.face = Math.atan2(my, mx);
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.stamina = AE.clamp(p.stamina + (sprint ? -0.17 * dt : 0.05 * dt), 0.15, 1);
  } else {
    p.vx = 0; p.vy = 0;
    p.stamina = AE.clamp(p.stamina + 0.05 * dt, 0.15, 1);
  }
  const P = AE.PITCH;
  p.x = AE.clamp(p.x, P.x - 30, P.x + P.w + 30);
  p.y = AE.clamp(p.y, P.y - 26, P.y + P.h + 26);

  if (state.ball.owner !== p) return;
  p.kickCd -= dt;
  const aim = input.mouse.inside
    ? AE.angleTo(p.x, p.y, input.mouse.x, input.mouse.y)
    : p.face;
  if ((input.passPressed || input.mouse.clicked) && p.kickCd <= 0) {
    const target = AE.bestPassTarget(state, p, aim);
    if (target) AE.passBall(state, p, target);
    input.mouse.clicked = false;
  }
  if (input.shootPressed && p.kickCd <= 0) {
    AE.shootBall(state, p, state.rng);
  }
};
