// Read a car's stats from a screenshot of the game's vehicle stats card.
// The image never leaves the device: OCR runs in the browser with Tesseract.js.
// parseStatsText() is pure and unit-tested; scanImage() needs a browser.

const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';

// Label patterns, most specific first. Each captures the text after the label.
const LABELS = [
  ['off', /off[\s-]*road(?:\s*handling)?|handling\s*\(?\s*off[\s-]*road\s*\)?|dirt\s*handling/],
  ['asp', /asphalt(?:\s*handling)?|handling\s*\(?\s*asphalt\s*\)?|road\s*handling|on[\s-]*road\s*handling/],
  ['acc', /acceleration|accel/],
  ['spd', /top\s*speed|speed/],
  ['str', /strength/],
];

// OCR often swaps look-alike characters inside numbers.
const fixDigits = s => s.replace(/[oO]/g, '0').replace(/[lI|]/g, '1').replace(/[sS$]/g, '5').replace(/[&B]/g, '8').replace(/,/g, '.');

// Turns an OCR'd number into a stat out of 10, or null.
export function toStat(raw) {
  if (raw == null) return null;
  const m = fixDigits(String(raw)).match(/\d+(?:\.\d+)?/);
  if (!m) return null;
  let v = parseFloat(m[0]);
  if (!m[0].includes('.') && v > 10 && v <= 100) v = v / 10; // "49" read without its dot
  return v >= 0 && v <= 10 ? Math.round(v * 10) / 10 : null;
}

// Last plausible stat number in a piece of text.
export function lastNumber(s) {
  const toks = (String(s).match(/[\dOoIl|&B$]?[\dOoIl]*(?:\d[\dOoIl]*)?(?:[.,]\s?[\dOo])?/g) || []).filter(t => /\d/.test(t));
  const dec = toks.filter(t => /[.,]/.test(t));
  for (const t of [...dec.reverse(), ...toks.filter(t => !/[.,]/.test(t)).reverse()]) {
    const v = toStat(t.replace(/\s/g, ''));
    if (v != null) return v;
  }
  return null;
}

const norm = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

// Best vehicle name match in the text. Needs every word of the name; longer names win
// (so "Bloodless Jugular" beats "Jugular").
export function matchVehicle(text, vehicles) {
  const t = ' ' + norm(text).replace(/'/g, '') + ' ';
  let best = null;
  for (const v of vehicles) {
    const words = norm(v.name).replace(/'/g, '').split(' ').filter(Boolean);
    const maker = norm(v.maker || '');
    const hit = words.every(w => t.includes(' ' + w + ' '));
    if (!hit) continue;
    const score = words.join(' ').length + (maker && t.includes(' ' + maker + ' ') ? 3 : 0) + (t.includes(' ' + words.join(' ') + ' ') ? 5 : 0);
    if (!best || score > best.score) best = { v, score };
  }
  return best ? best.v : null;
}

// Rebuild text rows from word boxes ({text, bbox:{x0,y0,x1,y1}}). Tesseract's own layout often
// puts the right-hand column of numbers in a separate block, away from their labels.
export function rowsFromWords(words) {
  const ws = words.filter(w => w.text && w.text.trim()).map(w => ({ t: w.text.trim(), x: w.bbox.x0, cx: (w.bbox.x0 + w.bbox.x1) / 2, cy: (w.bbox.y0 + w.bbox.y1) / 2, h: w.bbox.y1 - w.bbox.y0, ln: w.ln }));
  if (!ws.length) return '';
  const hs = ws.map(w => w.h).sort((a, b) => a - b); const mh = hs[hs.length >> 1] || 10;
  // A photo taken at an angle tilts every row. Estimate the tilt from words Tesseract put on
  // the same line, then compare rows after removing it.
  const byLine = {};
  for (const w of ws) if (w.ln != null) (byLine[w.ln] ||= []).push(w);
  const slopes = Object.values(byLine).filter(l => l.length > 1).map(l => {
    l.sort((a, b) => a.cx - b.cx); const a = l[0], b = l[l.length - 1];
    return b.cx - a.cx > mh * 3 ? (b.cy - a.cy) / (b.cx - a.cx) : null;
  }).filter(v => v != null && Math.abs(v) < 0.25).sort((a, b) => a - b);
  const slope = slopes.length ? slopes[slopes.length >> 1] : 0;
  for (const w of ws) w.cy -= slope * w.cx;
  ws.sort((a, b) => a.cy - b.cy);
  const rows = [];
  for (const w of ws) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(w.cy - row.cy) < mh * 0.6) { row.ws.push(w); row.cy = (row.cy * (row.ws.length - 1) + w.cy) / row.ws.length; }
    else rows.push({ cy: w.cy, ws: [w] });
  }
  return rows.map(r => r.ws.sort((a, b) => a.x - b.x).map(w => w.t).join(' ')).join('\n');
}

