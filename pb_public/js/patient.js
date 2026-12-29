// patient.js — one patient, seen by their nutritionist: measurements, diet, meal photos, private notes, access link.
import { localMonday,
  requireRole, view, list, count, create, update, remove, newInvite, closeAccount, reopenAccount, photoUrl, signOut, q,
  SLOTS, SLOT_LABEL, WEEKDAYS, localDate, dateOnly, isCheck, slotsFor, snacksOf, DEFAULT_SNACKS,
} from './api.js';
import { sortItems } from './list-tabs.js';
import { h, icon, toast, formError, busy, offlineBanner, wireTabs, age, isMinor, longDate, shortDate, timeOf, num } from './ui.js';
import { activitySummary } from './activity.js';
import { weekList, cleanMeals, daysFilled } from './week.js';
import { createPlanEditor } from './plan-editor.js';
import { listAll } from './tags.js';
import { slotLines, lineText, kcalText, dayNumbers } from './plan-math.js';
import { POSE_LABEL } from './progress-photos.js';
import { feedbackEl, hasFeedback } from './feedback.js';
import { feedbackControls } from './feedback-dialog.js';
import { loadGoalData, weekCard, weeklyChart, mondayOf, addDays, kindsFor, goalText, SERVICE_LABEL, serviceCards, hasNutrition, hasTraining } from './goals.js';
import { weightChart } from './charts.js';
import { mountPatientAppointments } from './patient-appts.js';
import { loadMoods, moodStrip, weekSummary } from './mood.js';
import { mountTraining } from './patient-training.js';

offlineBanner();
const me = await requireRole('nutritionists');
document.getElementById('clinic').textContent = me.clinic_name || '';
document.getElementById('sign-out').addEventListener('click', signOut);

const id = new URL(location.href).searchParams.get('id') || '';
const statusEl = document.getElementById('status');
let patient;
try {
  patient = await view('patients', id);
} catch (e) {
  statusEl.textContent = e.status === 404 ? 'No encontrado. Este paciente no existe o no es tuyo.' : e.message;
  await new Promise(() => {}); // stop here: the message is the whole page (no uncaught error)
}
statusEl.hidden = true;
document.getElementById('content').hidden = false;
document.title = `${patient.name} — AHT Fitness`;

const pid = q(patient.id);
// A closed (archived) account is read-only: no edit controls anywhere. The server rules enforce it too.
const closed = !!patient.archived_at;

// ---------- Header ----------
function renderHead() {
  document.getElementById('p-name').textContent = patient.name;
  document.getElementById('p-initials').textContent = patient.name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
  const a = age(dateOnly(patient.birth_date));
  document.getElementById('p-meta').textContent = [
    patient.sex === 'female' ? 'Mujer' : 'Hombre',
    a != null ? `${a} años` : null,
    patient.height_cm ? `${num(patient.height_cm)} cm` : null,
    closed ? `Archivado el ${shortDate(patient.archived_at)}` : patient.joined ? 'Usa la app' : 'Aún sin app',
  ].filter(Boolean).join(' · ');
  renderAge();
  document.getElementById('closed-banner').hidden = !closed;
  if (closed) document.getElementById('closed-title').textContent = `Paciente archivado el ${longDate(patient.archived_at).toLowerCase()}`;
}
renderHead();
mountPatientAppointments(document.getElementById('p-appts'), { me, patient, closed });

// ---------- Overview / measurements ----------
let measurements = [];
const mForm = document.getElementById('m-form');
mForm.date.value = localDate();
mForm.hidden = closed;

async function loadMeasurements() {
  measurements = await list('measurements', { filter: `patient = ${pid}`, sort: 'date,created' });
  renderMeasurements();
  renderMood().catch((e) => { document.getElementById('mood-sub').textContent = e.message; });
}

// Mood check-in (spec "Feature: Mood check-in"): the last 14 days, the week in words, the notes.
async function renderMood() {
  const from = new Date(); from.setDate(from.getDate() - 13);
  const rows = await loadMoods(patient.id, localDate(from));
  document.getElementById('mood-sub').textContent = weekSummary(rows);
  document.getElementById('mood-body').replaceChildren(...moodStrip(rows));
}

function renderMeasurements() {
  const last = measurements.at(-1);
  const first = measurements[0];
  const stats = document.getElementById('stats');
  const bmi = last && patient.height_cm ? last.weight_kg / (patient.height_cm / 100) ** 2 : null;
  const stat = (label, value) => h('div', { class: 'plato-stat' }, h('span', { text: label }), h('strong', { text: value }));
  stats.replaceChildren(
    stat('Peso actual', last ? `${num(last.weight_kg)} kg` : '—'),
    stat('Cambio total', last && first !== last ? `${last.weight_kg - first.weight_kg > 0 ? '+' : ''}${num(last.weight_kg - first.weight_kg)} kg` : '—'),
    stat('Grasa', last?.body_fat_pct ? `${num(last.body_fat_pct)} %` : '—'),
    stat('Cintura', last?.waist_cm ? `${num(last.waist_cm)} cm` : '—'),
    stat('IMC', bmi ? num(bmi) : '—'),
  );
  document.getElementById('chart').replaceChildren(weightChart(measurements));
  const rows = document.getElementById('m-rows');
  rows.replaceChildren();
  if (!measurements.length) {
    rows.append(h('tr', {}, h('td', { colspan: 5, class: 'plato-muted', text: closed ? 'Sin mediciones.' : 'Aún no hay mediciones. Agrega la primera arriba.' })));
  }
  for (const m of [...measurements].reverse()) {
    const d = dateOnly(m.date);
    rows.append(h('tr', {},
      h('td', { text: shortDate(d) }),
      h('td', { class: 'num', text: num(m.weight_kg) }),
      h('td', { class: 'num', text: m.body_fat_pct ? num(m.body_fat_pct) : '—' }),
      h('td', { class: 'num', text: m.waist_cm ? num(m.waist_cm) : '—' }),
      h('td', { class: 'num' }, closed ? null : h('button', {
        class: 'btn', 'data-variant': 'ghost', 'data-size': 'icon-sm', type: 'button',
        'aria-label': `Borrar medición del ${shortDate(d)}`,
        onclick: async () => {
          if (!confirm(`¿Borrar la medición del ${shortDate(d)}?`)) return;
          try { await remove('measurements', m.id); } catch (e) { toast(e.message, 'error'); return; }
          await loadMeasurements();
          toast('Medición borrada.');
        },
      }, icon('trash', 16)))));
  }
}

mForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError(mForm, '');
  if (!mForm.reportValidity()) return;
  const d = Object.fromEntries(new FormData(mForm));
  const body = { patient: patient.id, date: `${d.date} 12:00:00.000Z`, weight_kg: Number(d.weight_kg) };
  if (d.body_fat_pct) body.body_fat_pct = Number(d.body_fat_pct);
  if (d.waist_cm) body.waist_cm = Number(d.waist_cm);
  try {
    await busy(mForm.querySelector('[type=submit]'), () => create('measurements', body));
  } catch (err) { formError(mForm, err.message); return; }
  mForm.reset();
  mForm.date.value = localDate();
  await loadMeasurements();
  toast('Medición guardada.');
});

