/// <reference path="../pb_data/types.d.ts" />
// AHT Fitness: Planes de ejercicio, slice s3 (spec "Feature: Planes de ejercicio"): "Lo hice" — the patient's record of a training day.
// One per patient and day. The server fills title / week / weekday from her plan for that date (pb_hooks/training.pb.js); the patient
// writes comment (optional) and minutes (optional; they count for the activity goal). The patient may change the comment and minutes,
// or delete the record, until her nutritionist replies. The nutritionist marks it seen and gives the same ★ + text feedback as meals
// (pb_hooks/feedback_lib.js). Undo (ask first, it deletes every training record): /pb/pocketbase migrate down 1

migrate((app) => {
  const patients = app.findCollectionByNameOrId("patients");
  const c = new Collection({
    type: "base",
    name: "training_logs",
    fields: [
      { name: "patient", type: "relation", required: true, maxSelect: 1, collectionId: patients.id, cascadeDelete: true },
      { name: "date", type: "text", required: true, pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
      { name: "title", type: "text", max: 60 },
      { name: "week", type: "number", onlyInt: true, min: 1, max: 12 },
      { name: "weekday", type: "number", onlyInt: true, min: 1, max: 7 },
      { name: "exercises", type: "number", onlyInt: true, min: 0, max: 60 },
      { name: "comment", type: "text", max: 500 },
      { name: "minutes", type: "number", onlyInt: true, min: 0, max: 600 },
      { name: "seen_at", type: "date" },
      { name: "feedback_text", type: "text", max: 500 },
      { name: "feedback_stars", type: "number", min: 1, max: 3, onlyInt: true },
      { name: "feedback_at", type: "date" },
      { name: "feedback_edited", type: "bool" },
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_training_logs_patient_date ON training_logs (patient, date)"],
  });
  app.save(c);
  const isNutri = '@request.auth.collectionName = "nutritionists"';
  const isPatient = '@request.auth.collectionName = "patients"';
  const nutriOfPatient = `${isNutri} && patient.nutritionist = @request.auth.id`;
  const serverMade = ["seen_at", "feedback_text", "feedback_stars", "feedback_at", "feedback_edited", "title", "week", "weekday", "exercises"];
  const patientKeeps = serverMade.map((f) => `@request.body.${f}:isset = false`).join(" && ");
  const nutriKeeps = ["patient", "date", "title", "week", "weekday", "exercises", "comment", "minutes", "feedback_at", "feedback_edited"].map((f) => `@request.body.${f}:isset = false`).join(" && ");
  c.listRule = `(${isPatient} && patient = @request.auth.id) || (${nutriOfPatient})`;
  c.viewRule = c.listRule;
  c.createRule = `${isPatient} && @request.body.patient = @request.auth.id && @request.auth.archived_at = "" && ${patientKeeps}`;
  c.updateRule = `(${isPatient} && patient = @request.auth.id && patient.archived_at = "" && feedback_at = "" && @request.body.patient:isset = false && @request.body.date:isset = false && ${patientKeeps})`
    + ` || (${nutriOfPatient} && patient.archived_at = "" && ${nutriKeeps})`;
  c.deleteRule = `${isPatient} && patient = @request.auth.id && patient.archived_at = "" && feedback_at = ""`;
  app.save(c);
}, (app) => {
  app.delete(app.findCollectionByNameOrId("training_logs"));
});
