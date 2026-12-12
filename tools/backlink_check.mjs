// Plantillas' back link follows where the user came from (owner, 2026-12-12). Usage: node tools/backlink_check.mjs <base> <demo-tokens.json> <out>
import { launch } from './cdp.mjs';
import { mkdirSync, readFileSync } from 'node:fs';
const [BASE, TOKENS, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const t = JSON.parse(readFileSync(TOKENS, 'utf8'));
const results = [];
const check = (n, ok, d = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${ok ? '' : `  -> ${d}`}`); };
const step = async (name, fn) => { try { await fn(); } catch (e) { check(name, false, e.message.split('\n')[0]); } };
const browser = await launch({ port: 9381, profileDir: `${OUT}/chrome-profile` });
const auth = JSON.stringify(JSON.stringify({ token: t.nutritionist.token, record: t.nutritionist.record, collection: 'nutritionists' }));
async function from(origin, how) {
  const p = await browser.newPage({ width: 1280, height: 800 });
  await p.goto(`${BASE}/manifest.webmanifest`);
  await p.eval(`localStorage.setItem('plato.auth', ${auth})`);
  if (origin) {
    await p.goto(`${BASE}${origin}`);
    await p.waitFor(how, 15000);
    await p.eval(`(${how.replace(/^!!/, '')}).click()`);
  } else await p.goto(`${BASE}/templates.html`);
  await p.waitFor(`location.pathname === '/templates.html' && document.getElementById('status')?.textContent !== 'Cargando…'`, 15000);
  return p.eval(`(() => { const a = document.querySelector('.plato-back'); return { text: a.textContent.trim(), href: a.getAttribute('href') }; })()`);
}
await step('B1', async () => {
  const r = await from('/home.html?tab=catalog', `!!document.querySelector('a.plato-catalog-card[href="/templates.html"]')`);
  check('B1 from the Catálogo tile: "Catálogo" → /home.html?tab=catalog', r.text === 'Catálogo' && r.href === '/home.html?tab=catalog', JSON.stringify(r));
});
await step('B2', async () => {
  const r = await from('/patients.html', `!!document.querySelector('header a[href="/templates.html"]')`);
  check('B2 from Mis pacientes (header link): "Mis pacientes" → /patients.html', r.text === 'Mis pacientes' && r.href === '/patients.html', JSON.stringify(r));
});
await step('B3', async () => {
  const r = await from('/agenda.html', `!!document.querySelector('header a[href="/templates.html"]')`);
  check('B3 from Agenda (header link): "Agenda" → /agenda.html', r.text === 'Agenda' && r.href === '/agenda.html', JSON.stringify(r));
});
await step('B4', async () => {
  const r = await from(null);
  check('B4 opened directly (no previous page): "Catálogo" → /home.html?tab=catalog', r.text === 'Catálogo' && r.href === '/home.html?tab=catalog', JSON.stringify(r));
});
// the other Catálogo pages follow the same rule (owner: "yes")
for (const [page, tile] of [['/dishes.html', 'Recetas'], ['/ingredients.html', 'Ingredientes'], ['/meal-plans.html', 'Planes de comidas']]) {
  await step(`C${page}`, async () => {
    const p = await browser.newPage({ width: 1280, height: 800 });
    await p.goto(`${BASE}/manifest.webmanifest`);
    await p.eval(`localStorage.setItem('plato.auth', ${auth})`);
    await p.goto(`${BASE}/home.html?tab=catalog`);
    await p.waitFor(`!!document.querySelector('a.plato-catalog-card[href="${page}"]')`, 15000);
    await p.eval(`document.querySelector('a.plato-catalog-card[href="${page}"]').click()`);
    await p.waitFor(`location.pathname === '${page}'`, 15000);
    await new Promise((r) => setTimeout(r, 1500));
    const r = await p.eval(`(() => { const a = document.querySelector('.plato-back'); return { text: a.textContent.trim(), href: a.getAttribute('href') }; })()`);
    check(`C ${tile}: from the Catálogo tile the back link is "Catálogo" → /home.html?tab=catalog`, r.text === 'Catálogo' && r.href === '/home.html?tab=catalog', JSON.stringify(r));
  });
}
const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
await browser.close(); process.exit(ok === results.length ? 0 : 1);
