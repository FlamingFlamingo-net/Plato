// "Nutrientes" box (spec "Feature: Nutrient breakdown (tables + pie charts) and recipe photos", s3): the recipe builder, the meal plan
// editor (with "Por comida") and the diet editor show a pie of macro calories (with % and grams in text), a macros table and the 10
// micronutrients ("incompleto · al menos X"); the screen equals the server; the patient's screens show none of it; phones fit.
// Usage: node tools/nutbox_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER)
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
const api = async (path, { method = 'GET', body, token = N } = {}) => {
  const r = await fetch(`${BASE}${path}`, { method, headers: { ...(token ? { Authorization: token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: await r.json().catch(() => null) };
};
const H = 'name,state,kcal,protein_g,fat_g,carbs_g,fiber_g,fdc_id,density_g_ml,portions,tags,extra:sodium_mg,extra:sugars_g,extra:saturated_fat_g,extra:cholesterol_mg,extra:calcium_mg,extra:iron_mg,extra:potassium_mg,extra:vitamin_a_ug,extra:vitamin_c_mg,extra:folate_ug';
writeFileSync(`${OUT}/m.csv`, [H, 'Micro X,crudo,23,2.9,0.4,3.6,2.2,9201,,,,200,1,0.5,0,100,2,500,300,10,50', 'Micro Y,cocido,100,5,3,12,1,9202,,,,50,4,2,20,10,1,100,0,,5'].join(NL) + NL);
spawnSync('python', ['tools/load_ingredients.py', '--base', BASE, '--csv', `${OUT}/m.csv`, '--dataset', 'nutbox', '--source', 'test', '--version', '1', '--apply'], { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });

const browser = await launch({ port: 9380, profileDir: `${OUT}/chrome-profile` });
async function open(path, w = 1366, hh = 900, mobile = false, who = 'nutritionist') {
  const p = await browser.newPage({ width: w, height: hh, mobile });
  await p.goto(`${BASE}/manifest.webmanifest`);
  const auth = who === 'nutritionist' ? { token: N, record: t.nutritionist.record, collection: 'nutritionists' } : { token: A, record: t.ana.record, collection: 'patients' };
  await p.eval(`localStorage.setItem('plato.auth', ${JSON.stringify(JSON.stringify(auth))})`);
  await p.goto(`${BASE}${path}`);
  return p;
}
const box = (p, sel) => p.eval(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return null;
  const micro = Object.fromEntries([...b.querySelectorAll('[data-table=micros] tr[data-micro]')].map((r) => [r.dataset.micro, r.querySelector('td').textContent]));
  return { pie: b.querySelector('svg.plato-pie')?.getAttribute('aria-label') || '', slices: b.querySelectorAll('svg.plato-pie circle').length,
    legend: [...b.querySelectorAll('.plato-nut-legend li')].map((l) => l.textContent), micro, macros: b.querySelector('[data-table=macros]')?.textContent || '',
    meals: b.parentElement?.querySelector('[data-table=meals]')?.textContent || '' }; })()`);

let dishId;
await step('B1', async () => {
  const p = await open('/dishes.html');
  await p.waitFor(`!!document.getElementById('new-dish')`, 15000); await sleep(400);
  await p.click('#new-dish');
  await p.waitFor(`document.getElementById('dish-dialog')?.open`);
  await p.fill('#dish-name', 'Mezcla nutrientes'); await p.fill('#dish-unit', 'plato');
  for (const [q, g] of [['Micro X', '50'], ['Micro Y', '200']]) {
    await p.fill('#dish-ing-q', q);
    await p.waitFor(`[...document.querySelectorAll('#dish-results .plato-dish-result strong')].some((s) => s.textContent === ${JSON.stringify(q)})`);
    await p.eval(`[...document.querySelectorAll('#dish-results .plato-dish-result')].find((b) => b.querySelector('strong').textContent === ${JSON.stringify(q)}).click()`);
    const i = await p.eval(`document.querySelectorAll('#dish-lines .plato-dish-line').length - 1`);
    await p.fill(`#dl-a-${i}`, g);
  }
  await sleep(300);
  const b = await box(p, '#dish-nutrients');
  check('B1 recipe builder: a pie with 3 slices; its label and the legend say Proteína 22 %, Carbohidratos 50 %, Grasa 27 % (11.5 g P · 25.8 g C · 6.2 g G)',
    b && b.slices === 3 && /Proteína 22 %/.test(b.pie) && /Carbohidratos 50 %/.test(b.pie) && /Grasa 27 %/.test(b.pie)
    && b.legend.some((x) => /Proteína 22 %.*11.5 g/.test(x)) && b.legend.some((x) => /Carbohidratos 50 %.*25.8 g/.test(x)) && b.legend.some((x) => /Grasa 27 %.*6.2 g/.test(x)), JSON.stringify(b));
  check('B1 micronutrients table: sodio 200 mg, potasio 450 mg, ácido fólico 35 µg; vitamina C "incompleto · al menos 5 mg"',
    b && b.micro.sodium_mg === '200 mg' && b.micro.potassium_mg === '450 mg' && b.micro.folate_ug === '35 µg' && b.micro.vitamin_c_mg === 'incompleto · al menos 5 mg' && Object.keys(b.micro).length === 10, JSON.stringify(b?.micro));
  await p.eval(`document.getElementById('dish-nutrients').scrollIntoView({ block: 'start' })`); await sleep(200);
  await p.screenshot(`${OUT}/builder-box-1366.png`, { full: false });
  await p.click('#dish-save');
  await p.waitFor(`!document.getElementById('dish-dialog')`, 15000);
  const [d] = (await api(`/api/collections/dishes/records?filter=${encodeURIComponent('name = "Mezcla nutrientes"')}`)).json.items;
  dishId = d.id;
  check('B1 the screen equals the server (sodium 200, vitamin C 5 incomplete)', Math.abs(d.nutrition.micros.sodium_mg - 200) < 1e-6 && Math.abs(d.nutrition.micros.vitamin_c_mg - 5) < 1e-6 && d.nutrition.micros_incomplete.join() === 'vitamin_c_mg');
  await p.screenshot(`${OUT}/builder-1366.png`, { full: false });
});

