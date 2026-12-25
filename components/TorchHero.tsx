"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import SafetyExpert from "@/components/SafetyExpert";

/**
 * Ana sayfa sahnesi: gece vardiyasında karanlık bir tesis ve oyuncunun feneri.
 *
 * Fare ya da parmak feneri gezdirir; karanlıkta üç gerçek risk saklıdır.
 * Üçü de bulununca tesisin ışıkları yanar. Oyunun özü ("riski gör") böylece
 * tek kelime okumadan denenir. Kimse dokunmazsa fener kendi kendine dolaşır.
 *
 * Başlığın yanında İSG uzmanı bekler; ışık üstüne gelince ortaya çıkar.
 *
 * Risk noktaları SVG içindeki gerçek düğmelerdir: klavye ve ekran okuyucuyla
 * da bulunur. `prefers-reduced-motion` açıkken fener dolaşmaz, sahne loş durur.
 */

const RISKS = [
  { id: "yuk", x: 968, y: 372, r: 62, label: "Askıdaki yükün altındaki çalışan", found: "Askıdaki yükün altında kimse durmaz." },
  { id: "baret", x: 1118, y: 386, r: 54, label: "Baretsiz çalışan", found: "Bu çalışanın bareti yok." },
  { id: "korkuluk", x: 798, y: 282, r: 46, label: "Korkuluğu eksik platform kenarı", found: "Platformun kenarında korkuluk eksik." },
] as const;

