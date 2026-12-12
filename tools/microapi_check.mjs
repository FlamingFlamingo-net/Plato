// Micronutrients on the server (spec "Feature: Nutrient breakdown (tables + pie charts) and recipe photos", s2): recipes sum the 10
// shared micronutrients per serving and list the incomplete ones; diets and meal plans add them per meal and per day; an ingredient
// reload recalculates them; patients never receive them (numbers switch on or off).
// Usage: node tools/microapi_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER)
import { superuser } from './admin.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const [BASE, TOKENS, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const t = JSON.parse(readFileSync(TOKENS, 'utf8'));
const results = [];
const check = (n, ok, d = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${ok ? '' : `  -> ${d}`}`); };
const near = (a, b, eps = 0.0011) => Math.abs(Number(a) - b) < eps;
const N = t.nutritionist.token, NID = t.nutritionist.record.id, A = t.ana.token, anaId = t.ana_id;
const NL = String.fromCharCode(10);
const SU = await superuser(BASE, process.env.PB_CONTAINER || 'pb-check');
async function api(path, { method = 'GET', body, token = N } = {}) {
  const r = await fetch(`${BASE}${path}`, { method, headers: { ...(token ? { Authorization: token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const raw = await r.text(); let json = null; try { json = JSON.parse(raw); } catch {}
  return { status: r.status, json, raw };
}
// X has all 10 micronutrients; Y has all but vitamin C (per 100 g)
const H = 'name,state,kcal,protein_g,fat_g,carbs_g,fiber_g,fdc_id,density_g_ml,portions,tags,extra:sodium_mg,extra:sugars_g,extra:saturated_fat_g,extra:cholesterol_mg,extra:calcium_mg,extra:iron_mg,extra:potassium_mg,extra:vitamin_a_ug,extra:vitamin_c_mg,extra:folate_ug';
const load = (ySodium, version) => {
  writeFileSync(`${OUT}/m.csv`, [H, 'Micro X,crudo,23,2.9,0.4,3.6,2.2,9201,,,,200,1,0.5,0,100,2,500,300,10,50', `Micro Y,cocido,100,5,3,12,1,9202,,,,${ySodium},4,2,20,10,1,100,0,,5`].join(NL) + NL);
  return spawnSync('python', ['tools/load_ingredients.py', '--base', BASE, '--csv', `${OUT}/m.csv`, '--dataset', 'micro', '--source', 'test', '--version', version, '--apply'],
    { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });
};
check('setup: 2 test ingredients with micronutrients loaded', load(50, '1').status === 0);
const ing = {};
for (const x of (await api(`/api/collections/ingredients/records?perPage=50&filter=${encodeURIComponent('dataset = "micro"')}`)).json.items) ing[x.fdc_id] = x.id;
const mkDish = (name, items) => api('/api/collections/dishes/records', { method: 'POST', body: { nutritionist: NID, name, serving_unit: 'plato', items } });

// R1: D1 = 50 g X + 200 g Y (hand-calculated per serving)
const D1 = (await mkDish('Micro mezcla', [{ ingredient: ing[9201], amount: 50, unit: 'g' }, { ingredient: ing[9202], amount: 200, unit: 'g' }])).json;
const m1 = D1?.nutrition?.micros || {};
const want1 = { sodium_mg: 200, sugars_g: 8.5, saturated_fat_g: 4.25, cholesterol_mg: 40, calcium_mg: 70, iron_mg: 3, potassium_mg: 450, vitamin_a_ug: 150, vitamin_c_mg: 5, folate_ug: 35 };
check('R1 a recipe of 50 g X + 200 g Y: all 10 micronutrients equal the hand calculation per serving',
  Object.entries(want1).every(([k, v]) => near(m1[k], v)), JSON.stringify(m1));
check('R1 vitamin C is "incomplete" (Y has no value) and nothing else is', JSON.stringify(D1?.nutrition?.micros_incomplete) === '["vitamin_c_mg"]', JSON.stringify(D1?.nutrition?.micros_incomplete));
const D2 = (await mkDish('Micro solo X', [{ ingredient: ing[9201], amount: 100, unit: 'g' }])).json;
check('R1 a recipe of 100 g X: sodium 200, vitamin C 10, nothing incomplete', near(D2?.nutrition?.micros?.sodium_mg, 200) && near(D2?.nutrition?.micros?.vitamin_c_mg, 10) && JSON.stringify(D2?.nutrition?.micros_incomplete) === '[]', JSON.stringify(D2?.nutrition));
const fake = await api(`/api/collections/dishes/records/${D2.id}`, { method: 'PATCH', body: { nutrition: { kcal: 1, micros: { sodium_mg: 1 } } } });
check('R1 micronutrients a client sends are ignored (the server keeps its own)', near(fake.json?.nutrition?.micros?.sodium_mg, 200), JSON.stringify(fake.json?.nutrition?.micros));

// R2: a diet day adds them up per meal and per day
const [diet] = (await api(`/api/collections/diets/records?filter=${encodeURIComponent(`patient = '${anaId}'`)}`)).json.items;
const saved = await api(`/api/collections/diets/records/${diet.id}`, { method: 'PATCH', body: { meals: { 1: { breakfast: '', lunch: '' } }, plan: { 1: { breakfast: [{ dish: D1.id, servings: 2 }], lunch: [{ dish: D2.id, servings: 1 }] } } } });
const day = saved.json?.plan_calc?.days?.['1'];
check('R2 diet Monday: breakfast (D1 × 2) sodium 400; the day 600 mg sodium, vitamin C 20 (incomplete), folate 120 (2 × 35 + 50)',
  near(day?.slots?.breakfast?.micros?.sodium_mg, 400) && near(day?.total?.micros?.sodium_mg, 600) && near(day?.total?.micros?.vitamin_c_mg, 20) && near(day?.total?.micros?.folate_ug, 120)
  && JSON.stringify(day?.total?.micros_incomplete) === '["vitamin_c_mg"]' && JSON.stringify(day?.slots?.lunch?.micros_incomplete) === '[]' && !day?.total?.micros_stale, JSON.stringify(day));
const mp = await api('/api/collections/meal_plans/records', { method: 'POST', body: { nutritionist: NID, name: 'Plan micro', plan: { 1: { dinner: [{ dish: D2.id, servings: 3 }] } } } });
check('R2 a meal plan (D2 × 3): day sodium 600, potassium 1500, nothing incomplete', near(mp.json?.plan_calc?.days?.['1']?.total?.micros?.sodium_mg, 600) && near(mp.json?.plan_calc?.days?.['1']?.total?.micros?.potassium_mg, 1500)
  && JSON.stringify(mp.json?.plan_calc?.days?.['1']?.total?.micros_incomplete) === '[]', mp.raw.slice(0, 300));

// R3: patients never receive micronutrients
const off = await api(`/api/collections/diets/records/${diet.id}`, { token: A });
await api(`/api/collections/patients/records/${anaId}`, { method: 'PATCH', body: { show_numbers: true } });
const on = await api(`/api/collections/diets/records/${diet.id}`, { token: A });
check('R3 the patient (numbers off) gets no plan_calc; (numbers on) gets kcal and macros but no micronutrient anywhere',
  off.status === 200 && !off.json.plan_calc && on.status === 200 && near(on.json?.plan_calc?.days?.['1']?.total?.kcal, saved.json.plan_calc.days['1'].total.kcal) && !/micros|sodium|vitamin|folate/.test(on.raw), on.raw.slice(0, 200));
const mine = await api(`/api/collections/diets/records/${diet.id}`);
check('R3 the nutritionist still gets the micronutrients of the same diet', near(mine.json?.plan_calc?.days?.['1']?.total?.micros?.sodium_mg, 600));

// R4: an ingredient reload recalculates the recipe; the saved diet keeps its snapshot until "Actualizar"
check('R4 setup: Y reloaded with 60 mg sodium', load(60, '2').status === 0);
const D1b = (await api(`/api/collections/dishes/records/${D1.id}`)).json;
check('R4 the recipe is recalculated: sodium 100 + 120 = 220, marked "Valores actualizados"', near(D1b.nutrition?.micros?.sodium_mg, 220) && !!D1b.values_updated_at, JSON.stringify([D1b.nutrition?.micros?.sodium_mg, D1b.values_updated_at]));
const keep = await api(`/api/collections/diets/records/${diet.id}`, { method: 'PATCH', body: { title: 'x' } });
const upd = await api(`/api/collections/diets/records/${diet.id}`, { method: 'PATCH', body: { plan_refresh: 'all' } });
check('R4 the diet keeps 600 until "Actualizar" (plan_refresh), then shows 640 (2 × 220 + 200)', near(keep.json?.plan_calc?.days?.['1']?.total?.micros?.sodium_mg, 600) && near(upd.json?.plan_calc?.days?.['1']?.total?.micros?.sodium_mg, 640),
  [keep.json?.plan_calc?.days?.['1']?.total?.micros?.sodium_mg, upd.json?.plan_calc?.days?.['1']?.total?.micros?.sodium_mg].join(' '));

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
process.exit(ok === results.length ? 0 : 1);
