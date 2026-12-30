import { matchSelectedToCorrect } from "@/lib/equipment-families";
import type { DialogueResult } from "@/lib/dialogue";
import type { FieldEventResult } from "@/lib/field-events";
import { taskSpecificExtrasForSelf } from "@/lib/equipment-layers";
import {
  ALL_ASSIST_PENALTY,
  BEHAVIOR_HEAVY_ASSIST_CAP,
  SCORE_MAX,
  TAK_PENALTY,
  actionAssistNote,
  computeRoleAssistPenalty,
  emptyScenarioAssist,
  equipmentAssistNote,
  hazardAssistPenalty,
  heavyAssistShouldCap,
  hintPenaltyTotal,
  requiredActionKinds,
  requiredCategoryIds,
} from "@/lib/assist";
import type {
  EquipmentItem,
  Scenario,
  ScenarioAnswers,
  ScenarioAssistState,
  ScenarioResult,
  ScoreBreakdown,
  SectionResult,
} from "@/lib/types";


/** Saha diyaloğunun Kontrollük Davranışı puanındaki ağırlığı. */
export const DIALOGUE_WEIGHT = 0.3;

/**
 * Kontrollük Davranışı bileşenlerinin ağırlıkları. Yapılmayan bileşen
 * hesaba girmez; kalanlar kendi aralarında 100'e ölçeklenir.
 */
export const BEHAVIOR_WEIGHTS = { mudahale: 0.6, diyalog: 0.25, olay: 0.15 } as const;

const EVENT_SCORE: Record<FieldEventResult["verdict"], number> = {
  dogru: 100,
  yetki: 25,
  zayif: 0,
  gecikme: 0,
};

/**
 * SafeWatch puanlama motoru.
 *
 * Ham tavan: tehlike 35 + kendi donanım 20 + yüklenici 20 + müdahale 25 = 100.
 * İşletme sekmesi bağımsız puan üretmez; müdahale kararına bağlam sağlar.
 *
 * Teknik bar yalnızca tehlike + kendi + yüklenici (75) üzerinden 0–100'e ölçeklenir.
 * Kontrollük barı müdahale ham puanından (25) üretilir; teknik barın kopyası değildir.
 */

export const HINT_PENALTY_PER_LEVEL = 2;
export const SOLUTION_CATEGORY_PENALTY = TAK_PENALTY;
export const SOLUTION_FULL_PENALTY = ALL_ASSIST_PENALTY;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Bir çoktan seçmeli bölümü 0–100 doğruluk yüzdesi olarak puanlar.
 *
 * @param selected  Oyuncunun işaretledikleri
 * @param correct   Doğru cevap kümesi
 * @param critical  Seçilmesi ağır hata sayılan kodlar (yasak KKD, yetki aşan aksiyon)
 */
export function scoreSection(
  selected: string[],
  correct: string[],
  critical: string[] = [],
  noSubstitute: readonly string[] = []
): SectionResult {
  const { hits, misses, extras } = matchSelectedToCorrect(
    selected,
    correct,
    noSubstitute
  );
  const criticalSet = new Set(critical);
  const criticalExtras = extras.filter((code) => criticalSet.has(code));
  const mildExtras = extras.filter((code) => !criticalSet.has(code));

  let score: number;
  if (correct.length === 0) {
    score = 100 - mildExtras.length * 8 - criticalExtras.length * 16;
  } else {
    const recall = hits.length / correct.length;
    const extraDrop =
      (mildExtras.length * 0.12 + criticalExtras.length * 0.28) /
      Math.max(correct.length, 4);
    score = (recall - extraDrop) * 100;
  }

  const clamped = Math.round(clamp(score, 0, 100));
  return {
    score: clamped,
    rawScore: clamped,
    maxScore: 100,
    baseScore: clamped,
    assistPenalty: 0,
    hits,
    misses,
    extras,
    criticalExtras,
  };
}

export function isScenarioScorable(scenario: Scenario): boolean {
  return (
    Boolean(scenario.briefing?.gorev) ||
    (scenario.hazards?.length ?? 0) > 0 ||
    (scenario.required_self?.length ?? 0) > 0 ||
    (scenario.correct_actions?.length ?? 0) > 0
  );
}

function emptySection(maxScore = 0): SectionResult {
  return {
    score: 0,
    rawScore: 0,
    maxScore,
    baseScore: 0,
    assistPenalty: 0,
    hits: [],
    misses: [],
    extras: [],
    criticalExtras: [],
  };
}