// ---------- Diet ----------
const dietForm = document.getElementById('diet-form');
const dayBtns = document.getElementById('days');
const mealFields = document.getElementById('meal-fields');
const dietState = document.getElementById('diet-state');
let diet = null;
let meals = {};
let snacks = DEFAULT_SNACKS;   // colaciones a day (0-4), per diet
let day = 1;
let dirty = false;

const dayMeals = (d) => (meals[d] ||= {});
const filledSlots = (d) => slotsFor(snacks).filter(([k]) => (meals[d]?.[k] || '').trim() || slotLines(planEd?.plan, d, k).length).length;
let planEd = null;   // dishes inside the meals (plan-editor.js), made when the diet tab loads

// "Colaciones al día: 0 1 2 3 4". Fewer hides rows; their text stays and comes back.
const SNACK_HINT = ['Solo desayuno, comida y cena.', 'Colación de la tarde.', 'Mañana y tarde.', 'Mañana, tarde y nocturna.', 'Previa al desayuno, mañana, tarde y nocturna.'];
function renderSnacks() {
  document.getElementById('snacks').replaceChildren(...[0, 1, 2, 3, 4].map((n) => h('button', {
    type: 'button', 'aria-pressed': String(n === snacks), disabled: closed ? true : null,
    'aria-label': `${n} ${n === 1 ? 'colación' : 'colaciones'} al día`,
    onclick: () => { if (n === snacks) return; snacks = n; setDirty(true); renderSnacks(); renderDays(); renderMeals(); },
  }, String(n))));
  document.getElementById('snacks-hint').textContent = SNACK_HINT[snacks];
}

function setDirty(v) {
  dirty = v;
  dietState.textContent = v ? 'Cambios sin guardar' : diet ? `Guardada ${shortDate(diet.updated)}` : 'Aún no hay dieta';
}
addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });

function renderDays() {
  dayBtns.replaceChildren(...WEEKDAYS.map((name, i) => {
    const d = i + 1;
    const n = filledSlots(d);
    return h('button', {
      class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', type: 'button', 'aria-pressed': String(d === day),
      'aria-label': `${name}, ${n} de ${slotsFor(snacks).length} comidas`,
      onclick: () => { day = d; renderDays(); renderMeals(); },
    }, name.slice(0, 3), n ? h('span', { class: 'plato-day-dot', 'aria-hidden': 'true' }) : null);
  }));
}

function renderMeals() {
  document.getElementById('day-title').textContent = WEEKDAYS[day - 1];
  const shown = slotsFor(snacks).map(([k]) => k);
  const totalsWrap = h('div', { id: 'plan-totals-wrap' });
  const paintTotals = () => { const el = planEd?.totalsEl(day, meals, shown); totalsWrap.replaceChildren(...(el ? [el] : [])); };
  const paintStale = () => {
    const ids = planEd ? planEd.stale() : [], box = document.getElementById('plan-stale');
    box.hidden = !ids.length || closed;
    if (box.hidden) return;
    box.replaceChildren(h('span', { text: `${ids.length === 1 ? 'Una receta cambió' : `${ids.length} recetas cambiaron`} desde que guardaste esta dieta. Tus pacientes siguen viendo los valores guardados. ` }),
      h('button', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', type: 'button', id: 'plan-refresh-all', onclick: () => { planEd.refreshIds(ids); setDirty(true); renderMeals(); } }, 'Actualizar todas'));
  };
  if (planEd) planEd.onChange = (_d, _k, structural) => { setDirty(true); renderDays(); paintTotals(); if (structural) paintStale(); };
  mealFields.replaceChildren(...slotsFor(snacks).map(([key, label]) => {
    const fid = `meal-${key}`;
    const ta = h('textarea', { class: 'textarea', id: fid, rows: 2, maxlength: 600, placeholder: key.startsWith('snack') ? 'Ej. 1 manzana y 10 almendras' : 'Ej. 2 huevos a la mexicana, 2 tortillas, 1 taza de papaya' });
    ta.value = dayMeals(day)[key] || '';
    ta.readOnly = closed;
    ta.addEventListener('input', () => {
      dayMeals(day)[key] = ta.value;
      setDirty(true);
      renderDays();
      paintTotals();
    });
    return h('div', { class: 'plato-meal-field' },
      h('label', { for: fid }, h('span', { class: 'plato-swatch', style: `--swatch: var(--slot-${key})`, 'aria-hidden': 'true' }), label),
      ta, planEd ? planEd.slotEl(day, key, label) : null);
  }), totalsWrap);
  paintTotals();
  paintStale();
}

document.getElementById('copy-day').addEventListener('click', () => {
  if (!confirm(`¿Copiar las comidas del ${WEEKDAYS[day - 1].toLowerCase()} a todos los días? Reemplaza lo que haya.`)) return;
  for (let d = 1; d <= 7; d++) if (d !== day) meals[d] = { ...dayMeals(day) };
  planEd?.copyDay(day);
  setDirty(true);
  renderDays();
  renderMeals();
  toast('Copiado a toda la semana. Falta guardar.');
});

dietForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError(dietForm, '');
  // Trim and drop empty slots so the patient app only shows planned meals.
  const clean = cleanMeals(meals);
  if (planEd?.hasBad()) { formError(dietForm, 'Revisa las porciones de las recetas: de 0.25 a 20, de cuarto en cuarto.'); return; }
  const body = { title: dietForm.title.value.trim(), meals: clean, snacks, plan: planEd ? planEd.clean() : {}, plan_refresh: planEd ? planEd.refreshList() : [] };
  try {
    diet = await busy(dietForm.querySelector('[type=submit]'), () =>
      diet ? update('diets', diet.id, body) : create('diets', { ...body, patient: patient.id }));
  } catch (err) { formError(dietForm, err.message); return; }
  meals = structuredClone(clean);
  planEd?.load(diet.plan, diet.plan_calc);
  setDirty(false);
  renderDays();
  renderMeals();
  toast('Dieta guardada. Tu paciente ya la ve en su app.');
});

