// rng.js — one seeded random source for the whole game, plus small math
// helpers. Every random choice in a match flows through here, so a shot
// scene built from a seed renders the same frame every time.
'use strict';
window.AE = window.AE || {};

AE.makeRng = function (seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

AE.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
AE.lerp = function (a, b, t) { return a + (b - a) * t; };
AE.dist = function (x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
};
AE.angleTo = function (x1, y1, x2, y2) { return Math.atan2(y2 - y1, x2 - x1); };
// Move `p` toward (tx, ty) at up to `speed` px/s for dt seconds; sets p.vx/p.vy.
AE.steer = function (p, tx, ty, speed, dt) {
  const d = AE.dist(p.x, p.y, tx, ty);
  if (d < 1.5) { p.vx = 0; p.vy = 0; return; }
  const s = Math.min(speed, d / Math.max(dt, 0.001));
  p.vx = ((tx - p.x) / d) * s;
  p.vy = ((ty - p.y) / d) * s;
};