const ANCHORS = ['SPEED', 'ACCELERATION', 'HANDLING', 'ASPHALT', 'STRENGTH', 'RATING', 'OFFROAD'];
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
export const isAnchor = (t, extra = []) => {
  const u = t.toUpperCase().replace(/[^A-Z]/g, '');
  return u.length >= 4 && (ANCHORS.some(a => lev(u, a) <= Math.floor(a.length / 3)) || extra.includes(u));
};
// Distinctive words from vehicle names (e.g. JUGULAR) also mark the card.
export const nameWords = vehicles => [...new Set(vehicles.flatMap(v => v.name.toUpperCase().replace(/[^A-Z ]/g, '').split(' ')).filter(x => x.length >= 5))];

// Where the stats card probably is, from stat labels found in a first, rough pass over a
// whole photo. Returns [x0,y0,x1,y1] in 0..1 of that image, or null. The values sit to the
// right of the labels, so the box is stretched that way.
export function anchorRect(words, w, h, extra = [], stretch = 1.3) {
  const a = words.filter(x => x.text && isAnchor(x.text, extra)).map(x => x.bbox);
  if (a.length < 2) return null;
  const x0 = Math.min(...a.map(b => b.x0)), x1 = Math.max(...a.map(b => b.x1));
  const y0 = Math.min(...a.map(b => b.y0)), y1 = Math.max(...a.map(b => b.y1));
  const th = Math.max(...a.map(b => b.y1 - b.y0));
  const bw = Math.max(x1 - x0, th * 8);
  const r = [x0 - th * 2, y0 - th * 5, x1 + bw * stretch, y1 + th * (a.length < 4 ? 10 : 3)];
  return [Math.max(0, r[0] / w), Math.max(0, r[1] / h), Math.min(1, r[2] / w), Math.min(1, r[3] / h)];
}

// Words from a Tesseract.js result (v5 shape), if present.
export function wordsOf(data) {
  const out = []; let n = 0;
  for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) { n++; for (const w of l.words || []) out.push({ ...w, ln: n }); }
  return out;
}

export function parseStatsText(text, vehicles = []) {
  const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const stats = {}; const unsure = [];
  const lower = lines.map(l => l.toLowerCase());
  for (let i = 0; i < lower.length; i++) {
    const line = lower[i];
    if (/rating/.test(line)) continue;
    for (const [id, re] of LABELS) {
      if (stats[id] != null) continue;
      const m = line.match(re);
      if (!m) continue;
      const after = line.slice(m.index + m[0].length);
      // The value sits at the right end of the row; stat bars can leave junk characters
      // in between, so take the last number on the line (decimals first), else the next line.
      let v = lastNumber(after), src = after;
      if (v == null && i + 1 < lower.length && !LABELS.some(([, r]) => r.test(lower[i + 1]))) { v = lastNumber(lower[i + 1]); src = lower[i + 1]; }
      if (v != null) { stats[id] = v; if (!/\d[.,]\s?\d/.test(src)) unsure.push(id); }
      break; // one label per line
    }
  }
  // Ratings: labelled ("Asphalt Rating 728", "Off-Road Rating 394") or "RATING 261 / 394".
  const all = lower.join('\n');
  const rating = {};
  const road = all.match(/(?:asphalt|road|street)\s*rating[^\d]{0,6}(\d{2,4})/);
  const off = all.match(/off[\s-]*road\s*rating[^\d]{0,6}(\d{2,4})/);
  if (off) rating.off = +off[1];
  if (road && !(off && road.index === off.index + off[0].indexOf('road'))) rating.road = +road[1];
  if (rating.road == null && rating.off == null) {
    const pair = all.match(/rating[^\d]{0,6}(\d{2,4})\s*[\/|]\s*(\d{2,4})/);
    if (pair) { rating.off = +pair[1]; rating.road = +pair[2]; } // the card shows off-road / road
  }
  const vehicle = vehicles.length ? matchVehicle(text, vehicles) : null;
  return { stats, rating, vehicle, found: Object.keys(stats).length, unsure };
}

// ---------- image clean-up (works for screenshots and for phone photos of a TV) ----------

