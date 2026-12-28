// Planes de ejercicio s2, server side (spec "Feature: Planes de ejercicio"): the patient's plan. One plan per patient, only when the
// service includes training; weeks 1–12, days 1–7, lines checked + snapshotted like routines; the patient reads only her own,
// another patient / nutritionist reads nothing; a closed account is read-only; deleting the patient deletes the plan.
// Usage: node tools/trainingplanapi_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER)
import { createNutritionist, superuser } from './admin.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const [BASE, TOKENS, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const t = JSON.parse(readFileSync(TOKENS, 'utf8'));
const results = [];
const check = (n, ok, d = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${ok ? '' : `  -> ${d}`}`); };
const N = t.nutritionist.token, NID = t.nutritionist.record.id, A = t.ana.token, anaId = t.ana_id, carlosId = t.carlos_id;
const SU = await superuser(BASE, process.env.PB_CONTAINER || 'pb-check');
const NL = String.fromCharCode(10);
async function api(path, { method = 'GET', body, token = N } = {}) {
  const headers = token ? { Authorization: token } : {};
  if (body) headers['Content-Type'] = 'application/json';
  const r = await fetch(`${BASE}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const raw = await r.text(); let json = null; try { json = JSON.parse(raw); } catch {}
  return { status: r.status, json, raw };
}
writeFileSync(`${OUT}/e.csv`, ['name,muscle_group,pattern,video_url', 'Press plan,Pectoral,,https://youtu.be/p', 'Sentadilla plan,Cuádriceps,,'].join(NL) + NL);
const ld = spawnSync('python', ['tools/load_exercises.py', '--base', BASE, '--csv', `${OUT}/e.csv`, '--apply'], { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });
const ex = Object.fromEntries((await api('/api/collections/exercises/records?perPage=50')).json.items.map((x) => [x.name, x]));
check('setup: 2 base exercises', ld.status === 0 && ex['Press plan'] && ex['Sentadilla plan'], ld.stdout + ld.stderr);
const L = (e, more = {}) => ({ exercise: e.id, sets: 4, reps: '8–12', rer: [2, 2], rest: '90 s', note: '', ...more });
const mk = (body, token = N) => api('/api/collections/training_plans/records', { method: 'POST', token, body: { nutritionist: NID, patient: anaId, start_date: '2026-01-05', ...body } });

// P1 validation
const bad = {
  'no weeks': await mk({ weeks: [] }),
  '13 weeks': await mk({ weeks: Array.from({ length: 13 }, () => ({ 1: { title: 'x', items: [] } })) }),
  'day 8': await mk({ weeks: [{ 8: { title: 'x', items: [] } }] }),
  'no start date': await mk({ start_date: '', weeks: [{ 1: { title: 'x', items: [] } }] }),
  'a made-up exercise': await mk({ weeks: [{ 1: { title: 'x', items: [{ exercise: 'zzzzzzzzzzzzzzz', sets: 3 }] } }] }),
  '0 sets': await mk({ weeks: [{ 1: { title: 'x', items: [L(ex['Press plan'], { sets: 0 })] } }] }),
  'title of 61': await mk({ weeks: [{ 1: { title: 'x'.repeat(61), items: [] } }] }),
  'a nutrition-only patient (Carlos)': await mk({ patient: carlosId, weeks: [{ 1: { title: 'x', items: [] } }] }),
};
check('P1 refused: no weeks, 13 weeks, day 8, no start date, a made-up exercise, 0 sets, a long day name, a nutrition-only patient',
  Object.values(bad).every((r) => r.status === 400), JSON.stringify(Object.fromEntries(Object.entries(bad).map(([k, r]) => [k, r.status]))));
check('P1 the nutrition-only message says how to turn training on', /servicio de entrenamiento/.test(bad['a nutrition-only patient (Carlos)'].raw), bad['a nutrition-only patient (Carlos)'].raw.slice(0, 160));
const p1 = await mk({ notes: '  Calienta 10 min ', weeks: [
  { 1: { title: 'Empujes', items: [L(ex['Press plan'], { name: 'Falso', video: 'javascript:x' })] }, 3: { title: 'Pierna', items: [L(ex['Sentadilla plan'], { sets: 5 })] }, 5: { title: '', items: [] }, 6: { title: 'Cardio 30 min', items: [] } },
  { 1: { title: 'Empujes', items: [L(ex['Press plan'], { sets: 5, rer: [1, 2] })] } }] });
