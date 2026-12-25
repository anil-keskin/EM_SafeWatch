"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, History, Info } from "lucide-react";
import AppIcon, { FilledIcon } from "@/components/AppIcon";
import CircularProgress from "@/components/CircularProgress";
import IncidentScene, { hasIncidentScene } from "@/components/IncidentScene";
import PageShell from "@/components/PageShell";
import { competencyLabel } from "@/content/scenarios";
import { incidentStory } from "@/content/time-machine";
import { timeMachineScenarios, useSafeWatchData } from "@/lib/data";
import {
  formatIncidentDate,
  riskTags,
  timeTravelLabel,
} from "@/lib/incident";
import { completedIn, useProgress } from "@/lib/progress";
import type { ProgressMap, Scenario } from "@/lib/types";

/**
 * Zaman Makinesi liste ekranı.
 *
 * Bölge kartı yoktur: havuz açık uçludur ve kronolojik listelenir (en yeni
 * üstte). Olayın gerçek adı cevabı ele verdiği için yalnızca çözülen kartta
 * görünür.
 */
const FILTERS = [
  { id: "hepsi", label: "Tümü" },
  { id: "bekleyen", label: "Bekleyen" },
  { id: "cozulen", label: "Çözülen" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];

export default function ZamanMakinesiPage() {
  const { scenarios } = useSafeWatchData();
  const { progress } = useProgress();

  const incidents = useMemo(
    () => timeMachineScenarios(scenarios),
    [scenarios]
  );

  const total = incidents.length;
  const done = completedIn(progress, incidents);
  const [filter, setFilter] = useState<Filter>("hepsi");
  const counts: Record<Filter, number> = { hepsi: total, bekleyen: total - done, cozulen: done };
  const shown = incidents.filter((s) => {
    if (filter === "hepsi") return true;
    return (progress[s.slug]?.status === "tamamlandi") === (filter === "cozulen");
  });

  return (
    <PageShell>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight text-erd-charcoal">
            <span className="h-7 w-1 rounded-full bg-erd-red" aria-hidden="true" />
            <AppIcon icon={History} tone="crane" size="sm" />
            Zaman Makinesi
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-erd-gray">
            Sahada yaşanmış {total > 0 ? `${total} olayın` : "olayların"} bir gün
            öncesine dön. Henüz kimse yaralanmadı. İşareti fark edebilir misin?
          </p>
        </div>

        {total > 0 && (
          <div className="flex items-center gap-3">
            <CircularProgress value={done} total={total} size={56} />
            <div>
              <p className="text-xs font-medium text-erd-gray">Tamamlanan</p>
              <p className="text-2xl font-bold tabular-nums text-erd-red">
                {done} / {total}
              </p>
            </div>
          </div>
        )}
      </div>

      {total === 0 ? (
        <div className="sw-card mt-6 p-8 text-center">
          <h2 className="text-lg font-bold text-erd-charcoal">
            Henüz yayında olay yok
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-erd-gray">
            Yaşanmış olaylardan türetilen senaryolar yayına alındığında burada
            kronolojik olarak listelenecek.
          </p>
          <Link href="/saha" className="sw-btn-primary mt-5">
            Saha Seçimine Git
          </Link>
        </div>
      ) : (
        <>
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Olayları süz">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`min-h-11 rounded-xl border px-4 text-sm font-semibold tabular-nums transition-colors ${
                filter === f.id
                  ? "border-erd-charcoal bg-erd-charcoal text-white"
                  : "border-erd-line bg-white text-erd-charcoal hover:border-erd-gray"
              }`}
            >
              {f.label} ({counts[f.id]})
            </button>
          ))}
        </div>
        {shown.length === 0 && (
          <p className="sw-card mt-4 p-6 text-sm text-erd-gray" role="status">
            {filter === "cozulen"
              ? "Henüz çözdüğünüz olay yok. “Tümü”nden bir gün seçip başlayın."
              : "Bekleyen olay kalmadı; hepsini çözdünüz."}
          </p>
        )}
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {shown.map((scenario) => (
            <IncidentCard
              key={scenario.slug}
              scenario={scenario}
              progress={progress}
            />
          ))}
        </ul>
        </>
      )}

      <p className="mt-6 flex items-start gap-2 text-xs leading-snug text-erd-gray">
        <FilledIcon icon={Info} tone="kkd" size={16} className="mt-0.5" />
        Olaylar gerçektir; bir gün öncesinin hikâyesi ve konuşmaları eğitim için
        kurgulanmıştır. Kişi, sicil veya firma bilgisi içermez. Eğitim müfredatındaki 30 senaryodan ayrı sayılır.
      </p>
    </PageShell>
  );
}

function IncidentCard({
  scenario,
  progress,
}: {
  scenario: Scenario;
  progress: ProgressMap;
}) {
  const entry = progress[scenario.slug];
  const isDone = entry?.status === "tamamlandi";
  const tags = riskTags(scenario, competencyLabel);
  const story = incidentStory(scenario.slug);

  return (
    <li className="sw-card flex flex-col overflow-hidden [contain-intrinsic-size:auto_26rem] [content-visibility:auto]">
      <div className="relative h-44 bg-erd-charcoal sm:h-60">
        {hasIncidentScene(scenario.slug) && <IncidentScene slug={scenario.slug} />}
        <span className="absolute left-3 top-3 rounded-lg bg-erd-charcoal/90 px-2.5 py-1 text-xs font-bold tabular-nums text-white">
          Olay: {formatIncidentDate(scenario.incident_date)}
        </span>
        {isDone && (
          <span className="absolute right-3 top-3 rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-bold text-white">
            ✓ Çözüldü
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        {scenario.incident_unit && (
          <p className="text-xs font-medium text-erd-gray">{scenario.incident_unit}</p>
        )}
        <h2 className="mt-1 text-lg font-bold leading-snug text-erd-charcoal">
          {scenario.title}
        </h2>
        {story && (
          <p className="mt-1.5 text-sm leading-relaxed text-erd-charcoal">{story.hook}</p>
        )}
        {isDone && story?.revealTitle && (
          <p className="mt-2 text-sm text-erd-gray">
            Ertesi gün: <strong className="text-erd-charcoal">{story.revealTitle}</strong>
          </p>
        )}

        {tags.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <li
                key={tag}
                className="rounded-lg border border-erd-line bg-erd-light px-2.5 py-1 text-[11px] font-medium text-erd-gray"
              >
                {tag}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
          <Link
            href={`/senaryo/${scenario.slug}`}
            aria-label={`${scenario.title}: ${timeTravelLabel(scenario.incident_date)}`}
            className={`${isDone ? "sw-btn-ghost" : "sw-btn-primary"} inline-flex items-center gap-1.5`}
          >
            {timeTravelLabel(scenario.incident_date)}
            <ChevronRight size={16} strokeWidth={2} />
          </Link>
          {entry && (
            <span className="text-xs font-semibold tabular-nums text-erd-gray">
              En iyi: {entry.best_technical}/{entry.best_behavior}
            </span>
          )}
        </div>
      </div>
    </li>
  );
}
