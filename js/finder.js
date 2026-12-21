import { LOCATIONS, HOW, TIPS } from './data/locations.js';
import { VEHICLES } from './data/vehicles.js';
import { vehicleFor } from './profile.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rows = LOCATIONS.map(l => ({ ...l, v: vehicleFor(l, VEHICLES) }));
let how = 'all';
try { how = sessionStorage.getItem('g6finder') || 'all'; } catch { /* ignore */ }

$('tips').innerHTML = TIPS.map(t => `<li>${esc(t)}</li>`).join('');

function render() {
  const cats = [['all', 'All'], ...Object.entries(HOW)];
  $('filters').innerHTML = cats.map(([k, n]) => `<button type="button" data-how="${k}" aria-pressed="${k === how}">${esc(n)}</button>`).join('');
  const words = $('q').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = rows.filter(r => (how === 'all' || r.how === how)
    && words.every(w => `${r.name} ${r.where} ${r.v ? r.v.game : ''}`.toLowerCase().includes(w)));
  $('count').textContent = `${list.length} of ${rows.length} cars`;
  $('list').innerHTML = list.map(r => `<article class="loc">
    <span class="how ${r.how}">${esc(HOW[r.how])}</span>
    <h3>${esc(r.name)}</h3>
    <div>${esc(r.where)}</div>
    ${r.note ? `<div class="hint">${esc(r.note)}</div>` : ''}
    ${r.v ? `<div class="mini">${esc(r.v.game)} · Speed ${r.v.spd} · Accel ${r.v.acc} · Asphalt ${r.v.asp} · Off-road ${r.v.off} · Strength ${r.v.str}</div>
      <a href="index.html#${r.v.id}">Plan a build for it</a>` : ''}
  </article>`).join('') || '<p class="hint">No cars match. Try fewer words.</p>';
}

$('q').addEventListener('input', render);
$('filters').addEventListener('click', e => {
  const t = e.target.closest('[data-how]'); if (!t) return;
  how = t.dataset.how; try { sessionStorage.setItem('g6finder', how); } catch { /* ignore */ }
  render();
});
addEventListener('claude:export', e => e.detail.setRows('#list', rows.map(r => ({ Car: r.name, How: HOW[r.how], Where: r.where, Note: r.note || '' }))));
render();
