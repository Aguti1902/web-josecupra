import { Link } from "react-router-dom";
import { useState } from "react";
import { ArrowRight, Check, ChevronDown } from "lucide-react";

function sx(alt) {
  return {
    section: `py-20 md:py-28 border-t border-white/5 ${alt ? "bg-holded-dark" : "bg-holded-dark-2"}`,
    h2: "text-white",
    body: "text-holded-muted",
    label: "text-holded-blue-light",
    card: "border-l-2 border-white/20 bg-white/[0.03] p-6 hover:border-holded-blue hover:bg-white/[0.06] transition-colors duration-300",
    cardTitle: "text-white",
    iconBox: "bg-holded-blue text-white [transform:skewX(-14deg)] !rounded-none",
  };
}

export function PageSectionHeader({ dark = true, label, title, description, centered = true }) {
  const s = sx(dark);
  return (
    <div className={`mb-12 ${centered ? "text-center max-w-2xl mx-auto" : "max-w-xl"}`}>
      {label && <p className={`text-xs font-bold uppercase tracking-widest mb-3 ${s.label}`}>{label}</p>}
      <h2 className={`text-3xl md:text-5xl font-black mb-5 ${s.h2}`}>{title}</h2>
      {description && <p className={`leading-relaxed ${s.body}`}>{description}</p>}
    </div>
  );
}

export function PageBenefitsGrid({ dark = false, label, title, description, items }) {
  const s = sx(dark);
  return (
    <section className={s.section}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <PageSectionHeader dark={dark} label={label} title={title} description={description} />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map(({ icon: Icon, title: t, desc }) => (
            <div key={t} className={s.card}>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${s.iconBox}`}>
                <Icon size={20} />
              </div>
              <h3 className={`font-black mb-2 ${s.cardTitle}`}>{t}</h3>
              <p className={`text-sm leading-relaxed ${s.body}`}>{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PageStepsSection({ dark = true, label, title, description, steps }) {
  const s = sx(dark);
  return (
    <section className={s.section}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <PageSectionHeader dark={dark} label={label} title={title} description={description} />
        <div className="grid md:grid-cols-3 gap-6">
          {steps.map(({ title: t, desc }, i) => (
            <div key={t} className={s.card}>
              <span className={`text-[10px] font-bold uppercase tracking-widest ${s.label}`}>Paso {i + 1}</span>
              <h3 className={`font-black text-lg mt-2 mb-3 ${s.cardTitle}`}>{t}</h3>
              <p className={`text-sm leading-relaxed ${s.body}`}>{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PageCompareSection({ dark = false, label, title, rows }) {
  const s = sx(dark);
  return (
    <section className={s.section}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <PageSectionHeader dark={dark} label={label} title={title} />
        {/* Desktop table */}
        <div className={`hidden sm:block rounded-2xl border overflow-hidden ${"border-white/10"}`}>
          {rows.map(({ label: l, before, after }, i) => (
            <div
              key={l}
              className={`grid grid-cols-3 gap-4 px-5 py-4 text-sm ${i > 0 ? "border-t border-white/10" : ""} ${"bg-holded-card/30"}`}
            >
              <span className={`font-bold ${s.cardTitle}`}>{l}</span>
              <span className={s.body}>{before}</span>
              <span className={`font-semibold ${"text-holded-green"}`}>{after}</span>
            </div>
          ))}
        </div>
        {/* Mobile cards */}
        <div className="sm:hidden space-y-3">
          {rows.map(({ label: l, before, after }) => (
            <div key={l} className={`rounded-xl border p-4 ${"border-white/10 bg-holded-card/30"}`}>
              <p className={`font-bold mb-3 ${s.cardTitle}`}>{l}</p>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className={`text-[10px] font-bold uppercase mb-1 ${s.body}`}>Antes</p>
                  <p className={s.body}>{before}</p>
                </div>
                <div>
                  <p className={`text-[10px] font-bold uppercase mb-1 ${"text-holded-green"}`}>Con DEPRO</p>
                  <p className={`font-semibold ${"text-holded-green"}`}>{after}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PageMiniFaq({ dark = false, title = "Preguntas frecuentes", items }) {
  const s = sx(dark);
  const [open, setOpen] = useState(null);
  return (
    <section className={s.section}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <PageSectionHeader dark={dark} label="FAQ" title={title} centered />
        <div className="space-y-3">
          {items.map(({ q, a }, i) => (
            <div key={q} className={`rounded-xl border overflow-hidden ${"border-white/10 bg-holded-card/40"}`}>
              <button
                type="button"
                onClick={() => setOpen(open === i ? null : i)}
                className={`w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-bold ${s.cardTitle} ${"hover:bg-white/5"}`}
              >
                {q}
                <ChevronDown size={18} className={`shrink-0 transition-transform ${open === i ? "rotate-180" : ""}`} />
              </button>
              {open === i && (
                <div className={`px-5 pb-4 text-sm leading-relaxed ${s.body} ${"border-t border-white/10"}`}>
                  {a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PageCtaBanner({ dark = true, title, description, ctaLabel, ctaTo = "/comprar", secondaryLabel, secondaryTo }) {
  const s = sx(dark);
  return (
    <section className={s.section}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <h2 className={`text-3xl md:text-5xl font-black mb-5 ${s.h2}`}>{title}</h2>
        <p className={`mb-8 max-w-xl mx-auto ${s.body}`}>{description}</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to={ctaTo}
            className={`inline-flex items-center justify-center gap-2 font-bold px-8 py-3.5 rounded-full transition-colors ${"bg-white text-gray-900 hover:bg-gray-100"}`}
          >
            {ctaLabel} <ArrowRight size={16} />
          </Link>
          {secondaryLabel && secondaryTo && (
            <Link
              to={secondaryTo}
              className={`inline-flex items-center justify-center gap-2 font-bold px-8 py-3.5 rounded-full transition-colors ${"border border-white/25 text-white hover:bg-white/5"}`}
            >
              {secondaryLabel}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

export function PageResourceGrid({ dark = false, label, title, items }) {
  const s = sx(dark);
  return (
    <section className={s.section}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <PageSectionHeader dark={dark} label={label} title={title} />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map(({ tag, title: t, desc, href = "#" }) => (
            <a key={t} href={href} className={`${s.card} block group`}>
              <span className={`text-[10px] font-bold uppercase tracking-widest ${s.label}`}>{tag}</span>
              <h3 className={`font-black mt-2 mb-2 group-hover:text-holded-blue transition-colors ${s.cardTitle}`}>{t}</h3>
              <p className={`text-sm ${s.body}`}>{desc}</p>
              <span className={`inline-flex items-center gap-1 text-sm font-bold mt-4 ${s.label}`}>
                Leer más <ArrowRight size={14} />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PageCheckList({ dark = true, title, items, ctaLabel, ctaTo }) {
  const s = sx(dark);
  return (
    <section className={s.section}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <h2 className={`text-2xl font-black mb-6 text-center ${s.h2}`}>{title}</h2>
        <ul className="space-y-3 mb-8">
          {items.map((item) => (
            <li key={item} className={`flex items-start gap-3 text-sm ${s.body}`}>
              <Check size={18} className="text-holded-green mt-0.5 shrink-0" />
              {item}
            </li>
          ))}
        </ul>
        {ctaLabel && (
          <div className="text-center">
            <Link to={ctaTo || "/comprar"} className={`inline-flex items-center gap-2 font-bold px-7 py-3 rounded-full ${"bg-white text-gray-900"}`}>
              {ctaLabel} <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
