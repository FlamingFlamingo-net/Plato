// patient-training.js — the patient page's "Entrenamiento" tab (spec "Feature: Planes de ejercicio", s2): the patient's plan.
// Weeks (one by default; "Agregar semana" copies the last) × Lun–Dom; each day a name and exercise lines, or a rest day.
// "Usar rutina" copies a routine into chosen days (a copy: later routine changes don't touch the plan). Saved on "Guardar plan".
import { list, create, update, q, WEEKDAYS, localDate } from './api.js';
import { listAll } from './tags.js';
import { h, icon, toast, busy, shortDate } from './ui.js';
import { createLinesEditor, cleanLine, badSets, MAX_SETS } from './routine-lines.js';
import { weeklyVolumeTable, planDay, lineText } from './training.js';

const MAX_WEEKS = 12;
const short = (d) => WEEKDAYS[d - 1].slice(0, 3);
const mondayOf = (ymd) => { const d = new Date(`${ymd}T12:00:00`); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return localDate(d); };

export async function mountTraining(panel, { patient, me, closed }) {
  panel.replaceChildren(h('p', { class: 'plato-muted', role: 'status', text: 'Cargando…' }));
  const [[plan], library, routines] = await Promise.all([
    list('training_plans', { filter: `patient = ${q(patient.id)}`, perPage: 1 }),
    listAll('exercises', { filter: 'archived_at = ""' }).catch(() => []),
    closed ? [] : list('routines', { filter: 'archived_at = ""', perPage: 500, sort: 'name' }).catch(() => []),
  ]);
  let saved = plan || null;
  let weeks = structuredClone(saved?.weeks?.length ? saved.weeks : [{}]);
  let week = 0, day = 1, dirty = false;
  const today = localDate();
  const now = planDay({ weeks, start_date: saved?.start_date || mondayOf(today) }, today);
  if (now && !now.before) { week = now.week; day = now.weekday; }

  const state = h('span', { class: 'plato-muted plato-small', id: 'tp-state', role: 'status' });
  const setDirty = (v) => { dirty = v; state.textContent = v ? 'Cambios sin guardar' : saved ? `Guardado ${shortDate(saved.updated)}` : 'Aún no se guarda'; };
  const err = h('p', { class: 'plato-form-error', role: 'alert', hidden: true });
  const say = (m) => { err.textContent = m || ''; err.hidden = !m; };
  const ro = closed ? { disabled: true } : {};
  const start = h('input', { class: 'input', type: 'date', id: 'tp-start', value: saved?.start_date || mondayOf(today), required: true, ...ro });
  const notes = h('textarea', { class: 'textarea', id: 'tp-notes', rows: 2, maxlength: 1000, placeholder: 'Ej. Calienta 10 minutos antes de empezar.', ...ro });
  notes.value = saved?.notes || '';
  const todayLine = h('p', { class: 'plato-muted plato-small', id: 'tp-today' });
  const weekBar = h('div', { class: 'plato-row plato-tp-weeks', role: 'group', 'aria-label': 'Semanas del plan' });
  const dayBar = h('div', { class: 'plato-days', role: 'group', 'aria-label': 'Días de la semana' });
  const title = h('input', { class: 'input', id: 'tp-title', maxlength: 60, placeholder: 'Ej. Empujes (vacío y sin ejercicios = descanso)', ...ro });
  const dayHead = h('h3', { class: 'plato-tp-dayhead', id: 'tp-dayhead' });
  const volEl = h('div', { id: 'tp-volume' });
  const cur = () => (weeks[week][String(day)] ||= { title: '', items: [] });
  const ed = createLinesEditor({ prefix: 'tp', library, closed, label: 'Ejercicios del día', onChange: (lines) => { cur().items = lines; setDirty(true); paintBars(); paintVolume(); } });

  function paintToday() {
    const pd = planDay({ weeks, start_date: start.value }, today);
    todayLine.textContent = !start.value ? '' : pd?.before ? `El plan empieza el ${shortDate(start.value)}. Antes de esa fecha el paciente no ve entrenamiento.`
      : `Hoy el paciente ve: semana ${pd.week + 1}, ${WEEKDAYS[pd.weekday - 1].toLowerCase()}${pd.repeating ? ' (ya pasó la última semana: se repite)' : ''}.`;
  }
  function paintBars() {
    weekBar.replaceChildren(...weeks.map((_, i) => h('button', { class: 'btn', 'data-variant': i === week ? undefined : 'outline', 'data-size': 'sm', type: 'button', 'aria-pressed': String(i === week), dataset: { week: String(i + 1) },
      onclick: () => { week = i; paintAll(); } }, `Semana ${i + 1}`)),
      closed ? null : h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'sm', type: 'button', id: 'tp-add-week', disabled: weeks.length >= MAX_WEEKS,
        title: 'Copia la última semana para que la ajustes', onclick: () => { weeks.push(structuredClone(weeks[weeks.length - 1])); week = weeks.length - 1; setDirty(true); paintAll(); toast(`Semana ${weeks.length} agregada: es una copia de la semana ${weeks.length - 1}.`); } }, icon('plus', 16), 'Agregar semana'),
      closed || weeks.length < 2 ? null : h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'sm', type: 'button', id: 'tp-del-week',
        onclick: () => { if (!confirm(`¿Quitar la semana ${week + 1}?`)) return; weeks.splice(week, 1); week = Math.max(0, week - 1); setDirty(true); paintAll(); } }, icon('trash', 16), 'Quitar esta semana'));
    dayBar.replaceChildren(...WEEKDAYS.map((name, i) => {
      const d = weeks[week][String(i + 1)], has = d && (d.title || d.items?.length);
      return h('button', { class: 'btn plato-tp-day', 'data-variant': i + 1 === day ? undefined : 'outline', 'data-size': 'sm', type: 'button', 'aria-pressed': String(i + 1 === day), 'aria-label': `${name}: ${has ? d.title || `${d.items.length} ejercicios` : 'descanso'}`, dataset: { day: String(i + 1) },
        onclick: () => { day = i + 1; paintDay(); paintBars(); } }, h('span', { text: short(i + 1) }), h('small', { text: has ? (d.title || `${d.items.length} ej.`) : 'Descanso' }));
    }));
  }
  function paintDay() {
    const d = weeks[week][String(day)];
    dayHead.textContent = `${WEEKDAYS[day - 1]}, semana ${week + 1}`;
    title.value = d?.title || '';
    ed.setLines(d?.items || []);
  }
  const paintVolume = () => volEl.replaceChildren(weeklyVolumeTable(weeks, { id: 'tp-volume-box' }));
  function paintAll() { paintBars(); paintDay(); paintVolume(); paintToday(); }
  title.addEventListener('input', () => { cur().title = title.value; setDirty(true); paintBars(); });
  start.addEventListener('input', () => { setDirty(true); paintToday(); });
  notes.addEventListener('input', () => setDirty(true));

  // "Usar rutina": a routine into chosen days of this week (copies)
  function openUse() {
    if (!routines.length) { toast('Aún no tienes rutinas. Créalas en Catálogo → Rutinas.', 'error'); return; }
    const chosen = new Set([day]);
    const pick = h('div', { class: 'plato-stack-sm', role: 'radiogroup', 'aria-label': 'Rutina' }, ...routines.map((r, i) => h('label', { class: 'plato-row plato-tp-pick' },
      h('input', { type: 'radio', name: 'tp-routine', value: r.id, checked: i === 0 }), h('span', {}, h('strong', { text: r.name }), h('span', { class: 'plato-muted plato-small', text: ` · ${(r.items || []).length} ejercicios` })))));
    const days = h('div', { class: 'plato-days', role: 'group', 'aria-label': 'Días' });
    const paintDays = () => days.replaceChildren(...WEEKDAYS.map((name, i) => h('button', { class: 'btn', 'data-variant': chosen.has(i + 1) ? undefined : 'outline', 'data-size': 'sm', type: 'button', 'aria-pressed': String(chosen.has(i + 1)), 'aria-label': name, dataset: { useDay: String(i + 1) },
      onclick: () => { chosen.has(i + 1) ? chosen.delete(i + 1) : chosen.add(i + 1); paintDays(); } }, short(i + 1))));
    paintDays();
    const dlg = h('dialog', { class: 'dialog', id: 'tp-use-dialog', 'aria-labelledby': 'tp-use-title' }, h('div', {},
      h('header', {}, h('h2', { id: 'tp-use-title', text: `Usar rutina — semana ${week + 1}` }), h('p', { text: 'Se copia a los días que elijas. Si cambias la rutina después, el plan no cambia.' })),
      h('section', { class: 'plato-stack' }, pick, h('p', { class: 'plato-label-like', text: 'Días' }), days),
      h('footer', { class: 'plato-actions' }, h('button', { class: 'btn', 'data-variant': 'outline', type: 'button', onclick: () => dlg.close() }, 'Cancelar'),
        h('button', { class: 'btn', type: 'button', id: 'tp-use-go', onclick: () => {
          const r = routines.find((x) => x.id === pick.querySelector('input:checked')?.value);
          if (!r || !chosen.size) return;
          for (const d of chosen) weeks[week][String(d)] = { title: r.name, items: structuredClone(r.items || []) };
          dlg.close(); setDirty(true); paintAll();
          toast(`“${r.name}” copiada a ${chosen.size} ${chosen.size === 1 ? 'día' : 'días'}.`);
        } }, 'Usar'))));
    document.body.append(dlg);
    dlg.addEventListener('close', () => dlg.remove());
    dlg.showModal();
  }

  async function save(btn) {
    say('');
    if (!start.value) { say('Elige la fecha de inicio del plan.'); start.focus(); return; }
    for (const [wi, w] of weeks.entries()) for (const [k, d] of Object.entries(w)) {
      const b = badSets(d.items || []);
      if (b >= 0) { week = wi; day = Number(k); paintAll(); say(`${WEEKDAYS[day - 1]}, semana ${wi + 1}: las series van de 1 a ${MAX_SETS}.`); return; }
    }
    const body = { start_date: start.value, notes: notes.value.trim(),
      weeks: weeks.map((w) => Object.fromEntries(Object.entries(w).filter(([, d]) => d && ((d.title || '').trim() || d.items?.length)).map(([k, d]) => [k, { title: (d.title || '').trim(), items: (d.items || []).map(cleanLine) }]))) };
    try {
      saved = await busy(btn, () => (saved ? update('training_plans', saved.id, body) : create('training_plans', { ...body, patient: patient.id, nutritionist: me.id })));
    } catch (e) { say(e.message); return; }
    weeks = structuredClone(saved.weeks.length ? saved.weeks : [{}]);
    setDirty(false); paintAll();
    toast('Plan de ejercicio guardado. Tu paciente ya lo ve en su app.');
  }

  addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
  panel.replaceChildren(h('div', { class: 'plato-stack plato-tp' },
    h('div', { class: 'plato-row plato-row--between', style: 'align-items:flex-start' },
      h('div', {}, h('h2', { class: 'plato-section-title', text: 'Plan de ejercicio' }),
        h('p', { class: 'plato-muted plato-small', style: 'margin:0', text: 'Cada día: un nombre y sus ejercicios, o descanso. Una semana se repite; agrega semanas para progresar.' })),
      closed ? null : h('button', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', type: 'button', id: 'tp-use', onclick: openUse }, icon('copy', 16), 'Usar rutina')),
    h('div', { class: 'plato-tp-meta' },
      h('div', { class: 'field' }, h('label', { for: 'tp-start', text: 'Empieza' }), start, todayLine),
      h('div', { class: 'field' }, h('label', { for: 'tp-notes' }, 'Indicaciones ', h('span', { class: 'plato-muted plato-small', text: '(las ve tu paciente)' })), notes)),
    weekBar, dayBar,
    h('section', { class: 'card plato-stack plato-rt-card', 'aria-labelledby': 'tp-dayhead' }, dayHead,
      h('div', { class: 'field' }, h('label', { for: 'tp-title', text: 'Nombre del día' }), title),
      ed.el,
      closed ? null : h('div', { class: 'plato-row' }, h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'sm', type: 'button', id: 'tp-rest',
        onclick: () => { delete weeks[week][String(day)]; setDirty(true); paintAll(); } }, 'Hacer este día descanso'))),
    volEl, err,
    closed ? null : h('div', { class: 'plato-row plato-row--between plato-mp-actions' }, state,
      h('button', { class: 'btn', type: 'button', id: 'tp-save', onclick: (ev) => save(ev.currentTarget) }, 'Guardar plan'))));
  paintAll();
  setDirty(false);
}

export { lineText };
