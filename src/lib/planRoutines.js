/**
 * Rutinas con fechas (inicio / fin) para planes individuales de jugador.
 *
 * - Cada rutina asignada guarda su rango de fechas y su semana base.
 * - Todas las semanas de la rutina repiten los mismos ejercicios.
 * - Asignar una rutina para otro periodo NO modifica las anteriores: se
 *   guardan juntas en `plan.routines` y el jugador ve la que toca por fecha.
 * - Cada semana tiene ids propios (rt…_w0_, rt…_w1_…) para que el progreso y
 *   los pesos registrados queden ligados a esa semana concreta.
 *
 * Módulo puro (sin localStorage ni red) para poder probarlo con node --test.
 */

/** Prefijo de semana en ids: «w1_…» o «rtabc_w1_…». */
const WEEK_PREFIX = /^(?:rt[a-z0-9]+_)?w\d+_/i;

export function slotIdOf(id) {
  return String(id ?? "").replace(WEEK_PREFIX, "");
}

export function weekPrefixOf(id) {
  const m = String(id ?? "").match(WEEK_PREFIX);
  return m ? m[0] : "";
}

/** Semilla estable para un hueco (igual en todas las semanas). */
export function slotSeedOf(id) {
  return slotIdOf(id).replace(/[^\w]/g, "").slice(-24) || "x";
}

const DAY_MS = 86400000;

