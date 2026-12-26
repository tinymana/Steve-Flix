import { BALANCE as B } from '../data/balance.ts';
import { configured, top, type Submission } from './online.ts';
import { saveProfile, type Profile } from './save.ts';
/** The one Steve Flix password on Earth. It belongs to the top verified score on the global Longest Flick board, or to Ivan until somebody beats him. */
export interface Crown { name: string; country: string; score: number; mine: boolean }
export const IVAN: Crown = { name: 'Ivan Flickov', country: 'RUS', score: B.wr.long!, mine: false };
export const toCrown = (r?: { name: string; country: string; score: number; mine?: boolean }): Crown => (r && r.score > IVAN.score ? { name: r.name, country: r.country, score: r.score, mine: !!r.mine } : IVAN);
/** Last known holder. A copy of the game with no server set up falls back to this device's own record. */
export function crown(p: Profile): Crown { if (configured) return p.crown ?? IVAN; const w = p.bests.wrc ?? 0; return w > IVAN.score ? { name: 'You', country: '', score: w, mine: true } : IVAN; }
/** A record set offline, waiting for the server to check it. */
export const filed = (p: Profile) => Math.max(0, ...(p.pending as Submission[]).filter(s => s.board === 'long').map(s => s.score));
/** Asks the server who holds it. Null means no answer, so nothing changes. */
export async function refreshCrown(p: Profile): Promise<Crown | null> { if (!configured) return crown(p); try { p.crown = toCrown((await top('long', 'all', p.device))[0]); saveProfile(p); return p.crown; } catch { return null; } }
