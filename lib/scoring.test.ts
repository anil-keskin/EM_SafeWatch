import { describe, expect, it } from "vitest";
import {
  applyAllAssist,
  applyManualToggle,
  applyTakAssist,
  computeRoleAssistPenalty,
  emptyRoleAssist,
  emptyScenarioAssist,
  hazardAssistPenalty,
  liveManualCodes,
  requiredCategoryIds,
} from "@/lib/assist";
import { evaluateScenario } from "@/lib/scoring";
import type {
  EquipmentItem,
  Scenario,
  ScenarioAnswers,
  ScenarioAssistState,
} from "@/lib/types";

const CATS = ["bas", "goz", "solunum", "el", "ayak", "govde"] as const;
const SELF_CODES = CATS.map((cat) => `s_${cat}`);

function item(code: string, category_id: string): EquipmentItem {
  return {
    code,
    name: code,
    category_id,
    standard: "EN",
    description: "",
    used_by: "hepsi",
    not_for: "",
    icon: "",
    order_index: 1,
  };
}

const EQUIPMENT: EquipmentItem[] = [
  ...SELF_CODES.map((code, i) => item(code, CATS[i])),
  item("c1", "bas"),
  item("op1", "el"),
];

function makeScenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    slug: "test-skor",
    zone_id: "z",
    order_index: 1,
    title: "Test",
    is_draft: false,
    briefing: { gorev: "görev" },
    hazards: [
      { code: "r1", label: "R1", is_real: true, x: 10, y: 10, explanation: "" },
      { code: "fake", label: "Sahte", is_real: false, x: 20, y: 20, explanation: "" },
    ],
    actors: [],
    required_self: [...SELF_CODES],
    forbidden_self: [],
    contractor_gaps: ["c1"],
    operator_gaps: ["op1"],
    correct_actions: ["kayit_al"],
    wrong_actions: ["durdur_muteahhit"],
    hints: ["i1", "i2", "i3"],
    explanation: "",
    competency_tags: ["tag"],
    ...overrides,
  };
}

const EMPTY_ANSWERS: ScenarioAnswers = {
  hazards: [],
  self: [],
  contractor: [],
  operator: [],
  action: [],
};

function takAllSelf(assist: ScenarioAssistState): ScenarioAssistState {
  let self = assist.self;
  for (let i = 0; i < CATS.length; i++) {
    self = applyTakAssist(self, CATS[i], [SELF_CODES[i]]);
  }
  return { ...assist, self };
}

