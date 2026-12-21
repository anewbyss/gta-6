// Saved state, shared by every page. Lives only in this browser (localStorage).
import { VEHICLES } from './data/vehicles.js';

export const KEY = 'g6garage.v1';
const blankCustom = () => ({ name: '', classes: [], spd: 5, acc: 5, asp: 5, off: 5, str: 3 });
export const blankBuild = () => ({ sel: [], done: {}, traits: ['fast', 'grip'], budget: '', at: 0 });

export function load() {
  let st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { st = {}; }
  st.car ||= 'sultan';
  st.custom = { ...blankCustom(), ...(st.custom || {}) };
  st.cls ||= {}; st.ovr ||= {}; st.rat ||= {}; st.builds ||= {};
  st.ue = !!st.ue;
  // Older versions kept one build at the top level.
  if (Array.isArray(st.sel)) {
    if (st.sel.length && !st.builds[st.car]) st.builds[st.car] = { ...blankBuild(), sel: st.sel, done: st.done || {}, traits: st.traits || ['fast', 'grip'], budget: st.budget || '', at: Date.now() };
    delete st.sel; delete st.done; delete st.traits; delete st.budget;
  }
  if (st.car !== 'custom' && !VEHICLES.some(v => v.id === st.car)) st.car = 'sultan';
  return st;
}

export function save(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* storage unavailable */ } }

export function buildFor(st, id = st.car) { return (st.builds[id] ||= blankBuild()); }

// A car as the player sees it: game stats + their edits + class changes.
export function resolveCar(st, id = st.car) {
  if (id === 'custom') {
    const c = st.custom;
    return { ...c, id: 'custom', name: c.name || 'My car', maker: '', game: 'Custom', type: 'Custom', classes: c.classes.length ? c.classes : ['sports'] };
  }
  const v = VEHICLES.find(x => x.id === id) || VEHICLES[0];
  return { ...v, ...(st.ovr[id] || {}), ...(st.cls[id] ? { classes: st.cls[id] } : {}) };
}
