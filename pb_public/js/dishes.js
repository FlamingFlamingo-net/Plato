// dishes.js — Catálogo → Recetas (spec "Feature: Recetas (dishes), slice (b)"): the nutritionist's own dishes, built from ingredients.
// The server computes and stores the official numbers per serving (pb_hooks/dishes.pb.js); this page shows them live
// while building with the same arithmetic (dish-math.js). Tabs Activas | Archivadas, search, tag chips, duplicate, delete.
import { requireRole, list, create, update, remove, signOut, q, photoUrl } from './api.js';
import { shrink } from './photo.js';
import { listState, mountListBar, sortItems } from './list-tabs.js';
import { h, icon, toast, busy, num, shortDate, offlineBanner } from './ui.js';
import { listAll, loadTags, linksFor, mountTagChips, tagBadges, openTagDialog, normText } from './tags.js';
import { compute, unitsOf, MAX_LINES } from './dish-math.js';
import { nutrientBox } from './nutrients.js';
import { readText, rowStatus, foodUnits, MAX_TEXT } from './text-recipe.js';
import { backFromReferrer } from './back.js';
import { fiberText } from './plan-math.js';
import { sourceOf, sourceBadge, equivalentText } from './sources.js';

offlineBanner();
backFromReferrer(document.querySelector('.plato-back'));
const me = await requireRole('nutritionists');
document.getElementById('who').textContent = me.name;
document.getElementById('sign-out').addEventListener('click', signOut);

const listEl = document.getElementById('list');
const statusEl = document.getElementById('status');
const search = document.getElementById('dish-q');
const tagBarEl = document.getElementById('tag-bar');
const FIELDS = 'id,name,state,kcal,protein_g,fat_g,carbs_g,fiber_g,piece_g,density_g_ml,portions,fdc_id,dataset,source,version,extra,groups';
let ingredients = [], byId = new Map(), tagList = [], chips = null;
const picked = new Set();
try {
  ingredients = await listAll('ingredients', { fields: FIELDS });
  byId = new Map(ingredients.map((i) => [i.id, i]));
  tagList = await loadTags().catch(() => []);
} catch (e) { statusEl.textContent = e.message; throw e; }
const hasSrc = (k) => ingredients.some((i) => sourceOf(i) === k);
if (hasSrc('usda') || hasSrc('smae')) {
  const s = document.getElementById('source-line');
  s.textContent = `Los valores salen de los ingredientes (${[hasSrc('smae') ? 'SMAE' : '', hasSrc('usda') ? 'USDA FoodData Central' : ''].filter(Boolean).join(' y ')}), por porción.`;
  s.hidden = false;
}
const SRC_KEY = 'plato.dishes.source';

const state = listState('dishes');
const bar = mountListBar(document.getElementById('list-bar'), {
  key: 'dishes', state, panel: 'list-panel', calories: true,
  labels: { active: 'Activas', archived: 'Archivadas', recent: 'Archivadas recientemente', what: 'recetas' },
  onChange: () => load(),
});
search.addEventListener('input', () => load());

const kcalOf = (d) => Math.round(Number(d.nutrition?.kcal) || 0);
const stats = (n) => `${num(n.kcal, 0)} kcal · P ${num(n.protein_g)} g · G ${num(n.fat_g)} g · C ${num(n.carbs_g)} g · ${fiberText(n)}`;
const now = () => new Date().toISOString().replace('T', ' ');
const unique = (name, all) => {
  const taken = new Set(all.map((d) => d.name.toLowerCase()));
  let c = `${name} (copia)`, i = 2;
  while (taken.has(c.toLowerCase())) c = `${name} (copia ${i++})`;
  return c.slice(0, 120);
};
let all = [];

