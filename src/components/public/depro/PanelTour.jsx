import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard, Calendar, ClipboardList, Users, Activity, TrendingUp, HeartPulse, Trophy, Check, Play, Pause,
} from "lucide-react";
import { Reveal, useInView, prefersReduced } from "./motion";

/* Recorrido animado por el panel. Los datos son de ejemplo. */
const d = (s) => ({ "--d": `${s}s` });

function Head({ title, sub, right }) {
  return (
    <div className="pt-head">
      <div><h4>{title}</h4><p>{sub}</p></div>
      {right}
    </div>
  );
}

function ScrDashboard() {
  return (
    <>
      <Head title="Hola, míster" sub="Cadete A · Semana 12" />
      <div className="pt-today pt-in" style={d(.1)}>
        <div><small>Sesión de hoy</small><b>Entreno B · Intensivo</b><span>75 min · 18 jugadores</span></div>
        <em><Play size={15} fill="currentColor" /> Empezar</em>
      </div>
      <div className="pt-g3">
        {[["Jugadores", "22"], ["Días al partido", "2"], ["Sesiones", "3/4"]].map(([l, v], i) => (
          <div key={l} className="pt-card pt-in" style={d(.3 + i * .12)}><small>{l}</small><b className="big">{v}</b></div>
        ))}
      </div>
      <div className="pt-card pt-in flex-1" style={d(.7)}>
        <small>Carga de la semana</small>
        <div className="pt-bars">{[62, 88, 70, 46, 24, 96, 0].map((h, i) => <i key={i} style={{ "--h": `${h}%`, ...d(.8 + i * .08) }}><span>{"LMXJVSD"[i]}</span></i>)}</div>
      </div>
    </>
  );
}

function ScrMicro() {
  return (
    <>
      <Head title="Microciclo" sub="Partido el sábado" right={<span className="pt-pill pt-in" style={d(1.5)}><Check size={13} strokeWidth={3} /> Semana generada</span>} />
      <div className="pt-week">
        {[["M", "A", "Extensivo", "80 min"], ["J", "B", "Intensivo", "75 min"], ["V", "C", "Reactivo", "50 min"]].map(([day, k, n, t], i) => (
          <div key={k} className="pt-card pt-drop" style={d(.2 + i * .35)}><span className={`pt-k k${k}`}>{k}</span><b>{n}</b><small>{day} · {t}</small></div>
        ))}
      </div>
      <div className="pt-card flex-1 pt-in" style={d(1.3)}>
        <small>Entreno B · bloque principal</small>
        {[["Sentadilla búlgara", "3 × 8"], ["Sprint 20 m", "4 × 6"], ["Salto al cajón", "3 × 5"]].map(([n, r], i) => (
          <div key={n} className={`pt-li ${i === 1 ? "pt-swap" : ""}`}>
            {i === 1 ? <span className="sw"><b>{n}</b><b>Sprint con cambio</b></span> : <b>{n}</b>}<span>{r}</span>
          </div>
        ))}
      </div>
    </>
  );
}

const MESO = ["A", "", "B", "", "C", "P", "", "A", "", "B", "", "C", "P", "", "A", "", "B", "D", "C", "P", "", "A", "", "", "", "C", "P", ""];
function ScrMeso() {
  return (
    <>
      <Head title="Mesociclo" sub="4 semanas" />
      <div className="pt-cal">
        {["L", "M", "X", "J", "V", "S", "D"].map((x) => <small key={x}>{x}</small>)}
        {MESO.map((k, i) => <span key={i} className={k ? `k${k} pt-pop` : ""} style={d(.15 + i * .06)}>{k === "P" ? "Partido" : k}</span>)}
      </div>
      <div className="pt-leg">{[["A", "Extensiva"], ["B", "Intensiva"], ["C", "Reactiva"], ["D", "Complementaria"]].map(([k, l]) => <small key={k}><i className={`k${k}`} />{l}</small>)}</div>
    </>
  );
}

function ScrSquad() {
  return (
    <>
      <Head title="Plantilla" sub="22 jugadores" />
      <div className="pt-card flex-1 !p-0 overflow-hidden">
        {[[1, "Portero", "Disponible"], [4, "Central", "Disponible"], [6, "Pivote", "Molestias"], [8, "Mediocentro", "Disponible"], [9, "Delantero", "Lesionado"], [11, "Extremo", "Disponible"]].map(([n, p, s], i) => (
          <div key={n} className="pt-li pt-in" style={d(.12 + i * .13)}><span className="num">{n}</span><b>{p}</b><span className={`st ${s === "Disponible" ? "ok" : s === "Molestias" ? "mid" : "bad"}`}>{s}</span></div>
        ))}
      </div>
    </>
  );
}

