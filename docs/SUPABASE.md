# Global leaderboards on Supabase
Live since December 26, 2026 in the studio's shared **tiny-mana-jams** project. Everything of ours there starts with `steveflix_`; leave the other games' tables alone.

| Piece | Where |
|---|---|
| Tables `steveflix_scores`, `steveflix_submissions` | `supabase/migrations/20261226000000_steveflix_leaderboards.sql` |
| Edge function `steveflix-submit` (the only thing that writes) | `supabase/functions/steveflix-submit/index.ts` |
| `steveflix_board(board, span, device)` (the only thing browsers can read) | latest migration that defines it |
| Project URL and publishable key, both public by design | `.env.production` |

`npm run dev` ignores `.env.production`, so local play never posts scores. To turn the boards off, blank those two values and push. The game carries on with local records.

## How scores are checked
- The browser sends the flick's inputs, not just a distance. The function replays them with the same code (`src/sim/ranked.ts`) and stores the distance **it** computes. A score that does not match is refused.
- High, accuracy, rapid and daily use fixed athletes, regulation boogers and no gear.
- Longest Flick takes the shared 95-rated Dream Steve **or** a trained career Steve. Career flicks are replayed with that Steve's own stats, no gear, the regulation booger and wind up to 4 m/s. Stats above 99, where training stops, are refused.
- Honest limit: the server checks the flick, not the training. Somebody who edits their save can still claim 99 in everything, which is the same Steve an honest player can train.
- Limits: 12 a minute and 120 a day per device, 40 a minute and 400 a day per network. The same inputs cannot be submitted twice.
- Each device appears once per board, with its best score. The daily board only shows today (UTC), since the event changes daily. Device ids, hashes and inputs are never exposed.
- Names are public, so the server swaps rude ones and links for "Finger". The word list is short and will miss things. To remove a score, delete its row from `steveflix_scores` in the dashboard.
- Gold medals, career earnings and legacy cannot be replayed, so they are stored as unverified and labeled that way.
- Honest limit: replay proves a flick is physically possible, not that a human timed it.

## The one password
Steve Flix access belongs to the top verified score on the all-time Longest Flick board, or to Ivan Flickov (127.84 m) until somebody passes him. Rules live in `src/core/crown.ts`, the ceremony in `src/modes/crown.ts`.
- The holder is checked at launch, on the menu, on the Steve Flix screen and when a World Record run starts. Losing it is announced once.
- A record set offline is filed and counts only after the server has checked it.
- A career world record set with gear stays inside its career. The same flick with the gear off is what counts here, and the result card shows that global mark.
- The website shows the holder's typed name. Deleting that row from `steveflix_scores` hands the password to the next person down.
- The holder is a browser, not an account. Clearing site data loses the claim, and the score stays on the board.

## When the physics changes
The function imports the physics from this repo at one pinned commit. If anything in `src/sim` or `src/data` changes, scores from the new game stop matching the server until the pin moves:
1. Commit and push the physics change to a branch.
2. Put that commit's full hash in the import at the top of `supabase/functions/steveflix-submit/index.ts`.
3. Deploy: `supabase functions deploy steveflix-submit --no-verify-jwt --project-ref epvpekylasvxoipxyvku`
4. Then merge to `main`, so the live game never gets ahead of the server.

JWT checking is off because publishable keys are not JWTs. The function checks the key itself.

The service role key stays inside Supabase. Never put it in an `.env` file or GitHub.