describe("TAK / HEPSİNİ TAK kesintisi", () => {
  it("TEST 1: altı kategoride TAK, manuel seçim yok → kesinti 8, dolaylı HEPSİNİ TAK", () => {
    const required = requiredCategoryIds(SELF_CODES, EQUIPMENT);
    let state = emptyRoleAssist();
    for (let i = 0; i < CATS.length; i++) {
      state = applyTakAssist(state, CATS[i], [SELF_CODES[i]]);
    }
    const result = computeRoleAssistPenalty(state, [...SELF_CODES], required);
    expect(required).toHaveLength(6);
    expect(result.penalty).toBe(8);
    expect(result.indirectFullAssist).toBe(true);
    expect(result.liveManual).toHaveLength(0);
  });

  it("TEST 2: bir doğru kart manuel, kalan beş kategoride TAK → kesinti 5, 8’e yükselmez", () => {
    const required = requiredCategoryIds(SELF_CODES, EQUIPMENT);
    let state = emptyRoleAssist();
    state = applyManualToggle(state, SELF_CODES[0], false);
    for (let i = 1; i < CATS.length; i++) {
      state = applyTakAssist(state, CATS[i], [SELF_CODES[i]]);
    }
    const result = computeRoleAssistPenalty(state, [...SELF_CODES], required);
    expect(result.penalty).toBe(5);
    expect(result.indirectFullAssist).toBe(false);
    expect(result.liveManual).toEqual([SELF_CODES[0]]);
  });

  it("üç TAK sonra HEPSİNİ TAK kesintiyi 8’e tamamlar, 11 yapmaz", () => {
    let state = emptyRoleAssist();
    state = applyTakAssist(state, "bas", ["s_bas"]);
    state = applyTakAssist(state, "goz", ["s_goz"]);
    state = applyTakAssist(state, "solunum", ["s_solunum"]);
    state = applyAllAssist(state, [...SELF_CODES]);
    const result = computeRoleAssistPenalty(state, [...SELF_CODES], CATS.slice());
    expect(result.penalty).toBe(8);
    expect(result.indirectFullAssist).toBe(false);
  });

  it("aynı kategoride TAK tekrar ek kesinti üretmez", () => {
    let state = emptyRoleAssist();
    state = applyTakAssist(state, "bas", ["s_bas"]);
    state = applyTakAssist(state, "bas", ["s_bas"]);
    const result = computeRoleAssistPenalty(state, ["s_bas"], ["bas", "goz"]);
    expect(result.penalty).toBe(1);
    expect(result.takCount).toBe(1);
  });

  it("manuel kart seçimi sabit yardım kesintisi üretmez", () => {
    let state = emptyRoleAssist();
    state = applyManualToggle(state, "s_bas", false);
    const result = computeRoleAssistPenalty(state, ["s_bas"], ["bas"]);
    expect(result.penalty).toBe(0);
  });

  it("HEPSİNİ TAK tekrar basmak ek kesinti üretmez", () => {
    let state = emptyRoleAssist();
    state = applyAllAssist(state, [...SELF_CODES]);
    state = applyAllAssist(state, [...SELF_CODES]);
    const result = computeRoleAssistPenalty(state, [...SELF_CODES], CATS.slice());
    expect(result.penalty).toBe(8);
  });

  it("TAK ile seçilmiş karta sonradan tıklamak kaynağı manual yapmaz", () => {
    let state = emptyRoleAssist();
    state = applyTakAssist(state, "bas", ["s_bas"]);
    state = applyManualToggle(state, "s_bas", true);
    state = applyManualToggle(state, "s_bas", false);
    expect(state.provenance.s_bas).toBe("tak_assist");
    expect(liveManualCodes(state, ["s_bas"])).toEqual([]);
  });

  it("manuel kart çıkarılırsa dolaylı 8 kuralı yeniden uygulanır", () => {
    const required = requiredCategoryIds(SELF_CODES, EQUIPMENT);
    let state = emptyRoleAssist();
    state = applyManualToggle(state, SELF_CODES[0], false);
    for (let i = 0; i < CATS.length; i++) {
      state = applyTakAssist(state, CATS[i], [SELF_CODES[i]]);
    }
    const withCard = computeRoleAssistPenalty(state, [...SELF_CODES], required);
    expect(withCard.penalty).toBe(6);
    expect(withCard.indirectFullAssist).toBe(false);

    state = applyManualToggle(state, SELF_CODES[0], true);
    const afterRemove = computeRoleAssistPenalty(
      state,
      SELF_CODES.slice(1),
      required
    );
    expect(afterRemove.liveManual).toHaveLength(0);
    expect(afterRemove.penalty).toBe(8);
    expect(afterRemove.indirectFullAssist).toBe(true);
  });
});

describe("risk ipucu ve HEPSİNİ BELİRLE", () => {
  it("üç ipucu toplamı 10, HEPSİNİ BELİRLE +8, tavan 15", () => {
    expect(hazardAssistPenalty(1, false)).toBe(2);
    expect(hazardAssistPenalty(2, false)).toBe(5);
    expect(hazardAssistPenalty(3, false)).toBe(10);
    expect(hazardAssistPenalty(3, true)).toBe(15);
    expect(hazardAssistPenalty(0, true)).toBe(8);
  });
});