// ---------- Age (spec "Age limits"): badge + birth date edit ----------
const bdDialog = document.getElementById('bd-dialog');
const bdForm = document.getElementById('bd-form');
const bdDate = document.getElementById('bd-date');
for (const id of ['bd-cancel', 'bd-x']) document.getElementById(id).addEventListener('click', () => bdDialog.close());
bdDialog.addEventListener('click', (e) => { if (e.target === bdDialog) bdDialog.close(); });
function openBirth() {
  formError(bdForm, '');
  bdDate.max = new Date().toLocaleDateString('en-CA');
  bdDate.value = dateOnly(patient.birth_date);
  bdDialog.showModal();
  bdDate.focus();
}
function renderAge() {
  const el = document.getElementById('p-age');
  const birth = dateOnly(patient.birth_date);
  const parts = [];
  if (!birth) parts.push(h('span', { class: 'badge', 'data-variant': 'destructive' }, icon('alert', 14), 'Falta la fecha de nacimiento'));
  else if (isMinor(birth)) parts.push(h('span', { class: 'badge', 'data-variant': 'secondary' }, icon('user', 14), 'Menor de edad: sin fotos de progreso'));
  if (!closed) {
    parts.push(h('button', { class: 'btn', 'data-variant': birth ? 'link' : 'outline', 'data-size': 'sm', type: 'button', id: 'edit-birth', onclick: openBirth },
      birth ? 'Cambiar fecha de nacimiento' : 'Agregar fecha de nacimiento'));
  }
  el.replaceChildren(...parts);
  el.hidden = !parts.length;
}
bdForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError(bdForm, '');
  if (!bdDate.value) { formError(bdForm, 'Elige la fecha de nacimiento.'); return; }
  if (bdDate.value > bdDate.max) { formError(bdForm, 'La fecha no puede ser en el futuro.'); return; }
  try {
    patient = await busy(document.getElementById('bd-save'), () => update('patients', patient.id, { birth_date: `${bdDate.value} 12:00:00.000Z` }));
  } catch (err) { formError(bdForm, err.message); return; }
  bdDialog.close();
  renderHead();
  toast('Fecha de nacimiento guardada.');
});

// ---------- Templates (spec "Saved diet templates") ----------
// Save what is on screen as a private template; or copy a template into the editor (unsaved until "Guardar dieta").
const stDialog = document.getElementById('st-dialog');
const stForm = document.getElementById('st-form');
const stName = document.getElementById('st-name');
const stConflict = document.getElementById('st-conflict');
let stExisting = null;
for (const id of ['st-cancel', 'st-x']) document.getElementById(id).addEventListener('click', () => stDialog.close());
stDialog.addEventListener('click', (e) => { if (e.target === stDialog) stDialog.close(); });
// While the name is taken, the choice is Reemplazar or Guardar como copia (the main button hides).
const showConflict = (on) => { stConflict.hidden = !on; document.getElementById('st-save').hidden = on; };
stName.addEventListener('input', () => { showConflict(false); stExisting = null; });

document.getElementById('save-template').addEventListener('click', () => {
  if (!Object.keys(cleanMeals(meals)).length && !Object.keys(planEd?.clean() || {}).length) { toast('La semana está vacía. Escribe al menos una comida.', 'error'); return; }
  stForm.reset();
  formError(stForm, '');
  showConflict(false);
  stExisting = null;
  stName.value = dietForm.title.value.trim();
  stDialog.showModal();
  stName.focus();
  stName.select();
});

async function saveTemplate(mode) {
  const title = stName.value.trim();
  if (planEd?.hasGone()) throw new Error('Hay recetas borradas en la semana. Quítalas para guardar la plantilla.');
  // a template is never patient-facing: it always takes today's dish values
  const body = { title, meals: cleanMeals(meals), snacks, plan: planEd ? planEd.clean() : {}, plan_refresh: 'all' };
  if (mode === 'replace') return update('diet_templates', stExisting.id, { ...body, archived_at: '' });   // replacing an archived one restores it
  if (mode === 'copy') {
    const taken = new Set((await list('diet_templates', { fields: 'title', perPage: 500 })).map((t) => t.title));
    let n = 1, name;
    do { name = `${title} (copia${n > 1 ? ` ${n}` : ''})`; n++; } while (taken.has(name));
    return create('diet_templates', { ...body, title: name.slice(0, 120), nutritionist: me.id });
  }
  return create('diet_templates', { ...body, nutritionist: me.id });
}
async function finishSave(mode, button) {
  formError(stForm, '');
  try {
    const t = await busy(button, () => saveTemplate(mode));
    stDialog.close();
    toast(`Plantilla guardada: ${t.title}`);
  } catch (err) { formError(stForm, err.message); }
}
stForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError(stForm, '');
  if (!stForm.reportValidity()) return;
  const title = stName.value.trim();
  if (!title) { stName.setCustomValidity('Escribe un nombre.'); stForm.reportValidity(); stName.setCustomValidity(''); return; }
  try {
    [stExisting] = await list('diet_templates', { filter: `title = ${q(title)}`, perPage: 1 });
  } catch (err) { formError(stForm, err.message); return; }
  if (stExisting) {
    document.getElementById('st-conflict-title').textContent = stExisting.archived_at
      ? `Ya tienes una plantilla archivada llamada “${title}”. Si la reemplazas, vuelve a tus plantillas activas.`
      : `Ya tienes una plantilla llamada “${title}”.`;
    showConflict(true);
    document.getElementById('st-replace').focus();
    return;
  }
  await finishSave('new', document.getElementById('st-save'));
});
document.getElementById('st-replace').addEventListener('click', (e) => finishSave('replace', e.currentTarget));
document.getElementById('st-copy').addEventListener('click', (e) => finishSave('copy', e.currentTarget));

const utDialog = document.getElementById('ut-dialog');
const utList = document.getElementById('ut-list');
const utPreview = document.getElementById('ut-preview');
const utStatus = document.getElementById('ut-status');
const utUse = document.getElementById('ut-use');
let utTemplates = [];
for (const id of ['ut-cancel', 'ut-x']) document.getElementById(id).addEventListener('click', () => utDialog.close());
utDialog.addEventListener('click', (e) => { if (e.target === utDialog) utDialog.close(); });

document.getElementById('use-template').addEventListener('click', async () => {
  utList.querySelectorAll('label').forEach((l) => l.remove());
  utPreview.replaceChildren();
  utUse.disabled = true;
  utStatus.hidden = false;
  utStatus.textContent = 'Cargando…';
  utDialog.showModal();
  try {
    utTemplates = sortItems(await list('diet_templates', { filter: 'archived_at = ""', perPage: 500 }), 'name', { name: 'title' });
  } catch (err) { utStatus.textContent = err.message; return; }
  if (!utTemplates.length) {
    let archived = 0;
    try { archived = await count('diet_templates', 'archived_at != ""'); } catch { archived = 0; }
    utStatus.textContent = archived ? 'No tienes plantillas activas. Restaura una en Plantillas → Archivadas.' : 'Aún no tienes plantillas. Abre la dieta de un paciente y toca “Guardar como plantilla”.';
    return;
  }
  utStatus.hidden = true;
  for (const t of utTemplates) {
    const input = h('input', { type: 'radio', name: 'ut-pick', value: t.id });
    input.addEventListener('change', () => {
      utPreview.replaceChildren(weekList(t.meals || {}, snacksOf(t), t.plan));
      utUse.disabled = false;
    });
    const n = daysFilled(t.meals, snacksOf(t), t.plan);
    utList.append(h('label', { class: 'plato-template-option' }, input,
      h('span', { class: 'plato-stack-sm' },
        h('strong', { text: t.title }),
        h('span', { class: 'plato-muted plato-small', text: `${n} ${n === 1 ? 'día' : 'días'} con comidas · cambiada ${shortDate(t.updated)}` }))));
  }
});

