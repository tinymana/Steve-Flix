# Game balance
All launch and flight constants are in `src/data/balance.ts`. Check any change with `npm run simulate`, then `npm test`. If launch speed or air changes, re-run `node scripts/solve-tricks.ts --all`.

## One flick
`speed = (11.7 + 0.266 x POWER) x tension x technique x flexibility x fatigue x release x specimen x gear`

| Input | Effect |
|---|---|
| Tension | `t^0.8` up to 100%. Past that, +17% per unit to a cap of 125%, about +4% speed |
| Release | Legendary x1.03, Perfect x1.00, Great x0.95, Good x0.89, Early/Late down to x0.68, Disastrous x0.34 to 0.45 |
| Slip | Only past 100% tension (plus a sliver when exhausted). GRIP cuts it from about 90% to 20% at full overpull |
| Sector | 14 degrees each side. Outside is a foul |

Seeded scatter changes direction by a few degrees at most. Skill, stats, specimen, gear and weather decide the rest.

## Measured distance by skill
800 simulated Long Flicks per level, all ten attributes equal, light random wind, regulation booger:

| Skill | 10th pct | Median | 90th pct | Best |
|---|---|---|---|---|
| 8 | 9.7 | 14.0 | 16.5 | 17.3 |
| 20 | 15.4 | 21.1 | 24.8 | 26.2 |
| 35 | 24.5 | 33.7 | 38.2 | 40.4 |
| 50 | 39.0 | 50.3 | 55.9 | 57.9 |
| 65 | 56.7 | 70.7 | 76.7 | 79.8 |
| 80 | 78.4 | 94.6 | 100.5 | 104.7 |
| 90 | 96.5 | 111.1 | 117.7 | 122.6 |
| 95 | 108.1 | 120.0 | 126.8 | 131.1 |

The 127.84 m record needs mid-90s attributes and a near-perfect release, or a little less with gear and a tailwind.

## Career pace
Three bot careers with different timing skill took the record in seasons 8 to 11. Typical arc: county by season 3, nationals by 6, worlds by 7 or 8. Rivals now and then push the record to roughly 129 to 135 m on their own.

## Training
`gain = 2.95 x score x (1 - stat/102)^0.88 x facility x coach x weights x age x energy x session count x morale`. Simulated sessions pay 60%. From the third session of a week, gains shrink and injury risk climbs. Physical attributes fade gently after 33.
