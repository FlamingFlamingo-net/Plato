/// <reference path="../pb_data/types.d.ts" />
// AHT Fitness: Planes de comidas (spec "Feature: Planes de comidas"). A meal plan is ONE day of meals, reusable in diets.
// Same shape as a diet day so plan_lib.js validates it and computes its totals: meals = { "1": { slot: text } },
// plan = { "1": { slot: [ { dish, servings } ] } }, plan_calc written by the server. Only day "1" is allowed (pb_hooks/mealplans.pb.js).
// Private to the nutritionist who made it; patients cannot read it. Applying it copies the day into a diet (on screen).
// Undo (ask first, it deletes meal plans): /pb/pocketbase migrate down 1

migrate((app) => {
  const nutritionists = app.findCollectionByNameOrId("nutritionists");
  const c = new Collection({
    type: "base",
    name: "meal_plans",
    fields: [
      { name: "nutritionist", type: "relation", required: true, maxSelect: 1, collectionId: nutritionists.id, cascadeDelete: true },
      { name: "name", type: "text", required: true, min: 1, max: 120 },
      { name: "notes", type: "text", max: 1000 },
      { name: "snacks", type: "number", onlyInt: true, min: 0, max: 4 },
      { name: "meals", type: "json", maxSize: 20000 },
      { name: "plan", type: "json", maxSize: 20000 },
      { name: "plan_calc", type: "json", maxSize: 40000 },
      { name: "archived_at", type: "date" },
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_meal_plans_owner_name ON meal_plans (nutritionist, name)"],
  });
  app.save(c);

  const owner = 'nutritionist = @request.auth.id && @request.auth.collectionName = "nutritionists"';
  c.listRule = owner;
  c.viewRule = owner;
  c.createRule = '@request.auth.collectionName = "nutritionists" && @request.body.nutritionist = @request.auth.id';
  c.updateRule = `${owner} && @request.body.nutritionist:isset = false`;
  c.deleteRule = owner;
  app.save(c);
}, (app) => {
  app.delete(app.findCollectionByNameOrId("meal_plans"));
});
