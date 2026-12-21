import { SHOPS, CLASSES } from './data/shops.js';
import { PARTS, STATS, TRAITS } from './data/parts.js';
import { VEHICLES } from './data/vehicles.js';
import { fits, shopBreakdown, addPart, project, optimize, tasks, tasksText, deltaOf } from './engine.js';

const KEY = 'g6garage.v1';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '$' + n.toLocaleString('en-US');
const fmt = n => (n > 0 ? '+' : '') + (Math.round(n * 10) / 10);

const blankCustom = { name: '', classes: [], spd: 5, acc: 5, asp: 5, off: 5, str: 3 };
let st = { car: VEHICLES[0].id, custom: { ...blankCustom }, ue: false, sel: [], traits: ['fast', 'grip'], budget: '', done: {} };
try { const saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved) st = { ...st, ...saved, custom: { ...blankCustom, ...saved.custom } }; } catch { /* storage unavailable */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* ignore */ } };

const opts = () => ({ ue: st.ue });
const car = () => st.car === 'custom'
  ? { ...st.custom, name: st.custom.name || 'My car', classes: st.custom.classes.length ? st.custom.classes : ['sports'] }
  : VEHICLES.find(v => v.id === st.car) || VEHICLES[0];
// Drop parts that no longer fit (car or edition changed).
const prune = () => { st.sel = st.sel.filter(id => { const p = PARTS.find(x => x.id === id); return p && fits(p, car(), opts()); }); };

function fxChips(p) {
  const e = Object.entries(p.fx || {});
  if (!e.length) return '<span>Looks only</span>';
  return e.map(([s, v]) => {
    const d = deltaOf(v); const label = STATS.find(x => x[0] === s)[1];
    return `<span class="${d.v >= 0 ? 'up' : 'dn'}">${label} ${d.est ? (d.v > 0 ? '≈ up' : '≈ down') : fmt(d.v)}</span>`;
  }).join('');
}

function partRow(p, chosen) {
  return `<label class="part"><input type="checkbox" data-part="${p.id}" ${chosen ? 'checked' : ''}>
    <span><span class="nm">${esc(p.name)}</span>${p.ue ? '<span class="tag">Ultimate</span>' : ''}
    <span class="fx">${fxChips(p)}</span>
    ${p.note || p.on ? `<span class="note">${esc([p.note, p.on ? `Measured on ${p.on}.` : ''].filter(Boolean).join(' '))}</span>` : ''}</span>
    <span class="price">${p.cost != null ? money(p.cost) : 'Price varies'}</span></label>`;
}

function renderCarPicker() {
  $('car').innerHTML = VEHICLES.map(v => `<option value="${v.id}">${esc(v.name)}</option>`).join('')
    + '<option value="custom">Enter my own…</option>';
  $('car').value = st.car;
  $('ue').checked = st.ue;
  $('custom').hidden = st.car !== 'custom';
  $('c-name').value = st.custom.name;
  $('c-classes').innerHTML = CLASSES.map(([id, n]) => `<button type="button" data-cls="${id}" aria-pressed="${st.custom.classes.includes(id)}">${n}</button>`).join('');
  $('c-stats').innerHTML = STATS.map(([id, n]) => `<label class="fld">${n}<input type="number" id="c-${id}" min="0" max="10" step="0.1" inputmode="decimal" value="${st.custom[id]}"></label>`).join('');
}

function renderStats() {
  const c = car(); const r = project(c, st.sel, PARTS);
  $('bars').innerHTML = STATS.map(([id, n]) => {
    const b = +c[id] || 0, a = r.stats[id], d = Math.round((a - b) * 10) / 10;
    return `<div class="bar"><span>${n}</span><span class="track">
      <i class="new ${d < 0 ? 'less' : ''}" style="width:${Math.max(a, b) * 10}%"></i><i class="base" style="width:${Math.min(a, b) * 10}%"></i></span>
      <span class="val">${a.toFixed(1)}${d ? ` <small class="${d > 0 ? 'up' : 'dn'}">${r.est[id] ? '≈' : ''}${fmt(d)}</small>` : ''}</span></div>`;
  }).join('');
  $('sum').innerHTML = `<span><b>${money(r.cost)}</b> known cost</span><span><b>${st.sel.length}</b> parts</span>`
    + (r.unpriced ? `<span><b>${r.unpriced}</b> with unpublished prices</span>` : '');
}

function renderTraits() {
  $('traits').innerHTML = TRAITS.map(t => `<button type="button" data-trait="${t.id}" aria-pressed="${st.traits.includes(t.id)}">${t.name}</button>`).join('');
  $('budget').value = st.budget;
}

