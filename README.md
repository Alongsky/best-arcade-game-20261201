# Ember Drift

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Alongsky/best-arcade-game-20261201/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Alongsky/best-arcade-game-20261201/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game for the [make.fun](https://make.fun/c/best-arcade-game-20261201-2000) best-arcade-game bounty. Pilot a skiff through a drifting ember field: collect ember orbs for points, dodge the asteroids, and ride waves that get faster and denser. Risk pays — grazing a rock earns a near-miss bonus, and chaining orbs builds a combo multiplier up to x5.

## How to play

Serve `game/` with any static server and open `game/index.html` in desktop Chrome. No network request is made; all art is drawn on canvas and all sound is synthesized with WebAudio.

- **Arrows / WASD** — steer your skiff
- **Space** — dash (brief shield, then it must recharge)
- **P** — pause · **M** — sound on/off · **R** — instant restart

Score sits top-center, lives top-left as skiff icons, wave top-right. The game-over screen shows your final score and best score; press R or click to fly again instantly.

## Layout

- `game/index.html` — the page that hosts the canvas
- `game/main.js` — boot, game loop, state machine, collisions, scoring
- `game/player.js` — the skiff: thrust, dash, drawing
- `game/asteroids.js` — drifting rocks: spawn, motion, hits
- `game/orbs.js` — ember orbs: drift, glow, collection
- `game/waves.js` — wave escalation: speed, density, goals
- `game/hud.js` — HUD, title, pause, and game-over screens
- `game/audio.js` — synthesized WebAudio sounds
- `screenshots/` — real renders of the game running in a browser
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json`

## License

MIT — see [LICENSE](LICENSE).
