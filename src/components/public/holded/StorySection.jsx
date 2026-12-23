import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { Reveal } from "../depro/motion";

export function FootballStorySection({
  reverse = false, image = "/site/player.webp", label, title, desc, bullets = [], to = "/comprar", ctaText = "Probar DEPRO",
}) {
  return (
    <section data-own className="py-20 md:py-28 bg-holded-dark border-t border-white/5 overflow-hidden">
      <div className="dp-wrap grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
        <Reveal wipe className={reverse ? "" : "lg:order-2"}>
          <img src={image} alt="Entrenamiento de preparación física en el césped" width="900" height="1200" loading="lazy" className="w-full aspect-[4/5] sm:aspect-[5/4] lg:aspect-[4/5] object-cover object-[50%_25%]" style={{ clipPath: "polygon(12% 0,100% 0,88% 100%,0 100%)" }} />
        </Reveal>
        <div>
          <Reveal as="h2" className="text-3xl md:text-5xl mb-5">{title}</Reveal>
          <Reveal as="p" delay={.1} className="dp-lead mb-7">{desc}</Reveal>
          <ul className="space-y-3 mb-9">
            {bullets.map((b) => <li key={b} className="flex gap-3 items-start"><Check size={18} className="text-holded-blue mt-0.5 shrink-0" strokeWidth={3} />{b}</li>)}
          </ul>
          <Link to={to} className="dp-btn" aria-label={label ? `${ctaText} (${label})` : undefined}>{ctaText}</Link>
        </div>
      </div>
    </section>
  );
}
