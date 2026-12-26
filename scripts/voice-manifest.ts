// Writes voices/manifest.json: every line, who says it, how, and the file name the game looks for.
import { mkdirSync, writeFileSync } from 'node:fs';
import { LINES } from '../src/data/commentary.ts';
const DIR = { CHUCK: 'Deep, dignified American sports broadcaster in his sixties. Treats this as the most important event in history. Never laughs.', BOB: 'Hoarse, delighted ex-athlete. One second from tears at all times. Shouts capitals.' };
const LOUD = ['wr', 'legendary', 'perfect', 'huge', 'win', 'sneeze', 'pb'];
mkdirSync(new URL('../voices/', import.meta.url), { recursive: true });
const lines = LINES.map(l => ({ id: l.id, file: `${l.id}.mp3`, speaker: l.who, cue: l.cue, energy: LOUD.includes(l.cue) ? 'high' : l.who === 'BOB' ? 'medium' : 'low', dynamic: /\{\w+\}/.test(l.text), text: l.text }));
writeFileSync(new URL('../voices/manifest.json', import.meta.url), JSON.stringify({ note: 'Record each line to public/voices/<file>, then list the finished ids in public/voices/index.json. Lines marked dynamic contain names or numbers, so leave those as subtitles.', voices: { CHUCK: { direction: DIR.CHUCK, voice_id: '' }, BOB: { direction: DIR.BOB, voice_id: '' } }, characters: lines.filter(l => !l.dynamic).reduce((a, l) => a + l.text.length, 0), lines }, null, 1));
console.log(`${lines.length} lines, ${lines.filter(l => !l.dynamic).length} recordable`);
