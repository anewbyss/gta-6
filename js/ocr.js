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
const fixDigits = s => s.replace(/[oO]/g, '0').replace(/[lI|]/g, '1').replace(/[sS]/g, '5').replace(/,/g, '.');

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
  const toks = (String(s).match(/[\dOoIl|]*\d[\dOoIl]*(?:[.,]\s?[\dOo])?/g) || []).filter(t => /\d/.test(t));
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

export function parseStatsText(text, vehicles = []) {
  const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const stats = {};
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
      let v = lastNumber(after);
      if (v == null && i + 1 < lower.length && !LABELS.some(([, r]) => r.test(lower[i + 1]))) v = lastNumber(lower[i + 1]);
      if (v != null) stats[id] = v;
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
  return { stats, rating, vehicle, found: Object.keys(stats).length };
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

// Light clean-up: upscale small screenshots and make text dark-on-light for OCR.
async function prepare(file) {
  const img = await createImageBitmap(file);
  const scale = img.width < 1600 ? 2 : 1;
  const c = document.createElement('canvas');
  c.width = img.width * scale; c.height = img.height * scale;
  const g = c.getContext('2d');
  g.filter = 'grayscale(1) invert(1) contrast(1.6)';
  g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

export async function scanImage(file, vehicles, onProgress = () => {}) {
  await loadScript(TESSERACT_URL);
  if (!workerPromise) {
    workerPromise = window.Tesseract.createWorker('eng', 1, {
      logger: m => { if (m.status === 'recognizing text') onProgress(m.progress); },
    });
  }
  const worker = await workerPromise;
  const canvas = await prepare(file);
  let { data } = await worker.recognize(canvas);
  let out = parseStatsText(data.text, vehicles);
  if (out.found < 3) { // try the original colours too
    ({ data } = await worker.recognize(file));
    const alt = parseStatsText(data.text, vehicles);
    if (alt.found > out.found) out = alt;
    if (!out.vehicle && alt.vehicle) out.vehicle = alt.vehicle;
  }
  return { ...out, text: data.text };
}