/**
 * Aranacak doğru cevabı olmayan bir bölümü puanlama dışına alır.
 *
 * scoreSection boş bir doğru kümesini "aranacak bir şey yoktu" kabul edip 100
 * döndürür. Bölüm tavanı toplama eklendiğinde bu, hiç işaretleme yapmadan o
 * bölümün tam puanının kazanılması anlamına geliyordu. Böyle bir bölüm artık
 * işletme sekmesi gibi sıfırlanır; teknik bar da yalnızca puanlanan bölümlerin
 * tavanı (technicalMax) üzerinden 0–100'e normalize edilir.
 *
 * Hits/misses/extras korunur: bölüm puan üretmese de sonuç kartında oyuncunun
 * ne işaretlediği görünmeye devam eder.
 */
function asUnscoredSection(section: SectionResult): SectionResult {
  return {
    ...section,
    rawScore: 0,
    maxScore: 0,
    baseScore: 0,
    assistPenalty: 0,
    score: 0,
  };
}

function applyAssistToSection(
  section: SectionResult,
  maxScore: number,
  assistPenalty: number
): SectionResult {
  const baseScore = Math.round((section.score / 100) * maxScore);
  const rawScore = clamp(baseScore - assistPenalty, 0, maxScore);
  const score =
    maxScore <= 0 ? 0 : Math.round((rawScore / maxScore) * 100);
  return {
    ...section,
    score,
    rawScore,
    maxScore,
    baseScore,
    assistPenalty,
  };
}

function emptyBreakdown(): ScoreBreakdown {
  return {
    riskRaw: 0,
    selfRaw: 0,
    contractorRaw: 0,
    interventionRaw: 0,
    totalRaw: 0,
    riskAssistPenalty: 0,
    selfAssistPenalty: 0,
    contractorAssistPenalty: 0,
    interventionAssistPenalty: 0,
    selfIndirectFull: false,
    contractorIndirectFull: false,
    actionIndirectFull: false,
    behaviorCapped: false,
    technicalNotes: [],
    behaviorNotes: [],
  };
}

export function emptyAssist(): ScenarioAssistState {
  return emptyScenarioAssist();
}

