# Leaderboards on Supabase
1. Create a project, then link it: `supabase link --project-ref YOUR_REF`
2. Create the tables: `supabase db push`
3. Copy the shared physics and deploy the function:
   ```
   npm run functions:sync
   supabase functions deploy submit-score
   supabase secrets set ALLOWED_ORIGIN=https://www.steveflix.net IP_SALT=any-long-random-text
   ```
4. Copy `.env.example` to `.env.local` and fill in the project URL and the **anon / publishable** key. For the live site, add the same two names under GitHub **Settings > Secrets and variables > Actions > Variables**.

## How scores are checked
- The browser sends the flick's inputs, not just a distance. The function replays them with the same code (`src/sim/ranked.ts`) and stores the distance **it** computes. A score that does not match is refused.
- Ranked play uses fixed athletes, regulation boogers and no gear, so nobody can submit a stronger Steve.
- Limits: 12 a minute and 120 a day per device, 40 a minute per network. The same inputs cannot be submitted twice.
- Browsers can only read the public `leaderboard` view. Device ids, hashes and inputs are never exposed.
- Gold medals, career earnings and legacy cannot be replayed, so they are stored as unverified and labeled that way.
- Honest limit: replay proves a flick is physically possible, not that a human timed it.

The service role key stays inside Supabase. Never put it in `.env.local` or GitHub variables.
