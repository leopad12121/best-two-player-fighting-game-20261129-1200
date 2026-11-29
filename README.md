# Ember Clash — Two-Player Fighting Game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/leopad12121/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/leopad12121/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game that plays offline in a desktop browser
from static files. Kaze, the Ember Fox, duels Sable, the Storm Heron, in a
night lantern yard: health bars, a 60-second round clock, best-of-three
rounds, five moves each with different reach and recovery, blocking,
fireballs, hit-stop, screen shake and damage numbers.

## Play

Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests, no libraries — plain JavaScript, canvas
and synthesised WebAudio sound effects.

## Controls

| | P1 — Kaze | P2 — Sable |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch-block | S | ↓ |
| Jab (fast, short) | F | , |
| Kick (mid reach) | G | . |
| Sweep (low, long) | H | / |
| Uppercut (launches) | J | M |
| Fireball (needs half a meter) | K | N |

Enter starts the duel and rematches; P pauses; M mutes. The mouse drives
the menu buttons.

## The fight

- **Blocking is directional:** hold away from your rival to block high,
  hold down to crouch-block — the only guard that stops a low sweep.
  Blocking chips 1 HP.
- **Meter:** landing hits and taking them builds meter. At half a bar,
  your special key throws a fireball (Ember Bolt for Kaze, Gale Wave for
  Sable). Two fireballs meeting in the air cancel each other out.
- **Rounds:** a round ends by KO or when the clock runs out — the fighter
  with more health takes it. First to two rounds takes the match.

## Files

- `game/index.html` — the page; `game/style.css` — page chrome
- `game/src/main.js` — boot, fixed-timestep loop, menus, debug handle
- `game/src/combat.js` — fighters, hit resolution, projectiles, round flow
- `game/src/fighters.js` — the two fighters and their move lists
- `game/src/render.js` — arena, procedural fighters, HUD, effects, banners
- `game/src/config.js` — stage, match and hit constants
- `game/src/rng.js` — seeded random for deterministic screenshots
- `game/src/input.js` — keyboard and mouse input
- `game/src/audio.js` — synthesised WebAudio sound effects
- `game/src/shots.js` — the `?shot=` scenes behind the screenshots
- `main.ts` — the entry program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with `vendor/makefun-game.ts`
- `shots.json` — the four screenshot scenes and their URLs

## Screenshots

All four are real renders of the game's own code in a headless browser:

1. `1-cover.jpg` — mid-fight: both fighters trading blows, fireballs live
2. `2-menu.jpg` — the title screen with both fighters facing off
3. `3-ko.jpg` — the K.O. banner after a finishing jab
4. `4-clash.jpg` — two fireballs meeting mid-stage and bursting
