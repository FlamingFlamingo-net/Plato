// meal-plans.js — Planes de comidas (spec "Feature: Planes de comidas"): ONE day of meals the nutritionist reuses in diets.
// Two views on one page: the list (Activos | Archivados, list-tabs.js) and the editor (?id=… or ?new=1), which reuses the diet's
// day editor (text per meal + recipes, plan-editor.js) for day "1". The server checks the day and stores the totals.
import { requireRole, list, count, create, update, remove, signOut, q, slotsFor, snacksOf, DEFAULT_SNACKS } from './api.js';
import { listAll } from './tags.js';
import { listState, mountListBar, sortItems } from './list-tabs.js';
import { h, icon, toast, formError, busy, offlineBanner, shortDate } from './ui.js';
import { cleanMeals } from './week.js';
import { createPlanEditor } from './plan-editor.js';
import { kcalText, dayNumbers, slotLines, lineText } from './plan-math.js';
import { nutrientBox, perMealTable } from './nutrients.js';
import { backFromReferrer } from './back.js';
import { SLOT_LABEL } from './api.js';

offlineBanner();
const me = await requireRole('nutritionists');
document.getElementById('who').textContent = me.name;
document.getElementById('sign-out').addEventListener('click', signOut);

const params = new URL(location.href).searchParams;
const editId = params.get('id'), isNew = params.has('new');
const listView = document.getElementById('list-view'), editView = document.getElementById('edit-view');
const DAY = '1';
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const mealsIn = (p) => slotsFor(snacksOf(p)).filter(([k]) => String(p.meals?.[DAY]?.[k] || '').trim() || slotLines(p.plan, DAY, k).length);

const back = document.querySelector('.plato-back');
if (editId || isNew) { back.href = '/meal-plans.html'; back.replaceChildren(...[back.querySelector('svg')].filter(Boolean), 'Planes de comidas'); openEditor(); }
else { backFromReferrer(back); openList(); }