function ScrTests() {
  return (
    <>
      <Head title="Tests del equipo" sub="Evolución de la temporada" />
      <div className="pt-card flex-1 pt-in" style={d(.1)}>
        <small>Salto vertical (cm)</small>
        <svg viewBox="0 0 400 150" className="pt-svg" fill="none" aria-hidden="true">
          {[30, 70, 110].map((y) => <line key={y} x2="400" y1={y} y2={y} stroke="#e6e4e4" />)}
          <path pathLength="1" d="M30 118L200 84 370 30" stroke="#E21B2A" strokeWidth="4" />
          {[[30, 118, "34"], [200, 84, "36"], [370, 30, "39"]].map(([x, y, v], i) => <g key={x} className="pt-pop" style={d(.5 + i * .5)}><circle cx={x} cy={y} r="7" fill="#E21B2A" /><text x={x} y={y - 14} textAnchor="middle" fontSize="15" fontWeight="800" fill="#141416">{v}</text></g>)}
          {["T1", "T2", "T3"].map((t, i) => <text key={t} x={30 + i * 170} y="146" textAnchor="middle" fontSize="13" fill="#6b696e">{t}</text>)}
        </svg>
      </div>
      <div className="pt-g3">
        {[["Sprint 30 m", "4,12 s"], ["Agilidad", "4,82 s"], ["Resistencia", "Nivel 9"]].map(([l, v], i) => <div key={l} className="pt-card pt-in" style={d(1.2 + i * .12)}><small>{l}</small><b>{v}</b></div>)}
      </div>
    </>
  );
}

function ScrLoads() {
  return (
    <>
      <Head title="Cargas del equipo" sub="Esfuerzo × minutos" />
      <div className="pt-card flex-1">
        {[["Central", 48, "Baja", "ok"], ["Pivote", 63, "Media", "mid"], ["Mediocentro", 94, "Alta", "bad"], ["Extremo", 57, "Media", "mid"], ["Delantero", 40, "Baja", "ok"]].map(([n, w, l, c], i) => (
          <div key={n} className="pt-load pt-in" style={d(.1 + i * .12)}><b>{n}</b><div><i style={{ "--w": `${w}%`, ...d(.35 + i * .12) }} className={c} /></div><span className={`st ${c}`}>{l}</span></div>
        ))}
      </div>
      <div className="pt-alert pt-in" style={d(1.6)}><Activity size={16} /> Mediocentro: carga alta esta semana. Revisa su próxima sesión.</div>
    </>
  );
}

function ScrPlan() {
  return (
    <>
      <Head title="Mi plan" sub="Semana 3 de 8" right={<span className="pt-pill pt-in" style={d(2.6)}><Check size={13} strokeWidth={3} /> Sesión completada</span>} />
      <div className="pt-card flex-1">
        <small>Fuerza de pierna · 45 min</small>
        {["Movilidad de cadera", "Sentadilla búlgara", "Peso muerto a una pierna", "Plancha lateral", "Estiramientos"].map((n, i) => (
          <div key={n} className="pt-li"><span className="chk"><i style={d(.4 + i * .42)}><Check size={13} strokeWidth={3.5} /></i></span><b>{n}</b><span>{["5 min", "3 × 8", "3 × 8", "3 × 30 s", "5 min"][i]}</span></div>
        ))}
      </div>
    </>
  );
}

function ScrMyLoads() {
  return (
    <>
      <Head title="Mis cargas" sub="Sentadilla búlgara" />
      <div className="pt-card flex-1 pt-in" style={d(.1)}>
        <small>Peso registrado cada semana</small>
        <div className="pt-bars kg">{[40, 44, 46, 50].map((k, i) => <i key={k} style={{ "--h": `${k * 1.7}%`, ...d(.3 + i * .35) }}><b className="pt-pop" style={d(.8 + i * .35)}>{k} kg</b><span>S{i + 1}</span></i>)}</div>
      </div>
      <div className="pt-alert good pt-in" style={d(2)}><TrendingUp size={16} /> 10 kg más que en la semana 1</div>
    </>
  );
}

function ScrWellness() {
  return (
    <>
      <Head title="Wellness" sub="¿Cómo llegas hoy?" />
      <div className="pt-card flex-1">
        {[["Sueño", 4, "Buena"], ["Fatiga", 2, "Baja"], ["Dolor muscular", 2, "Bajo"]].map(([n, v, l], i) => (
          <div key={n} className="pt-well pt-in" style={d(.1 + i * .15)}><b>{n}</b><div>{[1, 2, 3, 4, 5].map((k) => <i key={k} className={k <= v ? "on" : ""} style={d(.4 + i * .3 + k * .07)} />)}</div><span>{l}</span></div>
        ))}
      </div>
    </>
  );
}

