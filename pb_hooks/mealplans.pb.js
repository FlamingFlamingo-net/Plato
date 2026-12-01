/// <reference path="../pb_data/types.d.ts" />
// Planes de comidas (spec "Feature: Planes de comidas"): what the collection rules cannot express.
// One day only, at least one meal, no deleted recipes (mealplans_lib.js); recipe snapshots and totals (plan_lib.js, the same
// arithmetic as diets); snacks default 2; archived_at is the server's time. Whatever plan_calc a client sends is replaced.
// (Hooks run in separate JS runtimes: the shared helpers are required inside each handler.)

onRecordCreateRequest((e) => {
  const P = require(`${__hooks}/plan_lib.js`);
  const M = require(`${__hooks}/mealplans_lib.js`);
  const r = e.record, body = e.requestInfo().body || {};
  if (body.snacks === undefined || body.snacks === null || body.snacks === "") r.set("snacks", 2);
  r.set("archived_at", "");
  r.set("name", r.getString("name").trim());
  M.check(e.app, r, null);
  const out = P.build(e.app, r, null, body.plan_refresh);
  r.set("plan", out.plan);
  r.set("plan_calc", out.calc);
  e.next();
}, "meal_plans");

onRecordUpdateRequest((e) => {
  const P = require(`${__hooks}/plan_lib.js`);
  const M = require(`${__hooks}/mealplans_lib.js`);
  const r = e.record, o = r.original(), body = e.requestInfo().body || {};
  r.set("name", r.getString("name").trim());
  M.check(e.app, r, o);
  const was = !!o.getString("archived_at"), is = !!r.getString("archived_at");
  if (is && !was) r.set("archived_at", new Date().toISOString().replace("T", " "));
  if (is && was) r.set("archived_at", o.getString("archived_at"));
  const out = P.build(e.app, r, o, body.plan_refresh);
  r.set("plan", out.plan);
  r.set("plan_calc", out.calc);
  e.next();
}, "meal_plans");
