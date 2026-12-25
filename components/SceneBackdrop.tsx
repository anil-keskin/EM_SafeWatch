import type { ReactNode } from "react";

/**
 * Senaryo sahnesinin arka planı: her saha bölgesinin kendi hareketli çizimi.
 *
 * Tamamen SVG + CSS (`sc-*` sınıfları globals.css'te); harici dosya yok,
 * `prefers-reduced-motion` açıkken durur. Sahne dekoratiftir: tehlike noktaları
 * rastgele dağıldığı için çizim hiçbir noktanın cevabını göstermez.
 */

const ZONE_SKY: Record<string, [string, string]> = {
  yuksek_firin: ["#1d1518", "#7c3a1d"],
  celikhane: ["#1c1518", "#74331a"],
  gaz_hatlari: ["#13212c", "#3d6880"],
  yuksekte_iskele: ["#1b3345", "#6f97ad"],
  radyografi: ["#17152a", "#4c4160"],
  haddehane: ["#1a191d", "#5e4436"],
  kok_fabrikasi: ["#1c1917", "#6a4a2c"],
  sinter: ["#211f1d", "#6b6151"],
  enerji_elektrik: ["#141c30", "#4a5c85"],
  liman_stok: ["#12283a", "#4d8499"],
  kapali_alan: ["#15181c", "#3f4851"],
};

const HOT = "#ffb020";
const S1 = "#1a212c";
const S2 = "#2b3544";
const S3 = "#46536a";
const YEL = "#eab308";

const Truss = ({ y }: { y: number }) => (
  <g stroke={S3} strokeWidth="1.6" fill="none" opacity="0.75">
    <path d={`M0 ${y} H400 M0 ${y + 14} H400`} />
    <path d={Array.from({ length: 20 }).map((_, i) => `M${i * 20} ${y + 14} L${i * 20 + 10} ${y} L${i * 20 + 20} ${y + 14}`).join(" ")} strokeWidth="1" />
  </g>
);

