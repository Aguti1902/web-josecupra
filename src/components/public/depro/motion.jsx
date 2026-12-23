import { useEffect, useRef, useState } from "react";

export const prefersReduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** true cuando el elemento entra en pantalla (una sola vez, salvo `live`) */
export function useInView({ live = false, margin = "0px 0px -14% 0px" } = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setInView(true);
        if (!live) io.disconnect();
      } else if (live) setInView(false);
    }, { rootMargin: margin });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, [live, margin]);
  return [ref, inView];
}

export function Reveal({ as: Tag = "div", wipe = false, delay = 0, className = "", style, children, ...rest }) {
  const [ref, inView] = useInView();
  return (
    <Tag ref={ref} className={`${wipe ? "dp-wipe" : "dp-rv"} ${inView ? "in" : ""} ${className}`} style={{ "--d": `${delay}s`, ...style }} {...rest}>
      {children}
    </Tag>
  );
}

/** Escribe en `cssVar` el avance (0–1) del elemento al hacer scroll */
export function useScrollVar(cssVar, mode = "exit") {
  const ref = useRef(null);
  useEffect(() => {
    if (prefersReduced()) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const v = mode === "exit" ? -r.top / r.height : (innerHeight - r.top) / (innerHeight + r.height);
      el.style.setProperty(cssVar, Math.min(1, Math.max(0, v)).toFixed(4));
    };
    const on = () => { raf ||= requestAnimationFrame(update); };
    update();
    addEventListener("scroll", on, { passive: true });
    return () => { removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, [cssVar, mode]);
  return ref;
}
