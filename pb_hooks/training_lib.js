/// <reference path="../pb_data/types.d.ts" />
// training_lib.js — Planes de ejercicio (spec "Feature: Planes de ejercicio"): checks the collection rules cannot express.
// Shared by pb_hooks/training.pb.js (required inside each handler: hooks run in separate JS runtimes).

const MAX_ITEMS = 60, MAX_SETS = 20;
const RER = [5, 4, 3, 2, 1, 0, -1];   // 5 = "5+", -1 = fallo

function fail(m) { throw new BadRequestError(m); }
function jget(r, k) {   // a json field read as text, then parsed (r.get returns raw bytes)
  try { const v = JSON.parse(r.getString(k)); return v === null ? null : v; } catch (_) { return null; }
}
const text = (v, max, what) => {
  const s = String(v === null || v === undefined ? "" : v).replace(/\s+/g, " ").trim();
  if (s.length > max) fail(`${what}: máximo ${max} caracteres.`);
  return s;
};

// exercises: a trimmed name and a video link that is empty or http(s) only (never javascript: or data:)
function checkExercise(r) {
  r.set("name", text(r.getString("name"), 120, "Nombre"));
  if (!r.getString("name")) fail("Escribe el nombre del ejercicio.");
  r.set("pattern", text(r.getString("pattern"), 80, "Patrón de movimiento"));
  const v = r.getString("video_url").trim();
  if (v && !/^https?:\/\/[^\s"'<>]+$/i.test(v)) fail("El video debe ser un enlace que empiece con https://");
  r.set("video_url", v);
}

// routines: every line points to an exercise this nutritionist can use; sets 1–20; reps / rest short text; rer [lo, hi] or null.
// Each line gets a snapshot (name, group, video) of its exercise as it is now.
function buildRoutine(app, r) {
  const owner = r.getString("nutritionist");
  r.set("name", text(r.getString("name"), 120, "Nombre"));
  if (!r.getString("name")) fail("Escribe el nombre de la rutina.");
  const items = jget(r, "items") || [];
  if (!Array.isArray(items)) fail("La rutina no tiene el formato esperado.");
  if (!items.length) fail("Agrega al menos un ejercicio.");
  if (items.length > MAX_ITEMS) fail(`Máximo ${MAX_ITEMS} ejercicios por rutina.`);
  const out = items.map((it, i) => {
    const n = i + 1;
    if (!it || typeof it !== "object") fail(`Ejercicio ${n}: no tiene el formato esperado.`);
    let ex;
    try { ex = app.findRecordById("exercises", String(it.exercise || "")); } catch (_) { fail(`Ejercicio ${n}: ese ejercicio no existe.`); }
    const exOwner = ex.getString("nutritionist");
    if (exOwner && exOwner !== owner) fail(`Ejercicio ${n}: ese ejercicio no existe.`);
    const sets = Number(it.sets);
    if (!Number.isInteger(sets) || sets < 1 || sets > MAX_SETS) fail(`${ex.getString("name")}: las series van de 1 a ${MAX_SETS}.`);
    let rer = null;
    if (it.rer !== null && it.rer !== undefined && it.rer !== "") {
      const a = Array.isArray(it.rer) ? it.rer.map(Number) : [Number(it.rer), Number(it.rer)];
      if (a.length !== 2 || !a.every((x) => RER.indexOf(x) >= 0)) fail(`${ex.getString("name")}: el RER objetivo no es válido.`);
      rer = [Math.min(a[0], a[1]), Math.max(a[0], a[1])];
    }
    return {
      exercise: ex.id, sets, reps: text(it.reps, 20, `${ex.getString("name")}, repeticiones`), rer,
      rest: text(it.rest, 20, `${ex.getString("name")}, descanso`), note: text(it.note, 200, `${ex.getString("name")}, nota`),
      name: ex.getString("name"), group: ex.getString("muscle_group"), video: ex.getString("video_url"),
    };
  });
  r.set("items", out);
}

// archived_at is the server's time; it never moves once set
function stampArchive(r, o) {
  const was = o ? !!o.getString("archived_at") : false, is = !!r.getString("archived_at");
  if (!o) { r.set("archived_at", ""); return; }
  if (is && !was) r.set("archived_at", new Date().toISOString().replace("T", " "));
  if (is && was) r.set("archived_at", o.getString("archived_at"));
}

module.exports = { checkExercise, buildRoutine, stampArchive, MAX_ITEMS, MAX_SETS, RER };
