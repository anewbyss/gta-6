// Upgrade catalog.
// shops: shop ids that sell it, or 'all' (sold at every mod shop; the app routes you to your
//        car's specialist).
// fits:  'car' | 'bike' | 'any' | [vehicle classes].
// group: only one part per group can be fitted (tires, suspension, wheel kit, etc.).
// fx:    stat changes. A number is a value a guide measured on the car in `on`; 'up' / 'down'
//        means guides confirm the direction but publish no number (the app estimates ±0.5
//        and marks it with ≈).
// style: counts toward the "Flashy" trait.
export const PARTS = [
  // ---- Performance: sold everywhere ----
  { id: 'engine4', name: 'Engine Stage 4 (Full Engine 5/5)', shops: 'all', fits: 'any', group: 'engine', cost: 7200,
    fx: { spd: 0.6, acc: 1.2, off: 0.4 }, on: "'55 Stanier" },
  { id: 'trans', name: 'Top transmission tier', shops: 'all', fits: 'any', group: 'trans', cost: null,
    fx: { acc: 'up' }, note: 'Menus list it; no guide has published stat numbers yet.' },
  { id: 'nitrous', name: 'Nitrous boost', shops: 'all', fits: 'any', group: 'boost', cost: 5000,
    fx: { spd: 0.7, acc: 0.3 }, note: 'Gas cars. Some cars get a turbo or supercharger in this slot instead.' },
  { id: 'kers', name: 'KERS boost', shops: 'all', fits: 'any', group: 'boost', cost: 6500,
    fx: { acc: 'up' }, note: 'Electric cars and some hybrids. Recharges when you brake.' },

  // ---- Specialist performance ----
  { id: 'exposedIntake', name: 'Exposed intakes', shops: ['capri'], fits: ['muscle'], group: 'intake', cost: null,
    fx: { spd: 0.55, acc: 0.55 }, note: 'You lose the bonus if you fit induction at another shop.' },
  { id: 'sideExhaust', name: 'Side-facing exhaust', shops: ['coastal'], fits: ['retro', 'muscle'], group: 'exhaust', cost: 280,
    fx: { spd: 0.1, acc: 0.1 }, on: "Jason's '70 Ganado" },
  { id: 'rakedDrag', name: 'Raked Drag Stance', shops: ['capri', 'stockyard'], fits: ['muscle', 'hotrod'], group: 'susp', cost: 5000,
    fx: { spd: 'up' }, note: 'One guide reached 9.7 Speed on a muscle car with it.' },
  { id: 'muscleStance', name: 'Muscle / Drag stance suspension', shops: ['capri', 'stockyard'], fits: ['muscle', 'hotrod'], group: 'susp', cost: null,
    fx: { asp: 'up' } },
  { id: 'lowerSusp', name: 'Lowered / Street Racing suspension', shops: ['euroform', 'vac', 'coastal'], fits: 'car', group: 'susp', cost: null,
    fx: { asp: 'up', off: 'down' }, note: 'Lower ride = more asphalt grip, less off-road.' },
  { id: 'trackSusp', name: 'Track suspension', shops: ['whisler', 'euroform'], fits: ['race', 'super', 'luxury', 'sports'], group: 'susp', cost: null,
    fx: { asp: 'up', off: 'down' } },
  { id: 'drift', name: 'Drift Setup', shops: ['vac'], fits: ['tuner'], group: 'susp', cost: 5500,
    fx: { spd: -0.5, acc: -0.8, asp: -2.2, off: -2.0 }, on: 'Sultan', style: 1,
    note: 'Turns the front wheels farther for long slides. Only on certain drift cars. Pure fun, worse stats.' },
  { id: 'atLift', name: 'All-Terrain Lift Kit', shops: ['wasteland'], fits: 'car', group: 'susp', cost: 2000,
    fx: { off: 'up', asp: 'down' } },
  { id: 'extremeLift', name: 'Extreme Off-Road Lift Kit', shops: ['wasteland'], fits: 'car', group: 'susp', cost: 6000,
    fx: { off: 2.4, asp: 'down' }, on: 'a supercar' },
  { id: 'donk', name: 'Donk suspension (tiers)', shops: ['rideout'], fits: ['donk', 'lowrider', 'muscle'], group: 'susp', cost: null, ue: true,
    fx: {}, style: 1, note: 'Looks, not speed. Stat effects not published.' },
  { id: 'slammed', name: 'Slammed lowrider suspension', shops: ['lowballers'], fits: ['lowrider'], group: 'susp', cost: null,
    fx: {}, style: 1 },
  { id: 'bikeSusp', name: 'Track / Street Racing bike suspension', shops: ['twf'], fits: ['sportbike'], group: 'susp', cost: null,
    fx: { asp: 'up' } },

  // ---- Wheel kits (they replace your tires and suspension) ----
  { id: 'streetKit', name: 'Street Racing Setup (wheel kit)', shops: ['euroform'], fits: 'car', group: 'wheelkit', cost: 3000,
    fx: { asp: 'up' }, note: 'Strongest road-grip pick. Replaces tires and suspension you already chose.' },
  { id: 'trackKit', name: 'Track Racing Setup (wheel kit)', shops: ['euroform', 'whisler'], fits: 'car', group: 'wheelkit', cost: 9000,
    fx: { asp: 'up', off: -2.9 }, on: 'Pegassi Toros', note: 'Replaces tires and suspension you already chose.' },

  // ---- Tires ----
  { id: 'perfTires', name: 'Hawx Performance tires', shops: ['euroform', 'vac', 'whisler'], fits: 'car', group: 'tires', cost: 765,
    fx: { asp: 0.1, off: -0.6 }, on: 'Sultan' },
  { id: 'sportTires', name: 'Atomic Sport tires', shops: ['euroform', 'vac', 'whisler'], fits: 'car', group: 'tires', cost: 715,
    fx: { asp: 0.1, off: -0.6 }, on: 'Sultan' },
  { id: 'driftTires', name: 'Drift tires', shops: ['vac'], fits: ['tuner'], group: 'tires', cost: null, fx: {}, style: 1 },
  { id: 'paddleTires', name: 'Klutz Paddle tires', shops: ['wasteland', 'willie'], fits: 'car', group: 'tires', cost: 885,
    fx: { off: 1.9 }, on: 'Burrito', note: 'Best on sand.' },
  { id: 'atTires', name: 'Rimbalzo All Terrain tires', shops: ['wasteland', 'willie'], fits: 'car', group: 'tires', cost: 935,
    fx: { off: 1.9 }, on: 'Burrito' },
  { id: 'advOffTires', name: 'Atomic Advanced Off-Road tires', shops: ['wasteland'], fits: 'car', group: 'tires', cost: 1030,
    fx: { off: 2.5, spd: -0.6, asp: -0.5 } },
  { id: 'bikeOffTires', name: 'Extreme off-road bike tires', shops: ['dirt'], fits: ['dirtbike'], group: 'tires', cost: null,
    fx: { off: 'up', asp: 'down' } },
  { id: 'bikeSportTires', name: 'Sport bike tires', shops: ['twf', 'ledford'], fits: 'bike', group: 'tires', cost: null,
    fx: { asp: 'up' } },

  // ---- Strength ----
  { id: 'rollCage', name: 'Interior roll cage', shops: ['euroform', 'whisler'], fits: 'car', group: 'cage', cost: 50,
    fx: { str: 0.75 }, on: 'Sultan (+0.7) and supercars (+0.8)', note: 'Best value in the game.' },
  { id: 'reinBumpers', name: 'Reinforced / heavy bumpers', shops: ['wasteland'], fits: ['offroad', 'truck'], group: 'bumper', cost: null,
    fx: { str: 1.0 } },
  { id: 'bedCage', name: 'Truck bed cage', shops: ['wasteland'], fits: ['truck'], group: 'bed', cost: null,
    fx: { str: 1.3 } },
  { id: 'bashBars', name: 'Double bash bars', shops: ['willie'], fits: ['offroad', 'truck'], group: 'bash', cost: 555, ue: true,
    fx: { str: 1.0 }, note: '+0.5 Strength per end. Single bar costs about $465.' },

  // ---- Cosmetics / bodywork that's shop-specific ----
  { id: 'underglow', name: 'Underglow', shops: ['vac'], fits: 'car', group: 'underglow', cost: null, fx: {}, style: 1,
    note: 'Guides place it here; one says the unlock is not confirmed.' },
  { id: 'tint', name: 'Colored window tint', shops: ['vac'], fits: 'car', group: 'tint', cost: null, fx: {}, style: 1 },
  { id: 'headlights', name: 'Colored headlights', shops: ['vac'], fits: 'car', group: 'lights', cost: null, fx: {}, style: 1 },
  { id: 'brushedGold', name: 'Brushed Gold metal paint', shops: ['vac'], fits: 'car', group: 'paint', cost: null, fx: {}, style: 1 },
  { id: 'backfire', name: 'Colored exhaust backfire', shops: ['euroform', 'vac'], fits: 'car', group: 'backfire', cost: null, fx: {}, style: 1 },
  { id: 'carbon', name: 'Carbon fiber body parts', shops: ['euroform'], fits: 'car', group: 'carbon', cost: null, fx: {}, style: 1 },
  { id: 'croc', name: 'Crocodile leather interior', shops: ['capri', 'stockyard', 'vac'], fits: 'car', group: 'upholstery', cost: null, fx: {}, style: 1 },
  { id: 'racingSeats', name: 'Racing seats', shops: ['whisler'], fits: 'car', group: 'seats', cost: null, fx: {}, style: 1 },
  { id: 'glitter', name: 'Flake Glitter Flip / pearlescent paint', shops: ['lowballers'], fits: 'car', group: 'paint', cost: null, fx: {}, style: 1 },
  { id: 'spinners', name: 'Spinner rims', shops: ['lowballers'], fits: 'car', group: 'rims', cost: null, fx: {}, style: 1 },
  { id: 'whitewalls', name: 'Whitewalls + curb feelers', shops: ['lowballers'], fits: ['lowrider', 'retro', 'muscle'], group: 'whitewall', cost: null, fx: {}, style: 1 },
  { id: 'donkWheels', name: 'Donk wheels + brass-knuckle shifter', shops: ['rideout'], fits: 'car', group: 'rims', cost: null, ue: true, fx: {}, style: 1 },
  { id: 'vintageWheels', name: 'Vintage wheels + steering wheel', shops: ['coastal'], fits: 'car', group: 'rims', cost: null, fx: {}, style: 1 },
  { id: 'snorkel', name: 'Snorkel', shops: ['wasteland'], fits: ['offroad', 'truck'], group: 'snorkel', cost: 350, fx: {}, style: 1 },
  { id: 'camo', name: 'Camo wrap', shops: ['wasteland'], fits: 'car', group: 'livery', cost: null, fx: {}, style: 1 },
  { id: 'lightBar', name: 'Light bar', shops: ['willie'], fits: ['offroad', 'truck'], group: 'lightbar', cost: null, ue: true, fx: {}, style: 1 },
  { id: 'willy', name: "Willy's Creation mystery livery", shops: ['willie'], fits: 'car', group: 'livery', cost: null, ue: true, fx: {}, style: 1,
    note: 'You only see the design after you buy it.' },
  { id: 'vinylWrap', name: 'Exclusive vinyl wrap', shops: ['vinyl'], fits: 'any', group: 'livery', cost: null, fx: {}, style: 1,
    note: '10% off liveries after the $500,000 BuckMe savings goal.' },
];

export const STATS = [
  ['spd', 'Speed'], ['acc', 'Acceleration'], ['asp', 'Asphalt handling'], ['off', 'Off-road handling'], ['str', 'Strength'],
];

// Traits the optimizer can aim for. Weights per stat; `style` weights cosmetic picks.
export const TRAITS = [
  { id: 'fast', name: 'Top speed', w: { spd: 1 } },
  { id: 'launch', name: 'Quick launch', w: { acc: 1 } },
  { id: 'grip', name: 'Street grip', w: { asp: 1 } },
  { id: 'offroad', name: 'Off-road', w: { off: 1 } },
  { id: 'tough', name: 'Tough', w: { str: 1 } },
  { id: 'flashy', name: 'Flashy', w: {}, style: 1 },
];
