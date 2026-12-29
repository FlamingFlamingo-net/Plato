// Planes de ejercicio s3 on screen (spec "Feature: Planes de ejercicio"): the patient taps "Lo hice" (comment + minutes, which count
// for her activity goal), edits it; the nutritionist sees the card on Inicio (Actividades) and the patient page, replies ★ + text; the
// patient sees the reply and can no longer edit; phones fit.
// Usage: node tools/traininglog_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER)
import { launch } from './cdp.mjs';
import { superuser } from './admin.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const [BASE, TOKENS, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const t = JSON.parse(readFileSync(TOKENS, 'utf8'));
const results = [];
const check = (n, ok, d = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${ok ? '' : `  -> ${d}`}`); };
const step = async (name, fn) => { try { await fn(); } catch (e) { check(name, false, e.message.split('\n')[0]); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const N = t.nutritionist.token, NID = t.nutritionist.record.id, A = t.ana.token, anaId = t.ana_id;
const NL = String.fromCharCode(10);
const SU = await superuser(BASE, process.env.PB_CONTAINER || 'pb-check');
const api = async (path, { method = 'GET', body } = {}) => {
  const r = await fetch(`${BASE}${path}`, { method, headers: { Authorization: N, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return r.json().catch(() => null);
};
writeFileSync(`${OUT}/e.csv`, ['name,muscle_group,pattern,video_url', 'Press ui,Pectoral,,', 'Remo ui,Espalda,,'].join(NL) + NL);
spawnSync('python', ['tools/load_exercises.py', '--base', BASE, '--csv', `${OUT}/e.csv`, '--apply'], { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });
const ex = Object.fromEntries((await api('/api/collections/exercises/records?perPage=50')).items.map((x) => [x.name, x]));
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const start = new Date(); start.setDate(start.getDate() - 14);
const day = { title: 'Empujes', items: [{ exercise: ex['Press ui'].id, sets: 4, reps: '8', rer: [2, 2] }, { exercise: ex['Remo ui'].id, sets: 3, reps: '10', rer: null }] };
const plan = await api('/api/collections/training_plans/records', { method: 'POST', body: { nutritionist: NID, patient: anaId, start_date: ymd(start), weeks: [Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((d) => [String(d), day]))] } });
check('setup: Ana trains every day (Empujes)', !!plan?.id);

const browser = await launch({ port: 9386, profileDir: `${OUT}/chrome-profile` });
async function open(path, w = 1366, hh = 900, mobile = false, who = 'n') {
  const p = await browser.newPage({ width: w, height: hh, mobile });
  await p.goto(`${BASE}/manifest.webmanifest`);
  const auth = who === 'n' ? { token: N, record: t.nutritionist.record, collection: 'nutritionists' } : { token: A, record: t.ana.record, collection: 'patients' };
  await p.eval(`localStorage.setItem('plato.auth', ${JSON.stringify(JSON.stringify(auth))})`);
  await p.goto(`${BASE}${path}`);
  return p;
}
const actToday = (p) => p.eval(`document.querySelector('#week-rows [data-kind="act"] .plato-week-line')?.textContent || ''`);

await step('P1', async () => {
  const p = await open('/today.html', 390, 844, true, 'a');
  await p.waitFor(`!!document.getElementById('tr-done')`, 15000);
  await p.waitFor(`!!document.querySelector('#week-rows [data-kind="act"]')`, 15000);
  const before = await actToday(p);
  await p.click('#tr-done');
  await p.waitFor(`!!document.getElementById('tr-comment')`);
  await p.fill('#tr-comment', 'Me costó el remo');
  await p.fill('#tr-minutes', '40');
  await p.click('#tr-save');
  await p.waitFor(`/Lo hiciste/.test(document.getElementById('tr-done-box').textContent)`, 10000);
  await sleep(800);
  const box = await p.eval(`document.getElementById('tr-done-box').textContent`);
  const after = await actToday(p);
  check('P1 "Lo hice" with a comment and 40 min → "Lo hiciste · 40 min" and the comment', /Lo hiciste · 40 min/.test(box) && /Me costó el remo/.test(box), box);
  check('P1 the 40 minutes count for "Tu semana" → Actividad (Hoy: 40 …)', /^Hoy: 0/.test(before) && /^Hoy: 40/.test(after), JSON.stringify({ before, after }));
  await p.click('#tr-edit');
  await p.fill('#tr-minutes', '45');
  await p.click('#tr-save');
  await p.waitFor(`/45 min/.test(document.getElementById('tr-done-box').textContent)`, 10000);
  check('P1 "Editar" changes it to 45 min (one record, not two)', (await api(`/api/collections/training_logs/records?filter=${encodeURIComponent(`patient = "${anaId}"`)}`)).items.length === 1);
  await p.eval(`document.getElementById('tr-today').scrollIntoView({ block: 'start' })`); await sleep(200);
  await p.screenshot(`${OUT}/done-390.png`, { full: false });
});

await step('N1', async () => {
  const p = await open('/home.html?tab=activity');
  await p.waitFor(`[...document.querySelectorAll('#cards .plato-log-card')].some((c) => /Entrenamiento: Empujes/.test(c.textContent))`, 20000);
  const card = `[...document.querySelectorAll('#cards .plato-log-card')].find((c) => /Entrenamiento: Empujes/.test(c.textContent))`;
  const txt = await p.eval(`${card}.textContent`);
  check('N1 Inicio → Actividades shows "Entrenamiento: Empujes · lo hizo 2 ejercicios · 45 min" with her comment, and the Actividades tab counts it as new (the walk from the seed + this = 2 sin ver)',
    /lo hizo/.test(txt) && /2 ejercicios · 45 min/.test(txt) && /Me costó el remo/.test(txt) && /, 2 sin ver/.test(await p.eval(`document.getElementById('tab-activity').getAttribute('aria-label')`)), txt.slice(0, 200) + ' | ' + await p.eval(`document.getElementById('tab-activity').getAttribute('aria-label')`));
  await p.eval(`${card}.querySelector('[aria-label^="Dar retroalimentación"]').click()`);
  await p.waitFor(`document.getElementById('fb-dialog')?.open`);
  check('N1 the reply dialog offers stars, like meal photos', await p.eval(`!document.getElementById('fb-stars').hidden`));
  await p.eval(`document.querySelector('#fb-stars input[value="3"]').click()`);
  await p.fill('#fb-text', '¡Excelente constancia!');
  await p.click('#fb-save');
  await p.waitFor(`!document.getElementById('fb-dialog')?.open`, 10000);
  await p.waitFor(`/Excelente constancia/.test(${card}.textContent)`, 10000);
  check('N1 the reply shows on the card (★★★ ¡Excelente!)', /¡Excelente!/.test(await p.eval(`${card}.textContent`)));
  await p.screenshot(`${OUT}/home-1366.png`, { full: false });
  const q = await open(`/patient.html?id=${anaId}&tab=log`);
  await q.waitFor(`!!document.querySelector('[data-training]')`, 20000);
  check('N2 the patient page (Registros) shows the training card with the reply and "Editar retroalimentación"',
    await q.eval(`(() => { const c = document.querySelector('[data-training]'); return /Entrenamiento: Empujes/.test(c.textContent) && /Excelente constancia/.test(c.textContent) && !!c.querySelector('[aria-label^="Editar retroalimentación"]'); })()`));
});

await step('P2', async () => {
  const p = await open('/today.html', 390, 844, true, 'a');
  await p.waitFor(`/Excelente constancia/.test(document.getElementById('tr-done-box')?.textContent || '')`, 15000);
  check('P2 the patient sees the reply on today\'s training and can no longer edit or remove it', await p.eval(`!document.getElementById('tr-edit') && !document.getElementById('tr-undo') && /Tu nutrióloga/.test(document.getElementById('tr-done-box').textContent)`));
  for (const w of [320, 390]) {
    const q = await open('/today.html', w, 760, true, 'a');
    await q.waitFor(`!!document.getElementById('tr-done-box')?.textContent`, 15000);
    check(`W ${w}px: the training card with the reply fits`, await q.eval(`document.documentElement.scrollWidth <= innerWidth && ![...document.querySelectorAll('#tr-today *')].some((e) => e.getBoundingClientRect().right > ${w} + 0.5)`));
  }
  await p.eval(`document.getElementById('tr-today').scrollIntoView({ block: 'start' })`); await sleep(200);
  await p.screenshot(`${OUT}/reply-390.png`, { full: false });
});

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
await browser.close(); process.exit(ok === results.length ? 0 : 1);
