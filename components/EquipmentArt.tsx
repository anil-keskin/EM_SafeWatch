import type { ReactNode } from "react";
import EquipmentGlyph from "@/components/EquipmentGlyph";
import { PIECES, SUITS, type Tone } from "@/components/WorkerAvatar";

/**
 * Kart görseli. Karakterin üzerinde çizilen parçanın aynısı kartta da görünür;
 * böylece oyuncu üç bareti ya da dört eldiveni adını okumadan ayırt eder.
 * Karakterde çizilmeyen kalemlerin (alan tedbiri, doküman) kendi çizimi vardır.
 */

const HEAD_ITEMS: Record<string, string> = {
  baret_en397: "44 8 112 84",
  baret_jugular: "44 8 112 84",
  baret_en14052: "44 8 112 84",
  gozluk_en166: "58 26 84 63",
  gozluk_ir: "58 26 84 63",
  yuz_siperi: "50 22 100 75",
  kaynak_maskesi: "50 22 100 75",
  toz_maskesi_ffp3: "58 32 84 63",
  yarim_yuz_maske: "58 32 84 63",
  kulak_tikaci: "58 26 84 63",
  kulaklik_en352: "44 14 112 84",
};

const BODY_ITEMS: Record<string, string> = {
  standart_is_kiyafeti: "-10 84 220 165",
  fr_kiyafet: "-10 84 220 165",
  aluminize_giysi: "-30 4 260 195",
  antistatik_ex_kiyafet: "-10 84 220 165",
  kaynakci_onlugu: "0 90 200 150",
  reflektorlu_yelek: "10 84 180 135",
  kursun_onluk: "0 92 200 150",
  can_yelegi: "20 74 160 120",
  tam_vucut_kemeri: "20 86 184 138",
  temiz_hava_solunum: "20 26 196 147",
};

const LOOSE_ITEMS: Record<string, string> = {
  kacis_maskesi_co: "104 175 36 27",
  soklu_lanyard: "40 92 180 135",
  cift_kancali_lanyard: "40 92 180 135",
  gaz_dedektoru_co: "104 101 40 30",
  gaz_dedektoru_4li: "102 98 44 33",
  dozimetre: "57 102 38 28",
  telsiz_atex: "46 86 54 41",
};

const Head = () => (
  <g fill="#cbd5e1">
    <rect x="91" y="72" width="18" height="24" />
    <circle cx="100" cy="54" r="24" />
  </g>
);

const Torso = ({ body = "#dbe2ea" }: { body?: string }) => (
  <>
    <line x1="64" y1="100" x2="40" y2="188" stroke={body} strokeWidth="18" strokeLinecap="round" />
    <line x1="136" y1="100" x2="160" y2="188" stroke={body} strokeWidth="18" strokeLinecap="round" />
    <path d="M60 96 Q100 82 140 96 L136 204 L64 204 Z" fill={body} />
  </>
);

function Glove({ fill, dark, long, children }: { fill: string; dark: string; long?: boolean; children?: ReactNode }) {
  return (
    <g transform={long ? "translate(0 -3)" : "translate(0 3)"} stroke={dark} strokeWidth="1.4" strokeLinejoin="round">
      <rect x="25" y="28" width="9" height="24" rx="4.5" fill={fill} transform="rotate(-32 30 48)" />
      <rect x="35" y="12" width="8" height="30" rx="4" fill={fill} />
      <rect x="43.5" y="6" width="8" height="36" rx="4" fill={fill} />
      <rect x="52" y="8" width="8" height="34" rx="4" fill={fill} />
      <rect x="60.5" y="15" width="7.5" height="28" rx="3.7" fill={fill} />
      <path d="M35 32 H68 V48 Q66 55 62 56 H41 Q35 53 35 46 Z" fill={fill} />
      <path d={long ? "M39 54 H64 L68 74 H35 Z" : "M39 54 H64 L65 64 H38 Z"} fill={dark} />
      {children}
    </g>
  );
}

const Paper = ({ band, children }: { band: string; children: ReactNode }) => (
  <g>
    <rect x="28" y="7" width="42" height="60" rx="4" fill="#94a3b8" />
    <rect x="31" y="11" width="36" height="53" rx="2" fill="#fff" />
    <rect x="41" y="4" width="16" height="8" rx="2.5" fill="#475569" />
    <rect x="31" y="15" width="36" height="8" fill={band} />
    {children}
  </g>
);

const Lines = ({ y, n = 3 }: { y: number; n?: number }) => (
  <g stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round">
    {Array.from({ length: n }).map((_, i) => (
      <line key={i} x1="43" x2={i % 2 ? 58 : 63} y1={y + i * 9} y2={y + i * 9} />
    ))}
  </g>
);

