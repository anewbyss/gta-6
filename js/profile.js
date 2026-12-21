// "What can this car do?" Pure functions, tested in tests/profile.test.mjs.
import { LOCATIONS } from './data/locations.js';
import { optimize, project, STAT_IDS } from './engine.js';

const key = s => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Location entry for a vehicle, matched on "Maker Name" or the name alone.
export function locationFor(v) {
  if (!v || !v.name) return null;
  const full = key(`${v.maker || ''} ${v.name}`), bare = key(v.name);
  return LOCATIONS.find(l => key(l.name) === full) || LOCATIONS.find(l => key(l.name) === bare) || null;
}

// Vehicle record for a location entry, if the app has its stats.
export function vehicleFor(loc, vehicles) {
  const k = key(loc.name);
  return vehicles.find(v => key(`${v.maker} ${v.name}`) === k || key(v.name) === k) || null;
}

// Rank of each stat within the car's in-game class, and its percentile across every car.
export function ranks(car, vehicles) {
  const peers = vehicles.filter(v => v.game === car.game && v.id !== car.id);
  const out = {};
  for (const s of STAT_IDS) {
    const val = +car[s] || 0;
    const inClass = 1 + peers.filter(v => v[s] > val).length;
    const others = vehicles.filter(v => v.id !== car.id);
    const pct = others.length ? Math.round(100 * others.filter(v => v[s] < val).length / others.length) : 0;
    out[s] = { rank: inClass, of: peers.length + 1, pct };
  }
  return out;
}

// Plain-language roles from the base stats.
export function roles(car) {
  const r = [];
  const { spd, acc, asp, off, str } = car;
  if (spd >= 7 && asp >= 6) r.push(['Track and street racer', 'High speed with strong grip on pavement.']);
  else if (spd + acc >= 12 && asp < 5) r.push(['Straight-line rocket', 'Quick in a straight line but loose in corners. Good for drags and highway runs.']);
  else if (acc >= 6.5 && asp >= 5) r.push(['City sprinter', 'Jumps off the line and handles well, which helps in tight streets and escapes.']);
  if (off >= 6.5) r.push(['Off-roader', 'Built for dirt, sand and grass. Takes shortcuts other cars can\'t.']);
  else if (off >= 5 && asp >= 4) r.push(['All-rounder', 'Copes on and off the road.']);
  if (str >= 4.5) r.push(['Tank', 'Takes heavy hits, which is useful for police chases and ramming.']);
  if (off <= 3 && asp >= 6) r.push(['Road only', 'Struggles badly off the pavement.']);
  if (spd < 4 && acc < 4) r.push(['Slow cruiser', 'Best for style, hauling or story errands. Expect to be outrun.']);
  return r.length ? r : [['Daily driver', 'Middle-of-the-road numbers everywhere. Upgrades decide its role.']];
}

// Best value each stat can reach with the parts this app knows about, ignoring budget.
export function potential(car, parts, opts = {}) {
  const out = {};
  for (const s of STAT_IDS) {
    const traits = [{ id: 'x', w: { [s]: 1 } }];
    const sel = optimize(car, ['x'], traits, parts, opts, 0);
    const r = project(car, sel, parts);
    out[s] = { value: r.stats[s], gain: Math.round((r.stats[s] - (+car[s] || 0)) * 10) / 10, est: r.est[s], cost: r.cost, unpriced: r.unpriced, sel };
  }
  return out;
}
