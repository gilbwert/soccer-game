// input.js — keyboard and mouse, gathered into one state the match reads.
// Move: WASD or arrows. Sprint: Shift or L. Pass: J or a mouse click (aimed
// at the pointer). Shoot: K or Space. Start/restart: Enter or a click.
'use strict';
window.AE = window.AE || {};

AE.makeInput = function (canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, inside: false, clicked: false },
    passPressed: false,
    shootPressed: false,
    startPressed: false,
  };
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    input.keys.add(k);
    if (k === 'j') input.passPressed = true;
    if (k === 'k' || k === ' ') { input.shootPressed = true; e.preventDefault(); }
    if (k === 'enter') input.startPressed = true;
    if (k.startsWith('arrow') || k === ' ') e.preventDefault();
    AE.soundUnlock();
  });
  window.addEventListener('keyup', (e) => { input.keys.delete(e.key.toLowerCase()); });
  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toLocal(e);
    input.mouse.x = p.x; input.mouse.y = p.y; input.mouse.inside = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toLocal(e);
    input.mouse.x = p.x; input.mouse.y = p.y; input.mouse.inside = true;
    input.mouse.clicked = true;
    input.startPressed = true;
    AE.soundUnlock();
  });
  canvas.addEventListener('mouseleave', () => { input.mouse.inside = false; });
  return input;
};
