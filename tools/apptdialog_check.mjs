// "Nueva cita" / "Editar cita" dialog on small phones: nothing off screen, Agendar always visible.
// Usage: node tools/apptdialog_check.mjs <base-url> <demo-tokens.json> <out-dir>
import { launch } from './cdp.mjs';
import { mkdirSync, readFileSync } from 'node:fs';
const [BASE, TOKENS, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const t = JSON.parse(readFileSync(TOKENS, 'utf8'));
const results = [];
const check = (n, ok, d = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${ok ? '' : `  -> ${d}`}`); };
const browser = await launch({ port: 9358, profileDir: `${OUT}/chrome-profile` });
for (const [w, h] of [[320, 568], [360, 640], [390, 844], [320, 300], [1366, 900]]) {
  const p = await browser.newPage({ width: w, height: h, mobile: w < 500 });
  await p.goto(`${BASE}/manifest.webmanifest`);
  await p.eval(`localStorage.setItem('plato.auth', ${JSON.stringify(JSON.stringify({ token: t.nutritionist.token, record: t.nutritionist.record, collection: 'nutritionists' }))})`);
  await p.goto(`${BASE}/agenda.html?new=1`);
  await p.waitFor(`document.querySelector('#ap-dialog')?.open && document.querySelector('#ap-save')`, 15000);
  await new Promise((r) => setTimeout(r, 400));
  const r = await p.eval(`(() => { const vw = innerWidth, vh = innerHeight; const ids = ['ap-patient-q','ap-type','ap-date','ap-time','ap-min','ap-note','ap-save'];
    const out = {}; for (const id of ids) { const b = document.getElementById(id).getBoundingClientRect(); out[id] = [Math.round(b.left), Math.round(b.right), Math.round(b.bottom)]; }
    const d = document.querySelector('#ap-dialog > div').getBoundingClientRect(); const s = document.getElementById('ap-save').getBoundingClientRect();
    return { vw, vh, out, dLeft: d.left, dRight: d.right, dBottom: d.bottom, saveVisible: s.top >= 0 && s.bottom <= vh && s.left >= 0 && s.right <= vw, pageScroll: document.documentElement.scrollWidth > vw }; })()`);
  const fieldsIn = ['ap-patient-q', 'ap-type', 'ap-date', 'ap-time', 'ap-min', 'ap-note'].every((id) => r.out[id][0] >= 0 && r.out[id][1] <= r.vw);
  check(`${w}x${h}: dialog inside the screen, every field within the width`, r.dLeft >= 0 && r.dRight <= r.vw && r.dBottom <= r.vh && fieldsIn, JSON.stringify(r));
  check(`${w}x${h}: "Agendar cita" fully visible without scrolling`, r.saveVisible, JSON.stringify(r.out['ap-save']));
  await p.screenshot(`${OUT}/dlg-${w}x${h}.png`);
}
// The patient picker (owner comment 2026-12-11): a search box with the list, not a plain dropdown. 14 extra patients so it scrolls.
const N = t.nutritionist.token, NID = t.nutritionist.record.id;
const extra = ['Álvaro Núñez', 'Beatriz Ochoa', 'César Pineda', 'Daniela Quiroz', 'Emilio Rangel', 'Fátima Salas', 'Gerardo Tapia', 'Hilda Urías', 'Iván Valdez', 'Julia Zamora', 'Karla López Mena', 'Luis Ortiz', 'María José Peña', 'Noé Ruiz'];
for (const name of extra) {
  const pw = 'x' + Math.random().toString(36).slice(2) + 'Aa1';
  await fetch(`${BASE}/api/collections/patients/records`, { method: 'POST', headers: { Authorization: N, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, nutritionist: NID, sex: 'female', birth_date: '1990-01-01 12:00:00.000Z', height_cm: 160, password: pw, passwordConfirm: pw, service: 'nutrition' }) });
}
for (const [w, h] of [[1366, 900], [320, 568]]) {
  const p = await browser.newPage({ width: w, height: h, mobile: w < 500 });
  await p.goto(`${BASE}/manifest.webmanifest`);
  await p.eval(`localStorage.setItem('plato.auth', ${JSON.stringify(JSON.stringify({ token: N, record: t.nutritionist.record, collection: 'nutritionists' }))})`);
  await p.goto(`${BASE}/agenda.html?new=1`);
  await p.waitFor(`document.querySelector('#ap-dialog')?.open && document.getElementById('ap-patient-q')`, 15000);
  await new Promise((r) => setTimeout(r, 300));
  const s0 = await p.eval(`(() => { const i = document.getElementById('ap-patient-q'), l = document.getElementById('ap-patient-list'); const lab = document.querySelector('label[for="ap-patient-q"]');
    return { focused: document.activeElement === i, role: i.getAttribute('role'), expanded: i.getAttribute('aria-expanded'), n: l.querySelectorAll('[role=option]').length, label: lab?.textContent,
      oldHidden: document.getElementById('ap-patient').hidden, scrolls: l.scrollHeight > l.clientHeight }; })()`);
  check(`P1 ${w}px: "Paciente" is a search box (combobox) that opens with every patient listed (≥ 16, scrollable); the old dropdown is hidden`,
    s0.focused && s0.role === 'combobox' && s0.expanded === 'true' && s0.n >= 16 && s0.label === 'Paciente' && s0.oldHidden && s0.scrolls, JSON.stringify(s0));
  await p.fill('#ap-patient-q', 'lopez');
  const s1 = await p.eval(`[...document.querySelectorAll('#ap-patient-list [role=option]')].map((o) => o.textContent)`);
  check(`P2 ${w}px: typing "lopez" (no accent, lower case) leaves only the López patients`, s1.length === 2 && s1.every((x) => x.includes('López')), JSON.stringify(s1));
  await p.press('ArrowDown');
  await p.press('Enter');
  const s2 = await p.eval(`(() => { const sel = document.getElementById('ap-patient'); return { text: document.getElementById('ap-patient-q').value, picked: sel.options[sel.selectedIndex]?.textContent, open: !document.getElementById('ap-patient-list').hidden, dlg: document.getElementById('ap-dialog').open }; })()`);
  check(`P3 ${w}px: arrow down + Enter picks the second López; the box shows the name, the list closes`, s2.text === s2.picked && s2.text.includes('López') && !s2.open && s2.dlg, JSON.stringify(s2));
  await p.fill('#ap-patient-q', 'zzz');
  check(`P4 ${w}px: no match says "Ningún paciente coincide." and the choice is cleared`,
    await p.eval(`/Ningún paciente coincide/.test(document.getElementById('ap-patient-list').textContent) && document.getElementById('ap-patient').value === ''`));
  await p.press('Escape');
  check(`P5 ${w}px: Escape closes the list but not the window`, await p.eval(`document.getElementById('ap-patient-list').hidden && document.getElementById('ap-dialog').open`));
  await p.fill('#ap-time', '10:00');
  await p.click('#ap-save');
  await new Promise((r) => setTimeout(r, 300));
  check(`P6 ${w}px: saving with no patient chosen is refused ("Elige un paciente de la lista.")`,
    await p.eval(`document.getElementById('ap-dialog').open && document.getElementById('ap-patient-q').validationMessage === 'Elige un paciente de la lista.'`));
  // click a name with the mouse path (option click)
  await p.fill('#ap-patient-q', 'ana');
  await p.eval(`[...document.querySelectorAll('#ap-patient-list [role=option]')].find((o) => /Ana López/.test(o.textContent)).click()`);
  const s3 = await p.eval(`({ v: document.getElementById('ap-patient').value, q: document.getElementById('ap-patient-q').value, fits: document.documentElement.scrollWidth <= innerWidth && document.getElementById('ap-patient-list').getBoundingClientRect().right <= innerWidth })`);
  check(`P7 ${w}px: clicking "Ana López Ríos" picks her (her id is the value saved); nothing sticks out sideways`, s3.v === t.ana_id && /Ana López/.test(s3.q) && s3.fits, JSON.stringify(s3));
  await p.screenshot(`${OUT}/pick-${w}.png`, { full: false });
}
const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
await browser.close(); process.exit(ok === results.length ? 0 : 1);
