import test from 'node:test';
import assert from 'node:assert/strict';

import { formatNumber, getErrorMessage } from '../lib/calculator.ts';
import { transposeNote, transposeChord } from '../features/instruments/chords.ts';
import { checkStickmanHit, checkCircleHit, stepProjectile } from '../features/stickman/physics.ts';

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