function parseISO(iso) {
  const s = String(iso || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const t = Date.parse(`${s}T12:00:00Z`);
  return Number.isFinite(t) ? t : null;
}

function toISO(t) {
  return new Date(t).toISOString().slice(0, 10);
}

export function isoToday(now = new Date()) {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysISO(iso, days) {
  const t = parseISO(iso);
  if (t == null) return null;
  return toISO(t + days * DAY_MS);
}

/** Lunes (ISO) de la semana de `iso`. */
export function mondayISO(iso) {
  const t = parseISO(iso);
  if (t == null) return null;
  const dow = (new Date(t).getUTCDay() + 6) % 7;
  return toISO(t - dow * DAY_MS);
}

/** Nº de semanas de calendario (lun–dom) que toca el rango, fin incluido. */
export function weeksBetween(startISO, endISO) {
  const a = parseISO(mondayISO(startISO));
  const b = parseISO(mondayISO(endISO || startISO));
  if (a == null || b == null || b < a) return 1;
  return Math.max(1, Math.round((b - a) / (7 * DAY_MS)) + 1);
}

/** Índice (0…n-1) de la semana del plan que corresponde a `todayISO`. */
export function weekIndexForDate(startISO, todayISO, nWeeks) {
  const a = parseISO(mondayISO(startISO));
  const b = parseISO(mondayISO(todayISO));
  if (a == null || b == null) return 0;
  const idx = Math.floor((b - a) / (7 * DAY_MS));
  const max = Math.max(1, Number(nWeeks) || 1) - 1;
  return Math.min(max, Math.max(0, idx));
}

function sessionsFromDays(days, weekNumber) {
  return (days || [])
    .filter((d) => d?.sessions?.length)
    .map((d) => ({ ...d.sessions[0], dayName: d.day, week: weekNumber, weekNumber }));
}

function stripStatus(session) {
  const out = { ...session };
  delete out.status;
  delete out.completion;
  delete out.completedAt;
  return out;
}

/** Semana base limpia (sin estados de completado) para guardar en la rutina. */
export function baseDaysFromWeek(days) {
  return JSON.parse(JSON.stringify(days || [])).map((d) => ({
    day: d.day,
    shortDay: d.shortDay,
    date: d.date || d.day || "",
    sessions: (d.sessions || []).map((s) => {
      const clean = stripStatus(s);
      clean.id = slotIdOf(clean.id);
      delete clean.week;
      delete clean.weekNumber;
      const tagEx = (ex) => ({ ...ex, id: slotIdOf(ex.id) });
      if (Array.isArray(clean.blocks)) {
        clean.blocks = clean.blocks.map((b) => ({ ...b, exercises: (b.exercises || []).map(tagEx) }));
      }
      if (Array.isArray(clean.exercises)) clean.exercises = clean.exercises.map(tagEx);
      return clean;
    }),
  }));
}

/** Expande la semana base a N semanas con ids propios por semana. */
export function expandRoutineWeeks(routine) {
  const n = Math.max(1, Number(routine?.numWeeks) || 1);
  const base = routine?.baseDays || [];
  const weeks = [];
  for (let w = 0; w < n; w++) {
    const tag = `${routine.id}_w${w}_`;
    const days = JSON.parse(JSON.stringify(base)).map((d) => ({
      ...d,
      sessions: (d.sessions || []).map((s) => {
        const session = { ...s, id: `${tag}${slotIdOf(s.id)}`, week: w + 1, weekNumber: w + 1, routineId: routine.id };
        const tagEx = (ex) => ({ ...ex, id: `${tag}${slotIdOf(ex.id)}` });
        if (Array.isArray(session.blocks)) {
          session.blocks = session.blocks.map((b) => ({ ...b, exercises: (b.exercises || []).map(tagEx) }));
        }
        if (Array.isArray(session.exercises)) session.exercises = session.exercises.map(tagEx);
        return session;
      }),
    }));
    weeks.push({
      week: w + 1,
      label: `Semana ${w + 1}`,
      days,
      sessions: sessionsFromDays(days, w + 1),
      sameRoutine: true,
      startDate: routine.startDate,
      endDate: routine.endDate,
      routineId: routine.id,
    });
  }
  return weeks;
}

export function newRoutineId(now = Date.now()) {
  return `rt${Number(now).toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

/** Semana base desde un plan (weeks[0].days, o el propio día-array). */
export function firstWeekDays(plan) {
  if (!plan) return null;
  const weeks = Array.isArray(plan.weeks) ? plan.weeks : null;
  if (weeks?.[0]?.days?.length) return weeks[0].days;
  if (Array.isArray(plan) && plan[0]?.day != null) return plan;
  if (Array.isArray(plan.days)) return plan.days;
  return null;
}

/**
 * Construye una rutina con fechas a partir de un plan (semana 1 = ejercicios elegidos).
 * endDate es el último día incluido.
 */
export function buildRoutine({ plan, startDate, endDate, label = "", assignedAt = null, id = null }) {
  const days = firstWeekDays(plan);
  if (!days) return null;
  const start = String(startDate || "").slice(0, 10);
  const end = String(endDate || "").slice(0, 10) || addDaysISO(start, 27);
  return {
    id: id || newRoutineId(),
    label: label || "",
    startDate: start,
    endDate: end,
    numWeeks: weeksBetween(start, end),
    baseDays: baseDaysFromWeek(days),
    assignedAt: assignedAt || new Date().toISOString(),
  };
}

/**
 * Añade una rutina al historial sin tocar las de otros periodos.
 * Si se solapa con una anterior, la anterior se recorta hasta el día antes
 * del inicio de la nueva (o se quita si queda totalmente cubierta).
 */
export function mergeRoutine(existing = [], routine) {
  if (!routine) return existing || [];
  const out = [];
  for (const r of existing || []) {
    if (!r?.startDate) continue;
    if (r.id === routine.id) continue;
    const noOverlap = r.endDate < routine.startDate || r.startDate > routine.endDate;
    if (noOverlap) {
      out.push(r);
      continue;
    }
    if (r.startDate < routine.startDate) {
      const end = addDaysISO(routine.startDate, -1);
      out.push({ ...r, endDate: end, numWeeks: Math.min(r.numWeeks || 99, weeksBetween(r.startDate, end)) });
    } else if (r.endDate > routine.endDate) {
      // La anterior empieza dentro de la nueva y sigue después: conservamos el tramo final.
      const start = addDaysISO(routine.endDate, 1);
      out.push({ ...r, startDate: start, numWeeks: weeksBetween(start, r.endDate) });
    }
    // Totalmente cubierta → se sustituye por la nueva.
  }
  out.push(routine);
  return out.sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
}

/** Rutina que toca hoy; si no hay, la última pasada; si no, la próxima. */
export function pickRoutineForDate(routines = [], todayISO = isoToday()) {
  const list = (routines || []).filter((r) => r?.startDate);
  if (!list.length) return null;
  const active = list.find((r) => r.startDate <= todayISO && todayISO <= r.endDate);
  if (active) return active;
  const past = list.filter((r) => r.endDate < todayISO).sort((a, b) => b.endDate.localeCompare(a.endDate));
  if (past.length) return past[0];
  return list.slice().sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
}

/**
 * Sustituye weeks/startDate/endDate del plan por los de la rutina vigente.
 * Conserva el progreso guardado si la rutina activa ya era la misma.
 */
export function activateRoutineOnPlan(raw, todayISO = isoToday()) {
  if (!raw || !Array.isArray(raw.routines) || !raw.routines.length) return raw;
  const routine = pickRoutineForDate(raw.routines, todayISO);
  if (!routine) return raw;
  const sameActive = raw.activeRoutineId === routine.id
    && Array.isArray(raw.weeks)
    && raw.weeks.length === routine.numWeeks;
  const weeks = sameActive ? raw.weeks : expandRoutineWeeks(routine);
  return {
    ...raw,
    weeks,
    activeRoutineId: routine.id,
    startDate: routine.startDate,
    endDate: routine.endDate,
    assignment: { ...(raw.assignment || {}), startDate: routine.startDate, endDate: routine.endDate },
  };
}

/**
 * Antes de guardar: vuelca la semana editada a la rutina activa para que
 * los cambios no se pierdan al pasar a otra rutina y volver.
 */
export function syncActiveRoutine(routines, activeRoutineId, weeks) {
  if (!Array.isArray(routines) || !activeRoutineId || !Array.isArray(weeks) || !weeks.length) return routines;
  return routines.map((r) => {
    if (r.id !== activeRoutineId) return r;
    const days = weeks[0]?.days;
    if (!Array.isArray(days) || !days.length) return r;
    return { ...r, baseDays: baseDaysFromWeek(days) };
  });
}

/**
 * Aplica una edición de la semana visible (día/sesión/ejercicio por posición)
 * a todas las semanas del plan, que son copias de la misma rutina.
 * `mutate(days, weekIndex)` recibe una copia de los días de cada semana.
 */
export function applyEditToAllWeeks(weeks, mutate) {
  if (!Array.isArray(weeks)) return weeks;
  return weeks.map((w, wi) => {
    if (!Array.isArray(w?.days)) return w;
    const days = JSON.parse(JSON.stringify(w.days));
    mutate(days, wi);
    return { ...w, days, sessions: sessionsFromDays(days, w.week || wi + 1) };
  });
}
