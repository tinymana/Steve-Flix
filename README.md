# STEVE FLIX
**Go for the green.** A 3D competitive finger-flicking career sim that runs in the browser. By Tiny Mana Studios.

- Website: `/` (live at https://www.steveflix.net)
- Game: `/play/`

## Run it
Needs Node.js 22 or newer.

```
npm install
npm run dev        # opens the game; the website is at /
npm run build      # type-check, then build both pages into dist/
npm run preview    # serve the build
npm test           # physics, balance, career, saves, trick shots, score verification
```
On Windows, double-click `start-windows.bat`.

## Controls
| | Aim | Pull back | Flick |
|---|---|---|---|
| Touch | Drag the upper screen | Drag from the finger pad | Let go in the green |
| Mouse | Drag | Drag the pad, or Steve | Let go |
| Keyboard | Arrows | Hold Space (up and down set power) | Release Space |
| Gamepad | Left stick | Hold A (stick sets power) | Release A |

Right-drag, or a second finger, orbits the camera. `C` or the camera button changes view.

## Where things are
| Folder | What |
|---|---|
| `src/data` | Every number, name, joke, venue, item and line. Tune here. |
| `src/sim` | Pure physics, launch model, rivals, scoring. No browser code; the server uses it too. |
| `src/career` | Seasons, training, tournaments, sponsors, rankings. |
| `src/gfx` | Rig, animations, venues, crowd, effects, renderer. All geometry is built in code. |
| `src/modes` | Playable modes, competitions and training games. |
| `src/ui`, `src/core` | Screens, saves, audio, commentary, leaderboards. |
| `src/site` | The website. |
| `dev/` | Rig, venue and portrait viewers (dev server only). |
| `scripts/` | Balance simulator, trick-shot solver, voice manifest, function sync. |

## Deploy
Every push to `main` runs the tests, builds and publishes through `.github/workflows/pages.yml`. The repo needs **Settings > Pages > Source: GitHub Actions** and the custom domain `www.steveflix.net`. Asset paths are relative, so the build also works under `/Steve-Flix/`.

## Global leaderboards
Live on www.steveflix.net. The game is complete without them. See `docs/SUPABASE.md`.

## Commentary recordings (optional)
`npm run voices` writes `voices/manifest.json` with every line, speaker and delivery note. Put MP3s in `public/voices/` named by line id, and list the finished ids in `public/voices/index.json`. Anything not listed stays a subtitle.
