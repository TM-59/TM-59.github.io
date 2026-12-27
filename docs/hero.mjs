// The demo on the front page. The wave is computed by the quantum-hopper solver (C compiled to
// WebAssembly); this file reads the controls and draws.
import createWave from '/play/quantum-hopper/physics.mjs';

// Field numbers of qw_value, in the order of the enum in quantum-hopper's src/observer.h.
const F = { height: 2, width: 3, left: 1, inside: 7, right: 8, back: 6, energy: 9, theory: 10, min: 14, max: 15, bins: 16, done: 17 };
const STEPS_PER_FRAME = 12;
const V_TOP = 1.3;
// Interference in front of the wall reaches 2.93 times the first peak at most, so this keeps it in the picture.
const SCALE = 0.33;

const byId = (id) => document.getElementById(id);
const canvas = byId('wave');
const pen = canvas.getContext('2d');
const wall = byId('wall');
const send = byId('send');
const note = byId('note');
const still = matchMedia('(prefers-reduced-motion: reduce)');

function start(wave) {
  const value = (field) => wave._qw_value(field);
  const percent = (part) => `${(100 * part).toFixed(1)} %`;
  let running = false;
  let peak = 1;

  function measurePeak() {
    peak = 0;
    for (let i = 0; i < value(F.bins); i++) peak = Math.max(peak, wave._qw_density(i));
  }

  function draw() {
    const ratio = devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, width, height);
    const bins = value(F.bins);
    const span = value(F.max) - value(F.min);
    const px = (x) => ((x - value(F.min)) / span) * width;
    const floor = height - 24;
    const room = floor - 24;
    const wallLeft = px(value(F.left));
    const wallWidth = Math.max(4, px(value(F.left) + value(F.width)) - wallLeft);
    const wallTop = floor - (value(F.height) / V_TOP) * room;

    pen.fillStyle = 'rgba(237,244,247,0.32)';
    pen.fillRect(wallLeft, wallTop, wallWidth, floor - wallTop);
    pen.strokeStyle = '#edf4f7';
    pen.lineWidth = 2;
    pen.strokeRect(wallLeft, wallTop, wallWidth, floor - wallTop);

    for (const [from, to, colour] of [
      [0, wallLeft + wallWidth / 2, '#f0a34a'],
      [wallLeft + wallWidth / 2, width, '#6cc3f5'],
    ]) {
      pen.save();
      pen.beginPath();
      pen.rect(from, 0, to - from, height);
      pen.clip();
      pen.beginPath();
      pen.moveTo(0, floor);
      for (let i = 0; i < bins; i++) {
        pen.lineTo(((i + 0.5) / bins) * width, floor - (wave._qw_density(i) / peak) * room * SCALE);
      }
      pen.lineTo(width, floor);
      pen.globalAlpha = 0.35;
      pen.fillStyle = colour;
      pen.fill();
      pen.globalAlpha = 1;
      pen.strokeStyle = colour;
      pen.lineWidth = 2.5;
      pen.stroke();
      pen.restore();
    }

    const energy = floor - (value(F.energy) / V_TOP) * room;
    pen.setLineDash([7, 6]);
    pen.strokeStyle = '#b3c4cf';
    pen.lineWidth = 1.5;
    pen.beginPath();
    pen.moveTo(0, energy);
    pen.lineTo(width, energy);
    pen.stroke();
    pen.setLineDash([]);
  }

  function show() {
    byId('wall-value').textContent = Number(wall.value).toFixed(2);
    byId('through').textContent = percent(value(F.right));
    byId('back').textContent = percent(value(F.back));
    byId('theory').textContent = percent(value(F.theory));
    draw();
  }

  function rest() {
    running = false;
    wave._qw_reset(0);
    wave._qw_controls(value(F.left), Number(wall.value));
    measurePeak();
    show();
  }

  function frame() {
    if (!running) return;
    wave._qw_step(STEPS_PER_FRAME);
    show();
    if (value(F.done)) running = false;
    else requestAnimationFrame(frame);
  }

  wall.addEventListener('input', rest);
  send.addEventListener('click', () => {
    rest();
    wave._qw_launch();
    running = true;
    if (still.matches) {
      while (!value(F.done)) wave._qw_step(100);
      running = false;
      show();
    } else requestAnimationFrame(frame);
  });
  addEventListener('resize', draw);
  rest();
  wall.disabled = false;
  send.disabled = false;
  note.textContent = note.dataset.ready;
}

createWave().then(start, () => {
  note.textContent = byId('demo').dataset.failed;
});
