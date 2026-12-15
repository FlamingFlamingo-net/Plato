// text-recipe.js — "Escribir la receta" (spec Feature: "Escribir la receta"): read a dish typed in plain Spanish, find each
// ingredient in our own data, and propose amount + unit. Pure functions (no DOM, no network): nothing is invented, the numbers
// come from the stored ingredients and the server recomputes on save.
export const MAX_TEXT = 2000;
export const MAX_PIECES = 40;

export const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9./]+/g, ' ').replace(/\s+/g, ' ').trim();
// spellings that differ between people and the SMAE list (both sides are rewritten the same way)
const SPELL = { yoghurt: 'yogur', yoghur: 'yogur', yogurt: 'yogur', yogourt: 'yogur', cacachuate: 'cacahuate', tomate: 'tomate', betabel: 'betabel', elote: 'elote', ejote: 'ejote' };
// plural → singular, applied the same way to typed words and food names
export function sing(w) {
  if (SPELL[w]) return SPELL[w];
  const s = singular(w);
  return SPELL[s] || s;
}
function singular(w) {
  if (w.length > 4 && w.endsWith('ces')) return w.slice(0, -3) + 'z';                    // nueces → nuez
  if (w.length > 4 && w.endsWith('es') && !/[aeiou]es$/.test(w)) return w.slice(0, -2); // frijoles → frijol, limones → limon
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);      // tortillas → tortilla
  return w;
}

const STOP = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'con', 'en', 'a', 'al', 'y', 'o', 'para', 'un', 'una', 'unos', 'unas', 'e', 'su', 'sus']);
const WORD_NUM = { un: 1, una: 1, uno: 1, medio: 0.5, media: 0.5, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, cuarto: 0.25 };
const FRAC = { '½': ' 1/2', '¼': ' 1/4', '¾': ' 3/4', '⅓': ' 1/3', '⅔': ' 2/3' };
// typed unit word (singular, normalised) → canonical unit; kg / l are turned into g / ml
const UNIT = {
  g: 'g', gr: 'g', grs: 'g', gramo: 'g', grm: 'g',
  kg: 'kg', kilo: 'kg', kilogramo: 'kg',
  ml: 'ml', mililitro: 'ml', cc: 'ml',
  l: 'l', lt: 'l', litro: 'l',
  pieza: 'pieza', pza: 'pieza', pz: 'pieza',
  taza: 'taza', cucharada: 'cucharada', cda: 'cucharada', cucharadita: 'cucharadita', cdita: 'cucharadita',
  equivalente: 'equivalente', eq: 'equivalente',
};
// other household measures that only work when the food has that portion
const MEASURE = new Set(['rebanada', 'lata', 'sobre', 'frasco', 'paquete', 'copa', 'bolsa', 'barra', 'galleta', 'envase', 'hoja', 'capsula', 'filete', 'vasito', 'vaso', 'tazon', 'plato', 'porcion', 'racion', 'puno', 'manojo', 'diente', 'ramita', 'trozo', 'tira', 'cubo', 'scoop', 'medida']);
const SIZE = new Set(['chica', 'chico', 'pequena', 'pequeno', 'mediana', 'mediano', 'grande', 'delgada', 'delgado', 'gruesa', 'grueso', 'individual']);
const VAGUE = [/\bal gusto\b/, /\bpizca\b/, /\bun poco\b/, /\bc\/s\b/, /\bcantidad suficiente\b/, /\blo necesario\b/];
const GENERIC = new Set(['entero', 'entera', 'fresco', 'fresca', 'promedio', 'natural', 'comun']);
const STATE_WORD = new Set(['cocido', 'cocida', 'crudo', 'cruda']);
const STATE = { crudo: 'crudo', cruda: 'crudo', cocido: 'cocido', cocida: 'cocido', hervido: 'cocido', hervida: 'cocido' };

