// main.js — bootstrap. Two ways in: a live match (requestAnimationFrame, a
// fixed-step simulation) or a screenshot scene (?shot=<name>&seed=<n>),
// which steps a scripted moment a fixed number of times, draws it once and
// raises window.__shotReady for the maker's camera.
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const STEP = 1 / 120;

if (params.has('shot')) {
  const scene = AE.shotScene(params.get('shot'), parseInt(params.get('seed') || '1', 10));
  for (let i = 0; i < scene.steps; i++) AE.stepMatch(scene.state, 1 / 60);
  AE.drawGame(ctx, scene.state);
  window.__shotReady = true;
} else {
  const state = AE.newMatch((Date.now() % 90000) + 7);
  state.input = AE.makeInput(canvas);
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    if (state.input.startPressed) {
      state.startRequested = true;
      state.input.startPressed = false;
    }
    while (acc >= STEP) {
      AE.stepMatch(state, STEP);
      acc -= STEP;
    }
    AE.drawGame(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
