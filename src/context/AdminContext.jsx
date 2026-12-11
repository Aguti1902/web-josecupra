import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { clients as initialClients, weeklyPlan as initialPlan } from "../data/mockData";
import { supabase } from "../lib/supabase";
import { applyEditToAllWeeks, weekPrefixOf, slotIdOf } from "../lib/planRoutines";
import { loadPlayerPlan, savePlayerPlan, persistPlayerPlanRemote, fetchPlayerPlan, emptyPhysicalWeekPlan, isMockTechnicalPlan, weekDaysFromPlan } from "../lib/playerPlanStorage";
import {
  getPlayerFeedback,
  addPlayerFeedback,
  deletePlayerFeedback,
  archivePlayerFeedback as archiveStoredFeedback,
} from "../lib/playerFeedback";

const AdminContext = createContext(null);

function clientInitials(name = "") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "?";
}

/** Convierte un usuario jugador de /api/admin-users al formato de cliente del panel. */
export function mapPlayerToClient(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: "player",
    plan: user.plan || "player-essential",
    billingSource: user.billingSource || null,
    phone: user.phone || user.telefono || null,
    telefono: user.telefono || user.phone || null,
    age: user.edad || user.age || null,
    objective: user.objetivo || (Array.isArray(user.objetivos) ? user.objetivos.join(" + ") : null),
    trainingDays: user.frecuencia || null,
    disponibles: user.disponibles || null,
    diaCompeticion: user.diaCompeticion || null,
    material: user.material || null,
    clubCode: user.clubCode || null,
    lesion: user.lesion || [],
    lesionSubtipo: user.lesionSubtipo || [],
    experiencia: user.experiencia || null,
    deporte: user.deporte || null,
    planPendingManual: !!user.planPendingManual,
    club: {
      name: user.clubName || "Plan individual",
      logo: clientInitials(user.name),
      primaryColor: "#0A36F7",
    },
    joinedDate: user.created_at
      ? new Date(user.created_at).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
      : undefined,
    subscriptionStatus: user.subscriptionStatus,
  };
}

function defaultContent() {
  return { videos: [], pdfs: [] };
}

// Initial admin state: one plan per client, content library per client
function buildInitialState() {
  const plans = {};
  const content = {};
  const feedbackMap = {};

  initialClients
    .filter((c) => c.role !== "admin")
    .forEach((c) => {
      plans[c.id] = JSON.parse(JSON.stringify(initialPlan));
      content[c.id] = {
        videos: [
          { id: 1, title: "Sprint Mechanics - Full Breakdown", url: "#", size: "58 MB", uploadedAt: "Apr 16, 2025", session: "Physical Conditioning" },
          { id: 2, title: "Hamstring Prevention Protocol", url: "#", size: "0.8 MB", uploadedAt: "Apr 10, 2025", session: "Prevention" },
        ],
        pdfs: [
          { id: 1, title: "Week 15 - Full Plan PDF", url: "#", size: "1.2 MB", uploadedAt: "Apr 14, 2025" },
          { id: 2, title: "Hamstring Prevention Protocol", url: "#", size: "0.8 MB", uploadedAt: "Apr 10, 2025" },
        ],
      };
      // Sin feedback mock: solo mensajes realmente enviados por el preparador
      feedbackMap[c.id] = [];
    });

  return { plans, content, feedbackMap };
}

const initialState = buildInitialState();


/** El jugador ve session.blocks: tras editar session.exercises, reflejarlo en los bloques. */
function syncBlocksFromExercises(session) {
  if (!session || !Array.isArray(session.blocks) || !session.blocks.length) return;
  const list = session.exercises || [];
  const byId = new Map(list.map((e) => [String(e.id), e]));
  const placed = new Set();
  session.blocks = session.blocks.map((b) => ({
    ...b,
    exercises: (b.exercises || [])
      .filter((e) => byId.has(String(e.id)))
      .map((e) => {
        placed.add(String(e.id));
        return byId.get(String(e.id));
      }),
  }));
  for (const ex of list) {
    if (placed.has(String(ex.id))) continue;
    const type = String(ex.blockType || "principal").toLowerCase();
    const target = session.blocks.find((b) => String(b.type || "").toLowerCase() === type)
      || session.blocks.find((b) => /principal/i.test(String(b.type || b.label || "")))
      || session.blocks[session.blocks.length - 1];
    target.exercises = [...(target.exercises || []), ex];
  }
}

