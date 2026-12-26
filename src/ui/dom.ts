import { audio, buzz } from '../core/audio.ts';
import { settings } from '../core/settings.ts';
type Child = Node | string | number | null | undefined | false | Child[];
type Props = Record<string, unknown> & { on?: (e: Event) => void };
/** h('button.big', { on: fn }, 'Text') */
type Tag<S extends string> = S extends `${infer T}#${string}` ? Tag<T> : S extends `${infer T}.${string}` ? T : S;
type El<S extends string> = Tag<S> extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[Tag<S>] : HTMLDivElement;
export function h<S extends string>(sel: S, props?: Props | Child, ...kids: Child[]): El<S> {
  const [tag, ...cls] = sel.split('.'); const [t, id] = (tag || 'div').split('#'); const el = document.createElement(t || 'div'); if (id) el.id = id; if (cls.length) el.className = cls.join(' ');
  if (props && typeof props === 'object' && !(props instanceof Node) && !Array.isArray(props)) { for (const [k, v] of Object.entries(props as Props)) { if (v === undefined || v === null || v === false) continue; if (k === 'on') el.addEventListener(el.tagName === 'INPUT' || el.tagName === 'SELECT' ? 'input' : 'click', e => { if (el.tagName === 'BUTTON') tap(el); (v as (e: Event) => void)(e); }); else if (k === 'style') el.setAttribute('style', String(v)); else if (k in el && k !== 'list') (el as unknown as Record<string, unknown>)[k] = v; else el.setAttribute(k, v === true ? '' : String(v)); } } else kids.unshift(props as Child);
  const add = (c: Child) => { if (c === null || c === undefined || c === false) return; if (Array.isArray(c)) c.forEach(add); else el.append(c instanceof Node ? c : String(c)); }; kids.forEach(add); return el as unknown as El<S>;
}
function tap(el: HTMLElement) { audio.unlock(); audio.play(el.classList.contains('back') ? 'back' : el.classList.contains('big') ? 'open' : 'tap'); if (settings.vibration) buzz(8); }
export const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
export const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
export const m2 = (n: number) => `${n.toFixed(2)} m`;
export const bar = (v: number, cls = '', max = 100) => h('div.bar' + (cls ? '.' + cls : ''), h('i', { style: `width:${Math.max(0, Math.min(100, v / max * 100))}%` }));
const waiting: HTMLElement[] = []; let showing = 0;
/** Notices queue up so they never bury the game. */
export function toast(title: string, body = '', icon = '') { waiting.push(h('div.toast', null, icon ? h('span.ic', null, icon) : null, h('div', h('b', title), body && h('small', body)))); if (waiting.length > 5) waiting.splice(0, waiting.length - 5); pump(); }
function pump() { if (showing >= 1) return; if (waiting.length && document.querySelector('.modal,.wrcard,.film,.brand')) { showing++; setTimeout(() => { showing--; pump(); }, 500); return; } const t = waiting.shift(); if (!t) return; showing++; $('#toasts').append(t); const life = waiting.length ? 1500 : 2600; setTimeout(() => t.classList.add('out'), life); setTimeout(() => { t.remove(); showing--; pump(); }, life + 350); }
/** A dialog that resolves with the chosen value. */
export function ask<T>(title: string, body: Child, buttons: { label: string; value: T; kind?: string }[]): Promise<T> { return new Promise(res => { const back = h('div.modal', h('div.sheet', h('h2', title), h('div.body', body), h('div.row', ...buttons.map(b => h(`button.btn${b.kind ? '.' + b.kind : ''}`, { on: () => { back.remove(); res(b.value); } }, b.label))))); $('#ui').append(back); back.querySelector('button')?.focus({ preventScroll: true }); }); }
