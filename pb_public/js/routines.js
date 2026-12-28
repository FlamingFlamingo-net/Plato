// routines.js — Catálogo → Rutinas (spec "Feature: Planes de ejercicio", s1): one reusable training day.
// Two views on one page like Planes de comidas: the list (Activos | Archivados, Desglose) and the editor (?id=… or ?new=1).
// The server checks every line and stores a snapshot of each exercise (pb_hooks/training_lib.js).
import { requireRole, list, count, create, update, remove, signOut, q } from './api.js';
import { listAll } from './tags.js';
import { listState, mountListBar, sortItems } from './list-tabs.js';
import { h, icon, toast, formError, busy, offlineBanner, shortDate } from './ui.js';
import { GROUP_LABEL, lineText, volumeBox } from './training.js';
import { createLinesEditor, cleanLine, badSets, MAX_SETS } from './routine-lines.js';
import { backFromReferrer } from './back.js';

offlineBanner();
const me = await requireRole('nutritionists');
document.getElementById('who').textContent = me.name;
document.getElementById('sign-out').addEventListener('click', signOut);

const params = new URL(location.href).searchParams;
const editId = params.get('id'), isNew = params.has('new');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const back = document.querySelector('.plato-back');
if (editId || isNew) { back.href = '/routines.html'; back.replaceChildren(...[back.querySelector('svg')].filter(Boolean), 'Rutinas'); openEditor(); }
else { backFromReferrer(back); openList(); }

// ---------- List ----------
function openList() {
  document.getElementById('list-view').hidden = false;
  const listEl = document.getElementById('list'), statusEl = document.getElementById('status');
  const state = listState('routines');
  const bar = mountListBar(document.getElementById('list-bar'), {
    key: 'routines', state, panel: 'list-panel',
    labels: { active: 'Activas', archived: 'Archivadas', recent: 'Archivadas recientemente', what: 'rutinas' },
    onChange: () => load(),
  });
  async function setArchived(r, on, button) {
    try { await busy(button, () => update('routines', r.id, { archived_at: on ? new Date().toISOString().replace('T', ' ') : '' })); } catch (e) { toast(e.message, 'error'); return; }
    toast(on ? 'Rutina archivada. Está en la pestaña Archivadas.' : 'Rutina restaurada.');
    load();
  }
  async function load() {
    const archived = state.view === 'archived';
    Promise.all([count('routines', 'archived_at = ""'), count('routines', 'archived_at != ""')]).then(([active, a]) => bar.setCounts({ active, archived: a })).catch(() => {});
    let rs;
    try { rs = await list('routines', { filter: archived ? 'archived_at != ""' : 'archived_at = ""', perPage: 500 }); } catch (e) { statusEl.textContent = e.message; return; }
    rs = sortItems(rs, state.sort, { name: 'name' });
    statusEl.textContent = rs.length ? plural(rs.length, archived ? 'rutina archivada' : 'rutina', archived ? 'rutinas archivadas' : 'rutinas') : '';
    if (!rs.length) {
      listEl.replaceChildren(archived
        ? h('li', { class: 'plato-empty-state' }, h('strong', { text: 'No hay rutinas archivadas' }), h('span', { text: 'Archiva las que ya no uses y restáuralas cuando quieras.' }))
        : h('li', { class: 'plato-empty-state' }, h('strong', { text: 'Aún no tienes rutinas' }),
          h('span', { text: 'Una rutina es un día de entrenamiento (por ejemplo “Empujes”) que reutilizas en los planes de tus pacientes.' }),
          h('a', { class: 'btn', href: '/routines.html?new=1' }, icon('plus', 16), 'Nueva rutina')));
      return;
    }
    listEl.replaceChildren(...rs.map((r) => {
      const items = r.items || [], sets = items.reduce((a, l) => a + (Number(l.sets) || 0), 0);
      const desglose = h('section', { class: 'plato-desglose', hidden: true },
        h('ol', { class: 'plato-up-preview plato-rt-preview' }, ...items.map((l) => h('li', {}, h('strong', { text: l.name }),
          h('span', { class: 'plato-muted', text: ` · ${GROUP_LABEL[l.group] || ''} · ${lineText(l)}` }), l.note ? h('span', { class: 'plato-muted', text: ` · ${l.note}` }) : null))),
        volumeBox(items, { title: 'Volumen de la rutina' }));
      const toggle = h('button', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', type: 'button', 'aria-expanded': 'false', 'data-action': 'desglose',
        onclick: () => { desglose.hidden = !desglose.hidden; toggle.setAttribute('aria-expanded', String(!desglose.hidden)); toggle.lastChild.textContent = desglose.hidden ? 'Desglose' : 'Ocultar desglose'; } },
        icon('eye', 16), h('span', { text: 'Desglose' }));
      const facts = [plural(items.length, 'ejercicio', 'ejercicios'), plural(sets, 'serie', 'series'),
        r.archived_at ? `archivada ${shortDate(r.archived_at)}` : `cambiada ${shortDate(r.updated)}`].join(' · ');
      return h('li', { class: 'card', dataset: { id: r.id } },
        h('header', { class: 'plato-row plato-row--between' },
          h('div', {}, h('h2', { text: r.name }), h('p', { text: facts }), r.notes ? h('p', { class: 'plato-muted plato-small plato-mp-notes', text: r.notes }) : null),
          h('div', { class: 'plato-row' }, toggle,
            r.archived_at
              ? h('button', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', type: 'button', 'data-action': 'restore', onclick: (ev) => setArchived(r, false, ev.currentTarget) }, icon('undo', 16), 'Restaurar')
              : h('a', { class: 'btn', 'data-variant': 'outline', 'data-size': 'sm', href: `/routines.html?id=${encodeURIComponent(r.id)}`, 'data-action': 'edit', 'aria-label': `Editar ${r.name}` }, 'Editar'),
            r.archived_at ? null : h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'sm', type: 'button', 'data-action': 'archive', onclick: (ev) => setArchived(r, true, ev.currentTarget) }, icon('archive', 16), 'Archivar'),
            h('button', { class: 'btn', 'data-variant': 'ghost', 'data-size': 'icon-sm', type: 'button', 'data-action': 'delete', 'aria-label': `Borrar rutina: ${r.name}`,
              onclick: async (ev) => {
                if (!confirm(`¿Borrar la rutina “${r.name}”? Los planes que ya la usan no cambian.`)) return;
                try { await busy(ev.currentTarget, () => remove('routines', r.id)); } catch (e) { toast(e.message, 'error'); return; }
                toast('Rutina borrada.'); load();
              } }, icon('trash', 16)))),
        desglose);
    }));
  }
  load();
}