utUse.addEventListener('click', () => {
  const t = utTemplates.find((x) => x.id === utList.querySelector('input:checked')?.value);
  if (!t) return;
  const hasCurrent = !!diet || Object.keys(cleanMeals(meals)).length > 0 || Object.keys(planEd?.clean() || {}).length > 0;
  if (hasCurrent && !confirm(`¿Reemplazar la dieta actual de ${patient.name} con esta plantilla? Podrás revisarla antes de guardar.`)) return;
  meals = structuredClone(t.meals || {});
  planEd?.adopt(t.plan, t.plan_calc);
  snacks = snacksOf(t);
  renderSnacks();
  dietForm.title.value = t.title;
  day = 1;
  setDirty(true);
  renderDays();
  renderMeals();
  utDialog.close();
  toast('Plantilla copiada. Revísala y toca “Guardar dieta”.');
});

// ---------- Planes de comidas (spec "Feature: Planes de comidas") ----------
// "Usar plan de comidas (día)": copy one saved day onto the chosen days (unsaved until "Guardar dieta").
// "Guardar día como plan": the day on screen becomes a new plan. Plans are the nutritionist's; patients never see their names.
const upDialog = document.getElementById('up-dialog');
const upList = document.getElementById('up-list');
const upPreview = document.getElementById('up-preview');
const upStatus = document.getElementById('up-status');
const upUse = document.getElementById('up-use');
const upDaysBox = document.getElementById('up-days-box');
const upNote = document.getElementById('up-note');
let upPlans = [];
const upDays = new Set();
for (const id of ['up-cancel', 'up-x']) document.getElementById(id).addEventListener('click', () => upDialog.close());
upDialog.addEventListener('click', (e) => { if (e.target === upDialog) upDialog.close(); });
const upPicked = () => upPlans.find((x) => x.id === upList.querySelector('input:checked')?.value);
const planMeals = (p) => slotsFor(snacksOf(p)).filter(([k]) => String(p.meals?.['1']?.[k] || '').trim() || slotLines(p.plan, '1', k).length);
function paintUpDays() {
  const QUICK = [['Lun–Vie', [1, 2, 3, 4, 5]], ['Fin de semana', [6, 7]], ['Toda la semana', [1, 2, 3, 4, 5, 6, 7]]];
  document.getElementById('up-quick').replaceChildren(...QUICK.map(([label, ds]) => h('button', {
    class: 'btn', 'data-variant': 'ghost', 'data-size': 'sm', type: 'button', 'data-quick': label,
    onclick: () => { upDays.clear(); ds.forEach((d) => upDays.add(d)); paintUpDays(); },
  }, label)));
  document.getElementById('up-days').replaceChildren(...WEEKDAYS.map((name, i) => h('button', {
    class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', type: 'button', 'aria-pressed': String(upDays.has(i + 1)), 'aria-label': name, dataset: { day: String(i + 1) },
    onclick: () => { upDays.has(i + 1) ? upDays.delete(i + 1) : upDays.add(i + 1); paintUpDays(); },
  }, name.slice(0, 3))));
  const p = upPicked();
  upUse.disabled = !p || !upDays.size;
  upNote.hidden = !(p && snacksOf(p) > snacks);
  if (p && snacksOf(p) > snacks) upNote.textContent = `Este plan tiene ${snacksOf(p)} colaciones y la dieta ${snacks}: la dieta pasará a ${snacksOf(p)} colaciones.`;
}
document.getElementById('use-plan').addEventListener('click', async () => {
  upList.querySelectorAll('label').forEach((l) => l.remove());
  upPreview.replaceChildren();
  upDaysBox.hidden = true;
  upNote.hidden = true;
  upDays.clear();
  upDays.add(day);
  upUse.disabled = true;
  upStatus.hidden = false;
  upStatus.textContent = 'Cargando…';
  upDialog.showModal();
  try {
    upPlans = sortItems(await list('meal_plans', { filter: 'archived_at = ""', perPage: 500 }), 'name', { name: 'name' });
  } catch (err) { upStatus.textContent = err.message; return; }
  if (!upPlans.length) {
    let archived = 0;
    try { archived = await count('meal_plans', 'archived_at != ""'); } catch { archived = 0; }
    upStatus.replaceChildren(archived ? 'No tienes planes activos. Restaura uno en ' : 'Aún no tienes planes de comidas. Créalos en ',
      h('a', { href: '/meal-plans.html', text: archived ? 'Planes de comidas → Archivados' : 'Catálogo → Planes de comidas' }), ' o toca “Guardar día como plan”.');
    return;
  }
  upStatus.hidden = true;
  for (const p of upPlans) {
    const input = h('input', { type: 'radio', name: 'up-pick', value: p.id });
    input.addEventListener('change', () => {
      upPreview.replaceChildren(h('ul', { class: 'plato-up-preview' }, ...planMeals(p).map(([k, label]) => h('li', {},
        h('strong', { text: label }), String(p.meals?.['1']?.[k] || '').trim() ? h('span', { text: ` ${p.meals['1'][k].trim()}` }) : null,
        ...slotLines(p.plan, '1', k).map((l) => h('span', { class: 'plato-muted', text: ` · ${lineText(l)}` }))))));
      upDaysBox.hidden = false;
      paintUpDays();
    });
    const totals = dayNumbers(p.plan_calc, '1'), n = planMeals(p).length;
    upList.append(h('label', { class: 'plato-template-option' }, input,
      h('span', { class: 'plato-stack-sm' }, h('strong', { text: p.name }),
        h('span', { class: 'plato-muted plato-small', text: `${n} ${n === 1 ? 'comida' : 'comidas'}${totals ? ` · ${kcalText({ ...totals.total, free_text: totals.free_text })}` : ''}` }))));
  }
});
upUse.addEventListener('click', () => {
  const p = upPicked();
  if (!p || !upDays.size) return;
  const days = [...upDays].sort();
  const busyDays = days.filter((d) => filledSlots(d));
  if (busyDays.length && !confirm(`¿Reemplazar las comidas de ${busyDays.map((d) => WEEKDAYS[d - 1].toLowerCase()).join(', ')} con “${p.name}”? Podrás revisarlo antes de guardar.`)) return;
  for (const d of days) meals[d] = structuredClone(p.meals?.['1'] || {});
  const dropped = planEd ? planEd.applyDay(p.plan?.['1'], days) : 0;
  const raised = snacksOf(p) > snacks;
  if (raised) { snacks = snacksOf(p); renderSnacks(); }
  day = days[0];
  setDirty(true);
  renderDays();
  renderMeals();
  upDialog.close();
  toast(`Plan copiado en ${days.length} ${days.length === 1 ? 'día' : 'días'}.${raised ? ` La dieta ahora tiene ${snacks} colaciones.` : ''}${dropped ? ` Se omitió${dropped === 1 ? ' una receta borrada' : `eron ${dropped} recetas borradas`}.` : ''} Revisa y toca “Guardar dieta”.`);
});

