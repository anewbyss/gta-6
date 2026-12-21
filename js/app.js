import { SHOPS, CLASSES } from './data/shops.js';
import { PARTS, STATS, TRAITS } from './data/parts.js';
import { VEHICLES } from './data/vehicles.js';
import { HOW } from './data/locations.js';
import { fits, shopBreakdown, addPart, project, optimize, tasks, tasksText, deltaOf } from './engine.js';
import { load, save as persist, buildFor, resolveCar } from './store.js';
import { locationFor, ranks, roles, potential } from './profile.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '$' + n.toLocaleString('en-US');
const fmt = n => (n > 0 ? '+' : '') + (Math.round(n * 10) / 10);
const plain = s => s.replace(/^'\d+ /, '');
const GAME_ORDER = ['Super', 'Sports', 'Muscle', 'Coupe', 'Sedan', 'SUV', 'Pickup', 'Off-Road', 'Van', 'Motorcycle', 'Emergency', 'Other'];

const st = load();
// Open a specific car from a link like index.html#bloodless-jugular
const fromHash = location.hash.slice(1);
if (fromHash && (fromHash === 'custom' || VEHICLES.some(v => v.id === fromHash))) st.car = fromHash;

const opts = () => ({ ue: st.ue });
const car = () => resolveCar(st);
const b = () => buildFor(st);
const save = () => { b().at = Date.now(); if (!b().sel.length && !Object.keys(b().done).length) delete st.builds[st.car]; persist(st); };
const prune = () => { const c = car(); b().sel = b().sel.filter(id => { const p = PARTS.find(x => x.id === id); return p && fits(p, c, opts()); }); };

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

// ---------- car picker ----------
function carOptions() {
  let html = '';
  for (const g of GAME_ORDER) {
    const list = VEHICLES.filter(v => v.game === g).sort((a, c) => plain(a.name).localeCompare(plain(c.name)));
    if (list.length) html += `<optgroup label="${g}">${list.map(v => `<option value="${v.id}">${esc(v.name)}${v.type !== 'Standard' ? ` (${v.type})` : ''}</option>`).join('')}</optgroup>`;
  }
  $('car').innerHTML = html + '<option value="custom">Enter my own…</option>';
  $('car').value = st.car;
}

function renderResults() {
  const q = $('car-q').value.trim().toLowerCase();
  if (!q) { $('results').innerHTML = ''; return; }
  const words = q.split(/\s+/);
  const hits = VEHICLES.filter(v => { const t = `${v.name} ${v.maker} ${v.game} ${v.type}`.toLowerCase(); return words.every(w => t.includes(w)); })
    .sort((a, c) => (plain(c.name).toLowerCase().startsWith(q) - plain(a.name).toLowerCase().startsWith(q)) || a.name.localeCompare(c.name))
    .slice(0, 12);
  $('results').innerHTML = hits.length
    ? hits.map(v => `<button type="button" role="option" data-pick="${v.id}"><b>${esc(v.name)}</b><span class="mini">Spd ${v.spd} · Acc ${v.acc}<br>Asp ${v.asp} · Off ${v.off}</span><small>${esc(v.maker)} · ${v.game}${v.type !== 'Standard' ? ` · ${v.type}` : ''}</small></button>`).join('')
    : '<div class="none">No match. Try a shorter name, or pick "Enter my own…" in the list below.</div>';
}

function selectCar(id) {
  st.car = id; $('car-q').value = ''; renderResults();
  history.replaceState(null, '', '#' + id);
  renderCarPicker(); renderTraits(); render();
  $('car-name').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

function renderCarPicker() {
  carOptions();
  const c = car(), custom = st.car === 'custom';
  const game = custom ? null : VEHICLES.find(v => v.id === st.car);
  $('car-name').textContent = c.name;
  $('car-meta').textContent = custom ? 'Your own entry.' : `${c.maker} · ${c.game} · ${c.type} vehicle`;
  const loc = custom ? null : locationFor(c);
  $('car-where').innerHTML = loc ? `<b>Where to find it:</b> ${esc(loc.where)} <small>(${HOW[loc.how]})</small>${loc.note ? ` <small>${esc(loc.note)}</small>` : ''}` : '';
  $('ue').checked = st.ue;
  $('custom').hidden = !custom;
  $('c-name').value = st.custom.name;
  $('stat-hint').textContent = custom ? 'Copy the five bars from the car\'s stats card, or scan a screenshot.' : 'Loaded from the game. Change any number to match your car, for example after parts you already fitted.';
  $('c-classes').innerHTML = CLASSES.map(([id, n]) => `<button type="button" data-cls="${id}" aria-pressed="${c.classes.includes(id)}">${n}</button>`).join('');
  $('c-stats').innerHTML = STATS.map(([id, n]) => {
    const changed = game && c[id] !== game[id];
    return `<label class="fld">${n}<input type="number" id="c-${id}" class="${changed ? 'changed' : ''}" min="0" max="10" step="0.1" inputmode="decimal" value="${c[id]}"></label>`;
  }).join('');
  $('reset-stats').hidden = custom || !st.ovr[st.car];
  const rat = st.rat[st.car] || {};
  $('r-road').value = rat.road ?? ''; $('r-off').value = rat.off ?? '';
}

// ---------- profile ----------
function renderProfile() {
  const c = car(), custom = st.car === 'custom';
  $('roles').innerHTML = roles(c).map(([t, d]) => `<div><b>${esc(t)}</b><span>${esc(d)}</span></div>`).join('');
  const rk = custom ? null : ranks(c, VEHICLES);
  const pot = potential(c, PARTS, opts());
  $('ranks').innerHTML = STATS.map(([id, n]) => {
    const p = pot[id];
    return `<tr><td>${n}</td><td><b>${(+c[id]).toFixed(1)}</b></td>
      <td>${rk ? `#${rk[id].rank} of ${rk[id].of} <small>${esc(c.game)}</small>` : '<small>n/a</small>'}</td>
      <td>${p.gain > 0 ? `<b>${p.value.toFixed(1)}</b> <small class="up">${p.est ? '≈' : ''}+${p.gain}</small><br><small>${money(p.cost)}${p.unpriced ? ` + ${p.unpriced} unpriced` : ''}</small>` : '<small>No known parts raise it</small>'}</td></tr>`;
  }).join('');
}

// ---------- build ----------
function renderStats() {
  const c = car(); const r = project(c, b().sel, PARTS);
  $('bars').innerHTML = STATS.map(([id, n]) => {
    const base = +c[id] || 0, a = r.stats[id], d = Math.round((a - base) * 10) / 10;
    return `<div class="bar"><span>${n}</span><span class="track">
      <i class="new ${d < 0 ? 'less' : ''}" style="width:${Math.max(a, base) * 10}%"></i><i class="base" style="width:${Math.min(a, base) * 10}%"></i></span>
      <span class="val">${a.toFixed(1)}${d ? ` <small class="${d > 0 ? 'up' : 'dn'}">${r.est[id] ? '≈' : ''}${fmt(d)}</small>` : ''}</span></div>`;
  }).join('');
  $('sum').innerHTML = `<span><b>${money(r.cost)}</b> known cost</span><span><b>${b().sel.length}</b> parts</span>`
    + (r.unpriced ? `<span><b>${r.unpriced}</b> with unpublished prices</span>` : '');
}

function renderTraits() {
  $('traits').innerHTML = TRAITS.map(t => `<button type="button" data-trait="${t.id}" aria-pressed="${b().traits.includes(t.id)}">${t.name}</button>`).join('');
  $('budget').value = b().budget;
  $('opt-msg').textContent = '';
}

function renderShops() {
  const c = car(), o = opts(), sel = b().sel;
  const everywhere = PARTS.filter(p => p.shops === 'all' && fits(p, c, o));
  const list = shopBreakdown(c, SHOPS, PARTS, o);
  const card = (title, meta, tags, parts) => `<div class="shop"><h3>${esc(title)}${tags}</h3><div class="meta">${esc(meta)}</div>
    ${parts.map(p => partRow(p, sel.includes(p.id))).join('')}</div>`;
  $('shops').innerHTML = card('Any mod shop', 'Performance basics sold everywhere. The route sends you to your specialist.', '', everywhere)
    + list.map(({ shop, specialist, parts }) => card(shop.name, `${shop.spec} · ${shop.area}`,
      (specialist ? '<span class="tag sun">Your specialist</span>' : '') + (shop.ue ? '<span class="tag">Ultimate</span>' : ''), parts)).join('')
    + (st.ue ? '' : '<p class="hint">Turn on Ultimate Edition above to see Rideout Customs and One-Eyed Willie\'s.</p>');
}

function renderTasks() {
  const c = car(), done = b().done;
  const steps = tasks(c, b().sel, PARTS, SHOPS, opts());
  if (steps.length === 1) { $('steps').innerHTML = '<li class="empty">Tick some parts or press Quick optimize to build a route.</li>'; return; }
  $('steps').innerHTML = steps.map(s => {
    if (!s.items) {
      return `<li class="${done.prep ? 'done' : ''}"><h3>${esc(s.title)}</h3>
        <label class="${done.prep ? 'got' : ''}"><input type="checkbox" data-done="prep" ${done.prep ? 'checked' : ''}><span>${esc(s.detail)}</span><span></span></label></li>`;
    }
    const keys = s.items.map(p => `${s.id}:${p.id}`); const all = keys.every(k => done[k]);
    return `<li class="${all ? 'done' : ''}"><h3>${esc(s.title)}</h3><div class="meta">${esc(s.area)} · ${money(s.cost)}${s.unpriced ? ` + ${s.unpriced} unpriced` : ''}</div><ul>
      ${s.items.map(p => { const k = `${s.id}:${p.id}`; return `<li><label class="${done[k] ? 'got' : ''}"><input type="checkbox" data-done="${k}" ${done[k] ? 'checked' : ''}><span>${esc(p.name)}</span><span>${p.cost != null ? money(p.cost) : ''}</span></label></li>`; }).join('')}
    </ul></li>`;
  }).join('');
}

function render() { prune(); renderProfile(); renderStats(); renderShops(); renderTasks(); save(); }

// ---------- read stats from a picture (photo of the TV or a screenshot) ----------
let scanned = null;
const crop = { file: null, bmp: null, rot: 0, rect: null, drag: null };

function drawCrop() {
  const cv = $('crop-cv'); if (!cv || !crop.bmp) return;
  const turned = crop.rot % 180 !== 0;
  const W = turned ? crop.bmp.height : crop.bmp.width, H = turned ? crop.bmp.width : crop.bmp.height;
  const scale = Math.min(1, 1200 / Math.max(W, H));
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const g = cv.getContext('2d');
  g.save(); g.translate(cv.width / 2, cv.height / 2); g.rotate(crop.rot * Math.PI / 180);
  g.drawImage(crop.bmp, -crop.bmp.width * scale / 2, -crop.bmp.height * scale / 2, crop.bmp.width * scale, crop.bmp.height * scale); g.restore();
  if (crop.rect) {
    const [x0, y0, x1, y1] = crop.rect.map((v, i) => v * (i % 2 ? cv.height : cv.width));
    g.fillStyle = 'rgba(0,0,0,.55)';
    g.fillRect(0, 0, cv.width, y0); g.fillRect(0, y1, cv.width, cv.height - y1); g.fillRect(0, y0, x0, y1 - y0); g.fillRect(x1, y0, cv.width - x1, y1 - y0);
    g.strokeStyle = '#ffd23f'; g.lineWidth = Math.max(3, cv.width / 200); g.strokeRect(x0, y0, x1 - x0, y1 - y0);
  }
  $('crop-hint').textContent = crop.rect ? 'Only the boxed area will be read. Drag again to redo it.' : 'Optional: drag a box around the stats card for a faster, more reliable read. Otherwise the app looks for it.';
}

async function openCrop(file) {
  const { loadBitmap } = await import('./ocr.js');
  crop.file = file; crop.rot = 0; crop.rect = null;
  try { crop.bmp = await loadBitmap(file); } catch { $('scan-out').innerHTML = '<p class="hint">That file couldn\'t be opened as a picture.</p>'; return; }
  $('scan-out').innerHTML = `<div class="crop"><canvas id="crop-cv" aria-label="Your picture. Drag to mark the stats card."></canvas>
    <p class="hint" id="crop-hint"></p>
    <div class="row"><button type="button" class="btn primary" id="crop-read">Read stats</button>
    <button type="button" class="btn" id="crop-rot">Rotate</button><button type="button" class="btn" id="crop-clear">Clear box</button><button type="button" class="btn" id="scan-cancel">Cancel</button></div></div>`;
  drawCrop();
  const cv = $('crop-cv');
  const pos = e => { const r = cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); crop.drag = pos(e); });
  cv.addEventListener('pointermove', e => {
    if (!crop.drag) return; const [x, y] = pos(e), [a, c] = crop.drag;
    crop.rect = [Math.min(a, x), Math.min(c, y), Math.max(a, x), Math.max(c, y)]; drawCrop();
  });
  const end = () => { if (crop.rect && ((crop.rect[2] - crop.rect[0]) < 0.04 || (crop.rect[3] - crop.rect[1]) < 0.04)) crop.rect = null; crop.drag = null; drawCrop(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
}

async function readCrop() {
  const opts = { rot: crop.rot, ...(crop.rect ? { rect: crop.rect } : {}) };
  $('scan-out').insertAdjacentHTML('beforeend', '<div id="scan-busy"><p class="hint">Reading the picture on your phone. This can take 10 to 30 seconds…</p><div class="prog"><i id="scan-prog"></i></div></div>');
  for (const id of ['crop-read', 'crop-rot', 'crop-clear']) $(id).disabled = true;
  try {
    const { scanImage } = await import('./ocr.js');
    const r = await scanImage(crop.file, VEHICLES, p => { const bar = $('scan-prog'); if (bar) bar.style.width = Math.round(Math.min(1, p) * 100) + '%'; }, opts);
    if (!crop.rect && r.rect && r.rect.some((v, i) => v !== [0, 0, 1, 1][i])) { crop.rect = r.rect; }
    showScan(r);
  } catch (err) {
    $('scan-busy')?.remove(); for (const id of ['crop-read', 'crop-rot', 'crop-clear']) if ($(id)) $(id).disabled = false;
    $('scan-out').insertAdjacentHTML('beforeend', `<p class="hint">The text reader couldn't start (${esc(err.message || 'blocked')}). It downloads once from a public CDN, which some previews block. It works on the hosted app. You can still type the numbers in below.</p>`);
  }
}

function showScan(r) {
  scanned = r;
  const keep = crop.bmp ? `<div class="crop"><canvas id="crop-cv" aria-label="The area that was read"></canvas><p class="hint" id="crop-hint"></p></div>` : '';
  if (!r.found && !r.vehicle) {
    $('scan-out').innerHTML = keep + '<p class="hint">Couldn\'t read any stats from that picture. Try again closer up, straight-on and without glare, or drag a box around the stats card. You can also type the numbers in below.</p><div class="row"><button type="button" class="btn" id="scan-retry">Try this picture again</button></div>';
    drawCrop(); return;
  }
  const label = id => STATS.find(s => s[0] === id)[1];
  const unsure = new Set(r.unsure || []);
  const missing = STATS.filter(([id]) => r.stats[id] == null).length;
  $('scan-out').innerHTML = keep + `<div class="scan-res">
    <div><b>${r.vehicle ? esc(r.vehicle.name) : 'Car not recognised'}</b> <small class="hint">${r.vehicle ? `${esc(r.vehicle.maker)} · ${r.vehicle.game}` : 'It will be saved as your own entry; you can name it below.'}</small></div>
    <p class="hint">Check these against the screen.${unsure.size ? ' Yellow boxes are numbers the reader wasn\'t sure about.' : ''}${missing ? ` ${missing} couldn't be read; fill them in or leave them blank to keep the game's value.` : ''}</p>
    <div class="statin">${STATS.map(([id]) => `<label class="fld">${label(id)}<input type="number" id="s-${id}" class="${unsure.has(id) ? 'unsure' : ''}" min="0" max="10" step="0.1" inputmode="decimal" value="${r.stats[id] ?? ''}"></label>`).join('')}
      <label class="fld">Road rating<input type="number" id="s-road" value="${r.rating.road ?? ''}" inputmode="numeric"></label>
      <label class="fld">Off-road rating<input type="number" id="s-roff" value="${r.rating.off ?? ''}" inputmode="numeric"></label></div>
    <div class="row"><button type="button" class="btn primary" id="scan-use">Use these</button><button type="button" class="btn" id="scan-retry">Re-read with a new box</button><button type="button" class="btn" id="scan-cancel">Cancel</button></div>
  </div>`;
  drawCrop();
  if ($('crop-hint')) $('crop-hint').textContent = 'Yellow box: the area that was read.';
}

for (const id of ['photo-file', 'scan-file']) {
  $(id).addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) openCrop(f); });
}

