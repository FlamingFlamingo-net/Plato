// nutrients.js — the "Nutrientes" box (spec "Feature: Nutrient breakdown (tables + pie charts) and recipe photos", s3):
// a pie chart of where the calories come from (proteína 4 kcal/g, carbohidratos 4, grasa 9), drawn as plain SVG, with every slice
// also written as text; a macros table; a micronutrients table ("incompleto · al menos X" when an ingredient has no value).
// Nutritionist screens only. n = { kcal, protein_g, fat_g, carbs_g, fiber_g, fiber_incomplete, micros, micros_incomplete, micros_stale }.
import { h, num } from './ui.js';

export const MICROS = [
  ['sodium_mg', 'Sodio', 'mg'], ['sugars_g', 'Azúcares', 'g'], ['saturated_fat_g', 'Grasa saturada', 'g'], ['cholesterol_mg', 'Colesterol', 'mg'],
  ['calcium_mg', 'Calcio', 'mg'], ['iron_mg', 'Hierro', 'mg'], ['potassium_mg', 'Potasio', 'mg'], ['vitamin_a_ug', 'Vitamina A', 'µg'],
  ['vitamin_c_mg', 'Vitamina C', 'mg'], ['folate_ug', 'Ácido fólico', 'µg'],
];
const MACROS = [['protein_g', 'Proteína', 4, 'p'], ['carbs_g', 'Carbohidratos', 4, 'c'], ['fat_g', 'Grasa', 9, 'f']];

// % of the macro calories (protein×4 + carbs×4 + fat×9), rounded so they add up to 100
export function macroShares(n) {
  const kc = MACROS.map(([k, , f]) => Math.max(0, Number(n?.[k]) || 0) * f);
  const sum = kc.reduce((a, b) => a + b, 0);
  if (!(sum > 0)) return null;
  const raw = kc.map((x) => (x / sum) * 100);
  return MACROS.map(([k, label, , key], i) => ({ key, k, label, grams: Number(n[k]) || 0, kcal: kc[i], pct: raw[i] }));
}

function pie(shares, label) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 42 42');
  svg.setAttribute('class', 'plato-pie');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label);
  let offset = 25;   // start at 12 o'clock
  const ring = (cls, pct) => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    for (const [a, v] of [['cx', 21], ['cy', 21], ['r', 15.9155], ['fill', 'none'], ['stroke-width', 10], ['class', cls]]) c.setAttribute(a, v);
    c.setAttribute('stroke-dasharray', `${pct} ${100 - pct}`);
    c.setAttribute('stroke-dashoffset', String(offset));
    offset = (offset - pct + 100) % 100;
    return c;
  };
  for (const s of shares) if (s.pct > 0) svg.append(ring(`plato-pie-${s.key}`, s.pct));
  return svg;
}

const amount = (v, unit) => `${num(v, unit === 'g' ? 1 : 0)} ${unit}`;

