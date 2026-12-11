/**
 * Lectura/escritura del plan del jugador.
 * localStorage (caché) + API /api/player-plan (fuente de verdad cross-device).
 */

import { safeSetItem } from "./storageQuota.js";
import {
  activateRoutineOnPlan,
  syncActiveRoutine,
  weekIndexForDate,
  isoToday,
} from "./planRoutines.js";

export function playerPlanKey(userId) {
  return `depro_plan_${userId}`;
}

const PHYSICAL_WEEK_DAYS = [
  { day: "Lunes", shortDay: "LUN" },
  { day: "Martes", shortDay: "MAR" },
  { day: "Miércoles", shortDay: "MIÉ" },
  { day: "Jueves", shortDay: "JUE" },
  { day: "Viernes", shortDay: "VIE" },
  { day: "Sábado", shortDay: "SÁB" },
  { day: "Domingo", shortDay: "DOM" },
];

/** Semana física vacía (nunca entrenamientos técnicos/tácticos de demo). */
export function emptyPhysicalWeekPlan() {
  return PHYSICAL_WEEK_DAYS.map(({ day, shortDay }) => ({
    day,
    shortDay,
    date: "",
    sessions: [],
  }));
}

export function isMockTechnicalPlan(plan) {
  if (!Array.isArray(plan)) return false;
  const types = plan.flatMap((d) => (d.sessions || []).map((s) => String(s.type || "").toLowerCase()));
  const titles = plan.flatMap((d) => (d.sessions || []).map((s) => String(s.title || "").toLowerCase()));
  return types.some((t) => t === "technical" || t === "tactical")
    || titles.some((t) => t.includes("technical") || t.includes("tactical") || t.includes("rondo"));
}

/**
 * Normaliza el payload del motor (weeks[]) al formato día-array que consume
 * WeeklyPlanPage / Dashboard. Conserva weeks/assignment/profileSnapshot como meta.
 */
