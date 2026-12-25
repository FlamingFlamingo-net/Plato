// Recipe photos (spec "Feature: Nutrient breakdown (tables + pie charts) and recipe photos", s1): upload, private file (other
// nutritionist / patient / guest cannot load it), numbers untouched by a photo-only save, remove; the builder, the Recetas list
// thumbnail, the "Agregar receta" search thumbnail, phone width.
// Usage: node tools/dishphoto_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER; PHOTO = a jpg)
import { launch } from './cdp.mjs';
import { createNutritionist, superuser } from './admin.mjs';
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
const api = async (path, { method = 'GET', body, token = N, form } = {}) => {
  const r = await fetch(`${BASE}${path}`, { method, headers: { ...(token ? { Authorization: token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: form || (body ? JSON.stringify(body) : undefined) });
  const raw = await r.text(); let json = null; try { json = JSON.parse(raw); } catch {}
  return { status: r.status, json, raw };
};
const SU = await superuser(BASE, process.env.PB_CONTAINER || 'pb-check');
writeFileSync(`${OUT}/p.csv`, `name,state,kcal,protein_g,fat_g,carbs_g,fiber_g,fdc_id,density_g_ml,portions,tags${NL}Corn tortilla,otro,218,5.7,2.9,44.6,6.3,9101,,tortilla:24,${NL}Pork loin,cocido,143,26,3.5,0,0,9102,,,${NL}`);
spawnSync('python', ['tools/load_ingredients.py', '--base', BASE, '--csv', `${OUT}/p.csv`, '--dataset', 'dphoto', '--source', 'test', '--version', '1', '--apply'], { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });
const ing = {};
for (const x of (await api(`/api/collections/ingredients/records?perPage=50&filter=${encodeURIComponent('dataset = "dphoto"')}`)).json.items) ing[x.fdc_id] = x.id;
const items = [{ ingredient: ing[9101], amount: 1, unit: 'tortilla' }, { ingredient: ing[9102], amount: 50, unit: 'g' }];
const dish = (await api('/api/collections/dishes/records', { method: 'POST', body: { nutritionist: NID, name: 'Taco con foto', serving_unit: 'taco', items } })).json;
const photoForm = () => { const fd = new FormData(); fd.append('photo', new Blob([readFileSync(process.env.PHOTO)], { type: 'image/jpeg' }), 'taco.jpg'); return fd; };
const fileToken = async (token) => (await api('/api/files/token', { method: 'POST', token })).json?.token;
const fileStatus = async (rec, tok) => (await fetch(`${BASE}/api/files/dishes/${rec.id}/${rec.photo}${tok ? `?token=${tok}` : ''}`)).status;

// ---- server
let withPhoto;
await step('S1', async () => {
  const up = await api(`/api/collections/dishes/records/${dish.id}`, { method: 'PATCH', form: photoForm() });
  withPhoto = up.json;
  check('S1 a recipe takes one photo; saving only the photo keeps its numbers and ingredients', up.status === 200 && !!withPhoto?.photo
    && JSON.stringify(withPhoto.nutrition) === JSON.stringify(dish.nutrition) && withPhoto.computed_at === dish.computed_at && withPhoto.items.length === 2, `${up.status} ${up.raw.slice(0, 160)}`);
  const ownerSees = await fileStatus(withPhoto, await fileToken(N));
  await createNutritionist(BASE, { name: 'Otra foto', email: 'otra-foto@test.local', password: 'OtraFoto12345' });
  const O = (await api('/api/collections/nutritionists/auth-with-password', { method: 'POST', token: null, body: { identity: 'otra-foto@test.local', password: 'OtraFoto12345' } })).json;
  const other = await fileStatus(withPhoto, await fileToken(O.token));
  const patient = await fileStatus(withPhoto, await fileToken(A));
  const guest = await fileStatus(withPhoto, null);
  check('S1 the photo is private: the owner loads it (200); another nutritionist, a patient and a guest cannot (404)', ownerSees === 200 && other === 404 && patient === 404 && guest === 404, `${ownerSees} ${other} ${patient} ${guest}`);
  const bad = new FormData(); bad.append('photo', new Blob(['not an image'], { type: 'text/plain' }), 'x.txt');
  const refused = await api(`/api/collections/dishes/records/${dish.id}`, { method: 'PATCH', form: bad });
  check('S1 a file that is not JPG/PNG/WebP is refused', refused.status === 400, `${refused.status}`);
  const asPatient = await api(`/api/collections/dishes/records/${dish.id}`, { token: A });
  check('S1 a patient cannot read the recipe at all (so no photo name either)', asPatient.status === 404, `${asPatient.status}`);
});

// ---- screens
const browser = await launch({ port: 9379, profileDir: `${OUT}/chrome-profile` });
async function open(path, w = 1366, hh = 900, mobile = false) {
  const p = await browser.newPage({ width: w, height: hh, mobile });
  await p.goto(`${BASE}/manifest.webmanifest`);
  await p.eval(`localStorage.setItem('plato.auth', ${JSON.stringify(JSON.stringify({ token: N, record: t.nutritionist.record, collection: 'nutritionists' }))})`);
  await p.goto(`${BASE}${path}`);
  return p;
}
const imgOk = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].some((i) => i.complete && i.naturalWidth > 0)`;

await step('U1', async () => {
  const p = await open('/dishes.html');
  await p.waitFor(`document.querySelector('#list li.plato-dish[data-id="${dish.id}"]')`, 15000);
  await p.waitFor(imgOk(`#list li.plato-dish[data-id="${dish.id}"] img.plato-dish-thumb`), 10000);
  check('U1 the Recetas list shows the photo as a thumbnail next to the name', true);
  const box = (sel) => p.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); const n = e.closest('li').querySelector('h3, strong, .plato-dish-name'); return { w: Math.round(r.width), h: Math.round(r.height), nameX: n ? Math.round(n.getBoundingClientRect().left - e.closest('li').getBoundingClientRect().left) : null }; })()`);
  const withPhoto = await box(`#list li.plato-dish[data-id="${dish.id}"] img.plato-dish-thumb`);
  await p.click(`#list li.plato-dish[data-id="${dish.id}"] [data-action="edit"]`);
  await p.waitFor(`document.getElementById('dish-dialog')?.open`);
  await p.waitFor(imgOk('#dish-photo-preview'), 10000);
  check('U1 "Editar" shows the photo with "Cambiar foto" and "Quitar foto"', await p.eval(`/Cambiar foto/.test(document.getElementById('dish-photo-pick').textContent) && !document.getElementById('dish-photo-remove').hidden`));
  await p.click('#dish-photo-remove');
  await p.click('#dish-save');
  await p.waitFor(`!document.getElementById('dish-dialog')`, 10000);
  const after = (await api(`/api/collections/dishes/records/${dish.id}`)).json;
  check('U1 "Quitar foto" + Guardar removes the photo; the list shows no thumbnail', !after.photo && await p.eval(`!document.querySelector('#list li.plato-dish[data-id="${dish.id}"] img')`), JSON.stringify(after.photo));
  await p.waitFor(`!!document.querySelector('#list li.plato-dish[data-id="${dish.id}"] .plato-dish-nophoto')`, 10000);
  const placeholder = await box(`#list li.plato-dish[data-id="${dish.id}"] .plato-dish-nophoto`);
  check('U1 with no photo, a plate icon takes the place of the photo: same size, the name starts at the same spot (owner 2026-12-23)',
    placeholder && withPhoto && placeholder.w === withPhoto.w && placeholder.h === withPhoto.h && placeholder.nameX === withPhoto.nameX
    && await p.eval(`!!document.querySelector('#list li.plato-dish[data-id="${dish.id}"] .plato-dish-nophoto svg') && document.querySelector('#list li.plato-dish[data-id="${dish.id}"] .plato-dish-nophoto').getAttribute('aria-hidden') === 'true'`),
    JSON.stringify({ withPhoto, placeholder }));
  await p.screenshot(`${OUT}/nophoto-1366.png`, { full: false });
});