const spDialog = document.getElementById('sp-dialog');
const spForm = document.getElementById('sp-form');
const spName = document.getElementById('sp-name');
for (const id of ['sp-cancel', 'sp-x']) document.getElementById(id).addEventListener('click', () => spDialog.close());
spDialog.addEventListener('click', (e) => { if (e.target === spDialog) spDialog.close(); });
const dayAsPlan = () => {
  const shown = slotsFor(snacks).map(([k]) => k);
  const m = Object.fromEntries(shown.map((k) => [k, String(dayMeals(day)[k] || '').trim()]).filter(([, v]) => v));
  const all = planEd ? planEd.clean() : {};
  const p = Object.fromEntries(shown.filter((k) => all[day]?.[k]?.length).map((k) => [k, all[day][k]]));
  return { meals: Object.keys(m).length ? { 1: m } : {}, plan: Object.keys(p).length ? { 1: p } : {} };
};
document.getElementById('save-day-plan').addEventListener('click', () => {
  const d = dayAsPlan();
  if (!Object.keys(d.meals).length && !Object.keys(d.plan).length) { toast(`El ${WEEKDAYS[day - 1].toLowerCase()} está vacío. Escribe al menos una comida.`, 'error'); return; }
  spForm.reset();
  formError(spForm, '');
  document.getElementById('sp-sub').textContent = `Las comidas del ${WEEKDAYS[day - 1].toLowerCase()} quedan como un plan de comidas para usarlo con otros pacientes. Tus pacientes no ven tus planes.`;
  spDialog.showModal();
  spName.focus();
});
spForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError(spForm, '');
  const name = spName.value.trim();
  if (!name) { formError(spForm, 'Escribe un nombre.'); spName.focus(); return; }
  const d = dayAsPlan();
  if (planEd && Object.values(d.plan['1'] || {}).flat().some((l) => planEd.isGone(l.dish))) { formError(spForm, 'Este día tiene recetas borradas. Quítalas para guardar el plan.'); return; }
  try {
    const [taken] = await list('meal_plans', { filter: `name = ${q(name)}`, perPage: 1, fields: 'id' });
    if (taken) { formError(spForm, 'Ya tienes un plan con ese nombre.'); spName.focus(); return; }
    const p = await busy(document.getElementById('sp-save'), () => create('meal_plans', { nutritionist: me.id, name, snacks, ...d, plan_refresh: 'all' }));
    spDialog.close();
    toast(`Plan guardado: ${p.name}. Está en Catálogo → Planes de comidas.`);
  } catch (err) { formError(spForm, err.message); }
});

// Whether the patient sees calories and macros (patients.show_numbers, off by default; the server only sends them when on).
const numbersSwitch = document.getElementById('show-numbers');
const paintNumbersHint = () => { document.getElementById('show-numbers-hint').textContent = numbersSwitch.checked ? 'Encendido: ve las calorías de cada comida y los totales del día.' : 'Apagado: solo ve las recetas y las porciones.'; };
numbersSwitch.addEventListener('change', async () => {
  const on = numbersSwitch.checked;
  try { patient = await busy(numbersSwitch, () => update('patients', patient.id, { show_numbers: on })); } catch (err) { numbersSwitch.checked = !on; toast(err.message, 'error'); paintNumbersHint(); return; }
  paintNumbersHint();
  toast(on ? 'Tu paciente verá las calorías y los macros.' : 'Tu paciente ya no verá calorías ni macros.');
});

async function loadDiet() {
  numbersSwitch.checked = !!patient.show_numbers;
  numbersSwitch.disabled = closed;
  paintNumbersHint();
  [diet] = await list('diets', { filter: `patient = ${pid}` });
  if (!planEd) {
    const dishes = await listAll('dishes').catch(() => []);
    planEd = createPlanEditor({ dishes, closed, onChange: (...a) => planEd.onChange(...a) });
    planEd.onChange = () => {};
  }
  planEd.load(diet?.plan, diet?.plan_calc);
  meals = structuredClone(diet?.meals || {});
  snacks = diet ? snacksOf(diet) : DEFAULT_SNACKS;
  renderSnacks();
  dietForm.title.value = diet?.title || '';
  dietForm.title.readOnly = closed;
  document.getElementById('copy-day').hidden = closed;
  document.getElementById('use-template').hidden = closed;
  document.getElementById('use-plan').hidden = closed;
  document.getElementById('save-day-plan').hidden = closed;
  dietForm.querySelector('[type=submit]').hidden = closed;
  setDirty(false);
  renderDays();
  renderMeals();
}

// ---------- Meal photos ----------
const feed = document.getElementById('feed');
const logStatus = document.getElementById('log-status');
const logCount = document.getElementById('log-count');
const photoDialog = document.getElementById('photo-dialog');
document.getElementById('ph-close').addEventListener('click', () => photoDialog.close());
photoDialog.addEventListener('click', (e) => { if (e.target === photoDialog) photoDialog.close(); });

// Meals and physical activity in one feed, newest first (date, then time sent).
let logs = [];
async function loadLogs() {
  const [meals, acts, progress, training] = await Promise.all([
    list('meal_logs', { filter: `patient = ${pid}`, sort: '-date,-created', perPage: 120 }),
    list('activity_logs', { filter: `patient = ${pid}`, sort: '-date,-created', perPage: 120 }),
    list('progress_photos', { filter: `patient = ${pid}`, sort: '-date,-created', perPage: 120 }),
    list('training_logs', { filter: `patient = ${pid}`, sort: '-date,-created', perPage: 120 }).catch(() => []),
  ]);
  logs = [...meals.map((l) => ({ ...l, type: 'meal' })), ...acts.map((a) => ({ ...a, type: 'activity' })), ...training.map((x) => ({ ...x, type: 'training' })),
    ...progress.map((p) => ({ ...p, type: 'progress' }))]
    .sort((x, y) => (y.date + y.created).localeCompare(x.date + x.created));
  // Bare checks (no photo) don't count as new: they would flood the badge (spec "Weekly goals", slice 1).
  const unseen = logs.filter((l) => !l.seen_at && !(l.type === 'meal' && isCheck(l))).length;
  logCount.hidden = !unseen;
  logCount.textContent = String(unseen);
  logCount.setAttribute('aria-label', `${unseen} sin ver`);
  await renderLogs();
  renderGoals().catch((e) => { document.getElementById('goals-sub').textContent = e.message; });
}