$('scan-out').addEventListener('click', e => {
  const id = e.target.id;
  if (id === 'scan-cancel') { scanned = null; crop.bmp = null; $('scan-out').innerHTML = ''; return; }
  if (id === 'crop-rot') { crop.rot = (crop.rot + 90) % 360; crop.rect = null; drawCrop(); return; }
  if (id === 'crop-clear') { crop.rect = null; drawCrop(); return; }
  if (id === 'crop-read') { readCrop(); return; }
  if (id === 'scan-retry') { const f = crop.file, rot = crop.rot; openCrop(f).then(() => { crop.rot = rot; drawCrop(); }); return; }
  if (id !== 'scan-use' || !scanned) return;
  const read = {};
  for (const [k] of STATS) { const v = parseFloat($('s-' + k).value); if (!Number.isNaN(v)) read[k] = Math.min(10, Math.max(0, v)); }
  const road = parseInt($('s-road').value, 10), off = parseInt($('s-roff').value, 10);
  const car = scanned.vehicle ? scanned.vehicle.id : 'custom';
  if (car === 'custom') Object.assign(st.custom, read);
  else {
    const game = VEHICLES.find(v => v.id === car);
    const o = { ...(st.ovr[car] || {}) };
    for (const [k, v] of Object.entries(read)) { if (v !== game[k]) o[k] = v; else delete o[k]; }
    if (Object.keys(o).length) st.ovr[car] = o; else delete st.ovr[car];
  }
  if (!Number.isNaN(road) || !Number.isNaN(off)) st.rat[car] = { ...(st.rat[car] || {}), ...(Number.isNaN(road) ? {} : { road }), ...(Number.isNaN(off) ? {} : { off }) };
  scanned = null; crop.bmp = null; $('scan-out').innerHTML = '';
  selectCar(car);
});

