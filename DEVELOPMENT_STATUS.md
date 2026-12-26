# Development status
Version 1.0.0, December 26, 2026.

## Built and tested
| Area | How it was checked |
|---|---|
| Launch, flight, bounce, roll, stick, shatter, wind, spin, surfaces | Automated tests, plus thousands of simulated flicks per skill level |
| Four-stage flick: extraction, aim, tension, release | Played by browser automation, screenshots reviewed |
| All nine events, rivals on the same physics, qualifying, finals, ties, medals | Automated tests and full automated competitions |
| Career: 20-week seasons, 10 leagues, training, injuries, aging, coaches, gyms, sponsors, rankings, retirement | Automated tests, including a 20-season run; bot careers; screens reviewed |
| World record party, and the one global Steve Flix password: granted, revoked, filed offline, beaten mid-celebration, refused | Played end to end against a stand-in server |
| Trained career Steves on the global record, from World Record mode and top-league meets | Played with a maxed career; every submission re-checked with the server's rule |
| Ten training games | Each run to its result screen |
| 50 trick shots | Each solved by brute force with the final physics, and re-proved in the test suite |
| Quick Flick, World Record, the full five-event Olympics, Party, Daily, Sandbox | Automated play from menu to result |
| Three save slots, backup recovery, migrations, import and export, refresh | Automated tests and a browser reload |
| Leaderboard function and database rules | Live server: honest long, daily and rapid scores accepted, a doctored score refused, a rude name replaced, a call without the key blocked. Limits and permissions tested on a local Postgres engine |
| Every enabled button on every menu screen | Automated clicking, no console errors |
| Phone portrait and landscape, desktop, a sub-folder deploy | Screenshots at 386x540, 390x740, 844x390 and 1280x720 with overflow checks |

## Not verified
- Real phones and Safari's engine. Testing used Chromium with software rendering, so frame rate on real hardware is unmeasured. Graphics lower themselves if the rate drops.
- A physical gamepad and controller rumble.
- Practice mode's flight loop on its own (it is the Sandbox loop with physics locked).

## Known limits
- Commentary is subtitles, with an optional device voice. The recording manifest is ready; no recordings exist.
- In Synchronized Flicking the partner is always computer-controlled. Party Mode dresses the partner as the next player.
- Depth of field and bloom are on the High setting only.
- Rapier runs the tumbling boxes in Tissue Target Practice. Projectiles use the custom deterministic solver so replays and server checks match.

## Next step
Play it on a real iPhone. If the pull distance or release speed feels off, tune `full()` in `src/modes/stage.ts` and `sweepSeconds` in `src/data/balance.ts`.