await step('P1', async () => {
  const p = await open('/meal-plans.html?new=1');
  await p.waitFor(`!document.getElementById('edit-view').hidden && document.querySelectorAll('#mp-meals .plato-meal-field').length === 5`, 15000);
  await p.fill('#mp-name', 'Plan nutrientes');
  for (const slot of ['breakfast', 'lunch']) {
    await p.click(`.plato-meal-field [data-slot="${slot}"] [data-action="add-dish"]`);
    await p.fill(`.plato-meal-field [data-slot="${slot}"] input[type=search]`, 'mezcla');
    await p.waitFor(`!!document.querySelector('.plato-meal-field [data-slot="${slot}"] .plato-dish-result')`);
    await p.click(`.plato-meal-field [data-slot="${slot}"] .plato-dish-result`);
  }
  await sleep(300);
  const b = await box(p, '#plan-nutrients');
  check('P1 meal plan editor: the day box doubles the recipe (sodio 400 mg, vitamina C "incompleto · al menos 10 mg") and "Por comida" lists Desayuno and Comida',
    b && b.micro.sodium_mg === '400 mg' && b.micro.vitamin_c_mg === 'incompleto · al menos 10 mg' && /Desayuno/.test(b.meals) && /Comida/.test(b.meals) && b.slices === 3, JSON.stringify(b));
  await p.click('#mp-save');
  await p.waitFor(`location.search === ''`, 15000);
  const [mp] = (await api(`/api/collections/meal_plans/records?filter=${encodeURIComponent('name = "Plan nutrientes"')}`)).json.items;
  check('P1 the screen equals the server (day sodium 400)', Math.abs(mp.plan_calc.days['1'].total.micros.sodium_mg - 400) < 1e-6);
});

await step('D1', async () => {
  const p = await open(`/patient.html?id=${anaId}`);
  await p.waitFor(`document.getElementById('t-diet')`, 20000); await p.click('#t-diet');
  await p.waitFor(`document.getElementById('meal-fields')?.children.length > 0`, 15000);
  await p.click('.plato-plan-slot[data-slot="dinner"] [data-action="add-dish"]');
  await p.fill('.plato-plan-slot[data-slot="dinner"] input[type=search]', 'mezcla');
  await p.waitFor(`!!document.querySelector('.plato-plan-slot[data-slot="dinner"] .plato-dish-result')`);
  await p.click('.plato-plan-slot[data-slot="dinner"] .plato-dish-result');
  await sleep(300);
  const b = await box(p, '#plan-nutrients');
  check('D1 diet editor: the selected day shows the box under "Total del día" (sodio 200 mg) without the "Por comida" table',
    b && b.micro.sodium_mg === '200 mg' && b.slices === 3 && !b.meals && /Total del día/.test(await p.eval(`document.getElementById('plan-totals').textContent`)), JSON.stringify(b));
  await p.eval(`document.getElementById('plan-nutrients').scrollIntoView({ block: 'center' })`); await sleep(200);
  await p.screenshot(`${OUT}/diet-box-1366.png`, { full: false });
  await p.click('#diet-form [type=submit]');
  await p.waitFor(`document.getElementById('diet-state').textContent.startsWith('Guardada')`, 15000);
  await p.screenshot(`${OUT}/diet-1366.png`, { full: false });
});

await step('X1', async () => {
  await api(`/api/collections/patients/records/${anaId}`, { method: 'PATCH', body: { show_numbers: true } });
  const p = await open('/today.html', 390, 844, true, 'patient');
  await p.waitFor(`document.readyState === 'complete' && document.querySelector('main')?.textContent.trim().length > 20`, 15000);
  await sleep(2500);
  check('X1 the patient (numbers on) sees no pie, no micronutrient table and no micronutrient names', await p.eval(`!document.querySelector('.plato-nut, svg.plato-pie') && !/Sodio|Vitamina C|Ácido fólico|Micronutrientes/.test(document.body.textContent)`));
});

for (const [w, hh] of [[320, 700], [390, 844]]) {
  await step(`W${w}`, async () => {
    const p = await open('/meal-plans.html', w, hh, true);
    await p.waitFor(`!document.getElementById('list-view').hidden && document.querySelectorAll('#list [data-action="edit"]').length > 0`, 15000);
    await p.click('#list [data-action="edit"]');
    await p.waitFor(`!!document.getElementById('plan-nutrients')`, 15000);
    await p.eval(`document.getElementById('plan-nutrients').scrollIntoView()`);
    await sleep(300);
    const r = await p.eval(`(() => { const bad = [...document.querySelectorAll('#plan-nutrients *, .plato-nut-meals')].filter((e) => e.getBoundingClientRect().right > ${w} + 0.5).map((e) => e.tagName + '.' + e.className);
      return { page: document.documentElement.scrollWidth <= innerWidth && innerWidth <= ${w} + 1, bad: bad.slice(0, 5), pie: document.querySelector('#plan-nutrients svg').getBoundingClientRect().width }; })()`);
    check(`W ${w}px: the box (pie, legend, both tables) and "Por comida" fit with no sideways scroll`, r.page && !r.bad.length && r.pie > 60, JSON.stringify(r));
    await p.screenshot(`${OUT}/plan-${w}.png`, { full: false });
  });
}

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
await browser.close(); process.exit(ok === results.length ? 0 : 1);
