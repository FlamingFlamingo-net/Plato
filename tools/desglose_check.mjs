// "Desglose" in the catalogue lists (spec "Design: Desglose"): Ingredientes (per 100 g, "sin dato"), Recetas (per serving),
// Dietas / Plantillas (day chips, one day at a time), Planes de comidas (the day + "Por comida"); phones fit.
// Usage: node tools/desglose_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER)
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
const SU = await superuser(BASE, process.env.PB_CONTAINER || 'pb-check');
const api = async (path, { method = 'GET', body } = {}) => {
  const r = await fetch(`${BASE}${path}`, { method, headers: { Authorization: N, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: await r.json().catch(() => null) };
};
const H = 'name,state,kcal,protein_g,fat_g,carbs_g,fiber_g,fdc_id,density_g_ml,portions,tags,extra:sodium_mg,extra:sugars_g,extra:saturated_fat_g,extra:cholesterol_mg,extra:calcium_mg,extra:iron_mg,extra:potassium_mg,extra:vitamin_a_ug,extra:vitamin_c_mg,extra:folate_ug';
writeFileSync(`${OUT}/m.csv`, [H, 'Desglose X,crudo,23,2.9,0.4,3.6,2.2,9401,,,,200,1,0.5,0,100,2,500,300,10,50', 'Desglose Y,cocido,100,5,3,12,1,9402,,,,50,4,2,20,10,1,100,0,,5'].join(NL) + NL);
spawnSync('python', ['tools/load_ingredients.py', '--base', BASE, '--csv', `${OUT}/m.csv`, '--dataset', 'desg', '--source', 'test', '--version', '1', '--apply'], { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });
const ing = {};
for (const x of (await api(`/api/collections/ingredients/records?perPage=50&filter=${encodeURIComponent('dataset = "desg"')}`)).json.items) ing[x.fdc_id] = x.id;
const dish = (await api('/api/collections/dishes/records', { method: 'POST', body: { nutritionist: NID, name: 'Plato desglose', serving_unit: 'plato', items: [{ ingredient: ing[9401], amount: 50, unit: 'g' }, { ingredient: ing[9402], amount: 200, unit: 'g' }] } })).json;
await api('/api/collections/diet_templates/records', { method: 'POST', body: { nutritionist: NID, title: 'Semana desglose', meals: { 1: { lunch: 'Sopa' }, 3: { dinner: 'Solo texto' } }, plan: { 1: { breakfast: [{ dish: dish.id, servings: 1 }] }, 2: { lunch: [{ dish: dish.id, servings: 2 }] } } } });
await api('/api/collections/meal_plans/records', { method: 'POST', body: { nutritionist: NID, name: 'Plan desglose', meals: { 1: { lunch: 'Ensalada' } }, plan: { 1: { breakfast: [{ dish: dish.id, servings: 1 }] } } } });
check('setup: a recipe (sodium 200 mg per serving), a template (Mon 1×, Tue 2×, Wed text only) and a meal plan', !!dish?.id);

const browser = await launch({ port: 9382, profileDir: `${OUT}/chrome-profile` });
async function open(path, w = 1366, hh = 900, mobile = false) {
  const p = await browser.newPage({ width: w, height: hh, mobile });
  await p.goto(`${BASE}/manifest.webmanifest`);
  await p.eval(`localStorage.setItem('plato.auth', ${JSON.stringify(JSON.stringify({ token: N, record: t.nutritionist.record, collection: 'nutritionists' }))})`);
  await p.goto(`${BASE}${path}`);
  return p;
}
const micro = (p, scope, k) => p.eval(`document.querySelector(${JSON.stringify(scope)})?.querySelector('[data-table=micros] tr[data-micro="${k}"] td')?.textContent ?? null`);

await step('I1', async () => {
  const p = await open('/ingredients.html');
  await p.waitFor(`document.querySelectorAll('.plato-ing-name').length > 0`, 20000);
  await p.fill('#q', 'Desglose Y').catch(() => {});
  await p.eval(`(() => { const i = document.querySelector('input[type=search]'); i.value = 'Desglose Y'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await p.waitFor(`[...document.querySelectorAll('.plato-ing-name')].some((b) => b.textContent === 'Desglose Y')`, 10000);
  const label = await p.eval(`getComputedStyle([...document.querySelectorAll('.plato-ing-name')].find((b) => b.textContent === 'Desglose Y'), '::after').content`);
  await p.eval(`[...document.querySelectorAll('.plato-ing-name')].find((b) => b.textContent === 'Desglose Y').click()`);
  await p.waitFor(`!!document.querySelector('.plato-ing-detail:not([hidden]) .plato-nut')`);
  const na = await micro(p, '.plato-ing-detail:not([hidden])', 'sodium_mg'), vc = await micro(p, '.plato-ing-detail:not([hidden])', 'vitamin_c_mg');
  check('I1 Ingredientes: the name is labelled "Desglose"; opening it shows the box per 100 g (sodio 50 mg, vitamina C "sin dato", a pie)',
    /Desglose/.test(label) && na === '50 mg' && vc === 'sin dato' && await p.eval(`!!document.querySelector('.plato-ing-detail:not([hidden]) svg.plato-pie')`), JSON.stringify({ label, na, vc }));
});

await step('R1', async () => {
  const p = await open('/dishes.html');
  await p.waitFor(`!!document.querySelector('#list li.plato-dish[data-id="${dish.id}"]')`, 15000);
  const btn = `#list li.plato-dish[data-id="${dish.id}"] button[aria-expanded]`;
  const before = await p.eval(`document.querySelector(${JSON.stringify(btn)}).textContent`);
  await p.click(btn);
  await sleep(200);
  const na = await micro(p, `#list li.plato-dish[data-id="${dish.id}"] .plato-dish-lines`, 'sodium_mg');
  check('R1 Recetas: the button says "Desglose" (not "Ver ingredientes"); it shows the ingredient lines and the box per serving (sodio 200 mg)',
    before === 'Desglose' && na === '200 mg' && await p.eval(`document.querySelector(${JSON.stringify(btn)}).textContent === 'Ocultar desglose' && !!document.querySelector('#list li.plato-dish[data-id="${dish.id}"] .plato-dish-lines li')`), JSON.stringify({ before, na }));
});

await step('T1', async () => {
  const p = await open('/templates.html');
  await p.waitFor(`document.querySelectorAll('#list > li.card').length > 0`, 15000);
  const btn = '#list > li.card button[aria-expanded]';
  check('T1 Dietas: the button says "Desglose" (not "Ver semana")', await p.eval(`document.querySelector(${JSON.stringify(btn)}).textContent === 'Desglose'`));
  await p.click(btn);
  await sleep(200);
  const mon = await micro(p, '#list > li.card .plato-desglose-day', 'sodium_mg');
  await p.click('#list > li.card .plato-desglose [data-day="2"]');
  const tue = await micro(p, '#list > li.card .plato-desglose-day', 'sodium_mg');
  await p.click('#list > li.card .plato-desglose [data-day="3"]');
  const wed = await p.eval(`document.querySelector('#list > li.card .plato-desglose-day').textContent`);
  check('T1 the week shows; day chips switch the box: Lunes 200 mg sodio, Martes 400 mg, Miércoles "sin números" (text only)',
    mon === '200 mg' && tue === '400 mg' && /sin números/.test(wed) && await p.eval(`!!document.querySelector('#list > li.card .plato-week-preview:not([hidden])')`), JSON.stringify({ mon, tue, wed }));
});

await step('M1', async () => {
  const p = await open('/meal-plans.html');
  await p.waitFor(`document.querySelectorAll('#list [data-action="desglose"]').length > 0`, 15000);
  await p.click('#list [data-action="desglose"]');
  await sleep(200);
  const na = await micro(p, '#list .plato-desglose', 'sodium_mg');
  check('M1 Planes de comidas: a new "Desglose" button shows the meals, the day box (sodio 200 mg) and "Por comida"',
    na === '200 mg' && await p.eval(`/Ensalada/.test(document.querySelector('#list .plato-desglose').textContent) && !!document.querySelector('#list .plato-desglose [data-table=meals]')`), na);
  await p.click('#list [data-action="edit"]');
  await p.waitFor(`!document.getElementById('edit-view').hidden`, 15000);
  check('M1 inside the plan editor, the back link goes to "Planes de comidas"', await p.eval(`(() => { const a = document.querySelector('.plato-back'); return a.textContent.trim() === 'Planes de comidas' && a.getAttribute('href') === '/meal-plans.html'; })()`));
});

for (const [w, hh, path, sel] of [[320, 700, '/templates.html', '#list > li.card button[aria-expanded]'], [320, 700, '/meal-plans.html', '#list [data-action="desglose"]'], [320, 700, '/dishes.html', '#list li.plato-dish button[aria-expanded]']]) {
  await step(`W${path}`, async () => {
    const p = await open(path, w, hh, true);
    await p.waitFor(`!!document.querySelector(${JSON.stringify(sel)})`, 15000);
    await p.click(sel);
    await sleep(300);
    const r = await p.eval(`(() => { const bad = [...document.querySelectorAll('.plato-nut, .plato-nut *')].filter((e) => e.getBoundingClientRect().width && e.getBoundingClientRect().right > ${w} + 0.5).length;
      return { page: document.documentElement.scrollWidth <= innerWidth && innerWidth <= ${w} + 1, bad }; })()`);
    check(`W ${w}px ${path}: the desglose fits (no sideways scroll)`, r.page && !r.bad, JSON.stringify(r));
    await p.eval(`document.querySelector('.plato-nut:not([hidden])')?.scrollIntoView()`);
    await p.screenshot(`${OUT}/w${w}${path.replace(/[/.]/g, '_')}.png`, { full: false });
  });
}

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
await browser.close(); process.exit(ok === results.length ? 0 : 1);
