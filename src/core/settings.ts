import type { Quality } from '../gfx/engine.ts';
export interface Settings { quality: Quality; autoQuality: boolean; music: number; sfx: number; voice: number; crowd: number; subtitles: boolean; robotVoice: boolean; guide: 'auto' | 'on' | 'off'; reduceMotion: boolean; colorSafe: boolean; bigText: boolean; vibration: boolean; fastReplays: boolean; extraction: 'manual' | 'auto'; watchRivals: boolean; name: string; country: string; seenIntro: boolean; lefty: boolean }
const KEY = 'steveflix.settings.v1';
const phone = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
export const DEFAULTS: Settings = { quality: phone ? 'medium' : 'high', autoQuality: true, music: .5, sfx: .85, voice: .9, crowd: .6, subtitles: true, robotVoice: false, guide: 'auto', reduceMotion: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, colorSafe: false, bigText: false, vibration: true, fastReplays: false, extraction: 'manual', watchRivals: true, name: 'Steve', country: 'USA', seenIntro: false, lefty: false };
function load(): Settings { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { ...DEFAULTS }; } }
export const settings: Settings = typeof localStorage === 'undefined' ? { ...DEFAULTS } : load();
export function saveSettings() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private mode */ } }
