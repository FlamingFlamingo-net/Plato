// Helpers for pb_hooks/mealplans.pb.js (required inside each handler): Planes de comidas (spec "Feature: Planes de comidas").
// check(app, record, original|null) throws BadRequestError when:
// - meals or plan hold any day other than "1" (a meal plan is one day)
// - the plan holds no meal at all (no text, no recipe)
// - a recipe line points to a recipe that no longer exists (same rule as weekly templates: remove it to save)

function check(app, r, original) {
  const P = require(`${__hooks}/plan_lib.js`);
  const fail = (m) => { throw new BadRequestError(m); };
  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  const meals = P.jget(r, "meals") || {};
  const plan = P.jget(r, "plan") || {};
  if (!isObj(meals) || !isObj(plan)) fail("El plan de comidas no es válido.");
  for (const d of Object.keys(meals).concat(Object.keys(plan))) if (d !== "1") fail("Un plan de comidas es un solo día.");
  const day = isObj(meals["1"]) ? meals["1"] : {}, lines = isObj(plan["1"]) ? plan["1"] : {};
  const hasText = Object.keys(day).some((k) => String(day[k] || "").trim());
  const hasDish = Object.keys(lines).some((k) => Array.isArray(lines[k]) && lines[k].length);
  if (!hasText && !hasDish) fail("Escribe al menos una comida o agrega una receta.");
  const owner = r.getString("nutritionist");
  const old = original ? (P.jget(original, "plan_calc") || {}) : {};
  for (const k of Object.keys(lines)) {
    for (const l of (Array.isArray(lines[k]) ? lines[k] : [])) {
      const id = isObj(l) ? String(l.dish || "") : "";
      if (!id) continue;   // plan_lib refuses it with its own message
      let dish = null;
      try { dish = app.findFirstRecordByFilter("dishes", "id = {:id} && nutritionist = {:me}", { id: id, me: owner }); } catch (_) { dish = null; }
      if (!dish) {
        const snap = old.dishes && old.dishes[id];
        fail(snap ? `La receta “${snap.name}” fue borrada: quítala para guardar el plan.` : "Una de las recetas no existe o no es tuya.");
      }
    }
  }
}

module.exports = { check };