const Worker = ({ x, y, hat = "#fff", s = 1 }: { x: number; y: number; hat?: string; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cy="-23" r="3.6" fill="#e8cdb5" />
    <path d="M-4.6 -23.5 Q-4 -29 0 -29 Q4 -29 4.6 -23.5 Z" fill={hat} />
    <path d="M-5 -17 Q0 -20 5 -17 L4.4 -8 H-4.4 Z" fill="#f97316" />
    <path d="M-4.6 -13 H4.6" stroke="#fef9c3" strokeWidth="1.5" />
    <path d="M-2.4 -8 V0 M2.4 -8 V0" stroke="#111827" strokeWidth="3" />
  </g>
);

const SCENES: Record<string, ReactNode> = {
  yuksek_firin: (
    <>
      <g fill={S2} stroke={S3} strokeWidth="1.4">
        {[24, 52, 80].map((x) => <path key={x} d={`M${x} 214 V104 Q${x + 11} 84 ${x + 22} 104 V214 Z`} />)}
        <path d="M150 214 L144 134 L160 92 L165 52 H207 L212 92 L228 134 L222 214 Z" />
        <path d="M204 40 Q262 40 268 92 V150" fill="none" stroke={S3} strokeWidth="8" />
        <path d="M250 150 H286 L280 190 H256 Z" />
        <path d="M168 40 Q120 40 102 92" fill="none" stroke={S3} strokeWidth="6" />
        <path d="M172 52 V30 H200 V52" />
      </g>
      <path d="M136 132 H236 M150 92 H222" stroke={YEL} strokeWidth="2.4" />
      <path d="M136 124 H236 M136 124 V132 M160 124 V132 M186 124 V132 M212 124 V132 M236 124 V132" stroke={YEL} strokeWidth="1" />
      <ellipse cx="186" cy="204" rx="16" ry="8" fill={HOT} className="sc-glow" />
      <path d="M186 206 Q216 218 270 220 L400 232" stroke="#e1251b" strokeWidth="9" fill="none" opacity="0.7" />
      <path d="M186 206 Q216 218 270 220 L400 232" stroke="#ffe08a" strokeWidth="4" fill="none" strokeDasharray="16 6" className="sc-flow" />
      <Worker x={318} y={214} s={1.2} />
    </>
  ),
  celikhane: (
    <>
      <Truss y={18} />
      <path d="M0 44 H400" stroke={S3} strokeWidth="5" />
      <g className="sc-crane">
        <rect x="150" y="36" width="70" height="14" fill="#f59e0b" />
        <path d="M168 50 L160 92 M202 50 L210 92" stroke="#cbd5e1" strokeWidth="1.8" />
        <path d="M150 92 H220 L212 140 H158 Z" fill="#3b2a24" stroke="#7c5a4a" strokeWidth="2" />
        <ellipse cx="185" cy="93" rx="33" ry="5" fill={HOT} className="sc-glow" />
        <path d="M154 110 H216" stroke="#7c5a4a" strokeWidth="3" />
      </g>
      <g fill={S2} stroke={S3} strokeWidth="1.6">
        <path d="M286 214 V140 L306 104 H346 L366 140 V214 Z" />
        <path d="M280 168 H372" stroke={S3} strokeWidth="7" />
        <rect x="18" y="120" width="70" height="94" />
        <path d="M18 146 H88 M18 172 H88" />
      </g>
      <path d="M306 104 H346 L338 78 H314 Z" fill={HOT} opacity="0.55" className="sc-glow" />
      {[30, 52, 70].map((x) => <rect key={x} x={x} y="128" width="9" height="9" fill="#ffcf7a" opacity="0.7" />)}
      <Worker x={112} y={214} s={1.2} />
      <Worker x={258} y={214} hat="#facc15" s={1.2} />
    </>
  ),
  kok_fabrikasi: (
    <>
      <path d="M322 214 V52 L330 30 H350 L358 52 V214 Z" fill={S2} stroke={S3} strokeWidth="1.6" />
      <g fill="#cbd5e1" opacity="0.3">
        {[0, 1, 2].map((i) => <circle key={i} cx={340} cy={28} r="15" className="sc-smoke" style={{ animationDelay: `${i * -2.4}s` }} />)}
      </g>
      <rect x="20" y="104" width="280" height="110" fill={S1} stroke={S3} strokeWidth="1.4" />
      {Array.from({ length: 14 }).map((_, i) => (
        <g key={i}>
          <rect x={26 + i * 19.4} y="114" width="13" height="92" rx="1.5" fill={S2} stroke={S3} />
          <path d={`M${32.5 + i * 19.4} 120 V200`} stroke={i % 4 === 1 ? HOT : "#7c2d12"} strokeWidth={i % 4 === 1 ? 3.4 : 1.4} className={i % 4 === 1 ? "sc-glow" : undefined} />
        </g>
      ))}
      <rect x="14" y="96" width="292" height="8" fill={S3} />
      <g className="sc-crane-slow">
        <path d="M120 96 V62 H178 V96 Z" fill="#92400e" stroke="#b45309" strokeWidth="1.6" />
        <path d="M128 62 L134 46 H146 L152 62 M154 62 L158 50 H168 L172 62" fill={S3} />
        <rect x="126" y="70" width="14" height="11" fill="#bae6fd" opacity="0.8" />
      </g>
      <path d="M0 220 H400" stroke={S3} strokeWidth="3" />
    </>
  ),
  sinter: (
    <>
      <g fill={S2} stroke={S3} strokeWidth="1.6">
        <path d="M22 214 V78 H98 V214 Z" />
        <path d="M34 78 L60 52 L86 78 Z" />
        <path d="M296 214 V120 H384 V214 Z" />
        <path d="M304 120 L320 92 H360 L376 120 Z" />
      </g>
      <path d="M98 196 L312 100" stroke={S3} strokeWidth="13" />
      <path d="M98 191 L312 95" stroke="#cbd5e1" strokeWidth="2.6" strokeDasharray="9 7" className="sc-flow" />
      {[0, 1, 2, 3].map((i) => <path key={i} d="M-9 0 Q0 -13 9 0 Z" fill="#8a5a34" className="sc-belt" style={{ animationDelay: `${i * -2}s` }} />)}
      <path d="M150 173 V214 M205 148 V214 M260 124 V214" stroke={S3} strokeWidth="5" />
      <path d="M96 180 L312 83" stroke={YEL} strokeWidth="1.8" />
      <path d="M300 214 Q340 180 384 214 Z" fill="#6b4a2f" />
      <Worker x={180} y={214} s={1.2} />
    </>
  ),
  haddehane: (
    <>
      <Truss y={18} />
      {[70, 170, 270].map((x) => (
        <g key={x} fill={S2} stroke={S3} strokeWidth="1.8">
          <path d={`M${x - 8} 214 V74 H${x + 58} V214 H${x + 44} V92 H${x + 6} V214 Z`} />
          <circle cx={x + 25} cy="112" r="16" />
          <circle cx={x + 25} cy="142" r="11" />
          <circle cx={x + 25} cy="172" r="11" />
          <path d={`M${x + 25} 101 V123 M${x + 14} 112 H${x + 36}`} stroke="#94a3b8" className="sc-spin" />
        </g>
      ))}
      <rect x="0" y="154" width="400" height="6" fill="#e1251b" />
      <path d="M0 157 H400" stroke="#ffd27a" strokeWidth="3.6" strokeDasharray="26 8" className="sc-flow-fast" />
      <rect x="0" y="144" width="400" height="26" fill={HOT} opacity="0.13" className="sc-glow" />
      {Array.from({ length: 13 }).map((_, i) => <circle key={i} cx={8 + i * 32} cy="198" r="7" fill={S3} />)}
    </>
  ),
  enerji_elektrik: (
    <>
      {[40, 330].map((x) => (
        <g key={x} stroke="#7f90ae" strokeWidth="2.2" fill="none">
          <path d={`M${x - 20} 214 L${x} 34 L${x + 20} 214 M${x - 14} 164 H${x + 14} L${x - 10} 120 H${x + 10} L${x - 7} 84 H${x + 7}`} />
          <path d={`M${x - 26} 62 H${x + 26} M${x - 21} 86 H${x + 21}`} />
        </g>
      ))}
      <path d="M14 64 Q180 104 304 64 M66 64 Q220 110 356 64 M19 88 Q180 128 309 88" stroke="#a5b4cf" strokeWidth="1.4" fill="none" />
      <g fill={S2} stroke={S3} strokeWidth="1.8">
        <rect x="124" y="144" width="96" height="70" rx="3" />
        {[134, 148, 162, 176, 190, 204].map((x) => <path key={x} d={`M${x} 152 V206`} strokeWidth="4" />)}
        <rect x="116" y="128" width="112" height="14" rx="7" />
      </g>
      {[146, 172, 198].map((x) => (
        <g key={x}><path d={`M${x} 128 V104`} stroke="#b45309" strokeWidth="7" strokeDasharray="4 2" /><circle cx={x} cy="102" r="3.6" fill="#cbd5e1" /></g>
      ))}
      <path d="M172 102 l-5 -12 l8 -4 l-6 -14" stroke="#93c5fd" strokeWidth="2.2" fill="none" className="sc-arc" />
      <path d="M100 214 V178 M244 214 V178 M100 184 H124 M220 184 H244 M100 198 H124 M220 198 H244" stroke={YEL} strokeWidth="2.6" />
      <Worker x={278} y={214} s={1.2} />
    </>
  ),
  gaz_hatlari: (
    <>
      <path d="M306 214 V96 Q340 66 374 96 V214 Z" fill={S2} stroke={S3} strokeWidth="1.8" />
      <path d="M306 128 H374 M306 164 H374" stroke={S3} strokeWidth="2" />
      <g strokeLinecap="butt" fill="none">
        <path d="M0 92 H306" stroke={YEL} strokeWidth="19" />
        <path d="M0 87 H306" stroke="#fde68a" strokeWidth="2.6" opacity="0.65" />
        <path d="M0 126 H306" stroke="#94a3b8" strokeWidth="12" />
        <path d="M150 92 V214" stroke={YEL} strokeWidth="15" />
      </g>
      {[52, 216, 268].map((x) => <rect key={x} x={x} y="78" width="8" height="28" rx="1.5" fill="#a16207" />)}
      <rect x="137" y="146" width="26" height="8" fill="#a16207" />
      <path d="M132 170 L168 186 V170 L132 186 Z" fill="#334155" stroke="#cbd5e1" />
      <g className="sc-spin"><circle cx="184" cy="178" r="13" fill="none" stroke="#e1251b" strokeWidth="4" /><path d="M172 178 H196 M184 166 V190" stroke="#e1251b" strokeWidth="2.6" /></g>
      <path d="M18 90 H42 M36 85 L43 91 L36 97" stroke="#111827" strokeWidth="2.6" fill="none" />
      <path d="M84 102 V214 M236 102 V214 M76 214 L84 170 M244 214 L236 170" stroke={S3} strokeWidth="6" />
      <path d="M358 72 V24" stroke={S3} strokeWidth="5" />
      <path d="M358 25 Q347 12 358 -1 Q369 12 358 25 Z" fill={HOT} className="sc-flame" />
      <Worker x={268} y={214} s={1.2} />
    </>
  ),
  liman_stok: (
    <>
      <rect y="190" width="400" height="60" fill="#0f3a4d" />
      <g className="sc-ship">
        <path d="M150 168 H392 L372 206 H176 Z" fill="#7f1d1d" />
        <path d="M150 168 H392 L388 176 H154 Z" fill="#e5e7eb" />
        <rect x="318" y="118" width="48" height="50" fill="#e5e7eb" />
        <path d="M324 128 H360 M324 140 H360" stroke="#1e3a5f" strokeWidth="5" strokeDasharray="7 4" />
        <rect x="336" y="96" width="16" height="22" fill="#e1251b" />
        {[176, 222, 268].map((x) => <rect key={x} x={x} y="156" width="38" height="12" fill="#475569" />)}
      </g>
      <g stroke="#f59e0b" strokeWidth="5" fill="none">
        <path d="M40 214 V54 M104 214 V54 M28 54 H296 M40 118 H104 M72 54 V24 L228 54 M72 24 L28 54" />
      </g>
      <g className="sc-hoist">
        <path d="M214 56 V112" stroke="#e5e7eb" strokeWidth="1.8" />
        <path d="M200 112 H228 L223 134 H205 Z" fill={S1} stroke={YEL} strokeWidth="1.8" />
      </g>
      <path d="M0 208 H140 V250 H0 Z" fill="#374151" />
      <path d="M0 208 Q24 176 56 208 Z" fill="#6b4a2f" />
      <path d="M140 220 Q160 215 180 220 T220 220 T260 220 T300 220 T340 220 T380 220 T420 220" stroke="#7dd3fc" strokeWidth="1.8" fill="none" opacity="0.6" className="sc-wave" />
      <Worker x={122} y={208} s={1.2} />
    </>
  ),
  yuksekte_iskele: (
    <>
      <g fill="#e2e8f0" opacity="0.18" className="sc-cloud"><ellipse cx="70" cy="44" rx="38" ry="11" /><ellipse cx="290" cy="30" rx="48" ry="10" /></g>
      <rect x="196" y="58" width="180" height="156" fill={S2} stroke={S3} strokeWidth="1.6" />
      {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={212 + c * 40} y={74 + r * 46} width="24" height="24" fill="#93c5fd" opacity="0.24" />))}
      <g stroke="#d1d5db" strokeWidth="3" fill="none">
        <path d="M70 214 V38 M130 214 V38 M190 214 V38" />
        <path d="M70 172 L130 122 M130 172 L190 122 M130 122 L70 72 M190 122 L130 72" strokeWidth="1.8" />
        <path d="M64 58 H196 M64 48 H196 M64 106 H196 M64 96 H196 M64 156 H196 M64 146 H196" stroke={YEL} strokeWidth="1.8" />
      </g>
      {[72, 122, 172].map((y) => <rect key={y} x="60" y={y} width="140" height="6" fill="#b45309" />)}
      <path d="M50 214 L70 172 M56 202 L64 206 M60 193 L68 197" stroke="#d1d5db" strokeWidth="2.4" />
      <g className="sc-sway"><path d="M104 -4 V24" stroke="#f59e0b" strokeWidth="2.4" /><Worker x={104} y={72} s={1.25} /></g>
      <Worker x={158} y={172} hat="#facc15" s={1.25} />
    </>
  ),
  kapali_alan: (
    <>
      <path d="M40 214 V84 Q200 34 360 84 V214 Z" fill={S2} stroke={S3} strokeWidth="2.4" />
      <path d="M40 124 H360 M40 168 H360 M120 64 V214 M280 64 V214" stroke={S3} strokeWidth="1.2" strokeDasharray="3 4" />
      <circle cx="200" cy="166" r="37" fill="#05070a" stroke="#94a3b8" strokeWidth="7" />
      {Array.from({ length: 12 }).map((_, i) => { const a = (i * Math.PI) / 6; return <circle key={i} cx={(200 + Math.cos(a) * 37).toFixed(1)} cy={(166 + Math.sin(a) * 37).toFixed(1)} r="2.2" fill={S1} />; })}
      <path d="M200 166 m-22 28 L186 144 H214 L222 194 Z" fill="#fde68a" opacity="0.15" className="sc-glow" />
      <path d="M200 34 L166 214 M200 34 L234 214 M200 34 V150" stroke={YEL} strokeWidth="3.4" />
      <rect x="192" y="28" width="16" height="13" fill="#e1251b" />
      <path d="M292 190 Q258 212 230 182" stroke="#f97316" strokeWidth="10" fill="none" />
      <rect x="290" y="174" width="38" height="36" rx="5" fill="#0ea5e9" />
      <g className="sc-spin"><path d="M309 180 V204 M297 192 H321" stroke="#e0f2fe" strokeWidth="4" /></g>
      <circle cx="309" cy="192" r="13" fill="none" stroke="#e0f2fe" strokeWidth="2" />
      <Worker x={116} y={214} hat="#facc15" s={1.35} />
    </>
  ),
  radyografi: (
    <>
      <circle cx="338" cy="42" r="15" fill="#e2e8f0" opacity="0.75" />
      <path d="M0 118 H400" stroke={S3} strokeWidth="24" />
      <path d="M0 111 H400" stroke="#7f90ae" strokeWidth="2.6" opacity="0.6" />
      <path d="M196 105 V131" stroke="#cbd5e1" strokeWidth="5" />
      <path d="M60 130 V214 M330 130 V214" stroke={S3} strokeWidth="8" />
      <g fill="none" stroke="#fde047" strokeWidth="1.8">
        {[0, 1, 2].map((i) => <circle key={i} cx="196" cy="156" r="50" className="sc-ring" style={{ animationDelay: `${i * -1.3}s` }} />)}
      </g>
      <rect x="180" y="144" width="32" height="24" rx="4" fill={YEL} />
      <g transform="translate(196 156)" fill="#111827"><circle r="2" />{[0, 120, 240].map((a) => <path key={a} d="M-1.6 -3 L-4.4 -8 A9 9 0 0 1 4.4 -8 L1.6 -3 Z" transform={`rotate(${a})`} />)}</g>
      <path d="M212 160 Q256 206 356 200" stroke="#94a3b8" strokeWidth="2.6" fill="none" />
      <path d="M20 204 H122 M274 204 H380 M24 194 V214 M70 194 V214 M118 194 V214 M278 194 V214 M326 194 V214 M376 194 V214" stroke="#e1251b" strokeWidth="2.6" strokeDasharray="8 4" />
      <circle cx="118" cy="190" r="4.6" fill="#ef4444" className="sc-glow" /><circle cx="278" cy="190" r="4.6" fill="#ef4444" className="sc-glow" />
    </>
  ),
};

export default function SceneBackdrop({ zoneId }: { zoneId: string }) {
  const sky = ZONE_SKY[zoneId] ?? ["#242a30", "#4c5761"];
  const skyId = `sw-sky-${zoneId}`;
  return (
    <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={sky[0]} />
          <stop offset="100%" stopColor={sky[1]} />
        </linearGradient>
        <pattern id={`${skyId}-band`} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="14" fill="#facc15" />
          <rect x="7" width="7" height="14" fill="#111" />
        </pattern>
      </defs>
      <rect width="400" height="250" fill={`url(#${skyId})`} />
      <g fill="#000" opacity="0.22">
        <path d="M0 214 V150 H34 V126 H58 V160 H96 V104 H110 V160 H150 V138 H196 V168 H238 V96 H250 V168 H292 V134 H330 V156 H366 V118 H400 V214 Z" />
      </g>
      <rect y="214" width="400" height="36" fill="#0c0f14" opacity="0.92" />
      <rect y="214" width="400" height="3.4" fill={`url(#${skyId}-band)`} opacity="0.8" />
      {SCENES[zoneId]}
    </svg>
  );
}
