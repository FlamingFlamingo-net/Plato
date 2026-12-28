// routine-lines.js — the exercise lines editor shared by Rutinas and the patient's training plan (spec "Feature: Planes de ejercicio").
// createLinesEditor({ prefix, library, lines, onChange, closed }) → { el, setLines(lines), lines() }
// Ids: #<prefix>-lines, #<prefix>-q, #<prefix>-results, and per line #<prefix>-<i>-sets / -reps / -rer / -rest / -note / -up / -down.
import { h, icon } from './ui.js';
import { normText } from './tags.js';
import { GROUP_LABEL, RER, rerText, lineText, videoLink } from './training.js';

export const MAX_ITEMS = 60, MAX_SETS = 20;
// RER objetivo choices: none, each value, and the usual ranges (stored as [lo, hi])
const RER_CHOICES = [['', 'Sin objetivo'], ...RER.map(([v, label]) => [`${v},${v}`, label]), ...[[3, 4], [2, 3], [1, 2], [0, 1]].map(([lo, hi]) => [`${lo},${hi}`, rerText([lo, hi])])];

// what goes to the server for one line (the server adds the exercise snapshot)
export const cleanLine = (l) => ({ exercise: l.exercise, sets: Number(l.sets), reps: (l.reps || '').trim(), rer: l.rer || null, rest: (l.rest || '').trim(), note: (l.note || '').trim() });
export const badSets = (lines) => lines.findIndex((l) => !Number.isInteger(Number(l.sets)) || Number(l.sets) < 1 || Number(l.sets) > MAX_SETS);

