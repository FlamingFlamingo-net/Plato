/// <reference path="../pb_data/types.d.ts" />
// Planes de ejercicio, slice s1 (spec "Feature: Planes de ejercicio"): exercises and Rutinas (pb_hooks/training_lib.js).

onRecordCreateRequest((e) => {
  const T = require(`${__hooks}/training_lib.js`);
  T.checkExercise(e.record);
  T.stampArchive(e.record, null);
  e.next();
}, "exercises");

onRecordUpdateRequest((e) => {
  const T = require(`${__hooks}/training_lib.js`);
  T.checkExercise(e.record);
  T.stampArchive(e.record, e.record.original());
  e.next();
}, "exercises");

onRecordCreateRequest((e) => {
  const T = require(`${__hooks}/training_lib.js`);
  T.buildRoutine(e.app, e.record);
  T.stampArchive(e.record, null);
  e.next();
}, "routines");

onRecordUpdateRequest((e) => {
  const T = require(`${__hooks}/training_lib.js`);
  T.buildRoutine(e.app, e.record);
  T.stampArchive(e.record, e.record.original());
  e.next();
}, "routines");

// the patient's plan (slice s2)
onRecordCreateRequest((e) => {
  const T = require(`${__hooks}/training_lib.js`);
  T.buildPlan(e.app, e.record);
  e.next();
}, "training_plans");

onRecordUpdateRequest((e) => {
  const T = require(`${__hooks}/training_lib.js`);
  T.buildPlan(e.app, e.record);
  e.next();
}, "training_plans");

// "Lo hice" (slice s3): the server fills the day from the plan; the feedback fields follow the meal rules (feedback_lib.js)
onRecordCreateRequest((e) => {
  const T = require(`${__hooks}/training_lib.js`);
  T.checkTrainingLog(e.app, e.record, true);
  e.next();
}, "training_logs");

onRecordUpdateRequest((e) => {
  const T = require(`${__hooks}/training_lib.js`);
  T.checkTrainingLog(e.app, e.record, false);
  require(`${__hooks}/feedback_lib.js`).feedbackUpdate(e, true);
}, "training_logs");
