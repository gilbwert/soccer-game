// ball.js — the ball: physics (roll, friction, flight), possession, and the
// three ways a boot meets it: dribble touches, passes and shots.
'use strict';
window.AE = window.AE || {};

AE.BALL_R = 7;

AE.makeBall = function () {
  return {
    x: AE.CENTER.x, y: AE.CENTER.y, vx: 0, vy: 0,
    z: 0, vz: 0, owner: null, lastTouch: null, claimCd: 0, intent: null,
    lastFrom: null, trail: [],
  };
};

AE.ballSpeed = function (b) { return Math.sqrt(b.vx * b.vx + b.vy * b.vy); };

AE.givePossession = function (state, player) {
  const b = state.ball;
  b.owner = player;
  b.lastTouch = player.team;
  b.intent = null;
  b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0;
  b.trail.length = 0;
};

AE.looseBall = function (state, vx, vy) {
  const b = state.ball;
  b.owner = null;
  b.intent = null;
  b.lastFrom = null;
  b.vx = vx; b.vy = vy;
  b.claimCd = 0.35;
};

// A pass: struck toward where the receiver is running to, firmly enough to
// get there through the grass.
AE.passBall = function (state, from, receiver) {
  const b = state.ball;
  const lead = 0.35;
  const tx = receiver.x + receiver.vx * lead;
  const ty = receiver.y + receiver.vy * lead;
  const d = Math.max(30, AE.dist(from.x, from.y, tx, ty));
  const power = AE.clamp(d * 2.4, 280, 640);
  const a = AE.angleTo(from.x, from.y, tx, ty);
  b.owner = null;
  b.intent = receiver;
  b.lastTouch = from.team;
  b.lastFrom = from;
  b.vx = Math.cos(a) * power;
  b.vy = Math.sin(a) * power;
  b.z = 0; b.vz = 0;
  b.claimCd = 0.22;
  from.kickCd = 0.35;
  AE.soundKick(0.4);
};

// A shot: at the far corner of the goal the shooter is attacking, with lift
// so it rises; hurried shots under pressure spray wider.
AE.shootBall = function (state, from, rng) {
  const b = state.ball;
  const dir = state.dirs[from.team];
  const goal = AE.goalCenter(dir);
  const d = AE.dist(from.x, from.y, goal.x, goal.y);
  const pressure = AE.nearestOpponent(state, from, 70) ? 1 : 0;
  const spread = (0.10 + (pressure ? 0.10 : 0)) * (0.5 + from.stamina * 0.5);
  const aimY = goal.y + (rng() * 2 - 1) * (AE.PITCH.goalW / 2 - 8) * (pressure ? 1.5 : 0.95);
  const a = AE.angleTo(from.x, from.y, goal.x, aimY) + (rng() * 2 - 1) * spread * 0.4;
  const power = AE.clamp(560 + (340 - Math.min(d, 340)) * 0.35, 520, 780);
  b.owner = null;
  b.intent = null;
  b.lastTouch = from.team;
  b.vx = Math.cos(a) * power;
  b.vy = Math.sin(a) * power;
  b.vz = 120 + rng() * 130;
  b.claimCd = 0.3;
  from.kickCd = 0.5;
  AE.soundKick(0.8);
};

// A long clearance or goal-kick distribution: high and upfield.
AE.puntBall = function (state, from, rng) {
  const b = state.ball;
  const dir = state.dirs[from.team];
  const a = (dir > 0 ? 0 : Math.PI) + (rng() * 2 - 1) * 0.5;
  b.owner = null;
  b.intent = null;
  b.lastTouch = from.team;
  b.vx = Math.cos(a) * 560;
  b.vy = Math.sin(a) * 560;
  b.vz = 300;
  b.claimCd = 0.4;
  from.kickCd = 0.6;
  AE.soundKick(0.7);
};