// ---------- List ----------
function openList() {
  listView.hidden = false;
  const listEl = document.getElementById('list'), statusEl = document.getElementById('status');
  const state = listState('mealplans');
  const bar = mountListBar(document.getElementById('list-bar'), {
    key: 'mealplans', state, panel: 'list-panel',
    labels: { active: 'Activos', archived: 'Archivados', recent: 'Archivados recientemente', what: 'planes' },
    onChange: () => load(),
  });
  const refreshCounts = () => Promise.all([count('meal_plans', 'archived_at = ""'), count('meal_plans', 'archived_at != ""')])
    .then(([active, archived]) => bar.setCounts({ active, archived })).catch(() => {});
  const now = () => new Date().toISOString().replace('T', ' ');
  async function setArchived(p, on, button) {
    try { await busy(button, () => update('meal_plans', p.id, { archived_at: on ? now() : '' })); } catch (e) { toast(e.message, 'error'); return; }
    toast(on ? 'Plan archivado. Está en la pestaña Archivados.' : 'Plan restaurado. Ya puedes usarlo otra vez.');
    load();
  }
  async function load() {
    const archived = state.view === 'archived';
    refreshCounts();
    let plans;
    try { plans = await list('meal_plans', { filter: archived ? 'archived_at != ""' : 'archived_at = ""', perPage: 500 }); } catch (e) { statusEl.textContent = e.message; return; }
    plans = sortItems(plans, state.sort, { name: 'name' });
    statusEl.textContent = plans.length ? `${plural(plans.length, 'plan', 'planes')}${archived ? (plans.length === 1 ? ' archivado' : ' archivados') : ''}` : '';
    if (!plans.length) {
      listEl.replaceChildren(archived
        ? h('li', { class: 'plato-empty-state' }, h('strong', { text: 'No hay planes archivados' }),
          h('span', { text: 'Archiva los que ya no uses: dejan de aparecer en “Usar plan de comidas” y puedes restaurarlos cuando quieras.' }))
        : h('li', { class: 'plato-empty-state' }, h('strong', { text: 'Aún no tienes planes de comidas' }),
          h('span', { text: 'Un plan es un día de comidas que reutilizas en las dietas de tus pacientes: por ejemplo, el plan A de lunes a viernes y el plan B el fin de semana.' }),
          h('a', { class: 'btn', href: '/meal-plans.html?new=1' }, icon('plus', 16), 'Nuevo plan')));
      return;
    }
    listEl.replaceChildren(...plans.map((p) => {
      const n = mealsIn(p).length, totals = dayNumbers(p.plan_calc, DAY);
      const desglose = h('section', { class: 'plato-desglose', hidden: true },
        h('ul', { class: 'plato-up-preview' }, ...mealsIn(p).map(([k, label]) => h('li', {}, h('strong', { text: label }),
          String(p.meals?.[DAY]?.[k] || '').trim() ? h('span', { text: ` ${p.meals[DAY][k].trim()}` }) : null,
          ...slotLines(p.plan, DAY, k).map((l) => h('span', { class: 'plato-muted', text: ` · ${lineText(l)}` }))))),
        totals ? nutrientBox(totals.total, { title: 'Desglose del día', staleText: 'Micronutrientes: abre el plan, toca “Actualizar” en las recetas y guárdalo.' })
          : h('p', { class: 'plato-muted plato-small', text: 'Este plan no tiene recetas (solo texto): sin números.' }),
        totals ? perMealTable(totals.slots, Object.fromEntries(slotsFor(snacksOf(p)).map(([k]) => [k, SLOT_LABEL[k]]))) : null);
      const toggle = h('button', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', type: 'button', 'aria-expanded': 'false', 'data-action': 'desglose',
        onclick: () => { desglose.hidden = !desglose.hidden; toggle.setAttribute('aria-expanded', String(!desglose.hidden)); toggle.lastChild.textContent = desglose.hidden ? 'Desglose' : 'Ocultar desglose'; } },
        icon('eye', 16), h('span', { text: 'Desglose' }));
      const facts = [plural(n, 'comida', 'comidas'), totals ? kcalText({ ...totals.total, free_text: totals.free_text }) : 'Solo texto, sin recetas',
        p.archived_at ? `archivado ${shortDate(p.archived_at)}` : `cambiado ${shortDate(p.updated)}`].join(' · ');
      return h('li', { class: 'card', dataset: { id: p.id } },
        h('header', { class: 'plato-row plato-row--between' },
          h('div', {}, h('h2', { text: p.name }), h('p', { text: facts }), p.notes ? h('p', { class: 'plato-muted plato-small plato-mp-notes', text: p.notes }) : null),
          h('div', { class: 'plato-row' },
            toggle,
            p.archived_at
              ? h('button', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', type: 'button', 'data-action': 'restore', onclick: (ev) => setArchived(p, false, ev.currentTarget) }, icon('undo', 16), 'Restaurar')
              : h('a', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', href: `/meal-plans.html?id=${encodeURIComponent(p.id)}`, 'data-action': 'edit', 'aria-label': `Editar ${p.name}` }, 'Editar'),
            p.archived_at ? null : h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'sm', type: 'button', 'data-action': 'archive', onclick: (ev) => setArchived(p, true, ev.currentTarget) }, icon('archive', 16), 'Archivar'),
            h('button', {
              class: 'btn', 'data-variant': 'ghost', 'data-size': 'icon-sm', type: 'button', 'data-action': 'delete', 'aria-label': `Borrar plan: ${p.name}`,
              onclick: async (ev) => {
                if (!confirm(`¿Borrar el plan “${p.name}”? Las dietas que ya lo usan no cambian.`)) return;
                try { await busy(ev.currentTarget, () => remove('meal_plans', p.id)); } catch (e) { toast(e.message, 'error'); return; }
                toast('Plan borrado.');
                load();
              },
            }, icon('trash', 16)))),
        desglose);
    }));
  }
  load();
}

