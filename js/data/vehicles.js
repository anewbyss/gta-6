// Starter presets with base stats from the in-game vehicle panel (out of 10),
// as reported by GTABase, HTH Gaming and Gameta (Dec 2026).
// spd = Speed, acc = Acceleration, asp = Asphalt Handling, off = Off-Road Handling, str = Strength.
// Any other car: pick "Enter my own" and copy the five bars from the game.
export const VEHICLES = [
  { id: 'sultan', name: 'Emperor Sultan', classes: ['tuner', 'sports'], spd: 4.9, acc: 6.1, asp: 4.4, off: 4.5, str: 3.0 },
  { id: 'ganado70', name: "Vapid '70 Ganado", classes: ['muscle', 'retro'], spd: 4.7, acc: 5.3, asp: 3.6, off: 4.5, str: 3.0 },
  { id: 'cypher', name: 'Übermacht Cypher', classes: ['tuner'], spd: 6.5, acc: 7.2, asp: 4.9, off: 4.5, str: 3.0 },
  { id: 'sentinel85', name: "Übermacht '85 Sentinel", classes: ['tuner', 'retro'], spd: 4.7, acc: 4.9, asp: 4.2, off: 3.7, str: 3.0 },
];