export function evaluateScenario(
  scenario: Scenario,
  answers: ScenarioAnswers,
  assist: ScenarioAssistState = emptyScenarioAssist(),
  equipment: EquipmentItem[] = [],
  dialogue?: DialogueResult,
  fieldEvent?: FieldEventResult
): ScenarioResult {
  const completedAt = new Date().toISOString();

  if (!isScenarioScorable(scenario)) {
    return {
      slug: scenario.slug,
      technical: 0,
      behavior: 0,
      hintsUsed: assist.hazards.hintsUsed,
      categorySolutions: 0,
      fullSolutions: 0,
      hintPenalty: 0,
      breakdown: emptyBreakdown(),
      sections: {
        hazards: emptySection(SCORE_MAX.hazards),
        self: emptySection(SCORE_MAX.self),
        contractor: emptySection(SCORE_MAX.contractor),
        operator: emptySection(0),
        actions: emptySection(SCORE_MAX.intervention),
      },
      competencyScores: {},
      completedAt,
    };
  }

  const realHazards = scenario.hazards
    .filter((h) => h.is_real)
    .map((h) => h.code);
  const fakeHazards = scenario.hazards
    .filter((h) => !h.is_real)
    .map((h) => h.code);

  const hazardSection = scoreSection(answers.hazards, realHazards, fakeHazards);
  const selfSection = scoreSection(
    answers.self,
    scenario.required_self,
    [
      ...scenario.forbidden_self,
      ...taskSpecificExtrasForSelf(scenario.required_self),
    ]
  );
  const wornBy = (type: "yuklenici" | "isletme") =>
    scenario.actors.find((actor) => actor.type === type)?.current_items ?? [];
  const contractorSection = scoreSection(
    answers.contractor,
    scenario.contractor_gaps,
    [],
    wornBy("yuklenici")
  );
  const operatorSection = scoreSection(
    answers.operator,
    scenario.operator_gaps,
    [],
    wornBy("isletme")
  );
  // Yüklenicide eksik varken firmaya haber vermek hiçbir senaryoda gereksiz
  // sayılmaz; senaryo istemiyorsa puana etkisiz kalır.
  const neutralFirmNotice =
    scenario.contractor_gaps.length > 0 &&
    !scenario.correct_actions.includes("bildir_firma") &&
    !scenario.wrong_actions.includes("bildir_firma");
  const actionSection = scoreSection(
    neutralFirmNotice
      ? answers.action.filter((code) => code !== "bildir_firma")
      : answers.action,
    scenario.correct_actions,
    scenario.wrong_actions
  );

  const selfAssist = computeRoleAssistPenalty(
    assist.self,
    answers.self,
    requiredCategoryIds(scenario.required_self, equipment)
  );
  const contractorAssist = computeRoleAssistPenalty(
    assist.contractor,
    answers.contractor,
    requiredCategoryIds(scenario.contractor_gaps, equipment)
  );
  const actionAssist = computeRoleAssistPenalty(
    assist.action,
    answers.action,
    requiredActionKinds(scenario.correct_actions)
  );

  const riskAssistPenalty = hazardAssistPenalty(
    assist.hazards.hintsUsed,
    assist.hazards.allAssistUsed
  );

  // Doğru cevap kümesi boş olan bölüm puanlanmaz; tavanı da toplamdan düşer.
  const hazardsScored = realHazards.length > 0;
  const selfScored = scenario.required_self.length > 0;
  const contractorScored = scenario.contractor_gaps.length > 0;

  const hazards = hazardsScored
    ? applyAssistToSection(hazardSection, SCORE_MAX.hazards, riskAssistPenalty)
    : asUnscoredSection(hazardSection);
  const self = selfScored
    ? applyAssistToSection(selfSection, SCORE_MAX.self, selfAssist.penalty)
    : asUnscoredSection(selfSection);
  const contractor = contractorScored
    ? applyAssistToSection(
        contractorSection,
        SCORE_MAX.contractor,
        contractorAssist.penalty
      )
    : asUnscoredSection(contractorSection);
  const operator: SectionResult = asUnscoredSection(operatorSection);
  const actions = applyAssistToSection(
    actionSection,
    SCORE_MAX.intervention,
    actionAssist.penalty
  );

  const riskRaw = hazards.rawScore ?? 0;
  const selfRaw = self.rawScore ?? 0;
  const contractorRaw = contractor.rawScore ?? 0;
  const interventionRaw = actions.rawScore ?? 0;
  const totalRaw = riskRaw + selfRaw + contractorRaw + interventionRaw;

  // Yalnızca puanlanan bölümlerin tavanı. Üç bölüm de doluysa 75 (eski davranış).
  const riskMax = hazardsScored ? SCORE_MAX.hazards : 0;
  const selfMax = selfScored ? SCORE_MAX.self : 0;
  const contractorMax = contractorScored ? SCORE_MAX.contractor : 0;
  const technicalMax = riskMax + selfMax + contractorMax;
  const totalMax = technicalMax + SCORE_MAX.intervention;

  const technical =
    technicalMax > 0
      ? Math.round(
          (clamp(riskRaw + selfRaw + contractorRaw, 0, technicalMax) /
            technicalMax) *
            100
        )
      : 0;

  const interventionPct =
    (clamp(interventionRaw, 0, SCORE_MAX.intervention) /
      SCORE_MAX.intervention) *
    100;
  // Saha diyaloğu yapıldıysa davranış puanının %30'unu oluşturur.
  const dialogueScore =
    dialogue && dialogue.total > 0
      ? Math.round((dialogue.correct / dialogue.total) * 100)
      : undefined;
  const eventScore = fieldEvent ? EVENT_SCORE[fieldEvent.verdict] : undefined;
  const parts = [
    { key: "mudahale" as const, label: "Müdahale kararı", score: interventionPct },
    ...(dialogueScore !== undefined ? [{ key: "diyalog" as const, label: "Saha diyaloğu", score: dialogueScore }] : []),
    ...(eventScore !== undefined ? [{ key: "olay" as const, label: "Anlık olay", score: eventScore }] : []),
  ];
  const weightSum = parts.reduce((sum, p) => sum + BEHAVIOR_WEIGHTS[p.key], 0);
  const behaviorParts = parts.map((p) => ({
    label: p.label,
    share: Math.round((BEHAVIOR_WEIGHTS[p.key] / weightSum) * 100),
    score: Math.round(p.score),
  }));
  let behavior = Math.round(
    parts.reduce((sum, p) => sum + p.score * (BEHAVIOR_WEIGHTS[p.key] / weightSum), 0)
  );

  const selfPrepUsed =
    selfAssist.penalty > 0 || assist.self.allAssistUsed;
  const contractorPrepUsed =
    contractorAssist.penalty > 0 || assist.contractor.allAssistUsed;
  const prepTabsWithAssist =
    (selfPrepUsed ? 1 : 0) + (contractorPrepUsed ? 1 : 0);
  const hasAutoSolution =
    selfPrepUsed ||
    contractorPrepUsed ||
    actionAssist.penalty > 0 ||
    assist.action.allAssistUsed ||
    assist.hazards.allAssistUsed;

  const behaviorCapped = heavyAssistShouldCap({
    hintsUsed: assist.hazards.hintsUsed,
    hasAutoSolution,
    prepTabsWithAssist,
  });
  if (behaviorCapped) {
    behavior = Math.min(behavior, BEHAVIOR_HEAVY_ASSIST_CAP);
  }

  const technicalNotes = [
    equipmentAssistNote({
      tab: "self",
      takCount: selfAssist.takCount,
      penalty: selfAssist.penalty,
      liveManualCount: selfAssist.liveManual.length,
      allAssistUsed: assist.self.allAssistUsed,
      indirectFullAssist: selfAssist.indirectFullAssist,
    }),
    equipmentAssistNote({
      tab: "contractor",
      takCount: contractorAssist.takCount,
      penalty: contractorAssist.penalty,
      liveManualCount: contractorAssist.liveManual.length,
      allAssistUsed: assist.contractor.allAssistUsed,
      indirectFullAssist: contractorAssist.indirectFullAssist,
    }),
    riskAssistPenalty > 0
      ? riskHelpNote(assist.hazards.hintsUsed, assist.hazards.allAssistUsed, riskAssistPenalty)
      : null,
  ].filter((note): note is string => Boolean(note));

  const behaviorNotes = buildBehaviorNotes({
    actions,
    actionNote: actionAssistNote({
      takCount: actionAssist.takCount,
      penalty: actionAssist.penalty,
      liveManualCount: actionAssist.liveManual.length,
      allAssistUsed: assist.action.allAssistUsed,
      indirectFullAssist: actionAssist.indirectFullAssist,
    }),
    behaviorCapped,
  });
  if (dialogue && dialogueScore !== undefined) {
    const share = behaviorParts.find((p) => p.label === "Saha diyaloğu")?.share ?? 0;
    behaviorNotes.push(
      `Saha diyaloğu: ${dialogue.correct}/${dialogue.total} konuşmada doğru yaklaşım. Davranış puanının %${share}'ini oluşturur.`
    );
  }
  if (fieldEvent) {
    const share = behaviorParts.find((p) => p.label === "Anlık olay")?.share ?? 0;
    behaviorNotes.push(
      `Anlık olay (${fieldEvent.title}): ${
        fieldEvent.verdict === "dogru"
          ? `doğru refleks, ${(fieldEvent.ms / 1000).toFixed(1)} sn`
          : fieldEvent.verdict === "gecikme"
            ? "süre doldu"
            : fieldEvent.verdict === "yetki"
              ? "yetki sınırı aşıldı"
              : "riskli karar"
      }. Davranış puanının %${share}'ini oluşturur.`
    );
  }

  const breakdown: ScoreBreakdown = {
    riskRaw,
    selfRaw,
    contractorRaw,
    interventionRaw,
    totalRaw,
    riskMax,
    selfMax,
    contractorMax,
    technicalMax,
    totalMax,
    riskAssistPenalty,
    selfAssistPenalty: selfAssist.penalty,
    contractorAssistPenalty: contractorAssist.penalty,
    interventionAssistPenalty: actionAssist.penalty,
    selfIndirectFull: selfAssist.indirectFullAssist,
    contractorIndirectFull: contractorAssist.indirectFullAssist,
    actionIndirectFull: actionAssist.indirectFullAssist,
    behaviorCapped,
    technicalNotes,
    behaviorNotes,
    dialogueScore,
    behaviorParts,
  };

  const categorySolutions =
    assist.self.takUsedCategoryIds.length +
    assist.contractor.takUsedCategoryIds.length +
    assist.action.takUsedCategoryIds.length;
  const fullSolutions =
    Number(assist.self.allAssistUsed) +
    Number(assist.contractor.allAssistUsed) +
    Number(assist.action.allAssistUsed) +
    Number(assist.hazards.allAssistUsed) +
    Number(selfAssist.indirectFullAssist) +
    Number(contractorAssist.indirectFullAssist) +
    Number(actionAssist.indirectFullAssist);

  const competencyScores: Record<string, number> = {};
  // totalMax 100 iken (bölümlerin hepsi puanlanıyorsa) bu ifade totalRaw'a eşittir.
  const competencyScore =
    totalMax > 0 ? Math.round((totalRaw / totalMax) * 100) : 0;
  for (const tag of scenario.competency_tags) {
    competencyScores[tag] = competencyScore;
  }

  return {
    slug: scenario.slug,
    technical,
    behavior,
    hintsUsed: assist.hazards.hintsUsed,
    categorySolutions,
    fullSolutions,
    hintPenalty: riskAssistPenalty,
    breakdown,
    sections: {
      hazards,
      self,
      contractor,
      operator,
      actions,
    },
    competencyScores,
    completedAt,
    ...(dialogue ? { dialogue } : {}),
    ...(fieldEvent ? { fieldEvent } : {}),
  };
}

