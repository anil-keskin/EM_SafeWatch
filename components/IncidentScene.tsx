import type { ReactNode } from "react";

/**
 * Zaman Makinesi sahneleri: her olayın bir gün öncesi, tek çizim.
 *
 * Kaza anı ASLA çizilmez; yalnızca iş ve ekipman görünür. SVG + CSS (`sc-*`),
 * harici dosya yok, `prefers-reduced-motion` açıkken durur.
 */

const S1 = "#1a212c";
const S2 = "#334155";
const S3 = "#64748b";
const S4 = "#94a3b8";
const YEL = "#eab308";
const RUST = "#b45309";
const WOOD = "#a16207";

type Ground = "saha" | "rihtim" | "deniz" | "ic";
const SKY: Record<string, [string, string]> = {
  sabah: ["#23455c", "#8fb3c0"],
  gun: ["#1f4e6b", "#7fb0c4"],
  aksam: ["#2a1f3d", "#b2573a"],
  gece: ["#070b16", "#1d2a44"],
  ic: ["#15181f", "#3a4352"],
};

const Worker = ({ x, y = 214, s = 1.5, hat = "#fff", reach = 0, flip = false, bend = 0 }: { x: number; y?: number; s?: number; hat?: string; reach?: number; flip?: boolean; bend?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <path d="M-2.6 -11 L-3.6 0 M2.6 -11 L3.6 0" stroke="#111827" strokeWidth="3.4" strokeLinecap="round" />
    <g transform={`rotate(${bend} 0 -11)`}>
      <path d="M-5 -24 Q0 -27 5 -24 L4.6 -10 H-4.6 Z" fill="#f97316" />
      <path d="M-4.8 -18 H4.8" stroke="#fef9c3" strokeWidth="1.6" />
      <circle cy="-30" r="3.8" fill="#e8cdb5" />
      <path d="M-4.9 -30.6 Q-4.4 -36.6 0 -36.6 Q4.4 -36.6 4.9 -30.6 H6.4 V-29.8 H-4.9 Z" fill={hat} />
      <path d={`M3.4 -22 L${11 + reach} ${-18 + reach / 3}`} stroke="#ea580c" strokeWidth="3" strokeLinecap="round" />
      <circle cx={11.6 + reach} cy={-17.8 + reach / 3} r="1.9" fill="#1f2937" />
    </g>
  </g>
);

/** Vinç halatı ve kanca. */
const Hook = ({ x, y }: { x: number; y: number }) => (
  <g>
    <path d={`M${x - 2} 0 V${y - 12} M${x + 2} 0 V${y - 12}`} stroke={S4} strokeWidth="1.2" />
    <rect x={x - 7} y={y - 14} width="14" height="9" rx="2" fill={YEL} />
    <path d={`M${x} ${y - 5} v4 q6 1 5 6 q-2 5 -8 3`} fill="none" stroke="#e2e8f0" strokeWidth="2.6" strokeLinecap="round" />
  </g>
);

const Lamp = ({ x, y = 214 }: { x: number; y?: number }) => (
  <g>
    <path d={`M${x} ${y} V${y - 92}`} stroke={S3} strokeWidth="3" />
    <path d={`M${x - 8} ${y - 96} h16 l3 8 h-22 Z`} fill="#fde68a" />
    <path className="sc-glow" d={`M${x - 8} ${y - 88} L${x - 62} ${y} H${x + 62} L${x + 8} ${y - 88} Z`} fill="#fde68a" opacity="0.13" />
  </g>
);

const Container = ({ x, y, c }: { x: number; y: number; c: string }) => (
  <g>
    <rect x={x} y={y} width="66" height="28" fill={c} />
    <path d={Array.from({ length: 8 }, (_, i) => `M${x + 5 + i * 8} ${y + 3} v22`).join(" ")} stroke="#000" strokeOpacity="0.22" strokeWidth="2" />
  </g>
);

/** Çelik I profil, yandan. */
const Beam = ({ x, y, w, h = 14, c = RUST, r = 0 }: { x: number; y: number; w: number; h?: number; c?: string; r?: number }) => (
  <g transform={`rotate(${r} ${x + w / 2} ${y + h / 2})`}>
    <rect x={x} y={y} width={w} height={h} fill={c} />
    <path d={`M${x} ${y + 3} H${x + w} M${x} ${y + h - 3} H${x + w}`} stroke="#000" strokeOpacity="0.35" strokeWidth="1.4" />
    <path d={`M${x} ${y + 0.7} H${x + w}`} stroke="#fff" strokeOpacity="0.28" strokeWidth="1.4" />
  </g>
);

/** Denizdeki çelik kazık. */
const Pile = ({ x, y, w = 34 }: { x: number; y: number; w?: number }) => (
  <g>
    <rect x={x - w / 2} y={y} width={w} height={236 - y} fill={RUST} />
    <rect x={x - w / 2 + 4} y={y} width={w / 5} height={236 - y} fill="#fff" opacity="0.16" />
    <ellipse cx={x} cy={y} rx={w / 2} ry="5" fill="#7c2d12" />
  </g>
);

const SCENES: Record<string, { sky: string; ground: Ground; art: ReactNode }> = {
  "tm-ambar-branda": { sky: "sabah", ground: "saha", art: (
    <>
      <path d="M14 214 V92 L74 66 L134 92 V214 Z" fill={S2} />
      <rect x="38" y="118" width="72" height="96" fill={S1} />
      <path d="M38 130 H110 M38 142 H110" stroke={S3} strokeWidth="2" />
      <g>
        <rect x="190" y="158" width="118" height="10" fill={S3} />
        <path d="M190 158 V128 M308 158 V122" stroke={S4} strokeWidth="4" />
        <path d="M312 196 V126 H346 L364 154 V196 Z" fill="#b91c1c" />
        <path d="M320 134 H342 L354 154 H320 Z" fill="#bae6fd" opacity="0.75" />
        <rect x="186" y="168" width="178" height="22" fill={S1} />
        {[214, 286, 342].map((x) => <g key={x}><circle cx={x} cy="198" r="16" fill="#0b0f16" /><circle cx={x} cy="198" r="6.5" fill={S4} /></g>)}
      </g>
      {[[222, 144], [250, 144], [278, 144], [236, 122]].map(([x, y]) => (
        <g key={`${x}${y}`}><circle cx={x} cy={y} r="13.5" fill="#2563eb" /><path d={`M${x - 8} ${y} a8 8 0 1 1 8 8 a5 5 0 1 1 -4 -7`} fill="none" stroke="#bfdbfe" strokeWidth="1.8" /></g>
      ))}
      <Worker x={166} reach={5} bend={8} /><Worker x={134} hat={YEL} />
    </>
  ) },
  "tm-kablo-makarasi": { sky: "sabah", ground: "saha", art: (
    <>
      <g stroke={S2} strokeWidth="7" fill="none"><path d="M26 214 V54 H176 V214 M10 54 H214" /><path d="M176 54 L176 34 L26 34" strokeWidth="3" /></g>
      <Hook x={104} y={106} />
      <path className="sc-flow" d="M8 209 H196" stroke="#0b0f16" strokeWidth="4" strokeDasharray="30 3" />
      <circle cx="226" cy="166" r="48" fill={WOOD} /><circle cx="226" cy="166" r="48" fill="none" stroke="#713f12" strokeWidth="5" />
      <circle cx="226" cy="166" r="30" fill="#0f172a" /><path d="M226 118 V214 M178 166 H274" stroke="#713f12" strokeWidth="4" />
      <circle cx="226" cy="166" r="9" fill={S4} />
      {[300, 326, 352, 378].map((x) => <path key={x} d={`M${x} 214 V176 H${x + 16} V214`} fill="none" stroke={S4} strokeWidth="4" />)}
      <path d="M294 176 H400 M294 168 H400" stroke="#cbd5e1" strokeWidth="3" />
      <Worker x={158} reach={4} bend={10} />
      <Worker x={132} hat={YEL} reach={2} />
    </>
  ) },
  "tm-zemin-testi": { sky: "sabah", ground: "rihtim", art: (
    <>
      <Container x={18} y={186} c="#475569" /><Container x={18} y={158} c="#7f1d1d" />
      <path d="M180 214 q60 -14 130 0 Z" fill="#57534e" />
      <path d="M239 214 L244 160" stroke={S4} strokeWidth="5" /><rect x="237" y="154" width="14" height="6" rx="1" fill="#e2e8f0" transform="rotate(5 244 157)" />
      <Worker x={210} reach={6} bend={14} s={1.7} />
      <g className="sc-sway"><path d="M232 130 L262 92" stroke={WOOD} strokeWidth="4" /><rect x="250" y="78" width="28" height="15" rx="2" fill={S3} transform="rotate(38 264 86)" /></g>
      <g><rect x="312" y="180" width="48" height="34" rx="4" fill={YEL} /><path d="M324 180 v-7 h24 v7" fill="none" stroke="#111" strokeWidth="3" />
        <circle cx="336" cy="198" r="10" fill="#111" /><g fill={YEL}><path d="M336 198 L331 190 A9 9 0 0 1 341 190 Z" /><path d="M336 198 L331 190 A9 9 0 0 1 341 190 Z" transform="rotate(120 336 198)" /><path d="M336 198 L331 190 A9 9 0 0 1 341 190 Z" transform="rotate(240 336 198)" /></g></g>
    </>
  ) },
  "tm-bunker-kapagi": { sky: "aksam", ground: "rihtim", art: (
    <>
      <Lamp x={40} />
      <g stroke={S1} strokeWidth="8" fill="none"><path d="M196 214 V60 M358 214 V60 M176 60 H384" /></g>
      <path d="M206 66 H348 L316 150 H238 Z" fill={S2} stroke={S3} strokeWidth="2" />
      <path d="M238 150 H316 V160 H238 Z" fill={S1} />
      <path d="M232 158 L306 176 L304 184 L230 166 Z" fill={YEL} />
      <path d="M232 162 L142 124" stroke="#fef3c7" strokeWidth="3" />
      <path d="M142 124 L118 98" stroke={S4} strokeWidth="3" strokeDasharray="4 2" /><rect x="132" y="116" width="18" height="16" rx="3" fill="#dc2626" />
      <path d="M118 214 V90" stroke={S2} strokeWidth="7" />
      <Worker x={158} /><Worker x={180} hat={YEL} />
    </>
  ) },
  "tm-kalip-takozu": { sky: "gun", ground: "rihtim", art: (
    <>
      <path d="M96 214 L200 88 L304 214" fill="none" stroke={S2} strokeWidth="3" opacity="0.6" />
      {[136, 226, 316].map((x, i) => (
        <g key={x} transform={i === 0 ? "rotate(-2 136 200)" : undefined}>
          <rect x={x} y="168" width="82" height="34" fill={S3} /><path d={`M${x + 20} 168 v34 M${x + 41} 168 v34 M${x + 62} 168 v34 M${x} 176 h82`} stroke={S1} strokeWidth="2.4" />
          <path d={`M${x + 8} 214 l4 -12 h14 l4 12 Z M${x + 54} 214 l4 -12 h14 l4 12 Z`} fill={WOOD} />
        </g>
      ))}
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${140 + i * 22} 168 v-24`} stroke={RUST} strokeWidth="2.4" />)}
      <path d="M134 152 H400" stroke={RUST} strokeWidth="2.4" />
      <g><path d="M62 214 L76 148 L90 214 M76 148 V214" stroke={YEL} strokeWidth="3" fill="none" /><rect x="66" y="136" width="20" height="13" rx="3" fill={YEL} /><path className="sc-glow" d="M86 142 H400" stroke="#ef4444" strokeWidth="1.4" /></g>
      <Worker x={114} bend={38} reach={4} s={1.35} />
    </>
  ) },
  "tm-kazik-borusu": { sky: "gun", ground: "saha", art: (
    <>
      <Hook x={286} y={86} />
      <path d="M286 90 L262 138 M286 90 L306 138" stroke="#e2e8f0" strokeWidth="2.4" />
      <rect x="118" y="126" width="196" height="56" fill={RUST} /><rect x="118" y="134" width="196" height="9" fill="#fff" opacity="0.18" />
      <ellipse cx="118" cy="154" rx="11" ry="28" fill="#7c2d12" /><ellipse cx="118" cy="154" rx="7" ry="21" fill="#1c0d05" />
      <path d="M302 132 h22 v18 h-10 v10 h10 v16 h-22 Z" fill={YEL} />
      <path d="M140 182 h38 l8 32 h-54 Z M252 182 h38 l8 32 h-54 Z" fill={S2} />
      <path d="M324 156 Q344 170 356 172" stroke="#fef3c7" strokeWidth="2.6" fill="none" />
      <Worker x={372} flip reach={2} bend={-12} s={1.6} />
      <Worker x={70} hat={YEL} />
    </>
  ) },
  "tm-kazik-basligi": { sky: "sabah", ground: "deniz", art: (
    <>
      <g className="sc-ship">
        <path d="M56 178 H352 L334 220 H78 Z" fill="#7f1d1d" /><path d="M56 178 H352 V186 H56 Z" fill={S4} />
        <path d="M74 178 V126 H132 V178 Z" fill="#e2e8f0" /><path d="M82 136 H124 V150 H82 Z" fill="#0c4a6e" /><path d="M100 126 V96" stroke={S3} strokeWidth="3" />
        <path d="M206 178 V146 H278 V178 Z" fill={S3} /><path d="M206 154 H278 M224 146 V178 M260 146 V178" stroke={S1} strokeWidth="2.4" />
        <Hook x={242} y={72} />
        <path d="M242 76 C214 96 268 108 240 124 C226 132 220 138 216 146 M242 76 C270 96 216 108 246 124 C258 132 264 138 268 146" fill="none" stroke="#e2e8f0" strokeWidth="2.6" />
        <Worker x={182} y={178} reach={4} bend={6} /><Worker x={312} y={178} hat={YEL} flip />
      </g>
    </>
  ) },
  "tm-kazik-platformu": { sky: "gun", ground: "deniz", art: (
    <>
      <Pile x={70} y={128} /><Pile x={330} y={128} /><Pile x={200} y={92} w={42} />
      <path d="M179 138 h42" stroke="#fde68a" strokeWidth="3" />
      <g>
        <rect x="118" y="164" width="164" height="9" fill={YEL} />
        <path d="M118 164 V132 M282 164 V132 M118 134 H176 M224 134 H282 M118 149 H176 M224 149 H282 M147 164 V134 M253 164 V134" stroke={YEL} strokeWidth="3" />
        <path d="M126 173 L179 200 M274 173 L221 200" stroke={S4} strokeWidth="4" />
        <rect x="174" y="158" width="52" height="20" fill={S3} /><g fill="#e2e8f0">{[181, 193, 207, 219].map((x) => <circle key={x} cx={x} cy="168" r="2.6" />)}</g>
      </g>
      <Hook x={200} y={44} />
      <path d="M200 48 L122 132 M200 48 L278 132" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="5 2" />
      <Worker x={150} y={164} s={1.25} reach={3} /><Worker x={252} y={164} s={1.25} hat={YEL} flip />
    </>
  ) },
  "tm-vinc-kancasi": { sky: "gun", ground: "rihtim", art: (
    <>
      <circle cx="334" cy="52" r="20" fill="#fde68a" opacity="0.9" />
      <path d="M20 214 V40 L140 24" fill="none" stroke={S2} strokeWidth="9" />
      <g transform="translate(200 118) scale(1.9)"><path d="M-3 -62 V-14 M3 -62 V-14" stroke={S4} strokeWidth="1" /><rect x="-10" y="-20" width="20" height="13" rx="3" fill={YEL} /><path d="M0 -7 v5 q8 1 6 9 q-3 6 -11 3" fill="none" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" /></g>
      <g className="sc-sway" fill="none" stroke="#cbd5e1" strokeWidth="3"><path d="M196 136 Q176 166 184 196" /><path d="M202 138 Q198 170 206 200" /><path d="M207 136 Q222 164 218 192" /></g>
      <path d="M210 134 L276 208" stroke="#f8fafc" strokeWidth="3.4" />
      <Beam x={250} y={200} w={120} />
      <Worker x={150} reach={8} s={1.8} /><Worker x={92} hat={YEL} s={1.4} />
    </>
  ) },
  "tm-on-montaj": { sky: "gun", ground: "saha", art: (
    <>
      <path d="M0 84 L400 44 V56 L0 96 Z" fill={S2} /><path d="M70 90 V214 M330 62 V214" stroke={S2} strokeWidth="8" />
      <Beam x={12} y={200} w={132} /><Beam x={34} y={186} w={104} r={-4} c="#92400e" />
      <Beam x={256} y={200} w={132} /><Beam x={270} y={184} w={112} r={3} c="#92400e" />
      <g transform="rotate(9 200 200)"><rect x="166" y="188" width="68" height="24" fill={RUST} /><rect x="166" y="188" width="68" height="5" fill="#fff" opacity="0.25" /><text x="200" y="206" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fef3c7">P-27</text></g>
      <Worker x={200} y={189} s={1.7} /><rect x="216" y="152" width="16" height="20" rx="2" fill="#f8fafc" transform="rotate(-12 224 162)" />
    </>
  ) },
  "tm-cekic-basligi": { sky: "gun", ground: "rihtim", art: (
    <>
      <path d="M0 196 H92 L80 214 H0 Z" fill="#7f1d1d" /><path d="M36 196 V66 L96 40" fill="none" stroke={S2} strokeWidth="7" />
      <path d="M176 214 V104 Q236 74 296 104 V214 Z" fill={S3} /><path d="M176 128 H296 M176 184 H296" stroke={S1} strokeWidth="4" /><path d="M192 104 V214" stroke="#fff" strokeOpacity="0.16" strokeWidth="9" />
      <g fill="#e2e8f0">{[190, 212, 234, 256, 280].flatMap((x) => [140, 196].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="4.6" />))}</g>
      <g transform="translate(296 188)"><rect x="-14" y="-2" width="46" height="18" rx="5" fill="#dc2626" /><rect x="-22" y="2" width="10" height="10" fill={S4} /><path d="M4 16 v10" stroke={S1} strokeWidth="6" /></g>
      <path d="M328 198 Q352 212 380 204" fill="none" stroke="#111827" strokeWidth="3" /><rect x="372" y="188" width="24" height="26" rx="3" fill="#0f766e" />
      <Worker x={344} flip bend={22} reach={3} s={1.5} /><Worker x={140} hat={YEL} />
    </>
  ) },
  "tm-donati-platformu": { sky: "sabah", ground: "deniz", art: (
    <>
      <path d="M0 160 H96 V250 H0 Z" fill="#57534e" /><path d="M0 160 H96" stroke="#a8a29e" strokeWidth="4" />
      <Pile x={190} y={186} /><Pile x={312} y={186} />
      <path d="M164 176 H338 V190 H164 Z" fill="#a8a29e" />
      <path d="M180 176 l4 -10 h16 l4 10 Z M302 176 l4 -10 h16 l4 10 Z" fill={WOOD} />
      <rect x="88" y="157" width="256" height="9" fill="#ca8a04" />
      <path d="M96 157 V122 M176 157 V122 M256 157 V122 M340 157 V122 M96 124 H340 M96 140 H340" stroke={YEL} strokeWidth="2.6" />
      <g stroke={RUST} strokeWidth="3">{Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${252 + i * 2} ${155 - i * 4} H${338 - i * 3}`} />)}</g><path d="M272 132 V157 M316 134 V157" stroke="#111" strokeWidth="1.6" />
      <Worker x={222} y={157} reach={4} bend={10} s={1.35} /><Worker x={56} y={160} hat={YEL} s={1.35} />
    </>
  ) },
  "tm-sogutma-odasi": { sky: "ic", ground: "ic", art: (
    <>
      <path d="M0 0 H400 V26 H0 Z" fill={S1} /><path d="M40 26 V214 M360 26 V214" stroke={S1} strokeWidth="14" />
      <path d="M150 26 Q150 128 262 146 H400" fill="none" stroke={S2} strokeWidth="44" /><path d="M150 26 Q150 128 262 146 H400" fill="none" stroke={S3} strokeWidth="3" strokeDasharray="12 9" />
      <path d="M244 124 q12 -14 28 -6 q14 -12 30 0 q16 -8 26 8 q12 16 -4 28 q-18 12 -36 4 q-24 10 -38 -6 q-14 -12 -6 -28 Z" fill="#78716c" stroke="#44403c" strokeWidth="2" /><path d="M258 134 l14 10 M292 126 l-6 18 M312 138 l10 8" stroke="#292524" strokeWidth="2" />
      <path d="M154 176 L252 140" stroke="#cbd5e1" strokeWidth="4.6" strokeLinecap="round" />
      <Worker x={182} reach={2} bend={6} s={1.8} />
      <g fill="#57534e"><path d="M236 214 l6 -9 10 3 4 6 Z M270 214 l4 -7 12 1 4 6 Z M312 214 l8 -10 10 10 Z" /></g>
      <path d="M96 26 V48" stroke={S4} strokeWidth="2" /><circle className="sc-glow" cx="96" cy="54" r="7" fill="#fde68a" />
    </>
  ) },
  "tm-kavsak-kulesi": { sky: "gece", ground: "ic", art: (
    <>
      <circle cx="348" cy="36" r="13" fill="#e2e8f0" />
      <g stroke={S2} strokeWidth="7" fill="none"><path d="M66 214 V10 M334 214 V60 M66 60 H334" /><path d="M66 60 L334 214 M334 60 L66 214" strokeWidth="2" opacity="0.6" /></g>
      <Lamp x={110} />
      <rect x="222" y="118" width="82" height="42" rx="8" fill="#0f766e" /><path d="M234 118 v42 M246 118 v42 M258 118 v42" stroke="#134e4a" strokeWidth="3" /><circle cx="318" cy="139" r="17" fill={S3} />
      <Beam x={210} y={162} w={130} h={16} c={S3} /><Beam x={212} y={184} w={122} h={15} c={RUST} r={-3} />
      <Worker x={190} reach={5} bend={12} s={1.55} /><Worker x={362} hat={YEL} flip reach={3} bend={-10} s={1.55} />
    </>
  ) },
  "tm-rulo-sasesi": { sky: "ic", ground: "ic", art: (
    <>
      <path d="M0 40 H400 M0 214 L60 40 M400 214 L340 40" stroke={S2} strokeWidth="6" /><path d="M0 112 H400" stroke={YEL} strokeWidth="3" opacity="0.55" />
      {[[168, -4], [222, 0], [262, 3]].map(([x, r]) => (
        <g key={x} transform={`rotate(${r} ${x} 214)`}>
          <path d={`M${x} 214 V110 M${x + 30} 214 V110 M${x - 8} 214 H${x + 38}`} stroke="#f59e0b" strokeWidth="6" />
          {[122, 150, 178].map((y) => <rect key={y} x={x - 2} y={y} width="34" height="12" rx="6" fill={S4} />)}
        </g>
      ))}
      <Worker x={132} reach={6} bend={-10} s={1.6} /><Worker x={104} hat={YEL} reach={3} bend={-10} s={1.6} />
      <path d={Array.from({ length: 26 }, (_, i) => `M${i * 16} 218 l6 12`).join(" ")} stroke={S3} strokeWidth="1.6" />
    </>
  ) },
  "tm-bakim-santiyesi": { sky: "gun", ground: "saha", art: (
    <>
      <Container x={14} y={186} c="#1d4ed8" /><Container x={84} y={186} c="#475569" /><Container x={48} y={158} c="#15803d" />
      <path d="M214 214 l12 -30 h10 l12 30 M328 214 l12 -30 h10 l12 30" stroke={S2} strokeWidth="6" fill="none" />
      <g><rect x="200" y="152" width="176" height="32" fill={RUST} /><rect x="200" y="152" width="176" height="7" fill="#d97706" /><rect x="200" y="177" width="176" height="7" fill="#7c2d12" /></g>
      <g className="sc-spin"><circle cx="256" cy="146" r="17" fill="#cbd5e1" /><circle cx="256" cy="146" r="5" fill={S1} /><path d="M256 129 v8 M256 155 v8" stroke={S3} strokeWidth="2" /></g>
      <rect x="216" y="136" width="40" height="13" rx="6" fill="#0f766e" />
      <g className="sc-flow-fast" stroke="#fde047" strokeWidth="2.4" strokeDasharray="6 11"><path d="M270 156 L340 208 M272 152 L356 186 M266 160 L312 212" /></g>
      <Worker x={186} reach={4} bend={12} s={1.7} />
    </>
  ) },
  "tm-hurda-sahasi": { sky: "aksam", ground: "saha", art: (
    <>
      <path d="M0 214 V120 H40 V84 H92 V120 H128 V214 Z" fill={S1} /><rect x="52" y="44" width="12" height="42" fill={S1} /><circle className="sc-smoke" cx="58" cy="34" r="10" fill="#94a3b8" opacity="0.35" />
      <path d="M296 214 l14 -26 22 6 14 -18 26 12 28 26 Z" fill="#57534e" /><path d="M312 200 l20 -4 M340 190 l22 8" stroke={RUST} strokeWidth="4" />
      <path d="M176 214 L168 160 L214 138 L286 148 L298 214 Z" fill={S3} /><path d="M168 160 L214 138 L286 148 L240 166 Z" fill={S4} />
      <path d="M238 166 L242 206" stroke="#fb923c" strokeWidth="4" /><circle className="sc-glow" cx="242" cy="200" r="8" fill="#fde68a" />
      <g className="sc-flow-fast" stroke="#fdba74" strokeWidth="2" strokeDasharray="4 9"><path d="M242 204 L214 214 M242 204 L266 214 M242 204 L230 218" /></g>
      <Worker x={150} reach={9} bend={16} s={1.7} hat={YEL} /><path d="M178 176 L232 198" stroke="#cbd5e1" strokeWidth="3" />
      <rect x="92" y="180" width="10" height="34" rx="4" fill="#2563eb" /><rect x="105" y="180" width="10" height="34" rx="4" fill="#b91c1c" />
    </>
  ) },
  "tm-kok-gazi-flans-butunlugu": { sky: "ic", ground: "ic", art: (
    <>
      <path d="M0 214 V70 H84 V214 Z M316 214 V70 H400 V214 Z" fill={S1} /><g className="sc-glow" fill="#f97316"><rect x="22" y="150" width="40" height="30" rx="4" /><rect x="338" y="150" width="40" height="30" rx="4" /></g>
      <path d="M0 116 H400" stroke="#ca8a04" strokeWidth="30" /><path d="M0 108 H400" stroke="#fff" strokeOpacity="0.25" strokeWidth="4" />
      <rect x="190" y="94" width="9" height="44" fill={S4} /><rect x="203" y="94" width="9" height="44" fill={S4} /><g fill={S1}>{[100, 111, 122, 132].map((y) => <circle key={y} cx="201" cy={y} r="2.4" />)}</g>
      <path d="M262 101 V78" stroke={S4} strokeWidth="4" /><circle cx="262" cy="64" r="17" fill="#f8fafc" stroke={S2} strokeWidth="3" /><path className="sc-sway" d="M262 64 l8 -10" stroke="#dc2626" strokeWidth="2.6" />
      <Worker x={150} /><Worker x={118} hat={YEL} /><Worker x={272} flip />
    </>
  ) },
  "tm-zemin-saci-cokmesi": { sky: "ic", ground: "ic", art: (
    <>
      <path d="M20 214 V40 Q66 16 112 40 V214 Z M288 214 V40 Q334 16 380 40 V214 Z" fill={S2} /><path d="M20 80 H112 M20 150 H112 M288 80 H380 M288 150 H380" stroke={S3} strokeWidth="3" />
      <rect x="112" y="126" width="176" height="8" fill={S4} /><path d="M184 134 q16 8 34 0" fill="none" stroke={RUST} strokeWidth="5" /><path d="M118 126 V94 M282 126 V94 M112 96 H150 M250 96 H288" stroke={YEL} strokeWidth="3" />
      <path d="M130 134 V214 M270 134 V214" stroke={S2} strokeWidth="6" />
      <Worker x={168} y={126} s={1.35} reach={3} /><rect x="178" y="80" width="40" height="13" rx="4" fill="#e7e5e4" /><Worker x={232} y={126} s={1.35} hat={YEL} flip />
      <Worker x={200} y={214} s={1.1} />
    </>
  ) },
};