const Person = ({ x, y, s = 2.5, hat, flip = false, arm = "M4 -21 L12 -13" }: { x: number; y: number; s?: number; hat?: string; flip?: boolean; arm?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <path d="M-2.6 -11 L-3.4 0 M2.6 -11 L3.4 0" stroke="#1e293b" strokeWidth="3.6" strokeLinecap="round" />
    <path d="M-5.2 -24 Q0 -27.4 5.2 -24 L4.7 -10 H-4.7 Z" fill="#f97316" />
    <path d="M-5 -19.6 H5 M-4.8 -14.4 H4.8" stroke="#fef9c3" strokeWidth="1.5" />
    <path d={arm} stroke="#ea580c" strokeWidth="3" strokeLinecap="round" fill="none" />
    <circle cy="-30" r="3.9" fill="#e8c4a4" />
    {hat ? (
      <path d="M-5 -30.6 Q-4.4 -37 0 -37 Q4.4 -37 5 -30.6 H6.8 V-29.6 H-5 Z" fill={hat} />
    ) : (
      <path d="M-4 -30 Q-4.6 -35 0 -35.2 Q4.6 -35 4 -31.4 Q0 -33.6 -4 -30 Z" fill="#3f2a1d" />
    )}
  </g>
);

export default function TorchHero({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const target = useRef<{ x: number; y: number } | null>(null);
  const lastInput = useRef(-Infinity);
  const wake = useRef<() => void>(() => {});
  const [found, setFound] = useState<string[]>([]);
  const lit = found.length === RISKS.length;
  const last = RISKS.find((r) => r.id === found[found.length - 1]);

  const riskPoint = useCallback((id: string) => {
    const el = root.current?.querySelector(`[data-risk="${id}"]`);
    const box = root.current?.getBoundingClientRect();
    if (!el || !box) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
  }, []);
  /** Uzmanın gövde merkezi; giriş animasyonundan etkilenmesin diye sabit alandan ölçülür. */
  const expertPoint = useCallback(() => {
    const el = root.current?.querySelector("[data-expert]");
    const box = root.current?.getBoundingClientRect();
    if (!el || !box) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - box.left, y: r.top + r.height * 0.4 - box.top };
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || lit) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const full = () => Math.min(210, Math.max(120, el.clientWidth * 0.14));
    const start = expertPoint() ?? { x: el.clientWidth / 2, y: el.clientHeight / 2 };
    let pos = { x: start.x + 60, y: start.y + 90 };
    let radius = still ? full() : 0;
    let frame = 0;
    let visible = true;
    const paint = () => {
      el.style.setProperty("--tx", `${pos.x.toFixed(1)}px`);
      el.style.setProperty("--ty", `${pos.y.toFixed(1)}px`);
      el.style.setProperty("--tr", `${radius.toFixed(1)}px`);
      const expert = expertPoint();
      const near = !!expert && radius > 40 && Math.hypot(expert.x - pos.x, expert.y - pos.y) < radius * 0.95;
      el.toggleAttribute("data-near", near);
    };
    if (still) {
      wake.current = () => {
        if (target.current) pos = target.current;
        paint();
      };
      paint();
      return;
    }
    const t0 = performance.now();
    const tick = (now: number) => {
      // Beş saniye dokunulmazsa fener yine kendi turuna çıkar.
      if (!target.current || now - lastInput.current > 5000) {
        const t = (now - t0) / 1000;
        const id = ["uzman", "korkuluk", "yuk", "baret", "yuk", "korkuluk"][Math.floor(t / 3) % 6];
        const stop = id === "uzman" ? expertPoint() : riskPoint(id);
        if (stop) target.current = { x: stop.x + Math.sin(t * 1.7) * 34, y: stop.y + Math.cos(t * 1.3) * 22 };
      }
      const auto = now - lastInput.current > 5000;
      const k = auto ? 0.03 : 0.22;
      const goal = target.current ?? pos;
      pos = { x: pos.x + (goal.x - pos.x) * k, y: pos.y + (goal.y - pos.y) * k };
      radius += (full() - radius) * 0.05;
      paint();
      frame = visible ? requestAnimationFrame(tick) : 0;
    };
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(tick);
    });
    watch.observe(el);
    wake.current = () => {};
    return () => {
      watch.disconnect();
      visible = false;
      cancelAnimationFrame(frame);
    };
  }, [lit, riskPoint, expertPoint]);

  const aim = (point: { x: number; y: number } | null) => {
    if (!point) return;
    target.current = point;
    lastInput.current = performance.now();
    wake.current();
  };
  const onPointer = (e: React.PointerEvent) => {
    const box = root.current!.getBoundingClientRect();
    aim({ x: e.clientX - box.left, y: e.clientY - box.top });
  };
  const find = (id: string) => setFound((prev) => (prev.includes(id) ? prev : [...prev, id]));

  return (
    <section
      onPointerMove={onPointer}
      onPointerDown={onPointer}
      className="th-root relative isolate flex flex-col overflow-hidden bg-[#060a13] text-white xl:min-h-[min(46rem,82dvh)] xl:justify-center"
      data-lit={lit || undefined}
    >
      <div ref={root} className="relative order-3 h-[min(20rem,78vw)] md:h-[27rem] xl:absolute xl:inset-0 xl:h-auto">
        <svg viewBox="0 0 1200 520" preserveAspectRatio="xMaxYMax slice" className="absolute inset-0 h-full w-full" role="group" aria-label="Gece vardiyasında tesis. Üç risk saklı.">
          <defs>
            <linearGradient id="th-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10203a" />
              <stop offset="60%" stopColor="#3b3550" />
              <stop offset="100%" stopColor="#b4552d" />
            </linearGradient>
            <linearGradient id="th-hot" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff3b0" />
              <stop offset="50%" stopColor="#ffb020" />
              <stop offset="100%" stopColor="#e1251b" />
            </linearGradient>
            <radialGradient id="ph-smoke">
              <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g aria-hidden="true">
            <rect width="1200" height="520" fill="url(#th-sky)" />
            <g fill="#fff">{[[90, 60], [250, 120], [430, 50], [610, 90], [700, 40], [890, 70], [1050, 46], [1160, 110]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r="1.6" className="ph-twinkle" style={{ animationDelay: `${i * 0.6}s` }} />)}</g>

            {/* Uzak tesis: yüksek fırın, bacalar */}
            <g fill="#26324a">
              <path d="M0 440 V330 H70 V290 H140 V350 H230 V310 H300 V440 Z" />
              <path d="M350 440 L338 300 L364 236 L370 160 H430 L436 236 L462 300 L450 440 Z" />
              <rect x="378" y="118" width="44" height="46" />
              <path d="M200 440 V262 Q224 226 248 262 V440 Z M258 440 V262 Q282 226 306 262 V440 Z" />
              <rect x="520" y="140" width="24" height="300" /><rect x="566" y="180" width="20" height="260" />
            </g>
            <path d="M430 138 Q500 138 506 214 V440 M370 138 Q304 138 284 240" fill="none" stroke="#26324a" strokeWidth="13" />
            <path d="M326 300 H474 M348 236 H452" stroke="#4b5b7a" strokeWidth="5" />
            {[0, 1, 2].map((i) => <circle key={i} cx="532" cy="130" r="26" fill="url(#ph-smoke)" className="ph-smoke" style={{ animationDelay: `${i * -2.3}s` }} />)}
            <ellipse className="ph-flicker" cx="400" cy="432" rx="40" ry="10" fill="url(#th-hot)" />

            {/* Hol */}
            <path d="M600 440 V96 L900 50 L1200 96 V440 Z" fill="#334155" />
            <path d="M600 96 L900 50 L1200 96" fill="none" stroke="#64748b" strokeWidth="9" />
            <path d="M640 440 V104 M1180 440 V104" stroke="#475569" strokeWidth="16" />
            <g className="th-lamps">{[720, 860, 1000, 1140].map((x) => <g key={x}><path d={`M${x - 13} 112 h26 l5 12 h-36 Z`} fill="#fde68a" /><path d={`M${x - 16} 124 L${x - 74} 440 H${x + 74} L${x + 16} 124 Z`} fill="#fde68a" opacity="0.1" /></g>)}</g>
            <path d="M600 140 H1200" stroke="#eab308" strokeWidth="15" /><path d="M600 148 H1200" stroke="#a16207" strokeWidth="3" />

            {/* Kızgın pota */}
            <path d="M1010 362 H1072 L1062 440 H1020 Z" fill="#57423a" /><ellipse className="ph-flicker" cx="1041" cy="362" rx="31" ry="7" fill="url(#th-hot)" />
            {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={1030 + i * 5} cy="358" r="2.2" fill="#ffd27a" className="ph-spark" style={{ animationDelay: `${i * 0.25}s`, ["--sx" as string]: `${i * 7 - 18}px` }} />)}

            {/* Platform; korkuluğun ortası yok */}
            <rect x="716" y="312" width="164" height="12" fill="#94a3b8" />
            <path d="M734 324 V440 M862 324 V440 M734 440 L862 324" stroke="#64748b" strokeWidth="8" fill="none" />
            <path d="M720 312 V262 M742 312 V262 M764 312 V262 M718 264 H766 M718 287 H766 M834 312 V262 M855 312 V262 M876 312 V262 M832 264 H878 M832 287 H878" stroke="#facc15" strokeWidth="5" />
            <Person x={746} y={312} s={1.9} hat="#fff" />

            {/* Askıdaki rulo */}
            <g className="th-sway">
              <path d="M962 150 V206 M974 150 V206" stroke="#cbd5e1" strokeWidth="2.6" />
              <rect x="944" y="132" width="48" height="24" rx="4" fill="#f59e0b" />
              <path d="M968 206 L930 244 M968 206 L1006 244" stroke="#e2e8f0" strokeWidth="3.4" />
              <rect x="920" y="240" width="96" height="58" rx="8" fill="#94a3b8" /><ellipse cx="920" cy="269" rx="12" ry="29" fill="#cbd5e1" /><ellipse cx="920" cy="269" rx="5" ry="12" fill="#1e293b" />
              <path d="M944 241 V297 M968 241 V297 M992 241 V297" stroke="#64748b" strokeWidth="2.5" />
            </g>

            <rect y="440" width="1200" height="80" fill="#1b2230" /><path d="M0 442 H1200" stroke="#475569" strokeWidth="4" />
            <path d="M600 470 H1200" stroke="#facc15" strokeWidth="5" strokeDasharray="34 22" opacity="0.7" />
            <Person x={968} y={446} hat="#facc15" arm="M4 -21 L10 -12 L15 -15" />
            <Person x={1118} y={446} flip arm="M4 -21 L12 -16" />
            <rect x="884" y="410" width="34" height="32" rx="3" fill="#b45309" />

            <rect data-expert x="577" y="180" width="146" height="325" fill="none" />
            <g transform="translate(577 180) scale(0.56)">
              <g className="th-expert"><SafetyExpert /></g>
            </g>
          </g>

          {RISKS.map((r) => {
            const done = found.includes(r.id);
            return (
              <g
                key={r.id}
                data-risk={r.id}
                role="button"
                tabIndex={0}
                aria-label={done ? `Bulundu: ${r.label}` : r.label}
                aria-pressed={done}
                className="th-risk"
                onFocus={() => aim(riskPoint(r.id))}
                onClick={() => find(r.id)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  find(r.id);
                }}
              >
                <circle cx={r.x} cy={r.y} r={r.r} fill="transparent" className="th-ring" />
              </g>
            );
          })}
        </svg>
        <div className="th-dark pointer-events-none absolute" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-[#060a13] via-[#060a13]/65 via-28% to-transparent to-43% xl:block" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#060a13] to-transparent xl:hidden" aria-hidden="true" />
        {/* Bulunan işaretler karanlığın üstünde kalır. */}
        <svg viewBox="0 0 1200 520" preserveAspectRatio="xMaxYMax slice" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" data-play>
          <g className="th-say">
            <path d="M636 108 H824 Q836 108 836 120 V146 Q836 158 824 158 H682 L662 176 L660 158 H636 Q624 158 624 146 V120 Q624 108 636 108 Z" fill="#fff" />
            <text x="730" y="141" textAnchor="middle" fontSize="23" fontWeight="700" fill="#1f2937">{lit ? "Eline sağlık!" : "Riski gördün mü?"}</text>
          </g>
          {RISKS.filter((r) => found.includes(r.id)).map((r) => (
            <g key={r.id} className="sw-pop" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
              <circle cx={r.x} cy={r.y} r={r.r} fill="none" stroke="#34d399" strokeWidth="5" />
              <circle cx={r.x + r.r * 0.7} cy={r.y - r.r * 0.7} r="17" fill="#047857" />
              <path d={`M${r.x + r.r * 0.7 - 8} ${r.y - r.r * 0.7} l6 6 l10 -12`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ))}
        </svg>
      </div>

      <div className="pointer-events-none relative order-1 mx-auto w-full max-w-6xl px-4 pb-3 pt-9 sm:px-6 xl:py-14 [&_a]:pointer-events-auto">
        {children}
      </div>

      <div className="pointer-events-none relative order-2 mx-auto w-full max-w-6xl px-4 pb-1 pt-2 sm:px-6 xl:absolute xl:w-auto xl:py-3 xl:bottom-5 xl:right-6 xl:rounded-2xl xl:bg-[#060a13]/85 xl:px-5">
        <p className="flex items-center gap-3 text-sm font-semibold" role="status">
          <span className="flex shrink-0 gap-1.5" aria-hidden="true">
            {RISKS.map((r, i) => (
              <span key={r.id} className={`h-2.5 w-2.5 rounded-full transition-colors ${i < found.length ? "bg-emerald-400" : "bg-white/25"}`} />
            ))}
          </span>
          {lit
            ? "Üçünü de gördün. Işıklar yandı, vardiya senin."
            : last
              ? `${last.found} ${RISKS.length - found.length} risk kaldı.`
              : "Fener sende. Karanlıkta 3 risk var, bul ve dokun."}
        </p>
      </div>
    </section>
  );
}
