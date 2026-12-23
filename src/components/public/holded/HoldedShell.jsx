import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Menu, X, ChevronDown, ChevronRight, ArrowRight,
  Calendar, Activity, Users, BarChart3, Brain, Building2, User,
  Check,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../../shared/LanguageSwitcher";
import { GoogleIcon } from "./HoldedMockups";
import { Reveal } from "../depro/motion";
import { photo, PHOTOS } from "../depro/photos";
import WebsiteAssistantWidget from "./WebsiteAssistantWidget";

const MEGA_PRODUCTS = [
  { label: "Planificación", to: "/funcionalidades/planificacion", badge: "TOP", icon: Calendar },
  { label: "Control de carga", to: "/funcionalidades/cargas", badge: "TOP", icon: Activity },
  { label: "Tests físicos", to: "/funcionalidades/tests", icon: BarChart3 },
  { label: "Plantilla", to: "/funcionalidades/plantilla", icon: Users },
  { label: "Periodización", to: "/funcionalidades/periodizacion", icon: Brain },
  { label: "DEPRO Coach", to: "/funcionalidades/depro-coach", icon: User },
  { label: "DEPRO Club", to: "/funcionalidades/depro-club", icon: Building2 },
];

const MEGA_OTHER = [
  { label: "Inteligencia artificial", to: "/funcionalidades/ia", badge: "NUEVO" },
  { label: "Ranking jugadores", to: "/funcionalidades/ranking" },
  { label: "Biblioteca ejercicios", to: "/funcionalidades/biblioteca" },
  { label: "White-label club", to: "/funcionalidades/white-label" },
  { label: "Export PDF", to: "/funcionalidades/export-pdf" },
  { label: "Modo offline", to: "/funcionalidades/modo-offline" },
];

const NAV_MAIN = [
  { label: "Funcionalidades", mega: true },
  { label: "Para clubs", to: "/para-clubs" },
  { label: "Entrenadores", to: "/para-entrenadores" },
  { label: "Jugadores", to: "/para-jugadores" },
  { label: "Recursos", to: "/recursos" },
  { label: "Precios", to: "/precios" },
];

