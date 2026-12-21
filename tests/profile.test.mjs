import test from 'node:test';
import assert from 'node:assert/strict';
import { VEHICLES } from '../js/data/vehicles.js';
import { PARTS } from '../js/data/parts.js';
import { LOCATIONS, HOW } from '../js/data/locations.js';
import { locationFor, vehicleFor, ranks, roles, potential } from '../js/profile.js';

const byId = id => VEHICLES.find(v => v.id === id);

test('locations match the right vehicles', () => {
  assert.match(locationFor(byId('bloodless-jugular')).where, /Belville/);
  assert.match(locationFor(byId('jugular')).how, /wish/);
  assert.notEqual(locationFor(byId('jugular')).where, locationFor(byId('bloodless-jugular')).where);
  assert.match(locationFor(byId('cypher')).where, /Southside/);
  const linked = LOCATIONS.filter(l => vehicleFor(l, VEHICLES));
  assert.ok(linked.length >= 60, `only ${linked.length} locations link to stats`);
  for (const l of LOCATIONS) assert.ok(HOW[l.how], l.name);
});

test('class ranks', () => {
  const r = ranks(byId('seaspray-emerus'), VEHICLES);
  assert.equal(r.spd.rank, 1, 'fastest supercar');
  assert.equal(r.spd.of, VEHICLES.filter(v => v.game === 'Super').length);
  assert.ok(r.spd.pct >= 99);
});

test('roles read sensibly', () => {
  const names = id => roles(byId(id)).map(r => r[0]);
  assert.ok(names('truth-justice-caracara').includes('Off-roader'));
  assert.ok(names('truth-justice-caracara').includes('Tank'));
  assert.ok(names('emerus').includes('Track and street racer'));
  assert.ok(names('78-journey').includes('Slow cruiser'));
});

test('potential never lowers a stat and stays within 10', () => {
  const p = potential(byId('sultan'), PARTS, {});
  for (const [s, x] of Object.entries(p)) {
    assert.ok(x.gain >= 0, s);
    assert.ok(x.value <= 10, s);
  }
  assert.ok(p.str.gain > 0 && p.spd.gain > 0);
});
