// training.js — shared words and arithmetic for Planes de ejercicio (spec "Feature: Planes de ejercicio").
import { h } from './ui.js';

export const GROUPS = [
  ['pectoral', 'Pectoral'], ['espalda', 'Espalda'], ['biceps', 'Bíceps'], ['triceps', 'Tríceps'],
  ['deltoides_anterior', 'Deltoides anterior'], ['deltoides_medio', 'Deltoides medio'], ['deltoides_posterior', 'Deltoides posterior'],
  ['cuadriceps', 'Cuádriceps'], ['isquiosurales', 'Isquiosurales'], ['gluteo', 'Glúteo'], ['abdomen', 'Abdomen'],
  ['pantorrilla', 'Pantorrilla'], ['trapecio', 'Trapecio'], ['aductor', 'Aductor'], ['otro', 'Otro'],
];
export const GROUP_LABEL = Object.fromEntries(GROUPS);

// the client's RER scale (repeticiones en reserva), with his emojis; 5 = "5+", -1 = fallo (decision 6)
export const RER = [
  [5, '😴 RER 5+', 'Muy fácil: te quedan 5 o más repeticiones'],
  [4, '😇 RER 4', 'Te quedan 4 repeticiones'],
  [3, '🤯 RER 3', 'Te quedan 3 repeticiones'],
  [2, '😩 RER 2', 'Te quedan 2 repeticiones'],
  [1, '😵‍💫 RER 1', 'Te queda 1 repetición'],
  [0, '😦 RER 0', 'No podías hacer ni una más'],
  [-1, '🤥 RER −1 Fallo', 'No completaste la última repetición'],
];
const RER_BY = Object.fromEntries(RER.map(([v, label, meaning]) => [v, { label, meaning }]));
const short = (v) => (v === 5 ? '5+' : v === -1 ? 'fallo' : String(v));
// [lo, hi] → "RER 2" / "RER 2–3" / ""
export function rerText(rer) {
  if (!Array.isArray(rer)) return '';
  const [lo, hi] = rer;
  return lo === hi ? `RER ${short(lo)}` : `RER ${short(hi)}–${short(lo)}`;
}
export const rerMeaning = (rer) => (Array.isArray(rer) && rer[0] === rer[1] ? RER_BY[rer[0]]?.meaning || '' : Array.isArray(rer) ? `Entre ${short(rer[1])} y ${short(rer[0])} en reserva` : '');
export const rerLabel = (v) => RER_BY[v]?.label || '';

// one line → "4 × 8–12 · RER 2 · 90 s"
export function lineText(l) {
  return [`${l.sets} × ${l.reps || '—'}`, rerText(l.rer), l.rest ? `descanso ${l.rest}` : ''].filter(Boolean).join(' · ');
}

// volume (decision 3): planned sets, once, for each exercise's main group → [[group, sets]] (most first) and the total
export function volume(items) {
  const by = new Map();
  for (const it of items || []) if (it && it.group) by.set(it.group, (by.get(it.group) || 0) + (Number(it.sets) || 0));
  const rows = [...by].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || (GROUP_LABEL[a[0]] || '').localeCompare(GROUP_LABEL[b[0]] || ''));
  return { rows, total: rows.reduce((a, [, n]) => a + n, 0) };
}

// the "Volumen" box: a table of sets per muscle group, with a bar in text and in CSS
export function volumeBox(items, { title = 'Volumen', id } = {}) {
  const v = volume(items);
  const box = h('section', { class: 'plato-vol', id, 'aria-label': title }, h('h3', { class: 'plato-vol-title', text: title }));
  if (!v.rows.length) { box.append(h('p', { class: 'plato-muted plato-small', text: 'Agrega ejercicios para ver las series por grupo muscular.' })); return box; }
  const max = v.rows[0][1];
  box.append(h('table', { class: 'table plato-vol-table', 'data-table': 'volume' },
    h('caption', { class: 'sr-only', text: `${title}: series por grupo muscular` }),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Grupo muscular' }), h('th', { scope: 'col', text: 'Series' }))),
    h('tbody', {}, ...v.rows.map(([g, n]) => h('tr', { dataset: { group: g } },
      h('th', { scope: 'row', text: GROUP_LABEL[g] || g }),
      h('td', {}, h('span', { class: 'plato-vol-n', text: String(n) }), h('span', { class: 'plato-vol-bar', style: `--w:${Math.round((n / max) * 100)}%`, 'aria-hidden': 'true' }))))),
    h('tfoot', {}, h('tr', {}, h('th', { scope: 'row', text: 'Total' }), h('td', { text: String(v.total) })))));
  box.append(h('p', { class: 'plato-muted plato-small', text: 'Cuenta las series planeadas, una vez, para el grupo principal de cada ejercicio.' }));
  return box;
}

// a link that only opens http(s) videos, in a new tab
export function videoLink(url, label = 'Ver video') {
  if (!/^https?:\/\//i.test(url || '')) return null;
  return h('a', { class: 'plato-video-link', href: url, target: '_blank', rel: 'noopener noreferrer' }, `${label} ↗`);
}
