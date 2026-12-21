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