// ---------- Editor ----------
async function openEditor() {
  editView.hidden = false;
  const form = document.getElementById('mp-form'), fields = document.getElementById('mp-meals'), stateEl = document.getElementById('mp-state');
  let plan = null;
  if (editId) {
    try { [plan] = await list('meal_plans', { filter: `id = ${q(editId)}`, perPage: 1 }); } catch (e) { formError(form, e.message); }
    if (!plan) { document.getElementById('mp-title').textContent = 'No encontramos ese plan'; form.hidden = true; return; }
  }
  document.getElementById('mp-title').textContent = plan ? plan.name : 'Nuevo plan de comidas';
  document.title = `${plan ? plan.name : 'Nuevo plan'} — AHT Fitness`;
  const dishes = await listAll('dishes').catch(() => []);
  const ed = createPlanEditor({ dishes, closed: false, onChange: (...a) => ed.onChange(...a) });
  ed.onChange = () => {};
  ed.load(plan?.plan, plan?.plan_calc);
  let meals = structuredClone(plan?.meals || {});
  let snacks = plan ? snacksOf(plan) : DEFAULT_SNACKS;
  let dirty = false;
  form.name.value = plan?.name || '';
  form.notes.value = plan?.notes || '';
  const setDirty = (v) => { dirty = v; stateEl.textContent = v ? 'Cambios sin guardar' : plan ? `Guardado ${shortDate(plan.updated)}` : 'Aún no se guarda'; };
  addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
  for (const el of [form.name, form.notes]) el.addEventListener('input', () => setDirty(true));
  const day = () => (meals[DAY] ||= {});

  const HINT = ['Solo desayuno, comida y cena.', 'Colación de la tarde.', 'Mañana y tarde.', 'Mañana, tarde y nocturna.', 'Previa al desayuno, mañana, tarde y nocturna.'];
  function renderSnacks() {
    document.getElementById('mp-snacks').replaceChildren(...[0, 1, 2, 3, 4].map((n) => h('button', {
      type: 'button', 'aria-pressed': String(n === snacks), 'aria-label': `${n} ${n === 1 ? 'colación' : 'colaciones'} al día`,
      onclick: () => { if (n === snacks) return; snacks = n; setDirty(true); renderSnacks(); renderMeals(); },
    }, String(n))));
    document.getElementById('mp-snacks-hint').textContent = HINT[snacks];
  }
  function renderMeals() {
    const shown = slotsFor(snacks).map(([k]) => k);
    const totalsWrap = h('div', { id: 'plan-totals-wrap' });
    const paintTotals = () => { const el = ed.totalsEl(DAY, meals, shown, { perMeal: true }); totalsWrap.replaceChildren(...(el ? [el] : [])); };
    ed.onChange = () => { setDirty(true); paintTotals(); };
    fields.replaceChildren(...slotsFor(snacks).map(([key, label]) => {
      const fid = `mp-meal-${key}`;
      const ta = h('textarea', { class: 'textarea', id: fid, rows: 2, maxlength: 600, placeholder: key.startsWith('snack') ? 'Ej. 1 manzana y 10 almendras' : 'Ej. 2 huevos a la mexicana, 2 tortillas, 1 taza de papaya' });
      ta.value = day()[key] || '';
      ta.addEventListener('input', () => { day()[key] = ta.value; setDirty(true); paintTotals(); });
      return h('div', { class: 'plato-meal-field' },
        h('label', { for: fid }, h('span', { class: 'plato-swatch', style: `--swatch: var(--slot-${key})`, 'aria-hidden': 'true' }), label),
        ta, ed.slotEl(DAY, key, label));
    }), totalsWrap);
    paintTotals();
  }
  // a plan only holds the meals its colaciones show (hidden snack rows are not part of the plan)
  const bodyOf = () => {
    const shown = new Set(slotsFor(snacks).map(([k]) => k));
    const m = cleanMeals({ [DAY]: Object.fromEntries(Object.entries(day()).filter(([k]) => shown.has(k))) });
    const p = ed.clean();
    if (p[DAY]) for (const k of Object.keys(p[DAY])) if (!shown.has(k)) delete p[DAY][k];
    if (p[DAY] && !Object.keys(p[DAY]).length) delete p[DAY];
    return { name: form.name.value.trim(), notes: form.notes.value.trim(), snacks, meals: m, plan: p, plan_refresh: ed.refreshList() };
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError(form, '');
    const body = bodyOf();
    if (!body.name) { formError(form, 'Escribe un nombre para el plan.'); form.name.focus(); return; }
    if (ed.hasBad()) { formError(form, 'Revisa las porciones de las recetas: de 0.25 a 20, de cuarto en cuarto.'); return; }
    if (ed.hasGone()) { formError(form, 'Hay recetas borradas en el plan. Quítalas para guardarlo.'); return; }
    if (!Object.keys(body.meals).length && !Object.keys(body.plan).length) { formError(form, 'Escribe al menos una comida o agrega una receta.'); return; }
    try {
      const [taken] = await list('meal_plans', { filter: `name = ${q(body.name)}${plan ? ` && id != ${q(plan.id)}` : ''}`, perPage: 1, fields: 'id' });
      if (taken) { formError(form, 'Ya tienes un plan con ese nombre.'); form.name.focus(); return; }
      const saved = await busy(form.querySelector('[type=submit]'), () => plan ? update('meal_plans', plan.id, body) : create('meal_plans', { ...body, nutritionist: me.id }));
      setDirty(false);
      toast(plan ? 'Plan guardado.' : `Plan creado: ${saved.name}`);
      location.href = '/meal-plans.html';
    } catch (err) { formError(form, err.message); }
  });
  document.getElementById('mp-cancel').addEventListener('click', () => {
    if (dirty && !confirm('¿Salir sin guardar los cambios?')) return;
    setDirty(false);
    location.href = '/meal-plans.html';
  });
  renderSnacks();
  renderMeals();
  setDirty(false);
  form.name.focus();
}