describe("evaluateScenario puan dağılımı", () => {
  it("işletme sekmesi teknik bara girmez", () => {
    const scenario = makeScenario();
    const baseAnswers: ScenarioAnswers = {
      ...EMPTY_ANSWERS,
      hazards: ["r1"],
      self: [...SELF_CODES],
      contractor: ["c1"],
      action: ["kayit_al"],
    };
    const withoutOp = evaluateScenario(
      scenario,
      baseAnswers,
      emptyScenarioAssist(),
      EQUIPMENT
    );
    const withOp = evaluateScenario(
      scenario,
      { ...baseAnswers, operator: ["op1"] },
      emptyScenarioAssist(),
      EQUIPMENT
    );
    expect(withoutOp.technical).toBe(withOp.technical);
    expect(withoutOp.sections.operator.maxScore).toBe(0);
    expect(withOp.breakdown?.totalRaw).toBe(100);
  });

  it("teknik ve kontrollük barları bağımsızdır", () => {
    const scenario = makeScenario();
    const result = evaluateScenario(
      scenario,
      { ...EMPTY_ANSWERS, action: ["kayit_al"] },
      emptyScenarioAssist(),
      EQUIPMENT
    );
    expect(result.technical).toBeLessThan(40);
    expect(result.behavior).toBe(100);
    expect(result.technical).not.toBe(result.behavior);
  });

  it("TEST 1 entegrasyon: altı TAK, manuel yok → self kesinti 8 ve dolaylı bayrak", () => {
    const scenario = makeScenario();
    const assist = takAllSelf(emptyScenarioAssist());
    const result = evaluateScenario(
      scenario,
      { ...EMPTY_ANSWERS, self: [...SELF_CODES] },
      assist,
      EQUIPMENT
    );
    expect(result.breakdown?.selfAssistPenalty).toBe(8);
    expect(result.breakdown?.selfIndirectFull).toBe(true);
    expect(result.sections.self.baseScore).toBe(20);
    expect(result.sections.self.rawScore).toBe(12);
    expect(result.breakdown?.technicalNotes.some((n) => n.includes("“Tümünü göster” düzeyinde"))).toBe(
      true
    );
  });

  it("TEST 2 entegrasyon: bir manuel + beş TAK → kesinti 5", () => {
    const scenario = makeScenario();
    let assist = emptyScenarioAssist();
    assist = {
      ...assist,
      self: applyManualToggle(assist.self, SELF_CODES[0], false),
    };
    for (let i = 1; i < CATS.length; i++) {
      assist = {
        ...assist,
        self: applyTakAssist(assist.self, CATS[i], [SELF_CODES[i]]),
      };
    }
    const result = evaluateScenario(
      scenario,
      { ...EMPTY_ANSWERS, self: [...SELF_CODES] },
      assist,
      EQUIPMENT
    );
    expect(result.breakdown?.selfAssistPenalty).toBe(5);
    expect(result.breakdown?.selfIndirectFull).toBe(false);
    expect(result.sections.self.rawScore).toBe(15);
    expect(
      result.breakdown?.technicalNotes.some((n) => n.includes("Yardım etkisi 5 puandır"))
    ).toBe(true);
  });

  it("doğruluk 18 ve yardım 5 ise ham puan 13 olur", () => {
    const extra = ["s_isitme", "s_yuksekte", "s_olcum", "s_alan"];
    const allSelf = [...SELF_CODES, ...extra];
    const equipment = [
      ...EQUIPMENT,
      item("s_isitme", "isitme"),
      item("s_yuksekte", "yuksekte"),
      item("s_olcum", "olcum"),
      item("s_alan", "alan"),
    ];
    const scenario = makeScenario({ required_self: allSelf });
    let assist = emptyScenarioAssist();
    assist = {
      ...assist,
      self: applyManualToggle(assist.self, SELF_CODES[0], false),
    };
    for (let i = 1; i <= 5; i++) {
      assist = {
        ...assist,
        self: applyTakAssist(assist.self, CATS[i], [SELF_CODES[i]]),
      };
    }
    const selected = allSelf.filter((code) => code !== extra[3]);
    const result = evaluateScenario(
      scenario,
      { ...EMPTY_ANSWERS, self: selected },
      assist,
      equipment
    );
    expect(result.sections.self.baseScore).toBe(18);
    expect(result.breakdown?.selfAssistPenalty).toBe(5);
    expect(result.sections.self.rawScore).toBe(13);
  });

  it("en az iki ipucu ve bir otomatik çözümde kontrollük en fazla 90 olur", () => {
    const scenario = makeScenario();
    const assist = takAllSelf({
      ...emptyScenarioAssist(),
      hazards: { hintsUsed: 2, allAssistUsed: false },
    });
    const result = evaluateScenario(
      scenario,
      { ...EMPTY_ANSWERS, action: ["kayit_al"], self: [...SELF_CODES] },
      assist,
      EQUIPMENT
    );
    expect(result.behavior).toBe(90);
    expect(result.breakdown?.behaviorCapped).toBe(true);
  });

  it("iki hazırlık sekmesinde otomatik çözüm kontrollüğü 90 ile sınırlar", () => {
    const scenario = makeScenario();
    let assist = takAllSelf(emptyScenarioAssist());
    assist = {
      ...assist,
      contractor: applyTakAssist(assist.contractor, "bas", ["c1"]),
    };
    const result = evaluateScenario(
      scenario,
      {
        ...EMPTY_ANSWERS,
        self: [...SELF_CODES],
        contractor: ["c1"],
        action: ["kayit_al"],
      },
      assist,
      EQUIPMENT
    );
    expect(result.behavior).toBe(90);
    expect(result.breakdown?.behaviorCapped).toBe(true);
  });

  it("yalnızca birinci seviye tek ipucu üst sınırı uygulamaz", () => {
    const scenario = makeScenario();
    const assist: ScenarioAssistState = {
      ...emptyScenarioAssist(),
      hazards: { hintsUsed: 1, allAssistUsed: false },
    };
    const result = evaluateScenario(
      scenario,
      { ...EMPTY_ANSWERS, action: ["kayit_al"] },
      assist,
      EQUIPMENT
    );
    expect(result.breakdown?.behaviorCapped).toBe(false);
    expect(result.behavior).toBe(100);
  });

  it("HEPSİNİ BELİRLE risk kesintisini 8 uygular ve ipucu ile tavan 15’tir", () => {
    const scenario = makeScenario();
    const assist: ScenarioAssistState = {
      ...emptyScenarioAssist(),
      hazards: { hintsUsed: 3, allAssistUsed: true },
    };
    const result = evaluateScenario(
      scenario,
      { ...EMPTY_ANSWERS, hazards: ["r1"] },
      assist,
      EQUIPMENT
    );
    expect(result.breakdown?.riskAssistPenalty).toBe(15);
    expect(result.sections.hazards.baseScore).toBe(35);
    expect(result.sections.hazards.rawScore).toBe(20);
  });
});