const Ticks = ({ y, n = 3 }: { y: number; n?: number }) => (
  <g stroke="#16a34a" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
    {Array.from({ length: n }).map((_, i) => (
      <path key={i} d={`M35 ${y + i * 9} l2 2.2 l3.6 -4.6`} />
    ))}
  </g>
);

const Person = ({ x, hat = "#fff", vest = "#f97316", y = 0 }: { x: number; hat?: string; vest?: string; y?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle cx="0" cy="24" r="6" fill="#e8cdb5" />
    <path d="M-7.5 23 Q-7 14 0 14 Q7 14 7.5 23 Z" fill={hat} stroke="#94a3b8" strokeWidth="0.8" />
    <path d="M-9 34 Q0 28 9 34 L8 50 H-8 Z" fill={vest} />
    <rect x="-8" y="41" width="16" height="2.6" fill="#fef9c3" />
    <rect x="-7" y="50" width="6" height="15" rx="2" fill="#334155" />
    <rect x="1" y="50" width="6" height="15" rx="2" fill="#334155" />
  </g>
);

const Trefoil = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 10})`} fill="#111827">
    <circle r="2" />
    {[0, 120, 240].map((a) => (
      <path key={a} d="M-1.7 -3 L-4.6 -8.6 A9.8 9.8 0 0 1 4.6 -8.6 L1.7 -3 A3.4 3.4 0 0 0 -1.7 -3 Z" transform={`rotate(${a})`} />
    ))}
  </g>
);

/** 96x72 tuvalde kendi çizimi olan kalemler. */
const OWN: Record<string, ReactNode> = {
  eldiven_mekanik: (
    <Glove fill="#9ca3af" dark="#4b5563">
      <g fill="#374151" stroke="none">
        {[36.5, 45, 53.5, 61.5].map((x) => <rect key={x} x={x} y="31" width="5" height="6" rx="2" />)}
      </g>
    </Glove>
  ),
  eldiven_isi: (
    <Glove fill="#e5e7eb" dark="#94a3b8" long>
      <path d="M51 34 Q58 41 54 47 Q51 51 47 47 Q44 43 48 40 Q50 38 51 34 Z" fill="#f97316" stroke="none" />
    </Glove>
  ),
  eldiven_kaynak: (
    <Glove fill="#c2660c" dark="#7c3a06" long>
      <path d="M38 36 H65 M39 46 H64" stroke="#fde68a" strokeWidth="1.3" strokeDasharray="3 2.2" fill="none" />
    </Glove>
  ),
  eldiven_kimyasal: (
    <Glove fill="#22c55e" dark="#15803d" long>
      <path d="M51 33 Q58 42 51 48 Q44 42 51 33 Z" fill="#fff" stroke="none" opacity="0.92" />
      <path d="M46 10 V24" stroke="#bbf7d0" strokeWidth="2" />
    </Glove>
  ),
  ayakkabi_s3: (
    <g>
      <path d="M26 18 H50 L52 34 Q66 37 73 45 Q77 50 76 57 H24 Z" fill="#374151" />
      <path d="M62 38.5 Q75 44 76 57 H58 Q56 46 62 38.5 Z" fill="#94a3b8" />
      <path d="M44 24 L52 26 M44 30 L54 32 M47 36 L58 37" stroke="#facc15" strokeWidth="2" strokeLinecap="round" />
      <rect x="22" y="57" width="56" height="6" rx="2" fill="#facc15" />
    </g>
  ),
  cizme_isi_hi3: (
    <g>
      <path d="M28 5 H53 L54 36 Q67 38 74 46 Q78 51 77 58 H26 Z" fill="#1f2937" />
      <rect x="28" y="11" width="25" height="5" fill="#e1251b" />
      <path d="M42 22 Q49 29 45 35 Q42 39 38 35 Q35 31 39 28 Q41 26 42 22 Z" fill="#f97316" />
      <rect x="24" y="58" width="55" height="7" rx="2" fill="#4b5563" />
    </g>
  ),
  ex_el_feneri: (
    <g>
      <path d="M58 24 L94 8 V62 L58 46 Z" fill="#fde047" opacity="0.45" />
      <rect x="12" y="29" width="34" height="13" rx="3" fill="#f59e0b" stroke="#78350f" />
      <path d="M46 27 L58 22 V48 L46 44 Z" fill="#1f2937" />
      <circle cx="26" cy="35.5" r="3" fill="#78350f" />
    </g>
  ),
  yatay_yasam_hatti: (
    <g>
      <rect x="8" y="14" width="6" height="50" fill="#64748b" />
      <rect x="82" y="14" width="6" height="50" fill="#64748b" />
      <path d="M12 20 Q48 26 84 20" stroke="#f59e0b" strokeWidth="3.5" fill="none" />
      <path d="M48 24 V34" stroke="#1d4ed8" strokeWidth="3" />
      <circle cx="48" cy="23" r="3.5" fill="none" stroke="#475569" strokeWidth="2.2" />
      <g transform="translate(0 6) scale(1 0.86)"><Person x={48} y={8} /></g>
      <rect x="4" y="66" width="88" height="4" fill="#94a3b8" />
    </g>
  ),
  kaynak_perdesi: (
    <g>
      <path d="M16 12 H80 M18 10 V64 M78 10 V64 M12 65 H24 M72 65 H84" stroke="#475569" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M21 14 H75 V56 Q70 60 66 56 Q61 60 57 56 Q52 60 48 56 Q43 60 39 56 Q34 60 30 56 Q25 60 21 56 Z" fill="#f97316" opacity="0.8" />
      <path d="M30 16 V55 M39 16 V55 M48 16 V55 M57 16 V55 M66 16 V55" stroke="#9a3412" strokeWidth="1.2" opacity="0.5" />
      <path d="M48 26 l2.4 6.6 6.6 2.4 -6.6 2.4 -2.4 6.6 -2.4 -6.6 -6.6 -2.4 6.6 -2.4 Z" fill="#fef9c3" />
    </g>
  ),
  alan_bariyeri: (
    <g>
      <path d="M20 40 V66 M76 40 V66" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
      <rect x="10" y="38" width="76" height="12" rx="2" fill="#fff" stroke="#b91c1c" />
      <path d="M12 50 L22 38 H33 L23 50 Z M36 50 L46 38 H57 L47 50 Z M60 50 L70 38 H81 L71 50 Z" fill="#e1251b" />
      <path d="M48 6 L64 33 H32 Z" fill="#facc15" stroke="#111827" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M48 15 V24" stroke="#111827" strokeWidth="3" strokeLinecap="round" />
      <circle cx="48" cy="28.4" r="1.8" fill="#111827" />
    </g>
  ),
  yangin_sondurucu: (
    <g>
      <rect x="24" y="22" width="22" height="44" rx="7" fill="#e1251b" />
      <rect x="28" y="36" width="14" height="13" rx="1.5" fill="#fff" />
      <path d="M31 22 V15 H39 V22 M28 13 L44 9" stroke="#1f2937" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <path d="M39 16 Q56 16 53 34 L51 44" stroke="#1f2937" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Person x={73} />
      <path d="M35 38.5 Q39 42.5 36.6 45.6 Q35 47.4 33 45.4 Q31.6 43.4 33.6 42 Q34.8 40.8 35 38.5 Z" fill="#f97316" />
    </g>
  ),
  kacis_guzergahi: (
    <g>
      <rect x="8" y="14" width="80" height="44" rx="4" fill="#16a34a" />
      <g stroke="#fff" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M33 29 L27 40 L34 45 L32 53 M27 40 L22 47 L15 47 M22 31 L31 28 L38 35" />
      </g>
      <circle cx="35" cy="21.5" r="4" fill="#fff" />
      <path d="M50 36 H74 M65 26 L76 36 L65 46" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  ruzgar_yonu: (
    <g>
      <path d="M22 8 V67 M13 67 H31" stroke="#475569" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M22 11 L72 19 V29 L22 33 Z" fill="#fff" stroke="#c2410c" />
      <path d="M22 11 L33 12.8 V32.1 L22 33 Z M44 14.5 L55 16.3 V30.4 L44 31.2 Z M64 17.7 L72 19 V29 L64 29.6 Z" fill="#f97316" />
      <path d="M40 46 H76 M69 40 L77 46 L69 52 M46 58 H68" stroke="#38bdf8" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  toplu_koruma: (
    <g>
      <path d="M10 20 H86 M10 35 H86 M14 16 V54 M38 16 V54 M62 16 V54 M83 16 V54" stroke="#eab308" strokeWidth="4.2" strokeLinecap="round" />
      <rect x="9" y="46" width="78" height="8" fill="#ca8a04" />
      <rect x="5" y="54" width="86" height="6" fill="#64748b" />
      <path d="M14 60 V70 M83 60 V70" stroke="#94a3b8" strokeWidth="4" />
    </g>
  ),
  gozetmen: (
    <g>
      <Person x={32} vest="#84cc16" />
      <path d="M52 34 Q66 20 84 34 Q68 48 52 34 Z" fill="#fff" stroke="#1d4ed8" strokeWidth="2.6" />
      <circle cx="68" cy="34" r="6" fill="#1d4ed8" />
      <circle cx="68" cy="34" r="2.4" fill="#fff" />
      <path d="M56 56 H82" stroke="#93c5fd" strokeWidth="3" strokeDasharray="4 5" strokeLinecap="round" />
    </g>
  ),
  guvenli_mesafe: (
    <g>
      <Person x={17} />
      <path d="M76 24 L92 53 H60 Z" fill="#facc15" stroke="#111827" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M76 34 V43" stroke="#111827" strokeWidth="3" strokeLinecap="round" />
      <circle cx="76" cy="48" r="1.7" fill="#111827" />
      <path d="M32 40 H56 M37 35 L31 40 L37 45 M51 35 L57 40 L51 45" stroke="#e1251b" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  is_izni: (
    <Paper band="#e1251b">
      <Ticks y={32} />
      <Lines y={31} />
      <circle cx="68" cy="56" r="10" fill="#16a34a" stroke="#fff" strokeWidth="2" />
      <path d="M63.5 56 l3.2 3.4 l5.8 -7" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Paper>
  ),
  gaz_olcum_formu: (
    <Paper band="#0f766e">
      <g fontSize="7" fontWeight="700" fill="#334155" fontFamily="system-ui, sans-serif">
        <text x="34" y="34">CO</text><text x="34" y="45">O₂</text><text x="34" y="56">LEL</text>
      </g>
      <g strokeWidth="4.4" strokeLinecap="round">
        <path d="M52 31.5 H55" stroke="#16a34a" /><path d="M52 42.5 H63" stroke="#0ea5e9" /><path d="M52 53.5 H54" stroke="#16a34a" />
      </g>
    </Paper>
  ),
  iskele_kontrol_karti: (
    <g>
      <path d="M10 8 V66 M44 8 V66 M10 22 H44 M10 46 H44 M10 46 L44 22" stroke="#64748b" strokeWidth="3.6" strokeLinecap="round" />
      <rect x="7" y="19" width="40" height="5" fill="#ca8a04" />
      <path d="M56 16 H82 L86 22 V62 H52 V22 Z" fill="#16a34a" />
      <circle cx="69" cy="22" r="2.6" fill="#fff" />
      <path d="M60 42 l6 6.5 l11 -13" stroke="#fff" strokeWidth="4.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  radyografi_calisma_formu: (
    <Paper band="#facc15">
      <circle cx="49" cy="37" r="10" fill="#fde047" />
      <Trefoil x={49} y={37} r={9} />
      <path d="M36 53 H62 M36 59 H54" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
    </Paper>
  ),
  toolbox: (
    <g>
      <Person x={22} hat="#facc15" y={2} />
      <Person x={74} hat="#3b82f6" vest="#84cc16" y={2} />
      <Person x={48} y={5} />
      <path d="M36 2 H60 Q63 2 63 5 V11 Q63 14 60 14 H51 L48 18 L45 14 H36 Q33 14 33 11 V5 Q33 2 36 2 Z" fill="#fff" stroke="#e1251b" strokeWidth="1.6" />
      <path d="M39 8 H57" stroke="#e1251b" strokeWidth="2.4" strokeDasharray="4 3" strokeLinecap="round" />
    </g>
  ),
};

/** Kartta gösterilebilen bütün kodlar (test, eksik çizimi buradan yakalar). */
export function hasEquipmentArt(code: string): boolean {
  return code in OWN || (code in PIECES && (code in HEAD_ITEMS || code in BODY_ITEMS || code in LOOSE_ITEMS));
}

export default function EquipmentArt({
  code,
  categoryId,
  tone = "self",
}: {
  code: string;
  categoryId: string;
  tone?: Tone;
}) {
  if (!hasEquipmentArt(code)) {
    return <EquipmentGlyph code={code} categoryId={categoryId} size="md" />;
  }
  const own = OWN[code];
  const viewBox = own ? "0 0 96 72" : HEAD_ITEMS[code] ?? BODY_ITEMS[code] ?? LOOSE_ITEMS[code];
  return (
    <svg viewBox={viewBox} className="h-full w-full" aria-hidden="true" focusable="false">
      {own ?? (
        <>
          {(code in HEAD_ITEMS || code === "temiz_hava_solunum" || code === "aluminize_giysi") && <Head />}
          {code in BODY_ITEMS && <Torso body={code === "aluminize_giysi" ? "#94a3b8" : SUITS[code]?.body} />}
          {PIECES[code].draw(tone)}
        </>
      )}
    </svg>
  );
}