function renderShops() {
  const c = car(), o = opts();
  const everywhere = PARTS.filter(p => p.shops === 'all' && fits(p, c, o));
  const list = shopBreakdown(c, SHOPS, PARTS, o);
  const card = (title, meta, tags, parts) => `<div class="shop"><h3>${esc(title)}${tags}</h3><div class="meta">${esc(meta)}</div>
    ${parts.map(p => partRow(p, st.sel.includes(p.id))).join('')}</div>`;
  $('shops').innerHTML = card('Any mod shop', 'Performance basics sold everywhere. The route sends you to your specialist.', '', everywhere)
    + list.map(({ shop, specialist, parts }) => card(shop.name, `${shop.spec} · ${shop.area}`,
      (specialist ? '<span class="tag sun">Your specialist</span>' : '') + (shop.ue ? '<span class="tag">Ultimate</span>' : ''), parts)).join('')
    + (st.ue ? '' : '<p class="hint">Turn on Ultimate Edition above to see Rideout Customs and One-Eyed Willie\'s.</p>');
}

function renderTasks() {
  const c = car();
  const steps = tasks(c, st.sel, PARTS, SHOPS, opts());
  if (steps.length === 1) { $('steps').innerHTML = '<li class="empty">Tick some parts or press Quick optimize to build a route.</li>'; return; }
  $('steps').innerHTML = steps.map(s => {
    if (!s.items) {
      const k = 'prep'; return `<li class="${st.done[k] ? 'done' : ''}"><h3>${esc(s.title)}</h3>
        <label class="${st.done[k] ? 'got' : ''}"><input type="checkbox" data-done="${k}" ${st.done[k] ? 'checked' : ''}><span>${esc(s.detail)}</span><span></span></label></li>`;
    }
    const keys = s.items.map(p => `${s.id}:${p.id}`); const all = keys.every(k => st.done[k]);
    return `<li class="${all ? 'done' : ''}"><h3>${esc(s.title)}</h3><div class="meta">${esc(s.area)} · ${money(s.cost)}${s.unpriced ? ` + ${s.unpriced} unpriced` : ''}</div><ul>
      ${s.items.map(p => { const k = `${s.id}:${p.id}`; return `<li><label class="${st.done[k] ? 'got' : ''}"><input type="checkbox" data-done="${k}" ${st.done[k] ? 'checked' : ''}><span>${esc(p.name)}</span><span>${p.cost != null ? money(p.cost) : ''}</span></label></li>`; }).join('')}
    </ul></li>`;
  }).join('');
}

function render() { prune(); renderStats(); renderShops(); renderTasks(); save(); }

// ---- events ----
$('car').addEventListener('change', e => { st.car = e.target.value; st.done = {}; renderCarPicker(); render(); });
$('ue').addEventListener('change', e => { st.ue = e.target.checked; render(); });
$('c-name').addEventListener('input', e => { st.custom.name = e.target.value; save(); });
$('c-classes').addEventListener('click', e => {
  const b = e.target.closest('[data-cls]'); if (!b) return;
  const id = b.dataset.cls; const cl = st.custom.classes;
  st.custom.classes = cl.includes(id) ? cl.filter(x => x !== id) : [...cl, id];
  b.setAttribute('aria-pressed', st.custom.classes.includes(id)); render();
});
$('c-stats').addEventListener('input', e => {
  const id = e.target.id.slice(2); const v = parseFloat(e.target.value);
  if (!Number.isNaN(v)) { st.custom[id] = Math.min(10, Math.max(0, v)); renderStats(); save(); }
});
$('traits').addEventListener('click', e => {
  const b = e.target.closest('[data-trait]'); if (!b) return;
  const id = b.dataset.trait; st.traits = st.traits.includes(id) ? st.traits.filter(x => x !== id) : [...st.traits, id];
  b.setAttribute('aria-pressed', st.traits.includes(id)); save();
});
$('budget').addEventListener('input', e => { st.budget = e.target.value; save(); });
$('opt').addEventListener('click', () => {
  if (!st.traits.length) { $('opt-msg').textContent = 'Pick at least one thing for the car to be good at.'; return; }
  const budget = Math.max(0, parseInt(st.budget, 10) || 0);
  st.sel = optimize(car(), st.traits, TRAITS, PARTS, opts(), budget); st.done = {};
  const r = project(car(), st.sel, PARTS);
  $('opt-msg').textContent = st.sel.length
    ? `Picked ${st.sel.length} parts for ${money(r.cost)}${r.unpriced ? ` plus ${r.unpriced} with unpublished prices` : ''}. Your route is below.`
    : 'Nothing available improves those traits for this car within that budget.';
  render();
});
$('clear').addEventListener('click', () => { st.sel = []; st.done = {}; $('opt-msg').textContent = ''; render(); });
$('shops').addEventListener('change', e => {
  const id = e.target.dataset.part; if (!id) return;
  st.sel = e.target.checked ? addPart(st.sel, id, PARTS) : st.sel.filter(x => x !== id); render();
});
$('steps').addEventListener('change', e => {
  const k = e.target.dataset.done; if (!k) return;
  if (e.target.checked) st.done[k] = 1; else delete st.done[k]; renderTasks(); save();
});
$('copy').addEventListener('click', async () => {
  const text = tasksText(car(), tasks(car(), st.sel, PARTS, SHOPS, opts()));
  try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; }
  catch { $('copy').textContent = 'Copy blocked'; }
  setTimeout(() => { $('copy').textContent = 'Copy plan'; }, 1800);
});

renderCarPicker(); renderTraits(); render();
