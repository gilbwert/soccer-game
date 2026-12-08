// match.js — the match itself: phases (title, kick-off, play, set pieces,
// goals, half-time, full-time), the clock, the score, and every restart.
'use strict';
window.AE = window.AE || {};

AE.HALF_MATCH_SECONDS = 2700;      // the clock shows 45:00 a half
AE.HALF_REAL_SECONDS = 75;          // over 75 real seconds
AE.CLOCK_RATE = AE.HALF_MATCH_SECONDS / AE.HALF_REAL_SECONDS;

AE.newMatch = function (seed) {
  const state = {
    rng: AE.makeRng(seed),
    realTime: 0,
    phase: 'title',
    phaseT: 0,
    half: 1,
    clock: 0,
    score: { azure: 0, ember: 0 },
    dirs: { azure: 1, ember: -1 },
    ball: AE.makeBall(),
    teams: {},
    crowd: null,
    human: null,
    humanSwitchCd: 0,
    setpiece: null,
    lastScorer: null,
    goalFlash: 0,
    netHit: null,
    firstKick: 'azure',
    startRequested: false,
    input: null,
  };
  state.teams.azure = AE.makeTeam(state, 'azure');
  state.teams.ember = AE.makeTeam(state, 'ember');
  state.crowd = AE.makeCrowd(state.rng);
  state.human = state.teams.azure[3];
  return state;
};

AE.startKickoff = function (state, team) {
  AE.resetFormation(state);
  const b = state.ball;
  b.x = AE.CENTER.x; b.y = AE.CENTER.y;
  b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0; b.intent = null;
  AE.givePossession(state, state.teams[team][3]); // the midfielder takes it
  state.phase = 'kickoff';
  state.phaseT = 1.15;
  state.setpiece = null;
};

function startSetpiece(state, type, team, x, y) {
  const b = state.ball;
  b.x = x; b.y = y; b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0;
  b.owner = null; b.intent = null; b.claimCd = 0;
  let taker = null, bd = Infinity;
  for (const p of state.teams[team]) {
    if (type === 'goalkick' && p.role !== 'GK') continue;
    if (type !== 'goalkick' && p.role === 'GK') continue;
    const d = AE.dist(p.x, p.y, x, y);
    if (d < bd) { bd = d; taker = p; }
  }
  if (type === 'goalkick') { AE.givePossession(state, taker); }
  state.setpiece = { type, team, taker, x, y, age: 0 };
  state.phase = 'setpiece';
  state.phaseT = 1.5;
}

