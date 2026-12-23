import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, RotateCcw } from "lucide-react";
import { PLANS, formatPrice } from "../../../lib/checkoutPlans";
import { photo, PHOTOS, STRIP } from "./photos";
import { Reveal, useInView, useScrollVar, prefersReduced } from "./motion";

/* ── Hero: el sprint y su rastro ─────────────────────────────── */
const LINES = ["Tu semana,", "lista para", "competir"];

export function Hero() {
  const ref = useScrollVar("--p");
  return (
    <section ref={ref} className="dp-hero">
      <div className="dp-hero-bg" aria-hidden="true" />
      <div className="dp-speed" aria-hidden="true">
        {[[18, 1.9, 0, "#fff"], [31, 1.4, .7, "#FB2C39"], [46, 2.3, .3, "#fff"], [58, 1.6, 1.1, "#FB2C39"], [71, 2, .5, "#fff"]].map(([top, t, dl, c]) => (
          <i key={top} style={{ top: `${top}%`, "--t": `${t}s`, "--dl": `${dl}s`, "--c": c }} />
        ))}
      </div>
      <div className="dp-run">
        {[4, 3, 2, 1].map((i) => <b key={i} style={{ "--i": i }} aria-hidden="true" />)}
        <img src="/site/sprint.webp" width="834" height="1242" alt="Futbolista esprintando con un paracaídas de resistencia" fetchPriority="high" />
      </div>
      <div className="dp-wrap dp-hero-txt">
        <h1>
          {LINES.map((l, i) => <span key={l}><i style={{ "--d": `${.15 + i * .1}s` }}>{l}</i></span>)}
        </h1>
        <p className="dp-lead dp-up mt-7 mb-8" style={{ "--d": ".7s", color: "#d6d4d8", maxWidth: "44ch" }}>
          DEPRO crea la preparación física de tu equipo según el día de partido, la edad y el material que tienes. Tú la ajustas y tus jugadores la siguen en el móvil.
        </p>
        <div className="dp-up flex flex-wrap gap-4" style={{ "--d": ".85s" }}>
          <Link to="/comprar" className="dp-btn">Prueba 7 días gratis</Link>
          <a href="#panel" className="dp-btn ghost">Mira el panel</a>
        </div>
      </div>
      <div className="dp-rule" aria-hidden="true">
        <div />
        <ol>{["0 m", "5 m", "10 m", "20 m", "30 m"].map((m) => <li key={m}>{m}</li>)}</ol>
      </div>
    </section>
  );
}

/* ── La semana: demo interactiva ─────────────────────────────── */
const DAYS = ["L", "M", "X", "J", "V", "S", "D"];
const DAY_NAMES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
// Sesión orientativa según los días que faltan para el partido
const BY_DISTANCE = {
  6: { name: "Recuperar", load: 26 },
  5: { name: "Fuerza base", load: 66 },
  4: { name: "Fuerza", load: 88 },
  3: { name: "Velocidad", load: 78 },
  2: { name: "Agilidad", load: 48 },
  1: { name: "Activación", load: 24 },
};

