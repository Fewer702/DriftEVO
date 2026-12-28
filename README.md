# DriftEVO

A stage-based drift game that runs in the browser. Sixteen short stages in four worlds, plus a new daily road. Each has a score to beat for a bronze, silver, gold and evo badge.

## Play

Open `index.html` in a browser. There is nothing to install or build.

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Steer, gas, brake | WASD or arrows | Left stick, RT, LT |
| Handbrake | Space or Shift | A or RB |
| Restart stage | R | Y |
| Back to checkpoint | C | B |
| Pause | Esc | Start |
| Garage (from the menu) | G | Y |
| Mute | M | |

Phones and tablets get on-screen buttons and automatic gas.

## Windows app

`DriftEVO.exe` runs the game in its own window with no install. F11 switches to full screen. It is not code-signed, so Windows may show a SmartScreen warning the first time: choose More info, then Run anyway.

To rebuild it after changing the game, install Node.js, then run `npm install` and `npm run build:win`. The new file is `dist/DriftEVO.exe`; copy it over the one in this folder.

## Scoring

- Points come from sliding forward along new road. More angle, more speed and running close to the edge all pay more. Donuts pay nothing.
- A chain grows from ×1 to ×5 with distance and by swinging into the opposite drift. It banks 1.1 seconds after you straighten up.
- Yellow drift zones pay double. Hold the slide through at least 80% of one for a 500 point bonus.
- A hard crash or a spin loses the chain. A light tap costs one multiplier step.
- Jumps pay for time in the air and keep your chain alive.
- Badges open the Canyon (5), the Summit (13) and the Arena (22), and unlock paint.

## Coins and the garage

| Coins from | Amount |
| --- | --- |
| Each coin picked up on the road | 10 |
| Score | 1 for every 100 points |
| First bronze, silver, gold, evo on a stage | 100, 200, 400, 800 |
| Daily quests | 300 to 600 each |
| First finished run of the day | 100 per day in a row, up to 700 |

Coins are paid when you finish a run. They buy six cars, four upgrades per car, tyre smoke colours and underglow. Every badge can be won in the free starter car.

Progress and best-run ghosts are saved in the browser you play in.

## Code

| File | What it does |
| --- | --- |
| `js/tracks.js` | Stage layouts, badge scores, road builder |
| `js/cars.js` | The six cars, their 2D art, upgrades and prices |
| `js/daily.js` | Daily road generator and quests |
| `js/garage.js` | Garage screen, paint, smoke and glow prices |
| `js/car.js` | Handling. Tune it in `TUNE` |
| `js/score.js` | Scoring. Tune it in `RULES` |
| `js/bot.js` | The driver behind the menu |
| `js/world.js` | 3D world, car, smoke, camera |
| `js/audio.js` | Engine, tyre and chime sounds |
| `js/game.js` | Menus, input, main loop, saving |

To add a stage, add a line to `WORLDS` in `js/tracks.js` using the road pieces explained at the top of that file. Then run `node tools/simulate.js`. It reports whether the road runs into itself and what several test drivers score, so you can set the badges.

Three.js r160 (MIT) is in `lib/`. The fonts Dela Gothic One and Barlow (OFL) are in `fonts/`.