export function normalizePlayerPlan(raw) {
  if (!raw) return null;
  if (raw.premiumPending || raw.planPendingManual || raw.planError) return raw;

  const attachSnapshot = (view, source) => {
    const snap = source?.profileSnapshot
      || (Array.isArray(source) ? source.profileSnapshot : null)
      || null;
    if (snap) view.profileSnapshot = snap;
    return view;
  };

  // Ya es semana día-array
  if (Array.isArray(raw) && (raw.length === 0 || raw[0]?.day != null || raw[0]?.sessions != null)) {
    if (raw.startDate == null && raw._meta?.startDate) {
      raw.startDate = raw._meta.startDate;
    }
    return attachSnapshot(raw, raw);
  }

  // Rutinas con fechas: activar la que toca hoy (las demás quedan guardadas intactas)
  if (Array.isArray(raw.routines) && raw.routines.length) {
    raw = activateRoutineOnPlan(raw, isoToday());
  }

  // Objeto con weeks del motor / asignación admin
  const weeks = raw.weeks;
  if (Array.isArray(weeks) && weeks.length) {
    // La semana que se muestra sale del calendario (fecha de inicio → hoy).
    // Antes se usaba siempre la semana 1, así que cada semana real reutilizaba
    // los mismos ids de sesión y los pesos registrados se «duplicaban».
    const planStart = raw.startDate || weeks[0]?.startDate || weeks.startDate || null;
    const weekIdx = planStart
      ? weekIndexForDate(planStart, isoToday(), weeks.length)
      : Math.max(0, Math.min(weeks.length - 1, (Number(raw.semana_actual) || 1) - 1));
    const current = weeks[weekIdx];
    const days = Array.isArray(current?.days)
      ? current.days
      : Array.isArray(current)
        ? current
        : null;

    if (Array.isArray(days)) {
      const view = days.map((d) => ({ ...d }));
      view.weeks = weeks;
      view.assignment = raw.assignment || null;
      view.source = raw.source || "admin_manual";
      view.assignedTo = raw.assignedTo || null;
      view.sesiones = raw.sesiones || null;
      view.semana_actual = weekIdx + 1;
      view.startDate = raw.startDate || current?.startDate || weeks[0]?.startDate || null;
      view.premiumPending = false;
      view.planPendingManual = false;
      view.userId = raw.userId || raw.assignedTo || null;
      view.endDate = raw.endDate || current?.endDate || null;
      if (Array.isArray(raw.routines)) view.routines = raw.routines;
      if (raw.activeRoutineId) view.activeRoutineId = raw.activeRoutineId;
      if (raw.hasAssignedPlan) view.hasAssignedPlan = true;
      if (raw.planRevision) view.planRevision = raw.planRevision;
      if (raw.altaDate) view.altaDate = raw.altaDate;
      if (days.sesiones_semana) view.sesiones_semana = days.sesiones_semana;
      if (days.sesiones_pendientes_compensar) {
        view.sesiones_pendientes_compensar = days.sesiones_pendientes_compensar;
      }
      return attachSnapshot(view, raw);
    }

    // Fallback: construir días desde sessions planas de la semana
    if (Array.isArray(current?.sessions)) {
      const DAY_ORDER = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
      const byDay = Object.fromEntries(DAY_ORDER.map((d) => [d, []]));
      for (const s of current.sessions) {
        const day = s.dayName || s.day || s.assignedDay;
        if (day && byDay[day]) byDay[day].push(s);
      }
      const view = DAY_ORDER.map((day) => ({
        day,
        shortDay: day.slice(0, 1),
        date: "",
        sessions: byDay[day],
      }));
      view.weeks = weeks;
      view.assignment = raw.assignment || null;
      view.source = raw.source || "admin_manual";
      view.assignedTo = raw.assignedTo || null;
      view.semana_actual = weekIdx + 1;
      view.startDate = raw.startDate || current?.startDate || weeks[0]?.startDate || null;
      view.premiumPending = false;
      view.planPendingManual = false;
      if (Array.isArray(raw.routines)) view.routines = raw.routines;
      if (raw.activeRoutineId) view.activeRoutineId = raw.activeRoutineId;
      return attachSnapshot(view, raw);
    }
  }

  return attachSnapshot(raw, raw);
}

/** Vista día-array segura para UI admin / swap (nunca un objeto suelto). */
export function weekDaysFromPlan(plan) {
  if (!plan || plan.premiumPending || plan.planPendingManual || plan.planError) {
    return emptyPhysicalWeekPlan();
  }
  if (Array.isArray(plan) && (plan.length === 0 || plan[0]?.day != null || plan[0]?.sessions != null)) {
    return plan;
  }
  if (Array.isArray(plan.days)) return plan.days;
  const normalized = normalizePlayerPlan(plan);
  if (Array.isArray(normalized)) return normalized;
  return emptyPhysicalWeekPlan();
}

/**
 * JSON.stringify de un Array descarta weeks/startDate/etc.
 * Guardamos siempre un objeto plano para que el mesociclo sobreviva recargas.
 */
