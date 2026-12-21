import test from 'node:test';
import assert from 'node:assert/strict';
import { SHOPS, CLASSES } from '../js/data/shops.js';
import { PARTS, TRAITS } from '../js/data/parts.js';
import { VEHICLES } from '../js/data/vehicles.js';
import { isBike, fits, specialists, shopBreakdown, addPart, project, optimize, tasks, tasksText } from '../js/engine.js';

const sultan = VEHICLES.find(v => v.id === 'sultan');
const bike = { name: 'Test bike', classes: ['dirtbike'], spd: 5, acc: 5, asp: 4, off: 5, str: 2 };
const truck = { name: 'Truck', classes: ['truck', 'offroad'], spd: 4, acc: 4, asp: 3, off: 5, str: 4 };

test('every part references real shops and has a group', () => {
  const ids = SHOPS.map(s => s.id);
  for (const p of PARTS) {
    assert.ok(p.group, p.id);
    if (p.shops !== 'all') for (const s of p.shops) assert.ok(ids.includes(s), `${p.id} -> ${s}`);
  }
});

test('Ultimate Edition parts and shops are hidden without it', () => {
  const willy = PARTS.find(p => p.id === 'willy');
  assert.equal(fits(willy, sultan, {}), false);
  assert.equal(fits(willy, sultan, { ue: true }), true);
  assert.ok(!specialists(truck, SHOPS, {}).some(s => s.id === 'willie'));
  assert.ok(specialists(truck, SHOPS, { ue: true }).some(s => s.id === 'willie'));
});

test('bikes only get bike parts', () => {
  const b = shopBreakdown(bike, SHOPS, PARTS, {});
  assert.ok(b.every(x => x.parts.every(p => fits(p, bike, {}))));
  assert.ok(!b.some(x => x.parts.some(p => p.id === 'rollCage')));
  assert.equal(b[0].shop.id, 'dirt');
});

test('wheel kit replaces tires and suspension, and vice versa', () => {
  let sel = addPart([], 'perfTires', PARTS);
  sel = addPart(sel, 'lowerSusp', PARTS);
  sel = addPart(sel, 'streetKit', PARTS);
  assert.deepEqual(sel, ['streetKit']);
  sel = addPart(sel, 'atTires', PARTS);
  assert.deepEqual(sel, ['atTires']);
});

test('projection adds measured deltas and clamps to 0-10', () => {
  const r = project(sultan, ['engine4', 'rollCage'], PARTS);
  assert.equal(r.stats.spd, 5.5);
  assert.equal(r.stats.acc, 7.3);
  assert.equal(r.stats.str, 3.8);
  assert.equal(r.cost, 7250);
  const maxed = project({ ...sultan, spd: 9.9 }, ['engine4', 'nitrous'], PARTS);
  assert.equal(maxed.stats.spd, 10);
});

test('optimize for toughness picks strength parts that fit', () => {
  const sel = optimize(truck, ['tough'], TRAITS, PARTS, { ue: true });
  for (const id of ['rollCage', 'reinBumpers', 'bedCage', 'bashBars']) assert.ok(sel.includes(id), id);
  assert.ok(!optimize(truck, ['tough'], TRAITS, PARTS, {}).includes('bashBars'));
});

test('optimize respects budget and conflicts', () => {
  const sel = optimize(sultan, ['fast', 'launch', 'grip'], TRAITS, PARTS, {}, 6000);
  const r = project(sultan, sel, PARTS);
  assert.ok(r.cost <= 6000, `spent ${r.cost}`);
  const groups = sel.map(id => PARTS.find(p => p.id === id).group);
  assert.equal(new Set(groups).size, groups.length);
  assert.ok(!(groups.includes('wheelkit') && (groups.includes('tires') || groups.includes('susp'))));
});

test('vehicle data is complete and maps to known classes', () => {
  const known = CLASSES.map(c => c[0]);
  assert.ok(VEHICLES.length >= 180, `only ${VEHICLES.length} vehicles`);
  for (const v of VEHICLES) {
    for (const k of ['spd', 'acc', 'asp', 'off', 'str']) assert.ok(v[k] >= 0 && v[k] <= 10, `${v.name} ${k}`);
    assert.ok(v.classes.length && v.classes.every(c => known.includes(c)), v.name);
  }
  assert.ok(VEHICLES.every(v => !isBike(v) || shopBreakdown(v, SHOPS, PARTS, {}).length), 'every bike has a shop');
});

test('optimize never picks the drift setup for speed', () => {
  assert.ok(!optimize(sultan, ['fast', 'grip'], TRAITS, PARTS, {}).includes('drift'));
});

test('tasks group parts by shop and route specialist first', () => {
  const steps = tasks(sultan, ['engine4', 'underglow', 'rollCage', 'vinylWrap'], PARTS, SHOPS, {});
  assert.equal(steps[0].id, 'prep');
  const eng = steps.find(s => s.items?.some(p => p.id === 'engine4'));
  assert.ok(['vac', 'euroform'].includes(eng.id), 'engine joins a specialist stop already on the route');
  assert.equal(steps.length, 4, 'prep + three stops, no extra stop for the engine');
  assert.ok(steps.some(s => s.id === 'vinyl'));
  assert.match(tasksText(sultan, steps), /Vice Auto Customs/);
});
