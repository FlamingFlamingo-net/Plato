/// <reference path="../pb_data/types.d.ts" />
// AHT Fitness: Planes de ejercicio, slice s1 (spec "Feature: Planes de ejercicio"): the exercise library and Rutinas.
// exercises: the base library (nutritionist empty, loaded by the admin from the client's sheet, read-only for everyone) plus each
//   nutritionist's own exercises (only she sees them). Never deleted through the API: archived and restored, like every Catálogo list.
// routines: one reusable training day (a list of exercises with sets, reps, target RER, rest, note), private to its nutritionist.
//   items = [{ exercise, sets, reps, rer: [lo, hi] | null, rest, note }]; the server adds a snapshot of each exercise
//   (name, group, video) on every save (pb_hooks/training.pb.js), so a later plan copy needs nothing else.
// Patients cannot read either collection (slice s2 copies what they need into their plan).
// Undo (ask first, it deletes exercises and routines): /pb/pocketbase migrate down 1

migrate((app) => {
  const nutritionists = app.findCollectionByNameOrId("nutritionists");
  const GROUPS = ["pectoral", "espalda", "biceps", "triceps", "deltoides_anterior", "deltoides_medio", "deltoides_posterior",
    "cuadriceps", "isquiosurales", "gluteo", "abdomen", "pantorrilla", "trapecio", "aductor", "otro"];

  const ex = new Collection({
    type: "base",
    name: "exercises",
    fields: [
      { name: "nutritionist", type: "relation", required: false, maxSelect: 1, collectionId: nutritionists.id, cascadeDelete: true },
      { name: "name", type: "text", required: true, min: 1, max: 120 },
      { name: "muscle_group", type: "select", required: true, maxSelect: 1, values: GROUPS },
      { name: "pattern", type: "text", max: 80 },
      { name: "video_url", type: "text", max: 500 },
      { name: "dataset", type: "text", max: 40 },
      { name: "archived_at", type: "date" },
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_exercises_owner_name ON exercises (nutritionist, name)"],
  });
  app.save(ex);
  const isNutri = '@request.auth.collectionName = "nutritionists"';
  ex.listRule = `${isNutri} && (nutritionist = "" || nutritionist = @request.auth.id)`;
  ex.viewRule = ex.listRule;
  ex.createRule = `${isNutri} && @request.body.nutritionist = @request.auth.id && @request.body.dataset:isset = false`;
  ex.updateRule = `${isNutri} && nutritionist = @request.auth.id && @request.body.nutritionist:isset = false && @request.body.dataset:isset = false`;
  ex.deleteRule = null;   // admin only (archive instead)
  app.save(ex);

  const rt = new Collection({
    type: "base",
    name: "routines",
    fields: [
      { name: "nutritionist", type: "relation", required: true, maxSelect: 1, collectionId: nutritionists.id, cascadeDelete: true },
      { name: "name", type: "text", required: true, min: 1, max: 120 },
      { name: "notes", type: "text", max: 1000 },
      { name: "items", type: "json", maxSize: 60000 },
      { name: "archived_at", type: "date" },
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_routines_owner_name ON routines (nutritionist, name)"],
  });
  app.save(rt);
  const owner = `nutritionist = @request.auth.id && ${isNutri}`;
  rt.listRule = owner;
  rt.viewRule = owner;
  rt.createRule = `${isNutri} && @request.body.nutritionist = @request.auth.id`;
  rt.updateRule = `${owner} && @request.body.nutritionist:isset = false`;
  rt.deleteRule = owner;
  app.save(rt);
}, (app) => {
  app.delete(app.findCollectionByNameOrId("routines"));
  app.delete(app.findCollectionByNameOrId("exercises"));
});
