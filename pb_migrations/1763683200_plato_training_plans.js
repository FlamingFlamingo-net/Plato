/// <reference path="../pb_data/types.d.ts" />
// AHT Fitness: Planes de ejercicio, slice s2 (spec "Feature: Planes de ejercicio"): the patient's training plan.
// One plan per patient: start_date (the week of that date is week 1), weeks = [ { "1".."7": { title, items } } ] (a missing day is a
// rest day; after the last week the patient keeps seeing the last week), notes = indicaciones the patient sees.
// items are the same lines as a routine, with the server's snapshot of each exercise (pb_hooks/training_lib.js buildPlan).
// The patient reads only her own plan; her nutritionist writes it while the account is open; deleting the patient deletes it.
// Undo (ask first, it deletes every training plan): /pb/pocketbase migrate down 1

migrate((app) => {
  const patients = app.findCollectionByNameOrId("patients");
  const nutritionists = app.findCollectionByNameOrId("nutritionists");
  const c = new Collection({
    type: "base",
    name: "training_plans",
    fields: [
      { name: "patient", type: "relation", required: true, maxSelect: 1, collectionId: patients.id, cascadeDelete: true },
      { name: "nutritionist", type: "relation", required: true, maxSelect: 1, collectionId: nutritionists.id, cascadeDelete: true },
      { name: "start_date", type: "text", required: true, max: 10 },
      { name: "notes", type: "text", max: 1000 },
      { name: "weeks", type: "json", maxSize: 400000 },
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_training_plans_patient ON training_plans (patient)"],
  });
  app.save(c);
  const isNutri = '@request.auth.collectionName = "nutritionists"';
  const isPatient = '@request.auth.collectionName = "patients"';
  const nutriOfPatient = `${isNutri} && patient.nutritionist = @request.auth.id`;
  c.listRule = `(${isPatient} && patient = @request.auth.id) || (${nutriOfPatient})`;
  c.viewRule = c.listRule;
  c.createRule = `${isNutri} && @request.body.nutritionist = @request.auth.id && @request.body.patient.nutritionist = @request.auth.id && @request.body.patient.archived_at = ""`;
  c.updateRule = `${nutriOfPatient} && patient.archived_at = "" && @request.body.patient:isset = false && @request.body.nutritionist:isset = false`;
  c.deleteRule = `${nutriOfPatient} && patient.archived_at = ""`;
  app.save(c);
}, (app) => {
  app.delete(app.findCollectionByNameOrId("training_plans"));
});
