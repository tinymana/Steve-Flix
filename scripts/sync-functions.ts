// Copies the shared physics next to the edge function so the server scores flicks with exactly the game's code.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
const out = new URL('../supabase/functions/_shared/', import.meta.url); rmSync(out, { recursive: true, force: true });
for (const [dir, files] of [['sim', ['ranked', 'athlete', 'launch', 'projectile', 'rng', 'scoring', 'ai', 'types']], ['data', ['balance', 'surfaces', 'boogers', 'tricks', 'trickSolutions', 'athletes', 'venues', 'events']]] as const) { mkdirSync(new URL(`${dir}/`, out), { recursive: true }); for (const f of files) cpSync(new URL(`../src/${dir}/${f}.ts`, import.meta.url), new URL(`${dir}/${f}.ts`, out)); }
console.log('Shared physics copied to supabase/functions/_shared');