describe("doğru cevabı olmayan bölüm puanlanmaz", () => {
  const noGaps = () => makeScenario({ contractor_gaps: [] });
  const fullAnswers = (): ScenarioAnswers => ({
    ...EMPTY_ANSWERS,
    hazards: ["r1"],
    self: [...SELF_CODES],
    action: ["kayit_al"],
  });

  it("boş gönderim yüklenici bölümünden bedava puan almaz", () => {
    const result = evaluateScenario(
      noGaps(),
      EMPTY_ANSWERS,
      emptyScenarioAssist(),
      EQUIPMENT
    );
    expect(result.technical).toBe(0);
    expect(result.breakdown?.contractorRaw).toBe(0);
    expect(result.sections.contractor.score).toBe(0);
    expect(result.sections.contractor.maxScore).toBe(0);
  });

  it("teknik tavan 55'e düşer, müdahale tavanı sabit kalır", () => {
    const result = evaluateScenario(
      noGaps(),
      EMPTY_ANSWERS,
      emptyScenarioAssist(),
      EQUIPMENT
    );
    expect(result.breakdown?.contractorMax).toBe(0);
    expect(result.breakdown?.technicalMax).toBe(55);
    expect(result.breakdown?.totalMax).toBe(80);
  });

  it("kusursuz gönderim yine 100 teknik üretir", () => {
    const result = evaluateScenario(
      noGaps(),
      fullAnswers(),
      emptyScenarioAssist(),
      EQUIPMENT
    );
    expect(result.technical).toBe(100);
    expect(result.breakdown?.totalRaw).toBe(80);
    expect(Object.values(result.competencyScores)[0]).toBe(100);
  });

  it("kontrollük barı bölüm dışlansa da değişmez", () => {
    const answers = fullAnswers();
    const withGaps = evaluateScenario(
      makeScenario(),
      answers,
      emptyScenarioAssist(),
      EQUIPMENT
    );
    const without = evaluateScenario(
      noGaps(),
      answers,
      emptyScenarioAssist(),
      EQUIPMENT
    );
    expect(without.behavior).toBe(withGaps.behavior);
    expect(without.breakdown?.interventionRaw).toBe(
      withGaps.breakdown?.interventionRaw
    );
  });

  it("yüklenici eksiği olan senaryoda eski ağırlıklar korunur", () => {
    const result = evaluateScenario(
      makeScenario(),
      { ...fullAnswers(), contractor: ["c1"] },
      emptyScenarioAssist(),
      EQUIPMENT
    );
    expect(result.breakdown?.contractorMax).toBe(20);
    expect(result.breakdown?.technicalMax).toBe(75);
    expect(result.breakdown?.totalMax).toBe(100);
    expect(result.technical).toBe(100);
    expect(result.breakdown?.totalRaw).toBe(100);
  });

  it("boş bölüme yanlış işaretleme yapmak teknik puanı şişirmez", () => {
    const result = evaluateScenario(
      noGaps(),
      { ...EMPTY_ANSWERS, contractor: ["c1"] },
      emptyScenarioAssist(),
      EQUIPMENT
    );
    expect(result.technical).toBe(0);
    expect(result.breakdown?.contractorRaw).toBe(0);
  });
});