export const toGray = rgba => {
  const g = new Uint8ClampedArray(rgba.length / 4);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (rgba[i] * 77 + rgba[i + 1] * 150 + rgba[i + 2] * 29) >> 8;
  return g;
};

// Bradley adaptive threshold: each pixel is compared with the average of its neighbourhood,
// which copes with glare and uneven screen brightness. Returns 0 (ink) / 255 (paper).
// invert: treat light text on a dark background (the game's look) as the ink.
export function bradley(gray, w, h, { invert = true, win = Math.max(15, Math.round(w / 14)), t = 0.18 } = {}) {
  const src = invert ? gray.map(v => 255 - v) : gray;
  const ii = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) { row += src[y * w + x]; ii[(y + 1) * (w + 1) + x + 1] = ii[y * (w + 1) + x + 1] + row; }
  }
  const out = new Uint8ClampedArray(w * h); const r = win >> 1;
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h - 1, y + r);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w - 1, x + r);
      const n = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum = ii[(y1 + 1) * (w + 1) + x1 + 1] - ii[y0 * (w + 1) + x1 + 1] - ii[(y1 + 1) * (w + 1) + x0] + ii[y0 * (w + 1) + x0];
      out[y * w + x] = src[y * w + x] * n < sum * (1 - t) ? 0 : 255;
    }
  }
  return out;
}

// Remove ink blobs that can't be text: long flat stat bars and tiny specks. bin: 0 = ink.
export function cleanBlobs(bin, w, h) {
  const lab = new Int32Array(w * h).fill(-1); const stack = []; const blobs = [];
  for (let i = 0; i < bin.length; i++) {
    if (bin[i] || lab[i] >= 0) continue;
    const id = blobs.length; let x0 = w, y0 = h, x1 = 0, y1 = 0, n = 0;
    lab[i] = id; stack.push(i);
    while (stack.length) {
      const p = stack.pop(), x = p % w, y = (p - x) / w; n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const q of [p - 1, p + 1, p - w, p + w]) {
        if (q < 0 || q >= bin.length || bin[q] || lab[q] >= 0) continue;
        if ((q === p - 1 && x === 0) || (q === p + 1 && x === w - 1)) continue;
        lab[q] = id; stack.push(q);
      }
    }
    blobs.push({ x0, y0, x1, y1, n });
  }
  const hs = blobs.filter(b => b.n > 20).map(b => b.y1 - b.y0 + 1).sort((a, b) => a - b);
  const th = hs[hs.length >> 1] || 10; // typical glyph height
  const drop = blobs.map(b => {
    const bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1;
    return (bw > bh * 5 && bw > w * 0.08) // stat bar
      || b.n < th * th * 0.04 // speck
      || (bh > th * 3 && bw > th * 3 && b.n / (bw * bh) < 0.08); // big sparse texture
  });
  const out = bin.slice();
  for (let i = 0; i < out.length; i++) if (lab[i] >= 0 && drop[lab[i]]) out[i] = 255;
  return out;
}

export function median(gray) {
  const hist = new Uint32Array(256); for (const v of gray) hist[v]++;
  let acc = 0; for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= gray.length / 2) return i; }
  return 255;
}

// Decode with the photo's EXIF rotation applied.
export const loadBitmap = file => createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file));

// Crop (rect in 0..1 of the rotated image), rotate (0/90/180/270) and scale so the text is a
// good size for OCR. A slight blur removes the screen-pixel pattern (moiré) in TV photos.
export function renderCrop(bmp, { rect = [0, 0, 1, 1], rot = 0, width = 1600 } = {}) {
  const turned = rot % 180 !== 0;
  const W = turned ? bmp.height : bmp.width, H = turned ? bmp.width : bmp.height;
  const full = document.createElement('canvas'); full.width = W; full.height = H;
  const f = full.getContext('2d');
  f.translate(W / 2, H / 2); f.rotate(rot * Math.PI / 180); f.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
  const [x0, y0, x1, y1] = rect;
  const sw = Math.max(8, (x1 - x0) * W), sh = Math.max(8, (y1 - y0) * H);
  const scale = Math.min(3, width / sw);
  const c = document.createElement('canvas'); c.width = Math.round(sw * scale); c.height = Math.round(sh * scale);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.filter = `grayscale(1) blur(${Math.max(0.6, Math.min(2, (1 / scale) * 0.9)).toFixed(2)}px)`;
  g.drawImage(full, x0 * W, y0 * H, sw, sh, 0, 0, c.width, c.height);
  return c;
}

