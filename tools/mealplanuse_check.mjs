// Planes de comidas in the diet editor (spec "Feature: Planes de comidas"): "Usar plan de comidas (día)" copies a plan onto chosen days
// (Lun–Vie / Fin de semana), raises the colaciones when the plan has more, leaves other days alone, is a copy (editing the plan later does
// not change the diet), hides archived plans; "Guardar día como plan" turns a day into a plan; the patient API carries no plan name.
// Usage: node tools/mealplanuse_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER)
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
const near = (a, b, eps = 0.0011) => Math.abs(a - b) < eps;
const N = t.nutritionist.token, NID = t.nutritionist.record.id, A = t.ana.token, anaId = t.ana_id;
const NL = String.fromCharCode(10);
const api = async (path, method = 'GET', body, token = N) => {
  const r = await fetch(`${BASE}${path}`, { method, headers: { Authorization: token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const raw = await r.text(); let json = null; try { json = JSON.parse(raw); } catch {}
  return { status: r.status, json, raw };
};
const SU = await superuser(BASE, process.env.PB_CONTAINER || 'pb-check');
writeFileSync(`${OUT}/p.csv`, `name,state,kcal,protein_g,fat_g,carbs_g,fiber_g,fdc_id,density_g_ml,portions,tags${NL}Corn tortilla,otro,218,5.7,2.9,44.6,6.3,9101,,tortilla:24,${NL}Pork loin,cocido,143,26,3.5,0,0,9102,,,${NL}Cilantro,crudo,23,2.1,0.5,3.7,2.8,9103,,,${NL}`);
spawnSync('python', ['tools/load_ingredients.py', '--base', BASE, '--csv', `${OUT}/p.csv`, '--dataset', 'mpuse', '--source', 'test', '--version', '1', '--apply'], { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });
const ing = {};
for (const x of (await api(`/api/collections/ingredients/records?perPage=50&filter=${encodeURIComponent('dataset = "mpuse"')}`)).json.items) ing[x.fdc_id] = x.id;
const taco = (await api('/api/collections/dishes/records', 'POST', { nutritionist: NID, name: 'Taco mp', serving_unit: 'taco', multi_serving: true,
  items: [{ ingredient: ing[9101], amount: 1, unit: 'tortilla' }, { ingredient: ing[9102], amount: 50, unit: 'g' }, { ingredient: ing[9103], amount: 10, unit: 'g' }] })).json;
const mkPlan = (body) => api('/api/collections/meal_plans/records', 'POST', { nutritionist: NID, ...body });
const PA = (await mkPlan({ name: 'Plan A', snacks: 3, meals: { 1: { lunch: 'Ensalada de nopales', snack_night: 'Té' } }, plan: { 1: { breakfast: [{ dish: taco.id, servings: 2 }] } } })).json;
const PB = (await mkPlan({ name: 'Plan B', meals: { 1: { dinner: 'Pozole' } } })).json;
const PV = (await mkPlan({ name: 'Viejo', meals: { 1: { dinner: 'x' } } })).json;
await api(`/api/collections/meal_plans/records/${PV.id}`, 'PATCH', { archived_at: '2000-01-01 00:00:00.000Z' });
const [diet0] = (await api(`/api/collections/diets/records?filter=${encodeURIComponent(`patient = '${anaId}'`)}`)).json.items;
check('setup: a recipe, Plan A (3 colaciones, taco × 2 + text), Plan B, one archived plan, and Ana\'s diet', taco?.id && PA?.id && PB?.id && diet0?.id, JSON.stringify([taco?.id, PA?.id, PB?.id, diet0?.id]));
const sundayBefore = JSON.stringify(diet0?.meals?.['7'] || {});

const browser = await launch({ port: 9378, profileDir: `${OUT}/chrome-profile` });
async function open(path, w = 1366, h = 900, mobile = false) {
  const p = await browser.newPage({ width: w, height: h, mobile });
  await p.goto(`${BASE}/manifest.webmanifest`);
  await p.eval(`localStorage.setItem('plato.auth', ${JSON.stringify(JSON.stringify({ token: N, record: t.nutritionist.record, collection: 'nutritionists' }))})`);
  await p.goto(`${BASE}${path}`);
  await p.waitFor(`document.getElementById('t-diet')`, 20000); await p.click('#t-diet');
  await p.waitFor(`document.getElementById('meal-fields')?.children.length > 0`, 15000);
  await p.eval(`window.confirm = () => true`);
  return p;
}
const pickPlan = async (p, name) => {
  await p.click('#use-plan');
  await p.waitFor(`document.getElementById('up-dialog').open && document.querySelectorAll('#up-list label').length > 0`);
  await p.eval(`[...document.querySelectorAll('#up-list label')].find((l) => l.textContent.includes(${JSON.stringify(name)})).querySelector('input').click()`);
  await p.waitFor(`!document.getElementById('up-days-box').hidden`);
};

let P;
await step('D1', async () => {
  P = await open(`/patient.html?id=${anaId}`);
  check('D1 the diet editor labels the two buttons "Usar plantilla (semana)" and "Usar plan de comidas (día)"',
    await P.eval(`document.getElementById('use-template').textContent === 'Usar plantilla (semana)' && document.getElementById('use-plan').textContent === 'Usar plan de comidas (día)'`));
  await pickPlan(P, 'Plan A');
  const offered = await P.eval(`[...document.querySelectorAll('#up-list label strong')].map((s) => s.textContent)`);
  check('D1 only active plans are offered (no "Viejo"); the preview shows the meals; the note warns about 3 colaciones',
    offered.includes('Plan A') && offered.includes('Plan B') && !offered.includes('Viejo') && await P.eval(`/Ensalada de nopales/.test(document.getElementById('up-preview').textContent) && /2 × Taco mp/.test(document.getElementById('up-preview').textContent) && !document.getElementById('up-note').hidden`),
    offered.join());
  await P.click('#up-quick [data-quick="Lun–Vie"]');
  check('D1 "Lun–Vie" picks Monday to Friday', JSON.stringify(await P.eval(`[...document.querySelectorAll('#up-days [aria-pressed="true"]')].map((b) => b.dataset.day)`)) === '["1","2","3","4","5"]');
  await P.click('#up-use');
  await P.waitFor(`!document.getElementById('up-dialog').open`);
  check('D1 applied: 3 colaciones now, Monday shows the text and "Taco mp", "Cambios sin guardar"',
    await P.eval(`document.querySelector('#snacks [aria-pressed="true"]').textContent === '3' && document.getElementById('meal-lunch').value === 'Ensalada de nopales' && /Taco mp/.test(document.querySelector('.plato-plan-slot[data-slot="breakfast"]').textContent) && document.getElementById('diet-state').textContent === 'Cambios sin guardar'`));
  // Plan B on the weekend
  await pickPlan(P, 'Plan B');
  await P.click('#up-quick [data-quick="Fin de semana"]');
  await P.click('#up-use');
  await P.waitFor(`!document.getElementById('up-dialog').open`);
  await P.click('#diet-form [type=submit]');
  await P.waitFor(`document.getElementById('diet-state').textContent.startsWith('Guardada')`, 15000);
  const [d] = (await api(`/api/collections/diets/records?filter=${encodeURIComponent(`patient = '${anaId}'`)}`)).json.items;
  const fri = d.meals['5'] || {}, sat = d.meals['6'] || {};
  check('D1 saved: Mon–Fri hold Plan A (text + taco × 2 = 252.24 kcal a day), Sat–Sun hold only "Pozole"; 3 colaciones',
    d.snacks === 3 && fri.lunch === 'Ensalada de nopales' && fri.snack_night === 'Té' && d.plan['5'].breakfast[0].servings === 2 && near(d.plan_calc.days['5'].total.kcal, 252.24)
    && sat.dinner === 'Pozole' && !sat.lunch && !(d.plan['6']) && JSON.stringify(d.meals['7']) === JSON.stringify({ dinner: 'Pozole' }), JSON.stringify([d.snacks, d.meals, d.plan]).slice(0, 400));
  // a copy: editing Plan A later does not change the diet
  await api(`/api/collections/meal_plans/records/${PA.id}`, 'PATCH', { meals: { 1: { lunch: 'Otra cosa' } } });
  const [d2] = (await api(`/api/collections/diets/records?filter=${encodeURIComponent(`patient = '${anaId}'`)}`)).json.items;
  check('D1 a copy: after editing Plan A, the diet still says "Ensalada de nopales"', d2.meals['1'].lunch === 'Ensalada de nopales');
  // the patient's diet carries no plan name anywhere
  const asPatient = await api(`/api/collections/diets/records?filter=${encodeURIComponent(`patient = '${anaId}'`)}`, 'GET', null, A);
  check('D1 the patient\'s diet response never mentions a plan name ("Plan A" / "Plan B")', asPatient.status === 200 && !/Plan A|Plan B/.test(asPatient.raw), asPatient.raw.slice(0, 200));
  await P.screenshot(`${OUT}/diet-applied.png`, { full: false });
});

await step('D2', async () => {
  // Wednesday → "Guardar día como plan"
  await P.eval(`document.querySelectorAll('#days button')[2].click()`);
  await P.click('#save-day-plan');
  await P.waitFor(`document.getElementById('sp-dialog').open`);
  check('D2 the window names the day ("miércoles")', await P.eval(`/miércoles/.test(document.getElementById('sp-sub').textContent)`));
  await P.fill('#sp-name', 'Plan A');
  await P.click('#sp-save');
  await P.waitFor(`/Ya tienes un plan con ese nombre/.test(document.getElementById('sp-form').textContent)`);
  await P.fill('#sp-name', 'Miércoles de Ana');
  await P.click('#sp-save');
  await P.waitFor(`!document.getElementById('sp-dialog').open`);
  const [mp] = (await api(`/api/collections/meal_plans/records?filter=${encodeURIComponent('name = "Miércoles de Ana"')}`)).json.items;
  check('D2 a repeated name is refused; the new plan holds Wednesday: text, taco × 2 (252.24 kcal), 3 colaciones, day "1" only',
    mp && mp.meals['1'].lunch === 'Ensalada de nopales' && mp.plan['1'].breakfast[0].servings === 2 && near(mp.plan_calc.days['1'].total.kcal, 252.24) && mp.snacks === 3 && JSON.stringify(Object.keys(mp.meals)) === '["1"]',
    JSON.stringify(mp && [mp.meals, mp.plan, mp.snacks]));
});

for (const [w, hh] of [[320, 700], [390, 844]]) {
  await step(`W${w}`, async () => {
    const p = await open(`/patient.html?id=${anaId}`, w, hh, true);
    await pickPlan(p, 'Plan B');
    await sleep(300);
    const r = await p.eval(`(() => { const dlg = document.querySelector('#up-dialog > div').getBoundingClientRect(); const use = document.getElementById('up-use').getBoundingClientRect();
      const bad = [...document.querySelectorAll('#up-dialog button, #up-dialog input')].filter((e) => e.getBoundingClientRect().right > ${w} + 0.5).length;
      return { fits: document.documentElement.scrollWidth <= innerWidth && innerWidth <= ${w} + 1 && dlg.right <= ${w} + 0.5, bad, use: use.bottom <= innerHeight + 0.5 }; })()`);
    check(`W ${w}px: the "Usar plan de comidas" window fits; day buttons and "Aplicar" are inside the screen`, r.fits && !r.bad && r.use, JSON.stringify(r));
    await p.screenshot(`${OUT}/use-plan-${w}.png`, { full: false });
    await p.eval(`document.getElementById('up-dialog').close()`);
    const hdr = await p.eval(`(() => { const b = [...document.querySelectorAll('#use-template, #use-plan, #save-template, #save-day-plan, #copy-day')]; return b.every((x) => x.getBoundingClientRect().right <= ${w} + 0.5) && document.documentElement.scrollWidth <= innerWidth; })()`);
    check(`W ${w}px: the diet editor's buttons fit (no sideways scroll)`, hdr);
  });
}

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
await browser.close(); process.exit(ok === results.length ? 0 : 1);
