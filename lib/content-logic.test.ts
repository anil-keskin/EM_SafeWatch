import { describe, expect, it } from "vitest";
import { EQUIPMENT_ITEMS } from "@/content/equipment";
import { LOCAL_CONTENT } from "@/lib/data";
import { applyContentFixes } from "@/lib/content-fixes";
import { buildDialogue } from "@/lib/dialogue";
import { replacedBy } from "@/lib/equipment-families";
import { emptyScenarioAssist } from "@/lib/assist";
import { evaluateScenario } from "@/lib/scoring";
import { fillExact, isExactSolved } from "@/lib/solutions";

const all = LOCAL_CONTENT.scenarios;
const bySlug = (slug: string) => all.find((s) => s.slug === slug)!;

describe("senaryo mantığı", () => {
  it("herkes çene bağlı baret kullanır; çene bağsız baret de kabul edilir", () => {
    for (const s of all) {
      const codes = [
        ...s.required_self,
        ...s.contractor_gaps,
        ...s.actors.flatMap((a) => [...(a.expected_items ?? []), ...(a.current_items ?? [])]),
      ];
      expect(codes, s.slug).not.toContain("baret_en397");
      expect(s.required_self, s.slug).toContain("baret_jugular");
      const other = s.required_self.map((c) => (c === "baret_jugular" ? "baret_en397" : c));
      expect(isExactSolved(other, s.required_self), s.slug).toBe(true);
    }
  });

  it("her senaryoda ayakkabı ve kıyafet istenir; üst üste kullanılamayan iki kart istenmez", () => {
    for (const s of all) {
      expect(s.required_self.some((c) => ["ayakkabi_s3", "cizme_isi_hi3"].includes(c)), s.slug).toBe(true);
      expect(
        s.required_self.some((c) => ["standart_is_kiyafeti", "fr_kiyafet", "antistatik_ex_kiyafet"].includes(c)),
        s.slug
      ).toBe(true);
      for (const code of s.required_self) {
        expect(replacedBy(code, s.required_self), `${s.slug}: ${code}`).toEqual([]);
      }
    }
  });

  it("eksik denen kart kişinin üzerinde görünmez; beklenen donanım listesindedir", () => {
    for (const s of all) {
      for (const [type, gaps] of [["yuklenici", s.contractor_gaps], ["isletme", s.operator_gaps]] as const) {
        const actor = s.actors.find((a) => a.type === type);
        for (const gap of gaps) {
          expect(actor?.current_items ?? [], `${s.slug}/${type}`).not.toContain(gap);
          expect(actor?.expected_items ?? [], `${s.slug}/${type}`).toContain(gap);
        }
      }
    }
  });

  it("'Tümünü göster' hiçbir gerekli kartı atlamaz ve tam puanlık cevabı verir", () => {
    const known = new Set(EQUIPMENT_ITEMS.map((e) => e.code));
    for (const s of all) {
      const filled = fillExact(s.required_self);
      expect(filled.filter((c) => !known.has(c)), s.slug).toEqual([]);
      const result = evaluateScenario(
        s,
        { hazards: [], self: filled, contractor: [], operator: [], action: [] },
        emptyScenarioAssist(),
        EQUIPMENT_ITEMS
      );
      expect(result.sections.self.misses, s.slug).toEqual([]);
      expect(result.sections.self.extras, s.slug).toEqual([]);
      expect(result.sections.self.score, s.slug).toBe(100);
    }
  });

  it("açıklama, yasak kartı kendi donanımınız diye önermez", () => {
    const words: [RegExp, string][] = [
      [/kimyasal eldiven(?! takmaz)/, "eldiven_kimyasal"],
      [/kaçış maskesi/, "kacis_maskesi_co"],
      [/FFP3/, "toz_maskesi_ffp3"],
      [/kulak koruyucu/, "kulak_tikaci"],
      [/ısıya dayanıklı eldiven/, "eldiven_isi"],
      [/mekanik eldiven/, "eldiven_mekanik"],
    ];
    for (const s of all) {
      const own = s.explanation.split(/(?<=[.;])\s/).filter((x) => x.startsWith("Kendi donanımınız"));
      for (const sentence of own) {
        for (const [re, code] of words) {
          if (re.test(sentence)) expect(s.required_self, `${s.slug}: ${code}`).toContain(code);
        }
      }
    }
  });

  it("metin düzeltmelerinin hepsi gerçekten yerini bulur", () => {
    for (const slug of [
      "lm-gemi-bosaltma", "lm-stok-sahasi-trafik", "ka-tank-girisi", "yf-tapa-makinesi", "yf-cruf-granulasyon",
      "hd-hidrolik-unite", "en-trafo-binasi", "kk-gaz-arindirma", "yi-iskele-kalite",
    ]) {
      const s = bySlug(slug);
      const marker = { "lm-gemi-bosaltma": "iş kıyafeti, baret", "lm-stok-sahasi-trafik": "iş kıyafeti, baret",
        "ka-tank-girisi": "Siz tanka girmediğiniz", "yf-tapa-makinesi": "acil kaçış maskesi de taşınır",
        "yf-cruf-granulasyon": "acil kaçış maskesi de taşınmalıdır", "hd-hidrolik-unite": "yağa siz dokunmadığınız",
        "en-trafo-binasi": "yağa siz dokunmadığınız", "kk-gaz-arindirma": "Siz sıvıya dokunmadığınız",
        "yi-iskele-kalite": "Baretleri çene bağlıdır" }[slug]!;
      expect(s.explanation, slug).toContain(marker);
      expect(applyContentFixes(s), slug).toEqual(s);
    }
  });
});

describe("konuşmalar sahaya uyar", () => {
  const rounds = (slug: string) => buildDialogue(bySlug(slug), EQUIPMENT_ITEMS);
  it("vana ve şalter yalnızca ilgili sahada konuşulur", () => {
    expect(rounds("lm-gemi-bosaltma").map((r) => r.id)).toContain("isletme-yonetim");
    expect(rounds("gh-vana-istasyonu").find((r) => r.id === "izolasyon")!.line).toContain("vanayı");
    expect(rounds("en-trafo-binasi").find((r) => r.id === "izolasyon")!.line).toContain("şalterini");
  });
  it("izin hazırlık aşamasındaysa kimse 'imzalandı' demez", () => {
    for (const s of all.filter((x) => /HAZIRLIK|TAMAMLANMADI/.test(x.briefing.is_izni ?? ""))) {
      const line = rounds(s.slug).find((r) => r.id === "izin")?.line ?? "";
      expect(line, s.slug).not.toContain("imzalandı");
    }
  });
  it("kısaltmalar bozulmaz", () => {
    const text = JSON.stringify(all.map((s) => buildDialogue(s, EQUIPMENT_ITEMS)));
    expect(text).not.toMatch(/ır filtreli|hı3|ffp3|\(co\)/);
  });
});

it("yüklenicide eksik varken firmaya bildirmek puan düşürmez", () => {
  const s = bySlug("gh-saha-incelemesi");
  const score = (action: string[]) =>
    evaluateScenario(s, { hazards: [], self: [], contractor: [], operator: [], action }, emptyScenarioAssist(), EQUIPMENT_ITEMS)
      .sections.actions.score;
  expect(score([...s.correct_actions, "bildir_firma"])).toBe(score(s.correct_actions));
});
