// exercises.js — Catálogo → Ejercicios (spec "Feature: Planes de ejercicio", s1): the base library (read-only, loaded from the
// client's sheet) plus the nutritionist's own exercises (create, edit, archive, restore; never deleted).
import { requireRole, list, count, create, update, signOut, q } from './api.js';
import { listAll, normText } from './tags.js';
import { listState, mountListBar, sortItems } from './list-tabs.js';
import { h, icon, toast, busy, offlineBanner, shortDate } from './ui.js';
import { GROUPS, GROUP_LABEL, videoLink } from './training.js';
import { backFromReferrer } from './back.js';

offlineBanner();
const me = await requireRole('nutritionists');
backFromReferrer(document.querySelector('.plato-back'));
document.getElementById('who').textContent = me.name;
document.getElementById('sign-out').addEventListener('click', signOut);

const listEl = document.getElementById('list'), statusEl = document.getElementById('status');
const qIn = document.getElementById('ex-q'), groupIn = document.getElementById('ex-group');
groupIn.append(...GROUPS.map(([v, l]) => h('option', { value: v }, l)));
const state = listState('exercises');
const bar = mountListBar(document.getElementById('list-bar'), {
  key: 'exercises', state, panel: 'list-panel',
  labels: { active: 'Activos', archived: 'Archivados', recent: 'Archivados recientemente', what: 'ejercicios' },
  onChange: () => load(),
});
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
let all = [];

async function load() {
  const archived = state.view === 'archived';
  Promise.all([count('exercises', 'archived_at = ""'), count('exercises', `archived_at != "" && nutritionist = ${q(me.id)}`)])
    .then(([active, arch]) => bar.setCounts({ active, archived: arch })).catch(() => {});
  try { all = await listAll('exercises', { filter: archived ? `archived_at != "" && nutritionist = ${q(me.id)}` : 'archived_at = ""' }); }
  catch (e) { statusEl.textContent = e.message; return; }
  paint();
}
function paint() {
  const archived = state.view === 'archived';
  const needle = normText(qIn.value), g = groupIn.value;
  const items = sortItems(all.filter((x) => (!g || x.muscle_group === g) && (!needle || normText(`${x.name} ${x.pattern}`).includes(needle))), state.sort, { name: 'name' });
  statusEl.textContent = items.length ? plural(items.length, 'ejercicio', 'ejercicios') : '';
  if (!items.length) {
    listEl.replaceChildren(h('li', { class: 'plato-empty-state' },
      h('strong', { text: all.length ? 'Ningún ejercicio coincide' : archived ? 'No hay ejercicios archivados' : 'Aún no hay ejercicios' }),
      h('span', { text: all.length ? 'Prueba con otra palabra o con “Todos” los grupos.' : archived ? 'Archiva los tuyos que ya no uses: dejan de aparecer al armar rutinas.' : 'Agrega tus ejercicios con “Nuevo ejercicio”.' })));
    return;
  }
  listEl.replaceChildren(...items.map((x) => {
    const mine = x.nutritionist === me.id;
    return h('li', { class: 'plato-ex', dataset: { id: x.id } },
      h('div', { class: 'plato-ex-main' },
        h('strong', { class: 'plato-ex-name', text: x.name }),
        h('span', { class: 'plato-muted plato-small', text: [GROUP_LABEL[x.muscle_group], x.pattern].filter(Boolean).join(' · ') })),
      h('div', { class: 'plato-row plato-ex-actions' },
        h('span', { class: 'badge', 'data-variant': 'outline', text: mine ? 'Tuyo' : 'Base' }),
        videoLink(x.video_url),
        mine && !x.archived_at ? h('button', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', type: 'button', 'data-action': 'edit', 'aria-label': `Editar ${x.name}`, onclick: () => openEditor(x) }, 'Editar') : null,
        mine ? h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'sm', type: 'button', 'data-action': x.archived_at ? 'restore' : 'archive',
          onclick: (ev) => setArchived(x, !x.archived_at, ev.currentTarget) }, icon(x.archived_at ? 'undo' : 'archive', 16), x.archived_at ? 'Restaurar' : 'Archivar') : null,
        x.archived_at ? h('span', { class: 'plato-muted plato-small', text: `archivado ${shortDate(x.archived_at)}` }) : null));
  }));
}
async function setArchived(x, on, button) {
  try { await busy(button, () => update('exercises', x.id, { archived_at: on ? new Date().toISOString().replace('T', ' ') : '' })); } catch (e) { toast(e.message, 'error'); return; }
  toast(on ? 'Ejercicio archivado. Las rutinas que ya lo usan no cambian.' : 'Ejercicio restaurado.');
  load();
}
qIn.addEventListener('input', paint);
groupIn.addEventListener('change', paint);

