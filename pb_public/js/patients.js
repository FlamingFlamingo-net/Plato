// patients.js — the nutritionist's patient list with a "new photos" count, and the New patient dialog.
import { requireRole, list, count, create, createPatient, signOut, q, localDate } from './api.js';
import { listState, mountListBar, sortItems } from './list-tabs.js';
import { serviceCards, mondayOf, weekOf, indexLogs, kindsFor } from './goals.js';
import { h, icon, toast, formError, busy, offlineBanner, age, shortDate } from './ui.js';

offlineBanner();
const me = await requireRole('nutritionists');
document.getElementById('who').textContent = me.name;
document.getElementById('clinic').textContent = me.clinic_name || '';
document.getElementById('sign-out').addEventListener('click', signOut);

const listEl = document.getElementById('list');
const statusEl = document.getElementById('status');

// Two tabs: active patients (default) and archived (read-only), each with its own sort (list-tabs.js).
const params = new URL(location.href).searchParams;
if (params.has('deleted')) { toast('Paciente borrado definitivamente.'); history.replaceState(null, '', '/patients.html?view=archived'); }
const state = listState('patients');
let archivedView = state.view === 'archived';
const bar = mountListBar(document.getElementById('list-bar'), {
  key: 'patients', state, panel: 'list-panel',
  labels: { active: 'Activos', archived: 'Archivados', recent: 'Archivados recientemente', what: 'pacientes' },
  onChange: () => { archivedView = state.view === 'archived'; load(); },
});
const refreshCounts = () => Promise.all([count('patients', 'archived_at = ""'), count('patients', 'archived_at != ""')])
  .then(([active, archived]) => bar.setCounts({ active, archived })).catch(() => {});

// The birth date is required (age limits) and cannot be in the future.
document.getElementById('pf-birth').max = new Date().toLocaleDateString('en-CA');

const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

async function load() {
  document.getElementById('new-patient').hidden = archivedView;
  refreshCounts();
  try {
    const [patients, unseen, unseenActs, unseenProgress] = await Promise.all([
      list('patients', { perPage: 500, fields: 'id,name,sex,birth_date,joined,archived_at,created,service,meal_goal_days,meal_goal_per_day,activity_goal_days,activity_goal_min,goal_history',
        filter: archivedView ? 'archived_at != ""' : 'archived_at = ""' }),
      archivedView ? [] : list('meal_logs', { filter: 'seen_at = "" && patient.archived_at = "" && (photo != "" || slot = "extra")', fields: 'patient', perPage: 500 }),
      archivedView ? [] : list('activity_logs', { filter: 'seen_at = "" && patient.archived_at = ""', fields: 'patient', perPage: 500 }),
      archivedView ? [] : list('progress_photos', { filter: 'seen_at = "" && patient.archived_at = ""', fields: 'patient', perPage: 500 }),
    ]);
    const counts = {};
    for (const l of unseen) counts[l.patient] = (counts[l.patient] || 0) + 1;
    const actCounts = {};
    for (const a of unseenActs) actCounts[a.patient] = (actCounts[a.patient] || 0) + 1;
    const progCounts = {};
    for (const p of unseenProgress) progCounts[p.patient] = (progCounts[p.patient] || 0) + 1;
    const sorted = sortItems(patients, state.sort);
    render(sorted, counts, actCounts, progCounts);
    if (!archivedView) weekBadges(sorted).catch(() => {});
  } catch (e) {
    statusEl.textContent = e.message;
  }
}

