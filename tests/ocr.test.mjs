import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { parseStatsText, toStat, lastNumber, matchVehicle } from '../js/ocr.js';
import { VEHICLES } from '../js/data/vehicles.js';

// Real Tesseract output from synthetic stat cards (see tests/fixtures/README.md).
const fx = n => readFileSync(new URL(`./fixtures/${n}.txt`, import.meta.url), 'utf8');

test('number clean-up', () => {
  assert.equal(toStat('4,9'), 4.9);
  assert.equal(toStat('45'), 4.5);
  assert.equal(toStat('O.8'), 0.8);
  assert.equal(toStat('123'), null);
  assert.equal(lastNumber(' TT 7.4'), 7.4);
  assert.equal(lastNumber(' 2 6.0'), 6.0, 'bar junk before the value is ignored');
  assert.equal(lastNumber(' Dl 7.8'), 7.8);
});

test('reads a full card with labelled ratings', () => {
  const r = parseStatsText(fx('bloodless'), VEHICLES);
  assert.deepEqual(r.stats, { spd: 7.4, acc: 8.2, asp: 6.1, off: 2.6, str: 3.0 });
  assert.deepEqual(r.rating, { road: 728, off: 301 });
  assert.equal(r.vehicle.name, 'Bloodless Jugular');
});

test('reads "Handling (asphalt)" style labels and a rating pair', () => {
  const r = parseStatsText(fx('jugular'), VEHICLES);
  assert.deepEqual(r.stats, { spd: 6.9, acc: 7.8, asp: 6.0, off: 4.5, str: 3.8 });
  assert.deepEqual(r.rating, { off: 402, road: 688 });
  assert.equal(r.vehicle.name, 'Jugular');
});

test('recovers a value that lost its decimal point', () => {
  const r = parseStatsText(fx('ganado'), VEHICLES);
  assert.equal(r.stats.off, 4.5);
  assert.equal(r.vehicle.name, "'70 Ganado");
});

test('value on the line after its label', () => {
  const r = parseStatsText('SPEED\n5.5\nACCELERATION\n6.4\nSTRENGTH\n3.0', []);
  assert.deepEqual(r.stats, { spd: 5.5, acc: 6.4, str: 3.0 });
});

test('vehicle matching prefers the most specific name', () => {
  assert.equal(matchVehicle('PEGASSI\nGOLD ROPE INFERNUS', VEHICLES).name, 'Gold Rope Infernus');
  assert.equal(matchVehicle('nothing useful here', VEHICLES), null);
});

import { rowsFromWords, anchorRect, isAnchor, bradley, cleanBlobs } from '../js/ocr.js';
const W = (text, x0, y0, x1, y1, ln) => ({ text, ln, bbox: { x0, y0, x1, y1 } });

test('rows rebuilt from word boxes, even when the number column is a separate block', () => {
  const words = [W('SPEED', 10, 100, 90, 120, 1), W('ACCELERATION', 10, 150, 200, 170, 2), W('7.4', 600, 101, 640, 121, 3), W('8.2', 600, 149, 640, 169, 4)];
  const r = parseStatsText(rowsFromWords(words), []);
  assert.deepEqual(r.stats, { spd: 7.4, acc: 8.2 });
});

test('rows survive a photo taken at an angle', () => {
  // Every row drifts 30px down across 600px; rows are only 50px apart.
  const tilt = x => x * 0.05;
  const words = [
    W('SPEED', 10, 100 + tilt(10), 90, 120 + tilt(10), 1), W('==', 300, 100 + tilt(300), 400, 120 + tilt(300), 1), W('6.9', 600, 100 + tilt(600), 640, 120 + tilt(600), 1),
    W('ACCELERATION', 10, 150 + tilt(10), 200, 170 + tilt(10), 2), W('7.8', 600, 150 + tilt(600), 640, 170 + tilt(600), 2),
  ];
  assert.deepEqual(parseStatsText(rowsFromWords(words), []).stats, { spd: 6.9, acc: 7.8 });
});

test('stat labels are found even when slightly misread', () => {
  assert.ok(isAnchor('ACCELERATIOR'));
  assert.ok(isAnchor('STRENGTY'));
  assert.ok(!isAnchor('seeee'));
  assert.ok(isAnchor('JUGULAR', ['JUGULAR']));
  const r = anchorRect([W('SPEED', 300, 400, 380, 420), W('STRENGTH', 300, 600, 420, 620)], 2000, 1500);
  assert.ok(r[0] < 0.15 && r[2] > 0.25 && r[1] < 0.27 && r[3] > 0.41, JSON.stringify(r));
  assert.equal(anchorRect([W('hello', 0, 0, 10, 10)], 100, 100), null);
});

test('whole numbers are flagged as unsure', () => {
  const r = parseStatsText('SPEED 7\nACCELERATION 8.2', []);
  assert.deepEqual(r.unsure, ['spd']);
});

test('clean-up keeps text-sized ink, drops long bars and specks', () => {
  const w = 200, h = 40, gray = new Uint8ClampedArray(w * h).fill(20); // dark screen
  const box = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) gray[y * w + x] = 235; };
  box(10, 10, 14, 30); box(18, 10, 22, 30); // two "glyph" strokes
  box(60, 16, 160, 22); // a stat bar
  box(180, 5, 181, 6); // a speck
  const bin = cleanBlobs(bradley(gray, w, h, { invert: true, win: 31 }), w, h);
  const ink = (x, y) => bin[y * w + x] === 0;
  assert.ok(ink(12, 20) && ink(20, 20), 'glyphs kept');
  assert.ok(!ink(100, 19), 'bar removed');
  assert.ok(!ink(180, 5), 'speck removed');
});
