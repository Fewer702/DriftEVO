# DriftEVO

A stage-based drift game that runs in the browser. Twenty-four short stages in six worlds, a new daily road, and a race against 99 AI drivers. Choose stages from the menu or the world map. Each has a score to beat for a bronze, silver, gold and evo badge.

## Play

Open `index.html` in a browser. There is nothing to install or build.

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Steer, gas, brake | WASD or arrows | Left stick, RT, LT |
| Handbrake | Space or Shift | A or RB |
| Restart stage | R | Y |
| Back to checkpoint | C | B |
| Pause | Esc or P | Start |
| Garage (from the menu) | G | Y |
| Mute | M | |

Phones and tablets get on-screen buttons and automatic gas.

## Windows app

Download `DriftEVO.exe` from the [latest release](https://github.com/Fewer702/DriftEVO/releases/latest). It runs the game in its own window with no install. F11 switches to full screen. It is not code-signed, so Windows may show a SmartScreen warning the first time: choose More info, then Run anyway.

Each time it opens, the app looks at `version.json` on GitHub, on the `main` and `drift-game` branches. If there is a newer version it downloads the changed files, checks them against their checksums and starts the new version. With no connection it starts the version it already has.

While the game is open it looks again every two minutes. If it finds something, a prompt appears in the menu or when the stage is over, never during a run. Update now installs it and reopens the game.

### Sending out an update

1. Change the game.
2. Run `node tools/release.js 1.2.1` with a higher version number.
3. Commit and push.

Players are offered it at the end of their stage, or get it the next time they open the app. GitHub can take about five minutes to show the new files. The repository has to stay public for this to work. You only need a new exe when something in `desktop/` changes: install Node.js, run `npm install` and `npm run build:win`, and copy `dist/DriftEVO.exe` over the one in this folder.

## Scoring

- Points come from sliding forward along new road. More angle, more speed and running close to the edge all pay more. Donuts pay nothing.
- A chain grows from ×1 to ×5 with distance and by swinging into the opposite drift. It banks at the end of every yellow zone, and 1.1 seconds after you straighten up. Banking at a zone keeps your multiplier.
- Yellow drift zones pay double. Hold the slide through at least 80% of one for a 500 point bonus.
- Hitting a wall costs the points made in the zone you are in and one multiplier step. Banked points are safe.
- Swing the car past sideways and pull it back for a reverse entry. Hold the handbrake and steering until it comes right round for a 360; each one in a run pays half the last.
- Miss a jump over water and you lose what isn't banked, then start again before the ramp.
- Jumps pay for time in the air and keep your chain alive.
- Badges open the Canyon (5), the Summit (13) and the Arena (22), and unlock paint.

## Coins and the garage

Coins come from stage challenges. Each stage has three, worth 300, 600 and 1,200 coins the first time and a fifth of that when you do them again. The daily road has three of its own that reset each day, plus a bonus of 100 coins per day in a row, up to 700.

Coins buy cars, four upgrades per car, body wraps, tyre smoke, tyre tracks and underglow. Every badge and challenge can be done in the free starter car.

## Drift style

Aggressive is the default: steering pushes the tail round, slides float when you let go, and holding a hard turn at speed breaks traction without the handbrake. Relaxed keeps the older handling, which picks an angle for you. Switch under Controls. Tune both in `TUNE` in `js/car.js`.

## AI drivers

Four AI drivers share every stage as ghosts. Kaze follows the best run found by `tools/best-route.js`, which tries thousands of drives per stage. Turn them off under Controls.

The race, Neon 100, is two laps of a city circuit with 100 cars that can bump each other. Drifting charges a boost that fires when you straighten up. A top 10 finish unlocks the money tyre tracks, which can't be bought. The front-runners have upgraded cars, so you will want upgrades too. Change how good the AI is with `SKILL` in `js/race.js`.

## Changing the keys

Open Controls from the menu or the pause screen. Each action has two keys. Changes are saved in the browser or app you play in.

## Code

| File | What it does |
| --- | --- |
| `js/tracks.js` | Stage layouts, badge scores, road builder |
| `js/cars.js` | The six cars, their 2D art, upgrades and prices |
| `js/challenges.js` | Stage challenges and what they pay |
| `js/daily.js` | Daily road generator |
| `js/downtown.js` | Downtown buildings, signs, trains and tower |
| `js/update.js` | Update checks and the prompt, in the app only |
| `js/map.js` | The world map |
| `js/race.js` | The circuit, the AI field and the race rules |
| `js/rivals.js`, `js/best.js` | AI drivers on the stages, and the best routes |
| `js/field.js` | Draws the AI cars and name tags |
| `js/keys.js` | Keys and the controls screen |
| `desktop/updater.js` | The app's updater |
| `js/garage.js` | Garage screen, paint, smoke and glow prices |
| `js/car.js` | Handling. Tune it in `TUNE` |
| `js/score.js` | Scoring. Tune it in `RULES` |
| `js/bot.js` | The driver behind the menu |
| `js/world.js` | 3D world, car, smoke, camera |
| `js/audio.js` | Engine, tyre and chime sounds |
| `js/game.js` | Menus, input, main loop, saving |

To add a stage, add a line to `WORLDS` in `js/tracks.js` using the road pieces explained at the top of that file. Then run `node tools/simulate.js`. It reports whether the road runs into itself and what several test drivers score, so you can set the badges. It also checks that every challenge can be beaten.

Three.js r160 (MIT) is in `lib/`. The fonts Dela Gothic One and Barlow (OFL) are in `fonts/`.
