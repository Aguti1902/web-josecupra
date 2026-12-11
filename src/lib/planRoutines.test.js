import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  slotIdOf,
  weeksBetween,
  weekIndexForDate,
  buildRoutine,
  mergeRoutine,
  pickRoutineForDate,
  expandRoutineWeeks,
  activateRoutineOnPlan,
  applyEditToAllWeeks,
  isoToday,
  addDaysISO,
  mondayISO,
} from "./planRoutines.js";
import { buildFourWeekPlan, replaceExerciseWithLibrary } from "./playerPlanEngine.js";
import { normalizePlayerPlan, toPersistablePlan } from "./playerPlanStorage.js";
import { assignPlanToPlayer } from "./adminAssignPlan.js";
import { saveLoadLog, findLatestLoadLog } from "./loadLogs.js";

function installLocalStorage() {
  const data = {};
  globalThis.localStorage = {
    getItem(k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
    setItem(k, v) { data[k] = String(v); },
    removeItem(k) { delete data[k]; },
    key(i) { return Object.keys(data)[i] ?? null; },
    get length() { return Object.keys(data).length; },
  };
  return data;
}

const USER = {
  id: "player_1",
  objetivo: "Fuerza",
  objetivos: ["Fuerza"],
  frecuencia: "2",
  material: ["Gimnasio completo"],
  experiencia: "1–3 años",
  edad: 22,
  deporte: "Fútbol",
  diaCompeticion: "Fin de semana",
  disponibles: ["Lunes", "Jueves"],
  lesion: [],
};

const allExercises = (days) => days.flatMap((d) => (d.sessions || []).flatMap((s) => [
  ...(s.exercises || []),
  ...(s.blocks || []).flatMap((b) => b.exercises || []),
]));
const names = (days) => allExercises(days).map((e) => e.name).join("|");

describe("planRoutines: utilidades de fechas", () => {
  it("cuenta semanas de calendario con fin incluido", () => {
    assert.equal(weeksBetween("2027-01-04", "2027-01-31"), 4);
    assert.equal(weeksBetween("2027-01-06", "2027-02-02"), 5);
    assert.equal(weeksBetween("2027-01-04", "2027-01-04"), 1);
  });

  it("calcula la semana del plan según la fecha", () => {
    assert.equal(weekIndexForDate("2027-01-04", "2027-01-04", 4), 0);
    assert.equal(weekIndexForDate("2027-01-04", "2027-01-12", 4), 1);
    assert.equal(weekIndexForDate("2027-01-04", "2027-03-01", 4), 3);
    assert.equal(weekIndexForDate("2027-01-04", "2026-12-01", 4), 0);
  });

  it("slotIdOf quita el prefijo de semana y de rutina", () => {
    assert.equal(slotIdOf("w2_v2_10_0_1"), "v2_10_0_1");
    assert.equal(slotIdOf("rtabc12_w3_v2_10_0_1"), "v2_10_0_1");
  });
});

describe("Rutina personalizada: mismos ejercicios todas las semanas", () => {
  it("elegir un ejercicio de la biblioteca cambia TODAS las semanas, no solo la 1", () => {
    const weeks = buildFourWeekPlan(USER, { startDate: "2027-01-04" });
    const target = allExercises(weeks[0].days).find((e) => e.catalogId != null);
    assert.ok(target, "hay ejercicio de catálogo");
    const lib = { id: 999001, nombre: "Ejercicio elegido por José" };
    const next = replaceExerciseWithLibrary({ weeks, days: weeks[0].days }, null, target.id, lib);
    for (const w of next.weeks) {
      assert.ok(names(w.days).includes("Ejercicio elegido por José"), `semana ${w.week}`);
    }
    // Un segundo cambio sobre el mismo ejercicio también llega a todas las semanas
    const changed = allExercises(next.weeks[1].days).find((e) => e.name === "Ejercicio elegido por José");
    const lib2 = { id: 999002, nombre: "Segundo cambio" };
    const next2 = replaceExerciseWithLibrary(
      { weeks: next.weeks, days: next.weeks[1].days }, null, changed.id, lib2,
    );
    for (const w of next2.weeks) {
      assert.ok(names(w.days).includes("Segundo cambio"), `semana ${w.week} (2º cambio)`);
      assert.ok(!names(w.days).includes("Ejercicio elegido por José"));
    }
  });

  it("una edición del admin se aplica a todas las semanas", () => {
    const weeks = buildFourWeekPlan(USER, { startDate: "2027-01-04" });
    const dayIdx = weeks[0].days.findIndex((d) => d.sessions?.length);
    const out = applyEditToAllWeeks(weeks, (days) => {
      days[dayIdx].sessions[0].title = "Sesión de José";
    });
    for (const w of out) {
      assert.equal(w.days[dayIdx].sessions[0].title, "Sesión de José");
      assert.equal(w.sessions[0].title, "Sesión de José");
    }
  });
});

describe("Rutinas con fechas", () => {
  it("la rutina dura exactamente las semanas elegidas y repite los ejercicios", () => {
    const weeks = buildFourWeekPlan(USER, { startDate: "2027-01-04" });
    const r = buildRoutine({ plan: { weeks }, startDate: "2027-01-04", endDate: "2027-02-28" });
    assert.equal(r.numWeeks, 8);
    const expanded = expandRoutineWeeks(r);
    assert.equal(expanded.length, 8);
    const base = names(expanded[0].days);
    for (const w of expanded) assert.equal(names(w.days), base);
    // ids distintos por semana (para registrar pesos y progreso por separado)
    const ids = expanded.map((w) => w.days.find((d) => d.sessions.length).sessions[0].id);
    assert.equal(new Set(ids).size, 8);
  });

  it("una rutina para el mes siguiente no toca la anterior", () => {
    const weeks = buildFourWeekPlan(USER, { startDate: "2027-01-04" });
    const jan = buildRoutine({ plan: { weeks }, startDate: "2027-01-04", endDate: "2027-01-31", label: "Enero" });
    const feb = buildRoutine({ plan: { weeks }, startDate: "2027-02-01", endDate: "2027-02-28", label: "Febrero" });
    const list = mergeRoutine(mergeRoutine([], jan), feb);
    assert.equal(list.length, 2);
    assert.deepEqual(list[0], jan);
    assert.equal(pickRoutineForDate(list, "2027-01-20").label, "Enero");
    assert.equal(pickRoutineForDate(list, "2027-02-10").label, "Febrero");
  });

  it("si se solapan, la anterior se acorta al día antes de la nueva", () => {
    const weeks = buildFourWeekPlan(USER, { startDate: "2027-01-04" });
    const a = buildRoutine({ plan: { weeks }, startDate: "2027-01-04", endDate: "2027-02-28" });
    const b = buildRoutine({ plan: { weeks }, startDate: "2027-02-01", endDate: "2027-03-28" });
    const list = mergeRoutine([a], b);
    assert.equal(list[0].endDate, "2027-01-31");
    assert.equal(list[0].numWeeks, 4);
    assert.equal(list[1].startDate, "2027-02-01");
  });

  it("el plan se guarda y se recupera con todas sus rutinas", () => {
    const weeks = buildFourWeekPlan(USER, { startDate: "2027-01-04" });
    const today = isoToday();
    const r = buildRoutine({ plan: { weeks }, startDate: addDaysISO(today, -10), endDate: addDaysISO(today, 30) });
    const future = buildRoutine({ plan: { weeks }, startDate: addDaysISO(today, 31), endDate: addDaysISO(today, 60) });
    const raw = activateRoutineOnPlan({ source: "admin_manual", routines: [r, future] });
    const view = normalizePlayerPlan(raw);
    assert.equal(view.activeRoutineId, r.id);
    const stored = toPersistablePlan(view);
    assert.equal(stored.routines.length, 2);
    assert.equal(stored.activeRoutineId, r.id);
    const again = normalizePlayerPlan(JSON.parse(JSON.stringify(stored)));
    assert.equal(again.weeks.length, r.numWeeks);
  });
});

describe("El jugador ve la semana que toca y sus pesos van por semana", () => {
  let store;
  beforeEach(() => {
    store = installLocalStorage();
    globalThis.fetch = async (url, opts = {}) => {
      if (String(url).includes("/api/player-plan") && opts.method === "POST") {
        const body = JSON.parse(opts.body);
        store.__remote = JSON.stringify(body.plan);
        return { ok: true, json: async () => ({ ok: true }) };
      }
      if (String(url).includes("/api/player-plan")) {
        return { ok: true, json: async () => ({ plan: store.__remote ? JSON.parse(store.__remote) : null }) };
      }
      return { ok: false, json: async () => ({}) };
    };
  });
  afterEach(() => {
    delete globalThis.localStorage;
    delete globalThis.fetch;
  });

  it("muestra la semana actual (no siempre la 1) y separa los pesos de cada semana", async () => {
    const today = isoToday();
    const start = addDaysISO(mondayISO(today), -14); // hoy = semana 3
    const weeks = buildFourWeekPlan(USER, { startDate: start });
    const view = await assignPlanToPlayer({
      userId: "player_1",
      plan: { weeks },
      startDate: start,
      endDate: addDaysISO(start, 8 * 7 - 1),
      existingPlan: null,
    });
    assert.equal(view.weeks.length, 8);
    assert.equal(view.semana_actual, 3);
    const s3 = view.find((d) => d.sessions?.length).sessions[0];
    assert.equal(s3.weekNumber, 3);

    const s1 = view.weeks[0].days.find((d) => d.sessions?.length).sessions[0];
    assert.notEqual(s1.id, s3.id);
    const ex1 = s1.exercises[0];
    saveLoadLog("player_1", {
      exerciseId: ex1.id, catalogId: ex1.catalogId, exerciseName: ex1.name,
      sessionId: s1.id, weekNumber: 1, weight: "60",
    });
    const ex3 = s3.exercises[0];
    const prefill = findLatestLoadLog("player_1", {
      exerciseId: ex3.id, catalogId: ex3.catalogId, exerciseName: ex3.name,
      sessionId: s3.id, weekNumber: 3,
    });
    assert.equal(prefill, null, "la semana 3 empieza vacía, no copia los kilos de la semana 1");
  });

  it("asignar la rutina del mes siguiente conserva la del mes actual", async () => {
    const today = isoToday();
    const start = mondayISO(today);
    const weeks = buildFourWeekPlan(USER, { startDate: start });
    await assignPlanToPlayer({ userId: "player_1", plan: { weeks }, startDate: start, endDate: addDaysISO(start, 27), label: "Actual" });
    const nextStart = addDaysISO(start, 28);
    const view = await assignPlanToPlayer({ userId: "player_1", plan: { weeks }, startDate: nextStart, endDate: addDaysISO(nextStart, 27), label: "Siguiente" });
    assert.equal(view.routines.length, 2);
    assert.deepEqual(view.routines.map((r) => r.label), ["Actual", "Siguiente"]);
    // Hoy sigue mandando la rutina actual
    assert.equal(view.routines.find((r) => r.id === view.activeRoutineId).label, "Actual");
  });
});