export function createLinesEditor({ prefix, library, lines: start = [], onChange = () => {}, closed = false, label = 'Ejercicios' }) {
  let lines = start.map((l) => ({ ...l }));
  const byId = new Map(library.map((x) => [x.id, x]));
  const linesEl = h('ol', { class: 'plato-rt-lines', id: `${prefix}-lines`, 'aria-label': label });
  const qIn = h('input', { class: 'input', type: 'search', id: `${prefix}-q`, autocomplete: 'off', placeholder: 'Buscar en la biblioteca', 'aria-controls': `${prefix}-results` });
  const results = h('ul', { class: 'plato-dish-results', id: `${prefix}-results`, hidden: true });
  const msg = h('p', { class: 'plato-form-error', role: 'alert', hidden: true });
  const say = (m) => { msg.textContent = m || ''; msg.hidden = !m; };
  const changed = () => onChange(lines);

  function render() {
    linesEl.replaceChildren(...lines.map((l, i) => {
      const id = `${prefix}-${i}`;
      const field = (lab, input) => h('div', { class: 'field' }, h('label', { for: input.id, text: lab }), input);
      const ro = closed ? { disabled: true } : {};
      const sets = h('input', { class: 'input', type: 'number', id: `${id}-sets`, min: '1', max: String(MAX_SETS), step: '1', inputmode: 'numeric', value: l.sets ?? 3, ...ro });
      sets.addEventListener('input', () => { l.sets = sets.value === '' ? 0 : Number(sets.value); changed(); });
      const reps = h('input', { class: 'input', id: `${id}-reps`, maxlength: 20, value: l.reps || '', placeholder: '8–12', ...ro });
      reps.addEventListener('input', () => { l.reps = reps.value; changed(); });
      const cur = Array.isArray(l.rer) ? `${l.rer[0]},${l.rer[1]}` : '';
      const rer = h('select', { class: 'select', id: `${id}-rer`, ...ro }, ...RER_CHOICES.map(([v, t]) => h('option', { value: v, selected: v === cur }, t)));
      rer.addEventListener('change', () => { l.rer = rer.value ? rer.value.split(',').map(Number) : null; changed(); });
      const rest = h('input', { class: 'input', id: `${id}-rest`, maxlength: 20, value: l.rest || '', placeholder: '90 s', ...ro });
      rest.addEventListener('input', () => { l.rest = rest.value; changed(); });
      const note = h('input', { class: 'input', id: `${id}-note`, maxlength: 200, value: l.note || '', placeholder: 'Opcional', ...ro });
      note.addEventListener('input', () => { l.note = note.value; changed(); });
      const move = (d) => { const j = i + d; if (j < 0 || j >= lines.length) return; [lines[i], lines[j]] = [lines[j], lines[i]]; changed(); render(); document.getElementById(`${prefix}-${j}-${d < 0 ? 'up' : 'down'}`)?.focus(); };
      const inLib = byId.has(l.exercise);
      return h('li', { class: 'plato-rt-line', dataset: { i: String(i) } },
        h('div', { class: 'plato-row plato-row--between plato-rt-line-head' },
          h('div', {}, h('strong', { text: `${String.fromCharCode(65 + (i % 26))}. ${l.name}` }),
            h('span', { class: 'plato-muted plato-small', text: ` · ${GROUP_LABEL[l.group] || ''}${inLib ? '' : ' · ya no está en la biblioteca (se conserva)'}` }), ' ', videoLink(l.video)),
          closed ? null : h('div', { class: 'plato-row' },
            h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'icon-sm', type: 'button', id: `${id}-up`, 'aria-label': `Subir ${l.name}`, disabled: i === 0, onclick: () => move(-1) }, '↑'),
            h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'icon-sm', type: 'button', id: `${id}-down`, 'aria-label': `Bajar ${l.name}`, disabled: i === lines.length - 1, onclick: () => move(1) }, '↓'),
            h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'icon-sm', type: 'button', 'aria-label': `Quitar ${l.name}`, onclick: () => { lines.splice(i, 1); changed(); render(); qIn.focus(); } }, icon('trash', 16)))),
        h('div', { class: 'plato-rt-fields' }, field('Series', sets), field('Repeticiones', reps), field('RER objetivo', rer), field('Descanso', rest), field('Nota', note)));
    }));
  }
  function renderResults() {
    const needle = normText(qIn.value);
    if (!needle) { results.hidden = true; results.replaceChildren(); return; }
    const found = library.filter((x) => !x.archived_at && normText(`${x.name} ${GROUP_LABEL[x.muscle_group] || ''}`).includes(needle)).slice(0, 8);
    results.hidden = false;
    results.replaceChildren(...(found.length ? found.map((x) => h('li', {}, h('button', { class: 'plato-dish-result', type: 'button', onclick: () => add(x) },
      h('strong', { text: x.name }), h('span', { class: 'plato-muted plato-small', text: ` ${GROUP_LABEL[x.muscle_group] || ''}${x.nutritionist ? ' · tuyo' : ''}` }))))
      : [h('li', { class: 'plato-muted plato-small', text: 'Ningún ejercicio coincide. Agrégalo en Catálogo → Ejercicios.' })]));
  }
  function add(x) {
    if (lines.length >= MAX_ITEMS) { say(`Máximo ${MAX_ITEMS} ejercicios.`); return; }
    say('');
    lines.push({ exercise: x.id, name: x.name, group: x.muscle_group, video: x.video_url, sets: 3, reps: '', rer: null, rest: '', note: '' });
    qIn.value = ''; renderResults(); changed(); render();
    document.getElementById(`${prefix}-${lines.length - 1}-sets`)?.focus();
  }
  qIn.addEventListener('input', renderResults);
  qIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); results.querySelector('button')?.click(); } });
  render();
  const el = h('div', { class: 'plato-stack plato-rt-editor' }, linesEl,
    closed ? null : h('div', { class: 'field plato-rt-add' }, h('label', { for: `${prefix}-q`, text: 'Agregar ejercicio' }), qIn, results), msg);
  return {
    el,
    lines: () => lines,
    setLines(next) { lines = (next || []).map((l) => ({ ...l })); render(); },
    focusSearch: () => qIn.focus(),
  };
}

export { lineText };