const w = p1.json?.weeks || [];
check('P1 saved: snapshot from the library (not what was sent), an empty day dropped (= rest), a text-only day kept, notes trimmed',
  p1.status === 200 && w[0]['1'].items[0].name === 'Press plan' && w[0]['1'].items[0].video === 'https://youtu.be/p' && !('5' in w[0]) && w[0]['6'].title === 'Cardio 30 min' && w[0]['6'].items.length === 0
  && w[1]['1'].items[0].sets === 5 && p1.json.notes === 'Calienta 10 min' && p1.json.start_date === '2026-01-05', p1.raw.slice(0, 300));
const dup = await mk({ weeks: [{ 1: { title: 'x', items: [] } }] });
check('P1 one plan per patient (a second one is refused)', dup.status === 400, dup.raw.slice(0, 120));

// P2 who reads it
const pat = await api(`/api/collections/training_plans/records?filter=${encodeURIComponent(`patient = "${anaId}"`)}`, { token: A });
const patEdit = await api(`/api/collections/training_plans/records/${p1.json.id}`, { method: 'PATCH', token: A, body: { notes: 'yo' } });
const patNew = await api('/api/collections/training_plans/records', { method: 'POST', token: A, body: { nutritionist: NID, patient: anaId, start_date: '2026-01-05', weeks: [{}] } });
check('P2 Ana reads her own plan and cannot change or create one', pat.json?.items?.length === 1 && patEdit.status === 404 && patNew.status >= 400, JSON.stringify([pat.json?.items?.length, patEdit.status, patNew.status]));
// a second patient with an app
await api(`/api/collections/patients/records/${carlosId}`, { method: 'PATCH', body: { service: 'both' } });
const inv = (await api('/api/plato/invite', { method: 'POST', body: { patient: carlosId } })).json;
const jc = (await api('/api/plato/join', { method: 'POST', token: null, body: { token: inv.token, email: 'carlos-tp@test.local', password: 'CarlosTp123456' } })).json;
const otherPat = await api('/api/collections/training_plans/records', { token: jc.token });
const otherPatView = await api(`/api/collections/training_plans/records/${p1.json.id}`, { token: jc.token });
await createNutritionist(BASE, { name: 'Otra', email: 'otra-tp@test.local', password: 'OtraTp123456' });
const O = (await api('/api/collections/nutritionists/auth-with-password', { method: 'POST', token: null, body: { identity: 'otra-tp@test.local', password: 'OtraTp123456' } })).json;
const otherN = await api('/api/collections/training_plans/records', { token: O.token });
const otherNEdit = await api(`/api/collections/training_plans/records/${p1.json.id}`, { method: 'PATCH', token: O.token, body: { notes: 'x' } });
const anon = await api('/api/collections/training_plans/records', { token: null });
check('P2 another patient, another nutritionist and a visitor read nothing; the other nutritionist cannot edit',
  otherPat.json?.items?.length === 0 && otherPatView.status === 404 && otherN.json?.items?.length === 0 && otherNEdit.status === 404 && (anon.json?.items?.length ?? 0) === 0,
  JSON.stringify([otherPat.json?.items?.length, otherPatView.status, otherN.json?.items?.length, otherNEdit.status, anon.status]));
const move = await api(`/api/collections/training_plans/records/${p1.json.id}`, { method: 'PATCH', body: { patient: carlosId } });
check('P2 a plan cannot be moved to another patient', move.status >= 400, String(move.status));

// P3 a closed account is read-only; deleting the patient deletes the plan
const cp = await mk({ patient: carlosId, weeks: [{ 2: { title: 'Pierna', items: [L(ex['Sentadilla plan'])] } }] });
await api(`/api/plato/patients/${carlosId}/close`, { method: 'POST', body: {} });
const closedEdit = await api(`/api/collections/training_plans/records/${cp.json.id}`, { method: 'PATCH', body: { notes: 'x' } });
const closedRead = await api(`/api/collections/training_plans/records/${cp.json.id}`);
check('P3 after closing the account the nutritionist can read the plan but not change it', cp.status === 200 && closedEdit.status === 404 && closedRead.status === 200, JSON.stringify([cp.status, closedEdit.status, closedRead.status]));
const del = await api(`/api/collections/patients/records/${carlosId}`, { method: 'DELETE' });
const gone = await fetch(`${BASE}/api/collections/training_plans/records/${cp.json.id}`, { headers: { Authorization: SU } });
check('P3 deleting the (closed) patient deletes the plan too', del.status === 204 && gone.status === 404, JSON.stringify([del.status, gone.status]));

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
process.exit(ok === results.length ? 0 : 1);
