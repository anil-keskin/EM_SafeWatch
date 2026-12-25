/**
 * Ana sayfadaki İSG uzmanı karikatürü: kırmızı baret, iş elbisesi, kavuşmuş kollar.
 * Elle çizilmiş SVG'dir; kaynak fotoğraf projede yoktur ve isim yazılmaz.
 * Kendi alanı 260 × 580 birimdir, ayaklar y = 575 çizgisindedir.
 */
export default function SafetyExpert() {
  const skin = "#e0a47c";
  const shade = "#c98a62";
  const hair = "#2a1f1b";
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* Bacaklar ve botlar */}
      <path d="M72 372 L78 548 H122 L130 420 L138 548 H182 L188 372 Z" fill="#24324d" />
      <path d="M130 420 V392 M84 470 H121 M139 470 H176" stroke="#1a253b" strokeWidth="4" fill="none" />
      <path d="M79 494 H122 M138 494 H181" stroke="#e5e7eb" strokeWidth="9" strokeLinecap="butt" />
      <path d="M76 542 H124 V575 H58 Q58 556 76 552 Z M184 542 H136 V575 H202 Q202 556 184 552 Z" fill="#3b2a20" />
      <path d="M58 572 H124 M136 572 H202" stroke="#17110d" strokeWidth="7" />

      {/* Gövde: lacivert iş ceketi, turuncu yelek */}
      <path d="M98 214 Q50 222 36 252 Q24 290 26 338 L64 352 L66 384 H194 L196 352 L234 338 Q236 290 224 252 Q210 222 162 214 Z" fill="#2f4266" />
      <path d="M92 216 Q74 222 68 232 Q74 300 66 386 H194 Q186 300 192 232 Q186 222 168 216 L130 262 Z" fill="#f4711f" />
      <path d="M130 262 V386" stroke="#b9480c" strokeWidth="3" />
      <path d="M67 362 H193" stroke="#f3f4d0" strokeWidth="13" strokeLinecap="butt" />
      <path d="M84 222 L88 300 M176 222 L172 300" stroke="#f3f4d0" strokeWidth="11" strokeLinecap="butt" />

      {/* Boyun ve yaka */}
      <path d="M98 176 H162 V218 Q130 246 98 218 Z" fill={shade} />
      <path d="M100 206 L130 246 L112 262 L88 218 Z M160 206 L130 246 L148 262 L172 218 Z" fill="#3b5280" stroke="#22304c" strokeWidth="2.5" />

      {/* Kavuşmuş kollar */}
      <path d="M38 262 Q22 306 32 334 Q38 350 62 346 L168 322" fill="none" stroke="#22304c" strokeWidth="42" />
      <path d="M38 262 Q22 306 32 334 Q38 350 62 346 L168 322" fill="none" stroke="#2f4266" strokeWidth="37" />
      <path d="M164 306 Q190 294 206 300 Q214 306 206 314 Q200 330 176 338 Q168 338 164 334 Z" fill={skin} stroke={shade} strokeWidth="2.5" />
      <path d="M222 262 Q238 306 228 334 Q222 350 198 346 L94 316" fill="none" stroke="#22304c" strokeWidth="42" />
      <path d="M222 262 Q238 306 228 334 Q222 350 198 346 L94 316" fill="none" stroke="#38507c" strokeWidth="37" />
      <path d="M90 298 Q66 284 52 290 Q42 294 46 302 Q40 306 45 313 Q42 320 50 324 Q54 332 82 334 Z" fill={skin} stroke={shade} strokeWidth="2.5" />
      <path d="M47 302 L68 306 M46 313 L67 317 M52 324 L70 326" stroke={shade} strokeWidth="2.5" />
      <path d="M99 298 L91 334" stroke="#22304c" strokeWidth="5" />
      <path d="M214 322 L200 364" stroke="#f3f4d0" strokeWidth="10" strokeLinecap="butt" />

      {/* Kulaklar */}
      <path d="M66 112 Q52 106 54 126 Q56 146 70 148 Z M194 112 Q208 106 206 126 Q204 146 190 148 Z" fill={skin} stroke={shade} strokeWidth="2.5" />

      {/* Yüz: geniş alın, dolgun çene */}
      <path d="M66 74 Q63 128 69 160 Q77 196 106 211 Q130 219 154 211 Q183 196 191 160 Q197 128 194 74 Z" fill={skin} />
      <path d="M66 74 H76 Q78 98 72 122 L67 122 Q64 96 66 74 Z M194 74 H184 Q182 98 188 122 L193 122 Q196 96 194 74 Z" fill={hair} />
      {/* Kirli sakal gölgesi */}
      <path d="M66 122 Q65 150 71 166 Q80 197 106 211 Q130 219 154 211 Q180 197 189 166 Q195 150 194 122 Q188 146 174 160 Q160 168 130 160 Q100 168 86 160 Q72 146 66 122 Z" fill="#5a4034" opacity="0.4" />

      {/* Gözler */}
      <path d="M84 118 Q99 107 115 119 Q100 128 84 118 Z M145 119 Q161 107 176 118 Q160 128 145 119 Z" fill="#fff" />
      <circle cx="100" cy="117.5" r="6.6" fill="#4a2a18" /><circle cx="160" cy="117.5" r="6.6" fill="#4a2a18" />
      <circle cx="102" cy="115" r="2" fill="#fff" /><circle cx="162" cy="115" r="2" fill="#fff" />
      <path d="M83 118 Q99 105 116 119 M144 119 Q161 105 177 118" fill="none" stroke="#2a1a14" strokeWidth="3.4" />
      <path d="M88 129 Q100 134 112 129 M148 129 Q160 134 172 129" fill="none" stroke={shade} strokeWidth="2.6" />
      {/* Kalın kaşlar */}
      <path d="M78 105 Q92 91 117 101 L116 108 Q94 101 78 105 Z M182 105 Q168 91 143 101 L144 108 Q166 101 182 105 Z" fill={hair} />

      {/* Burun */}
      <path d="M122 110 Q120 132 114 142 Q112 151 122 150 Q130 155 138 150 Q148 151 146 142 Q140 132 138 110" fill="#d6966d" />
      <path d="M114 142 Q111 151 121 150 Q130 155 139 150 Q149 151 146 142" fill="none" stroke="#a9694a" strokeWidth="2.8" />

      {/* Bıyık, ağız, kırlaşmış keçi sakalı */}
      <path d="M130 158 Q108 154 95 173 Q93 180 101 178 Q115 170 130 170 Q145 170 159 178 Q167 180 165 173 Q152 154 130 158 Z" fill={hair} />
      <path d="M108 177 Q130 172 152 176 Q134 185 108 177 Z" fill="#b8644f" />
      <path d="M106 176 Q132 181 154 174" fill="none" stroke="#7a3a2c" strokeWidth="2.4" />
      <path d="M121 186 H139 L135 193 H125 Z" fill={hair} />
      <path d="M98 188 Q104 197 118 197 Q130 194 142 197 Q156 197 162 188 Q163 207 150 215 Q130 224 110 215 Q97 207 98 188 Z" fill="#4a3d38" />
      <path d="M113 203 L115 211 M119 207 L121 217 M126 202 L127 210 M131 208 V218 M136 202 L135 211 M142 206 L140 216 M148 202 L146 210 M106 200 L109 208" stroke="#a39a94" strokeWidth="1.6" />
      <path d="M108 166 L105 170 M152 166 L155 170 M118 162 L117 166 M142 162 L143 166" stroke="#7d716a" strokeWidth="1.5" />

      {/* Kırmızı baret */}
      <path d="M60 76 Q58 8 130 6 Q202 8 200 76 Z" fill="#dc2318" />
      <path d="M112 8 Q130 2 148 8 L152 74 H108 Z" fill="#f04436" />
      <path d="M78 58 Q80 26 100 17" fill="none" stroke="#ff8d82" strokeWidth="6" />
      <path d="M50 78 Q130 56 210 78 Q212 90 200 89 Q130 72 60 89 Q48 90 50 78 Z" fill="#b3170e" />
      <rect x="112" y="34" width="36" height="22" rx="5" fill="#fff" />
      <path d="M130 38 V52 M123 45 H137" stroke="#15803d" strokeWidth="5.5" strokeLinecap="butt" />
    </g>
  );
}