export function hasIncidentScene(slug: string | undefined): slug is string {
  return Boolean(slug && Object.hasOwn(SCENES, slug));
}

export default function IncidentScene({ slug, className = "" }: { slug: string; className?: string }) {
  const scene = SCENES[slug];
  if (!scene) return null;
  const [top, bottom] = SKY[scene.sky];
  const id = `tm-sky-${slug}`;
  return (
    <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMax slice" className={`h-full w-full ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={top} />
          <stop offset="100%" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="400" height="250" fill={`url(#${id})`} />
      {scene.ground !== "ic" && (
        <path d="M0 214 V176 H30 V160 H52 V178 H96 V140 H104 V178 H170 V166 H212 V178 H262 V150 H270 V178 H330 V164 H372 V178 H400 V214 Z" fill="#000" opacity="0.18" />
      )}
      {scene.ground === "deniz" ? <rect y="206" width="400" height="44" fill="#0c4a6e" /> : <rect y="214" width="400" height="36" fill={scene.ground === "ic" ? "#0c0f14" : "#292e36"} />}
      {scene.ground === "rihtim" && (
        <>
          <rect y="214" width="400" height="5" fill="#a8a29e" />
          <rect y="238" width="400" height="12" fill="#0c4a6e" />
        </>
      )}
      {scene.art}
      {scene.ground === "deniz" && (
        <g className="sc-wave" fill="none" stroke="#7dd3fc" strokeOpacity="0.55" strokeWidth="2">
          <path d={`M-40 220 ${"q10 -5 20 0 t20 0 ".repeat(13)}`} />
          <path d={`M-30 236 ${"q10 -5 20 0 t20 0 ".repeat(13)}`} />
        </g>
      )}
    </svg>
  );
}