describe("yüklenici tespitinde aile eşdeğeri", () => {
  it("kişinin zaten taktığı kartı 'eksik' işaretlemek isabet sayılmaz", async () => {
    const { matchSelectedToCorrect } = await import("@/lib/equipment-families");
    // Yüklenici kulak tıkacı takıyor; eksik olan manşonlu kulaklık.
    const worn = ["kulak_tikaci", "baret_en397"];
    const wrong = matchSelectedToCorrect(["kulak_tikaci"], ["kulaklik_en352"], worn);
    expect(wrong.hits).toEqual([]);
    expect(wrong.extras).toEqual(["kulak_tikaci"]);
    const right = matchSelectedToCorrect(["kulaklik_en352"], ["kulaklik_en352"], worn);
    expect(right.hits).toEqual(["kulaklik_en352"]);
    // Kendi KKD'sinde aile eşdeğeri hâlâ geçerli (baret aileleri).
    expect(matchSelectedToCorrect(["baret_jugular"], ["baret_en397"]).hits).toEqual(["baret_jugular"]);
  });
});

describe("işitme koruyucu: yüksek gürültüde tek yönlü eşdeğerlik", () => {
  it("manşonlu kulaklık istenen yerde kulak tıkacı isabet sayılmaz", async () => {
    const { matchSelectedToCorrect } = await import("@/lib/equipment-families");
    const r = matchSelectedToCorrect(["kulak_tikaci"], ["kulaklik_en352"]);
    expect(r.hits).toEqual([]);
    expect(r.misses).toEqual(["kulaklik_en352"]);
    expect(r.extras).toEqual(["kulak_tikaci"]);
  });
  it("kulak tıkacı istenen yerde manşonlu kulaklık geçerlidir", async () => {
    const { matchSelectedToCorrect } = await import("@/lib/equipment-families");
    expect(matchSelectedToCorrect(["kulaklik_en352"], ["kulak_tikaci"]).hits).toEqual(["kulaklik_en352"]);
  });
  it("ikisi birlikte seçilirse çift koruma hata sayılmaz", async () => {
    const { matchSelectedToCorrect } = await import("@/lib/equipment-families");
    const r = matchSelectedToCorrect(["kulak_tikaci", "kulaklik_en352"], ["kulaklik_en352"]);
    expect(r.misses).toEqual([]);
    expect(r.extras).toEqual([]);
  });
});