function riskHelpNote(
  hintsUsed: number,
  allAssistUsed: boolean,
  penalty: number
): string {
  const parts: string[] = [];
  if (hintsUsed > 0) {
    parts.push(
      `${hintsUsed} kademeli ipucu (−${hintPenaltyTotal(hintsUsed)})`
    );
  }
  if (allAssistUsed) {
    parts.push("“Gerçek riskleri göster” yardımı (−8)");
  }
  return `Tehlike tanımada ${parts.join(" ve ")} kullandınız. Bu bölüme uygulanan yardım etkisi ${penalty} puandır.`;
}

function buildBehaviorNotes(input: {
  actions: SectionResult;
  actionNote: string | null;
  behaviorCapped: boolean;
}): string[] {
  const notes: string[] = [];
  const { actions } = input;
  const hitRate =
    actions.hits.length + actions.misses.length === 0
      ? 1
      : actions.hits.length / (actions.hits.length + actions.misses.length);

  if (hitRate >= 0.99) {
    notes.push("Müdahale doğruluğu: doğru bildirim ve kayıt adımlarını seçtiniz.");
  } else if (actions.hits.length > 0) {
    notes.push(
      "Müdahale doğruluğu: bir kısım doğru adımı seçtiniz; gözden kaçanlar gelişim alanınızdır."
    );
  } else {
    notes.push(
      "Müdahale doğruluğu: bu denemede doğru müdahale adımları henüz seçilmedi."
    );
  }

  if (actions.criticalExtras.length > 0) {
    notes.push(
      "Yetki sınırı: yetkiyi aşan veya bu bağlamda uygun olmayan bir adım seçildi. İşletme personeline doğrudan emir veya durdurma sizin yetkinizde değildir."
    );
  } else {
    notes.push("Yetki sınırı: bu denemede yetki aşımı seçilmedi.");
  }

  if (actions.misses.length > 0) {
    notes.push(
      "Kritik karar sırası: bildirim, durdurma veya kayıt adımlarından biri gözden kaçtı. Tespit, doğru kanala iletme ve kayıt birlikte okunur."
    );
  } else {
    notes.push(
      "Kritik karar sırası: seçmeniz gereken müdahale adımları tamamlandı."
    );
  }

  if (input.actionNote) notes.push(input.actionNote);
  if (input.behaviorCapped) {
    notes.push(
      "Yoğun otomatik yardım nedeniyle saha davranışı göstergesi 90 ile sınırlanmıştır. Bu bir başarısızlık değil; bağımsız karar alanını güçlendirmek için bir gelişim işaretidir."
    );
  }
  return notes;
}

/** Puanı kurumsal ve teşvik edici bir ifadeye çevirir. Geçti/kaldı yoktur. */
export function scoreBand(score: number): {
  label: string;
  tone: "strong" | "solid" | "developing";
} {
  if (score >= 80) return { label: "Güçlü", tone: "strong" };
  if (score >= 55) return { label: "Yeterli", tone: "solid" };
  return { label: "Gelişime açık", tone: "developing" };
}