// the text → pieces (one ingredient each): lines, commas, ";", "+" and " y " between items
export function splitText(text) {
  let t = String(text ?? '').slice(0, MAX_TEXT);
  for (const [k, v] of Object.entries(FRAC)) t = t.split(k).join(v);
  t = t.replace(/(\d),(\d)/g, '$1.$2');                                                   // 1,5 → 1.5 (a comma between digits)
  const parts = t.split(/[\n\r;,+•·]+|\s+y\s+(?=(?:\d|un|una|uno|medio|media|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\b)/i)
    .map((s) => s.replace(/^\s*[-*–]\s*/, '').trim()).filter(Boolean);
  return { pieces: parts.slice(0, MAX_PIECES), cut: parts.length > MAX_PIECES };
}

// one piece → { raw, amount, unit, size, name, words, state, problem }  (problem: 'cantidad' when the amount is unknown)
export function parsePiece(raw) {
  let s = String(raw ?? '');
  for (const [k, v] of Object.entries(FRAC)) s = s.split(k).join(v);   // ½ taza (also when a piece is read on its own)
  s = norm(s);
  let vague = false;
  for (const re of VAGUE) if (re.test(s)) { vague = true; s = s.replace(re, ' '); }
  let w = s.split(' ').filter(Boolean);
  // 80g / 1.5kg / 200ml glued together
  w = w.flatMap((x) => { const m = /^(\d+(?:\.\d+)?)([a-z]+)$/.exec(x); return m && UNIT[sing(m[2])] ? [m[1], m[2]] : [x]; });
  let amount = null, i = 0;
  const numOf = (x) => (/^\d+(\.\d+)?$/.test(x) ? Number(x) : /^\d+\/\d+$/.test(x) ? Number(x.split('/')[0]) / Number(x.split('/')[1]) || null : null);
  if (i < w.length && numOf(w[i]) != null) {
    amount = numOf(w[i]); i++;
    if (i < w.length && /^\d+\/\d+$/.test(w[i]) && Number.isInteger(amount)) { amount += numOf(w[i]); i++; }   // 1 1/2
  } else if (i < w.length && w[i] in WORD_NUM) {
    amount = WORD_NUM[w[i]]; i++;
    if ((amount === 1) && w[i] === 'cuarto') { amount = 0.25; i++; }                                          // un cuarto
  }
  let unit = null, size = null;
  if (i < w.length) {
    const u = sing(w[i]);
    if (UNIT[u]) { unit = UNIT[u]; i++; }
    else if (MEASURE.has(u) && (w[i + 1] === 'de' || SIZE.has(w[i + 1]))) { unit = u; i++; }
    if (unit && i < w.length && SIZE.has(w[i])) { size = w[i]; i++; }
    if (unit && (w[i] === 'y' && (w[i + 1] === 'media' || w[i + 1] === 'medio'))) { amount = (amount ?? 1) + 0.5; i += 2; }   // taza y media
  }
  const rest = w.slice(i).filter((x) => !STOP.has(x));
  let state = null;
  for (const x of rest) if (STATE[sing(x)]) state = STATE[sing(x)];   // cocidos → cocido
  if (unit && amount == null) amount = 1;
  if (unit === 'kg') { unit = 'g'; amount = amount * 1000; }
  if (unit === 'l') { unit = 'ml'; amount = amount * 1000; }
  const words = rest.map(sing).filter((x) => x.length > 1 && !/^\d/.test(x));
  const problem = vague || amount == null || !(amount > 0) ? 'cantidad' : null;
  return { raw: String(raw).trim(), amount: problem ? null : Math.round(amount * 1000) / 1000, unit, size, name: rest.join(' '), words, state, problem };
}

// ingredients → a search index (built once)
export function indexFoods(ingredients) {
  return ingredients.map((ing) => {
    const words = norm(ing.name).split(' ').filter((x) => x && !STOP.has(x)).map(sing);
    return { ing, words, set: new Set(words) };
  });
}

// the units a food can be given in (labels exactly as stored, so the builder accepts them)
export function foodUnits(ing) {
  const out = ['g'];
  if (ing.density_g_ml > 0) out.push('ml');
  for (const p of Array.isArray(ing.portions) ? ing.portions : []) if (p?.label && p.grams > 0 && !out.includes(p.label)) out.push(p.label);
  if (!(ing.portions || []).length && ing.piece_g > 0) out.push('pieza');
  return out;
}
// typed unit → the food's own label, or null
export function resolveUnit(ing, unit, size) {
  const units = foodUnits(ing);
  if (!unit) return units.find((u) => /^pieza\b/.test(norm(u))) || null;          // "2 tortillas" = pieces, when the food has pieces
  if (unit === 'g' || unit === 'ml') return units.includes(unit) ? unit : null;
  const byNorm = units.map((u) => [u, norm(u).split(' ').map(sing).join(' ')]);
  if (size) { const hit = byNorm.find(([, n]) => n === `${unit} ${size}` || n === `${unit} ${sing(size)}`); if (hit) return hit[0]; }
  const exact = byNorm.find(([, n]) => n === unit);
  if (exact) return exact[0];
  const starts = byNorm.filter(([, n]) => n.startsWith(`${unit} `));
  return starts.length === 1 ? starts[0][0] : null;
}

// one missing or extra letter (brocoli / brocolli) on words of 5+ letters; a changed letter is not enough (crema ≠ crepa)
function near1(a, b) {
  if (Math.abs(a.length - b.length) !== 1 || Math.min(a.length, b.length) < 5) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++d > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
}
// a typed word q matches a food word n: same word, a typed beginning ("brocol" → brocoli), or one typing difference.
// Never the other way round: "aguacate" must not find "agua", "papaya" must not find "papa".
const hit = (q, words) => words.some((n) => n === q || (q.length >= 4 && n.startsWith(q)) || near1(q, n));
function score(p, f) {
  const q = p.words;
  if (!q.length) return null;
  const matched = q.filter((x) => hit(x, f.words)).length;
  if (!hit(q[0], f.words)) return null;                                             // the first word is the food ("pechuga de pollo")
  // words the nutritionist didn't type cost 2; a state she didn't type costs 1 (so raw vs cooked stays her choice); generic ones nothing
  const unmatched = f.words.filter((n) => !GENERIC.has(n) && !q.some((x) => hit(x, [n])));
  const extra = unmatched.reduce((a, n) => a + (STATE_WORD.has(n) ? 1 : 2), 0);
  let s = (matched / q.length) * 100 + (f.words[0] === q[0] || hit(q[0], [f.words[0]]) ? 10 : 0) - extra;
  if (p.state && f.ing.state === p.state) s += 5;
  if (p.unit && p.unit !== 'g' && resolveUnit(f.ing, p.unit, p.size)) s += 1;
  return { s, full: matched === q.length };
}

// one parsed piece → { food, alternatives, unit, status }
//   status: 'ok' | 'revisar' (others are close) | 'unidad' (the food lacks the unit) | 'cantidad' | 'ninguna'
export function matchPiece(p, index, max = 5) {
  const ranked = [];
  for (const f of index) { const r = score(p, f); if (r) ranked.push({ ...r, f }); }
  ranked.sort((a, b) => b.s - a.s || a.f.ing.name.length - b.f.ing.name.length || a.f.ing.name.localeCompare(b.f.ing.name));
  if (!ranked.length) return { food: null, alternatives: [], unit: null, close: 0, status: 'ninguna' };
  const best = ranked[0], close = ranked.slice(1).filter((r) => best.s - r.s < 2).length;
  const food = best.f.ing, alternatives = ranked.slice(1, max + 1).map((r) => r.f.ing);
  const clear = best.full && !close;   // one food clearly wins: no "Es correcto" needed, even when the unit or amount still has to be fixed
  return { food, alternatives, close, clear, ...rowStatus(p, food, { confirmed: clear }) };
}

// status of a row for a chosen food (also after the nutritionist changes the food, amount or unit)
export function rowStatus(p, food, { confirmed = true, unit } = {}) {
  if (!food) return { unit: null, status: 'ninguna' };
  const u = unit !== undefined ? unit : resolveUnit(food, p.unit, p.size);
  if (p.problem === 'cantidad' || !(p.amount > 0)) return { unit: u, status: 'cantidad' };
  if (!u || !foodUnits(food).includes(u)) return { unit: null, status: 'unidad' };
  return { unit: u, status: confirmed ? 'ok' : 'revisar' };
}

export function readText(text, ingredients) {
  const index = indexFoods(ingredients);
  const { pieces, cut } = splitText(text);
  return { cut, rows: pieces.map((raw) => { const p = parsePiece(raw); return { p, ...matchPiece(p, index) }; }) };
}