// Versions of the image to try, best first.
export function variants(canvas) {
  const { width: w, height: h } = canvas;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const gray = toGray(g.getImageData(0, 0, w, h).data);
  const darkBg = median(gray) < 128;
  const make = px => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const img = c.getContext('2d').createImageData(w, h);
    for (let i = 0; i < px.length; i++) { const v = px[i]; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    c.getContext('2d').putImageData(img, 0, 0); return c;
  };
  const inv = gray.map(v => 255 - v);
  return [
    make(cleanBlobs(bradley(gray, w, h, { invert: darkBg, t: 0.3 }), w, h)),
    make(cleanBlobs(bradley(gray, w, h, { invert: darkBg, t: 0.18 }), w, h)),
    make(darkBg ? inv : gray),
    make(cleanBlobs(bradley(gray, w, h, { invert: !darkBg, t: 0.25 }), w, h)),
  ];
}

let workerPromise = null;
function loadScript(src) {
  return new Promise((res, rej) => {
    if (window.Tesseract) return res();
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load the text reader.'));
    document.head.append(s);
  });
}

async function readAll(worker, canvas, vehicles, onPass) {
  const tries = variants(canvas);
  let best = null; const texts = []; const allWords = [];
  for (let i = 0; i < tries.length; i++) {
    onPass(i, tries.length);
    const { data } = await worker.recognize(tries[i], {}, { text: true, blocks: true });
    const words = wordsOf(data); allWords.push(...words);
    const text = words.length ? rowsFromWords(words) + '\n' + data.text : data.text;
    texts.push(text);
    const r = parseStatsText(text, vehicles);
    if (!best || r.found > best.found || (r.found === best.found && Object.keys(r.rating).length > Object.keys(best.rating).length)) best = { ...r, vehicle: r.vehicle || best?.vehicle };
    else if (!best.vehicle && r.vehicle) best.vehicle = r.vehicle;
    if (best.found === 5 && best.vehicle && Object.keys(best.rating).length) break;
  }
  for (const t of texts) { // fill gaps from the other passes
    const r = parseStatsText(t, vehicles);
    for (const [k, v] of Object.entries(r.stats)) if (best.stats[k] == null) best.stats[k] = v;
    for (const [k, v] of Object.entries(r.rating)) if (best.rating[k] == null) best.rating[k] = v;
  }
  best.found = Object.keys(best.stats).length;
  return { best, text: texts.join('\n---\n'), words: allWords };
}

// Reads a screenshot or a phone photo of the screen. opts: { rect, rot } from the crop step.
// With no crop, a rough first pass finds the stats card and a second pass reads it up close.
export async function scanImage(file, vehicles, onProgress = () => {}, opts = {}) {
  await loadScript(TESSERACT_URL);
  let pass = 0, passes = 1;
  if (!workerPromise) {
    workerPromise = window.Tesseract.createWorker('eng', 1, {
      logger: m => { if (m.status === 'recognizing text') onProgress((pass + m.progress) / passes); },
    });
  }
  const worker = await workerPromise;
  const bmp = await loadBitmap(file);
  const rect = opts.rect || [0, 0, 1, 1];
  const canvas = renderCrop(bmp, { ...opts, rect });
  let out = await readAll(worker, canvas, vehicles, (i, n) => { pass = i; passes = n; });
  const whole = rect.every((v, i) => v === [0, 0, 1, 1][i]);
  if (out.best.found < 5 && whole) {
    // The values sit an unknown distance right of the labels, so try a tight box, then a wide one.
    for (const stretch of [1.3, 1.8]) {
      const r = anchorRect(out.words, canvas.width, canvas.height, nameWords(vehicles), stretch);
      if (!r || (r[2] - r[0]) * (r[3] - r[1]) > 0.8) break;
      const close = await readAll(worker, renderCrop(bmp, { ...opts, rect: r }), vehicles, (i, n) => { pass = i; passes = n; });
      if (close.best.found > out.best.found || (close.best.found === out.best.found && out.rect)) {
        if (!close.best.vehicle) close.best.vehicle = out.best.vehicle;
        for (const [k, v] of Object.entries(out.best.rating)) if (close.best.rating[k] == null) close.best.rating[k] = v;
        out = { ...close, words: out.words, text: close.text + '\n===\n' + out.text, rect: r };
      }
      if (out.best.found === 5) break;
    }
  }
  return { ...out.best, text: out.text, rect: out.rect || rect };
}
