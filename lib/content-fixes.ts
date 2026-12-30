/**
 * İçerik düzeltmeleri.
 *
 * Senaryolar koddan, kopyadan ya da veritabanından gelebilir. Buradaki
 * kurallar üçüne de aynı şekilde uygulanır; böylece veritabanındaki eski bir
 * kayıt düzeltilmiş içeriği geri bozamaz.
 */

import type { Actor, Scenario } from "@/lib/types";

/** Sahada herkesin kullandığı baret: çene bağlı model. */
export const SITE_HELMET = "baret_jugular";
const PLAIN_HELMET = "baret_en397";

/** Çene bağsız baret yazan her listeyi saha standardına çevirir. */
function siteHelmet(codes: string[] = []): string[] {
  return [...new Set(codes.map((c) => (c === PLAIN_HELMET ? SITE_HELMET : c)))];
}

interface Fix {
  /** Kendi donanım listesine eklenen / çıkarılan kodlar. */
  addSelf?: string[];
  dropSelf?: string[];
  /** Yüklenicinin beklenen, mevcut ve eksik listelerinden çıkarılan kodlar. */
  dropContractor?: string[];
  /** Açıklama metninde [eski, yeni] değişimi. */
  text?: [string, string][];
}

const FIXES: Record<string, Fix> = {
  // Aynı anda iki ayakkabı istenemez; sıcak zemin için HI3 bot yeterlidir.
  "hd-tav-firini": { dropSelf: ["ayakkabi_s3"], dropContractor: ["ayakkabi_s3"] },
  // Antistatik kıyafet elektrik arkına karşı koruma değildir; açıklamada da yoktu.
  "en-salt-sahasi": { dropContractor: ["antistatik_ex_kiyafet"] },
  // 15 m uzakta soğuk montaj yapan kişi iki eldiven birden takmaz.
  "ch-dokum-platformu": { dropContractor: ["eldiven_isi"] },
  "lm-gemi-bosaltma": {
    addSelf: ["standart_is_kiyafeti"],
    text: [["donanımınız için baret, gözlük,", "donanımınız için iş kıyafeti, baret, gözlük,"]],
  },
  "lm-stok-sahasi-trafik": {
    addSelf: ["standart_is_kiyafeti"],
    text: [
      ["donanımınız için baret, gözlük,", "donanımınız için iş kıyafeti, baret, gözlük,"],
      ["FFP3 toz maskesi ve iş ayakkabısı uygundur", "FFP3 toz maskesi, kulak koruyucu ve iş ayakkabısı uygundur"],
    ],
  },
  "ka-tank-girisi": {
    addSelf: ["standart_is_kiyafeti"],
    text: [[
      "Tank içinde oksijen yetersizliği ihtimali nedeniyle acil kaçış maskesi değil, temiz hava beslemeli cihaz gerekir;",
      "Tankın içine giren yüklenici için acil kaçış maskesi yetmez; oksijen yetersizliği ihtimali nedeniyle temiz hava beslemeli cihaz gerekir. Siz tanka girmediğiniz için dışarıda acil kaçış maskesi ve dört gazlı dedektör taşırsınız;",
    ]],
  },
  "yf-tapa-makinesi": {
    text: [[
      "Acil kaçış maskesi bu düşük CO ortamında zorunlu değildir ama dedektör taşımak yine de doğrudur.",
      "Döküm arasında CO düşük görünse de birikebilir; bu yüzden dedektörün yanında acil kaçış maskesi de taşınır.",
    ]],
  },
  "yf-cruf-granulasyon": {
    text: [["kişisel gaz dedektörü de taşınmalıdır", "kişisel gaz dedektörü ve acil kaçış maskesi de taşınmalıdır"]],
  },
  "hd-hidrolik-unite": {
    text: [[
      "Kendi donanımınız için baret, gözlük, kimyasal eldiven, alev almaz elbise ve iş ayakkabısı yeterlidir.",
      "Kendi donanımınız için baret, gözlük, alev almaz elbise ve iş ayakkabısı yeterlidir; yağa siz dokunmadığınız için kimyasal eldiven takmazsınız.",
    ]],
  },
  "en-trafo-binasi": {
    text: [[
      "Kendi donanımınız için baret, gözlük, kimyasal eldiven, alev almaz elbise, iş ayakkabısı ve erişilebilir yangın söndürücü uygundur.",
      "Kendi donanımınız için baret, gözlük, alev almaz elbise, iş ayakkabısı ve erişilebilir yangın söndürücü uygundur; yağa siz dokunmadığınız için kimyasal eldiven takmazsınız.",
    ]],
  },
  "kk-gaz-arindirma": {
    text: [[
      "korozif sıvı için kimyasal eldiven gerekir.",
      "korozif sıvıya dokunan yüklenici ve işletme çalışanına kimyasal eldiven gerekir. Siz sıvıya dokunmadığınız için takmazsınız.",
    ]],
  },
  "yi-iskele-kalite": {
    text: [[
      "Baret tipi (endüstriyel veya çene kayışlı) saha standardıdır, eksik sayılmaz.",
      "Baretleri çene bağlıdır ve uygundur; eksik sayılmaz.",
    ]],
  },
};

export function applyContentFixes(scenario: Scenario): Scenario {
  const fix = FIXES[scenario.slug] ?? {};
  const without = (codes: string[], drop: string[] = []) =>
    codes.filter((c) => !drop.includes(c));

  const actors: Actor[] = scenario.actors.map((actor) => {
    const drop = actor.type === "yuklenici" ? fix.dropContractor : undefined;
    return {
      ...actor,
      ...(actor.expected_items
        ? { expected_items: without(siteHelmet(actor.expected_items), drop) }
        : {}),
      ...(actor.current_items
        ? {
            current_items: siteHelmet(actor.current_items).filter(
              // Kişinin ayağındaki ayakkabı kalır; yalnızca beklenen listeden düşer.
              (c) => c === "ayakkabi_s3" || !drop?.includes(c)
            ),
          }
        : {}),
    };
  });

  return {
    ...scenario,
    actors,
    required_self: [
      ...new Set([
        ...without(siteHelmet(scenario.required_self), fix.dropSelf),
        ...(fix.addSelf ?? []),
      ]),
    ],
    forbidden_self: without(siteHelmet(scenario.forbidden_self), [SITE_HELMET]),
    contractor_gaps: without(siteHelmet(scenario.contractor_gaps), fix.dropContractor),
    operator_gaps: siteHelmet(scenario.operator_gaps),
    explanation: (fix.text ?? []).reduce(
      (text, [from, to]) => text.replace(from, to),
      scenario.explanation
    ),
  };
}
