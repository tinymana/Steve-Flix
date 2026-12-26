// Validates a score by replaying its inputs, then stores it. See docs/SUPABASE.md for how to deploy.
// The physics is imported from this repo, pinned to one commit, so it is exactly the code players run. Bump the commit when src/sim or src/data change.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { verify, type RankedAttempt } from 'https://raw.githubusercontent.com/tinymana/steve-flix/dce216450f4a9756efee6945e87d12edfe3c7405/src/sim/ranked.ts';
declare const Deno: { env: { get(k: string): string | undefined }; serve(h: (r: Request) => Promise<Response>): void };
const env = (k: string) => Deno.env.get(k) ?? '', SERVICE = env('SUPABASE_SERVICE_ROLE_KEY');
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const say = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
// JWT checking is off because publishable keys are not JWTs, so the project's public key is checked here instead.
const KEYS = new Set<string>([env('SUPABASE_ANON_KEY'), ...(() => { try { return Object.values(JSON.parse(env('SUPABASE_PUBLISHABLE_KEYS'))) as string[]; } catch { return []; } })()].filter(Boolean));
// Names are public. Anything rude, or that looks like a link, goes up as "Finger".
const RUDE = /fuck|shit|cunt|bitch|nigg|fagg|retard|whore|slut|rapist|nazi|hitler|penis|vagina|pussy|dildo|porn|https?|www|\.(com|net|org|io|gg|tv)/;
const plain = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[013457@$!|]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '|': 'i' })[c]!);
const clean = (n: unknown) => { const s = String(n ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} ._'-]/gu, '').trim().slice(0, 18), p = plain(s); return !s || RUDE.test(p) || RUDE.test(p.replace(/[^a-z]/g, '')) ? 'Finger' : s; };
const REPLAYED = ['long', 'high', 'accuracy', 'rapid', 'daily'], REPORTED: Record<string, number> = { gold: 2000, earnings: 1e9, legacy: 2e5 };
interface Body { id: string; board: string; score: number; name: string; country: string; device: string; day?: string; attempts: RankedAttempt[] }
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return say(405, { error: 'POST only' });
  if (!KEYS.has(req.headers.get('apikey') ?? '')) return say(401, { error: 'missing key' });
  const raw = await req.text(); if (raw.length > 120_000) return say(413, { error: 'too large' });
  let s: Body; try { s = JSON.parse(raw); } catch { return say(400, { error: 'bad json' }); }
  if (!s || typeof s !== 'object' || !/^[0-9a-f-]{8,40}$/i.test(s.id ?? '') || !/^[a-z0-9]{8,40}$/i.test(s.device ?? '') || typeof s.score !== 'number' || !Number.isFinite(s.score)) return say(400, { error: 'bad fields' });
  if (!REPLAYED.includes(s.board) && !Object.hasOwn(REPORTED, s.board)) return say(400, { error: 'unknown board' });
  // The limit comes before the replay, so a flood cannot burn compute.
  const db = createClient(env('SUPABASE_URL'), SERVICE, { auth: { persistSession: false } });
  const ip = await sha(`${SERVICE}|steveflix|${(req.headers.get('x-forwarded-for') ?? '').split(',')[0]}`);
  const { data: ok, error: rl } = await db.rpc('steveflix_slot', { p_device: s.device, p_ip: ip });
  if (rl) return say(500, { error: 'rate check failed' }); if (!ok) return say(429, { error: 'slow down, champion' });
  let score: number, verified = false;
  if (REPLAYED.includes(s.board)) {
    if (s.board === 'daily') { const t = Date.parse(`${s.day}T12:00:00Z`); if (!Number.isFinite(t) || Math.abs(Date.now() - t) > 48 * 3600e3) return say(422, { error: 'day closed' }); }
    let v: ReturnType<typeof verify>; try { v = verify(s.board, s.attempts, s.day); } catch { return say(422, { error: 'rejected: malformed' }); }
    if (!v.ok) return say(422, { error: `rejected: ${v.why}` });
    if (Math.abs(v.score - s.score) > .05 + v.score * .0005) return say(422, { error: 'score does not match the replay' });
    score = v.score; verified = true;
  } else { if (s.score < 0 || s.score > REPORTED[s.board]!) return say(422, { error: 'out of range' }); score = s.score; }
  const inputs = verified ? { cond: s.attempts[0]!.cond, reach: s.attempts[0]!.reach, setupSeed: s.attempts[0]!.setupSeed, flicks: s.attempts.map(a => a.input), ...(s.attempts[0]!.career === true && { athlete: s.attempts[0]!.athlete, pressure: s.attempts[0]!.pressure }) } : null;
  const { error } = await db.from('steveflix_scores').insert({
    id: s.id, board: s.board, score: Math.round(score * 100) / 100, name: clean(s.name), country: /^[A-Z]{3}$/.test(s.country ?? '') ? s.country : 'UNK',
    device: s.device, day: s.board === 'daily' ? s.day : null, verified,
    input_hash: await sha(verified ? s.board + (s.day ?? '') + JSON.stringify(inputs!.flicks) : `${s.board}|${s.device}|${s.score}`), inputs,
  });
  if (error) return error.code === '23505' ? say(409, { error: 'already submitted' }) : say(500, { error: 'not saved' });
  return say(200, { ok: true, score, verified });
});
