import { describe, expect, it } from 'vitest';
import { IVAN, crown, filed, toCrown } from '../src/core/crown.ts';
import { freshProfile } from '../src/core/save.ts';
describe('the one password', () => {
  it('stays with Ivan until his mark is beaten', () => { expect(toCrown()).toEqual(IVAN); expect(toCrown({ name: 'A', country: 'USA', score: 127.84, mine: true })).toEqual(IVAN); expect(toCrown({ name: 'A', country: 'USA', score: 127.85, mine: true })).toEqual({ name: 'A', country: 'USA', score: 127.85, mine: true }); });
  it('goes to one device only', () => expect(toCrown({ name: 'B', country: 'USA', score: 130 }).mine).toBe(false));
  it('uses the local record only when no server is set up', () => { const p = freshProfile(); expect(crown(p)).toEqual(IVAN); p.bests.wrc = 129; expect(crown(p).mine).toBe(true); });
  it('counts only long flicks as filed claims', () => { const p = freshProfile(); p.pending = [{ board: 'high', score: 300 }, { board: 'long', score: 129 }]; expect(filed(p)).toBe(129); });
});