export function AdminProvider({ children }) {
  const [clientPlans, setClientPlans] = useState(initialState.plans);
  const [clientContent, setClientContent] = useState(initialState.content);
  const [clientFeedback, setClientFeedback] = useState(initialState.feedbackMap);
  const [clients, setClients] = useState(
    initialClients.filter((c) => c.role !== "admin")
  );
  const [allUsers, setAllUsers] = useState([]);
  const [clientsLoading, setClientsLoading] = useState(false);

  const ensureClientAssets = useCallback((clientIds) => {
    if (!clientIds.length) return;
    setClientPlans((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const id of clientIds) {
        const stored = loadPlayerPlan(id);
        if (stored && !stored.planError) {
          if (JSON.stringify(next[id]) !== JSON.stringify(stored)) {
            next[id] = stored;
            changed = true;
          }
        } else if (!next[id] || isMockTechnicalPlan(next[id])) {
          next[id] = emptyPhysicalWeekPlan();
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    setClientContent((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const id of clientIds) {
        if (!next[id]) {
          next[id] = defaultContent();
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    setClientFeedback((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const id of clientIds) {
        const stored = getPlayerFeedback(id);
        if (JSON.stringify(next[id] || []) !== JSON.stringify(stored)) {
          next[id] = stored;
          changed = true;
        } else if (!next[id]) {
          next[id] = stored;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const refreshClients = useCallback(async () => {
    setClientsLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      const res = await fetch("/api/admin-users", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return;
      const list = (json.users || []);
      const players = list
        .filter((u) => u.type === "player" || u.role === "player")
        .map(mapPlayerToClient);
      setClients(players);
      setAllUsers(list);
      try {
        localStorage.setItem("depro_admin_clients", JSON.stringify(
          list.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role || (u.type === "player" ? "player" : u.role),
            teamRole: u.teamRole,
            tipo: u.type,
            type: u.type,
            clubId: u.clubId,
            plan: u.plan,
            subscriptionStatus: u.subscriptionStatus,
            billingSource: u.billingSource,
            manualPrice: u.manualPrice,
          }))
        ));
      } catch { /* ignore */ }
      ensureClientAssets(players.map((p) => p.id));
    } catch {
      /* sin conexión: mantener lista actual */
    } finally {
      setClientsLoading(false);
    }
  }, [ensureClientAssets]);

  const hydrateClientPlan = useCallback(async (clientId) => {
    if (!clientId) return null;
    const remote = await fetchPlayerPlan(clientId);
    const stored = remote || loadPlayerPlan(clientId);
    let nextPlan;
    if (stored?.premiumPending || stored?.planPendingManual) {
      nextPlan = stored;
    } else if (stored && !stored.planError && !isMockTechnicalPlan(stored)) {
      nextPlan = Array.isArray(stored) ? stored : weekDaysFromPlan(stored);
    } else {
      nextPlan = emptyPhysicalWeekPlan();
    }
    setClientPlans((prev) => ({ ...prev, [clientId]: nextPlan }));
    setClientFeedback((prev) => ({ ...prev, [clientId]: getPlayerFeedback(clientId) }));
    return nextPlan;
  }, []);

  useEffect(() => {
    refreshClients();
  }, [refreshClients]);

  // ── PLAN ──────────────────────────────────────────────────────────
  const persistClientPlan = useCallback((clientId, plan) => {
    if (clientId && plan) {
      savePlayerPlan(clientId, plan);
      void persistPlayerPlanRemote(clientId, plan);
    }
  }, []);

  /**
   * Aplica una edición del admin a la semana visible Y a todas las semanas del
   * plan (son la misma rutina). Antes solo cambiaba la semana 1 y se perdían
   * las fechas y el resto de semanas al guardar.
   * mutate(days, makeId) → makeId(base) genera un id con el prefijo de esa semana.
   */
  const editClientPlan = useCallback((clientId, mutate, { ensureBase = false } = {}) => {
    setClientPlans((prev) => {
      let current = prev[clientId];
      if (ensureBase && (!current || isMockTechnicalPlan(current))) current = emptyPhysicalWeekPlan();
      if (!Array.isArray(current)) return prev;

      const visible = JSON.parse(JSON.stringify(Array.from(current)));
      const stamp = Date.now();
      const visiblePrefix = weekPrefixOf(visible.flatMap((d) => d.sessions || [])[0]?.id);
      mutate(visible, (base) => `${visiblePrefix}${base}_${stamp}`);

      let next = visible;
      if (Array.isArray(current.weeks) && current.weeks.length) {
        const weeks = applyEditToAllWeeks(current.weeks, (days, wi) => {
          const prefix = weekPrefixOf(days.flatMap((d) => d.sessions || [])[0]?.id) || `w${wi}_`;
          mutate(days, (base) => `${prefix}${base}_${stamp}`);
        });
        const viewIdx = Math.max(0, Math.min(weeks.length - 1, (Number(current.semana_actual) || 1) - 1));
        next = weeks[viewIdx]?.days ? JSON.parse(JSON.stringify(weeks[viewIdx].days)) : visible;
        next.weeks = weeks;
      }
      for (const key of Object.keys(current)) {
        if (Number.isNaN(Number(key)) && key !== "weeks" && next[key] === undefined) next[key] = current[key];
      }
      next.lastEditedAt = new Date().toISOString();
      persistClientPlan(clientId, next);
      return { ...prev, [clientId]: next };
    });
  }, [persistClientPlan]);

  const updateSession = useCallback((clientId, dayIdx, sessionIdx, updates) => {
    editClientPlan(clientId, (days) => {
      const s = days[dayIdx]?.sessions?.[sessionIdx];
      if (!s) return;
      // Solo el contenido: cada semana conserva sus ids, estado y nº de semana
      const {
        id: _id, status: _st, completion: _c, completedAt: _ca, week: _w, weekNumber: _wn, ...rest
      } = updates || {};
      const prefix = weekPrefixOf(s.id);
      const retag = (ex) => ({ ...ex, id: `${prefix}${slotIdOf(ex.id)}` });
      if (Array.isArray(rest.exercises)) rest.exercises = rest.exercises.map(retag);
      if (Array.isArray(rest.blocks)) {
        rest.blocks = rest.blocks.map((b) => ({ ...b, exercises: (b.exercises || []).map(retag) }));
      }
      days[dayIdx].sessions[sessionIdx] = { ...s, ...rest };
    });
  }, [editClientPlan]);

  const addSession = useCallback((clientId, dayIdx, session) => {
    editClientPlan(clientId, (days, makeId) => {
      if (!days[dayIdx]) return;
      days[dayIdx].sessions = days[dayIdx].sessions || [];
      days[dayIdx].sessions.push({ ...session, id: makeId("manual") });
    }, { ensureBase: true });
  }, [editClientPlan]);

  const deleteSession = useCallback((clientId, dayIdx, sessionIdx) => {
    editClientPlan(clientId, (days) => {
      days[dayIdx]?.sessions?.splice(sessionIdx, 1);
    });
  }, [editClientPlan]);

  const addExercise = useCallback((clientId, dayIdx, sessionIdx, exercise) => {
    editClientPlan(clientId, (days, makeId) => {
      const s = days[dayIdx]?.sessions?.[sessionIdx];
      if (!s) return;
      s.exercises = s.exercises || [];
      s.exercises.push({ ...exercise, id: makeId("ex") });
      syncBlocksFromExercises(s);
    });
  }, [editClientPlan]);

  const updateExercise = useCallback((clientId, dayIdx, sessionIdx, exIdx, updates) => {
    editClientPlan(clientId, (days) => {
      const list = days[dayIdx]?.sessions?.[sessionIdx]?.exercises;
      if (!list?.[exIdx]) return;
      const { id: _ignore, ...rest } = updates || {};
      list[exIdx] = { ...list[exIdx], ...rest };
      syncBlocksFromExercises(days[dayIdx].sessions[sessionIdx]);
    });
  }, [editClientPlan]);

  const deleteExercise = useCallback((clientId, dayIdx, sessionIdx, exIdx) => {
    editClientPlan(clientId, (days) => {
      const s = days[dayIdx]?.sessions?.[sessionIdx];
      if (!s?.exercises?.[exIdx]) return;
      s.exercises.splice(exIdx, 1);
      syncBlocksFromExercises(s);
    });
  }, [editClientPlan]);

  const setClientPlan = useCallback((clientId, plan) => {
    setClientPlans((prev) => ({ ...prev, [clientId]: plan }));
    persistClientPlan(clientId, plan);
  }, [persistClientPlan]);

  // ── CONTENT ───────────────────────────────────────────────────────
  const addVideo = useCallback((clientId, video) => {
    setClientContent((prev) => ({
      ...prev,
      [clientId]: {
        ...prev[clientId],
        videos: [
          { ...video, id: Date.now(), uploadedAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) },
          ...(prev[clientId]?.videos || []),
        ],
      },
    }));
  }, []);

  const deleteVideo = useCallback((clientId, videoId) => {
    setClientContent((prev) => ({
      ...prev,
      [clientId]: {
        ...prev[clientId],
        videos: prev[clientId].videos.filter((v) => v.id !== videoId),
      },
    }));
  }, []);

  const addPdf = useCallback((clientId, pdf) => {
    setClientContent((prev) => ({
      ...prev,
      [clientId]: {
        ...prev[clientId],
        pdfs: [
          { ...pdf, id: Date.now(), uploadedAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) },
          ...(prev[clientId]?.pdfs || []),
        ],
      },
    }));
  }, []);

  const deletePdf = useCallback((clientId, pdfId) => {
    setClientContent((prev) => ({
      ...prev,
      [clientId]: {
        ...prev[clientId],
        pdfs: prev[clientId].pdfs.filter((p) => p.id !== pdfId),
      },
    }));
  }, []);

  // ── FEEDBACK (persistido → visible para el jugador) ───────────────
  const addFeedback = useCallback((clientId, feedback) => {
    const saved = addPlayerFeedback(clientId, feedback);
    if (!saved) return;
    setClientFeedback((prev) => ({
      ...prev,
      [clientId]: getPlayerFeedback(clientId),
    }));
  }, []);

  const deleteFeedback = useCallback((clientId, feedbackId) => {
    deletePlayerFeedback(clientId, feedbackId);
    setClientFeedback((prev) => ({
      ...prev,
      [clientId]: getPlayerFeedback(clientId),
    }));
  }, []);

  const archiveFeedback = useCallback((clientId, feedbackId) => {
    archiveStoredFeedback(clientId, feedbackId);
    setClientFeedback((prev) => ({
      ...prev,
      [clientId]: getPlayerFeedback(clientId),
    }));
  }, []);

  return (
    <AdminContext.Provider
      value={{
        clients,
        allUsers,
        clientsLoading,
        refreshClients,
        hydrateClientPlan,
        clientPlans,
        clientContent,
        clientFeedback,
        updateSession,
        addSession,
        deleteSession,
        addExercise,
        updateExercise,
        deleteExercise,
        setClientPlan,
        addVideo,
        deleteVideo,
        addPdf,
        deletePdf,
        addFeedback,
        deleteFeedback,
        archiveFeedback,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used within AdminProvider");
  return ctx;
}
