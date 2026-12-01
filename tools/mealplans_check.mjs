// Planes de comidas, screens (spec "Feature: Planes de comidas"): the Catálogo page — create a one-day plan with text and a recipe,
// edit it, a repeated name, archive / restore, the home Catálogo tile, and phone widths (320 / 390).
// Usage: node tools/mealplans_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER)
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
const N = t.nutritionist.token, NID = t.nutritionist.record.id;
const NL = String.fromCharCode(10);
const api = async (path, method = 'GET', body) => {
  const r = await fetch(`${BASE}${path}`, { method, headers: { Authorization: N, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: await r.json().catch(() => null) };
};
// one recipe to add: "Taco mp" = 126.12 kcal per taco
const SU = await superuser(BASE, process.env.PB_CONTAINER || 'pb-check');
writeFileSync(`${OUT}/p.csv`, `name,state,kcal,protein_g,fat_g,carbs_g,fiber_g,fdc_id,density_g_ml,portions,tags${NL}Corn tortilla,otro,218,5.7,2.9,44.6,6.3,9101,,tortilla:24,${NL}Pork loin,cocido,143,26,3.5,0,0,9102,,,${NL}Cilantro,crudo,23,2.1,0.5,3.7,2.8,9103,,,${NL}`);
spawnSync('python', ['tools/load_ingredients.py', '--base', BASE, '--csv', `${OUT}/p.csv`, '--dataset', 'mpui', '--source', 'test', '--version', '1', '--apply'], { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });
const ing = {};
for (const x of (await api(`/api/collections/ingredients/records?perPage=50&filter=${encodeURIComponent('dataset = "mpui"')}`)).json.items) ing[x.fdc_id] = x.id;
const dish = await api('/api/collections/dishes/records', 'POST', { nutritionist: NID, name: 'Taco mp', serving_unit: 'taco', multi_serving: true,
  items: [{ ingredient: ing[9101], amount: 1, unit: 'tortilla' }, { ingredient: ing[9102], amount: 50, unit: 'g' }, { ingredient: ing[9103], amount: 10, unit: 'g' }] });
check('setup: one recipe "Taco mp" (126.12 kcal)', dish.status === 200, JSON.stringify(dish.json).slice(0, 200));

const browser = await launch({ port: 9377, profileDir: `${OUT}/chrome-profile` });
async function open(path, w = 1280, h = 900, mobile = false) {
  const p = await browser.newPage({ width: w, height: h, mobile });
  await p.goto(`${BASE}/manifest.webmanifest`);
  await p.eval(`localStorage.setItem('plato.auth', ${JSON.stringify(JSON.stringify({ token: N, record: t.nutritionist.record, collection: 'nutritionists' }))})`);
  await p.goto(`${BASE}${path}`);
  return p;
}
const listReady = (p) => p.waitFor(`!document.getElementById('list-view').hidden && document.getElementById('status').textContent !== 'Cargando…'`, 15000);

await step('U1', async () => {
  const p = await open('/meal-plans.html');
  await listReady(p);
  check('U1 no plans yet: the list explains what a plan is and offers "Nuevo plan"', await p.eval(`/un día de comidas/.test(document.getElementById('list').textContent) && !!document.querySelector('#list a[href="/meal-plans.html?new=1"]')`));
});

await step('U2', async () => {
  const p = await open('/meal-plans.html?new=1');
  await p.waitFor(`!document.getElementById('edit-view').hidden && document.querySelectorAll('#mp-meals .plato-meal-field').length === 5`, 15000);
  check('U2 the editor shows one day: 3 meals + 2 colaciones by default, no weekday buttons', await p.eval(`!document.querySelector('#edit-view .plato-days') && document.querySelector('#mp-snacks [aria-pressed="true"]').textContent === '2'`));
  await p.fill('#mp-name', 'Plan A');
  await p.fill('#mp-meal-breakfast', 'Café negro');
  await p.click('.plato-meal-field [data-slot="breakfast"] [data-action="add-dish"]');
  await p.fill('.plato-meal-field [data-slot="breakfast"] input[type=search]', 'taco');
  await p.waitFor(`!!document.querySelector('.plato-meal-field [data-slot="breakfast"] .plato-dish-result')`);
  await p.click('.plato-meal-field [data-slot="breakfast"] .plato-dish-result');
  await p.waitFor(`/126 kcal/.test(document.getElementById('plan-totals-wrap').textContent)`);
  check('U2 adding "Taco mp" shows the day total live (126 kcal) and "Cambios sin guardar"', await p.eval(`document.getElementById('mp-state').textContent === 'Cambios sin guardar'`));
  await p.eval(`window.onbeforeunload = null`);
  await p.click('#mp-save');
  await p.waitUrl('/meal-plans.html', 10000);
  await listReady(p);
  await p.waitFor(`document.querySelectorAll('#list > li.card').length === 1`);
  const txt = await p.eval(`document.querySelector('#list > li.card').textContent`);
  check('U2 saving returns to the list: "Plan A", 1 comida, 126 kcal + texto libre (from the server)', /Plan A/.test(txt) && /1 comida/.test(txt) && /126 kcal \+ texto libre/.test(txt), txt);
  const [saved] = (await api(`/api/collections/meal_plans/records?filter=${encodeURIComponent('name = "Plan A"')}`)).json.items;
  check('U2 the stored plan is day "1" only, with the text and the recipe line', saved && JSON.stringify(Object.keys(saved.meals)) === '["1"]' && saved.meals['1'].breakfast === 'Café negro' && saved.plan['1'].breakfast[0].name === 'Taco mp', JSON.stringify(saved && [saved.meals, saved.plan]));
});

await step('U3', async () => {
  const p = await open('/meal-plans.html');
  await listReady(p);
  await p.click('#list [data-action="edit"]');
  await p.waitFor(`!document.getElementById('edit-view').hidden && document.getElementById('mp-name').value === 'Plan A'`, 15000);
  check('U3 "Editar" opens the plan with its text and recipe', await p.eval(`document.getElementById('mp-meal-breakfast').value === 'Café negro' && document.querySelectorAll('.plato-plan-line').length === 1`));
  await p.fill('#mp-name', 'Plan A — 1,800 kcal');
  await p.click('#mp-save');
  await p.waitUrl('/meal-plans.html', 10000);
  await listReady(p);
  await p.waitFor(`/1,800 kcal/.test(document.getElementById('list').textContent)`);
  check('U3 the new name is saved', true);
  // a second plan with the same name is refused on screen
  const q2 = await open('/meal-plans.html?new=1');
  await q2.waitFor(`!document.getElementById('edit-view').hidden`, 15000);
  await q2.fill('#mp-name', 'Plan A — 1,800 kcal');
  await q2.fill('#mp-meal-lunch', 'Ensalada');
  await q2.click('#mp-save');
  await q2.waitFor(`/Ya tienes un plan con ese nombre/.test(document.getElementById('mp-form').textContent)`);
  check('U3 a repeated name says "Ya tienes un plan con ese nombre" and stays on the editor', await q2.eval(`location.search === '?new=1'`));
  await q2.fill('#mp-name', 'Plan vacío'); await q2.fill('#mp-meal-lunch', '');
  await q2.click('#mp-save');
  await q2.waitFor(`/al menos una comida/.test(document.getElementById('mp-form').textContent)`);
  check('U3 an empty day is refused on screen ("al menos una comida")', true);
});

await step('U4', async () => {
  const p = await open('/meal-plans.html');
  await listReady(p);
  await p.eval(`window.confirm = () => true`);
  await p.click('#list [data-action="archive"]');
  await p.waitFor(`document.querySelectorAll('#list > li.card').length === 0`);
  await p.eval(`[...document.querySelectorAll('#list-bar [role=tab]')].find((b) => /Archivados/.test(b.textContent)).click()`);
  await p.waitFor(`document.querySelectorAll('#list > li.card [data-action="restore"]').length === 1`);
  await p.click('#list [data-action="restore"]');
  await p.waitFor(`document.querySelectorAll('#list > li.card').length === 0`);
  const active = (await api(`/api/collections/meal_plans/records?filter=${encodeURIComponent('archived_at = ""')}`)).json.items.length;
  check('U4 "Archivar" moves the plan to Archivados; "Restaurar" brings it back', active === 1, `active=${active}`);
});

await step('U5', async () => {
  const p = await open('/home.html?tab=catalog');
  await p.waitFor(`!!document.querySelector('a.plato-catalog-card[href="/meal-plans.html"]')`, 15000);
  check('U5 home Catálogo: "Planes de comidas" is a live tile with its count (no longer "próximamente")',
    await p.eval(`/1 plan de un día/.test(document.querySelector('a.plato-catalog-card[href="/meal-plans.html"]').textContent) && ![...document.querySelectorAll('.plato-catalog-card.is-locked')].some((c) => /Planes de comidas/.test(c.textContent))`));
});

for (const [w, hh] of [[320, 700], [390, 844]]) {
  await step(`W${w}`, async () => {
    const p = await open('/meal-plans.html', w, hh, true);
    await listReady(p);
    const listFits = await p.eval(`document.documentElement.scrollWidth <= innerWidth && innerWidth <= ${w} + 1`);
    await p.screenshot(`${OUT}/list-${w}.png`);
    await p.click('#list [data-action="edit"]');
    await p.waitFor(`!document.getElementById('edit-view').hidden && document.querySelectorAll('.plato-plan-line').length === 1`, 15000);
    await sleep(300);
    const r = await p.eval(`(() => { const bad = [...document.querySelectorAll('#edit-view input, #edit-view textarea, #edit-view button')].filter((e) => e.getBoundingClientRect().right > ${w} + 0.5).map((e) => e.id || e.className);
      return { fits: document.documentElement.scrollWidth <= innerWidth && innerWidth <= ${w} + 1, bad, save: (() => { const b = document.getElementById('mp-save').getBoundingClientRect(); return b.bottom <= innerHeight && b.top >= 0; })() }; })()`);
    check(`W ${w}px: the list and the editor fit (no sideways scroll, every control inside); "Guardar plan" stays on screen (sticky)`, listFits && r.fits && !r.bad.length && r.save, JSON.stringify({ listFits, ...r }));
    await p.screenshot(`${OUT}/editor-${w}.png`);
  });
}

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
await browser.close(); process.exit(ok === results.length ? 0 : 1);