// ---------- Weekly goals (spec "Weekly goals", slice 2) ----------
async function renderGoals() {
  const p = patient;
  const kinds = kindsFor(p);
  const sub = [SERVICE_LABEL[p.service] || 'Sin servicio',
    hasNutrition(p.service) || p.meal_goal_days > 0 ? `Comidas: ${goalText('meal', p.meal_goal_days > 0 ? { days: p.meal_goal_days, per: 'all' } : null)}` : null,
    hasTraining(p.service) || p.activity_goal_days > 0 ? `Actividad: ${goalText('act', p.activity_goal_days > 0 ? { days: p.activity_goal_days, per: p.activity_goal_min } : null)}` : null,
  ].filter(Boolean).join(' · ');
  document.getElementById('goals-sub').textContent = sub;
  document.getElementById('goals-edit').hidden = closed;
  const data = await loadGoalData(p.id, addDays(mondayOf(), -49));
  document.getElementById('goals-rows').replaceChildren(...weekCard(p, data, { who: 'nutri' }));
  document.getElementById('goals-charts').replaceChildren(...kinds.map((k) => {
    const c = weeklyChart(k, p, data);
    return h('figure', { class: 'plato-week-figure' }, h('figcaption', { text: k === 'meal' ? 'Comidas: últimas 8 semanas' : 'Actividad: últimas 8 semanas' }), c.svg,
      h('details', {}, h('summary', { text: 'Ver como tabla' }), c.table));
  }));
}

const goalsDialog = h('dialog', { class: 'dialog plato-goals-dialog', id: 'goals-dialog', 'aria-labelledby': 'gd-title' });
document.body.append(goalsDialog);
const opt = (v, label, sel) => h('option', { value: String(v), selected: String(v) === String(sel) }, label);
document.getElementById('goals-edit').addEventListener('click', () => {
  const p = patient;
  const svc = serviceCards('gd-service', p.service || 'nutrition');
  const mDays = h('select', { class: 'select', id: 'gd-meal-days' }, opt(0, 'Sin meta', p.meal_goal_days), ...[1, 2, 3, 4, 5, 6, 7].map((n) => opt(n, `${n} ${n === 1 ? 'día' : 'días'} a la semana`, p.meal_goal_days)));
  const aDays = h('select', { class: 'select', id: 'gd-act-days' }, opt(0, 'Sin meta', p.activity_goal_days), ...[1, 2, 3, 4, 5, 6, 7].map((n) => opt(n, `${n} ${n === 1 ? 'día' : 'días'} a la semana`, p.activity_goal_days)));
  const aMin = h('input', { class: 'input', id: 'gd-act-min', type: 'number', min: 10, max: 300, step: 5, inputmode: 'numeric', value: p.activity_goal_min || 30, required: true });
  const sync = () => { aMin.disabled = aDays.value === '0'; };
  mDays.addEventListener('change', sync); aDays.addEventListener('change', sync);
  // Turning a service on turns its goal on (5 days); turning it off turns it off. Still editable after.
  svc.addEventListener('servicechange', () => {
    const s = svc.value();
    if (hasNutrition(s) && mDays.value === '0') mDays.value = '5';
    if (!hasNutrition(s)) mDays.value = '0';
    if (hasTraining(s) && aDays.value === '0') aDays.value = '5';
    if (!hasTraining(s)) aDays.value = '0';
    sync();
  });
  const form = h('form', { class: 'plato-form', novalidate: true },
    h('section', { class: 'plato-form' }, svc,
      h('fieldset', { class: 'plato-goal-set' }, h('legend', { text: 'Meta de comidas' }),
        h('div', { class: 'field' }, h('label', { for: 'gd-meal-days', text: 'Días con todas las comidas de su plan' }), mDays),
        h('p', { class: 'plato-muted plato-small', style: 'margin:0', text: 'Un día cuenta cuando marca todas las comidas que su plan tiene ese día.' })),
      h('fieldset', { class: 'plato-goal-set' }, h('legend', { text: 'Meta de actividad' }),
        h('div', { class: 'plato-row plato-row--fields' },
          h('div', { class: 'field' }, h('label', { for: 'gd-act-min', text: 'Minutos al día (10 a 300)' }), aMin),
          h('div', { class: 'field' }, h('label', { for: 'gd-act-days', text: 'Días' }), aDays))),
      h('p', { class: 'plato-muted plato-small', style: 'margin:0', text: 'El cambio cuenta desde esta semana; las semanas pasadas conservan su meta.' })),
    h('footer', { class: 'plato-actions' },
      h('button', { class: 'btn', 'data-variant': 'outline', type: 'button', onclick: () => goalsDialog.close() }, 'Cancelar'),
      h('button', { class: 'btn', type: 'submit', id: 'gd-save' }, 'Guardar metas')));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError(form, '');
    if (!aMin.disabled && (!aMin.checkValidity() || Number(aMin.value) % 5)) { formError(form, 'Los minutos al día van de 10 a 300, de 5 en 5.'); aMin.focus(); return; }
    const body = { service: svc.value(), meal_goal_days: Number(mDays.value),
      activity_goal_days: Number(aDays.value), activity_goal_min: Number(aMin.value), goal_week: localMonday() };
    try { patient = await busy(document.getElementById('gd-save'), () => update('patients', p.id, body)); } catch (err) { formError(form, err.message); return; }
    goalsDialog.close();
    document.getElementById('t-training').hidden = !hasTraining(patient.service);   // the service decides the Entrenamiento tab
    toast('Metas guardadas. Tu paciente las ve en su app.');
    renderGoals().catch(() => {});
  });
  goalsDialog.replaceChildren(h('div', {},
    h('header', {}, h('h2', { id: 'gd-title', text: 'Metas de la semana' }), h('p', { text: `${p.name}. Cuentan la constancia: los días que cumple, no el total.` })),
    form));
  sync();
  goalsDialog.showModal();
});
goalsDialog.addEventListener('click', (e) => { if (e.target === goalsDialog) goalsDialog.close(); });

