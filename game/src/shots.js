// shots.js — the four screenshot scenes. Each builds a match in a scripted
// moment with a seeded random source, so the maker's screenshots are real
// renders of the game that come out identical on every run.
'use strict';
window.AE = window.AE || {};

function stubInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, inside: false, clicked: false },
    passPressed: false, shootPressed: false, startPressed: false,
  };
}

function place(state, team, idx, x, y, face) {
  const p = state.teams[team][idx];
  p.x = x; p.y = y; p.vx = 0; p.vy = 0;
  if (face !== undefined) p.face = face;
  return p;
}

AE.shotScene = function (name, seed) {
  const state = AE.newMatch(seed);
  state.input = stubInput();
  const P = AE.PITCH;

  if (name === 'kickoff') {
    AE.startKickoff(state, 'azure');
    state.phase = 'play';
    return { state, steps: 3 };
  }

  if (name === 'attack') {
    state.phase = 'play';
    state.clock = 23 * 60 + 41;
    state.score.azure = 1;
    AE.resetFormation(state);
    // Azure's midfielder carries the ball inside Ember's box; the forward
    // is making the far-post run, Ember's line is back-pedalling, keeper set.
    // (The carrier is the human, so with no input he holds his ground and
    // the scene stays exactly as staged.)
    const carrier = place(state, 'azure', 3, 1010, 380, 0);
    AE.givePossession(state, carrier);
    place(state, 'azure', 4, 1105, 300, 0.4);
    place(state, 'azure', 1, 560, 280, 0);
    place(state, 'azure', 2, 560, 520, 0);
    place(state, 'azure', 0, 150, 400, 0);
    place(state, 'ember', 1, 1040, 330, Math.PI);
    place(state, 'ember', 2, 1060, 480, Math.PI);
    place(state, 'ember', 3, 900, 480, Math.PI);
    place(state, 'ember', 4, 760, 380, Math.PI);
    place(state, 'ember', 0, 1152, 400, Math.PI);
    return { state, steps: 16 };
  }

  if (name === 'goal') {
    state.clock = 31 * 60 + 7;
    state.score.azure = 2;
    AE.resetFormation(state);
    const b = state.ball;
    b.x = P.x + P.w + 14; b.y = 388; b.vx = 0; b.vy = 0; b.owner = null;
    const scorer = place(state, 'azure', 4, 1078, 382, 0);
    scorer.celebrate = 2.6;
    place(state, 'azure', 3, 986, 330, 0.3);
    place(state, 'azure', 1, 520, 300, 0);
    place(state, 'azure', 2, 500, 500, 0);
    place(state, 'ember', 1, 1006, 300, Math.PI);
    place(state, 'ember', 2, 1030, 470, Math.PI);
    place(state, 'ember', 0, 1146, 420, Math.PI);
    state.lastScorer = 'azure';
    AE.eruptCrowd(state, state.rng, 'azure');
    state.goalFlash = 0.85;
    state.netHit = { right: true, t: 0.18 };
    state.phase = 'goal';
    state.phaseT = 2.6;
    return { state, steps: 22 };
  }

  // fulltime
  state.half = 2;
  state.clock = AE.HALF_MATCH_SECONDS;
  state.score.azure = 2;
  state.score.ember = 1;
  AE.resetFormation(state);
  place(state, 'azure', 4, 700, 350, -0.5);
  place(state, 'azure', 3, 610, 430, 2.8);
  place(state, 'ember', 4, 560, 380, 0.6);
  place(state, 'ember', 3, 660, 300, 2.2);
  state.crowd.excitement = 0.55;
  state.phase = 'fulltime';
  return { state, steps: 3 };
};
