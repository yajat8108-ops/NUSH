import test from 'node:test';
import assert from 'node:assert/strict';

import { formatNumber, getErrorMessage } from '../lib/calculator.ts';
import { transposeNote, transposeChord } from '../features/instruments/chords.ts';
import { checkStickmanHit, checkCircleHit, stepProjectile } from '../features/stickman/physics.ts';
import { buildCoopWave, nearestCoopTargetX } from '../features/stickman/coop.ts';

// ── Calculator Maths ─────────────────────────────────────────────────────────
test('formatNumber formats integers, decimals, scientific notation, and errors', () => {
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(1234567), '1,234,567');
  assert.equal(formatNumber(Math.PI), '3.14159265359');
  assert.equal(formatNumber(Infinity), '∞');
  assert.equal(formatNumber(-Infinity), '-∞');
  assert.equal(formatNumber(NaN), 'Error');
  assert.match(formatNumber(1e15), /e15$/);
  assert.match(formatNumber(1e-12), /e-12$/);
});

test('getErrorMessage distinguishes math, domain, and syntax errors', () => {
  assert.equal(getErrorMessage(42), null);
  assert.equal(getErrorMessage(Infinity, '5 ÷ 0'), 'Math Error');
  assert.equal(getErrorMessage(NaN, '√-4'), 'Domain Error');
  assert.equal(getErrorMessage(NaN, 'log(-1)'), 'Domain Error');
  assert.equal(getErrorMessage(NaN, 'bad'), 'Syntax Error');
});

// ── Chord Transposing ────────────────────────────────────────────────────────
test('transposeNote wraps around 12 semitones and normalizes flats', () => {
  assert.equal(transposeNote('C', 2), 'D');
  assert.equal(transposeNote('B', 1), 'C');
  assert.equal(transposeNote('C', -1), 'B');
  assert.equal(transposeNote('Bb', 2), 'C');
  assert.equal(transposeNote('F#', 12), 'F#');
});

test('transposeChord preserves suffixes and handles slash chords', () => {
  assert.equal(transposeChord('Am7', 2), 'Bm7');
  assert.equal(transposeChord('Em', 3), 'Gm');
  assert.equal(transposeChord('G', 0), 'G');
  assert.equal(transposeChord('D/F#', 2), 'E/G#');
  assert.equal(transposeChord('Bb', -1), 'A');
});

// ── Game Collision & Physics ─────────────────────────────────────────────────
test('checkStickmanHit detects head, body, legs, and misses', () => {
  // Stickman standing with feet at (500, 420)
  assert.equal(checkStickmanHit(500, 360, 500, 420), 'head');
  assert.equal(checkStickmanHit(500, 385, 500, 420), 'body');
  assert.equal(checkStickmanHit(500, 412, 500, 420), 'legs');
  assert.equal(checkStickmanHit(600, 360, 500, 420), null);
  // Big-heads modifier expands head radius
  assert.equal(checkStickmanHit(520, 360, 500, 420, 1, 1), null);
  assert.equal(checkStickmanHit(520, 360, 500, 420, 1, 1.6), 'head');
});

test('checkCircleHit checks Euclidean distance against radius', () => {
  assert.equal(checkCircleHit(10, 10, 10, 10, 5), true);
  assert.equal(checkCircleHit(14, 10, 10, 10, 5), true);
  assert.equal(checkCircleHit(16, 10, 10, 10, 5), false);
});

test('stepProjectile applies wind and gravity integration', () => {
  const next = stepProjectile(0, 100, 500, -100, 600, 50, 1, 0.1);
  assert.equal(next.vx, 505);
  assert.equal(next.vy, -40);
  assert.equal(next.x, 50.5);
  assert.equal(next.y, 96);
});

// ── Stickman Archer Co-op Center Defense ────────────────────────────────────
test('buildCoopWave spawns balanced pincer waves with unique IDs on both sides', () => {
  let nextId = 1;
  const w1 = buildCoopWave(1, 1180, 470, () => nextId++);
  assert.ok(w1.length >= 2, 'wave 1 should have at least 2 enemies');
  assert.ok(w1.some((e) => e.x < 590), 'left side must be populated');
  assert.ok(w1.some((e) => e.x > 590), 'right side must be populated');
  assert.equal(new Set(w1.map((e) => e.id)).size, w1.length, 'enemy IDs must be unique');

  const w4 = buildCoopWave(4, 1180, 470, () => nextId++);
  assert.ok(w4.length >= w1.length, 'higher waves should scale enemy count');
  assert.ok(w4.every((e) => e.hp > 0 && e.maxHp === e.hp), 'all spawned enemies start at full HP');

  const w3 = buildCoopWave(3, 1180, 470, () => nextId++);
  assert.ok(w3.some((e) => e.kind === 'boss'), 'wave 3 must spawn a Co-op boss toward revive tokens');
});

test('nearestCoopTargetX picks closest living teammate and ignores dead/absent partner', () => {
  // Enemy on left targets left player when both are alive
  assert.equal(nearestCoopTargetX(150, 550, 630, true, 100), 550);
  // Enemy on right targets right player when both are alive
  assert.equal(nearestCoopTargetX(1000, 550, 630, true, 100), 630);
  // Dead or disconnected partner is ignored
  assert.equal(nearestCoopTargetX(1000, 550, 630, true, 0), 550);
  assert.equal(nearestCoopTargetX(1000, 550, 630, false, 100), 550);
});