export function toPersistablePlan(plan) {
  if (!plan) return plan;
  if (plan.premiumPending || plan.planPendingManual || plan.planError) {
    return {
      premiumPending: !!plan.premiumPending,
      planPendingManual: !!plan.planPendingManual,
      planError: plan.planError || null,
      message: plan.message || "",
      sessions: plan.sessions || [],
      createdAt: plan.createdAt || null,
    };
  }
  const weeks = Array.isArray(plan.weeks) && plan.weeks.length ? plan.weeks : null;
  if (weeks) {
    return {
      weeks,
      assignment: plan.assignment || null,
      source: plan.source || "engine",
      assignedTo: plan.assignedTo || null,
      sesiones: plan.sesiones || null,
      semana_actual: plan.semana_actual || 1,
      startDate: plan.startDate || weeks[0]?.startDate || null,
      endDate: plan.endDate || weeks[0]?.endDate || weeks.endDate || null,
      profileSnapshot: plan.profileSnapshot || null,
      refrescos_usados_mes: plan.refrescos_usados_mes || 0,
      lastEditedAt: plan.lastEditedAt || null,
      userId: plan.userId || null,
      monthlyRefreshAt: plan.monthlyRefreshAt || null,
      hasAssignedPlan: !!plan.hasAssignedPlan,
      altaDate: plan.altaDate || plan.assignment?.startDate || null,
      planRevision: plan.planRevision || plan.assignment?.assignedAt || null,
      ...(Array.isArray(plan.routines) && plan.routines.length
        ? {
          routines: syncActiveRoutine(plan.routines, plan.activeRoutineId, weeks),
          activeRoutineId: plan.activeRoutineId || null,
        }
        : {}),
    };
  }
  if (Array.isArray(plan)) {
    return {
      weeks: [{
        week: 1,
        label: "Semana 1",
        days: plan.map((d) => ({ ...d })),
        sessions: plan.flatMap((d) => (d.sessions || []).map((s) => ({ ...s, dayName: d.day }))),
        sameRoutine: true,
        startDate: plan.startDate || null,
        endDate: plan.endDate || null,
      }],
      source: plan.source || "engine",
      startDate: plan.startDate || null,
      endDate: plan.endDate || null,
      semana_actual: plan.semana_actual || 1,
      profileSnapshot: plan.profileSnapshot || null,
      refrescos_usados_mes: plan.refrescos_usados_mes || 0,
      lastEditedAt: plan.lastEditedAt || null,
      userId: plan.userId || null,
    };
  }
  return plan;
}

export function loadPlayerPlan(userId) {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(playerPlanKey(userId));
    return raw ? normalizePlayerPlan(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function savePlayerPlan(userId, plan) {
  if (!userId || !plan) return;
  safeSetItem(localStorage, playerPlanKey(userId), JSON.stringify(toPersistablePlan(plan)));
}

export function clearPlayerPlan(userId) {
  if (!userId) return;
  try {
    localStorage.removeItem(playerPlanKey(userId));
  } catch { /* ignore */ }
}

async function authHeaders() {
  try {
    const { supabase } = await import("./supabase.js");
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

/** Plan tal cual está guardado en el servidor (sin normalizar). null si no hay o falla. */
export async function fetchPlayerPlanRaw(userId) {
  if (!userId) return null;
  try {
    const headers = await authHeaders();
    const res = await fetch(`/api/player-plan?userId=${encodeURIComponent(userId)}`, { headers });
    if (!res.ok) return null;
    const json = await res.json().catch(() => ({}));
    return json?.plan || null;
  } catch {
    return null;
  }
}

/** Descarga el plan asignado desde el servidor y lo cachea localmente. */
export async function fetchPlayerPlan(userId) {
  if (!userId) return null;
  try {
    const headers = await authHeaders();
    const res = await fetch(`/api/player-plan?userId=${encodeURIComponent(userId)}`, { headers });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return null;
    if (!json.plan) return null;
    const normalized = normalizePlayerPlan(json.plan);
    savePlayerPlan(userId, normalized);
    return loadPlayerPlan(userId) || normalized;
  } catch {
    return null;
  }
}

/** Persiste el plan en el servidor (admin o el propio jugador). */
export async function persistPlayerPlanRemote(userId, plan) {
  if (!userId || !plan) return { ok: false, error: "datos incompletos" };
  try {
    const headers = {
      "Content-Type": "application/json",
      ...(await authHeaders()),
    };
    const res = await fetch("/api/player-plan", {
      method: "POST",
      headers,
      body: JSON.stringify({ userId, plan: toPersistablePlan(plan) }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json.error || "Error al guardar" };
    savePlayerPlan(userId, plan);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e?.message || "Error de red" };
  }
}
