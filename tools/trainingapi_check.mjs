// Planes de ejercicio s1, server side (spec "Feature: Planes de ejercicio"): the base library is read-only and shared, own exercises
// are private, video links are http(s) only, exercises are archived (never deleted), routines check every line, keep a snapshot
// of each exercise, are private to their nutritionist, and patients read none of it. The loader adds, updates and archives.
// Usage: node tools/trainingapi_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER)
import { createNutritionist, superuser } from './admin.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const [BASE, TOKENS, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const t = JSON.parse(readFileSync(TOKENS, 'utf8'));
const results = [];
const check = (n, ok, d = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${ok ? '' : `  -> ${d}`}`); };
const N = t.nutritionist.token, NID = t.nutritionist.record.id, A = t.ana.token;
const SU = await superuser(BASE, process.env.PB_CONTAINER || 'pb-check');
const NL = String.fromCharCode(10);
async function api(path, { method = 'GET', body, token = N } = {}) {
  const headers = token ? { Authorization: token } : {};
  if (body) headers['Content-Type'] = 'application/json';
  const r = await fetch(`${BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const raw = await r.text(); let json = null; try { json = JSON.parse(raw); } catch {}
  return { status: r.status, json, raw };
}
const enc = encodeURIComponent;
const load = (rows, apply = true) => {
  writeFileSync(`${OUT}/e.csv`, ['name,muscle_group,pattern,video_url', ...rows].join(NL) + NL);
  return spawnSync('python', ['tools/load_exercises.py', '--base', BASE, '--csv', `${OUT}/e.csv`, '--dataset', 'base', ...(apply ? ['--apply'] : [])],
    { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });
};

// L1 loader
const dry = load(['Press prueba,Pectoral,Empuje horizontal,https://www.youtube.com/watch?v=abc', 'Fondos prueba,pectoral,,', 'Curl prueba,Bíceps,,'], false);
const none = await api(`/api/collections/exercises/records?filter=${enc('dataset = "base"')}`);
check('L1 dry run: prints the summary and saves nothing', dry.status !== 0 && /3 exercises in the file: 3 new/.test(dry.stdout) && none.json.totalItems === 0, dry.stdout + dry.stderr);
const bad = load(['Mal prueba,Brazo,,', 'Mal2 prueba,Pectoral,,javascript:alert(1)'], true);
check('L1 a bad file (unknown group, a javascript: link) saves nothing and says which lines', bad.status !== 0 && /Line 2: unknown muscle group/.test(bad.stdout) && /Line 3: the video must start/.test(bad.stdout), bad.stdout);
const ok1 = load(['Press prueba,Pectoral,Empuje horizontal,https://www.youtube.com/watch?v=abc', 'Fondos prueba,pectoral,,', 'Curl prueba,Bíceps,,']);
const base = (await api(`/api/collections/exercises/records?perPage=50&filter=${enc('dataset = "base"')}`)).json.items;
const B = Object.fromEntries(base.map((x) => [x.name, x]));
check('L1 --apply: 3 base exercises, no owner, groups as keys ("Bíceps" → biceps)', ok1.status === 0 && base.length === 3 && base.every((x) => !x.nutritionist) && B['Curl prueba']?.muscle_group === 'biceps', ok1.stdout + ok1.stderr);

// E1 base is read-only and shared; own exercises are private
const edBase = await api(`/api/collections/exercises/records/${B['Press prueba'].id}`, { method: 'PATCH', body: { name: 'Cambiado' } });
const delBase = await api(`/api/collections/exercises/records/${B['Press prueba'].id}`, { method: 'DELETE' });
const fakeBase = await api('/api/collections/exercises/records', { method: 'POST', body: { name: 'Falsa base', muscle_group: 'pectoral' } });
const fakeDs = await api('/api/collections/exercises/records', { method: 'POST', body: { nutritionist: NID, name: 'Con dataset', muscle_group: 'pectoral', dataset: 'base' } });
check('E1 a nutritionist cannot edit, delete or add base exercises (also not by sending dataset)', edBase.status === 404 && delBase.status >= 400 && fakeBase.status >= 400 && fakeDs.status >= 400, JSON.stringify([edBase.status, delBase.status, fakeBase.status, fakeDs.status]));
const mine = await api('/api/collections/exercises/records', { method: 'POST', body: { nutritionist: NID, name: '  Sentadilla   búlgara prueba ', muscle_group: 'cuadriceps', video_url: 'https://youtu.be/x' } });
const js = await api('/api/collections/exercises/records', { method: 'POST', body: { nutritionist: NID, name: 'JS prueba', muscle_group: 'gluteo', video_url: 'javascript:alert(1)' } });
const dataUrl = await api('/api/collections/exercises/records', { method: 'POST', body: { nutritionist: NID, name: 'Data prueba', muscle_group: 'gluteo', video_url: 'data:text/html,hi' } });
check('E1 own exercise saved with a tidy name; javascript: and data: video links are refused', mine.status === 200 && mine.json.name === 'Sentadilla búlgara prueba' && js.status === 400 && /https/.test(js.raw) && dataUrl.status === 400, mine.raw.slice(0, 200));
await createNutritionist(BASE, { name: 'Otra', email: 'otra-tr@test.local', password: 'OtraTr123456' });
const O = (await api('/api/collections/nutritionists/auth-with-password', { method: 'POST', token: null, body: { identity: 'otra-tr@test.local', password: 'OtraTr123456' } })).json;
const otherList = (await api('/api/collections/exercises/records?perPage=50', { token: O.token })).json;
const otherView = await api(`/api/collections/exercises/records/${mine.json.id}`, { token: O.token });
check('E1 another nutritionist sees the base library but not my exercise', otherList.items.length === 3 && otherList.items.every((x) => !x.nutritionist) && otherView.status === 404, JSON.stringify(otherList.items.map((x) => x.name)));
const patList = await api('/api/collections/exercises/records', { token: A });
const patRt = await api('/api/collections/routines/records', { token: A });
const anon = await api('/api/collections/exercises/records', { token: null });
check('E1 a patient and a visitor read no exercises and no routines', patList.json?.items?.length === 0 && patRt.json?.items?.length === 0 && (anon.json?.items?.length ?? 0) === 0, JSON.stringify([patList.json?.totalItems, patRt.json?.totalItems, anon.status]));
const delMine = await api(`/api/collections/exercises/records/${mine.json.id}`, { method: 'DELETE' });
const arch = await api(`/api/collections/exercises/records/${mine.json.id}`, { method: 'PATCH', body: { archived_at: '2001-01-01 00:00:00.000Z' } });
check('E2 my exercise cannot be deleted, only archived; the archive time is the server\'s (not 2001)', delMine.status >= 400 && arch.status === 200 && arch.json.archived_at.startsWith(String(new Date().getUTCFullYear())), JSON.stringify([delMine.status, arch.json?.archived_at]));
await api(`/api/collections/exercises/records/${mine.json.id}`, { method: 'PATCH', body: { archived_at: '' } });

// R1 routines
const L = (ex, more = {}) => ({ exercise: ex, sets: 4, reps: '8–12', rer: [2, 2], rest: '90 s', note: '', ...more });
const mk = (body, token = N, owner = NID) => api('/api/collections/routines/records', { method: 'POST', token, body: { nutritionist: owner, name: 'Empujes', ...body } });
const r1 = await mk({ items: [L(B['Press prueba'].id), L(B['Fondos prueba'].id, { sets: 3, rer: [3, 2], name: 'Inventado', group: 'aductor', video: 'javascript:x' }), L(mine.json.id, { sets: 2, rer: null })] });
const it = r1.json?.items || [];
check('R1 a routine saves with a snapshot from the library (name, group, video), ignoring what the screen sent; RER [3,2] → [2,3]',
  r1.status === 200 && it[0].name === 'Press prueba' && it[0].group === 'pectoral' && it[0].video === 'https://www.youtube.com/watch?v=abc'
  && it[1].name === 'Fondos prueba' && it[1].group === 'pectoral' && it[1].video === '' && it[1].rer.join() === '2,3' && it[2].rer === null, r1.raw.slice(0, 400));
const bads = {
  'no exercises': await mk({ name: 'Vacía', items: [] }),
  '0 sets': await mk({ name: 'Cero', items: [L(B['Press prueba'].id, { sets: 0 })] }),
  '21 sets': await mk({ name: 'Muchas', items: [L(B['Press prueba'].id, { sets: 21 })] }),
  'RER 7': await mk({ name: 'Rer', items: [L(B['Press prueba'].id, { rer: [7, 7] })] }),
  'a made-up exercise': await mk({ name: 'Inventada', items: [L('zzzzzzzzzzzzzzz')] }),
  '61 exercises': await mk({ name: 'Larga', items: Array.from({ length: 61 }, () => L(B['Press prueba'].id)) }),
  'reps of 21 characters': await mk({ name: 'Reps', items: [L(B['Press prueba'].id, { reps: 'x'.repeat(21) })] }),
  'a repeated name': await mk({ items: [L(B['Press prueba'].id)] }),
};
check('R1 refused: no exercises, 0 or 21 sets, RER 7, a made-up exercise, 61 exercises, long reps, a repeated name',
  Object.values(bads).every((r) => r.status === 400), JSON.stringify(Object.fromEntries(Object.entries(bads).map(([k, r]) => [k, r.status]))));
const theirs = await mk({ name: 'Ajena', items: [L(mine.json.id)] }, O.token, O.record.id);
check('R2 another nutritionist cannot use my exercise in her routine', theirs.status === 400 && /no existe/.test(theirs.raw), theirs.raw.slice(0, 160));
const oList = (await api('/api/collections/routines/records', { token: O.token })).json;
const oEdit = await api(`/api/collections/routines/records/${r1.json.id}`, { method: 'PATCH', token: O.token, body: { name: 'Robada' } });
const oDel = await api(`/api/collections/routines/records/${r1.json.id}`, { method: 'DELETE', token: O.token });
check('R2 another nutritionist cannot list, edit or delete my routine', oList.items.length === 0 && oEdit.status === 404 && oDel.status === 404, JSON.stringify([oList.items.length, oEdit.status, oDel.status]));
// rename the library item, archive it: the routine keeps working and refreshes on save
await api(`/api/collections/exercises/records/${mine.json.id}`, { method: 'PATCH', body: { name: 'Sentadilla búlgara nueva', archived_at: '2001-01-01 00:00:00.000Z' } });
const re = await api(`/api/collections/routines/records/${r1.json.id}`, { method: 'PATCH', body: { items: r1.json.items } });
check('R3 an archived exercise stays usable in the routine and its new name is taken on save', re.status === 200 && re.json.items[2].name === 'Sentadilla búlgara nueva', re.raw.slice(0, 200));

// L2 the loader updates and archives (never deletes)
const ok2 = load(['Press prueba,Pectoral,Empuje horizontal,https://www.youtube.com/watch?v=new', 'Curl prueba,Bíceps,,', 'Remo prueba,Espalda,Tracción horizontal,']);
const after = Object.fromEntries((await api(`/api/collections/exercises/records?perPage=50&filter=${enc('dataset = "base"')}`)).json.items.map((x) => [x.name, x]));
const rt = (await api(`/api/collections/routines/records/${r1.json.id}`)).json;
check('L2 reloading: 1 new, the video updated, the missing one archived (not deleted); routines still show it',
  /1 new, 2 updated, 1 archived/.test(ok2.stdout) && after['Remo prueba'] && after['Press prueba'].video_url.endsWith('new') && !!after['Fondos prueba']?.archived_at && rt.items[1].name === 'Fondos prueba', ok2.stdout + ok2.stderr);

// N1 one way to write accents: a decomposed "o + ´" (as in the client's sheet) is stored as "ó", and a reload matches it
const NFD = 'Elevación prueba';
const ld3 = load(['Press prueba,Pectoral,Empuje horizontal,https://www.youtube.com/watch?v=new', 'Curl prueba,Bíceps,,', 'Remo prueba,Espalda,Tracción horizontal,', `${NFD},Deltoides medio,,`]);
const n1 = (await api(`/api/collections/exercises/records?perPage=50&filter=${enc('dataset = "base"')}`)).json.items.filter((x) => x.name.normalize('NFC') === 'Elevación prueba');
const ld4 = load(['Press prueba,Pectoral,Empuje horizontal,https://www.youtube.com/watch?v=new', 'Curl prueba,Bíceps,,', 'Remo prueba,Espalda,Tracción horizontal,', 'Elevación prueba,Deltoides medio,,']);
const own = await api('/api/collections/exercises/records', { method: 'POST', body: { nutritionist: NID, name: 'Rotación mía', muscle_group: 'otro' } });
check('N1 decomposed accents are stored composed (loader and server), and reloading matches them (no duplicate)',
  ld3.status === 0 && n1.length === 1 && n1[0].name === 'Elevación prueba' && /0 new, 4 updated/.test(ld4.stdout) && own.json?.name === 'Rotación mía', JSON.stringify([n1.map((x) => [...x.name].length), ld4.stdout, own.json?.name]));

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
process.exit(ok === results.length ? 0 : 1);
