"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft";
import { isHelmet } from "@/lib/equipment-families";
import { ClipboardList, HardHat, MessagesSquare, TriangleAlert } from "lucide-react";
import DialogueStage from "@/components/DialogueStage";
import { buildDialogue, summarizeDialogue, type DialoguePick } from "@/lib/dialogue";
import FieldEventModal from "@/components/FieldEventModal";
import { buildFieldEvent, type FieldEventResult } from "@/lib/field-events";
import BriefingCard from "@/components/BriefingCard";
import DecisionPanel, {
  DECISION_TAB_ORDER,
  decisionTabShort,
  nextDecisionTab,
} from "@/components/DecisionPanel";
import HazardScene from "@/components/HazardScene";
import HintButton from "@/components/HintButton";
import SolutionAssist from "@/components/SolutionAssist";
import IncidentStoryIntro from "@/components/IncidentStoryIntro";
import TimeMachineBand from "@/components/TimeMachineBand";
import { useSafeWatchData, findScenario } from "@/lib/data";
import { isTimeMachine } from "@/lib/incident";
import {
  createHazardLayoutSeed,
  readHazardLayoutSeed,
  scatterHazards,
} from "@/lib/hazard-layout";
import { useProgress } from "@/lib/progress";
import {
  ALL_ASSIST_PENALTY,
  applyAllAssist,
  applyManualToggle,
  applyTakAssist,
  emptyScenarioAssist,
  nextHintPenalty,
  patchRole,
  roleOf,
} from "@/lib/assist";
import {
  evaluateScenario,
  isScenarioScorable,
} from "@/lib/scoring";
import {
  actionCodesInKind,
  codesInCategory,
  correctCodesForTab,
  fillExact,
  fillScope,
  isExactSolved,
  realHazardCodes,
} from "@/lib/solutions";
import type { DecisionTab, ScenarioAnswers } from "@/lib/types";

type Step = "brief" | "hazard" | "decide" | "talk";
const STEP_ORDER: Step[] = ["brief", "hazard", "decide", "talk"];
const IDLE_EVENT_MS = 25000;

const EMPTY_ANSWERS: ScenarioAnswers = {
  hazards: [],
  self: [],
  contractor: [],
  operator: [],
  action: [],
};

function toggle(list: string[], code: string): string[] {
  return list.includes(code)
    ? list.filter((c) => c !== code)
    : [...list, code];
}

