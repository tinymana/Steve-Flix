// Validates a score by replaying its inputs, then stores it. Deploy: npm run functions:sync && supabase functions deploy submit-score
import { createClient } from 'npm:@supabase/supabase-js@2';
import { verify, type RankedAttempt } from '../_shared/sim/ranked.ts';
declare const Deno: { env: { get(k: string): string | undefined }; serve(h: (r: Request) => Promise<Response>): void };
const cors = { 'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') ?? '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const say = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const REPLAYED = ['long', 'high', 'accuracy', 'rapid', 'daily'], REPORTED: Record<string, number> = { gold: 2000, earnings: 1e9, legacy: 2e5 };
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors }); if (req.method !== 'POST') return say(405, { error: 'POST only' });
  const raw = await req.text(); if (raw.length > 120_000) return say(413, { error: 'too large' }); let s: { id: string; board: string; score: number; name: string; country: string; device: string; day?: string; attempts: RankedAttempt[] }; try { s = JSON.parse(raw); } catch { return say(400, { error: 'bad json' }); }
  if (!/^[0-9a-f-]{8,40}$/i.test(s.id ?? '') || !/^[a-z0-9]{8,40}$/i.test(s.device ?? '') || typeof s.score !== 'number' || !Number.isFinite(s.score)) return say(400, { error: 'bad fields' });
  const name = String(s.name ?? 'Finger').replace(/[^\p{L}\p{N} ._'-]/gu, '').trim().slice(0, 18) || 'Finger', country = /^[A-Z]{3}$/.test(s.country ?? '') ? s.country : 'UNK'; let score: number, verified = false;
  if (REPLAYED.includes(s.board)) { if (s.board === 'daily') { const t = Date.parse(`${s.day}T12:00:00Z`); if (!Number.isFinite(t) || Math.abs(Date.now() - t) > 48 * 3600e3) return say(422, { error: 'day closed' }); } const v = verify(s.board, s.attempts, s.day); if (!v.ok) return say(422, { error: `rejected: ${v.why}` }); if (Math.abs(v.score - s.score) > .05 + v.score * .0005) return say(422, { error: 'score does not match the replay' }); score = v.score; verified = true; }
  else if (s.board in REPORTED) { if (s.score < 0 || s.score > REPORTED[s.board]!) return say(422, { error: 'out of range' }); score = s.score; } else return say(400, { error: 'unknown board' });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } }); const ip = await sha(`${Deno.env.get('IP_SALT') ?? 'steve'}|${(req.headers.get('x-forwarded-for') ?? '').split(',')[0]}`);
  const { data: ok, error: rl } = await db.rpc('take_submission_slot', { p_device: s.device, p_ip: ip }); if (rl) return say(500, { error: 'rate check failed' }); if (!ok) return say(429, { error: 'slow down, champion' });
  const { error } = await db.from('scores').insert({ id: s.id, board: s.board, score: Math.round(score * 100) / 100, name, country, device: s.device, day: s.board === 'daily' ? s.day : null, verified, input_hash: await sha(verified ? s.board + (s.day ?? '') + JSON.stringify(s.attempts.map(a => a.input)) : `${s.board}|${s.device}|${s.score}`), inputs: verified ? s.attempts : null });
  if (error) return error.code === '23505' ? say(409, { error: 'already submitted' }) : say(500, { error: 'not saved' }); return say(200, { ok: true, score, verified });
});