export function WeekPlanner() {
  const [match, setMatch] = useState(5);
  const [train, setTrain] = useState([1, 3, 4]);
  const [ref, inView] = useInView();
  const toggle = (d) => setTrain((t) => (t.includes(d) ? t.filter((x) => x !== d) : [...t, d]));
  const total = train.filter((d) => d !== match).length;

  return (
    <section id="semana" className="pb-24 md:pb-32 scroll-mt-16">
      <div className="dp-wrap">
        <div className="grid lg:grid-cols-[1.25fr_1fr] gap-6 lg:gap-16 items-end mb-12">
          <Reveal as="h2" className="dp-h2">Marca el partido. La semana se ordena sola</Reveal>
          <Reveal as="p" delay={.1} className="dp-lead">
            La carga sube lejos del partido y baja al acercarse. Prueba: cambia el día de partido o toca los días que entrenas.
          </Reveal>
        </div>
        <div ref={ref} className="dp-panel p-4 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
            <div className="flex items-center gap-4 flex-wrap">
              <span className="font-bold">Partido el</span>
              <div className="dp-seg">
                {[[5, "Sábado"], [6, "Domingo"]].map(([d, l]) => (
                  <button key={d} type="button" aria-pressed={match === d} onClick={() => setMatch(d)}>{l}</button>
                ))}
              </div>
            </div>
            <p className="dp-num font-bold" aria-live="polite">{total} {total === 1 ? "sesión" : "sesiones"} esta semana</p>
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-3">
            {DAYS.map((d, i) => {
              const isMatch = i === match;
              const s = BY_DISTANCE[(match - i + 7) % 7];
              const on = !isMatch && train.includes(i);
              return (
                <div key={d} className={`dp-day ${isMatch ? "match" : ""}`}>
                  <button type="button" disabled={isMatch} aria-pressed={on} aria-label={`${DAY_NAMES[i]}${isMatch ? ", partido" : ""}`} onClick={() => toggle(i)}>{d}</button>
                  <div className={`dp-col ${on && s.load < 40 ? "low" : ""}`}>
                    {inView && on && <u key={`${match}-${i}`} style={{ "--h": `${s.load}%`, "--d": `${i * .06}s` }} />}
                    {inView && isMatch && <Ball />}
                  </div>
                  <p>{isMatch ? "Partido" : on ? s.name : <span style={{ color: "#8a888e" }}>Libre</span>}
                    {on && <small className="dp-num">Carga {s.load}%</small>}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
        <p className="text-sm mt-5" style={{ color: "var(--mut)" }}>
          Ejemplo orientativo. En DEPRO cada sesión trae sus ejercicios, series y descansos, y puedes cambiarlos todos.{" "}
          <Link to="/funcionalidades/planificacion" className="underline underline-offset-4 text-white">Ver la planificación</Link>
        </p>
      </div>
    </section>
  );
}

/* Balón clásico: icosaedro truncado proyectado sobre la esfera */
const BALL_PANELS = "M72.2 52.4L69.8 52.4L67.4 52.4L64.9 52.4L62.3 52.4L59.7 52.4L57.0 52.4L54.4 52.4L53.4 54.8L52.4 57.2L51.4 59.7L50.3 62.1L49.3 64.5L48.2 66.8L47.2 69.0L49.1 70.7L51.0 72.3L53.0 73.9L54.9 75.4L56.8 76.8L58.7 78.1L60.5 79.3L62.8 78.1L65.1 76.8L67.4 75.4L69.7 73.9L71.9 72.3L73.9 70.7L75.9 69.0L75.6 66.8L75.3 64.5L74.8 62.1L74.3 59.7L73.6 57.2L72.9 54.8ZM44.1 37.1L45.1 34.7L46.2 32.4L47.2 30.1L48.3 27.9L49.4 25.7L50.5 23.7L51.5 21.8L49.7 20.3L47.8 18.9L45.9 17.6L44.0 16.5L42.1 15.4L40.3 14.5L38.5 13.7L36.2 14.8L33.9 16.0L31.6 17.4L29.3 18.9L27.1 20.5L25.1 22.2L23.1 23.9L23.3 25.8L23.7 27.7L24.1 29.7L24.6 31.8L25.2 34.0L25.8 36.2L26.6 38.4L28.8 38.1L31.3 37.8L33.7 37.6L36.3 37.4L38.9 37.2L41.5 37.1ZM29.7 70.4L28.0 68.4L26.3 66.3L24.7 64.1L23.2 61.9L21.8 59.6L20.5 57.3L19.3 55.1L17.5 55.4L15.7 55.8L14.0 56.1L12.5 56.4L11.1 56.7L9.8 57.0L8.7 57.2L8.8 59.7L9.1 62.2L9.5 64.7L10.0 67.1L10.7 69.4L11.5 71.7L12.4 73.9L13.9 75.3L15.5 76.6L17.3 77.9L19.2 79.1L21.2 80.2L23.3 81.1L25.4 82.0L25.8 80.6L26.2 79.2L26.8 77.6L27.4 75.9L28.1 74.1L28.8 72.2ZM43.3 5.5L45.8 5.1L48.3 4.8L50.9 4.6L53.5 4.6L56.1 4.8L58.6 5.1L61.0 5.5L61.2 5.4L61.3 5.4L61.4 5.4L61.6 5.5L61.7 5.5L61.8 5.5L61.9 5.6L59.5 5.0L56.9 4.5L54.2 4.2L51.5 4.0L48.7 4.0L45.9 4.2L43.1 4.5L41.4 4.8L39.8 5.1L38.2 5.5L36.7 6.0L35.3 6.4L33.9 6.9L32.5 7.4L34.0 6.9L35.4 6.4L37.0 5.9L38.5 5.6L40.1 5.4L41.7 5.4ZM94.5 55.1L93.8 57.3L93.1 59.6L92.1 61.9L91.1 64.1L89.8 66.3L88.5 68.4L87.1 70.4L86.8 72.2L86.4 74.1L85.9 75.9L85.3 77.6L84.6 79.2L83.7 80.6L82.8 82.0L83.8 81.1L84.7 80.2L85.6 79.1L86.4 78.1L87.3 77.0L88.1 75.8L88.8 74.7L90.2 72.4L91.4 70.0L92.5 67.5L93.5 65.0L94.3 62.4L94.9 59.9L95.4 57.3L95.5 57.0L95.5 56.7L95.5 56.4L95.5 56.1L95.3 55.8L95.0 55.4ZM67.4 92.3L65.9 92.5L64.4 92.6L62.8 92.6L61.2 92.4L59.6 92.0L57.9 91.5L56.2 90.9L53.7 91.5L51.2 92.0L48.7 92.4L46.1 92.6L43.6 92.6L41.1 92.5L38.7 92.3L38.6 93.0L38.6 93.6L38.6 94.1L38.6 94.4L38.7 94.6L38.8 94.6L38.9 94.6L41.4 95.2L43.9 95.6L46.5 95.9L49.1 96.0L51.7 96.0L54.3 95.8L56.9 95.5L58.4 95.2L60.0 94.9L61.5 94.5L63.1 94.1L64.6 93.6L66.0 93.0ZM74.0 13.7L73.6 14.5L73.0 15.4L72.4 16.5L71.7 17.6L71.0 18.9L70.1 20.3L69.2 21.8L70.9 23.7L72.6 25.7L74.2 27.9L75.7 30.1L77.1 32.4L78.4 34.7L79.6 37.1L81.5 37.1L83.3 37.2L85.1 37.4L86.7 37.6L88.2 37.8L89.5 38.1L90.7 38.4L90.6 36.2L90.4 34.0L90.1 31.8L89.5 29.7L88.9 27.7L88.2 25.8L87.3 23.9L85.7 22.2L84.1 20.5L82.2 18.9L80.3 17.4L78.3 16.0L76.2 14.8ZM5.2 42.8L5.8 40.3L6.6 37.8L7.5 35.3L8.5 32.9L9.7 30.6L11.0 28.3L12.5 26.1L12.8 24.7L13.2 23.4L13.8 22.1L14.5 20.9L15.3 19.8L16.2 18.8L17.1 17.9L15.9 19.1L14.8 20.3L13.7 21.7L12.7 23.1L11.6 24.6L10.6 26.2L9.7 27.9L8.5 30.2L7.4 32.6L6.5 35.1L5.7 37.5L5.1 40.0L4.6 42.4L4.3 44.8L4.3 44.5L4.4 44.2L4.4 43.9L4.5 43.6L4.6 43.3L4.8 43.0Z";
const BALL_SEAMS = "M54.4 52.4L53.0 50.2L51.5 48.0L50.0 45.7L48.5 43.5L47.0 41.3L45.5 39.1L44.1 37.1M47.2 69.0L44.6 69.4L42.1 69.7L39.5 70.0L36.9 70.2L34.4 70.3L32.0 70.4L29.7 70.4M75.9 69.0L77.8 69.4L79.6 69.7L81.3 70.0L82.9 70.2L84.4 70.3L85.8 70.4L87.1 70.4M60.5 79.3L60.0 81.3L59.4 83.2L58.8 85.0L58.2 86.7L57.6 88.2L56.9 89.7L56.2 90.9M72.2 52.4L73.5 50.2L74.7 48.0L75.9 45.7L76.9 43.5L77.9 41.3L78.8 39.1L79.6 37.1M26.6 38.4L25.3 40.7L24.1 43.1L22.9 45.5L21.9 47.9L20.9 50.3L20.1 52.7L19.3 55.1M38.5 13.7L39.1 12.1L39.7 10.7L40.4 9.4L41.1 8.2L41.8 7.1L42.5 6.3L43.3 5.5M51.5 21.8L54.1 21.5L56.7 21.3L59.3 21.2L61.9 21.2L64.4 21.3L66.9 21.5L69.2 21.8M23.1 23.9L21.3 24.0L19.6 24.1L17.9 24.4L16.3 24.7L14.9 25.1L13.6 25.6L12.5 26.1M12.4 73.9L12.1 74.4L11.9 74.9L11.8 75.3L11.8 75.6M25.4 82.0L27.1 83.8L28.8 85.5L30.7 87.1L32.6 88.6L34.6 90.0L36.6 91.2L38.7 92.3M8.7 57.2L7.8 55.2L7.0 53.2L6.3 51.1L5.8 48.9L5.5 46.8L5.3 44.8L5.2 42.8M61.0 5.5L63.0 6.3L65.0 7.1L66.9 8.2L68.8 9.4L70.6 10.7L72.4 12.1L74.0 13.7M82.8 82.0L80.9 83.8L78.9 85.5L76.7 87.1L74.5 88.6L72.1 90.0L69.8 91.2L67.4 92.3M94.5 55.1L94.4 52.7L94.1 50.3L93.7 47.9L93.2 45.5L92.5 43.1L91.7 40.7L90.7 38.4M87.3 23.9L87.7 24.0L88.0 24.1";

function Ball() {
  return (
    <svg viewBox="0 0 100 112" className="dp-ball" aria-hidden="true">
      <defs>
        <radialGradient id="dp-ball-l" cx=".36" cy=".28" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset=".32" stopColor="#fff" stopOpacity="0" /><stop offset=".62" stopColor="#000" stopOpacity=".12" /><stop offset="1" stopColor="#000" stopOpacity=".72" /></radialGradient>
        <radialGradient id="dp-ball-s"><stop offset="0" stopOpacity=".8" /><stop offset="1" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="50" cy="101" rx="36" ry="7" fill="url(#dp-ball-s)" />
      <g className="spin">
        <circle cx="50" cy="50" r="46" fill="#f4f2f0" />
        <path d={BALL_SEAMS} fill="none" stroke="#a5a2a8" strokeWidth="1.3" />
        <path d={BALL_PANELS} fill="#161618" stroke="#161618" strokeWidth="1.2" strokeLinejoin="round" />
      </g>
      <circle cx="50" cy="50" r="46.6" fill="url(#dp-ball-l)" />
    </svg>
  );
}

/* ── Control de carga ────────────────────────────────────────── */
const SQUAD = [
  { n: 4, name: "Central", base: 52, hot: 58 },
  { n: 8, name: "Mediocentro", base: 61, hot: 92 },
  { n: 9, name: "Delantero", base: 44, hot: 49 },
  { n: 11, name: "Extremo", base: 57, hot: 63 },
];

export function LoadSection() {
  const ref = useScrollVar("--v", "through");
  const [panel, live] = useInView({ live: true });
  const [alert, setAlert] = useState(false);
  useEffect(() => {
    if (!live) return undefined;
    if (prefersReduced()) { setAlert(true); return undefined; }
    const id = setInterval(() => setAlert((a) => !a), 2600);
    return () => clearInterval(id);
  }, [live]);

  return (
    <section ref={ref} className="dp-load">
      <img className="dp-load-bg" src={photo(PHOTOS.night, 1800)} srcSet={`${photo(PHOTOS.night, 900)} 900w, ${photo(PHOTOS.night, 1800)} 1800w, ${photo(PHOTOS.night, 2600)} 2600w`} sizes="100vw" alt="" loading="lazy" />
      <div className="dp-wrap relative z-[1] py-24 md:py-36 lg:min-h-[760px] grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-12 lg:gap-20 items-center">
        <div className="relative z-[2]">
          <Reveal as="h2" className="dp-h2">El jugador siente. Tú lo ves</Reveal>
          <Reveal as="p" delay={.1} className="dp-lead mt-6 mb-8">
            Al acabar, cada jugador puntúa el esfuerzo, el sueño y la fatiga desde el móvil. Si alguien se pasa de carga, lo sabes ese mismo día.
          </Reveal>
          <Reveal delay={.2}>
            <Link to="/funcionalidades/cargas" className="dp-btn">Ver control de carga</Link>
          </Reveal>
        </div>
        <div ref={panel} className="relative z-[2]">
          <div className="dp-panel overflow-hidden shadow-2xl">
            <div className="p-5 flex justify-between items-baseline">
              <p className="font-extrabold">Esfuerzo de hoy</p>
              <p className="text-sm" style={{ color: "var(--mut)" }}>Datos de ejemplo</p>
            </div>
            <LoadLine />
            {SQUAD.map((p) => {
              const hot = alert && p.hot > 85;
              return (
                <div key={p.n} className={`dp-row ${hot ? "hot" : ""}`} style={{ "--w": `${alert ? p.hot : p.base}%` }}>
                  <span className="dp-disp dp-num text-xl">{p.n}</span>
                  <div><p className="text-sm font-semibold mb-2">{p.name}</p><div className="bar"><i /></div></div>
                  <span className="text-sm font-bold text-right" style={{ width: "5.2rem", color: hot ? "#ff6b74" : "var(--mut)" }}>{hot ? "Sobrecarga" : "Bien"}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function LoadLine() {
  const [ref, inView] = useInView();
  return (
    <svg ref={ref} viewBox="0 0 400 110" className={`dp-line w-full block ${inView ? "in" : ""}`} fill="none" aria-hidden="true">
      {[22, 55, 88].map((y) => <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="#29292d" />)}
      <path pathLength="1" d="M0 84L44 62 88 72 132 40 176 58 220 34 264 66 308 44 352 52 400 14" stroke="#FB2C39" strokeWidth="3.5" strokeLinejoin="bevel" />
    </svg>
  );
}

/* ── Test de 30 m: la carrera dura lo que marca el crono ─────── */
const RACES = [
  { id: "T1", label: "Septiembre", time: 4.46 },
  { id: "T2", label: "Enero", time: 4.31 },
  { id: "T3", label: "Mayo", time: 4.12 },
];

export function SprintTest() {
  const [ref, inView] = useInView({ margin: "0px 0px -30% 0px" });
  const [run, setRun] = useState(0);
  const [t, setT] = useState(0);
  const max = RACES[0].time;
  useEffect(() => { if (inView) setRun(1); }, [inView]);
  useEffect(() => {
    if (!run) return undefined;
    if (prefersReduced()) { setT(max); return undefined; }
    let raf; const t0 = performance.now();
    const tick = (now) => {
      const s = Math.min(max, (now - t0) / 1000);
      setT(s);
      if (s < max) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, max]);

  return (
    <section className="py-24 md:py-32 overflow-hidden">
      <div className="dp-wrap">
        <div className="grid lg:grid-cols-[1.25fr_1fr] gap-6 lg:gap-16 items-end mb-12">
          <Reveal as="h2" className="dp-h2">Tres tests. Una temporada de mejora</Reveal>
          <Reveal delay={.1}>
            <p className="dp-lead mb-5">Sprint, salto, agilidad y resistencia, tres veces al año. El mismo jugador corriendo contra sí mismo, a tiempo real.</p>
            <button type="button" className="dp-btn ghost sm" onClick={() => setRun((r) => r + 1)} disabled={run > 0 && t < max}>
              <RotateCcw size={16} /> Repetir carrera
            </button>
          </Reveal>
        </div>
        <div ref={ref}>
          {RACES.map((r) => {
            const done = t >= r.time;
            return (
              <div key={r.id} className={`dp-lane ${run ? "go" : ""}`} style={{ "--t": `${r.time}s` }}>
                <span className="lb">{r.label}</span>
                <span className="tm dp-disp dp-num" style={{ color: done && r.id === "T3" ? "var(--red)" : undefined }}>{Math.min(t, r.time).toFixed(2)}<span className="normal-case"> s</span></span>
                <div key={run} className="r"><img src="/site/sprint.webp" alt="" loading="lazy" /></div>
              </div>
            );
          })}
        </div>
        <p className="text-sm mt-5" style={{ color: "var(--mut)" }}>
          Tiempos de ejemplo en 30 metros. <Link to="/funcionalidades/tests" className="underline underline-offset-4 text-white">Ver los tests físicos</Link>
        </p>
      </div>
    </section>
  );
}

/* ── Biblioteca: pizarra animada ─────────────────────────────── */
const DRILLS = [
  { name: "Eslalon y tiro", d: "M60 250 C110 250 110 170 150 170 S190 250 230 250 S270 170 310 170 S350 250 390 250 S440 150 520 150 L650 170", cones: [[150, 210], [230, 210], [310, 210], [390, 210]], dur: 4.2 },
  { name: "Ida y vuelta", d: "M80 90 L300 90 L80 140 L430 140 L80 200 L560 200 L80 260 L640 260", cones: [[80, 90], [300, 90], [430, 140], [560, 200], [80, 260]], dur: 6.5 },
  { name: "Cambio de ritmo en T", d: "M80 180 L360 180 L360 60 L360 300 L360 180 L80 180", cones: [[80, 180], [360, 180], [360, 60], [360, 300]], dur: 5 },
];

export function DrillBoard() {
  const [i, setI] = useState(0);
  const [ref, live] = useInView({ live: true });
  const drill = DRILLS[i];
  const still = prefersReduced();
  return (
    <section className="pb-24 md:pb-32">
      <div ref={ref} className="dp-wrap grid lg:grid-cols-[1.55fr_1fr] gap-10 lg:gap-16 items-center">
        <Reveal wipe>
          <svg viewBox="0 0 720 360" className="w-full block" style={{ background: "#131315" }} role="img" aria-label={`Pizarra con el recorrido del ejercicio ${drill.name}`}>
            <defs><pattern id="dp-grass" width="90" height="360" patternUnits="userSpaceOnUse" patternTransform="skewX(-14)"><rect width="45" height="360" fill="#18181b" /></pattern></defs>
            <rect width="720" height="360" fill="url(#dp-grass)" />
            <g fill="none" stroke="#504e55" strokeWidth="2">
              <rect x="24" y="24" width="672" height="312" /><path d="M360 24v312M696 90H590v180h106M696 135h-44v90h44" /><circle cx="360" cy="180" r="52" />
            </g>
            <g key={i}>
              <path d={drill.d} fill="none" stroke="#FB2C39" strokeWidth="2.5" strokeDasharray="8 8" opacity=".6" />
              {drill.cones.map(([x, y]) => <path key={`${x}-${y}`} d={`M${x} ${y - 13}l9 18h-18z`} fill="#fff" />)}
              {live && !still && [0, 1, 2, 3].map((k) => (
                <circle key={k} r={11 - k * 2} fill="#FB2C39" opacity={1 - k * .24}>
                  <animateMotion dur={`${drill.dur}s`} begin={`${k * .09}s`} repeatCount="indefinite" path={drill.d} />
                </circle>
              ))}
            </g>
          </svg>
        </Reveal>
        <div>
          <Reveal as="h2" className="dp-h2" style={{ fontSize: "clamp(1.9rem,3.6vw,3rem)" }}>Más de 180 ejercicios para no repetir siempre el mismo</Reveal>
          <Reveal as="p" delay={.1} className="dp-lead my-6">Filtra por objetivo y material. Si uno no te encaja, cámbialo y el resto de la semana se mantiene.</Reveal>
          <div className="flex flex-col items-start gap-1">
            {DRILLS.map((d, k) => (
              <button key={d.name} type="button" aria-pressed={k === i} onClick={() => setI(k)} className="flex items-center gap-3 min-h-[44px] font-bold text-left transition-colors" style={{ color: k === i ? "#fff" : "var(--mut)" }}>
                <span className="block h-3 transition-all duration-500" style={{ width: k === i ? 34 : 14, background: k === i ? "var(--red)" : "#55535a", transform: "skewX(-14deg)" }} />
                {d.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Tira de fotos ───────────────────────────────────────────── */
export function PhotoStrip() {
  return (
    <section className="pb-24 md:pb-32 overflow-hidden" aria-label="Fotos de fútbol">
      <div className="dp-strip">
        {[...STRIP, ...STRIP].map((p, i) => (
          <div key={i} aria-hidden={i >= STRIP.length || undefined}><img src={photo(p.id, 640, 420)} alt={i < STRIP.length ? p.alt : ""} width="640" height="420" loading="lazy" /></div>
        ))}
      </div>
    </section>
  );
}

/* ── Perfiles ────────────────────────────────────────────────── */
const PROFILES = [
  { to: "/para-entrenadores", img: "/site/coach.webp", title: "Entrenador", desc: "Genera la semana, ajusta sesiones y controla la carga de tu plantilla.", alt: "Jugador ajustándose un chaleco de entrenamiento" },
  { to: "/para-jugadores", img: "/site/player.webp", title: "Jugador", desc: "Tu plan según posición y objetivo, con tus pesos y tests siempre a mano.", alt: "Jugador trabajando apoyos en el césped" },
  { to: "/para-clubs", img: "/site/club.webp", title: "Club", desc: "Todos los equipos en un panel, con tu escudo y tus colores. Próximamente.", alt: "Jugador entre picas en el campo" },
];

export function Profiles() {
  return (
    <section className="pb-24 md:pb-32 overflow-hidden">
      <div className="dp-wrap">
        <Reveal as="h2" className="dp-h2 mb-12">¿Desde dónde juegas?</Reveal>
        <div className="dp-pro">
          {PROFILES.map((p) => (
            <Link key={p.to} to={p.to}>
              <img src={p.img} alt={p.alt} width="900" height="1200" loading="lazy" />
              <div className="t">
                <p className="dp-disp !text-white text-3xl md:text-4xl mb-3">{p.title}</p>
                <p>{p.desc}</p>
              </div>
              <span className="bar" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Precios (salen de los planes reales) ────────────────────── */
const OFFERS = [
  { id: "player-essential", who: "Jugador", audience: "player", desc: "Tu plan individual mensual por posición y objetivo." },
  { id: "coach-starter", who: "Entrenador", audience: "coach", desc: "1 equipo, sesiones automáticas y tests. Hasta 25 jugadores." },
  { id: "coach-premium", who: "Entrenador Premium", audience: "coach", desc: "Hasta 4 equipos, control de cargas y sesiones en PDF." },
];

export function Prices() {
  return (
    <section id="precios" className="pb-24 md:pb-32 overflow-hidden scroll-mt-20">
      <div className="dp-wrap">
        <div className="flex flex-wrap items-end justify-between gap-6 mb-12">
          <Reveal as="h2" className="dp-h2">Primero entrena. Paga después</Reveal>
          <Reveal as="p" delay={.1} className="dp-lead" style={{ maxWidth: "36ch" }}>7 días de prueba. Pones la tarjeta, pero hoy pagas 0 €. Sin permanencia.</Reveal>
        </div>
        <div style={{ borderBottom: "1px solid #3a383e" }}>
          {OFFERS.map((o) => (
            <div key={o.id} className="dp-price">
              <h3 className="text-xl md:text-2xl">{o.who}</h3>
              <p>{o.desc}</p>
              <span className="dp-disp dp-num text-3xl md:text-4xl whitespace-nowrap">{formatPrice(PLANS[o.id].price)}<span className="text-base not-italic font-semibold normal-case tracking-normal"> al mes</span></span>
              <Link to={`/comprar?audience=${o.audience}`} className="dp-btn ghost sm" aria-label={`Probar ${o.who} 7 días gratis`}>Probar gratis</Link>
            </div>
          ))}
        </div>
        <p className="mt-6"><Link to="/precios" className="inline-flex items-center gap-2 font-bold min-h-[44px] hover:text-depro-red transition-colors">Comparar todos los planes <ArrowRight size={16} /></Link></p>
      </div>
    </section>
  );
}

/* ── Preguntas ───────────────────────────────────────────────── */
const FAQS = [
  ["¿Necesito tarjeta para la prueba?", "Sí, pero hoy pagas 0 €. El primer cobro llega al terminar los 7 días y puedes cancelar antes."],
  ["¿Puedo cambiar las sesiones que genera?", "Todas. Cambias un ejercicio, lo sustituyes por otro de la biblioteca o rehaces la sesión entera."],
  ["¿Sirve para fútbol base?", "Sí. Desde categorías base hasta juvenil y amateur, con cargas adaptadas a cada edad, fase de la temporada y material."],
  ["¿Qué ven los jugadores?", "Su plan de la semana, sus pesos registrados y sus tests. También puntúan el esfuerzo y cómo han dormido, desde el móvil."],
  ["¿Y si tengo un club con varios equipos?", "DEPRO Club llegará próximamente. Mientras tanto, el plan Entrenador Premium cubre hasta 4 equipos."],
  ["¿Hay permanencia?", "No. Cancelas cuando quieras desde tu cuenta."],
];

export function Questions() {
  return (
    <section className="pb-24 md:pb-32">
      <div className="dp-wrap grid lg:grid-cols-[1fr_1.5fr] gap-10 lg:gap-20 items-start">
        <Reveal as="h2" className="dp-h2">Antes del pitido inicial</Reveal>
        <div className="dp-faq">
          {FAQS.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </div>
    </section>
  );
}
