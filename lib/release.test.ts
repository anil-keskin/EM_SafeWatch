import { describe, expect, it } from "vitest";
import { hasEquipmentArt } from "@/components/EquipmentArt";
import { ACTIONS } from "@/content/actions";
import { EQUIPMENT_ITEMS } from "@/content/equipment";
import { ZONES } from "@/content/zones";
import { emptyScenarioAssist } from "@/lib/assist";
import { LOCAL_CONTENT, plannedScenarios, timeMachineScenarios, trainingScenarios } from "@/lib/data";
import { parseDraft, type ScenarioDraft } from "@/lib/draft";
import { isHelmet } from "@/lib/equipment-families";
import { isScenarioScorable } from "@/lib/scoring";

describe("veritabanı olmadan içerik", () => {
  const all = LOCAL_CONTENT.scenarios;

  it("30 eğitim ve 19 Zaman Makinesi senaryosu oynanabilir, hiçbiri 'Hazırlanıyor' değildir", () => {
    expect(trainingScenarios(all)).toHaveLength(30);
    expect(timeMachineScenarios(all)).toHaveLength(19);
    expect(plannedScenarios(all)).toHaveLength(0);
    expect(all.filter((s) => !isScenarioScorable(s)).map((s) => s.slug)).toEqual([]);
  });

  it("senaryolar yalnızca var olan bölge, ekipman ve aksiyon kodlarını kullanır", () => {
    const gear = new Set(EQUIPMENT_ITEMS.map((e) => e.code));
    const actions = new Set(ACTIONS.map((a) => a.code));
    const zones = new Set(ZONES.map((z) => z.id));
    const unknown = all.flatMap((s) => [
      ...(zones.has(s.zone_id) ? [] : [`${s.slug}: ${s.zone_id}`]),
      ...[...s.required_self, ...s.forbidden_self, ...s.contractor_gaps, ...s.operator_gaps]
        .filter((c) => !gear.has(c)).map((c) => `${s.slug}: ${c}`),
      ...[...s.correct_actions, ...s.wrong_actions]
        .filter((c) => !actions.has(c)).map((c) => `${s.slug}: ${c}`),
    ]);
    expect(unknown).toEqual([]);
  });

  it("aynı kart hem gerekli hem yasak olamaz; tek baret istenir", () => {
    const clash = all.flatMap((s) => [
      ...s.required_self.filter((c) => s.forbidden_self.includes(c)).map((c) => `${s.slug}: ${c}`),
      ...s.correct_actions.filter((c) => s.wrong_actions.includes(c)).map((c) => `${s.slug}: ${c}`),
      ...(s.required_self.filter(isHelmet).length > 1 ? [`${s.slug}: iki baret`] : []),
    ]);
    expect(clash).toEqual([]);
  });
});

it("her KKD kartının kendi çizimi vardır", () => {
  expect(EQUIPMENT_ITEMS.filter((e) => !hasEquipmentArt(e.code)).map((e) => e.code)).toEqual([]);
});

describe("yarım kalan deneme", () => {
  const draft: ScenarioDraft = {
    step: "decide", reached: 2,
    answers: { hazards: ["a"], self: ["baret_en397"], contractor: [], operator: [], action: [] },
    assist: emptyScenarioAssist(), usedKeys: [], activeTab: "self", seenTabs: ["self"], picks: [], eventResult: null,
  };
  it("kaydedilen taslağı aynen geri okur", () => {
    expect(parseDraft(JSON.stringify(draft))).toEqual(draft);
  });
  it("bozuk ya da eksik taslağı yok sayar", () => {
    for (const raw of [null, "", "{", "null", "[]", '{"step":"decide"}', JSON.stringify({ ...draft, step: "hile" })]) {
      expect(parseDraft(raw)).toBeNull();
    }
  });
});
