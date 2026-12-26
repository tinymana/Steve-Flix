import { G, at, go, saveAll, unlock } from '../game.ts';
import { $, ask, h, m2, toast } from '../ui/dom.ts';
import { audio } from '../core/audio.ts';
import { crown, filed, refreshCrown, type Crown } from '../core/crown.ts';
import { configured, flush, submit } from '../core/online.ts';
import { PHRASE, REVOKED } from '../data/steveflix.ts';
import type { Career, ReplayRec } from '../career/state.ts';
import { WIND_LIMIT, verify } from '../sim/ranked.ts';
import { flixGranted, sub, wrChallenge } from './play.ts';
/** Files a new world record with the server and reports who holds the password afterwards. */
export type Verdict = 'held' | 'filed' | 'beaten' | 'rejected';
export async function claim(score: number, rec: ReplayRec, by?: Career): Promise<Verdict> {
  const s = await submit(G.profile, longSub(score, rec, by)); if (s === 'off') return 'held'; if (s === 'queued') return 'filed';
  const c = await refreshCrown(G.profile); if (!c) return 'filed'; return c.mine ? 'held' : s === 'rejected' ? 'rejected' : 'beaten';
}
/** A career flick goes up under the career's name and is replayed with that Steve's own stats. */
function longSub(score: number, rec: ReplayRec, by?: Career) { const s = sub('long', score, [rec]); return by ? { ...s, name: by.name.slice(0, 18), country: by.country, attempts: s.attempts.map(a => ({ ...a, career: true })) } : s; }
/** What a career Long Flick is worth on the global board, worked out with the server's own rule: same flick, gear off. */
export function globalMark(rec: ReplayRec): { score: number; why: string } {
  if (rec.booger !== 'regulation') return { score: 0, why: '' }; if (Math.hypot(rec.cond.windX, rec.cond.windZ) > WIND_LIMIT) return { score: 0, why: `Too windy for a global mark (over ${WIND_LIMIT} m/s)` };
  const v = verify('long', [{ event: 'long', input: rec.input, athlete: rec.athlete, cond: rec.cond, booger: rec.booger, setupSeed: rec.setupSeed, reach: rec.reach, attempt: rec.attempt, pressure: rec.pressure, career: true }]); const score = v.ok ? +v.score.toFixed(2) : 0; return { score, why: score ? `Global mark, gear off: ${score.toFixed(2)} m` : v.ok ? 'No global mark: that flick needed the gear' : `No global mark (${v.why})` };
}
/** Books a career flick on the global board if it is this player's best. Returns a claim when it beats the whole world. */
export function fileCareer(rec: ReplayRec, by: Career): { score: number; old: number; oldName: string; claim: Promise<Verdict> } | null {
  const { score } = globalMark(rec); if (!score || score <= (G.profile.bests.rLong ?? 0)) return null; G.profile.bests.rLong = score; const m = mark();
  if (score <= m.score) { void submit(G.profile, longSub(score, rec, by)); return null; } G.profile.bests.wrc = Math.max(G.profile.bests.wrc ?? 0, score); return { score, old: m.score, oldName: m.name, claim: claim(score, rec, by) };
}
/** The Federation's ruling, shown after the celebration. */
export async function ruling(claimed: Promise<Verdict>, name: string, value: number): Promise<boolean> {
  let v: Verdict | null = null; void claimed.then(x => { v = x; }, () => { v = 'filed'; }); const el = h('div.modal', h('div.sheet', { style: 'text-align:center' }, h('h2', 'The Federation is checking the tape'), h('p.muted', 'Three officials. One magnifying glass.')));
  await G.stage.wait(.05); if (!v) { $('#ui').append(el); try { await G.stage.tick(() => v !== null); } finally { el.remove(); } }
  const c = crown(G.profile); if ((v as Verdict | null) === 'held') { G.profile.told = true; saveAll(); await flixGranted(name, value); return true; }
  const [t, b] = v === 'filed' ? ['Claim filed', [`${value.toFixed(2)} meters is on the form. The Federation will check it the moment you are back online.`, `Until then ${c.name} keeps the password to ${PHRASE}.`]] : v === 'beaten' ? ['Too late', [`Your ${value.toFixed(2)} meters is real, and it is on the board. But ${c.name} went ${c.score.toFixed(2)} while you were flicking.`, `There is one password to ${PHRASE}. They have it.`]] : ['Not ratified', ['The Federation replayed your flick and got a different distance, so it cannot stand.', 'If you left the game open for a long time, reload the page and go again.']];
  audio.play('bad'); await ask(t as string, h('div.col', (b as string[]).map(x => h('p', x))), [{ label: 'Understood', value: 1, kind: 'go' }]); return v === 'filed';
}
let busy = false, last = 0;
/** Checks the holder in the background, and breaks the news on the menu if the password changed hands. */
export async function checkCrown(force = false) {
  if (busy || (!force && Date.now() - last < 45_000)) return; busy = true; last = Date.now();
  try {
    const p = G.profile; if (force) await flush(p); await claimOld(); const was = JSON.stringify(crown(p)), now = await refreshCrown(p); if (!now) return;
    if (at() === 'flix' && !G.running && JSON.stringify(now) !== was && !$('.modal')) go('flix'); await announce(now);
  } finally { busy = false; }
}
async function announce(c: Crown) {
  const p = G.profile; if (!!p.told === c.mine || G.running || !['menu', 'flix'].includes(at()) || $('.modal')) return; p.told = c.mine; if (!c.mine) unlock('revoked'); saveAll();
  if (c.mine) { audio.play('medal'); const y = await ask('Access granted', h('div.col', h('p', `The Federation has ratified your ${c.score.toFixed(2)} meters. You hold the only password on Earth to ${PHRASE}.`), h('p.small.muted', 'Lifetime ends the moment anybody flicks further.')), [{ label: 'Later', value: 0, kind: 'ghost' }, { label: 'Start watching', value: 1, kind: 'red' }]); if (y) go('flix'); return; }
  audio.play('bad'); if (at() === 'flix') go('flix'); if (await ask('Access revoked', h('div.col', h('p', REVOKED), h('p', h('b', `${c.name}: ${m2(c.score)}`))), [{ label: 'Accept fate', value: 0, kind: 'ghost' }, { label: 'I want it back', value: 1, kind: 'red' }])) void wrChallenge();
}
/** Records set before the global board existed are still in the replay list, so send the best one once. */
async function claimOld() { const p = G.profile; if (!configured || p.claimed) return; const w = p.bests.wrc ?? 0, r = w && p.replays.find(x => x.event === 'long' && x.wr && Math.abs(x.official - w) < .005); if (r) { const s = await submit(p, sub('long', w, [r])); if (s === 'sent') toast('Old record filed', `${w.toFixed(2)} m is on the global board.`, '🌍'); } p.claimed = true; p.bests.rLong = Math.max(p.bests.rLong ?? 0, w); saveAll(); }
/** The mark to beat, and whose it is. */
export function mark(): { score: number; name: string } { const c = crown(G.profile), f = filed(G.profile); return f > c.score ? { score: f, name: 'You, pending' } : { score: c.score, name: c.mine ? 'You' : c.name }; }
