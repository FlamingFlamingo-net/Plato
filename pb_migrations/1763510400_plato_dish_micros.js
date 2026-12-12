/// <reference path="../pb_data/types.d.ts" />
// AHT Fitness: micronutrients in recipes (spec "Feature: Nutrient breakdown (tables + pie charts) and recipe photos", s2).
// Recalculates every existing recipe once so its nutrition gains micros / micros_incomplete (dishes_lib.js). Saved diets,
// templates and meal plans keep their snapshots (v38 rule): their screens say "Actualiza las recetas" until "Actualizar".
// The recipe's own numbers (kcal, macros) do not change. Down: nothing to undo (the extra keys are harmless).

migrate((app) => {
  const D = require(`${__hooks}/dishes_lib.js`);
  const rows = app.findAllRecords("dishes");
  for (const dish of rows) {
    const items = D.jget(dish, "items");
    if (!Array.isArray(items) || !items.length) continue;
    const out = D.compute(app, items.filter((x) => x && !x.missing && !x.problem), "recalc");
    if (out.missing || !out.nutrition) continue;              // a line cannot be computed now: leave the recipe as it is
    const old = D.jget(dish, "nutrition") || {};
    const n = Object.assign({}, old, { micros: out.nutrition.micros, micros_incomplete: out.nutrition.micros_incomplete });
    if (items.some((x) => x && (x.missing || x.problem))) continue;   // flagged recipes keep their last numbers untouched
    dish.set("nutrition", n);
    app.save(dish);
  }
}, (app) => {});