await step('U2', async () => {
  const p = await open('/dishes.html');
  await p.waitFor(`!!document.getElementById('new-dish')`, 15000);
  await sleep(500);
  await p.click('#new-dish');
  await p.waitFor(`document.getElementById('dish-dialog')?.open`);
  await p.fill('#dish-name', 'Tostada con foto');
  await p.fill('#dish-unit', 'pieza');
  await p.fill('#dish-ing-q', 'pork');
  await p.waitFor(`!!document.querySelector('#dish-results .plato-dish-result')`);
  await p.click('#dish-results .plato-dish-result');
  await p.setFile('#dish-photo-input', process.env.PHOTO.replaceAll('/', '\\'));
  await p.waitFor(imgOk('#dish-photo-preview'), 10000);
  await p.click('#dish-save');
  await p.waitFor(`!document.getElementById('dish-dialog')`, 15000);
  const [made] = (await api(`/api/collections/dishes/records?filter=${encodeURIComponent('name = "Tostada con foto"')}`)).json.items;
  check('U2 a NEW recipe saved with a picked photo stores the photo', !!made?.photo, JSON.stringify(made && made.photo));
  // the diet editor's "Agregar receta" search shows the thumbnail
  const q = await open(`/patient.html?id=${anaId}`);
  await q.waitFor(`document.getElementById('t-diet')`, 20000); await q.click('#t-diet');
  await q.waitFor(`document.getElementById('meal-fields')?.children.length > 0`, 15000);
  await q.click('.plato-plan-slot[data-slot="breakfast"] [data-action="add-dish"]');
  await q.fill('.plato-plan-slot[data-slot="breakfast"] input[type=search]', 'tostada');
  await q.waitFor(imgOk('.plato-plan-slot[data-slot="breakfast"] .plato-dish-result img.plato-dish-result-thumb'), 10000);
  check('U2 the diet editor\'s "Agregar receta" search shows the recipe photo next to its name', true);
});

