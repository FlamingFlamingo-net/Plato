// Planes de ejercicio s2 on screen (spec "Feature: Planes de ejercicio"): the patient page's Entrenamiento tab (only with training),
// "Usar rutina" into chosen days, "Agregar semana" copies, Volumen por semana, saved = server; the patient's Hoy shows today's
// day of the right week (with video and RER meaning), a plan that has not started, nothing for nutrition-only; export; phones fit.
// Usage: node tools/trainingplan_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER)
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
const N = t.nutritionist.token, NID = t.nutritionist.record.id, A = t.ana.token, anaId = t.ana_id, carlosId = t.carlos_id;
const NL = String.fromCharCode(10);
const SU = await superuser(BASE, process.env.PB_CONTAINER || 'pb-check');
const api = async (path, { method = 'GET', body } = {}) => {
  const r = await fetch(`${BASE}${path}`, { method, headers: { Authorization: N, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return r.json().catch(() => null);
};
writeFileSync(`${OUT}/e.csv`, ['name,muscle_group,pattern,video_url', 'Press tp,Pectoral,,https://youtu.be/p', 'Sentadilla tp,Cuádriceps,,https://youtu.be/s'].join(NL) + NL);
spawnSync('python', ['tools/load_exercises.py', '--base', BASE, '--csv', `${OUT}/e.csv`, '--apply'], { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });
const ex = Object.fromEntries((await api('/api/collections/exercises/records?perPage=50')).items.map((x) => [x.name, x]));
const mkR = (name, e, sets, rer) => api('/api/collections/routines/records', { method: 'POST', body: { nutritionist: NID, name, items: [{ exercise: e.id, sets, reps: '8–12', rer, rest: '90 s', note: '' }] } });
const R1 = await mkR('Empujes tp', ex['Press tp'], 4, [2, 2]), R2 = await mkR('Pierna tp', ex['Sentadilla tp'], 3, [1, 2]);
check('setup: 2 exercises and 2 routines', !!R1?.id && !!R2?.id);
// dates: start on the Monday one week before this week, so today is in week 2
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const now = new Date(); const wd = ((now.getDay() + 6) % 7) + 1;
const startD = new Date(now); startD.setDate(now.getDate() - (wd - 1) - 7);
const START = ymd(startD);
const DAYN = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const browser = await launch({ port: 9385, profileDir: `${OUT}/chrome-profile` });
async function open(path, w = 1366, hh = 900, mobile = false, who = 'n') {
  const p = await browser.newPage({ width: w, height: hh, mobile });
  await p.goto(`${BASE}/manifest.webmanifest`);
  const auth = who === 'n' ? { token: N, record: t.nutritionist.record, collection: 'nutritionists' } : { token: A, record: t.ana.record, collection: 'patients' };
  await p.eval(`localStorage.setItem('plato.auth', ${JSON.stringify(JSON.stringify(auth))})`);
  await p.goto(`${BASE}${path}`);
  return p;
}
const setVal = (p, sel, v) => p.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); })()`);

await step('S1', async () => {
  const c = await open(`/patient.html?id=${carlosId}&tab=training`);
  await c.waitFor(`!!document.getElementById('t-overview')?.getAttribute('aria-selected')`, 20000);
  check('S1 a nutrition-only patient has no Entrenamiento tab (and ?tab=training opens Resumen)', await c.eval(`document.getElementById('t-training').hidden && document.getElementById('t-overview').getAttribute('aria-selected') === 'true'`));
});

await step('T1', async () => {
  const p = await open(`/patient.html?id=${anaId}`);
  await p.waitFor(`!!document.getElementById('t-training') && !document.getElementById('t-training').hidden`, 20000);
  await p.click('#t-training');
  await p.waitFor(`!!document.getElementById('tp-save')`, 15000);
  await setVal(p, '#tp-start', START);
  // week 1: Empujes Mon–Sat (Sunday stays rest)
  await p.click('#tp-use');
  await p.waitFor(`document.getElementById('tp-use-dialog')?.open`);
  await p.eval(`(() => { const r = [...document.querySelectorAll('#tp-use-dialog input[name=tp-routine]')].find((i) => i.closest('label').textContent.includes('Empujes tp')); r.checked = true; })()`);
  for (let d = 1; d <= 6; d++) if (await p.eval(`document.querySelector('#tp-use-dialog [data-use-day="${d}"]').getAttribute('aria-pressed') !== 'true'`)) await p.click(`#tp-use-dialog [data-use-day="${d}"]`);
  if (await p.eval(`document.querySelector('#tp-use-dialog [data-use-day="7"]').getAttribute('aria-pressed') === 'true'`)) await p.click('#tp-use-dialog [data-use-day="7"]');
  await p.click('#tp-use-go');
  await sleep(200);
  const chips = await p.eval(`[...document.querySelectorAll('.plato-tp-day small')].map((s) => s.textContent)`);
  check('T1 "Usar rutina" copies Empujes into Lun–Sáb; Domingo says Descanso', chips.slice(0, 6).every((x) => x === 'Empujes tp') && chips[6] === 'Descanso', JSON.stringify(chips));
  // week 2 = copy; today becomes Pierna
  await p.click('#tp-add-week');
  await sleep(150);
  check('T2 "Agregar semana" adds Semana 2 as a copy of Semana 1', await p.eval(`document.querySelectorAll('[data-week]').length === 2 && document.querySelector('[data-week="2"]').getAttribute('aria-pressed') === 'true' && document.querySelector('.plato-tp-day small').textContent === 'Empujes tp'`));
  await p.click(`.plato-tp-day[data-day="${wd}"]`);
  await p.click('#tp-use');
  await p.waitFor(`document.getElementById('tp-use-dialog')?.open`);
  await p.eval(`(() => { const r = [...document.querySelectorAll('#tp-use-dialog input[name=tp-routine]')].find((i) => i.closest('label').textContent.includes('Pierna tp')); r.checked = true; })()`);
  await p.click('#tp-use-go');
  await sleep(200);
  const vol = await p.eval(`Object.fromEntries([...document.querySelectorAll('#tp-volume-box tbody tr')].map((tr) => [tr.dataset.group, [...tr.querySelectorAll('td')].map((td) => td.textContent)]))`);
  const pect2 = String(24 - (wd <= 6 ? 4 : 0));
  check(`T2 Volumen por semana: Pectoral 24 | ${pect2}, Cuádriceps 0 | 3`, vol.pectoral?.join() === `24,${pect2}` && vol.cuadriceps?.join() === '0,3', JSON.stringify(vol));
  const todayTxt = await p.eval(`document.getElementById('tp-today').textContent`);
  check(`T2 "Hoy el paciente ve: semana 2, ${DAYN[wd - 1].toLowerCase()}"`, todayTxt.includes(`semana 2, ${DAYN[wd - 1].toLowerCase()}`), todayTxt);
  await setVal(p, '#tp-notes', 'Calienta 10 minutos.');
  await p.screenshot(`${OUT}/plan-1366.png`, { full: false });
  await p.click('#tp-save');
  await p.waitFor(`document.getElementById('tp-state').textContent.startsWith('Guardado')`, 15000);
  const [plan] = (await api(`/api/collections/training_plans/records?filter=${encodeURIComponent(`patient = "${anaId}"`)}`)).items;
  check('T3 saved = screen: 2 weeks, week 2 today = Pierna tp (snapshot with its video), Sunday of week 1 is rest, start date and notes',
    plan && plan.weeks.length === 2 && plan.weeks[1][String(wd)].title === 'Pierna tp' && plan.weeks[1][String(wd)].items[0].video === 'https://youtu.be/s' && !plan.weeks[0]['7'] && plan.start_date === START && plan.notes === 'Calienta 10 minutos.', JSON.stringify(plan?.weeks?.[1]));
  await p.goto(`${BASE}/patient.html?id=${anaId}&tab=training`);
  await p.waitFor(`document.querySelectorAll('[data-week]').length === 2`, 15000);
  check('T3 after a reload the tab opens on today (semana 2) with the saved plan', await p.eval(`document.querySelector('[data-week="2"]').getAttribute('aria-pressed') === 'true' && document.getElementById('tp-title').value === 'Pierna tp'`));
});