export default function ScenarioPlayer({ slug }: { slug: string }) {
  const router = useRouter();
  const { zones, scenarios, categories, equipment } = useSafeWatchData();
  const { recordResult } = useProgress();

  const [step, setStepState] = useState<Step>("brief");
  const [eventOpen, setEventOpen] = useState(false);
  const [eventResult, setEventResult] = useState<FieldEventResult | null>(null);
  const [eventAfter, setEventAfter] = useState<"talk" | null>(null);
  const [reached, setReached] = useState(0);
  const [picks, setPicks] = useState<DialoguePick[]>([]);
  const [seenTabs, setSeenTabs] = useState<DecisionTab[]>(["self"]);
  const [resumed, setResumed] = useState(false);
  const [restored, setRestored] = useState(false);
  const setStep = (next: Step) => {
    setStepState(next);
    setReached((prev) => Math.max(prev, STEP_ORDER.indexOf(next)));
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  };
  const [answers, setAnswers] = useState<ScenarioAnswers>(EMPTY_ANSWERS);
  const [activeTab, setActiveTab] = useState<DecisionTab>("self");
  const [assist, setAssist] = useState(emptyScenarioAssist);
  const [usedKeys, setUsedKeys] = useState<Set<string>>(() => new Set());
  const [layoutSeed, setLayoutSeed] = useState<number | null>(null);

  const scenario = useMemo(
    () => findScenario(scenarios, slug),
    [scenarios, slug]
  );
  const zone = zones.find((z) => z.id === scenario?.zone_id);

  // Sayfa yenilenirse yarım kalan deneme kaldığı yerden sürer.
  useEffect(() => {
    const draft = loadDraft(slug);
    if (draft) {
      setStepState(draft.step);
      setReached(draft.reached);
      setAnswers(draft.answers);
      setAssist(draft.assist);
      setUsedKeys(new Set(draft.usedKeys));
      setActiveTab(draft.activeTab);
      setSeenTabs(draft.seenTabs);
      setPicks(draft.picks);
      setEventResult(draft.eventResult);
      setResumed(true);
    }
    setLayoutSeed(
      (draft && readHazardLayoutSeed(slug)) || createHazardLayoutSeed(slug)
    );
    setRestored(true);
  }, [slug]);

  useEffect(() => {
    if (!restored || reached === 0) return;
    saveDraft(slug, {
      step, reached, answers, assist, usedKeys: [...usedKeys],
      activeTab, seenTabs, picks, eventResult,
    });
  }, [restored, slug, step, reached, answers, assist, usedKeys, activeTab, seenTabs, picks, eventResult]);

  const restart = () => {
    clearDraft(slug);
    setAnswers(EMPTY_ANSWERS);
    setAssist(emptyScenarioAssist());
    setUsedKeys(new Set());
    setActiveTab("self");
    setSeenTabs(["self"]);
    setPicks([]);
    setEventResult(null);
    setEventOpen(false);
    setEventAfter(null);
    setReached(0);
    setResumed(false);
    setLayoutSeed(createHazardLayoutSeed(slug));
    setStep("brief");
  };

  const openTab = (tab: DecisionTab) => {
    setActiveTab(tab);
    setSeenTabs((prev) => (prev.includes(tab) ? prev : [...prev, tab]));
  };

  // "Durum değişti!": hazırlıkta 4 seçimden sonra ya da 25 sn hareketsizlikte bir kez.
  const selectionCount =
    answers.self.length + answers.contractor.length + answers.operator.length;
  const hasFieldEvent = useMemo(
    () => Boolean(scenario && buildFieldEvent(scenario)),
    [scenario]
  );
  useEffect(() => {
    if (step !== "decide" || !hasFieldEvent || eventResult || eventOpen) return;
    if (selectionCount >= 4) {
      setEventOpen(true);
      return;
    }
    // Gerçek hareketsizlik: okuyan, kaydıran ya da kart gezen oyuncu bölünmez.
    let t = window.setTimeout(() => setEventOpen(true), IDLE_EVENT_MS);
    const rearm = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => setEventOpen(true), IDLE_EVENT_MS);
    };
    const events = ["pointerdown", "pointermove", "keydown", "scroll"] as const;
    events.forEach((name) => window.addEventListener(name, rearm, { passive: true, capture: true }));
    return () => {
      window.clearTimeout(t);
      events.forEach((name) => window.removeEventListener(name, rearm, { capture: true }));
    };
  }, [step, hasFieldEvent, eventResult, eventOpen, selectionCount]);

  const sceneHazards = useMemo(() => {
    if (!scenario || layoutSeed == null) return [];
    return scatterHazards(scenario.hazards, layoutSeed);
  }, [scenario, layoutSeed]);

  if (!scenario) {
    return (
      <EmptyState
        title="Senaryo bulunamadı"
        body="Bu adrese ait bir senaryo yok. Saha seçiminden devam edebilirsiniz."
      />
    );
  }

  const handleToggle = (tab: DecisionTab, code: string) => {
    if (tab === "operator") {
      // İşletme tespiti yardımsız ve puansızdır; yalnızca kaydedilir.
      setAnswers((prev) => ({ ...prev, operator: toggle(prev.operator, code) }));
      return;
    }
    const wasSelected = answers[tab].includes(code);
    // Aynı anda tek baret takılır: yenisi eskisinin yerine geçer.
    const swapped =
      tab === "self" && !wasSelected && isHelmet(code)
        ? answers.self.filter(isHelmet)
        : [];
    setAnswers((prev) => ({
      ...prev,
      [tab]: toggle(prev[tab].filter((c) => !swapped.includes(c)), code),
    }));
    setAssist((prev) => {
      let role = roleOf(prev, tab);
      for (const old of swapped) role = applyManualToggle(role, old, true);
      return patchRole(prev, tab, applyManualToggle(role, code, wasSelected));
    });
  };

  const handleHazardToggle = (code: string) => {
    setAnswers((prev) => ({ ...prev, hazards: toggle(prev.hazards, code) }));
  };

  const dialogueRounds = buildDialogue(scenario, equipment);
  const fieldEvent = buildFieldEvent(scenario);

  // Olay bir kez, hazırlık sırasında araya girer; değerlendirmeden önce mutlaka çıkar.
  const proceedToTalk = () =>
    dialogueRounds.length > 0 ? setStep("talk") : handleEvaluate();
  const handleDecideNext = () => {
    if (fieldEvent && !eventResult) {
      setEventAfter("talk");
      setEventOpen(true);
      return;
    }
    proceedToTalk();
  };

  const handleEvaluate = (finalPicks: DialoguePick[] = []) => {
    if (!isScenarioScorable(scenario)) return;
    const result = evaluateScenario(
      scenario,
      answers,
      assist,
      equipment,
      // Atlanan turlar puana girmez; verilmiş cevaplar girer.
      finalPicks.length > 0
        ? summarizeDialogue(
            dialogueRounds.filter((r) => finalPicks.some((p) => p.roundId === r.id)),
            finalPicks
          )
        : undefined,
      eventResult ?? undefined
    );
    recordResult(scenario, result);
    clearDraft(slug);
    setRestored(false);
    router.push(`/sonuc/${scenario.slug}`);
  };

  const markUsed = (key: string) => {
    setUsedKeys((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  };

  const handleFillScope = (tab: DecisionTab, scopeId: string) => {
    if (tab === "operator") return;
    const correct = correctCodesForTab(scenario, tab);
    const scopeCodes =
      tab === "action"
        ? actionCodesInKind(scopeId)
        : codesInCategory(equipment, scopeId);
    const key = tab === "action" ? `action:kind:${scopeId}` : `${tab}:cat:${scopeId}`;
    const filledCodes = correct.filter((code) => scopeCodes.includes(code));
    setAnswers((prev) => ({
      ...prev,
      [tab]: fillScope(prev[tab], correct, scopeCodes),
    }));
    setAssist((prev) =>
      patchRole(prev, tab, applyTakAssist(roleOf(prev, tab), scopeId, filledCodes))
    );
    markUsed(key);
  };

  const handleFillTab = (tab: DecisionTab) => {
    if (tab === "operator") return;
    const correct = correctCodesForTab(scenario, tab);
    setAnswers((prev) => ({
      ...prev,
      [tab]: fillExact(correct),
    }));
    setAssist((prev) =>
      patchRole(prev, tab, applyAllAssist(roleOf(prev, tab), correct))
    );
    markUsed(`${tab}:all`);
  };

  const handleFillHazards = () => {
    setAnswers((prev) => ({
      ...prev,
      hazards: fillExact(realHazardCodes(scenario)),
    }));
    setAssist((prev) =>
      prev.hazards.allAssistUsed
        ? prev
        : { ...prev, hazards: { ...prev.hazards, allAssistUsed: true } }
    );
    markUsed("hazards:all");
  };

  const correctByTab = {
    self: correctCodesForTab(scenario, "self"),
    contractor: correctCodesForTab(scenario, "contractor"),
    operator: correctCodesForTab(scenario, "operator"),
    action: correctCodesForTab(scenario, "action"),
  };

  const handleNextTab = () => {
    openTab(nextDecisionTab(activeTab));
    requestAnimationFrame(() => {
      document
        .getElementById("decision-panel")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const scorable = isScenarioScorable(scenario);

  const totalSelections =
    answers.self.length + answers.contractor.length + answers.action.length;
  const unseenTabs = DECISION_TAB_ORDER.filter((tab) => !seenTabs.includes(tab));
  const isLastTab =
    activeTab === DECISION_TAB_ORDER[DECISION_TAB_ORDER.length - 1];
  const readyToFinish = isLastTab || unseenTabs.length === 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <StepBar step={step} reached={reached} onStep={setStep} />
        </div>
        {step !== "brief" && (
          <HintButton
            hints={scenario.hints}
            used={assist.hazards.hintsUsed}
            onReveal={() =>
              setAssist((prev) => ({
                ...prev,
                hazards: {
                  ...prev.hazards,
                  hintsUsed: Math.min(prev.hazards.hintsUsed + 1, scenario.hints.length),
                },
              }))
            }
            nextPenalty={nextHintPenalty(assist.hazards.hintsUsed)}
          />
        )}
      </div>

      {resumed && (
        <div className="sw-rise flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm text-sky-900" role="status">
          <span className="min-w-0 flex-1">Yarım kalan denemeniz açıldı; kaldığınız yerden devam edebilirsiniz.</span>
          <button type="button" onClick={restart} className="min-h-9 rounded-lg px-2 font-semibold underline underline-offset-2">
            Baştan başla
          </button>
          <button type="button" onClick={() => setResumed(false)} className="min-h-9 rounded-lg px-2 font-semibold">
            Tamam
          </button>
        </div>
      )}

      {step === "brief" && (
        <>
          {isTimeMachine(scenario) && (
            <>
              <TimeMachineBand incidentDate={scenario.incident_date} />
              <IncidentStoryIntro slug={scenario.slug} />
            </>
          )}
          <BriefingCard
            title={scenario.title}
            zoneId={scenario.zone_id}
            zoneName={zone?.name ?? ""}
            briefing={scenario.briefing}
            actors={scenario.actors}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="sw-btn-primary"
              onClick={() => setStep("hazard")}
            >
              Sahaya Çık
            </button>
            <Link href={isTimeMachine(scenario) ? "/zaman-makinesi" : "/saha"} className="sw-btn-ghost">
              {isTimeMachine(scenario) ? "Olay Listesine Dön" : "Saha Seçimine Dön"}
            </Link>
          </div>
        </>
      )}

      {eventOpen && fieldEvent && (
        <FieldEventModal
          event={fieldEvent}
          onDone={(r) => {
            setEventResult(r);
            setEventOpen(false);
            if (eventAfter === "talk") {
              setEventAfter(null);
              proceedToTalk();
            }
          }}
        />
      )}

      {step === "talk" && (
        <div className="mx-auto max-w-3xl">
          <DialogueStage
            rounds={dialogueRounds}
            picks={picks}
            onPick={(pick) =>
              setPicks((prev) =>
                prev.some((p) => p.roundId === pick.roundId) ? prev : [...prev, pick]
              )
            }
            onFinish={() => handleEvaluate(picks)}
            onSkip={() => handleEvaluate(picks)}
          />
        </div>
      )}

      {step !== "brief" && step !== "talk" && (
        <div className="mx-auto max-w-4xl space-y-4">
          {step === "hazard" && (
          <div className="space-y-4">
            <div className="sw-card overflow-hidden p-4">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-erd-gray">
                    {zone?.name}
                  </p>
                  <h1 className="text-lg font-bold text-erd-charcoal">
                    {scenario.title}
                  </h1>
                </div>
                <span className="rounded-lg bg-erd-light px-2.5 py-1 text-xs font-semibold text-erd-gray">
                  {answers.hazards.length} risk işaretlendi
                </span>
              </div>

              {scenario.hazards.length > 0 && (
                <>
                  <p className="mb-3 text-xs leading-relaxed text-erd-gray">
                    Görev kartındaki koşullara göre bu işte <strong>gerçekten var
                    olan</strong> riskleri seçin. Listedeki bazı gözlemler bu
                    sahada geçerli değildir — onları seçmek puan düşürür.
                  </p>
                  <details className="mb-3 rounded-xl border border-erd-line bg-erd-light/50 px-3.5 py-2.5 text-xs leading-relaxed text-erd-charcoal">
                    <summary className="cursor-pointer font-semibold text-erd-charcoal">
                      Saha koşullarını tekrar göster
                    </summary>
                    <dl className="mt-2 grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
                      {(
                        [
                          ["Görev", scenario.briefing.gorev],
                          ["İşletme", scenario.briefing.isletme_faaliyeti],
                          ["Yüklenici", scenario.briefing.yuklenici_faaliyeti],
                          ["Hava / ortam", scenario.briefing.hava],
                          ["İş izni", scenario.briefing.is_izni],
                          ["Gaz", scenario.briefing.gaz],
                          ["Sıcaklık", scenario.briefing.sicaklik],
                          ["Yükseklik / kot", scenario.briefing.yukseklik],
                          ["Özel durum", scenario.briefing.ozel_not],
                        ] as const
                      )
                        .filter(([, value]) => Boolean(value))
                        .map(([label, value]) => (
                          <div key={label}>
                            <dt className="font-semibold text-erd-gray">{label}</dt>
                            <dd>{value}</dd>
                          </div>
                        ))}
                    </dl>
                  </details>
                </>
              )}

              <HazardScene
                zoneId={scenario.zone_id}
                slug={scenario.slug}
                hazards={sceneHazards}
                selected={answers.hazards}
                onToggle={handleHazardToggle}
              />

              {scenario.hazards.length > 0 && (
                <div className="mt-4">
                  <SolutionAssist
                    fillAllLabel="Gerçek riskleri göster"
                    onFillAll={handleFillHazards}
                    fillAllDisabled={isExactSolved(
                      answers.hazards,
                      realHazardCodes(scenario)
                    )}
                    fillAllUsed={usedKeys.has("hazards:all")}
                    categoryPenalty={0}
                    fullPenalty={ALL_ASSIST_PENALTY}
                    note="Yanlış (sahada olmayan) riski seçmek puan düşürür. “Gerçek riskleri göster” hepsini sizin yerinize işaretler (−8). Sağ üstteki İpucu düğmesi ayrıdır (−2 / −3 / −5); risk yardımının tavanı 15 puandır."
                  />
                </div>
              )}

              {step === "hazard" && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="sw-btn-primary"
                    onClick={() => setStep("decide")}
                  >
                    Hazırlık ve Denetime Geç
                  </button>
                  <button
                    type="button"
                    className="sw-btn-ghost"
                    onClick={() => setStep("brief")}
                  >
                    Görev Kartına Dön
                  </button>
                </div>
              )}
            </div>


          </div>
          )}

          {step === "decide" && (
            <div className="space-y-4">
              <div className="sw-card flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-erd-gray">
                    {zone?.name} · İşaretlediğiniz riskler
                  </p>
                  <h1 className="text-lg font-bold text-erd-charcoal">{scenario.title}</h1>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {sceneHazards
                      .filter((h) => answers.hazards.includes(h.code))
                      .map((h) => (
                        <li
                          key={h.code}
                          className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-erd-red"
                        >
                          {h.label}
                        </li>
                      ))}
                    {answers.hazards.length === 0 && (
                      <li className="text-xs text-erd-gray">Henüz risk işaretlemediniz.</li>
                    )}
                  </ul>
                </div>
                <button
                  type="button"
                  className="sw-btn-ghost shrink-0"
                  onClick={() => setStep("hazard")}
                >
                  Riskleri düzenle
                </button>
              </div>
              <DecisionPanel
                activeTab={activeTab}
                onTabChange={openTab}
                answers={answers}
                onToggle={handleToggle}
                categories={categories}
                equipment={equipment}
                actors={scenario.actors}
                correctByTab={correctByTab}
                usedKeys={usedKeys}
                onFillScope={handleFillScope}
                onFillTab={handleFillTab}
              />

              <div className="sw-card sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-20 flex flex-wrap items-center gap-2 p-2 shadow-lg sm:gap-3 sm:p-4 lg:bottom-4">
                <div className={`min-w-0 flex-1 ${scorable ? "hidden sm:block" : ""}`}>
                  <p className="text-sm font-semibold text-erd-charcoal">
                    {!scorable
                      ? "Bu senaryo henüz puanlanamaz"
                      : unseenTabs.length > 0
                        ? `Bakmadığınız sekme: ${unseenTabs.map(decisionTabShort).join(", ")}`
                        : "Sahada konuşmaya hazırsınız"}
                  </p>
                  <p className="hidden text-xs text-erd-gray sm:block">
                    {scorable
                      ? `${totalSelections} karar, ${answers.hazards.length} risk işaretlediniz. Sonuçtan sonra tekrar deneyebilirsiniz.`
                      : "Görev içeriği henüz doldurulmamış. Puan şişmesini önlemek için değerlendirme kapalıdır."}
                  </p>
                </div>
                <div className="flex w-full shrink-0 gap-2 sm:w-auto">
                  {!isLastTab && (
                    <button
                      type="button"
                      className={`${readyToFinish ? "sw-btn-ghost" : "sw-btn-primary order-2"} min-h-11 flex-1 px-3 py-2.5 text-sm sm:flex-none`}
                      onClick={handleNextTab}
                    >
                      Sıradaki: {decisionTabShort(nextDecisionTab(activeTab))}
                    </button>
                  )}
                  <button
                    type="button"
                    className={`${readyToFinish ? "sw-btn-primary" : "sw-btn-ghost"} min-h-11 flex-1 px-3 py-2.5 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none`}
                    onClick={handleDecideNext}
                    disabled={!scorable}
                  >
                    {dialogueRounds.length > 0 ? "Sahada Konuş →" : "Değerlendir"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StepBar({
  step,
  reached,
  onStep,
}: {
  step: Step;
  /** Ulaşılan en ileri adım; daha ilerisi sırası gelmeden açılmaz. */
  reached: number;
  onStep: (s: Step) => void;
}) {
  const steps: Array<{ id: Step; label: string; icon: typeof ClipboardList }> = [
    { id: "brief", label: "1. Görev Kartı", icon: ClipboardList },
    { id: "hazard", label: "2. Tehlike Tanıma", icon: TriangleAlert },
    { id: "decide", label: "3. Hazırlık ve Denetim", icon: HardHat },
    { id: "talk", label: "4. Saha Diyaloğu", icon: MessagesSquare },
  ];
  const navRef = useRef<HTMLElement>(null);

  // Mobilde aktif adım görünür kalsın (yatay kaydırma, sayfa kaydırılmaz).
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>("[data-active='true']");
    if (nav && active) nav.scrollTo({ left: active.offsetLeft - 8, behavior: "smooth" });
  }, [step]);

  return (
    <nav ref={navRef} aria-label="Senaryo adımları" className="flex gap-1.5 overflow-x-auto">
      {steps.map((s, index) => {
        const active = s.id === step;
        const visited = index <= reached;
        const Icon = s.icon;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onStep(s.id)}
            disabled={!visited}
            aria-current={active ? "step" : undefined}
            title={visited ? undefined : "Önce sıradaki adımı tamamlayın"}
            data-active={active}
            className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs disabled:cursor-not-allowed font-semibold transition-colors ${
              active
                ? "bg-erd-red text-white"
                : visited
                  ? "bg-erd-charcoal text-white"
                  : "bg-white text-erd-gray border border-erd-line"
            }`}
          >
            <Icon
              size={16}
              strokeWidth={1.7}
              fill="currentColor"
              fillOpacity={0.32}
            />
            {s.label}
          </button>
        );
      })}
    </nav>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="sw-card p-8 text-center">
      <h1 className="text-xl font-bold text-erd-charcoal">{title}</h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-erd-gray">
        {body}
      </p>
      <div className="mt-5 flex justify-center gap-2">
        <Link href="/saha" className="sw-btn-primary">
          Saha Seçimi
        </Link>
        <Link href="/" className="sw-btn-ghost">
          Ana Menü
        </Link>
      </div>
    </div>
  );
}