for (const [w, hh] of [[320, 640], [390, 844]]) {
  await step(`W${w}`, async () => {
    const p = await open('/dishes.html', w, hh, true);
    await p.waitFor(imgOk('#list img.plato-dish-thumb'), 15000);
    const listFits = await p.eval(`document.documentElement.scrollWidth <= innerWidth && innerWidth <= ${w} + 1`);
    await p.screenshot(`${OUT}/list-${w}.png`, { full: false });
    await p.eval(`[...document.querySelectorAll('#list li.plato-dish')].find((li) => li.querySelector('img'))?.querySelector('[data-action="edit"]').click()`);
    await p.waitFor(imgOk('#dish-photo-preview'), 10000);
    await p.eval(`document.getElementById('dish-photo-preview').scrollIntoView()`);
    const r = await p.eval(`(() => { const i = document.getElementById('dish-photo-preview').getBoundingClientRect(); const b = [...document.querySelectorAll('#dish-photo-pick, #dish-photo-remove')].map((x) => x.getBoundingClientRect().right);
      return { img: i.right <= ${w} + 0.5 && i.width > 100, btns: b.every((x) => x <= ${w} + 0.5), page: document.documentElement.scrollWidth <= innerWidth }; })()`);
    check(`W ${w}px: list thumbnail and the builder's photo + buttons fit (no sideways scroll)`, listFits && r.img && r.btns && r.page, JSON.stringify({ listFits, ...r }));
    await p.screenshot(`${OUT}/builder-${w}.png`, { full: false });
  });
}

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
await browser.close(); process.exit(ok === results.length ? 0 : 1);