await step('H1', async () => {
  const p = await open('/today.html', 390, 844, true, 'a');
  await p.waitFor(`!document.getElementById('tr-today').hidden`, 15000);
  const r = await p.eval(`(() => { const b = document.getElementById('tr-today'); const a = b.querySelector('a.plato-video-link'); return { text: b.textContent, t: a?.target, rel: a?.rel }; })()`);
  check('H1 the patient\'s Hoy shows "Entrenamiento de hoy": Pierna tp, Sentadilla tp, 3 series × 8–12, the RER meaning, a video in a new tab, the notes',
    /Pierna tp/.test(r.text) && /Sentadilla tp/.test(r.text) && /3 series × 8–12/.test(r.text) && /en reserva/.test(r.text) && /Calienta 10 minutos/.test(r.text) && r.t === '_blank' && /noopener/.test(r.rel), JSON.stringify(r));
  check('H1 the patient sees no routine or library names other than today\'s', !(await p.eval(`/Empujes tp/.test(document.getElementById('tr-today').textContent)`)) || wd === 7);
  await p.eval(`document.getElementById('tr-today').scrollIntoView({ block: 'start' })`); await sleep(200);
  await p.screenshot(`${OUT}/today-390.png`, { full: false });
  const [plan] = (await api(`/api/collections/training_plans/records?filter=${encodeURIComponent(`patient = "${anaId}"`)}`)).items;
  const fut = new Date(now); fut.setDate(now.getDate() + 10);
  await api(`/api/collections/training_plans/records/${plan.id}`, { method: 'PATCH', body: { start_date: ymd(fut) } });
  await p.goto(`${BASE}/today.html`);
  await p.waitFor(`!document.getElementById('tr-today').hidden`, 15000);
  check('H2 a plan that has not started says when it starts', /empieza el/.test(await p.eval(`document.getElementById('tr-today').textContent`)));
  await api(`/api/collections/training_plans/records/${plan.id}`, { method: 'PATCH', body: { start_date: START } });
  await api(`/api/collections/patients/records/${anaId}`, { method: 'PATCH', body: { service: 'nutrition' } });
  await p.goto(`${BASE}/today.html`);
  await p.waitFor(`document.getElementById('status').textContent !== 'Cargando…'`, 15000); await sleep(1200);
  check('H3 with service Nutrición only, Hoy shows no training', await p.eval(`document.getElementById('tr-today').hidden`));
  await api(`/api/collections/patients/records/${anaId}`, { method: 'PATCH', body: { service: 'both' } });
});

