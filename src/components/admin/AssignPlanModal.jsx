import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Search, X, AlertCircle, Loader2 } from "lucide-react";
import {
  fetchAssignablePlayers,
  fetchAssignableClubTargets,
  listAssignablePlayers,
  assignPlanToPlayer,
  assignClubAutoPlan,
  fetchPlayerRoutines,
} from "../../lib/adminAssignPlan";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(iso, days) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Semanas (redondeando hacia arriba) entre dos fechas, ambas incluidas. */
function weeksInRange(startISO, endISO) {
  if (!startISO || !endISO || endISO < startISO) return 0;
  const a = Date.parse(`${startISO}T12:00:00Z`);
  const b = Date.parse(`${endISO}T12:00:00Z`);
  return Math.max(1, Math.ceil((Math.round((b - a) / 86400000) + 1) / 7));
}

function formatDateES(iso) {
  if (!iso) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

function addWeeksISO(iso, weeks) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + weeks * 7);
  return d.toISOString().slice(0, 10);
}

/**
 * Modal reutilizable para asignar planes (jugador o club auto).
 * Flujo: buscar → seleccionar → asignar (sin segundo desplegable vacío).
 * mode: "player" | "club"
 */
export default function AssignPlanModal({
  open,
  onClose,
  onAssigned,
  mode = "player",
  planPreview = null,
  profile = null,
  questionnaire = null,
  defaultCycles = 1,
  /** Preselecciona este jugador/destino al abrir (p. ej. tras alta admin). */
  defaultSelectedId = "",
  defaultSelectedLabel = "",
  defaultKind = "",
  defaultClubId = "",
  defaultTeamId = "",
}) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [targets, setTargets] = useState([]);
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [startDate, setStartDate] = useState(todayISO());
  const [endDate, setEndDate] = useState("");
  const [cycles, setCycles] = useState(Math.min(6, Math.max(1, Number(defaultCycles) || 1)));
  const [durationWeeks, setDurationWeeks] = useState(4);
  const [routineLabel, setRoutineLabel] = useState("");
  const [existingRoutines, setExistingRoutines] = useState([]);
  const [loadingRoutines, setLoadingRoutines] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSelectedId(defaultSelectedId || "");
    setStartDate(todayISO());
    setCycles(Math.min(6, Math.max(1, Number(defaultCycles) || 1)));
    setDurationWeeks(4);
    setRoutineLabel("");
    setExistingRoutines([]);
    setError(null);
    setSuccess(null);
    setLoading(false);
    setLoadingTargets(true);
    const load = mode === "club" ? fetchAssignableClubTargets() : fetchAssignablePlayers();
    load
      .then((list) => {
        let merged = list || [];
        if (mode === "player") {
          const local = listAssignablePlayers();
          const map = new Map();
          for (const t of [...local, ...merged]) {
            if (t?.id) map.set(t.id, t);
          }
          merged = [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "es"));
        }
        setTargets(merged);
        if (defaultSelectedId) {
          const synthetic = {
            id: defaultSelectedId,
            name: defaultSelectedLabel || (mode === "club" ? "Entrenador recién creado" : "Jugador recién creado"),
            email: "",
            role: mode === "club" ? "coach" : "player",
            kind: defaultKind || (mode === "club" ? "entrenador" : "player"),
            clubId: defaultClubId || null,
            teamId: defaultTeamId || null,
            isSoloCoach: mode === "club",
          };
          if (merged.some((t) => t.id === defaultSelectedId)) {
            setTargets((prev) => prev.map((t) => (
              t.id === defaultSelectedId
                ? { ...t, ...synthetic, name: t.name || synthetic.name, clubId: t.clubId || synthetic.clubId, teamId: t.teamId || synthetic.teamId }
                : t
            )));
            setSelectedId(defaultSelectedId);
          } else {
            setTargets((prev) => [synthetic, ...prev.filter((t) => t.id !== defaultSelectedId)]);
            setSelectedId(defaultSelectedId);
          }
        }
      })
      .catch(() => setTargets([]))
      .finally(() => setLoadingTargets(false));
  }, [open, defaultCycles, mode, defaultSelectedId, defaultSelectedLabel, defaultKind, defaultClubId, defaultTeamId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return targets;
    return targets.filter((t) =>
      [t.name, t.email, t.id, t.kind].filter(Boolean).some((v) => String(v).toLowerCase().includes(q))
    );
  }, [targets, query]);

  const selected = targets.find((t) => t.id === selectedId) || null;

  // Club: fin según ciclos. Jugador: fin según la duración elegida (último día incluido).
  useEffect(() => {
    if (!startDate || mode !== "club") return;
    const n = Math.min(6, Math.max(1, Number(cycles) || 1));
    setEndDate(addWeeksISO(startDate, n * 4));
  }, [startDate, cycles, mode]);

  useEffect(() => {
    if (!startDate || mode === "club") return;
    const w = Math.min(52, Math.max(1, Number(durationWeeks) || 1));
    setEndDate(addDaysISO(startDate, w * 7 - 1));
  }, [startDate, durationWeeks, mode]);

  // Rutinas que ya tiene el jugador, para elegir fechas sin pisarlas.
  useEffect(() => {
    if (!open || mode === "club" || !selectedId) {
      setExistingRoutines([]);
      return;
    }
    let cancelled = false;
    setLoadingRoutines(true);
    fetchPlayerRoutines(selectedId)
      .then((list) => { if (!cancelled) setExistingRoutines(list || []); })
      .catch(() => { if (!cancelled) setExistingRoutines([]); })
      .finally(() => { if (!cancelled) setLoadingRoutines(false); });
    return () => { cancelled = true; };
  }, [open, mode, selectedId]);

  const overlapping = existingRoutines.filter((r) => startDate && endDate && !(r.endDate < startDate || r.startDate > endDate));

  if (!open) return null;

  const handleAssign = async () => {
    setError(null);
    setSuccess(null);
    if (!selectedId || !selected) {
      setError("Selecciona un destino en la lista.");
      return;
    }
    setLoading(true);
    try {
      const n = Math.min(6, Math.max(1, Number(cycles) || 1));
      let payload;
      if (mode === "club") {
        if (!questionnaire) throw new Error("Cuestionario requerido para club auto");
        payload = assignClubAutoPlan({
          targetId: selected.id,
          kind: selected.kind,
          clubId: selected.clubId,
          teamId: selected.teamId,
          questionnaire,
          startDate,
          endDate,
          cycles: n,
        });
      } else {
        if (!endDate || endDate < startDate) throw new Error("La fecha de fin debe ser igual o posterior a la de inicio.");
        payload = await assignPlanToPlayer({
          userId: selected.id,
          plan: planPreview || null,
          profile: profile || null,
          startDate,
          endDate,
          label: routineLabel.trim(),
        });
      }
      setSuccess(
        mode === "club"
          ? `Plan club auto asignado a ${selected.name} (${n} ciclo${n > 1 ? "s" : ""} · ${n * 4} semanas).`
          : `Rutina asignada a ${selected.name} del ${formatDateES(startDate)} al ${formatDateES(endDate)} (${weeksInRange(startDate, endDate)} semanas). Las rutinas de otras fechas se mantienen.`
      );
      onAssigned?.(payload);
    } catch (e) {
      setError(e?.message || "No se pudo asignar el plan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-depro w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-depro-border">
          <div>
            <h2 className="font-bold text-depro-dark text-lg">Asignar plan</h2>
            <p className="text-xs text-depro-gray mt-0.5">
              {mode === "club"
                ? "Motor club automático → club / equipo / entrenador / coordinador"
                : "Plan individual → jugador"}
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-depro-gray-light text-depro-gray">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-sm font-medium text-depro-dark mb-1">
              {mode === "club" ? "Buscar destino" : "Buscar jugador"}
            </label>
            <div className="relative mb-2">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-depro-gray" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre o email…"
                className="w-full border border-depro-border rounded-lg pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-depro-blue/30"
              />
            </div>

            <div className="border border-depro-border rounded-xl max-h-48 overflow-y-auto divide-y divide-depro-border">
              {loadingTargets && (
                <div className="px-3 py-6 text-sm text-depro-gray flex items-center justify-center gap-2">
                  <Loader2 size={14} className="animate-spin" /> Cargando destinos…
                </div>
              )}
              {!loadingTargets && filtered.length === 0 && (
                <div className="px-3 py-6 text-sm text-amber-800 bg-amber-50 text-center">
                  No hay destinos disponibles. Crea o sincroniza usuarios desde admin.
                </div>
              )}
              {!loadingTargets && filtered.map((t) => {
                const active = selectedId === t.id;
                return (
                  <button
                    key={`${t.kind || "player"}:${t.id}`}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full text-left px-3 py-2.5 text-sm transition-colors ${
                      active ? "bg-depro-blue-light text-depro-blue" : "hover:bg-depro-gray-light text-depro-dark"
                    }`}
                  >
                    <div className="font-semibold">{t.name}</div>
                    <div className="text-xs text-depro-gray mt-0.5">
                      {mode === "club" && t.kind ? `${t.kind} · ` : ""}
                      {t.email || t.id}
                    </div>
                  </button>
                );
              })}
            </div>
            {selected && (
              <p className="text-xs text-depro-blue font-semibold mt-2">
                Seleccionado: {selected.name}
                {selected.kind ? ` (${selected.kind})` : ""}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-depro-dark mb-1">Fecha inicio</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border border-depro-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-depro-blue/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-depro-dark mb-1">Fecha fin</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border border-depro-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-depro-blue/30"
              />
            </div>
          </div>

          {mode !== "club" && (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-depro-dark mb-1">
                  Duración <span className="text-depro-gray font-normal">(semanas · cambia la fecha fin)</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={52}
                    value={durationWeeks}
                    onChange={(e) => setDurationWeeks(Math.min(52, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                    className="w-24 border border-depro-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-depro-blue/30"
                  />
                  <span className="text-xs text-depro-gray">
                    Del {formatDateES(startDate)} al {formatDateES(endDate)} · mismos ejercicios todas las semanas
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-depro-dark mb-1">
                  Nombre de la rutina <span className="text-depro-gray font-normal">(opcional)</span>
                </label>
                <input
                  type="text"
                  value={routineLabel}
                  onChange={(e) => setRoutineLabel(e.target.value)}
                  placeholder="Ej.: Pretemporada enero"
                  className="w-full border border-depro-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-depro-blue/30"
                />
              </div>
              {selected && (
                <div className="rounded-xl border border-depro-border bg-depro-gray-light/40 px-3 py-2.5 text-xs text-depro-dark">
                  <p className="font-semibold mb-1">Rutinas ya asignadas a {selected.name}</p>
                  {loadingRoutines && <p className="text-depro-gray">Cargando…</p>}
                  {!loadingRoutines && existingRoutines.length === 0 && (
                    <p className="text-depro-gray">Ninguna con fechas todavía.</p>
                  )}
                  {!loadingRoutines && existingRoutines.map((r) => (
                    <p key={r.id} className="text-depro-gray">
                      {r.label ? `${r.label} · ` : ""}{formatDateES(r.startDate)} → {formatDateES(r.endDate)} ({r.numWeeks} sem.)
                    </p>
                  ))}
                  {overlapping.length > 0 && (
                    <p className="mt-1.5 text-amber-800">
                      Las fechas se solapan con una rutina existente: esa rutina se acortará para terminar el día antes de que empiece la nueva.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {mode === "club" && (
          <div>
            <label className="block text-sm font-medium text-depro-dark mb-1">
              Ciclos <span className="text-depro-gray font-normal">(1–6 · cada ciclo = 4 semanas)</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={6}
                value={cycles}
                onChange={(e) => setCycles(Math.min(6, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                className="w-24 border border-depro-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-depro-blue/30"
              />
              <span className="text-xs text-depro-gray">
                = {Math.min(6, Math.max(1, Number(cycles) || 1)) * 4} semanas
              </span>
            </div>
          </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-900 flex items-start gap-2">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="rounded-xl border border-green-200 bg-green-50 px-3 py-2.5 text-sm text-green-900 flex items-start gap-2">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-depro-border flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-depro-border text-sm font-semibold text-depro-dark hover:bg-depro-gray-light"
          >
            Cerrar
          </button>
          <button
            type="button"
            disabled={loading || !!success || !selectedId}
            onClick={handleAssign}
            className="px-4 py-2.5 rounded-xl bg-depro-blue text-white text-sm font-bold hover:bg-depro-blue-dark disabled:opacity-50"
          >
            {loading ? "Asignando…" : "Asignar"}
          </button>
        </div>
      </div>
    </div>
  );
}
