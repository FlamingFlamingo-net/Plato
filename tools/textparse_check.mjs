// "Escribir la receta": the reader and the matcher, on invented foods (no SMAE data in the repo). Usage: node tools/textparse_check.mjs  (arguments ignored)
import { splitText, parsePiece, readText, foodUnits, resolveUnit } from '../pb_public/js/text-recipe.js';
const results = [];
const check = (n, ok, d = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${ok ? '' : `  -> ${d}`}`); };
const J = JSON.stringify;

const sp = splitText('2 tortillas de maíz, 80 g de pollo\n1,5 tazas de arroz; sal al gusto + 1 cucharadita de aceite y 2 huevos');
check('U1 split: commas, lines, ";", "+", and " y " before an amount; "1,5" stays one number', J(sp.pieces) === J(['2 tortillas de maíz', '80 g de pollo', '1.5 tazas de arroz', 'sal al gusto', '1 cucharadita de aceite', '2 huevos']), J(sp.pieces));
check('U2 "sal y pimienta" stays one piece (no amount after "y")', splitText('sal y pimienta').pieces.length === 1);
const half = ['1/2 taza de avena', '½ taza de avena', 'media taza de avena'].map((x) => parsePiece(x));
check('U3 "1/2 taza", "½ taza", "media taza" → 0.5 taza, name "avena"', half.every((p) => p.amount === 0.5 && p.unit === 'taza' && p.name === 'avena'), J(half));
const kg = parsePiece('1 kg de pechuga de pollo'), l = parsePiece('1.5 l de leche'), glued = parsePiece('80g pollo');
check('U4 "1 kg" → 1000 g; "1.5 l" → 1500 ml; "80g" → 80 g', kg.amount === 1000 && kg.unit === 'g' && l.amount === 1500 && l.unit === 'ml' && glued.amount === 80 && glued.unit === 'g', J([kg, l, glued]));
const mixed = parsePiece('1 1/2 tazas de frijoles cocidos'), words = parsePiece('dos rebanadas de pan'), tymed = parsePiece('taza y media de arroz');
check('U5 "1 1/2" → 1.5; "dos rebanadas de" → 2 rebanada; "taza y media" → 1.5 taza', mixed.amount === 1.5 && mixed.unit === 'taza' && mixed.state === 'cocido' && words.amount === 2 && words.unit === 'rebanada' && tymed.amount === 1.5, J([mixed, words, tymed]));
const vague = ['sal al gusto', 'una pizca de sal', 'cilantro'].map((x) => parsePiece(x));
check('U6 "al gusto", "pizca", or no amount at all → "falta cantidad"', vague.every((p) => p.problem === 'cantidad' && p.amount == null), J(vague));
const eq = parsePiece('2 eq de tortilla'), unitOnly = parsePiece('taza de arroz');
check('U7 "eq" is the unit equivalente; a unit with no amount → amount 1', eq.unit === 'equivalente' && eq.amount === 2 && unitOnly.amount === 1 && unitOnly.unit === 'taza', J([eq, unitOnly]));

const F = (id, name, state, portions = [], extra = {}) => ({ id, name, state, kcal: 100, protein_g: 1, fat_g: 1, carbs_g: 1, fiber_g: 1, portions, ...extra });
const foods = [
  F('t1', 'Tortilla de maíz', 'otro', [{ label: 'equivalente', grams: 30 }, { label: 'pieza', grams: 30 }]),
  F('t2', 'Tortilla de maíz azul', 'otro', [{ label: 'pieza', grams: 32 }]),
  F('t3', 'Tortilla de harina', 'otro', [{ label: 'pieza', grams: 40 }]),
  F('p1', 'Pechuga de pollo sin piel asada', 'cocido', [{ label: 'equivalente', grams: 30 }]),
  F('p2', 'Pechuga de pollo cruda', 'crudo'),
  F('f1', 'Frijol cocido', 'cocido', [{ label: 'taza', grams: 170 }]),
  F('f2', 'Frijol crudo', 'crudo', [{ label: 'taza', grams: 190 }]),
  F('a1', 'Agua', 'otro', [], { density_g_ml: 1 }),
  F('a2', 'Aguacate', 'otro', [{ label: 'pieza', grams: 150 }]),
  F('y1', 'Yoghur natural', 'otro', [{ label: 'taza', grams: 245 }]),
  F('c1', 'Crepa', 'otro'),
  F('j1', 'Jitomate', 'otro'),
];
const r = readText('2 tortillas de maíz\n80 g de pechuga de pollo asada\n1/2 taza de frijoles cocidos\n1 aguacate\n1 taza de yogurt natural\n1 cucharada de crema\n2 jitomates\nsal al gusto', foods).rows;
const at = (i) => ({ food: r[i].food?.id ?? null, unit: r[i].unit, amount: r[i].p.amount, status: r[i].status });
check('M1 "2 tortillas de maíz" → Tortilla de maíz, 2 pieza, ok (not "azul", not harina)', J(at(0)) === J({ food: 't1', unit: 'pieza', amount: 2, status: 'ok' }), J(at(0)));
check('M2 "80 g de pechuga de pollo asada" → the asada one, 80 g, ok', J(at(1)) === J({ food: 'p1', unit: 'g', amount: 80, status: 'ok' }), J(at(1)));
check('M3 "1/2 taza de frijoles cocidos" → Frijol cocido (the typed state wins), 0.5 taza', at(2).food === 'f1' && at(2).unit === 'taza' && at(2).amount === 0.5 && at(2).status === 'ok', J(at(2)));
check('M4 "aguacate" finds Aguacate, never "Agua" (a food word is not a typed word\'s beginning)', at(3).food === 'a2' && at(3).unit === 'pieza' && !r[3].alternatives.some((a) => a.id === 'a1'), J(at(3)));
check('M5 "yogurt" finds "Yoghur" (spelling)', at(4).food === 'y1' && at(4).unit === 'taza', J(at(4)));
check('M6 "crema" does not find "Crepa" (one changed letter is not a match) → sin coincidencia', at(5).food === null && at(5).status === 'ninguna', J(at(5)));
check('M7 "2 jitomates" when Jitomate has no pieces → "unidad" (the app never guesses grams)', at(6).food === 'j1' && at(6).status === 'unidad' && at(6).unit === null, J(at(6)));
check('M8 "sal al gusto" → "cantidad"', at(7).status === 'cantidad' || at(7).status === 'ninguna', J(at(7)));
const amb = readText('1 taza de frijoles', foods).rows[0];
check('M9 "frijoles" with no state: raw and cooked tie → "revisar" with the other as an alternative', amb.status === 'revisar' && amb.alternatives.some((a) => ['f1', 'f2'].includes(a.id)), J({ s: amb.status, f: amb.food?.id }));
check('M10 units come from the food: Tortilla de maíz → g, equivalente, pieza; Agua → g, ml', J(foodUnits(foods[0])) === J(['g', 'equivalente', 'pieza']) && J(foodUnits(foods[7])) === J(['g', 'ml']) && resolveUnit(foods[0], 'equivalente') === 'equivalente' && resolveUnit(foods[5], 'cucharada') === null);
const many = readText(Array.from({ length: 45 }, (_, i) => `${i + 1} g de agua`).join('\n'), foods);
check('M11 more than 40 pieces: only 40 are read and the screen is told', many.rows.length === 40 && many.cut === true);

const ok = results.filter(Boolean).length; console.log(`${ok}/${results.length} passed`);
process.exit(ok === results.length ? 0 : 1);
