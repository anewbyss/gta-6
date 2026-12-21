// Pure build logic: no DOM. Tested by tests/engine.test.mjs.
import { BIKE_CLASSES } from './data/shops.js';

export const STAT_IDS = ['spd', 'acc', 'asp', 'off', 'str'];
export const EST = 0.5; // value used for a confirmed direction with no published number
const REPLACES = { wheelkit: ['tires', 'susp'], tires: ['wheelkit'], susp: ['wheelkit'] };

export const isBike = car => car.classes.some(c => BIKE_CLASSES.includes(c));

export function fits(part, car, opts = {}) {
  if (part.ue && !opts.ue) return false;
  const bike = isBike(car);
  if (part.fits === 'any') return true;
  if (part.fits === 'car') return !bike;
  if (part.fits === 'bike') return bike;
  return part.fits.some(c => car.classes.includes(c));
}

export const shopOpen = (shop, opts = {}) => !shop.ue || !!opts.ue;

// Specialist shops for this car, in route order.
export function specialists(car, shops, opts = {}) {
  return shops.filter(s => shopOpen(s, opts) && s.classes.some(c => car.classes.includes(c)));
}

// Shops (ids) that sell this part, limited to open ones. 'all' -> every open shop.
export function sellers(part, shops, opts = {}) {
  const open = shops.filter(s => shopOpen(s, opts));
  return part.shops === 'all' ? open.map(s => s.id) : part.shops.filter(id => open.some(s => s.id === id));
}

// What each shop can do for this car: [{shop, parts:[...]}], only shops with something to offer.
export function shopBreakdown(car, shops, parts, opts = {}) {
  const spec = specialists(car, shops, opts).map(s => s.id);
  return shops
    .filter(s => shopOpen(s, opts))
    .map(shop => ({
      shop,
      specialist: spec.includes(shop.id),
      parts: parts.filter(p => p.shops !== 'all' && fits(p, car, opts) && p.shops.includes(shop.id)),
    }))
    .filter(x => x.parts.length)
    .sort((a, b) => (b.specialist - a.specialist) || (a.shop.region - b.shop.region));
}

export function deltaOf(v) {
  if (v === 'up') return { v: EST, est: true };
  if (v === 'down') return { v: -EST, est: true };
  return { v: +v || 0, est: false };
}

// Adds a part to a selection, dropping anything it can't coexist with.
export function addPart(sel, id, parts) {
  const p = parts.find(x => x.id === id);
  if (!p) return sel;
  const blocked = [p.group, ...(REPLACES[p.group] || [])];
  return [...sel.filter(sid => {
    const q = parts.find(x => x.id === sid);
    return q && !blocked.includes(q.group);
  }), id];
}

export function project(car, sel, parts) {
  const out = {}; const est = {};
  for (const s of STAT_IDS) { out[s] = +car[s] || 0; est[s] = false; }
  let cost = 0, unpriced = 0;
  for (const id of sel) {
    const p = parts.find(x => x.id === id); if (!p) continue;
    for (const [s, v] of Object.entries(p.fx || {})) {
      const d = deltaOf(v); out[s] += d.v; if (d.est) est[s] = true;
    }
    if (p.cost == null) unpriced++; else cost += p.cost;
  }
  for (const s of STAT_IDS) out[s] = Math.round(Math.min(10, Math.max(0, out[s])) * 10) / 10;
  return { stats: out, est, cost, unpriced };
}

export function weightsFor(traitIds, traits) {
  const w = { style: 0 };
  for (const t of traits.filter(t => traitIds.includes(t.id))) {
    for (const [s, v] of Object.entries(t.w)) w[s] = (w[s] || 0) + v;
    if (t.style) w.style += t.style;
  }
  return w;
}

export function score(part, w) {
  let sc = 0;
  for (const [s, v] of Object.entries(part.fx || {})) sc += (w[s] || 0) * deltaOf(v).v;
  if (part.style) sc += w.style * 0.6 * part.style;
  return sc;
}