function render(patients, counts, actCounts = {}, progCounts = {}) {
  listEl.replaceChildren();
  statusEl.textContent = patients.length ? `${patients.length} ${patients.length === 1 ? 'paciente' : 'pacientes'}` : '';
  if (!patients.length && archivedView) {
    listEl.append(h('li', { class: 'plato-empty-state' },
      h('strong', { text: 'No hay pacientes archivados' }),
      h('span', { text: 'Cuando archives a un paciente, aparecerá aquí con sus datos de solo lectura. Puedes restaurarlo cuando quieras.' })));
    return;
  }
  if (!patients.length) {
    listEl.append(h('li', { class: 'plato-empty-state' },
      h('strong', { text: 'Aún no tienes pacientes' }),
      h('span', { text: 'Agrega el primero. Luego le mandas su enlace para que instale su app.' }),
      h('button', { class: 'btn', type: 'button', onclick: openDialog }, 'Nuevo paciente')));
    return;
  }
  for (const p of patients) {
    const n = counts[p.id] || 0;
    const na = actCounts[p.id] || 0;
    const np = progCounts[p.id] || 0;
    const a = age(p.birth_date);
    const bits = [p.sex === 'female' ? 'Mujer' : 'Hombre', a != null ? `${a} años` : null].filter(Boolean).join(' · ');
    listEl.append(h('li', {},
      h('a', { class: 'plato-patient-link', href: `/patient.html?id=${encodeURIComponent(p.id)}` },
        h('span', { class: 'plato-avatar', 'aria-hidden': 'true', text: initials(p.name) }),
        h('span', { class: 'plato-patient-meta' }, h('strong', { text: p.name }), h('span', { class: 'plato-muted plato-small', text: bits })),
        p.archived_at ? h('span', { class: 'badge', 'data-variant': 'outline', text: `Archivado el ${shortDate(p.archived_at)}` })
          : p.joined ? null : h('span', { class: 'badge', 'data-variant': 'outline', text: 'Sin app' }),
        n ? h('span', { class: 'badge plato-badge-new' }, icon('camera', 14), `${n} ${n === 1 ? 'foto nueva' : 'fotos nuevas'}`) : null,
        na ? h('span', { class: 'badge plato-badge-new' }, icon('activity', 14), `${na} ${na === 1 ? 'actividad nueva' : 'actividades nuevas'}`) : null,
        np ? h('span', { class: 'badge plato-badge-new' }, icon('user', 14), `${np} ${np === 1 ? 'foto de progreso' : 'fotos de progreso'}`) : null,
        h('span', { class: 'plato-week-badges', dataset: { week: p.id } }))));
  }
}

// This week's goals as small badges: "Comidas 2/5 · Actividad 1/4" (owner: OK, one call to remove if it crowds).
async function weekBadges(patients) {
  const monday = mondayOf();
  const f = `date >= ${q(monday)} && patient.archived_at = ""`;
  const [diets, meals, acts0, training] = await Promise.all([
    list('diets', { fields: 'patient,meals,snacks', perPage: 500 }),
    list('meal_logs', { filter: f, fields: 'patient,date,slot', perPage: 1000 }),
    list('activity_logs', { filter: f, fields: 'patient,date,minutes', perPage: 1000 }),
    list('training_logs', { filter: `${f} && minutes > 0`, fields: 'patient,date,minutes', perPage: 1000 }).catch(() => []),
  ]);
  const acts = [...acts0, ...training];   // "Lo hice" minutes count as activity
  const by = (rows) => rows.reduce((m, r) => ((m[r.patient] ||= []).push(r), m), {});
  const dm = Object.fromEntries(diets.map((d) => [d.patient, d])), mm = by(meals), am = by(acts);
  for (const p of patients) {
    const el = listEl.querySelector(`[data-week="${CSS.escape(p.id)}"]`);
    if (!el) continue;
    const idx = indexLogs(mm[p.id] || [], am[p.id] || []);
    el.replaceChildren(...kindsFor(p).map((k) => {
      const w = weekOf(k, p, dm[p.id], idx, monday);
      if (!w.goal) return null;
      const name = k === 'meal' ? 'Comidas' : 'Actividad';
      return h('span', { class: `badge plato-week-badge${w.met >= w.goal.days ? ' is-met' : ''}`, 'data-variant': 'outline',
        'aria-label': `${name}: ${w.met} de ${w.goal.days} días esta semana` }, `${name} ${w.met}/${w.goal.days}`);
    }).filter(Boolean));
  }
}

// ---- New patient dialog ----
const dialog = document.getElementById('patient-dialog');
const form = document.getElementById('patient-form');
const serviceBox = serviceCards('pf-service', 'nutrition');
document.getElementById('pf-service').replaceChildren(serviceBox);
function openDialog() { form.reset(); formError(form, ''); dialog.showModal(); form.querySelector('input').focus(); }
document.getElementById('new-patient').addEventListener('click', openDialog);
for (const id of ['pd-cancel', 'pd-close']) document.getElementById(id).addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError(form, '');
  if (!form.reportValidity()) return;
  const d = Object.fromEntries(new FormData(form));
  try {
    const p = await busy(form.querySelector('[type=submit]'), () => createPatient({ ...d, name: d.name.trim(), service: serviceBox.value() }));
    // Optional weight (owner, 2026-11-01): saved as the first measurement, dated today.
    let weightFailed = false;
    if (d.weight_kg) {
      try { await create('measurements', { patient: p.id, date: `${localDate()} 12:00:00.000Z`, weight_kg: Number(d.weight_kg) }); } catch { weightFailed = true; }
    }
    location.href = `/patient.html?id=${encodeURIComponent(p.id)}&tab=overview&new=1${weightFailed ? '&weightfail=1' : ''}`;
  } catch (err) {
    formError(form, err.message);
  }
});

load();