AE.nearestOpponent = function (state, player, maxD) {
  let best = null, bd = maxD;
  for (const p of state.teams[player.team === 'azure' ? 'ember' : 'azure']) {
    const d = AE.dist(player.x, player.y, p.x, p.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
};

AE.updateBall = function (state, dt) {
  const b = state.ball;
  b.claimCd = Math.max(0, b.claimCd - dt);
  if (b.owner) {
    // At the carrier's boot, a step ahead of their run — with a little
    // knock-and-chase bob while they are moving, so dribbling reads as touches.
    const o = b.owner;
    const moving = Math.abs(o.vx) + Math.abs(o.vy) > 30;
    const reach = 16 + (moving ? Math.sin(state.realTime * 11 + o.idx * 2.3) * 2.4 : 0);
    b.x = o.x + Math.cos(o.face) * reach;
    b.y = o.y + Math.sin(o.face) * reach;
    b.z = 0; b.vz = 0;
    b.trail.length = 0;
    return;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  // Motion trail: where the ball has just been, so a struck ball streaks.
  b.trail.push({ x: b.x, y: b.y - b.z * 0.55 });
  if (b.trail.length > 16) b.trail.shift();
  const drag = Math.exp(-1.15 * dt);
  b.vx *= drag; b.vy *= drag;
  if (b.z > 0 || b.vz > 0) {
    b.z += b.vz * dt;
    b.vz -= 620 * dt;
    if (b.z <= 0) { b.z = 0; b.vz = Math.abs(b.vz) > 90 ? -b.vz * 0.42 : 0; }
  }
  if (AE.ballSpeed(b) < 9) { b.vx = 0; b.vy = 0; }
  // A keeper's parry: a fast shot arriving at his goal can be turned away
  // if he has thrown himself across its path. Goals must be earned past him.
  if (!b.intent && b.z < 50 && AE.ballSpeed(b) > 170) {
    for (const team of ['azure', 'ember']) {
      const gk = state.teams[team][0];
      const gx = state.dirs[team] > 0 ? AE.PITCH.x : AE.PITCH.x + AE.PITCH.w;
      const toward = gx === AE.PITCH.x ? b.vx < 0 : b.vx > 0;
      if (!toward || Math.abs(b.x - gx) > 44) continue;
      if (AE.dist(gk.x, gk.y, b.x, b.y) < 24 && state.rng() < 0.5) {
        b.vx = -b.vx * 0.32;
        b.vy = b.vy * 0.35 + (b.y < AE.CENTER.y ? -150 : 150);
        b.vz = 140;
        b.claimCd = 0.45;
        b.lastTouch = team;
        gk.dive = 0.45;
        gk.diveDx = 0; gk.diveDy = b.y < gk.y ? -1 : 1;
        AE.soundKick(0.5);
        break;
      }
    }
  }
  // A free ball at someone's feet becomes theirs: the intended receiver of
  // a pass controls it while it is still firm; anyone else must wait for
  // it to slow down (which is also when a pass can be intercepted).
  if (b.claimCd <= 0 && b.z < 26) {
    const sp = AE.ballSpeed(b);
    let best = null, bd = 25;
    for (const team of ['azure', 'ember']) {
      for (const p of state.teams[team]) {
        const d = AE.dist(p.x, p.y, b.x, b.y);
        if (d < bd) { bd = d; best = p; }
      }
    }
    if (best) {
      let claim = false;
      if (b.intent && best === b.intent && sp < 370) {
        claim = true;
      } else if (sp < 150) {
        if (b.intent && b.intent.team !== best.team && sp > 60) {
          claim = true; // Interception: a defender steps into the pass lane.
        } else if (!b.intent || b.intent === best || sp < 60) {
          claim = true;
        }
      }
      if (claim) {
        AE.givePossession(state, best);
        // Controlling a firm pass takes a beat: no instant return ball,
        // which is what used to trap two players in a passing loop.
        if (sp > 150) best.kickCd = Math.max(best.kickCd, 0.5);
      }
    }
  }
};
