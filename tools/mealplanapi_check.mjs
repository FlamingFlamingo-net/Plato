// Planes de comidas, server side (spec "Feature: Planes de comidas"): one day only, totals with the diet arithmetic, owner-only,
// patients and other nutritionists get nothing, archive time is the server's, deleted recipes block saving, numbers are the server's.
// Usage: node tools/mealplanapi_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER)
import { createNutritionist, superuser } from './admin.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const [BASE, TOKENS, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const t = JSON.parse(readFileSync(TOKENS, 'utf8'));
const results = [];
const check = (n, ok, d = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${ok ? '' : `  -> ${d}`}`); };
const near = (a, b, eps = 0.0011) => Math.abs(a - b) < eps;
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
const H = 'name,state,kcal,protein_g,fat_g,carbs_g,fiber_g,fdc_id,density_g_ml,portions,tags';
const ROWS = ['Corn tortilla,otro,218,5.7,2.9,44.6,6.3,9101,,tortilla:24,', 'Pork loin,cocido,143,26,3.5,0,0,9102,,,', 'Cilantro,crudo,23,2.1,0.5,3.7,2.8,9103,,,', 'Egg,cocido,155,12.6,10.6,1.1,0,9104,,large:50,'];
writeFileSync(`${OUT}/p.csv`, `${H}${NL}${ROWS.join(NL)}${NL}`);
const ld = spawnSync('python', ['tools/load_ingredients.py', '--base', BASE, '--csv', `${OUT}/p.csv`, '--dataset', 'mptest', '--source', 'test', '--version', '1', '--apply'],
  { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });
check('setup: 4 test ingredients loaded', ld.status === 0, ld.stderr);
const ing = {};
for (const x of (await api(`/api/collections/ingredients/records?perPage=50&filter=${encodeURIComponent('dataset = "mptest"')}`)).json.items) ing[x.fdc_id] = x.id;
const line = (ingredient, amount, unit) => ({ ingredient, amount, unit });
const mkDish = (name, items, token = N, nid = NID) => api('/api/collections/dishes/records', { method: 'POST', token, body: { nutritionist: nid, name, serving_unit: 'taco', multi_serving: true, items } });
// taco = 24 g tortilla + 50 g pork + 10 g cilantro = 126.12 kcal; huevo = 2 large eggs = 155 kcal
const taco = (await mkDish('Taco mp', [line(ing[9101], 1, 'tortilla'), line(ing[9102], 50, 'g'), line(ing[9103], 10, 'g')])).json;
const huevo = (await mkDish('Huevo mp', [line(ing[9104], 2, 'large')])).json;
check('setup: the recipes are 126.12 and 155 kcal', near(taco?.nutrition?.kcal, 126.12) && near(huevo?.nutrition?.kcal, 155));
const L = (dish, servings) => ({ dish, servings });
const mk = (body, token = N) => api('/api/collections/meal_plans/records', { method: 'POST', token, body: { nutritionist: NID, ...body } });
const upd = (id, body, token = N) => api(`/api/collections/meal_plans/records/${id}`, { method: 'PATCH', token, body });

// M1 totals with the diet arithmetic
let r = await mk({ name: '  Plan A  ', meals: { 1: { breakfast: '', lunch: 'Ensalada grande' } }, plan: { 1: { breakfast: [L(taco.id, 3)] } }, plan_calc: { days: { 1: { total: { kcal: 1 } } } } });
const A1 = r.json;
const d1 = A1?.plan_calc?.days?.['1'];
check('M1 "Taco × 3" at breakfast + text at lunch: the server stores 378.36 kcal for the slot and the day; the day is flagged partial (free text)',
  r.status === 200 && d1 && near(d1.slots.breakfast.kcal, 378.36) && near(d1.total.kcal, 378.36) && d1.free_text === true, r.raw.slice(0, 300));
check('M1 numbers a client sends are replaced (plan_calc 1 kcal ignored); the line carries the recipe name; the name is trimmed; 2 colaciones by default; active',
  r.status === 200 && A1.plan['1'].breakfast[0].name === 'Taco mp' && A1.name === 'Plan A' && A1.snacks === 2 && !A1.archived_at, JSON.stringify(A1 && [A1.name, A1.snacks, A1.archived_at]));

// M2 refusals
const bad = {
  'a second day in meals': await mk({ name: 'Dos días', meals: { 1: { lunch: 'x' }, 2: { lunch: 'y' } } }),
  'a second day in the recipes': await mk({ name: 'Dos días b', meals: { 1: { lunch: 'x' } }, plan: { 2: { lunch: [L(huevo.id, 1)] } } }),
  'an empty day (no text, no recipe)': await mk({ name: 'Vacío', meals: { 1: { lunch: '   ' } }, plan: {} }),
  'the same name again': await mk({ name: 'Plan A', meals: { 1: { lunch: 'x' } } }),
  'servings 21': await mk({ name: 'Mucho', plan: { 1: { lunch: [L(huevo.id, 21)] } } }),
  'a bad meal name': await mk({ name: 'Raro', meals: { 1: { brunch: 'x' } }, plan: { 1: { brunch: [L(huevo.id, 1)] } } }),
};
check('M2 refused: a second day, an empty day, a repeated name, 21 servings, an unknown meal',
  Object.values(bad).every((x) => x.status === 400), Object.entries(bad).map(([k, v]) => `${k}=${v.status}`).join(' '));
check('M2 the one-day and empty-day refusals say why in Spanish',
  /un solo día/.test(bad['a second day in meals'].raw) && /al menos una comida/.test(bad['an empty day (no text, no recipe)'].raw), bad['a second day in meals'].raw.slice(0, 160));

// M3 other people
await createNutritionist(BASE, { name: 'Otra', email: 'otra-mp@test.local', password: 'OtraMp123456' });
const O = (await api('/api/collections/nutritionists/auth-with-password', { method: 'POST', token: null, body: { identity: 'otra-mp@test.local', password: 'OtraMp123456' } })).json;
const theirs = (await mkDish('Ajena mp', [line(ing[9104], 1, 'large')], O.token, O.record.id)).json;
const otherList = await api('/api/collections/meal_plans/records', { token: O.token });
const otherView = await api(`/api/collections/meal_plans/records/${A1.id}`, { token: O.token });
const otherEdit = await upd(A1.id, { name: 'Robado' }, O.token);
const otherDel = await api(`/api/collections/meal_plans/records/${A1.id}`, { method: 'DELETE', token: O.token });
const otherCreateForMe = await mk({ name: 'Para otra', meals: { 1: { lunch: 'x' } } }, O.token);
const useTheirDish = await mk({ name: 'Con ajena', plan: { 1: { lunch: [L(theirs.id, 1)] } } });
const filterProbe = await api(`/api/collections/meal_plans/records?filter=${encodeURIComponent('name ~ "Plan"')}`, { token: O.token });
check('M3 another nutritionist: lists 0, cannot read, edit or delete my plan, cannot create one in my name; I cannot use her recipe',
  otherList.status === 200 && otherList.json.items.length === 0 && otherView.status === 404 && otherEdit.status === 404 && otherDel.status === 404
  && otherCreateForMe.status >= 400 && useTheirDish.status === 400 && filterProbe.json.items.length === 0,
  [otherList.json?.items?.length, otherView.status, otherEdit.status, otherDel.status, otherCreateForMe.status, useTheirDish.status, filterProbe.json?.items?.length].join(' '));
const patList = await api('/api/collections/meal_plans/records', { token: A });
const patView = await api(`/api/collections/meal_plans/records/${A1.id}`, { token: A });
const patCreate = await api('/api/collections/meal_plans/records', { method: 'POST', token: A, body: { nutritionist: NID, name: 'Paciente', meals: { 1: { lunch: 'x' } } } });
const anon = await api('/api/collections/meal_plans/records', { token: null });
check('M3 a patient and an anonymous visitor: list 0, cannot read or create plans',
  patList.status === 200 && patList.json.items.length === 0 && patView.status === 404 && patCreate.status >= 400 && anon.json?.items?.length === 0,
  [patList.json?.items?.length, patView.status, patCreate.status, anon.status, anon.json?.items?.length].join(' '));

// M4 archive / restore: the server's time; the first archive time is kept
r = await upd(A1.id, { archived_at: '2000-01-01 00:00:00.000Z' });
const at1 = r.json?.archived_at;
const recent = at1 && Math.abs(Date.parse(at1.replace(' ', 'T')) - Date.now()) < 5 * 60 * 1000;
r = await upd(A1.id, { archived_at: '2001-01-01 00:00:00.000Z' });
const kept = r.json?.archived_at === at1;
r = await upd(A1.id, { archived_at: '' });
check('M4 archiving stamps the server time (not the 2000 date sent), a second archive keeps the first time, "" restores', recent && kept && r.status === 200 && !r.json.archived_at, `${at1} ${kept} ${r.json?.archived_at}`);

// M5 deleted recipe (template rule): the plan keeps the snapshot but cannot be saved until the line is removed
const temp = (await mkDish('Temporal mp', [line(ing[9104], 1, 'large')])).json;
const B = (await mk({ name: 'Plan B', meals: { 1: { dinner: 'Sopa' } }, plan: { 1: { breakfast: [L(temp.id, 2)], lunch: [L(huevo.id, 1)] } } })).json;
await api(`/api/collections/dishes/records/${temp.id}`, { method: 'DELETE' });
const readB = await api(`/api/collections/meal_plans/records/${B.id}`);
const saveB = await upd(B.id, { name: 'Plan B2' });
const fixB = await upd(B.id, { name: 'Plan B2', plan: { 1: { lunch: [L(huevo.id, 1)] } } });
check('M5 a deleted recipe: the plan still reads with its snapshot; saving is refused with "fue borrada"; removing the line saves (155 kcal)',
  readB.status === 200 && readB.json.plan['1'].breakfast[0].name === 'Temporal mp' && saveB.status === 400 && /fue borrada/.test(saveB.raw) && fixB.status === 200 && near(fixB.json.plan_calc.days['1'].total.kcal, 155),
  [readB.status, saveB.status, saveB.raw.slice(0, 120), fixB.status].join(' | '));

// M6 colaciones decide which snack slots count (same rule as diets): snack_night is hidden with 2, counted with 3
const C = (await mk({ name: 'Plan C', plan: { 1: { snack_night: [L(huevo.id, 1)], lunch: [L(taco.id, 1)] } } })).json;
const C3 = await upd(C.id, { snacks: 3 });
check('M6 2 colaciones: a recipe in "Colación nocturna" does not count (126.12); with 3 it does (281.12)',
  near(C.plan_calc.days['1'].total.kcal, 126.12) && near(C3.json?.plan_calc?.days?.['1']?.total?.kcal, 281.12), JSON.stringify([C.plan_calc?.days, C3.json?.plan_calc?.days]));

// M7 a recipe changed later: the plan keeps its numbers until "Actualizar" (plan_refresh), like diets
await api(`/api/collections/dishes/records/${huevo.id}`, { method: 'PATCH', body: { items: [line(ing[9104], 1, 'large')] } });
const same = await upd(B.id, { notes: 'x' });
const refreshed = await upd(B.id, { plan_refresh: 'all' });
check('M7 the recipe changed to 77.5 kcal: the saved plan keeps 155 until plan_refresh, then shows 77.5',
  near(same.json?.plan_calc?.days?.['1']?.total?.kcal, 155) && near(refreshed.json?.plan_calc?.days?.['1']?.total?.kcal, 77.5), [same.json?.plan_calc?.days?.['1']?.total?.kcal, refreshed.json?.plan_calc?.days?.['1']?.total?.kcal].join(' '));

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
process.exit(ok === results.length ? 0 : 1);