/* ── Exit intent modal (estilo Holded split) ─────────────────── */
export function ExitIntentModal({ open, onClose }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="relative bg-holded-dark border border-white/15 rounded-md shadow-2xl max-w-3xl w-full overflow-hidden flex flex-col md:flex-row md:min-h-[520px] animate-fade-in-up">
        <button onClick={onClose} className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/70 hover:text-white" aria-label="Cerrar">
          <X size={18} />
        </button>
        <div className="hidden md:block md:w-[45%] relative overflow-hidden bg-holded-card">
          <img src={photo(PHOTOS.player, 700, 1000)} alt="" className="absolute inset-0 w-full h-full object-cover" />
        </div>
        {/* Right — offer */}
        <div className="md:w-[55%] bg-holded-dark p-8 md:p-10 text-white flex flex-col justify-center md:min-h-[520px]">
          <h2 className="text-2xl md:text-3xl font-black mb-2 leading-tight">
            No te vayas al descanso
          </h2>
          <p className="text-holded-muted text-sm mb-6">Prueba DEPRO 7 días. Pones la tarjeta y hoy pagas 0 €.</p>
          <div className="mb-6">
            <p className="text-[10px] font-bold uppercase tracking-wider text-holded-muted mb-1">Plan Entrenador</p>
            <p className="text-3xl font-black text-holded-blue-light">0 € <span className="text-base text-holded-muted font-medium">/ hoy</span></p>
            <p className="text-xs text-holded-muted mt-1">Después desde 30 €/mes</p>
          </div>
          <Link
            to="/comprar"
            onClick={onClose}
            className="dp-btn mb-4"
          >
            Quiero mi prueba gratis
          </Link>
          <Link
            to="/login"
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 border border-white/20 text-white font-semibold py-3 rounded-[3px] hover:bg-white/5 transition-colors text-sm"
          >
            <GoogleIcon size={16} /> Continuar con Google
          </Link>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-5 text-[11px] text-holded-muted">
            {["0 € hoy", "Listo en 2 minutos", "Cancela cuando quieras"].map((t) => (
              <span key={t} className="flex items-center gap-1"><Check size={10} className="text-holded-blue-light" /> {t}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Top promo bar ───────────────────────────────────────────── */
function TopBar() {
  return (
    <div className="bg-holded-topbar text-white text-center text-xs sm:text-sm py-2 px-4 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-4">
      <span>
        Empieza ahora y prueba <strong className="underline underline-offset-2">7 días gratis</strong> · 0 € hoy
      </span>
      <span className="hidden sm:inline text-white/40">|</span>
      <a href="mailto:ventas@depro.es" className="text-white/90 hover:text-white font-medium">
        Habla con nosotros
      </a>
    </div>
  );
}

/* ── Navbar ──────────────────────────────────────────────────── */
function HoldedNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileFeaturesOpen, setMobileFeaturesOpen] = useState(false);
  const megaRef = useRef(null);
  const { pathname } = useLocation();
  const { t } = useTranslation();

  useEffect(() => setMobileOpen(false), [pathname]);
  useEffect(() => {
    document.body.classList.toggle("sidebar-open-mobile", mobileOpen);
    return () => document.body.classList.remove("sidebar-open-mobile");
  }, [mobileOpen]);
  useEffect(() => {
    const fn = (e) => { if (megaRef.current && !megaRef.current.contains(e.target)) setMegaOpen(false); };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  return (
    <header className="sticky top-0 z-[70] bg-holded-dark/95 backdrop-blur-xl border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <img src="/logo blanco.png" alt="DEPRO" className="h-6 md:h-7 w-auto" />
          </Link>

          <nav className="hidden lg:flex items-center gap-0.5" ref={megaRef}>
            {NAV_MAIN.map((item) =>
              item.mega ? (
                <div key={item.label} className="relative">
                  <button
                    type="button"
                    onClick={() => setMegaOpen(!megaOpen)}
                    className="flex items-center gap-1 text-sm font-medium text-white/70 hover:text-white px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    {item.label} <ChevronDown size={14} className={`transition-transform ${megaOpen ? "rotate-180" : ""}`} />
                  </button>
                  {megaOpen && (
                    <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[640px] bg-holded-card rounded-md shadow-2xl border border-white/10 overflow-hidden animate-fade-in-up">
                      <div className="grid grid-cols-2 gap-0 p-2">
                        <div className="p-4">
                          <p className="text-[10px] font-black uppercase tracking-widest text-white/55 px-2 mb-2">Productos</p>
                          {MEGA_PRODUCTS.map(({ label, to, badge, icon: Icon }) => (
                            <Link key={label} to={to} onClick={() => setMegaOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors group">
                              <Icon size={16} className="text-white/55 group-hover:text-holded-blue" />
                              <span className="text-sm font-medium text-white flex-1">{label}</span>
                              {badge && <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-white/10 text-white">{badge}</span>}
                            </Link>
                          ))}
                        </div>
                        <div className="p-4 border-l border-white/10">
                          <p className="text-[10px] font-black uppercase tracking-widest text-white/55 px-2 mb-2">Otras funcionalidades</p>
                          {MEGA_OTHER.map(({ label, to, badge }) => (
                            <Link key={label} to={to} onClick={() => setMegaOpen(false)} className="flex items-center gap-2 px-3 py-2.5 rounded-xl hover:bg-white/5 text-sm font-medium text-white/85">
                              {label}
                              {badge && <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-holded-blue text-white ml-auto">{badge}</span>}
                            </Link>
                          ))}
                        </div>
                      </div>
                      <Link to="/funcionalidades" onClick={() => setMegaOpen(false)} className="block text-center py-3 bg-white/5 text-sm font-bold text-white/80 hover:text-holded-blue border-t border-white/10">
                        Todas las funcionalidades →
                      </Link>
                    </div>
                  )}
                </div>
              ) : (
                <Link key={item.label} to={item.to} className={`text-sm font-medium px-3 py-2 rounded-lg transition-colors ${pathname === item.to ? "text-white bg-white/10" : "text-white/70 hover:text-white hover:bg-white/5"}`}>
                  {item.label}
                </Link>
              )
            )}
          </nav>

          <div className="hidden lg:flex items-center gap-2">
            <LanguageSwitcher light compact />
            <Link to="/login" className="text-sm font-medium text-white/70 hover:text-white px-3 py-2">{t("nav.login")}</Link>
            <Link to="/comprar" className="dp-btn sm">
              Prueba gratis
            </Link>
          </div>

          <button type="button" onClick={() => setMobileOpen(!mobileOpen)} aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"} aria-expanded={mobileOpen} className="lg:hidden p-2 text-white/70 hover:text-white">
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-holded-dark border-t border-white/10 px-4 py-4 space-y-1 max-h-[calc(100dvh-4rem)] overflow-y-auto">
          {NAV_MAIN.filter((n) => !n.mega).map((item) => (
            <Link key={item.label} to={item.to} className="block text-white/80 font-medium py-3 px-3 rounded-xl hover:bg-white/5">{item.label}</Link>
          ))}
          <button
            type="button"
            onClick={() => setMobileFeaturesOpen(!mobileFeaturesOpen)}
            className="w-full flex items-center justify-between text-white/80 font-medium py-3 px-3 rounded-xl hover:bg-white/5"
          >
            Funcionalidades
            <ChevronDown size={16} className={`transition-transform ${mobileFeaturesOpen ? "rotate-180" : ""}`} />
          </button>
          {mobileFeaturesOpen && (
            <div className="pl-2 pb-2 space-y-0.5 border-l border-white/10 ml-3">
              {[...MEGA_PRODUCTS, ...MEGA_OTHER].map(({ label, to }) => (
                <Link key={label} to={to} className="block text-white/65 text-sm font-medium py-2.5 px-3 rounded-lg hover:bg-white/5">{label}</Link>
              ))}
              <Link to="/funcionalidades" className="block text-holded-blue-light text-sm font-bold py-2.5 px-3">Ver todas →</Link>
            </div>
          )}
          <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
            <div className="flex justify-center py-2">
              <LanguageSwitcher light compact />
            </div>
            <Link to="/login" className="text-center py-2.5 text-white/70">Iniciar sesión</Link>
            <Link to="/comprar" className="dp-btn">Prueba gratis</Link>
          </div>
        </div>
      )}
    </header>
  );
}

/* ── Footer ────────────────────────────────────────────────── */
export function HoldedFooter() {
  return (
    <footer className="bg-holded-dark text-white">
      <div className="dp-end pt-20 md:pt-28">
        <div className="dp-wrap relative z-[1]">
          <Reveal as="h2" className="dp-h2" style={{ fontSize: "clamp(2.3rem,6.4vw,5.6rem)", maxWidth: "11em" }}>El próximo partido empieza el lunes</Reveal>
          <div className="flex flex-wrap items-center gap-4 mt-9">
            <Link to="/comprar" className="dp-btn">Prueba 7 días gratis</Link>
            <Link to="/precios" className="dp-btn ghost">Ver precios</Link>
          </div>
        </div>
        <div className="dp-mq dp-disp mt-10 -mb-3" aria-hidden="true">
          {[0, 1].map((k) => <span key={k}>Fuerza Velocidad Agilidad Resistencia</span>)}
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 sm:pb-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12 pt-16">
          <div className="col-span-2 md:col-span-1">
            <img src="/logo blanco.png" alt="DEPRO" className="h-6 mb-4" />
            <p className="text-xs text-holded-muted leading-relaxed">Preparación física inteligente para entrenadores, clubs y jugadores.</p>
          </div>
          {[
            { title: "Acceso rápido", links: [["Prueba gratis", "/comprar"], ["Iniciar sesión", "/login"], ["Precios", "/precios"]] },
            { title: "Funcionalidades", links: [["Planificación", "/funcionalidades/planificacion"], ["Cargas", "/funcionalidades/cargas"], ["Tests", "/funcionalidades/tests"], ["IA deportiva", "/funcionalidades/ia"], ["Periodización", "/funcionalidades/periodizacion"], ["Biblioteca", "/funcionalidades/biblioteca"]] },
            { title: "Perfiles", links: [["Para clubs", "/para-clubs"], ["Entrenadores", "/para-entrenadores"], ["Jugadores", "/para-jugadores"]] },
            { title: "Recursos", links: [["Blog", "/recursos"], ["Documentación", "/recursos"], ["Contacto", "/recursos#contacto"]] },
          ].map((col) => (
            <div key={col.title}>
              <p className="text-xs font-bold uppercase tracking-wider text-white/60 mb-3">{col.title}</p>
              <ul className="space-y-2">
                {col.links.map(([label, href]) => (
                  <li key={label}><Link to={href} className="text-sm text-holded-muted hover:text-white transition-colors">{label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-6 border-t border-white/10 text-xs text-holded-muted">
          <p>© {new Date().getFullYear()} DEPRO. Todos los derechos reservados.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-white">Privacidad</a>
            <a href="#" className="hover:text-white">Términos</a>
            <a href="#" className="hover:text-white">Cookies</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ── Shell principal ─────────────────────────────────────────── */
export default function HoldedShell({ children }) {
  const [exitOpen, setExitOpen] = useState(false);
  const { pathname } = useLocation();
  const mainRef = useRef(null);

  // Animación de entrada de las secciones de las páginas interiores
  useEffect(() => {
    if (pathname === "/" || !mainRef.current) return undefined;
    const secs = [...mainRef.current.querySelectorAll("section:not([data-own])")];
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.dataset.rv = "1"; io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -12% 0px" });
    secs.forEach((s) => { s.dataset.rv = "0"; io.observe(s); });
    return () => io.disconnect();
  }, [pathname]);

  useEffect(() => {
    if (sessionStorage.getItem("depro_exit_intent_dismissed")) return;

    const handleLeave = (e) => {
      if (e.clientY <= 5) {
        setExitOpen(true);
        sessionStorage.setItem("depro_exit_intent_dismissed", "1");
        document.documentElement.removeEventListener("mouseleave", handleLeave);
      }
    };

    const timer = setTimeout(() => {
      document.documentElement.addEventListener("mouseleave", handleLeave);
    }, 3000);

    return () => {
      clearTimeout(timer);
      document.documentElement.removeEventListener("mouseleave", handleLeave);
    };
  }, []);

  const closeExit = () => {
    setExitOpen(false);
    sessionStorage.setItem("depro_exit_intent_dismissed", "1");
  };

  return (
    <div className="dp min-h-screen">
      <TopBar />
      <HoldedNavbar />
      <main ref={mainRef} className="overflow-x-clip">{children}</main>
      <HoldedFooter />
      <WebsiteAssistantWidget />
      <ExitIntentModal open={exitOpen} onClose={closeExit} />
    </div>
  );
}