describe("saha diyaloğu davranış puanında", () => {
  const dlg = (correct: number, total: number) => ({ correct, total, picks: [] });

  it("diyalog yoksa davranış yalnızca müdahaleden gelir", () => {
    const r = evaluateScenario(makeScenario(), { ...EMPTY_ANSWERS, action: ["kayit_al"] }, emptyScenarioAssist(), EQUIPMENT);
    expect(r.behavior).toBe(100);
    expect(r.dialogue).toBeUndefined();
  });

  it("doğru müdahale + yarım diyalog → %70 + %15 = 85", () => {
    const r = evaluateScenario(makeScenario(), { ...EMPTY_ANSWERS, action: ["kayit_al"] }, emptyScenarioAssist(), EQUIPMENT, dlg(2, 4));
    expect(r.behavior).toBe(85);
    expect(r.breakdown?.dialogueScore).toBe(50);
    expect(r.dialogue?.correct).toBe(2);
  });

  it("müdahale yok ama diyalog tam → diyalog payı (%29)", () => {
    const r = evaluateScenario(makeScenario(), EMPTY_ANSWERS, emptyScenarioAssist(), EQUIPMENT, dlg(3, 3));
    expect(r.behavior).toBe(29);
  });

  it("üç bileşen: müdahale %60, diyalog %25, anlık olay %15", () => {
    const ev = { id: "gaz:co", title: "Gaz alarmı", situation: "", verdict: "dogru" as const, answer: "", feedback: "", ms: 3200 };
    const r = evaluateScenario(makeScenario(), { ...EMPTY_ANSWERS, action: ["kayit_al"] }, emptyScenarioAssist(), EQUIPMENT, dlg(0, 4), ev);
    expect(r.behavior).toBe(75);
    expect(r.breakdown?.behaviorParts?.map((p) => p.share)).toEqual([60, 25, 15]);
    expect(r.fieldEvent?.verdict).toBe("dogru");
  });

  it("anlık olayda süre dolarsa olay payı sıfırdır", () => {
    const ev = { id: "x", title: "t", situation: "", verdict: "gecikme" as const, answer: "", feedback: "", ms: 15000 };
    const r = evaluateScenario(makeScenario(), { ...EMPTY_ANSWERS, action: ["kayit_al"] }, emptyScenarioAssist(), EQUIPMENT, undefined, ev);
    // müdahale 0.6/0.75 = %80 pay, olay %20 pay ve 0 puan
    expect(r.behavior).toBe(80);
  });

  it("diyalog teknik puanı değiştirmez", () => {
    const a = evaluateScenario(makeScenario(), EMPTY_ANSWERS, emptyScenarioAssist(), EQUIPMENT);
    const b = evaluateScenario(makeScenario(), EMPTY_ANSWERS, emptyScenarioAssist(), EQUIPMENT, dlg(0, 4));
    expect(b.technical).toBe(a.technical);
  });
});
