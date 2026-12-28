// Planes de ejercicio s1 on screen (spec "Feature: Planes de ejercicio"): Ejercicios (base + own, filters, video links, archive)
// and Rutinas (editor with the Volumen box, saved = server, Desglose, archive); Catálogo tiles; phones fit.
// Usage: node tools/routines_check.mjs <base-url> <demo-tokens.json> <out-dir>   (seeded throwaway server; PB_CONTAINER)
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
writeFileSync(`${OUT}/e.csv`, ['name,muscle_group,pattern,video_url', 'Press banca prueba,Pectoral,Empuje horizontal,https://www.youtube.com/watch?v=abc', 'Fondos prueba,Pectoral,Empuje vertical,', 'Curl prueba,Bíceps,,https://youtu.be/xyz'].join(NL) + NL);
const ld = spawnSync('python', ['tools/load_exercises.py', '--base', BASE, '--csv', `${OUT}/e.csv`, '--apply'], { env: { ...process.env, PB_SUPERUSER_TOKEN: SU, PYTHONIOENCODING: 'utf-8' }, encoding: 'utf-8' });
check('setup: 3 base exercises loaded', ld.status === 0, ld.stdout + ld.stderr);

const browser = await launch({ port: 9384, profileDir: `${OUT}/chrome-profile` });
async function open(path, w = 1366, hh = 900, mobile = false) {
  const p = await browser.newPage({ width: w, height: hh, mobile });
  await p.goto(`${BASE}/manifest.webmanifest`);
  await p.eval(`localStorage.setItem('plato.auth', ${JSON.stringify(JSON.stringify({ token: N, record: t.nutritionist.record, collection: 'nutritionists' }))})`);
  await p.goto(`${BASE}${path}`);
  return p;
}
const names = (p) => p.eval(`[...document.querySelectorAll('#list .plato-ex .plato-ex-name')].map((s) => s.textContent)`);

await step('C1', async () => {
  const p = await open('/home.html?tab=catalog');
  await p.waitFor(`!!document.querySelector('a.plato-catalog-card[href="/routines.html"]')`, 15000);
  const txt = await p.eval(`[...document.querySelectorAll('a.plato-catalog-card')].filter((a) => /exercises|routines/.test(a.href)).map((a) => a.textContent)`);
  check('C1 Catálogo has "Ejercicios" (3 ejercicios) and "Rutinas" tiles', /Ejercicios.*3 ejercicios/.test(txt[0]) && /Rutinas/.test(txt[1]), JSON.stringify(txt));
});

await step('E1', async () => {
  const p = await open('/exercises.html');
  await p.waitFor(`document.querySelectorAll('#list .plato-ex').length === 3`, 15000);
  const link = await p.eval(`(() => { const a = [...document.querySelectorAll('#list .plato-ex')].find((li) => /Press banca/.test(li.textContent)).querySelector('a.plato-video-link'); return a && { t: a.target, r: a.rel, h: a.href }; })()`);
  check('E1 the base library shows with a "Base" badge, no Editar; a video opens in a new tab (noopener)',
    await p.eval(`[...document.querySelectorAll('#list .plato-ex')].every((li) => /Base/.test(li.textContent) && !li.querySelector('[data-action=edit]'))`) && link?.t === '_blank' && /noopener/.test(link.r), JSON.stringify(link));
  await p.click('#new-exercise');
  await p.waitFor(`document.getElementById('exercise-dialog')?.open`);
  await p.fill('#exf-name', 'Sentadilla prueba');
  await p.eval(`(() => { const s = document.getElementById('exf-group'); s.value = 'cuadriceps'; })()`);
  await p.fill('#exf-video', 'javascript:alert(1)');
  await p.click('#exf-save');
  await sleep(300);
  check('E1 a javascript: video link is refused on screen', await p.eval(`document.getElementById('exercise-dialog')?.open && /https/.test(document.querySelector('#exercise-dialog .plato-form-error').textContent)`));
  await p.fill('#exf-video', 'https://youtu.be/sq');
  await p.click('#exf-save');
  await p.waitFor(`!document.getElementById('exercise-dialog') && document.querySelectorAll('#list .plato-ex').length === 4`, 10000);
  await p.eval(`(() => { const s = document.getElementById('ex-group'); s.value = 'pectoral'; s.dispatchEvent(new Event('change')); })()`);
  const pect = await names(p);
  await p.eval(`(() => { const s = document.getElementById('ex-group'); s.value = ''; s.dispatchEvent(new Event('change')); })()`);
  await p.fill('#ex-q', 'sentad');
  const found = await names(p);
  check('E1 my new exercise is "Tuyo"; the group filter shows only Pectoral; the search finds "sentad"',
    pect.length === 2 && pect.every((n) => /Press|Fondos/.test(n)) && found.join() === 'Sentadilla prueba'
    && await p.eval(`/Tuyo/.test(document.querySelector('#list .plato-ex').textContent) && !!document.querySelector('#list .plato-ex [data-action=edit]')`), JSON.stringify({ pect, found }));
  await p.click('#list .plato-ex [data-action=archive]');
  await p.waitFor(`!document.querySelector('#list .plato-ex')`, 10000);
  check('E2 "Archivar" hides it from Activos (it is under Archivados)', (await api(`/api/collections/exercises/records?filter=${encodeURIComponent('name = "Sentadilla prueba"')}`)).items[0].archived_at !== '');
  await p.screenshot(`${OUT}/exercises-1366.png`, { full: false });
});