async function load() {
  const archived = state.view === 'archived';
  try { all = await listAll('dishes'); } catch (e) { statusEl.textContent = e.message; return; }
  bar.setCounts({ active: all.filter((d) => !d.archived_at).length, archived: all.filter((d) => d.archived_at).length });
  let items = all.filter((d) => !!d.archived_at === archived);
  const needle = normText(search.value);
  if (needle) items = items.filter((d) => normText(d.name).includes(needle));
  const linkMap = await linksFor('dish', items.map((d) => d.id)).catch(() => new Map());
  const counts = new Map();
  for (const m of linkMap.values()) for (const id of m.keys()) counts.set(id, (counts.get(id) || 0) + 1);
  if (chips) chips.setCounts(counts); else chips = mountTagChips(tagBarEl, { tags: tagList, counts, selected: picked, onChange: () => load() });
  if (picked.size) items = items.filter((d) => [...picked].every((id) => linkMap.get(d.id)?.has(id)));
  items = sortItems(items, state.sort, { name: 'name' });
  statusEl.textContent = items.length ? `${items.length} ${items.length === 1 ? 'receta' : 'recetas'}${archived ? (items.length === 1 ? ' archivada' : ' archivadas') : ''}` : '';
  if (!items.length) {
    const none = !all.length;
    listEl.replaceChildren(h('li', { class: 'plato-empty-state' },
      h('strong', { text: archived ? 'No hay recetas archivadas' : (needle || picked.size ? 'Ninguna receta coincide' : 'Aún no tienes recetas') }),
      h('span', { text: archived ? 'Archiva las que ya no uses: dejan de aparecer en las listas y puedes restaurarlas cuando quieras.' : (needle || picked.size ? 'Prueba con otra palabra o quita los filtros.' : 'Arma tu primera receta con los ingredientes del catálogo: la plataforma calcula calorías y macros por porción.') }),
      none && !archived ? h('button', { class: 'btn', type: 'button', onclick: () => openBuilder(null) }, 'Nueva receta') : null));
    return;
  }
  listEl.replaceChildren(...items.map((d) => card(d, linkMap.get(d.id))));
}

function card(d, links) {
  const items = Array.isArray(d.items) ? d.items : [];
  const flagged = items.filter((x) => x.missing || x.problem);
  const detail = h('section', { class: 'plato-dish-lines', hidden: true },
    h('ul', {}, ...items.map((x) => h('li', {}, h('span', { text: `${x.name || 'Ingrediente'}${x.state && x.state !== 'otro' ? ` (${x.state})` : ''}` }),
      h('b', { text: x.missing ? 'ya no existe' : `${num(x.amount, 2)} ${x.unit}${x.unit !== 'g' && x.grams ? ` = ${num(x.grams, 1)} g` : ''}` })))),
    d.notes ? h('p', { class: 'plato-muted plato-small', text: d.notes }) : null,
    nutrientBox(d.nutrition || {}, { title: `Desglose por 1 ${d.serving_unit}`, staleText: 'Micronutrientes: guarda la receta otra vez para calcularlos.' }));
  const toggle = h('button', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', type: 'button', 'aria-expanded': 'false',
    onclick: () => { detail.hidden = !detail.hidden; toggle.setAttribute('aria-expanded', String(!detail.hidden)); toggle.lastChild.textContent = detail.hidden ? 'Desglose' : 'Ocultar desglose'; } },
  icon('eye', 16), h('span', { text: 'Desglose' }));
  const act = (label, ic, fn, extra = {}) => h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'sm', type: 'button', ...extra, onclick: (ev) => fn(ev.currentTarget) }, ic ? icon(ic, 16) : null, label);
  return h('li', { class: 'card plato-dish', dataset: { id: d.id } },
    h('header', { class: 'plato-row plato-row--between' },
      h('div', { class: 'plato-dish-head' }, thumb(d, '120x120', 'plato-dish-thumb'), h('div', {},
        h('h2', { text: d.name }),
        h('p', { class: 'plato-dish-stats', text: `Por 1 ${d.serving_unit}: ${stats(d.nutrition || {})}` }),
        h('p', { class: 'plato-tags-row' }, d.multi_serving ? h('span', { class: 'badge', 'data-variant': 'outline', text: 'Se sirve por piezas' }) : null, tagBadges(tagList, links)))),
      h('div', { class: 'plato-row plato-dish-actions' },
        toggle,
        act('Etiquetas', 'plus', () => openTagDialog({ kind: 'dish', itemId: d.id, itemName: d.name, tags: tagList, myId: me.id, onClose: () => load() }), { 'data-action': 'tags', 'aria-label': `Etiquetas de ${d.name}` }),
        d.archived_at ? null : act('Editar', null, () => openBuilder(d), { 'data-action': 'edit', 'aria-label': `Editar ${d.name}` }),
        d.archived_at ? null : act('Duplicar', 'copy', () => duplicate(d), { 'data-action': 'duplicate', 'aria-label': `Duplicar ${d.name}` }),
        d.archived_at
          ? act('Restaurar', 'undo', (b) => setArchived(d, false, b), { 'data-action': 'restore', 'aria-label': `Restaurar ${d.name}` })
          : act('Archivar', 'archive', (b) => setArchived(d, true, b), { 'data-action': 'archive', 'aria-label': `Archivar ${d.name}` }),
        h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'icon-sm', type: 'button', 'aria-label': `Borrar la receta ${d.name}`, 'data-action': 'delete',
          onclick: async (ev) => {
            if (!confirm(`¿Borrar la receta “${d.name}”? No cambia las dietas de tus pacientes.`)) return;
            try { await busy(ev.currentTarget, () => remove('dishes', d.id)); } catch (e) { toast(e.message, 'error'); return; }
            toast('Receta borrada.'); load();
          } }, icon('trash', 16)))),
    d.values_updated_at ? h('p', { class: 'plato-dish-note', role: 'status', text: `Valores actualizados el ${shortDate(d.values_updated_at)}: cambiaron los datos de un ingrediente.` }) : null,
    flagged.length ? h('p', { class: 'plato-dish-warn', role: 'alert', text: flagged.some((x) => x.missing) ? 'Falta un ingrediente: la receta conserva sus últimos valores. Edítala para cambiarlo o quitarlo.' : `Revisa: ${flagged[0].problem}` }) : null,
    detail);
}

