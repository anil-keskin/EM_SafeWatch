import type { Hazard, Scenario } from "@/lib/types";
import { CASES_1 } from "./cases-1";
import { CASES_2 } from "./cases-2";
import type { IncidentCase, IncidentStory } from "./types";

export type { IncidentStory, StoryOption } from "./types";

const CASES: IncidentCase[] = [...CASES_1, ...CASES_2];

/** Sahadaki herkesin temel donanımı. */
const BASE = ["baret_en397", "gozluk_en166", "ayakkabi_s3", "standart_is_kiyafeti", "reflektorlu_yelek"];

/** Bu olaylarda karşılığı olmayan, oyuncuyu yanıltan donanım. */
const NEVER = ["aluminize_giysi", "kursun_onluk", "dozimetre", "temiz_hava_solunum", "eldiven_kimyasal", "cizme_isi_hi3", "kaynak_maskesi", "kaynakci_onlugu"];

/** Birden çok olayda kullanılan sahte gözlem noktaları. */
const FAKES: Record<string, readonly [string, string, string]> = {
  co: ["co_gazi", "Karbonmonoksit (CO)", "Çalışma noktasında gaz hattı ya da kapalı alanda yanma kaynağı yok."],
  lel: ["patlayici_ortam", "Patlayıcı ortam (LEL)", "Bu noktada yanıcı gaz ya da buhar kaynağı yok."],
  radyasyon: ["radyasyon", "İyonlaştırıcı radyasyon", "Alanda radyografi çalışması ya da ışınım kaynağı yok."],
  sivi: ["sivi_metal_sicrama", "Sıvı metal sıçraması", "Çevrede ergitme ya da döküm işlemi yok."],
  kapali: ["kapali_hacim", "Kapalı hacim", "Çalışma açık sahada; girilen bir tank, kuyu ya da dar hacim yok."],
  dusme: ["dusme_riski", "Yüksekten düşme", "Çalışma zemin kotunda; kot farkı ya da açık kenar yok."],
  elektrik: ["elektrik_carpmasi", "Elektrik çarpması", "Eski hat enerjisiz ve kilitli; yeni kablo henüz bağlanmamış."],
  askida: ["askida_yuk", "Askıda yük", "Bu iş sırasında alanda vinçle taşınan yük yok."],
  isi: ["radyan_isi", "Radyan ısı", "Hat durmuş ve soğumuş; kızgın yüzey yok."],
  suya: ["suya_dusme", "Denize düşme", "Saha rıhtım kenarından uzakta; su kenarında çalışılmıyor."],
};

/** Sahne noktalarının varsayılan yerleri (oyunda ayrıca karıştırılır). */
const SPOTS: readonly (readonly [number, number])[] = [
  [48, 56], [28, 40], [66, 42], [20, 68], [78, 66], [12, 24], [88, 22], [52, 20],
];

function toHazards(item: IncidentCase): Hazard[] {
  const rows = [
    ...item.real.map((row) => ({ row, is_real: true })),
    ...item.fake.map((f) => ({ row: typeof f === "string" ? FAKES[f] : f, is_real: false })),
  ];
  return rows.map(({ row: [code, label, explanation], is_real }, i) => ({
    code, label, explanation, is_real, x: SPOTS[i][0], y: SPOTS[i][1],
  }));
}

function toScenario(item: IncidentCase, index: number): Scenario {
  // FR giysi iş elbisesinin, IR gözlük koruyucu gözlüğün yerini alır.
  const extra = item.self ?? [];
  const base = BASE.filter(
    (code) =>
      !(code === "standart_is_kiyafeti" && extra.includes("fr_kiyafet")) &&
      !(code === "gozluk_en166" && extra.includes("gozluk_ir"))
  );
  const worn = [...new Set([...base, ...(item.has ?? [])])];
  return {
    slug: item.slug,
    zone_id: item.zone,
    order_index: index + 3,
    title: item.title,
    is_draft: false,
    briefing: {
      konum: item.konum,
      gorev: item.gorev,
      isletme_faaliyeti: item.isletme,
      yuklenici_faaliyeti: item.yuklenici,
      hava: item.hava,
      is_izni: item.izin,
      ...(item.sicaklik ? { sicaklik: item.sicaklik } : {}),
      ...(item.yukseklik ? { yukseklik: item.yukseklik } : {}),
      ozel_not: item.not,
    },
    hazards: toHazards(item),
    actors: [
      {
        type: "kontrolluk",
        employer: "Erdemir Mühendislik",
        activity: item.gorev,
        authority:
          "Yüklenici çalışmasını durdurma yetkiniz sözleşme kapsamındadır. Eksiklerin giderilmesini yüklenici firma saha sorumlusundan istersiniz. İşletme personeline doğrudan talimat veremezsiniz.",
      },
      {
        type: "yuklenici",
        employer: "Müteahhit firma",
        activity: item.yuklenici,
        expected_items: [...worn, ...item.gaps],
        current_items: worn,
      },
      {
        type: "isletme",
        employer: "Tesis işletmesi",
        activity: item.isletme,
        expected_items: base,
        current_items: base,
      },
    ],
    required_self: [...base, ...extra, "guvenli_mesafe"],
    forbidden_self: NEVER.filter((code) => !extra.includes(code)),
    contractor_gaps: [...item.gaps],
    operator_gaps: [],
    correct_actions: [...item.actions],
    wrong_actions: ["gozleme_devam"],
    hints: [...item.hints],
    explanation: item.explanation,
    competency_tags: [...item.tags],
    scenario_type: "time_machine",
    incident_date: item.date,
    incident_unit: item.unit,
    incident_outcome: item.outcome,
    incident_lesson: item.lesson,
    is_published: true,
  };
}

/** 2026 olaylarından uyarlanan 17 senaryo. */
export const INCIDENT_SCENARIOS: Scenario[] = CASES.map(toScenario);

const STORIES: Record<string, IncidentStory> = {
  "tm-kok-gazi-flans-butunlugu": {
    hook: "Gösterge oynuyor. Cihaz mı bozuk, yoksa hat mı konuşuyor?",
    scenes: [
      "Slab fırınlarının arasından geçen kok gazı hattında bir basınç göstergesi dalgalanıyor. Panelde herkes ekrana bakıyor.",
      "“Transmitter arızasıdır,” diyor biri. Müteahhit ekibi maske, poşet ve tel istiyor; hatta yaklaşıp sızdırmazlık yapacaklar.",
      "Hat hâlâ basınç altında. Yarın birileri o bağlantının yanında duracak.",
    ],
    critical: "flans_butunlugu",
  },
  "tm-zemin-saci-cokmesi": {
    hook: "Değiştirilecek şey zemin. Üstünde durulan da o.",
    scenes: [
      "İki tankın arasında, altı metreyi aşan bir platform. Zemin sacının hasarlı olduğu biliniyor; zaten bu yüzden değiştirilecek.",
      "Ekip izolasyonu söküyor, parçaları omuzda taşıyor. Bir yerde sac ayak altında hafifçe esneyip geri geliyor.",
      "Kimse durmuyor. Yarın aynı yerden yine geçilecek.",
    ],
    critical: "yapisal_butunluk",
  },
  ...Object.fromEntries(CASES.map((item) => [item.slug, item])),
};

export function incidentStory(slug: string): IncidentStory | undefined {
  return Object.hasOwn(STORIES, slug) ? STORIES[slug] : undefined;
}
