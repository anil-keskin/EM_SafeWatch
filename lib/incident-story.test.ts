import { describe, expect, it } from "vitest";
import { hasIncidentScene } from "@/components/IncidentScene";
import { EQUIPMENT_ITEMS } from "@/content/equipment";
import { TIME_MACHINE_SCENARIOS } from "@/content/scenarios";
import { incidentStory } from "@/content/time-machine";
import { buildDialogue } from "@/lib/dialogue";
import { buildFieldEvent } from "@/lib/field-events";

const rows = TIME_MACHINE_SCENARIOS.map((s) => [s.slug, s, incidentStory(s.slug)!] as const);
const fold = (t: string) => t.toLocaleLowerCase("tr");

describe("Zaman Makinesi hikâyeleri", () => {
  it.each(rows)("%s: hikâye, sahne ve olayı doğuran işaret tamam", (slug, s, story) => {
    expect(story).toBeDefined();
    expect(hasIncidentScene(slug)).toBe(true);
    expect(story.scenes).toHaveLength(3);
    expect(s.hazards.find((h) => h.code === story.critical)?.is_real).toBe(true);
    expect(new Set(s.hazards.map((h) => h.code)).size).toBe(s.hazards.length);
    expect(s.hazards.every((h) => h.label && h.explanation)).toBe(true);
  });

  it.each(rows)("%s: her karar anında tek doğru seçenek vardır", (_slug, s) => {
    const event = buildFieldEvent(s)!;
    const rounds = buildDialogue(s, EQUIPMENT_ITEMS);
    expect(event).not.toBeNull();
    expect(rounds.length).toBeGreaterThanOrEqual(3);
    for (const { options } of [event, ...rounds]) {
      expect(options.filter((o) => o.verdict === "dogru")).toHaveLength(1);
      expect(new Set(options.map((o) => o.id)).size).toBe(options.length);
    }
    expect(JSON.stringify(rounds)).not.toMatch(/undefined|"reply":""/);
  });

  it.each(rows)("%s: gerçek ad, yaralanma ve sonuç oyun sırasında ele verilmez", (_slug, s, story) => {
    if (!story.revealTitle) return;
    const before = fold(JSON.stringify([s.title, s.briefing, s.hazards, s.hints, story.hook, story.scenes, story.event, story.talk]));
    expect(before).not.toContain(fold(story.revealTitle));
    expect(before).not.toContain(fold(story.injury!));
    expect(before).not.toContain("ertesi gün");
  });

  it("doğru seçenek hep aynı sırada durmaz", () => {
    const places = new Set(rows.map(([, s]) => buildFieldEvent(s)!.options.findIndex((o) => o.verdict === "dogru")));
    expect(places.size).toBeGreaterThan(1);
  });

  it("hikâyelerde kişi, sicil, saat ya da firma bilgisi yoktur", () => {
    const text = JSON.stringify(rows.map(([, s, story]) => [s, story]));
    expect(text).not.toMatch(/sicil|A\.Ş|Ltd|\b\d{2}[:.]\d{2}\b(?!\.)/i);
    expect(text).not.toMatch(/\b\d{5,}\b/);
  });
});
