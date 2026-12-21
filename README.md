# GTA 6 companion

A fan-made companion web app for Grand Theft Auto VI. It's plain HTML, CSS and JavaScript modules, with no build step, no accounts and no server.

> **Unofficial.** This project is not affiliated with, endorsed by or connected to Rockstar Games or Take-Two Interactive. Grand Theft Auto and all related names are trademarks of their owners. The repo contains no game files, art, screenshots or audio.

## What's in it

- **Garage (`index.html`):** a build planner.
  1. Search all 185 cars and bikes that have published stats, or enter your own. Each car's shop classes decide which specialist shops count for it, and you can change them.
  2. See what every mod shop can fit to that car and how each part changes Speed, Acceleration, Asphalt Handling, Off-Road Handling and Strength.
  3. Tick parts by hand, or pick traits (Top speed, Quick launch, Street grip, Off-road, Tough, Flashy), set an optional budget and press **Quick optimize**.
  4. Get a route: which shops to drive to, in map order, and what to buy at each one. There are checkboxes to tick items off and a Copy button for the plan.
  The app saves your progress in the browser's local storage.
- **Read stats from a picture** (Garage): point your phone at the TV and take a photo of a car's stats card, or pick a screenshot. The app reads the car's name, five stats and ratings. You can drag a box around the card for a faster read; otherwise the app finds the card itself. It cleans up phone photos of a screen (glare, screen-pixel patterns, a tilted angle) and marks numbers it isn't sure about. You check the numbers, then apply them. The text reader is [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache-2.0), loaded from jsDelivr the first time you scan.
- **What it can do** (Garage): plain-language roles (racer, off-roader, tank and so on), where the car ranks in its class on each stat, and the best each stat can reach with known parts.
- **Dashboard (`dashboard.html`):** every car you've planned a build for, with route progress, money spent and still to spend, stat gains and the next stop.
- **Find cars (`finder.html`):** where to find about 100 notable cars (Randy's Wish List, Standouts, hidden finds, restorations, free cars), searchable by car or area, each linked to the Garage.
- **Shop guide (`guide.html`):** all 14 mod shops, what's exclusive to each one, a breakdown of which parts move each stat, and every shop's body and cosmetic options.

## Privacy

- Builds, edits and progress are saved only in your browser's local storage. Nothing is sent anywhere.
- Screenshots are read **on your device**. The image is never uploaded.
- There's no analytics, tracking, login or API key. Two third-party loads exist: Google Fonts (page fonts) and jsDelivr (the OCR library, only when you scan). Both see your IP address, like any web request.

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
| `js/data/locations.js` | Where to find notable cars, plus collecting tips |
| `js/engine.js` | Pure logic: compatibility, stat projection, optimizer, route builder |
| `js/profile.js` | Pure logic: class ranks, roles, best reachable stats, location lookup |
| `js/ocr.js` | Screenshot reading: the text parser (pure, tested) and the in-browser scan |
| `js/store.js` | Saved state shared by every page (per-car builds, stat edits, ratings) |
| `js/app.js`, `js/dashboard.js`, `js/finder.js` | Page scripts |
| `tests/*.test.mjs` | `node --test` suites. `tests/fixtures` holds OCR output from stat cards we drew ourselves |

### Adding data

- **A car:** add a line to `tools/vehicles_raw.txt`, then run `python3 tools/build_vehicles.py`. Extra classes like tuner, lowrider, hot rod, retro and luxury are best guesses based on the car's make and model; see the rules at the top of the script.
- **A part:** add an entry to `PARTS`. A number in `fx` is a measured change. Use `'up'` or `'down'` when only the direction is known; the app counts those as ±0.5 and marks them with ≈. Put `on` = the car the number was measured on.
- Parts in the same `group` replace each other. A `wheelkit` also replaces `tires` and `susp`.

## Contributing data

Corrections are welcome. Please send facts in your own words (stats, prices, which shop sells what, where a car spawns) and say where they came from. Don't paste text, images or screenshots from other sites or from the game unless you have the right to share them.

## Data caveats

- Car locations are leads, not guarantees: spawns can change between visits, and guides sometimes disagree. The notes are short summaries written for this app.
- The picture reader has been tested on stat cards we drew ourselves, including simulated phone photos of a TV (angle, blur, glare, screen pattern), not yet on real game photos. If it misreads something, fix the numbers before you apply them, and please open an issue.

- The vehicle list covers every land vehicle in the HTH Gaming database that has stats: 185 of its 207 entries. Missing ones include the Lipgloss Vitello, V-STR, Nightblade and Brimstone Golfer, plus boats, aircraft and bicycles, which the game doesn't rate.

- The stat changes are example values that guides measured on one specific car, so the same part can do more or less on another car.
- Many part prices aren't published yet ("Price varies"). The optimizer ranks those as if they cost about $1,500 but leaves them out of the spend total.
- Transmission and turbo/supercharger effects haven't been quantified by any guide yet.
- Underglow is listed at Vice Auto Customs, but one guide says how to unlock it isn't confirmed.

Sources (December 2026): IGGM, Mobalytics, games.gg, GTABoss, Gamertag Mythras, Spawning Point, All Things How, Skycoach, NoobFeed (shops and parts); HTH Gaming, GTABase, Gameta, Dexerto and GTABoom (vehicle base stats); MeowDB and All Things How (car locations).

## Ideas next

- A map view of the route
- Save several builds per car
- Tune the screenshot reader on real stat-card screenshots
- The rest of the companion: clip captions, a tracker, cheats and a map
