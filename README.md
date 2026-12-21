# GTA 6 companion

A personal companion web app for Grand Theft Auto VI. It's plain HTML, CSS and JavaScript modules, with no build step and no dependencies.

## What's in it

- **Garage (`index.html`):** a build planner.
  1. Search all 185 cars and bikes that have published stats, or enter your own. Each car's shop classes decide which specialist shops count for it, and you can change them.
  2. See what every mod shop can fit to that car and how each part changes Speed, Acceleration, Asphalt Handling, Off-Road Handling and Strength.
  3. Tick parts by hand, or pick traits (Top speed, Quick launch, Street grip, Off-road, Tough, Flashy), set an optional budget and press **Quick optimize**.
  4. Get a route: which shops to drive to, in map order, and what to buy at each one. There are checkboxes to tick items off and a Copy button for the plan.
  The app saves your progress in the browser's local storage.
- **Shop guide (`guide.html`):** all 14 mod shops, what's exclusive to each one, a breakdown of which parts move each stat, and every shop's body and cosmetic options.

## Run it

```sh
npm start        # or: python3 -m http.server 8080
# open http://localhost:8080
npm test         # logic tests (Node 20+)
```

ES modules need a web server, so opening `index.html` straight from disk won't work. To host it for free, turn on **GitHub Pages** (Settings → Pages → Deploy from branch → `main` / root).

## Layout

| Path | What it is |
| --- | --- |
| `js/data/shops.js` | The 14 shops: location, route region, which vehicle classes they specialize in, Ultimate Edition flag |
| `js/data/parts.js` | Part catalog: which shops sell each part, which cars it fits, its slot group, cost and stat effects; also the traits list |
| `js/data/vehicles.js` | 185 vehicles with base stats (generated, don't edit by hand) |
| `tools/vehicles_raw.txt` | Source list: game class, name, maker, type and the five stats |
| `tools/build_vehicles.py` | Rebuilds `vehicles.js` and assigns app classes (tuner, lowrider, hot rod, retro and so on) |
| `js/engine.js` | Pure logic: compatibility, stat projection, optimizer, route builder |
| `js/app.js` | UI |
| `tests/engine.test.mjs` | `node --test` suite for the engine |

### Adding data

- **A car:** add a line to `tools/vehicles_raw.txt`, then run `python3 tools/build_vehicles.py`. Extra classes like tuner, lowrider, hot rod, retro and luxury are best guesses based on the car's make and model; see the rules at the top of the script.
- **A part:** add an entry to `PARTS`. A number in `fx` is a measured change. Use `'up'` or `'down'` when only the direction is known; the app counts those as ±0.5 and marks them with ≈. Put `on` = the car the number was measured on.
- Parts in the same `group` replace each other. A `wheelkit` also replaces `tires` and `susp`.

## Data caveats

- The vehicle list covers every land vehicle in the HTH Gaming database that has stats: 185 of its 207 entries. Missing ones include the Lipgloss Vitello, V-STR, Nightblade and Brimstone Golfer, plus boats, aircraft and bicycles, which the game doesn't rate.

- The stat changes are example values that guides measured on one specific car, so the same part can do more or less on another car.
- Many part prices aren't published yet ("Price varies"). The optimizer ranks those as if they cost about $1,500 but leaves them out of the spend total.
- Transmission and turbo/supercharger effects haven't been quantified by any guide yet.
- Underglow is listed at Vice Auto Customs, but one guide says how to unlock it isn't confirmed.

Sources (December 2026): IGGM, Mobalytics, games.gg, GTABoss, Gamertag Mythras, Spawning Point, All Things How, Skycoach, NoobFeed (shops and parts); GTABase, HTH Gaming and Gameta (vehicle base stats).

## Ideas next

- A map view of the route
- Save several builds per car
- The rest of the companion: clip captions, a tracker, cheats and a map