// a recipe photo (private file: photoUrl adds this user's file token); a plate icon in its place when there is none,
// so every card lines up the same (owner, 2026-12-23)
const noPhoto = (cls) => h('span', { class: `${cls} plato-dish-nophoto`, 'aria-hidden': 'true' }, icon('dish', 28));
function thumb(d, size, cls) {
  if (!d.photo) return noPhoto(cls);
  const img = h('img', { class: cls, alt: `Foto de ${d.name}`, loading: 'lazy', width: 120, height: 120 });
  photoUrl(d, size).then((u) => { img.src = u; }).catch(() => { img.replaceWith(noPhoto(cls)); });
  return img;
}

async function setArchived(d, on, button) {
  try { await busy(button, () => update('dishes', d.id, { archived_at: on ? now() : '' })); } catch (e) { toast(e.message, 'error'); return; }
  toast(on ? 'Receta archivada. Está en la pestaña Archivadas.' : 'Receta restaurada.');
  load();
}

async function duplicate(d) {
  if ((d.items || []).some((x) => x.missing || x.problem)) { toast('Esta receta tiene un ingrediente con problema: edítala primero.', 'error'); return; }
  try {
    await create('dishes', { nutritionist: me.id, name: unique(d.name, all), serving_unit: d.serving_unit, multi_serving: !!d.multi_serving, notes: d.notes || '',
      items: d.items.map((x) => ({ ingredient: x.ingredient, amount: x.amount, unit: x.unit })) });
  } catch (e) { toast(e.message, 'error'); return; }
  toast('Receta duplicada.'); load();
}