let rid;
await step('R1', async () => {
  const p = await open('/routines.html?new=1');
  await p.waitFor(`!document.getElementById('edit-view').hidden`, 15000);
  await p.fill('#rt-name', 'Empujes prueba');
  for (const q of ['Press banca', 'Fondos', 'Curl']) {
    await p.fill('#rt-q', q);
    await p.waitFor(`!!document.querySelector('#rt-results .plato-dish-result')`);
    await p.click('#rt-results .plato-dish-result');
  }
  await p.fill('#rt-0-sets', '4'); await p.fill('#rt-0-reps', '8–12');
  await p.eval(`(() => { const s = document.getElementById('rt-0-rer'); s.value = '2,3'; s.dispatchEvent(new Event('change')); })()`);
  await p.fill('#rt-1-sets', '3'); await p.fill('#rt-2-sets', '2'); await p.fill('#rt-0-rest', '90 s');
  await sleep(200);
  const vol = await p.eval(`Object.fromEntries([...document.querySelectorAll('#rt-volume-box tbody tr')].map((tr) => [tr.dataset.group, tr.querySelector('td').textContent]))`);
  const total = await p.eval(`document.querySelector('#rt-volume-box tfoot td')?.textContent`);
  check('R1 the Volumen box counts planned sets per group: Pectoral 7 (4 + 3), Bíceps 2, total 9', vol.pectoral === '7' && vol.biceps === '2' && total === '9', JSON.stringify({ vol, total }));
  await p.click('#rt-2-up');
  check('R1 "↑" moves Curl above Fondos', await p.eval(`/Curl/.test(document.querySelector('#rt-lines li:nth-child(2) strong').textContent)`));
  await p.screenshot(`${OUT}/routine-1366.png`, { full: false });
  await p.click('#rt-save');
  await p.waitFor(`location.search === ''`, 15000);
  const [r] = (await api(`/api/collections/routines/records?filter=${encodeURIComponent('name = "Empujes prueba"')}`)).items;
  rid = r?.id;
  check('R1 saved = what the screen showed: order Press, Curl, Fondos; 4 × 8–12, RER [2,3], 90 s',
    r && r.items.map((l) => l.name.split(' ')[0]).join() === 'Press,Curl,Fondos' && r.items[0].sets === 4 && r.items[0].reps === '8–12' && r.items[0].rer.join() === '2,3' && r.items[0].rest === '90 s', JSON.stringify(r?.items));
  await p.waitFor(`!!document.querySelector('#list [data-action="desglose"]')`, 10000);
  await p.click('#list [data-action="desglose"]');
  const d = await p.eval(`document.querySelector('#list .plato-desglose').textContent`);
  check('R2 the list shows "3 ejercicios · 9 series"; Desglose lists the lines ("4 × 8–12 · RER 3–2") and the volume', await p.eval(`/3 ejercicios · 9 series/.test(document.querySelector('#list .card').textContent)`) && /4 × 8–12 · RER 3–2/.test(d) && /Pectoral/.test(d), d.slice(0, 300));
  await p.click('#list [data-action="archive"]');
  await p.waitFor(`!document.querySelector('#list [data-action="archive"]')`, 10000);
  check('R2 "Archivar" moves it to Archivadas (the server sets the time)', !!(await api(`/api/collections/routines/records/${rid}`)).archived_at);
});

for (const [w, hh] of [[320, 700], [390, 844]]) {
  await step(`W${w}`, async () => {
    const p = await open(`/routines.html?id=${rid}`, w, hh, true);
    await p.waitFor(`document.querySelectorAll('#rt-lines .plato-rt-line').length === 3`, 15000);
    await p.eval(`document.getElementById('rt-lines').scrollIntoView()`);
    const r = await p.eval(`(() => { const bad = [...document.querySelectorAll('#rt-form *')].filter((e) => e.getBoundingClientRect().width && e.getBoundingClientRect().right > ${w} + 0.5).map((e) => e.tagName + '.' + e.className).slice(0, 4);
      return { bad, page: document.documentElement.scrollWidth <= innerWidth }; })()`);
    check(`W ${w}px: the routine editor (lines, fields, Volumen) fits`, !r.bad.length && r.page, JSON.stringify(r));
    await p.screenshot(`${OUT}/routine-${w}.png`, { full: false });
    const e = await open('/exercises.html', w, hh, true);
    await e.waitFor(`document.querySelectorAll('#list .plato-ex').length >= 3`, 15000);
    check(`W ${w}px: Ejercicios fits`, await e.eval(`document.documentElement.scrollWidth <= innerWidth`));
  });
}

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
await browser.close(); process.exit(ok === results.length ? 0 : 1);