// ---------- Editor ----------
async function openEditor() {
  document.getElementById('edit-view').hidden = false;
  const form = document.getElementById('rt-form'), stateEl = document.getElementById('rt-state'), volEl = document.getElementById('rt-volume');
  let routine = null;
  if (editId) {
    try { [routine] = await list('routines', { filter: `id = ${q(editId)}`, perPage: 1 }); } catch (e) { formError(form, e.message); }
    if (!routine) { document.getElementById('rt-title').textContent = 'No encontramos esa rutina'; form.hidden = true; return; }
  }
  document.getElementById('rt-title').textContent = routine ? routine.name : 'Nueva rutina';
  document.title = `${routine ? routine.name : 'Nueva rutina'} — AHT Fitness`;
  const library = await listAll('exercises', { filter: 'archived_at = ""' }).catch(() => []);
  let dirty = false;
  form.name.value = routine?.name || '';
  form.notes.value = routine?.notes || '';
  const setDirty = (v) => { dirty = v; stateEl.textContent = v ? 'Cambios sin guardar' : routine ? `Guardada ${shortDate(routine.updated)}` : 'Aún no se guarda'; };
  addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
  for (const el of [form.name, form.notes]) el.addEventListener('input', () => setDirty(true));
  const paintVolume = (lines) => volEl.replaceChildren(volumeBox(lines, { title: 'Volumen de la rutina', id: 'rt-volume-box' }));
  const ed = createLinesEditor({ prefix: 'rt', library, lines: routine?.items || [], label: 'Ejercicios de la rutina', onChange: (lines) => { setDirty(true); paintVolume(lines); } });
  document.getElementById('rt-editor').replaceChildren(ed.el);
  paintVolume(ed.lines());

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError(form, '');
    const lines = ed.lines();
    const body = { name: form.name.value.replace(/\s+/g, ' ').trim(), notes: form.notes.value.trim(), items: lines.map(cleanLine) };
    if (!body.name) { formError(form, 'Escribe un nombre para la rutina.'); form.name.focus(); return; }
    if (!body.items.length) { formError(form, 'Agrega al menos un ejercicio.'); ed.focusSearch(); return; }
    const bad = badSets(lines);
    if (bad >= 0) { formError(form, `${lines[bad].name}: las series van de 1 a ${MAX_SETS}.`); document.getElementById(`rt-${bad}-sets`)?.focus(); return; }
    try {
      const [taken] = await list('routines', { filter: `name = ${q(body.name)}${routine ? ` && id != ${q(routine.id)}` : ''}`, perPage: 1, fields: 'id' });
      if (taken) { formError(form, 'Ya tienes una rutina con ese nombre.'); form.name.focus(); return; }
      const saved = await busy(form.querySelector('[type=submit]'), () => routine ? update('routines', routine.id, body) : create('routines', { ...body, nutritionist: me.id }));
      setDirty(false);
      toast(routine ? 'Rutina guardada.' : `Rutina creada: ${saved.name}`);
      location.href = '/routines.html';
    } catch (err) { formError(form, err.message); }
  });
  document.getElementById('rt-cancel').addEventListener('click', () => {
    if (dirty && !confirm('¿Salir sin guardar los cambios?')) return;
    setDirty(false); location.href = '/routines.html';
  });
  setDirty(false);
  form.name.focus();
}