function ScrRanking() {
  return (
    <>
      <Head title="Ranking" sub="Liga mensual" />
      <div className="pt-card flex-1 !p-0 overflow-hidden relative">
        {[["Dorsal 9", 310], ["Dorsal 4", 295], ["Tú", 340], ["Dorsal 11", 260], ["Dorsal 6", 240]].map(([n, p], i) => (
          <div key={n} className={`pt-li pt-rk ${n === "Tú" ? "me" : i < 2 ? "down" : ""}`}><span className="num" /><b>{n}</b><span>{p} pts</span></div>
        ))}
      </div>
    </>
  );
}

const TOURS = {
  coach: [
    { icon: LayoutDashboard, label: "Dashboard", text: "La sesión de hoy y tu equipo de un vistazo.", S: ScrDashboard },
    { icon: Calendar, label: "Microciclo", text: "La semana se genera sola y cambias el ejercicio que quieras.", S: ScrMicro },
    { icon: ClipboardList, label: "Mesociclo", text: "El mes entero, con cada tipo de sesión en su sitio.", S: ScrMeso },
    { icon: Users, label: "Plantilla", text: "Quién está disponible, con molestias o lesionado.", S: ScrSquad },
    { icon: Activity, label: "Tests", text: "Tres mediciones para ver quién mejora.", S: ScrTests },
    { icon: TrendingUp, label: "Cargas", text: "Detecta al jugador que va pasado de carga.", S: ScrLoads },
  ],
  player: [
    { icon: Calendar, label: "Mi plan", text: "Los ejercicios del día, listos para marcar.", S: ScrPlan },
    { icon: TrendingUp, label: "Mis cargas", text: "Apunta tus pesos y mira cómo subes cada semana.", S: ScrMyLoads },
    { icon: HeartPulse, label: "Wellness", text: "Sueño, fatiga y dolor en unos segundos.", S: ScrWellness },
    { icon: Trophy, label: "Ranking", text: "Suma puntos entrenando y adelanta a tus compañeros.", S: ScrRanking },
  ],
};
const STEP = 5600;

export default function PanelTour() {
  const [who, setWho] = useState("coach");
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(() => prefersReduced());
  const [ref, live] = useInView({ live: true });
  const list = TOURS[who];
  const { S, text, label } = list[i];
  const playing = live && !paused;

  useEffect(() => {
    if (!playing) return undefined;
    const id = setTimeout(() => {
      if (i + 1 < list.length) setI(i + 1);
      else { setWho(who === "coach" ? "player" : "coach"); setI(0); }
    }, STEP);
    return () => clearTimeout(id);
  }, [playing, i, who, list.length]);

  // En móvil, el menú sigue a la pantalla activa
  const side = useRef(null);
  useEffect(() => {
    const btn = side.current?.querySelectorAll("button")[i];
    if (btn) side.current.scrollTo({ left: btn.offsetLeft - 12, behavior: "smooth" });
  }, [i, who]);

  return (
    <section id="panel" className="py-24 md:py-32 scroll-mt-16">
      <div className="dp-wrap">
        <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
          <Reveal as="h2" className="dp-h2" style={{ maxWidth: "11em" }}>Así se mueve tu panel por dentro</Reveal>
          <div className="dp-seg">
            {[["coach", "Entrenador"], ["player", "Jugador"]].map(([k, l]) => (
              <button key={k} type="button" aria-pressed={who === k} onClick={() => { setWho(k); setI(0); }}>{l}</button>
            ))}
          </div>
        </div>
        <div ref={ref} className={`pt ${playing ? "playing" : ""}`} style={{ "--step": `${STEP}ms` }}>
          <div className="pt-side" ref={side}>
            <img src="/logo blanco.png" alt="" className="hidden lg:block h-6 mb-7 ml-3" />
            {list.map((s, k) => (
              <button key={s.label} type="button" aria-pressed={k === i} onClick={() => setI(k)}>
                <s.icon size={18} /><span>{s.label}</span>{k === i && <i key={`${who}${i}`} />}
              </button>
            ))}
          </div>
          <div className="pt-main" key={`${who}-${i}-${live}`} role="img" aria-label={`Pantalla de ejemplo: ${label}. ${text}`}>{live && <S />}</div>
        </div>
        <div className="flex items-center justify-between gap-5 mt-5 min-h-[48px]">
          <p className="text-lg font-semibold">{text} <span className="text-sm font-normal whitespace-nowrap" style={{ color: "var(--mut)" }}>Datos de ejemplo</span></p>
          <button type="button" onClick={() => setPaused(!paused)} className="shrink-0 w-11 h-11 grid place-items-center border border-white/30 rounded-[3px] hover:bg-white hover:text-black transition-colors" aria-label={paused ? "Reanudar el recorrido" : "Pausar el recorrido"}>
            {paused ? <Play size={17} /> : <Pause size={17} />}
          </button>
        </div>
      </div>
    </section>
  );
}