async function renderLogs() {
  feed.replaceChildren();
  logStatus.textContent = logs.length ? '' : (patient.joined
    ? 'Tu paciente aún no ha registrado comidas, actividad ni fotos de progreso.'
    : 'Tu paciente aún no tiene la app. Mándale su enlace desde la pestaña Acceso.');
  let lastDay = '';
  for (const l of logs) {
    if (l.date !== lastDay) {
      lastDay = l.date;
      feed.append(h('li', { class: 'plato-feed-day', text: longDate(l.date) }));
    }
    const coll = { meal: 'meal_logs', activity: 'activity_logs', progress: 'progress_photos', training: 'training_logs' }[l.type];
    const seenBtn = seenControl(l, coll);
    if (l.type === 'training') {   // "Lo hice" (Planes de ejercicio s3): ★ + text feedback like meal photos
      feed.append(h('li', { class: 'plato-log-card plato-log-card--activity', dataset: { training: l.id } },
        h('div', { class: 'plato-row plato-row--between' },
          h('span', { class: 'plato-row' }, h('span', { class: 'plato-activity-icon' }, icon('activity', 18)), h('strong', { text: `Entrenamiento: ${l.title}` })),
          h('span', { class: 'plato-muted plato-small', text: timeOf(l.created) })),
        h('p', { class: 'plato-activity-summary', text: [`${l.exercises} ${l.exercises === 1 ? 'ejercicio' : 'ejercicios'}`, l.minutes ? `${l.minutes} min` : '', `semana ${l.week}`].filter(Boolean).join(' · ') }),
        l.comment ? h('p', { class: 'plato-log-note', text: `“${l.comment}”` }) : null,
        feedbackEl(l),
        h('div', { class: 'plato-row' }, feedbackControls(l, { title: `Entrenamiento: ${l.title}`, readOnly: closed, onSaved: () => loadLogs() }), hasFeedback(l) ? null : seenBtn)));
      continue;
    }
    if (l.type === 'activity') {
      feed.append(h('li', { class: 'plato-log-card plato-log-card--activity' },
        h('div', { class: 'plato-row plato-row--between' },
          h('span', { class: 'plato-row' }, h('span', { class: 'plato-activity-icon' }, icon('activity', 18)), h('strong', { text: 'Actividad física' })),
          h('span', { class: 'plato-muted plato-small', text: timeOf(l.created) })),
        h('p', { class: 'plato-activity-summary', text: activitySummary(l) }),
        l.note ? h('p', { class: 'plato-log-note', text: l.note }) : null,
        h('div', {}, seenBtn)));
      continue;
    }
    if (l.type === 'meal' && !l.photo) {   // a check ("lo comió") or an extra with only a note
      const extra = l.slot === 'extra';
      feed.append(h('li', { class: 'plato-log-card plato-log-card--check' },
        h('div', { class: 'plato-row plato-row--between' },
          h('span', { class: 'plato-row' }, h('span', { class: 'plato-activity-icon' }, icon(extra ? 'plus' : 'check', 16)),
            h('strong', { text: extra ? 'Comida extra' : SLOT_LABEL[l.slot] }), extra ? null : h('span', { class: 'plato-muted plato-small', text: 'lo comió' })),
          h('span', { class: 'plato-muted plato-small', text: timeOf(l.created) })),
        l.note ? h('p', { class: 'plato-log-note', text: l.note }) : null,
        h('div', {}, seenBtn)));
      continue;
    }
    const title = l.type === 'meal' ? SLOT_LABEL[l.slot] : `Foto de progreso · ${POSE_LABEL[l.pose]}`;
    const alt = l.type === 'meal' ? `Foto de ${SLOT_LABEL[l.slot].toLowerCase()}` : `Foto de progreso: ${POSE_LABEL[l.pose].toLowerCase()}`;
    const img = h('img', { alt, loading: 'lazy', width: 400, height: 300 });
    photoUrl(l).then((u) => { img.src = u; }).catch(() => {});
    // The nutritionist can always delete a progress photo (wrong upload, or the patient asks).
    const del = l.type !== 'progress' ? null : h('button', {
      class: 'btn', 'data-variant': 'ghost', 'data-size': 'icon-sm', type: 'button', 'aria-label': `Borrar ${title.toLowerCase()}`,
      onclick: async (ev) => {
        if (!confirm('¿Borrar esta foto de progreso? No se puede deshacer.')) return;
        try { await busy(ev.currentTarget, () => remove('progress_photos', l.id)); } catch (e) { toast(e.message, 'error'); return; }
        await loadLogs();
        toast('Foto de progreso borrada.');
      },
    }, icon('trash', 14));
    feed.append(h('li', { class: `plato-log-card${l.type === 'progress' ? ' plato-log-card--progress' : ''}` },
      h('button', {
        class: 'plato-photo-btn', type: 'button', 'aria-label': `Ver foto grande: ${title}`,
        onclick: async () => {
          document.getElementById('ph-title').textContent = title;
          document.getElementById('ph-sub').textContent = `${longDate(l.date)} · ${timeOf(l.created)}${l.note ? ` · “${l.note}”` : ''}`;
          const big = document.getElementById('ph-img');
          big.alt = alt;
          big.src = await photoUrl(l, '');
          photoDialog.showModal();
        },
      }, img),
      h('div', { class: 'plato-log-body' },
        h('div', { class: 'plato-row plato-row--between' },
          h('strong', { text: title }),
          h('span', { class: 'plato-muted plato-small', text: timeOf(l.created) })),
        l.note ? h('p', { class: 'plato-log-note', text: l.note }) : null,
        feedbackEl(l),
        feedbackControls(l, { title, readOnly: closed, onSaved: loadLogs }),
        h('div', { class: 'plato-row plato-row--between' }, hasFeedback(l) ? null : seenBtn, del))));
  }
}

// ---------- Photo feedback: the shared dialog lives in feedback-dialog.js (also used by the home screen) ----------

function seenControl(l, coll) {
  if (l.seen_at) return h('span', { class: 'badge', 'data-variant': 'secondary' }, icon('check', 14), 'Vista');
  if (closed) return h('span', { class: 'badge', 'data-variant': 'outline', text: 'Sin ver' });
  return h('button', {
    class: 'btn', 'data-size': 'sm', type: 'button',
    'aria-label': `Marcar vista: ${l.type === 'meal' ? SLOT_LABEL[l.slot] : l.type === 'progress' ? `foto de progreso, ${POSE_LABEL[l.pose]}` : l.type === 'training' ? `entrenamiento ${l.title}` : activitySummary(l)}`,
    onclick: async (ev) => {
      try {
        await busy(ev.currentTarget, () => update(coll, l.id, { seen_at: new Date().toISOString().replace('T', ' ') }));
      } catch (e) { toast(e.message, 'error'); return; }
      await loadLogs();
      toast('Marcada como vista. Tu paciente lo verá.');
    },
  }, icon('eye', 16), 'Marcar vista');
}