// ---------- events ----------
$('car').addEventListener('change', e => selectCar(e.target.value));
$('results').addEventListener('click', e => { const t = e.target.closest('[data-pick]'); if (t) selectCar(t.dataset.pick); });
$('car-q').addEventListener('input', renderResults);
$('car-q').addEventListener('keydown', e => { if (e.key === 'Enter') { const t = $('results').querySelector('[data-pick]'); if (t) { e.preventDefault(); selectCar(t.dataset.pick); } } });
$('reset-stats').addEventListener('click', () => { delete st.ovr[st.car]; renderCarPicker(); render(); });
$('ue').addEventListener('change', e => { st.ue = e.target.checked; render(); });
$('c-name').addEventListener('input', e => { st.custom.name = e.target.value; $('car-name').textContent = car().name; persist(st); });
$('c-classes').addEventListener('click', e => {
  const t = e.target.closest('[data-cls]'); if (!t) return;
  const id = t.dataset.cls; const cl = car().classes;
  const next = cl.includes(id) ? cl.filter(x => x !== id) : [...cl, id];
  if (!next.length) return;
  if (st.car === 'custom') st.custom.classes = next; else st.cls[st.car] = next;
  t.setAttribute('aria-pressed', next.includes(id)); render();
});
$('c-stats').addEventListener('input', e => {
  const id = e.target.id.slice(2); const v = parseFloat(e.target.value);
  if (Number.isNaN(v)) return;
  const val = Math.min(10, Math.max(0, v));
  if (st.car === 'custom') st.custom[id] = val;
  else {
    const game = VEHICLES.find(x => x.id === st.car);
    const o = { ...(st.ovr[st.car] || {}) };
    if (val === game[id]) delete o[id]; else o[id] = val;
    if (Object.keys(o).length) st.ovr[st.car] = o; else delete st.ovr[st.car];
    e.target.classList.toggle('changed', val !== game[id]);
    $('reset-stats').hidden = !st.ovr[st.car];
  }
  renderProfile(); renderStats(); persist(st);
});
for (const k of ['road', 'off']) {
  $('r-' + k).addEventListener('input', e => {
    const v = parseInt(e.target.value, 10); const r = { ...(st.rat[st.car] || {}) };
    if (Number.isNaN(v)) delete r[k]; else r[k] = v;
    if (Object.keys(r).length) st.rat[st.car] = r; else delete st.rat[st.car];
    persist(st);
  });
}
$('traits').addEventListener('click', e => {
  const t = e.target.closest('[data-trait]'); if (!t) return;
  const id = t.dataset.trait; const tr = b().traits;
  b().traits = tr.includes(id) ? tr.filter(x => x !== id) : [...tr, id];
  t.setAttribute('aria-pressed', b().traits.includes(id)); persist(st);
});
$('budget').addEventListener('input', e => { b().budget = e.target.value; persist(st); });
$('opt').addEventListener('click', () => {
  if (!b().traits.length) { $('opt-msg').textContent = 'Pick at least one thing for the car to be good at.'; return; }
  const budget = Math.max(0, parseInt(b().budget, 10) || 0);
  b().sel = optimize(car(), b().traits, TRAITS, PARTS, opts(), budget); b().done = {};
  const r = project(car(), b().sel, PARTS);
  $('opt-msg').textContent = b().sel.length
    ? `Picked ${b().sel.length} parts for ${money(r.cost)}${r.unpriced ? ` plus ${r.unpriced} with unpublished prices` : ''}. Your route is below.`
    : 'Nothing available improves those traits for this car within that budget.';
  render();
});
$('clear').addEventListener('click', () => { b().sel = []; b().done = {}; $('opt-msg').textContent = ''; render(); });
$('shops').addEventListener('change', e => {
  const id = e.target.dataset.part; if (!id) return;
  b().sel = e.target.checked ? addPart(b().sel, id, PARTS) : b().sel.filter(x => x !== id); render();
});
$('steps').addEventListener('change', e => {
  const k = e.target.dataset.done; if (!k) return;
  if (e.target.checked) b().done[k] = 1; else delete b().done[k];
  renderTasks(); save();
});
$('copy').addEventListener('click', async () => {
  const text = tasksText(car(), tasks(car(), b().sel, PARTS, SHOPS, opts()));
  try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; }
  catch { $('copy').textContent = 'Copy blocked'; }
  setTimeout(() => { $('copy').textContent = 'Copy plan'; }, 1800);
});
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id && id !== st.car && (id === 'custom' || VEHICLES.some(v => v.id === id))) selectCar(id); });

renderCarPicker(); renderTraits(); render();
