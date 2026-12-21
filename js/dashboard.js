import { SHOPS } from './data/shops.js';
import { PARTS, STATS } from './data/parts.js';
import { load, save, resolveCar } from './store.js';
import { project, tasks } from './engine.js';
import { locationFor } from './profile.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '$' + n.toLocaleString('en-US');
const short = { spd: 'Speed', acc: 'Accel', asp: 'Asphalt', off: 'Off-road', str: 'Strength' };

const st = load();

function summary(id, bld) {
  const c = resolveCar(st, id), o = { ue: st.ue };
  const r = project(c, bld.sel, PARTS);
  const steps = tasks(c, bld.sel, PARTS, SHOPS, o);
  const keys = ['prep', ...steps.filter(s => s.items).flatMap(s => s.items.map(p => `${s.id}:${p.id}`))];
  const doneKeys = keys.filter(k => bld.done[k]);
  const spent = steps.filter(s => s.items).flatMap(s => s.items.filter(p => bld.done[`${s.id}:${p.id}`])).reduce((t, p) => t + (p.cost || 0), 0);
  const next = steps.find(s => s.items ? s.items.some(p => !bld.done[`${s.id}:${p.id}`]) : !bld.done.prep);
  const gains = STATS.map(([s]) => [s, Math.round((r.stats[s] - (+c[s] || 0)) * 10) / 10, r.est[s]]).filter(([, d]) => d);
  return { c, r, steps, total: keys.length, done: doneKeys.length, spent, next, gains, loc: id === 'custom' ? null : locationFor(c) };
}

function render() {
  const ids = Object.keys(st.builds).filter(id => st.builds[id].sel.length)
    .sort((a, b) => (st.builds[b].at || 0) - (st.builds[a].at || 0));
  if (!ids.length) {
    $('kpis').innerHTML = '';
    $('builds').innerHTML = '<div class="empty-state"><h3>No builds yet</h3><p class="hint">Plan one in the Garage: pick a car, then tick parts or press Quick optimize.</p><p><a class="btn primary" href="index.html">Go to the Garage</a></p></div>';
    return;
  }
  const all = ids.map(id => [id, summary(id, st.builds[id])]);
  const cost = all.reduce((t, [, s]) => t + s.r.cost, 0), spent = all.reduce((t, [, s]) => t + s.spent, 0);
  const finished = all.filter(([, s]) => s.done === s.total).length;
  $('kpis').innerHTML = [
    [ids.length, ids.length === 1 ? 'car planned' : 'cars planned'], [finished, 'finished'],
    [money(spent), 'spent so far'], [money(Math.max(0, cost - spent)), 'still to spend (known prices)'],
  ].map(([v, l]) => `<div class="kpi"><b>${v}</b><span>${l}</span></div>`).join('');
  $('builds').innerHTML = all.map(([id, s]) => {
    const pct = Math.round(100 * s.done / s.total);
    return `<article class="bcard">
      <div><h3>${esc(s.c.name)}</h3><div class="meta">${esc([s.c.maker, s.c.game].filter(Boolean).join(' · '))} · ${st.builds[id].sel.length} parts · ${money(s.r.cost)}${s.r.unpriced ? ` + ${s.r.unpriced} unpriced` : ''}</div></div>
      <div class="pbar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Route progress"><i style="width:${pct}%"></i></div>
      <div class="meta">${s.done} of ${s.total} steps done (${pct}%)</div>
      <div class="gains">${s.gains.map(([k, d, est]) => `<span class="${d < 0 ? 'dn' : ''}">${short[k]} ${est ? '≈' : ''}${d > 0 ? '+' : ''}${d}</span>`).join('') || '<span>Looks only</span>'}</div>
      <div class="next">${s.next ? `<b>Next:</b> ${esc(s.next.shop ? s.next.shop.name : s.next.title)}${s.next.area ? ` <span class="hint">${esc(s.next.area)}</span>` : ''}` : '<b>Done.</b> Every part is fitted.'}</div>
      ${s.loc ? `<div class="hint">Find one: ${esc(s.loc.where)}</div>` : ''}
      <div class="acts"><a class="btn primary" href="index.html#${id}">Open in Garage</a><button type="button" class="btn" data-del="${id}">Delete build</button></div>
    </article>`;
  }).join('');
}

$('builds').addEventListener('click', e => {
  const id = e.target.dataset.del; if (!id) return;
  if (e.target.dataset.sure) { delete st.builds[id]; save(st); render(); return; }
  e.target.dataset.sure = '1'; e.target.textContent = 'Tap again to delete';
  setTimeout(() => { if (e.target.isConnected) { delete e.target.dataset.sure; e.target.textContent = 'Delete build'; } }, 3000);
});

render();
