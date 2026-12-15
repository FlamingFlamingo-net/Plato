// "Escribir la receta" on screen (spec Feature: "Escribir la receta"): text → review rows → builder lines → saved recipe = server.
// Usage: node tools/textrecipe_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER)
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
const N = t.nutritionist.token;
const NL = String.fromCharCode(10);
const SU = await superuser(BASE, process.env.PB_CONTAINER || 'pb-check');
const api = async (path) => (await fetch(`${BASE}${path}`, { headers: { Authorization: N } })).json();
// invented foods (kcal per 100 g); the hand calculation below uses them
writeFileSync(`${OUT}/f.csv`, ['name,state,kcal,protein_g,fat_g,carbs_g,fiber_g,fdc_id,density_g_ml,portions,tags',
  'Tortilla de maíz prueba,otro,200,5,2,40,3,9501,,pieza:30;equivalente:30,', 'Pechuga de pollo prueba asada,cocido,150,30,3,0,0,9502,,,',
  'Frijol prueba cocido,cocido,100,7,1,18,6,9503,,taza:170,', 'Frijol prueba crudo,crudo,330,21,1,60,15,9504,,taza:190,',
  'Aceite prueba,otro,900,0,100,0,0,9505,0.92,cucharadita:5,', 'Jitomate prueba,otro,20,1,0,4,1,9506,,,'].join(NL) + NL);
const ld = spawnSync('python', ['tools/load_ingredients.py', '--base', BASE, '--csv', `${OUT}/f.csv`, '--dataset', 'txr', '--source', 'test', '--version', '1', '--apply'], { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });
check('setup: 6 invented foods loaded', ld.status === 0, (ld.stdout + ld.stderr).slice(-300));

const browser = await launch({ port: 9383, profileDir: `${OUT}/chrome-profile` });
async function open(w = 1366, hh = 900, mobile = false) {
  const p = await browser.newPage({ width: w, height: hh, mobile });
  await p.goto(`${BASE}/manifest.webmanifest`);
  await p.eval(`localStorage.setItem('plato.auth', ${JSON.stringify(JSON.stringify({ token: N, record: t.nutritionist.record, collection: 'nutritionists' }))})`);
  await p.goto(`${BASE}/dishes.html`);
  await p.waitFor(`!!document.getElementById('new-dish')`, 15000); await sleep(400);
  await p.click('#new-dish');
  await p.waitFor(`document.getElementById('dish-dialog')?.open`);
  return p;
}
const rowsOf = (p) => p.eval(`[...document.querySelectorAll('#dish-text-rows .plato-tx-row')].map((li) => ({ said: li.querySelector('.plato-tx-said').textContent,
  status: li.querySelector('[data-status]').dataset.status, food: li.querySelector('select[id$=-food]')?.selectedOptions[0]?.textContent || null,
  amount: li.querySelector('input[id$=-amount]')?.value ?? null, unit: li.querySelector('select[id$=-unit]')?.value ?? null }))`);
const TEXT = '2 tortillas de maíz prueba, 80 g de pechuga de pollo prueba asada, 1/2 taza de frijoles prueba cocidos, 1 cucharadita de aceite prueba, sal al gusto';

await step('T1', async () => {
  const p = await open();
  await p.click('#dish-text-open');
  await p.waitFor(`!document.getElementById('dish-text').hidden`);
  await p.fill('#dish-text-in', TEXT);
  await p.click('#dish-text-read');
  await p.waitFor(`document.querySelectorAll('#dish-text-rows .plato-tx-row').length === 5`, 5000);
  const r = await rowsOf(p);
  check('T1 "Leer" gives 5 rows: tortilla 2 pieza, pollo 80 g, frijol cocido 0.5 taza, aceite 1 cucharadita (all ✓)',
    /Tortilla de maíz prueba/.test(r[0].food) && r[0].amount === '2' && r[0].unit === 'pieza' && r[0].status === 'ok'
    && /Pechuga/.test(r[1].food) && r[1].amount === '80' && r[1].unit === 'g' && r[1].status === 'ok'
    && /Frijol prueba cocido/.test(r[2].food) && r[2].amount === '0.5' && r[2].unit === 'taza' && r[2].status === 'ok'
    && /Aceite prueba/.test(r[3].food) && r[3].unit === 'cucharadita' && r[3].status === 'ok', JSON.stringify(r));
  check('T1 "sal al gusto" is red ("falta cantidad" or "sin coincidencia") and "Agregar" is off, saying 1 row is missing',
    r[4].status !== 'ok' && await p.eval(`document.getElementById('dish-text-add').disabled && /Falta(n)? 1 renglón/.test(document.getElementById('dish-text-state').textContent)`),
    JSON.stringify([r[4], await p.eval(`document.getElementById('dish-text-state').textContent`)]));
  await p.screenshot(`${OUT}/review-1366.png`, { full: false });
  await p.click('#dish-text-rows .plato-tx-row:last-child [data-action="tx-remove"]');
  check('T2 removing the red row turns "Agregar a la receta (4)" on', await p.eval(`!document.getElementById('dish-text-add').disabled && document.getElementById('dish-text-add').textContent === 'Agregar a la receta (4)'`));
  await p.click('#dish-text-add');
  await sleep(300);
  check('T2 the 4 lines appear in the builder, the panel closes, the "Nutrientes" box shows',
    await p.eval(`document.querySelectorAll('#dish-lines .plato-dish-line').length === 4 && document.getElementById('dish-text').hidden && !!document.getElementById('dish-nutrients')`));
  // hand calculation: 60 g tortilla (120 kcal) + 80 g pollo (120) + 85 g frijol (85) + 5 g aceite (45) = 370 kcal
  check('T2 screen total = hand calculation (370 kcal)', /370 kcal/.test(await p.eval(`document.getElementById('dish-totals-text').textContent`)), await p.eval(`document.getElementById('dish-totals-text').textContent`));
  await p.fill('#dish-name', 'Receta escrita'); await p.fill('#dish-unit', 'plato');
  await p.click('#dish-save');
  await p.waitFor(`!document.getElementById('dish-dialog')`, 15000);
  const [d] = (await api(`/api/collections/dishes/records?filter=${encodeURIComponent('name = "Receta escrita"')}`)).items;
  check('T2 saved: the server computed 370 kcal and kept the units (pieza, g, taza, cucharadita)', d && Math.abs(d.nutrition.kcal - 370) < 1e-6 && d.items.map((x) => x.unit).join() === 'pieza,g,taza,cucharadita', JSON.stringify(d?.items));
});