await step('X1', async () => {
  const p = await open(`/export.html?id=${anaId}`);
  await p.waitFor(`/Plan de ejercicio/.test(document.body.textContent) && !document.getElementById('print')?.disabled`, 20000).catch(() => {});
  const txt = await p.eval(`document.body.textContent`);
  check('X1 the patient\'s data export includes the training plan (Semana 2, Pierna tp)', /Plan de ejercicio/.test(txt) && /Semana 2/.test(txt) && /Pierna tp/.test(txt), txt.slice(0, 200));
});

for (const [w, hh] of [[320, 700], [390, 844]]) {
  await step(`W${w}`, async () => {
    const p = await open(`/patient.html?id=${anaId}&tab=training`, w, hh, true);
    await p.waitFor(`!!document.getElementById('tp-save')`, 20000);
    await p.eval(`document.getElementById('tp-lines').scrollIntoView()`);
    const r = await p.eval(`(() => { const bad = [...document.querySelectorAll('#training *')].filter((e) => e.getBoundingClientRect().width && e.getBoundingClientRect().right > ${w} + 0.5 && !e.closest('.plato-vol-scroll')).map((e) => e.tagName + '.' + e.className).slice(0, 4);
      return { bad, page: document.documentElement.scrollWidth <= innerWidth }; })()`);
    check(`W ${w}px: the Entrenamiento tab fits (the weekly table scrolls inside its box)`, !r.bad.length && r.page, JSON.stringify(r));
    await p.screenshot(`${OUT}/plan-${w}.png`, { full: false });
  });
}

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
await browser.close(); process.exit(ok === results.length ? 0 : 1);