function settlePlayers(state, dt) {
  // Between phases everyone drifts back toward their shape — except just
  // after a goal, when the scoring team piles in around the scorer.
  let scorer = null;
  if (state.phase === 'goal') {
    for (const team of ['azure', 'ember']) {
      for (const p of state.teams[team]) if (p.celebrate > 0) scorer = p;
    }
  }
  for (const team of ['azure', 'ember']) {
    for (const p of state.teams[team]) {
      if (p.celebrate > 0) { p.celebrate -= dt; p.vx = 0; p.vy = 0; continue; }
      let spot;
      if (scorer && p.team === scorer.team && p.role !== 'GK') {
        const a = p.idx * 2.4 + 0.6;
        spot = { x: scorer.x + Math.cos(a) * 38, y: scorer.y + Math.sin(a) * 38 };
      } else {
        spot = p.role === 'GK'
          ? { x: (state.dirs[team] > 0 ? AE.PITCH.x : AE.PITCH.x + AE.PITCH.w) + state.dirs[team] * 16, y: AE.CENTER.y }
          : p.home;
      }
      AE.steer(p, spot.x, spot.y, scorer && p.team === scorer.team ? 175 : 120, dt);
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }
}

function pickHuman(state) {
  const b = state.ball;
  if (b.owner && b.owner.team === 'azure') { state.human = b.owner; return; }
  let best = null, bd = Infinity;
  for (const p of state.teams.azure) {
    if (p.role === 'GK') continue;
    const d = AE.dist(p.x, p.y, b.x, b.y);
    if (d < bd) { bd = d; best = p; }
  }
  if (best && state.human !== best) {
    const cur = state.human;
    if (!cur || cur.team !== 'azure' || AE.dist(cur.x, cur.y, b.x, b.y) > bd + 130) {
      state.human = best;
    }
  }
}

function onGoal(state, scoringTeam) {
  state.score[scoringTeam] += 1;
  let scorer = null, bd = Infinity;
  for (const p of state.teams[scoringTeam]) {
    const d = AE.dist(p.x, p.y, state.ball.x, state.ball.y);
    if (d < bd) { bd = d; scorer = p; }
  }
  if (scorer) scorer.celebrate = 2.6;
  state.lastScorer = scoringTeam;
  AE.eruptCrowd(state, state.rng, scoringTeam);
  state.goalFlash = 1;
  state.netHit = { right: state.ball.x > AE.CENTER.x, t: 0 };
  AE.soundGoal();
  state.phase = 'goal';
  state.phaseT = 2.6;
}

function endHalf(state) {
  if (state.half === 1) {
    state.phase = 'halftime';
    state.phaseT = 3.4;
    AE.soundWhistle(2);
  } else {
    state.phase = 'fulltime';
    state.phaseT = 0;
    AE.soundWhistle(3);
  }
}

function checkBoundaries(state) {
  const P = AE.PITCH, b = state.ball;
  const inMouth = Math.abs(b.y - AE.CENTER.y) < P.goalW / 2;
  if (b.x > P.x + P.w + 4) {
    if (inMouth) { onGoal(state, state.dirs.azure === 1 ? 'azure' : 'ember'); return; }
    boundaryKick(state, 1);
    return;
  }
  if (b.x < P.x - 4) {
    if (inMouth) { onGoal(state, state.dirs.azure === -1 ? 'azure' : 'ember'); return; }
    boundaryKick(state, -1);
    return;
  }
  if (b.y < P.y - 2 || b.y > P.y + P.h + 2) {
    const other = b.lastTouch === 'azure' ? 'ember' : 'azure';
    startSetpiece(state, 'throw', other,
      AE.clamp(b.x, P.x + 12, P.x + P.w - 12), b.y < P.y ? P.y + 4 : P.y + P.h - 4);
  }
}

function boundaryKick(state, side) {
  // Ball over the goal line at `side` (+1 = right line), outside the mouth.
  const P = AE.PITCH, b = state.ball;
  const attacking = state.dirs.azure === side ? 'azure' : 'ember';
  const defending = attacking === 'azure' ? 'ember' : 'azure';
  const gx = side > 0 ? P.x + P.w : P.x;
  if (b.lastTouch === attacking) {
    // Attacker put it out: goal kick, defending keeper's ball.
    startSetpiece(state, 'goalkick', defending,
      gx - side * 46, AE.CENTER.y + (b.y > AE.CENTER.y ? 40 : -40));
  } else {
    // Defender put it out: corner to the attackers, nearest corner arc.
    startSetpiece(state, 'corner', attacking,
      gx - side * 10, b.y > AE.CENTER.y ? P.y + P.h - 10 : P.y + 10);
  }
}

AE.stepMatch = function (state, dt) {
  state.realTime += dt;
  AE.updateCrowd(state, dt);
  if (state.goalFlash > 0) state.goalFlash = Math.max(0, state.goalFlash - dt * 0.65);
  if (state.netHit) {
    state.netHit.t += dt;
    if (state.netHit.t > 1.1) state.netHit = null;
  }
  const b = state.ball;

  switch (state.phase) {
    case 'title': {
      settlePlayers(state, dt);
      if (state.startRequested) {
        state.startRequested = false;
        state.score.azure = 0; state.score.ember = 0;
        state.half = 1; state.clock = 0;
        state.dirs = { azure: 1, ember: -1 };
        AE.startKickoff(state, state.firstKick);
        AE.soundWhistle(1);
      }
      break;
    }
    case 'kickoff': {
      settlePlayers(state, dt);
      state.phaseT -= dt;
      if (state.phaseT <= 0) state.phase = 'play';
      break;
    }
    case 'play': {
      pickHuman(state);
      if (state.human) AE.applyControl(state, state.human, dt);
      AE.updatePlayers(state, dt);
      AE.updateBall(state, dt);
      if (state.phase === 'play') checkBoundaries(state);
      if (state.phase === 'play') {
        state.clock += dt * AE.CLOCK_RATE;
        if (state.clock >= AE.HALF_MATCH_SECONDS) { state.clock = AE.HALF_MATCH_SECONDS; endHalf(state); }
      }
      break;
    }
    case 'setpiece': {
      AE.updatePlayers(state, dt);
      AE.updateBall(state, dt);
      state.phaseT -= dt;
      const sp = state.setpiece;
      if (sp) sp.age += dt;
      if (sp && b.owner && b.owner.team === sp.team) {
        if (sp.type === 'goalkick') {
          state.phase = 'play'; state.setpiece = null; // keeper's brain distributes
        } else if (state.phaseT <= 0.4) {
          const aim = sp.type === 'corner'
            ? AE.angleTo(b.x, b.y, AE.CENTER.x, AE.CENTER.y)
            : AE.angleTo(b.x, b.y, AE.CENTER.x + state.dirs[sp.team] * 200, AE.CENTER.y);
          const target = AE.bestPassTarget(state, b.owner, aim);
          if (target) AE.passBall(state, b.owner, target);
          state.phase = 'play'; state.setpiece = null;
        }
      } else if (sp && sp.age > 6 && sp.taker) {
        AE.givePossession(state, sp.taker); // last resort: a restart is never left untaken
      } else if (sp && state.phaseT <= 0) {
        state.phaseT = 0.5; // taker still walking over
      }
      break;
    }
    case 'goal': {
      settlePlayers(state, dt);
      AE.updateBall(state, dt);
      state.phaseT -= dt;
      if (state.phaseT <= 0) {
        if (state.clock >= AE.HALF_MATCH_SECONDS) endHalf(state);
        else AE.startKickoff(state, state.lastScorer === 'azure' ? 'ember' : 'azure');
      }
      break;
    }
    case 'halftime': {
      settlePlayers(state, dt);
      state.phaseT -= dt;
      if (state.phaseT <= 0) {
        state.half = 2;
        state.clock = 0;
        state.dirs = { azure: -state.dirs.azure, ember: -state.dirs.ember };
        AE.startKickoff(state, state.firstKick === 'azure' ? 'ember' : 'azure');
        AE.soundWhistle(1);
      }
      break;
    }
    case 'fulltime': {
      settlePlayers(state, dt);
      if (state.startRequested) {
        state.startRequested = false;
        state.firstKick = state.firstKick === 'azure' ? 'ember' : 'azure';
        state.phase = 'title';
      }
      break;
    }
  }
  if (state.input) { state.input.passPressed = false; state.input.shootPressed = false; }
};