await step('T3', async () => {
  const p = await open();
  await p.click('#new-dish').catch(() => {});
  // an existing line first: it stays, the new ones go after it
  await p.fill('#dish-ing-q', 'Jitomate prueba');
  await p.waitFor(`!!document.querySelector('#dish-results .plato-dish-result')`);
  await p.click('#dish-results .plato-dish-result');
  await p.click('#dish-text-open');
  await p.fill('#dish-text-in', '2 jitomates prueba' + NL + '1 taza de frijoles prueba' + NL + '3 cucharadas de zzqx');
  await p.click('#dish-text-read');
  await p.waitFor(`document.querySelectorAll('#dish-text-rows .plato-tx-row').length === 3`, 5000);
  const r = await rowsOf(p);
  check('T3 a unit the food lacks → "unidad"; raw/cooked tie → "revisar"; an unknown word → "sin coincidencia"',
    r[0].status === 'unidad' && r[1].status === 'revisar' && r[2].status === 'ninguna', JSON.stringify(r));
  await p.eval(`(() => { const s = document.querySelector('#dish-text-rows .plato-tx-row:first-child select[id$=-unit]'); s.value = 'g'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await p.click('#dish-text-rows .plato-tx-row:nth-child(2) [data-action="tx-confirm"]');
  await p.click('#dish-text-rows .plato-tx-row:nth-child(3) [data-action="tx-manual"]');
  const after = await rowsOf(p);
  check('T3 picking "g", "Es correcto", and "Buscar a mano" (moves the words to the search box) fix all three',
    after.length === 2 && after.every((x) => x.status === 'ok') && await p.eval(`document.getElementById('dish-ing-q').value === 'zzqx' && document.activeElement.id === 'dish-ing-q'`), JSON.stringify(after));
  await p.click('#dish-text-add');
  await sleep(200);
  check('T3 the existing line stays first; the 2 new lines go after it', await p.eval(`(() => { const n = [...document.querySelectorAll('#dish-lines .plato-dish-line strong')].map((s) => s.textContent); return n.length === 3 && n[0] === 'Jitomate prueba' && n[1] === 'Jitomate prueba' && /Frijol prueba/.test(n[2]); })()`));
});

for (const [w, hh] of [[320, 700], [390, 844]]) {
  await step(`W${w}`, async () => {
    const p = await open(w, hh, true);
    await p.click('#dish-text-open');
    await p.fill('#dish-text-in', TEXT + ', 2 jitomates prueba');
    await p.click('#dish-text-read');
    await p.waitFor(`document.querySelectorAll('#dish-text-rows .plato-tx-row').length === 6`, 5000);
    const r = await p.eval(`(() => { const d = document.querySelector('#dish-dialog > div').getBoundingClientRect();
      const bad = [...document.querySelectorAll('#dish-text, #dish-text *')].filter((e) => e.getBoundingClientRect().width && e.getBoundingClientRect().right > d.right + 0.5).map((e) => e.tagName + '.' + e.className).slice(0, 4);
      return { bad, page: document.documentElement.scrollWidth <= innerWidth }; })()`);
    check(`W ${w}px: the text box and the review rows fit in the dialog`, !r.bad.length && r.page, JSON.stringify(r));
    await p.eval(`document.getElementById('dish-text-rows').scrollIntoView()`);
    await p.screenshot(`${OUT}/review-${w}.png`, { full: false });
  });
}

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
await browser.close(); process.exit(ok === results.length ? 0 : 1);
