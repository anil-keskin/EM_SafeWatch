import type { DialoguePick } from "@/lib/dialogue";
import type { FieldEventResult } from "@/lib/field-events";
import type { DecisionTab, ScenarioAnswers, ScenarioAssistState } from "@/lib/types";

/**
 * Yarım kalan deneme. Yalnızca bu sekmede (sessionStorage) tutulur; sunucuya
 * gitmez, sekme kapanınca silinir, kişisel veri içermez.
 */
export interface ScenarioDraft {
  step: "brief" | "hazard" | "decide" | "talk";
  reached: number;
  answers: ScenarioAnswers;
  assist: ScenarioAssistState;
  usedKeys: string[];
  activeTab: DecisionTab;
  seenTabs: DecisionTab[];
  picks: DialoguePick[];
  eventResult: FieldEventResult | null;
}

const PREFIX = "safewatch:draft:v1:";
const STEPS = ["brief", "hazard", "decide", "talk"];

export function parseDraft(raw: string | null): ScenarioDraft | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Partial<ScenarioDraft> | null;
    const a = d?.answers;
    const ok =
      d &&
      STEPS.includes(d.step ?? "") &&
      typeof d.reached === "number" &&
      a &&
      [a.hazards, a.self, a.contractor, a.operator, a.action].every(Array.isArray) &&
      d.assist?.hazards &&
      d.assist.self &&
      d.assist.contractor &&
      d.assist.action &&
      Array.isArray(d.usedKeys) &&
      Array.isArray(d.seenTabs) &&
      Array.isArray(d.picks) &&
      typeof d.activeTab === "string";
    return ok ? ({ ...d, eventResult: d.eventResult ?? null } as ScenarioDraft) : null;
  } catch {
    return null;
  }
}

export function loadDraft(slug: string): ScenarioDraft | null {
  try {
    return parseDraft(sessionStorage.getItem(PREFIX + slug));
  } catch {
    return null;
  }
}

export function saveDraft(slug: string, draft: ScenarioDraft): void {
  try {
    sessionStorage.setItem(PREFIX + slug, JSON.stringify(draft));
  } catch {
    /* gizli tarama / kota: taslak olmadan devam */
  }
}

export function clearDraft(slug: string): void {
  try {
    sessionStorage.removeItem(PREFIX + slug);
  } catch {
    /* yok sayılır */
  }
}
