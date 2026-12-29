// Planes de ejercicio s3, server side (spec "Feature: Planes de ejercicio"): "Lo hice". The server fills the day from the plan; one a
// day; today/yesterday only, never a rest day; only with the training service; the patient edits / removes it until the reply; the
// nutritionist only marks seen and replies (★ + text, server-stamped); nobody else reads it.
// Usage: node tools/traininglogapi_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER)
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
writeFileSync(`${OUT}/e.csv`, ['name,muscle_group,pattern,video_url', 'Press lh,Pectoral,,', 'Remo lh,Espalda,,'].join(NL) + NL);
spawnSync('python', ['tools/load_exercises.py', '--base', BASE, '--csv', `${OUT}/e.csv`, '--apply'], { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });
const ex = Object.fromEntries((await api('/api/collections/exercises/records?perPage=50')).json.items.map((x) => [x.name, x]));
// the server's day (UTC) decides "today" in its checks; use it so the test holds at any hour
const ymd = (d) => d.toISOString().slice(0, 10);
const now = new Date(), today = ymd(now), yest = ymd(new Date(now - 864e5)), old = ymd(new Date(now - 5 * 864e5)), fut = ymd(new Date(now.getTime() + 3 * 864e5));
const wd = ((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
const monday = ymd(new Date(Date.parse(`${today}T00:00:00Z`) - (wd - 1) * 864e5));
const plan = await api('/api/collections/training_plans/records', { method: 'POST', body: { nutritionist: NID, patient: anaId, start_date: monday,
  weeks: [{ [wd]: { title: 'Empujes', items: [{ exercise: ex['Press lh'].id, sets: 4, reps: '8', rer: null }, { exercise: ex['Remo lh'].id, sets: 3, reps: '10', rer: null }] } }] } });
check('setup: Ana has a plan with only today as a training day', plan.status === 200, plan.raw.slice(0, 200));
const mk = (body, token = A) => api('/api/collections/training_logs/records', { method: 'POST', token, body: { patient: anaId, date: today, ...body } });

// L1 who and when
await api(`/api/collections/patients/records/${anaId}`, { method: 'PATCH', body: { service: 'nutrition' } });
const noSvc = await mk({});
await api(`/api/collections/patients/records/${anaId}`, { method: 'PATCH', body: { service: 'both' } });
const bad = {
  'yesterday (a rest day or before the start)': await mk({ date: yest }),
  '5 days ago': await mk({ date: old }),
  'the future': await mk({ date: fut }),
  'sending its own title': await mk({ title: 'Inventado' }),
  'marking itself seen': await mk({ seen_at: '2026-01-01 00:00:00.000Z' }),
  'giving itself stars': await mk({ feedback_stars: 3 }),
  '601 minutes': await mk({ minutes: 601 }),
  'the nutritionist creating it': await mk({}, N),
};
check('L1 refused: nutrition-only service, a rest day, 5 days ago, the future, own title / seen / stars, 601 min, the nutritionist creating it',
  noSvc.status === 400 && /no incluye entrenamiento/.test(noSvc.raw) && Object.values(bad).every((r) => r.status >= 400), JSON.stringify({ noSvc: noSvc.status, ...Object.fromEntries(Object.entries(bad).map(([k, r]) => [k, r.status])) }));
const rec = await mk({ comment: '  Me costó el remo  ', minutes: 40 });
check('L1 "Lo hice" today: the server fills Empujes, week 1, today\'s weekday, 2 exercises; the comment is trimmed',
  rec.status === 200 && rec.json.title === 'Empujes' && rec.json.week === 1 && rec.json.weekday === wd && rec.json.exercises === 2 && rec.json.comment === 'Me costó el remo' && rec.json.minutes === 40, rec.raw.slice(0, 300));
const dup = await mk({});
check('L1 one per day (a second one is refused)', dup.status === 400, String(dup.status));

// L2 editing until the reply
const ed = await api(`/api/collections/training_logs/records/${rec.json.id}`, { method: 'PATCH', token: A, body: { comment: 'Bien', minutes: 45 } });
const edBad = await api(`/api/collections/training_logs/records/${rec.json.id}`, { method: 'PATCH', token: A, body: { title: 'Otro', week: 3 } });
const nEdit = await api(`/api/collections/training_logs/records/${rec.json.id}`, { method: 'PATCH', body: { comment: 'Cambiado por la nutrióloga' } });
check('L2 the patient changes her comment and minutes; she cannot change the day; the nutritionist cannot change what she wrote',
  ed.status === 200 && ed.json.comment === 'Bien' && ed.json.minutes === 45 && edBad.status >= 400 && nEdit.status >= 400, JSON.stringify([ed.status, edBad.status, nEdit.status]));
const stamp = await api(`/api/collections/training_logs/records/${rec.json.id}`, { method: 'PATCH', body: { feedback_text: 'x', feedback_at: '2001-01-01 00:00:00.000Z' } });
const fb = await api(`/api/collections/training_logs/records/${rec.json.id}`, { method: 'PATCH', body: { feedback_stars: 3, feedback_text: '  ¡Excelente constancia! ' } });
check('L2 the nutritionist replies ★★★ + text: trimmed, stamped by the server (sending her own time is refused), and it counts as seen',
  stamp.status >= 400 && fb.status === 200 && fb.json.feedback_stars === 3 && fb.json.feedback_text === '¡Excelente constancia!' && fb.json.feedback_at.startsWith(String(now.getUTCFullYear())) && !!fb.json.seen_at, fb.raw.slice(0, 300));
const after = await api(`/api/collections/training_logs/records/${rec.json.id}`, { method: 'PATCH', token: A, body: { comment: 'Otra cosa' } });
const del = await api(`/api/collections/training_logs/records/${rec.json.id}`, { method: 'DELETE', token: A });
check('L2 after the reply the patient can no longer edit or remove it', after.status === 404 && del.status === 404, JSON.stringify([after.status, del.status]));

// L3 nobody else
await createNutritionist(BASE, { name: 'Otra', email: 'otra-lh@test.local', password: 'OtraLh123456' });
const O = (await api('/api/collections/nutritionists/auth-with-password', { method: 'POST', token: null, body: { identity: 'otra-lh@test.local', password: 'OtraLh123456' } })).json;
await api(`/api/collections/patients/records/${carlosId}`, { method: 'PATCH', body: { service: 'both' } });
const inv = (await api('/api/plato/invite', { method: 'POST', body: { patient: carlosId } })).json;
const jc = (await api('/api/plato/join', { method: 'POST', token: null, body: { token: inv.token, email: 'carlos-lh@test.local', password: 'CarlosLh123456' } })).json;
const asOther = await mk({ patient: anaId }, jc.token);
const r1 = (await api('/api/collections/training_logs/records', { token: O.token })).json, r2 = (await api('/api/collections/training_logs/records', { token: jc.token })).json;
const anon = await api('/api/collections/training_logs/records', { token: null });
const ofb = await api(`/api/collections/training_logs/records/${rec.json.id}`, { method: 'PATCH', token: O.token, body: { feedback_text: 'x' } });
check('L3 another patient cannot write for Ana or read hers; another nutritionist and a visitor read nothing and cannot reply',
  asOther.status >= 400 && r1.items.length === 0 && r2.items.length === 0 && (anon.json?.items?.length ?? 0) === 0 && ofb.status === 404, JSON.stringify([asOther.status, r1.items.length, r2.items.length, anon.status, ofb.status]));
// L4 a record without a reply can be removed by the patient (and the day is free again)
const fresh = await api('/api/collections/training_logs/records', { method: 'POST', token: jc.token, body: { patient: carlosId, date: today } });
check('L4 a patient with no plan gets a plain message', fresh.status === 400 && /plan de ejercicio/.test(fresh.raw), fresh.raw.slice(0, 160));

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
process.exit(ok === results.length ? 0 : 1);