// ---------------- builder ----------------
let dlg;
function openBuilder(dish) {
  dlg?.remove();
  const editing = !!dish;
  const lines = (dish?.items || []).map((x) => ({ ingredient: x.ingredient, amount: x.amount, unit: x.unit, name: x.name, state: x.state, missing: !!x.missing || !byId.has(x.ingredient) }));
  const nameIn = h('input', { class: 'input', id: 'dish-name', maxlength: 120, required: true, value: dish?.name || '', autocomplete: 'off' });
  const unitIn = h('input', { class: 'input', id: 'dish-unit', maxlength: 30, required: true, value: dish?.serving_unit || '', list: 'dish-units', autocomplete: 'off', 'aria-describedby': 'dish-unit-help' });
  const multiIn = h('input', { type: 'checkbox', class: 'input', id: 'dish-multi', checked: !!dish?.multi_serving });
  const notesIn = h('textarea', { class: 'textarea', id: 'dish-notes', rows: 3, maxlength: 1000 }); notesIn.value = dish?.notes || '';
  // photo (spec s1): picked now, uploaded after the recipe saves; big phone photos are reduced first
  let newPhoto = null, dropPhoto = false;
  const photoImg = h('img', { class: 'plato-dish-photo', id: 'dish-photo-preview', alt: '', hidden: true });
  const photoIn = h('input', { type: 'file', id: 'dish-photo-input', class: 'plato-file-input', accept: 'image/jpeg,image/png,image/webp' });
  const photoPick = h('label', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', for: 'dish-photo-input', id: 'dish-photo-pick' }, icon('image', 16), h('span', { text: dish?.photo ? 'Cambiar foto' : 'Agregar foto' }));
  const photoDrop = h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'sm', type: 'button', id: 'dish-photo-remove', hidden: !dish?.photo,
    onclick: () => { newPhoto = null; dropPhoto = true; photoIn.value = ''; photoImg.hidden = true; photoImg.removeAttribute('src'); photoDrop.hidden = true; photoPick.lastChild.textContent = 'Agregar foto'; } }, icon('trash', 16), 'Quitar foto');
  if (dish?.photo) photoUrl(dish, '400x400').then((u) => { photoImg.src = u; photoImg.alt = `Foto de ${dish.name}`; photoImg.hidden = false; }).catch(() => {});
  photoIn.addEventListener('change', async () => {
    const f = photoIn.files[0];
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { say('La foto debe ser JPG, PNG o WebP.'); photoIn.value = ''; return; }
    say('');
    try { newPhoto = f.size > 1.5e6 ? await shrink(f) : f; } catch { newPhoto = f; }
    dropPhoto = false;
    photoImg.src = URL.createObjectURL(newPhoto); photoImg.alt = 'Foto nueva de la receta'; photoImg.hidden = false;
    photoDrop.hidden = false; photoPick.lastChild.textContent = 'Cambiar foto';
  });
  const error = h('p', { class: 'plato-form-error', role: 'alert', hidden: true });
  const totals = h('div', { class: 'plato-dish-totals', 'aria-live': 'polite', id: 'dish-totals' });
  const linesEl = h('ul', { class: 'plato-dish-edit-lines', id: 'dish-lines', 'aria-label': 'Ingredientes de la receta' });
  const results = h('ul', { class: 'plato-dish-results', id: 'dish-results', hidden: true });
  const ingQ = h('input', { class: 'input', type: 'search', id: 'dish-ing-q', placeholder: 'Buscar ingrediente', autocomplete: 'off', 'aria-label': 'Buscar un ingrediente para agregarlo', 'aria-controls': 'dish-results' });
  // Todos | SMAE | USDA: which list the search looks in (only the sources that exist); remembered on this device
  const srcs = ['todos', ...['smae', 'usda', 'otros'].filter(hasSrc)];
  let src = (() => { try { const v = localStorage.getItem(SRC_KEY); return srcs.includes(v) ? v : 'todos'; } catch { return 'todos'; } })();
  const SRC_LABEL = { todos: 'Todos', smae: 'SMAE', usda: 'USDA', otros: 'Otros' };
  const srcBox = h('div', { class: 'plato-srcseg', role: 'radiogroup', 'aria-label': 'Buscar en', id: 'dish-src', hidden: srcs.length <= 2 },
    ...srcs.map((k) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === src), tabindex: k === src ? '0' : '-1', 'data-src': k,
      onclick: () => pickSrc(k) }, SRC_LABEL[k])));
  function pickSrc(k, focus = false) {
    src = k; try { localStorage.setItem(SRC_KEY, k); } catch {}
    for (const b of srcBox.children) { const on = b.dataset.src === k; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); }
    ingQ.placeholder = k === 'usda' ? 'Buscar ingrediente (en inglés)' : 'Buscar ingrediente';
    renderResults();
  }
  srcBox.addEventListener('keydown', (e) => {
    const i = srcs.indexOf(src), n = { ArrowRight: srcs[(i + 1) % srcs.length], ArrowDown: srcs[(i + 1) % srcs.length], ArrowLeft: srcs[(i - 1 + srcs.length) % srcs.length], ArrowUp: srcs[(i - 1 + srcs.length) % srcs.length] }[e.key];
    if (n) { e.preventDefault(); pickSrc(n, true); }
  });
  const say = (m) => { error.textContent = m || ''; error.hidden = !m; };

  // ---- "Escribir la receta" (spec Feature: "Escribir la receta"): text → review rows → builder lines ----
  const STATUS = { ok: 'Listo', revisar: 'Revisa: hay parecidos', unidad: 'Elige la unidad', cantidad: 'Falta la cantidad', ninguna: 'Sin coincidencia' };
  const txIn = h('textarea', { class: 'textarea', id: 'dish-text-in', rows: 4, maxlength: MAX_TEXT, 'aria-describedby': 'dish-text-help',
    placeholder: '2 tortillas de maíz, 80 g de pechuga de pollo asada, 1/2 taza de frijoles cocidos, 1 cucharadita de aceite' });
  const txRows = h('ul', { class: 'plato-tx-rows', id: 'dish-text-rows', 'aria-label': 'Revisión de ingredientes' });
  const txSay = h('p', { class: 'plato-muted plato-small', id: 'dish-text-state', role: 'status' });
  const txAdd = h('button', { class: 'btn', type: 'button', id: 'dish-text-add', disabled: true }, 'Agregar a la receta');
  let rows = [];
  const txPanel = h('div', { class: 'plato-tx', id: 'dish-text', hidden: true },
    h('label', { for: 'dish-text-in', text: 'Escribe los ingredientes' }),
    h('p', { class: 'plato-muted plato-small', id: 'dish-text-help', style: 'margin:0', text: 'Uno por renglón o separados por comas: cantidad, unidad y alimento (g, kg, ml, pieza, taza, cucharada, cucharadita, equivalente…).' }),
    txIn,
    h('div', { class: 'plato-row' },
      h('button', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', type: 'button', id: 'dish-text-read', onclick: readNow }, 'Leer'),
      h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'sm', type: 'button', onclick: () => closeText() }, 'Cerrar')),
    txRows, txSay, h('div', { class: 'plato-row' }, txAdd));
  const txOpen = h('button', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', type: 'button', id: 'dish-text-open', 'aria-expanded': 'false', 'aria-controls': 'dish-text',
    onclick: () => { if (txPanel.hidden) { txPanel.hidden = false; txOpen.setAttribute('aria-expanded', 'true'); txIn.focus(); } else closeText(); } }, icon('book', 16), 'Escribir la receta');
  function closeText() { txPanel.hidden = true; txOpen.setAttribute('aria-expanded', 'false'); txOpen.focus(); }
  function readNow() {
    if (!txIn.value.trim()) { txSay.textContent = 'Escribe al menos un ingrediente.'; txIn.focus(); return; }
    const r = readText(txIn.value, ingredients);
    rows = r.rows.map((x) => ({ ...x, confirmed: !!x.clear }));
    paintRows(r.cut ? 'Solo se leyeron los primeros 40 ingredientes.' : '');
    txRows.querySelector('select, input, button')?.focus();
  }
  const foodLabel = (f) => `${f.name}${f.state && f.state !== 'otro' ? ` · ${f.state}` : ''} · ${(sourceOf(f) || '').toUpperCase()}`;
  function restatus(r) {
    if (!r.food) { r.status = 'ninguna'; return; }
    const s = rowStatus(r.p, r.food, { confirmed: r.confirmed, unit: r.unit === undefined ? undefined : r.unit });
    r.status = s.status; if (s.unit) r.unit = s.unit;
  }
  function paintRows(note = '') {
    txRows.replaceChildren(...rows.map((r, i) => {
      const id = `tx-${i}`;
      const kill = h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'sm', type: 'button', 'aria-label': `Quitar «${r.p.raw}»`, 'data-action': 'tx-remove',
        onclick: () => { rows.splice(i, 1); paintRows(); } }, icon('trash', 14), 'Quitar');
      const byHand = h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'sm', type: 'button', 'data-action': 'tx-manual',
        onclick: () => { rows.splice(i, 1); paintRows(); ingQ.value = r.p.name || r.p.raw; renderResults(); ingQ.focus(); } }, 'Buscar a mano');
      const badge = h('span', { class: `badge plato-tx-status is-${r.status}`, 'data-variant': r.status === 'ok' ? undefined : 'outline', 'data-status': r.status, text: STATUS[r.status] });
      const said = h('span', { class: 'plato-tx-said', text: r.p.raw });
      if (!r.food) return h('li', { class: 'plato-tx-row is-bad', dataset: { row: String(i) } }, said, badge, h('div', { class: 'plato-row' }, byHand, kill));
      const choices = [r.food, ...r.alternatives.filter((a) => a.id !== r.food.id)];
      const food = h('select', { class: 'select', id: `${id}-food`, 'aria-label': `Alimento para «${r.p.raw}»` },
        ...choices.map((f) => h('option', { value: f.id, selected: f.id === r.food.id }, foodLabel(f))));
      food.addEventListener('change', () => { r.food = choices.find((f) => f.id === food.value); r.unit = undefined; r.confirmed = true; restatus(r); paintRows(); document.getElementById(`${id}-food`)?.focus(); });
      const amount = h('input', { class: 'input', type: 'number', min: '0', step: 'any', inputmode: 'decimal', id: `${id}-amount`, value: r.p.amount ?? '', 'aria-label': `Cantidad para «${r.p.raw}»` });
      amount.addEventListener('change', () => { const v = Number(amount.value); r.p = { ...r.p, amount: v > 0 ? v : null, problem: v > 0 ? null : 'cantidad' }; restatus(r); paintRows(); document.getElementById(`${id}-amount`)?.focus(); });
      const units = foodUnits(r.food);
      const unit = h('select', { class: 'select', id: `${id}-unit`, 'aria-label': `Unidad para «${r.p.raw}»` },
        ...(r.unit && units.includes(r.unit) ? [] : [h('option', { value: '', selected: true }, 'Elige…')]),
        ...units.map((u) => h('option', { value: u, selected: u === r.unit }, u)));
      unit.addEventListener('change', () => { r.unit = unit.value || null; restatus(r); paintRows(); document.getElementById(`${id}-unit`)?.focus(); });
      const ok = r.status === 'revisar' ? h('button', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', type: 'button', 'data-action': 'tx-confirm',
        onclick: () => { r.confirmed = true; restatus(r); paintRows(); } }, icon('check', 14), 'Es correcto') : null;
      return h('li', { class: `plato-tx-row${r.status === 'ok' ? '' : ' is-bad'}`, dataset: { row: String(i) } },
        said, badge, food, h('div', { class: 'plato-tx-qty' }, amount, unit), h('div', { class: 'plato-row' }, ok, byHand, kill));
    }));
    const bad = rows.filter((r) => r.status !== 'ok').length;
    txAdd.disabled = !rows.length || bad > 0;
    txAdd.textContent = rows.length ? `Agregar a la receta (${rows.length})` : 'Agregar a la receta';
    txSay.textContent = [note, !rows.length ? '' : bad ? `Faltan ${bad} ${bad === 1 ? 'renglón' : 'renglones'}: corrígelos o quítalos.` : 'Todo listo.'].filter(Boolean).join(' ');
  }
  txAdd.addEventListener('click', () => {
    if (rows.some((r) => r.status !== 'ok')) return;
    if (lines.length + rows.length > MAX_LINES) { txSay.textContent = `Máximo ${MAX_LINES} ingredientes por receta: quita ${lines.length + rows.length - MAX_LINES}.`; return; }
    for (const r of rows) lines.push({ ingredient: r.food.id, amount: r.p.amount, unit: r.unit });
    const n = rows.length;
    rows = []; txIn.value = ''; paintRows(); renderLines(); closeText();
    toast(`${n} ${n === 1 ? 'ingrediente agregado' : 'ingredientes agregados'}.`);
  });

  function renderTotals() {
    const c = compute(lines, byId);
    const un = unitIn.value.trim() || 'porción';
    if (!c.ok) { totals.replaceChildren(h('strong', { text: `Por 1 ${un}` }), h('span', { class: 'plato-muted', text: lines.length ? 'Completa o corrige los ingredientes para ver los valores.' : 'Agrega ingredientes para ver los valores.' })); return c; }
    totals.replaceChildren(h('strong', { text: `Por 1 ${un}` }), h('span', { id: 'dish-totals-text', text: stats(c.nutrition) }),
      nutrientBox(c.nutrition, { title: `Nutrientes por ${un}`, id: 'dish-nutrients' }));
    return c;
  }
  function renderLines() {
    const c = compute(lines, byId);
    linesEl.replaceChildren(...lines.map((l, i) => {
      const ing = byId.get(l.ingredient), info = c.lines[i] || {};
      if (!ing) return h('li', { class: 'plato-dish-line is-bad' }, h('span', { text: `${l.name || 'Ingrediente'} ya no existe. Quítalo o cámbialo.` }),
        h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'sm', type: 'button', 'aria-label': `Quitar ${l.name || 'ingrediente'}`, onclick: () => { lines.splice(i, 1); renderLines(); } }, icon('trash', 14), 'Quitar'));
      const amount = h('input', { class: 'input', type: 'number', min: '0', step: 'any', inputmode: 'decimal', value: l.amount, 'aria-label': `Cantidad de ${ing.name}`, id: `dl-a-${i}` });
      const unit = h('select', { class: 'select', 'aria-label': `Unidad de ${ing.name}` }, ...unitsOf(ing).map((u) => h('option', { value: u.value, selected: u.value === l.unit }, u.label)));
      const out = h('span', { class: 'plato-muted plato-small', 'aria-live': 'polite' });
      const paint = () => { const cc = compute(lines, byId).lines[i] || {}; out.textContent = cc.error ? cc.error : (cc.grams != null ? `${num(cc.grams, 1)} g · ${num(cc.kcal, 0)} kcal` : ''); out.classList.toggle('is-bad', !!cc.error); renderTotals(); };
      amount.addEventListener('input', () => { l.amount = amount.value === '' ? 0 : Number(amount.value); paint(); });
      unit.addEventListener('change', () => { l.unit = unit.value; paint(); });
      out.textContent = info.error ? info.error : (info.grams != null ? `${num(info.grams, 1)} g · ${num(info.kcal, 0)} kcal` : '');
      if (info.error) out.classList.add('is-bad');
      return h('li', { class: 'plato-dish-line' },
        h('div', { class: 'plato-dish-line-name' }, sourceBadge(ing), ' ', h('strong', { text: ing.name }), ing.state !== 'otro' ? h('span', { class: 'plato-muted plato-small', text: ` ${ing.state}` }) : null),
        h('div', { class: 'plato-dish-line-inputs' }, amount, unit,
          h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'icon-sm', type: 'button', 'aria-label': `Quitar ${ing.name}`, onclick: () => { lines.splice(i, 1); renderLines(); ingQ.focus(); } }, icon('trash', 16))),
        out);
    }));
    renderTotals();
  }
  function renderResults() {
    const needle = normText(ingQ.value);
    if (!needle) { results.hidden = true; results.replaceChildren(); return; }
    const found = ingredients.filter((i) => (src === 'todos' || sourceOf(i) === src) && normText(i.name).includes(needle)).slice(0, 8);
    results.hidden = false;
    results.replaceChildren(...(found.length ? found.map((i) => h('li', {}, h('button', { class: 'plato-dish-result', type: 'button', onclick: () => add(i) },
      sourceBadge(i), ' ', h('strong', { text: i.name }), h('span', { class: 'plato-muted plato-small', text: ` ${i.state !== 'otro' ? `${i.state} · ` : ''}${num(i.kcal, 0)} kcal / 100 g${equivalentText(i) ? ` · ${equivalentText(i)}` : ''}` })))) :
      [h('li', { class: 'plato-muted plato-small', text: src === 'usda' ? 'Ningún ingrediente coincide. USDA está en inglés (por ejemplo, “beans”).' : src === 'smae' ? 'Ningún ingrediente coincide en el SMAE.' : 'Ningún ingrediente coincide. SMAE está en español y USDA en inglés.' })]));
  }
  function add(i) {
    if (lines.length >= MAX_LINES) { say(`Máximo ${MAX_LINES} ingredientes por receta.`); return; }
    say('');
    lines.push({ ingredient: i.id, amount: 100, unit: 'g' });
    ingQ.value = ''; renderResults(); renderLines();
    document.getElementById(`dl-a-${lines.length - 1}`)?.select();
  }
  ingQ.addEventListener('input', renderResults);
  ingQ.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); results.querySelector('button')?.click(); } });
  unitIn.addEventListener('input', renderTotals);

  const save = h('button', { class: 'btn', type: 'submit', id: 'dish-save' }, editing ? 'Guardar cambios' : 'Guardar receta');
  const form = h('form', { class: 'plato-form', novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); say('');
    const name = nameIn.value.replace(/\s+/g, ' ').trim(), unit = unitIn.value.replace(/\s+/g, ' ').trim();
    if (!name) { say('Escribe el nombre de la receta.'); nameIn.focus(); return; }
    if (!unit) { say('Escribe en qué se sirve (taco, pieza, taza, porción…).'); unitIn.focus(); return; }
    if (!lines.length) { say('Agrega al menos un ingrediente.'); ingQ.focus(); return; }
    if (lines.some((l) => !byId.has(l.ingredient))) { say('Hay un ingrediente que ya no existe. Quítalo o cámbialo.'); return; }
    const c = compute(lines, byId);
    if (!c.ok) { say('Corrige los ingredientes marcados en rojo.'); return; }
    const body = { name, serving_unit: unit, multi_serving: multiIn.checked, notes: notesIn.value.trim(), items: lines.map((l) => ({ ingredient: l.ingredient, amount: Number(l.amount), unit: l.unit })) };
    try {
      await busy(save, async () => {
        const r = editing ? await update('dishes', dish.id, body) : await create('dishes', { ...body, nutritionist: me.id });
        if (newPhoto) { const fd = new FormData(); fd.append('photo', newPhoto, newPhoto.name || 'receta.jpg'); await update('dishes', r.id, fd); }
        else if (dropPhoto && dish?.photo) await update('dishes', r.id, { photo: null });
        return r;
      });
    } catch (err) {
      say(err.data?.name?.code === 'validation_not_unique' || /unique/i.test(err.message) ? 'Ya tienes una receta con ese nombre.' : err.message);
      return;
    }
    dlg.close(); toast(editing ? 'Cambios guardados.' : 'Receta guardada.'); load();
  } },
  h('section', { class: 'plato-form' },
    h('div', { class: 'field' }, h('label', { for: 'dish-name', text: 'Nombre' }), nameIn),
    h('div', { class: 'field' }, h('label', { for: 'dish-unit', text: 'Se sirve en (una porción es…)' }), unitIn,
      h('datalist', { id: 'dish-units' }, ...['taco', 'pieza', 'taza', 'porción', 'plato', 'cucharada', 'rebanada', 'vaso', 'tazón'].map((u) => h('option', { value: u }))),
      h('p', { class: 'plato-muted plato-small', id: 'dish-unit-help', style: 'margin:0', text: 'Los ingredientes que pongas abajo son para UNA de estas.' })),
    h('label', { class: 'plato-row plato-dish-switch', for: 'dish-multi', style: 'gap:0.5rem;align-items:flex-start' }, multiIn, h('span', { class: 'plato-stack-sm' }, h('strong', { text: 'Se sirve por piezas' }), h('span', { class: 'plato-muted plato-small', text: 'Una dieta podrá decir × 3.' }))),
    h('div', { class: 'field' }, h('label', { for: 'dish-notes' }, 'Notas ', h('span', { class: 'plato-muted', text: '(opcional, cómo se prepara)' })), notesIn),
    h('div', { class: 'field plato-dish-photo-field' }, h('span', { class: 'plato-label-like' }, 'Foto ', h('span', { class: 'plato-muted', text: '(opcional, solo tú la ves)' })),
      photoImg, h('div', { class: 'plato-row' }, photoIn, photoPick, photoDrop)),
    h('fieldset', { class: 'plato-dish-ingredients' }, h('legend', { text: 'Ingredientes' }),
      h('div', { class: 'plato-row' }, txOpen), txPanel, srcBox, h('div', { class: 'field' }, ingQ, results), linesEl),
    totals, error),
  h('footer', { class: 'plato-actions' }, h('button', { class: 'btn', 'data-variant': 'outline', type: 'button', onclick: () => dlg.close() }, 'Cancelar'), save));
  dlg = h('dialog', { class: 'dialog plato-dish-dialog', id: 'dish-dialog', 'aria-labelledby': 'dish-title' },
    h('div', {}, h('header', {}, h('h2', { id: 'dish-title', text: editing ? 'Editar receta' : 'Nueva receta' }), h('p', { text: 'Los valores se calculan por una porción.' })), form));
  document.body.append(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  renderLines();
  dlg.showModal();
  nameIn.focus();
}

document.getElementById('new-dish').addEventListener('click', () => openBuilder(null));
await load();
