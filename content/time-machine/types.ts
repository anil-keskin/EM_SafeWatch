import type { Verdict } from "@/lib/dialogue";

/** [değerlendirme, seçenek metni, geri bildirim, karşı tarafın tepkisi] */
export type StoryOption = readonly [Verdict, string, string, string?];

/**
 * Zaman Makinesi hikâyesi. Bir gün öncesi KURGUDUR; olayın kendisi
 * (scenario.incident_outcome) gerçektir. Kişi, firma, meslek ve saat yazılmaz.
 *
 * Senaryo satırından ayrı tutulur: Supabase'deki satır bu alanları taşımaz,
 * hikâye her zaman slug üzerinden koddan okunur.
 */
export interface IncidentStory {
  /** Sonuç ekranında açılan gerçek ad; oyun boyunca gizlidir (cevabı verir). */
  revealTitle?: string;
  /** Liste kartındaki tek cümle. Cevabı ele vermez. */
  hook: string;
  /** Görev kartından önce okunan üç kısa sahne. */
  scenes: readonly string[];
  /** Olayı doğuran tehlikenin kodu: "o işareti gördün mü?" */
  critical: string;
  injury?: string;
  /** İş göremezlik (gün). */
  lostDays?: number;
  /** Bir gün önce yaşanan ramak kala. */
  event?: { title: string; situation: string; options: readonly StoryOption[] };
  /** Bu işe özel saha konuşması. */
  talk?: { who: string; situation: string; line: string; options: readonly StoryOption[] };
  /** "Hep böyle yaptık" cümlesi ve yarın için konacak net şart. */
  habit?: string;
  rule?: string;
}

/** Bir olayın yazım biçimi; index.ts bunu tam senaryoya çevirir. */
export interface IncidentCase extends IncidentStory {
  slug: string;
  zone: string;
  date: string;
  unit: string;
  title: string;
  konum: string;
  gorev: string;
  isletme: string;
  yuklenici: string;
  hava: string;
  izin: string;
  yukseklik?: string;
  sicaklik?: string;
  not: string;
  /** Gerçek tehlikeler: [kod, etiket, açıklama]. */
  real: readonly (readonly [string, string, string])[];
  /** Sahte noktalar: FAKES anahtarı ya da [kod, etiket, açıklama]. */
  fake: readonly (string | readonly [string, string, string])[];
  /** Temel saha donanımına eklenenler. */
  self?: readonly string[];
  /** Yüklenicide zaten bulunan işe özel donanım. */
  has?: readonly string[];
  gaps: readonly string[];
  actions: readonly string[];
  tags: readonly string[];
  hints: readonly [string, string, string];
  explanation: string;
  outcome: string;
  lesson: string;
}