// missing: 'floor' (a total: "incompleto · al menos X") or 'none' (one food: "sin dato")
export function nutrientBox(n, { title = 'Nutrientes', id, missing = 'floor', staleText } = {}) {
  const shares = macroShares(n);
  const pctText = (s) => `${num(s.pct, 0)} %`;
  const chart = shares
    ? h('div', { class: 'plato-nut-chart' },
      pie(shares, `Calorías de los macronutrientes: ${shares.map((s) => `${s.label} ${pctText(s)}`).join(', ')}`),
      h('ul', { class: 'plato-nut-legend' }, ...shares.map((s) => h('li', { dataset: { macro: s.key } },
        h('span', { class: `plato-nut-dot plato-pie-${s.key}`, 'aria-hidden': 'true' }),
        h('strong', { text: s.label }), ` ${pctText(s)}`, h('span', { class: 'plato-muted', text: ` · ${num(s.grams)} g · ${num(s.kcal, 0)} kcal` })))))
    : h('p', { class: 'plato-muted plato-small plato-nut-none', text: 'Sin datos de macronutrientes.' });
  const macroRows = [
    ...MACROS.map(([k, label, f]) => h('tr', {}, h('th', { scope: 'row', text: label }), h('td', { text: `${num(Number(n?.[k]) || 0)} g` }), h('td', { text: `${num((Number(n?.[k]) || 0) * f, 0)} kcal` }))),
    h('tr', {}, h('th', { scope: 'row', text: 'Fibra' }), h('td', { text: n?.fiber_incomplete ? (missing === 'none' ? 'sin dato' : `incompleta · al menos ${num(Number(n?.fiber_g) || 0)} g`) : `${num(Number(n?.fiber_g) || 0)} g` }), h('td', { text: '' })),
  ];
  const macros = h('table', { class: 'table plato-nut-table', 'data-table': 'macros' },
    h('caption', { text: `Macronutrientes · ${num(Number(n?.kcal) || 0, 0)} kcal en total` }),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Nutriente' }), h('th', { scope: 'col', text: 'Cantidad' }), h('th', { scope: 'col', text: 'Calorías' }))),
    h('tbody', {}, ...macroRows));
  let micros;
  if (n?.micros_stale || !n?.micros) {
    micros = h('p', { class: 'plato-nut-stale', 'data-table': 'micros', role: 'status', text: staleText || 'Micronutrientes: actualiza las recetas para verlos (botón “Actualizar”). Esta dieta guardó sus recetas antes de que existieran.' });
  } else {
    const inc = new Set(n.micros_incomplete || []);
    micros = h('table', { class: 'table plato-nut-table', 'data-table': 'micros' },
      h('caption', { text: 'Micronutrientes' }),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Nutriente' }), h('th', { scope: 'col', text: 'Cantidad' }))),
      h('tbody', {}, ...MICROS.map(([k, label, unit]) => h('tr', { dataset: { micro: k } }, h('th', { scope: 'row', text: label }),
        h('td', { class: inc.has(k) ? 'is-incomplete' : null, text: inc.has(k) ? (missing === 'none' ? 'sin dato' : `incompleto · al menos ${amount(Number(n.micros[k]) || 0, unit)}`) : amount(Number(n.micros[k]) || 0, unit) })))));
  }
  return h('section', { class: 'plato-nut', id, 'aria-label': title }, h('h3', { class: 'plato-nut-title', text: title }), chart, h('div', { class: 'plato-nut-tables' }, macros, micros));
}

// one ingredient per 100 g in the box's shape (micronutrients from extra; a value the source lacks is "sin dato")
export function ingredientNutrition(r) {
  const ex = r.extra || {}, micros = {}, inc = [];
  for (const [k] of MICROS) { const v = ex[k]; if (typeof v === 'number' && Number.isFinite(v)) micros[k] = v; else { micros[k] = 0; inc.push(k); } }
  return { kcal: r.kcal, protein_g: r.protein_g, fat_g: r.fat_g, carbs_g: r.carbs_g, fiber_g: r.fiber_g, fiber_incomplete: !!ex.fiber_missing, micros, micros_incomplete: inc };
}

// "por comida": kcal and P / G / C of each meal (meal plan editor)
export function perMealTable(slots, labels) {
  const keys = Object.keys(labels).filter((k) => slots[k]);
  if (!keys.length) return null;
  return h('table', { class: 'table plato-nut-table plato-nut-meals', 'data-table': 'meals' },
    h('caption', { text: 'Por comida' }),
    h('thead', {}, h('tr', {}, ...['Comida', 'kcal', 'P', 'G', 'C'].map((x) => h('th', { scope: 'col', text: x })))),
    h('tbody', {}, ...keys.map((k) => { const s = slots[k]; return h('tr', {}, h('th', { scope: 'row', text: labels[k] }),
      h('td', { text: num(s.kcal, 0) }), h('td', { text: num(s.protein_g) }), h('td', { text: num(s.fat_g) }), h('td', { text: num(s.carbs_g) })); })));
}