// Quick optimize. budget: number or 0/null for no limit. Unpriced parts count as $1,500 when
// ranking value but are not added to the spend total (their price isn't published).
export function optimize(car, traitIds, traits, parts, opts = {}, budget = 0) {
  const w = weightsFor(traitIds, traits);
  const pool = parts.filter(p => fits(p, car, opts) && score(p, w) > 0.001);
  const byGroup = {};
  for (const p of pool) (byGroup[p.group] ||= []).push(p);
  const best = g => (byGroup[g] || []).slice().sort((a, b) => score(b, w) - score(a, w) || (a.cost ?? 1500) - (b.cost ?? 1500))[0];

  let picks = [];
  if (!budget) {
    for (const g of Object.keys(byGroup)) if (!['wheelkit', 'tires', 'susp'].includes(g)) picks.push(best(g));
    const kit = best('wheelkit'), tire = best('tires'), susp = best('susp');
    const split = (tire ? score(tire, w) : 0) + (susp ? score(susp, w) : 0);
    if (kit && score(kit, w) > split) picks.push(kit); else picks.push(...[tire, susp].filter(Boolean));
  } else {
    let left = budget; const used = new Set();
    const ranked = pool.slice().sort((a, b) => score(b, w) / (b.cost ?? 1500) - score(a, w) / (a.cost ?? 1500));
    for (const p of ranked) {
      const block = [p.group, ...(REPLACES[p.group] || [])];
      if (block.some(g => used.has(g))) continue;
      const c = p.cost ?? 0;
      if (c > left) continue;
      picks.push(p); used.add(p.group); left -= c;
    }
  }
  return picks.map(p => p.id);
}

const KIND = p => (Object.keys(p.fx || {}).some(s => s !== 'str') ? 0 : p.fx?.str ? 1 : 2);

// Ordered shop visits for the selected parts.
export function tasks(car, sel, parts, shops, opts = {}) {
  const spec = specialists(car, shops, opts).map(s => s.id);
  const chosen = sel.map(id => parts.find(p => p.id === id)).filter(Boolean);
  const plan = new Map();
  const visit = id => { if (!plan.has(id)) plan.set(id, []); return plan.get(id); };
  // Specialist-only parts first, so shared parts can join a stop already on the route.
  const ordered = chosen.slice().sort((a, b) => sellers(a, shops, opts).length - sellers(b, shops, opts).length);
  for (const p of ordered) {
    const can = sellers(p, shops, opts);
    if (!can.length) continue;
    const pick = can.find(id => plan.has(id) && spec.includes(id)) || can.find(id => plan.has(id))
      || can.find(id => spec.includes(id)) || can[0];
    visit(pick).push(p);
  }
  const steps = [{ id: 'prep', shop: null, title: 'Repair and register the car first',
    detail: "A damaged car has to be repaired before new parts can go on. Guides also advise registering it at a Pay 'n' Spray before you spend money on parts." }];
  const order = [...plan.keys()].map(id => shops.find(s => s.id === id)).sort((a, b) => a.region - b.region || shops.indexOf(a) - shops.indexOf(b));
  for (const shop of order) {
    const items = plan.get(shop.id).sort((a, b) => KIND(a) - KIND(b));
    const cost = items.reduce((t, p) => t + (p.cost || 0), 0);
    steps.push({ id: shop.id, shop, title: `Drive to ${shop.name}`, area: shop.area, items, cost,
      unpriced: items.filter(p => p.cost == null).length });
  }
  return steps;
}

export function tasksText(car, steps) {
  const lines = [`GTA 6 build plan: ${car.name}`];
  steps.forEach((s, i) => {
    lines.push(`${i + 1}. ${s.title}${s.area ? ` (${s.area})` : ''}`);
    if (s.items) s.items.forEach(p => lines.push(`   - ${p.name}${p.cost != null ? ` ($${p.cost.toLocaleString('en-US')})` : ''}`));
    else lines.push(`   ${s.detail}`);
  });
  return lines.join('\n');
}