// ---------- Notes ----------
const noteForm = document.getElementById('note-form');
noteForm.hidden = closed;
const noteList = document.getElementById('note-list');
async function loadNotes() {
  const notes = await list('patient_notes', { filter: `patient = ${pid}`, sort: '-created' });
  noteList.replaceChildren(...notes.map((n) => h('li', { class: 'plato-note' },
    h('div', { class: 'plato-row plato-row--between' },
      h('span', { class: 'plato-muted plato-small', text: `${shortDate(n.created)} · ${timeOf(n.created)}` }),
      closed ? null : h('button', {
        class: 'btn', 'data-variant': 'ghost', 'data-size': 'icon-sm', type: 'button', 'aria-label': 'Borrar nota',
        onclick: async () => {
          if (!confirm('¿Borrar esta nota?')) return;
          try { await remove('patient_notes', n.id); } catch (e) { toast(e.message, 'error'); return; }
          await loadNotes();
        },
      }, icon('trash', 16))),
    h('p', { text: n.text }))));
  if (!notes.length) noteList.append(h('li', { class: 'plato-muted', text: 'Sin notas todavía.' }));
}
noteForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError(noteForm, '');
  if (!noteForm.reportValidity()) return;
  try {
    await busy(noteForm.querySelector('[type=submit]'), () => create('patient_notes', { patient: patient.id, text: noteForm.text.value.trim() }));
  } catch (err) { formError(noteForm, err.message); return; }
  noteForm.reset();
  await loadNotes();
  toast('Nota guardada.');
});

// ---------- Access ----------
const makeLink = document.getElementById('make-link');
function renderAccess() {
  document.getElementById('invite-card').hidden = closed;
  document.getElementById('close-card').hidden = closed;
  document.getElementById('archived-card').hidden = !closed;
  if (closed) document.getElementById('archived-when').textContent = `Cerrada el ${longDate(patient.archived_at).toLowerCase()}. Tu paciente ya no puede entrar.`;
  document.getElementById('access-state').textContent = patient.joined
    ? 'Tu paciente ya entró a su app.'
    : 'Tu paciente aún no tiene acceso.';
  document.getElementById('access-help').textContent = patient.joined
    ? 'Si perdió su contraseña o cambió de teléfono, crea un enlace nuevo. Su sesión y su contraseña actuales dejan de funcionar cuando lo use.'
    : 'Crea un enlace y mándalo por WhatsApp o mensaje. Sirve una sola vez y caduca en 7 días.';
  makeLink.textContent = patient.joined ? 'Restablecer acceso' : 'Crear enlace de invitación';
}
makeLink.addEventListener('click', async () => {
  let inv;
  try { inv = await busy(makeLink, () => newInvite(patient.id)); } catch (e) { toast(e.message, 'error'); return; }
  const url = `${location.origin}/join.html#${inv.token}`;
  document.getElementById('invite-link').value = url;
  document.getElementById('link-expiry').textContent = `Sirve una vez. Caduca el ${shortDate(inv.expires)}. Los enlaces anteriores ya no funcionan.`;
  document.getElementById('link-area').hidden = false;
  document.getElementById('invite-link').select();
});
document.getElementById('copy-link').addEventListener('click', async () => {
  const input = document.getElementById('invite-link');
  try { await navigator.clipboard.writeText(input.value); toast('Enlace copiado. Pégalo en WhatsApp.'); } catch {
    input.select(); toast('Selecciona y copia el enlace.', 'error');
  }
});

// ---------- Close / reopen / delete (typed-name confirmation) ----------
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const firstName = patient.name.trim().split(/\s+/)[0];

function confirmDialog({ dialog, form, input, label, confirm, cancel, x, expected, text, action }) {
  const [d, f, i, b] = [dialog, form, input, confirm].map((el) => document.getElementById(el));
  document.getElementById(label).textContent = text;
  i.addEventListener('input', () => { b.disabled = norm(i.value) !== norm(expected); });
  for (const el of [cancel, x]) document.getElementById(el).addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError(f, '');
    if (norm(i.value) !== norm(expected)) return;
    try { await busy(b, action); } catch (err) { formError(f, err.message); }
  });
  return () => { f.reset(); b.disabled = true; formError(f, ''); d.showModal(); i.focus(); };
}

const openClose = confirmDialog({
  dialog: 'close-dialog', form: 'close-form', input: 'cd-name', label: 'cd-label', confirm: 'cd-confirm', cancel: 'cd-cancel', x: 'cd-x',
  expected: firstName, text: `Para confirmar, escribe el nombre: ${firstName}`,
  action: async () => {
    await closeAccount(patient.id);
    location.href = `/patient.html?id=${encodeURIComponent(patient.id)}&tab=access&closed=1`;
  },
});
const openDelete = confirmDialog({
  dialog: 'delete-dialog', form: 'delete-form', input: 'dd-name', label: 'dd-label', confirm: 'dd-confirm', cancel: 'dd-cancel', x: 'dd-x',
  expected: patient.name, text: `Para confirmar, escribe el nombre completo: ${patient.name}`,
  action: async () => {
    await remove('patients', patient.id);
    location.href = '/patients.html?view=archived&deleted=1';
  },
});
document.getElementById('close-open').addEventListener('click', openClose);
document.getElementById('delete-open').addEventListener('click', openDelete);
document.getElementById('reopen').addEventListener('click', async (ev) => {
  if (!confirm(`¿Restaurar a ${patient.name}? Vuelve a tus pacientes activos; después crea un enlace nuevo para tu paciente.`)) return;
  try { await busy(ev.currentTarget, () => reopenAccount(patient.id)); } catch (e) { toast(e.message, 'error'); return; }
  location.href = `/patient.html?id=${encodeURIComponent(patient.id)}&tab=access&reopened=1`;
});
const params = new URL(location.href).searchParams;
if (params.has('weightfail')) toast('Paciente creado, pero el peso no se guardó. Agrégalo en Mediciones.', 'error');
if (params.has('closed')) toast('Paciente archivado. Sus datos quedan guardados.');
if (params.has('reopened')) toast('Paciente restaurado. Mándale un enlace nuevo.');
if (params.has('closed') || params.has('reopened')) {
  const u = new URL(location.href);
  u.searchParams.delete('closed');
  u.searchParams.delete('reopened');
  history.replaceState(null, '', u);
}

// ---------- Boot ----------
document.getElementById('export-link').href = `/export.html?id=${encodeURIComponent(patient.id)}`;
document.getElementById('print-week').addEventListener('click', () => {
  if (dirty) { toast('Guarda la dieta antes de imprimir.', 'error'); return; }
  location.href = `/diet-print.html?id=${encodeURIComponent(patient.id)}`;
});
renderAccess();
// the Entrenamiento tab only for patients whose service includes training (spec "Feature: Planes de ejercicio")
document.getElementById('t-training').hidden = !hasTraining(patient.service);
const loadTraining = () => mountTraining(document.getElementById('training'), { patient, me, closed });
const loaders = { overview: loadMeasurements, diet: loadDiet, training: loadTraining, log: loadLogs, notes: loadNotes };
const loaded = new Set();
wireTabs(document.getElementById('tabs'), (tab) => {
  if (loaded.has(tab) || !loaders[tab]) return;
  loaded.add(tab);
  loaders[tab]().catch((e) => toast(e.message, 'error'));
});
// Load the unseen-photo badge even when another tab is open first.
if (!loaded.has('log')) { loaded.add('log'); loadLogs().catch(() => {}); }
