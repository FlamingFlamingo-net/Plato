/// <reference path="../pb_data/types.d.ts" />
// training_lib.js — Planes de ejercicio (spec "Feature: Planes de ejercicio"): checks the collection rules cannot express.
// Shared by pb_hooks/training.pb.js (required inside each handler: hooks run in separate JS runtimes).

const MAX_ITEMS = 60, MAX_SETS = 20, MAX_WEEKS = 12;
const RER = [5, 4, 3, 2, 1, 0, -1];   // 5 = "5+", -1 = fallo

function fail(m) { throw new BadRequestError(m); }
function jget(r, k) {   // a json field read as text, then parsed (r.get returns raw bytes)
  try { const v = JSON.parse(r.getString(k)); return v === null ? null : v; } catch (_) { return null; }
}
// one way to write accents (NFC): the client's sheet mixes "ó" with "o" + a combining accent, which look the same but differ
const text = (v, max, what) => {
  const s = String(v === null || v === undefined ? "" : v).normalize("NFC").replace(/\s+/g, " ").trim();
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
  r.set("items", buildItems(app, items, owner, ""));
}

// lines of a routine or of a plan day (where = "Lunes, semana 2: " in messages)
function buildItems(app, items, owner, where) {
  if (!Array.isArray(items)) fail(`${where}la lista de ejercicios no tiene el formato esperado.`);
  if (items.length > MAX_ITEMS) fail(`${where}máximo ${MAX_ITEMS} ejercicios por día.`);
  return items.map((it, i) => {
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
}

// training_plans: 1–12 weeks; each week { "1".."7": { title, items } } (a missing day = rest); a day needs a title or exercises.
// The patient's service must include training; the start date is a day (YYYY-MM-DD).
const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
function buildPlan(app, r) {
  let patient;
  try { patient = app.findRecordById("patients", r.getString("patient")); } catch (_) { fail("Ese paciente no existe."); }
  const svc = patient.getString("service");
  if (svc !== "training" && svc !== "both") fail("Este paciente no tiene el servicio de entrenamiento. Actívalo en su Resumen.");
  const owner = r.getString("nutritionist");
  const start = r.getString("start_date").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || isNaN(Date.parse(start + "T00:00:00Z"))) fail("Elige la fecha de inicio del plan.");
  r.set("start_date", start);
  r.set("notes", text(r.getString("notes"), 1000, "Indicaciones"));
  const weeks = jget(r, "weeks");
  if (!Array.isArray(weeks) || !weeks.length) fail("El plan necesita al menos una semana.");
  if (weeks.length > MAX_WEEKS) fail(`Máximo ${MAX_WEEKS} semanas por plan.`);
  const out = weeks.map((w, wi) => {
    if (!w || typeof w !== "object" || Array.isArray(w)) fail(`Semana ${wi + 1}: no tiene el formato esperado.`);
    const days = {};
    for (const k of Object.keys(w)) {
      const d = Number(k);
      if (!Number.isInteger(d) || d < 1 || d > 7 || String(d) !== k) fail(`Semana ${wi + 1}: día desconocido.`);
      const where = `${DAYS[d - 1]}, semana ${wi + 1}: `;
      const day = w[k] || {};
      const title = text(day.title, 60, `${where}nombre del día`);
      const items = buildItems(app, day.items || [], owner, where);
      if (!title && !items.length) continue;   // nothing = rest day
      days[k] = { title, items };
    }
    return days;
  });
  r.set("weeks", out);
}

// archived_at is the server's time; it never moves once set
function stampArchive(r, o) {
  const was = o ? !!o.getString("archived_at") : false, is = !!r.getString("archived_at");
  if (!o) { r.set("archived_at", ""); return; }
  if (is && !was) r.set("archived_at", new Date().toISOString().replace("T", " "));
  if (is && was) r.set("archived_at", o.getString("archived_at"));
}

// "Lo hice" (slice s3): which plan day a date is (same rule as the screen, js/training.js planDay): the week of start_date is
// week 1, after the last week the last week repeats; null = before the start or a rest day.
function planDayOf(plan, ymd) {
  const dayNum = (s) => Math.floor(Date.parse(s + "T00:00:00Z") / 86400000);
  const wd = (s) => ((new Date(s + "T00:00:00Z").getUTCDay() + 6) % 7) + 1;
  let weeks = null;
  try { weeks = JSON.parse(plan.getString("weeks")); } catch (_) { weeks = null; }
  const start = plan.getString("start_date");
  if (!Array.isArray(weeks) || !weeks.length || !start || dayNum(ymd) < dayNum(start)) return null;
  const raw = Math.floor(((dayNum(ymd) - (wd(ymd) - 1)) - (dayNum(start) - (wd(start) - 1))) / 7);
  const week = Math.min(raw, weeks.length - 1), weekday = wd(ymd);
  const day = weeks[week] && weeks[week][String(weekday)];
  return day ? { week: week + 1, weekday, day } : null;
}
function checkTrainingLog(app, r, isNew) {
  r.set("comment", text(r.getString("comment"), 500, "Comentario"));
  const m = r.get("minutes");
  if (m !== null && m !== undefined && m !== "" && (!Number.isInteger(Number(m)) || Number(m) < 0 || Number(m) > 600)) fail("Los minutos van de 0 a 600.");
  if (!isNew) return;
  let patient;
  try { patient = app.findRecordById("patients", r.getString("patient")); } catch (_) { fail("Ese paciente no existe."); }
  const svc = patient.getString("service");
  if (svc !== "training" && svc !== "both") fail("Tu plan no incluye entrenamiento.");
  const date = r.getString("date");
  const ymd = (ms) => new Date(ms).toISOString().slice(0, 10);
  const now = Date.now();
  if (date > ymd(now + 864e5)) fail("La fecha no puede ser en el futuro.");
  if (date < ymd(now - 3 * 864e5)) fail("Solo puedes marcar entrenamientos de hoy o ayer.");
  let plan;
  try { plan = app.findFirstRecordByFilter("training_plans", "patient = {:p}", { p: patient.id }); } catch (_) { fail("Aún no tienes plan de ejercicio."); }
  const pd = planDayOf(plan, date);
  if (!pd) fail("Ese día no tiene entrenamiento en tu plan.");
  r.set("title", pd.day.title || "Entrenamiento");
  r.set("week", pd.week);
  r.set("weekday", pd.weekday);
  r.set("exercises", (pd.day.items || []).length);
}

module.exports = { checkExercise, buildRoutine, buildItems, buildPlan, planDayOf, checkTrainingLog, stampArchive, MAX_ITEMS, MAX_SETS, MAX_WEEKS, RER };