// new / edit (own exercises only)
let dlg;
function openEditor(x) {
  dlg?.remove();
  const err = h('p', { class: 'plato-form-error', role: 'alert', hidden: true });
  const say = (m) => { err.textContent = m || ''; err.hidden = !m; };
  const name = h('input', { class: 'input', id: 'exf-name', maxlength: 120, required: true, value: x?.name || '', autocomplete: 'off' });
  const group = h('select', { class: 'select', id: 'exf-group', required: true },
    h('option', { value: '', text: 'Elige…' }), ...GROUPS.map(([v, l]) => h('option', { value: v, selected: x?.muscle_group === v }, l)));
  const pattern = h('input', { class: 'input', id: 'exf-pattern', maxlength: 80, value: x?.pattern || '', placeholder: 'Ej. Empuje horizontal' });
  const video = h('input', { class: 'input', id: 'exf-video', type: 'url', maxlength: 500, value: x?.video_url || '', placeholder: 'https://www.youtube.com/…', inputmode: 'url' });
  const save = h('button', { class: 'btn', type: 'submit', id: 'exf-save' }, x ? 'Guardar cambios' : 'Guardar ejercicio');
  const form = h('form', { class: 'plato-form', novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); say('');
    const body = { name: name.value.replace(/\s+/g, ' ').trim(), muscle_group: group.value, pattern: pattern.value.trim(), video_url: video.value.trim() };
    if (!body.name) { say('Escribe el nombre del ejercicio.'); name.focus(); return; }
    if (!body.muscle_group) { say('Elige el grupo muscular.'); group.focus(); return; }
    if (body.video_url && !/^https?:\/\//i.test(body.video_url)) { say('El video debe ser un enlace que empiece con https://'); video.focus(); return; }
    try { await busy(save, () => (x ? update('exercises', x.id, body) : create('exercises', { ...body, nutritionist: me.id }))); }
    catch (er) { say(er.data?.name?.code === 'validation_not_unique' || /unique/i.test(er.message) ? 'Ya tienes un ejercicio con ese nombre.' : er.message); return; }
    dlg.close(); toast(x ? 'Cambios guardados.' : 'Ejercicio guardado.'); load();
  } },
  h('div', { class: 'field' }, h('label', { for: 'exf-name', text: 'Nombre' }), name),
  h('div', { class: 'field' }, h('label', { for: 'exf-group', text: 'Grupo muscular' }), group,
    h('p', { class: 'plato-muted plato-small', style: 'margin:0', text: 'El volumen cuenta las series de este ejercicio para este grupo.' })),
  h('div', { class: 'field' }, h('label', { for: 'exf-pattern' }, 'Patrón de movimiento ', h('span', { class: 'plato-muted', text: '(opcional)' })), pattern),
  h('div', { class: 'field' }, h('label', { for: 'exf-video' }, 'Video ', h('span', { class: 'plato-muted', text: '(opcional, un enlace de YouTube u otro sitio)' })), video),
  err,
  h('footer', { class: 'plato-actions' }, h('button', { class: 'btn', 'data-variant': 'outline', type: 'button', onclick: () => dlg.close() }, 'Cancelar'), save));
  dlg = h('dialog', { class: 'dialog', id: 'exercise-dialog', 'aria-labelledby': 'exf-title' },
    h('div', {}, h('header', {}, h('h2', { id: 'exf-title', text: x ? 'Editar ejercicio' : 'Nuevo ejercicio' })), form));
  document.body.append(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.showModal();
  name.focus();
}
document.getElementById('new-exercise').addEventListener('click', () => openEditor(null));
load();
