"use client";

import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  ChevronRight,
  History,
  Play,
} from "lucide-react";
import AppIcon from "@/components/AppIcon";
import FeedbackForm from "@/components/FeedbackForm";
import IncidentScene from "@/components/IncidentScene";
import SceneBackdrop from "@/components/SceneBackdrop";
import TorchHero from "@/components/TorchHero";
import PrinciplesBar from "@/components/PrinciplesBar";
import {
  findScenario,
  timeMachineScenarios,
  trainingScenarios,
  useSafeWatchData,
} from "@/lib/data";
import { incidentStory } from "@/content/time-machine";
import { tabGlyph } from "@/lib/icon-theme";
import { timeTravelLabel } from "@/lib/incident";
import { useAuth } from "@/lib/auth";
import { completedIn, useProgress } from "@/lib/progress";
import type { DecisionTab } from "@/lib/types";

const METHODOLOGY: Array<{
  id: DecisionTab;
  title: string;
  body: string;
}> = [
  {
    id: "self",
    title: "Ben ne kullanmalıyım?",
    body: "Kendi KKD ve hazırlığını doğru seç.",
  },
  {
    id: "contractor",
    title: "Yüklenici ne kullanmalı?",
    body: "Yüklenicinin eksiklerini belirle.",
  },
  {
    id: "operator",
    title: "İşletmede ne eksik?",
    body: "İşletme uygunsuzluklarını analiz et.",
  },
  {
    id: "action",
    title: "Nasıl müdahale etmeliyim?",
    body: "Doğru kişiye doğru talimatı ver.",
  },
];

export default function HomePage() {
  const { scenarios, zones } = useSafeWatchData();
  const { progress } = useProgress();
  const { displayName, user } = useAuth();

  // "30 Senaryo" metriği yalnızca eğitim havuzunu sayar; Zaman Makinesi
  // senaryoları bu sayıyı ve ilerleme çubuğunu etkilemez.
  const training = trainingScenarios(scenarios);
  const timeMachine = timeMachineScenarios(scenarios);
  const total = training.length;
  const done = completedIn(progress, training);
  const completed = Object.values(progress).filter(
    (entry) => entry.status === "tamamlandi"
  );
  const avgTechnical =
    completed.length > 0
      ? Math.round(
          completed.reduce((sum, entry) => sum + entry.best_technical, 0) /
            completed.length
        )
      : null;
  const avgBehavior =
    completed.length > 0
      ? Math.round(
          completed.reduce((sum, entry) => sum + entry.best_behavior, 0) /
            completed.length
        )
      : null;

  const lastCompleted = Object.entries(progress)
    .filter(([, entry]) => entry.status === "tamamlandi")
    .sort((a, b) => b[1].updated_at.localeCompare(a[1].updated_at))[0];
  const lastTitle = lastCompleted
    ? findScenario(scenarios, lastCompleted[0])?.title ?? lastCompleted[0]
    : null;

  const lastSlug = Object.entries(progress).sort((a, b) =>
    b[1].updated_at.localeCompare(a[1].updated_at)
  )[0]?.[0];

  const nextScenario =
    training.find((s) => !progress[s.slug]) ?? training[0];

  // Yarım kalan deneme varsa oraya, yoksa sıradaki görülmemiş göreve gidilir.
  const lastScenario = lastSlug ? findScenario(scenarios, lastSlug) : undefined;
  const resume =
    lastScenario && progress[lastScenario.slug]?.status !== "tamamlandi"
      ? lastScenario
      : nextScenario;
  const started = Object.keys(progress).length > 0;
  const incident = timeMachine.find((s) => !progress[s.slug]) ?? timeMachine[0];

  const zoneCards = zones
    .slice()
    .sort((a, b) => a.order_index - b.order_index)
    .map((zone) => {
      const list = training
        .filter((s) => s.zone_id === zone.id)
        .sort((a, b) => a.order_index - b.order_index);
      const zoneDone = list.filter((s) => progress[s.slug]).length;
      const next = list.find((s) => !progress[s.slug]) ?? list[0];
      return { zone, total: list.length, done: zoneDone, next };
    })
    .filter((z) => z.total > 0);

  return (
    <div className="bg-erd-canvas">
      <TorchHero>
        {user && (
          <p className="sw-rise mb-3 text-sm font-semibold text-white/80">Hoş geldin, {displayName}</p>
        )}
        <h1 className="max-w-xl text-[2.75rem] font-black leading-[1.03] tracking-tight sm:text-6xl lg:text-7xl">
          <span className="sw-rise block">Sahaya çık.</span>
          <span className="sw-rise block text-amber-300" style={{ animationDelay: "140ms" }}>Riski gör.</span>
          <span className="sw-rise block" style={{ animationDelay: "280ms" }}>Kazayı önle.</span>
        </h1>
        <p className="sw-rise mt-4 max-w-sm text-base leading-relaxed text-white/80" style={{ animationDelay: "420ms" }}>
          Bugün sahanın gözü sensin. Eksik KKD’yi yakala, tehlikeyi gör, işi güvenle bitir.
        </p>
        <div className="sw-rise mt-6 flex flex-wrap items-center gap-3" style={{ animationDelay: "520ms" }}>
          <Link
            href={resume ? `/senaryo/${resume.slug}` : "/saha"}
            className="group inline-flex items-center gap-2.5 rounded-2xl bg-erd-red px-6 py-3.5 text-base font-bold text-white transition-colors hover:bg-erd-red-dark"
          >
            <Play size={20} fill="currentColor" />
            {started ? "Vardiyaya devam et" : "Vardiyaya Başla"}
            <ChevronRight size={18} className="transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="/zaman-makinesi"
            className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-[#060a13]/70 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/15"
          >
            <History size={18} /> Zaman Makinesi
          </Link>
        </div>
        {resume && (
          <p className="sw-rise mt-3 text-sm text-white/70" style={{ animationDelay: "600ms" }}>
            {started ? "Sıradaki görev" : "İlk görev"}: {resume.title}
          </p>
        )}
        {completed.length > 0 && (
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
            {[
              { k: "Tamamlanan", v: `${done}/${total}` },
              { k: "Teknik doğruluk", v: `%${avgTechnical}` },
              { k: "Saha davranışı", v: `%${avgBehavior}` },
            ].map((m) => (
              <div key={m.k}>
                <dt className="text-xs text-white/65">{m.k}</dt>
                <dd className="text-2xl font-bold tabular-nums">{m.v}</dd>
              </div>
            ))}
          </dl>
        )}
      </TorchHero>

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
        {/* ---------- Tesis haritası ---------- */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-erd-charcoal sm:text-3xl">Bugün hangi sahaya çıkıyorsunuz?</h2>
            <Link href="/saha" className="inline-flex min-h-11 items-center text-sm font-semibold text-erd-red hover:underline">
              {total} görevin tümü
            </Link>
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {zoneCards.map(({ zone, total: zt, done: zd, next }, i) => {
              const complete = zd === zt;
              return (
                <li key={zone.id} className={`[contain-intrinsic-size:auto_12rem] [content-visibility:auto] ${i === 0 ? "col-span-2" : ""}`}>
                  <Link
                    href={next ? `/senaryo/${next.slug}` : "/saha"}
                    className="group relative isolate flex h-44 flex-col justify-end overflow-hidden rounded-2xl bg-erd-charcoal p-4 text-white sm:h-48"
                  >
                    <span className="absolute inset-0 -z-10 transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transform-none">
                      <SceneBackdrop zoneId={zone.id} />
                    </span>
                    <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/45 via-45% to-transparent to-80%" aria-hidden="true" />
                    <span className={`absolute right-3 top-3 rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${complete ? "bg-emerald-700" : "bg-black/70"}`}>
                      {complete ? "✓ Tamam" : `${zd}/${zt}`}
                    </span>
                    <h3 className="text-lg font-bold leading-tight">{zone.name}</h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-snug text-white/80">
                      {next && !complete ? next.title : "Tekrar oyna"}
                    </p>
                    {zd > 0 && !complete && (
                      <span className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/25" aria-hidden="true">
                        <span className="block h-full rounded-full bg-amber-300" style={{ width: `${(zd / zt) * 100}%` }} />
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ---------- Zaman Makinesi ---------- */}
        {incident && (
          <section className="grid overflow-hidden rounded-3xl bg-erd-charcoal text-white md:grid-cols-2">
            <div className="relative h-52 md:h-auto md:min-h-80">
              <IncidentScene slug={incident.slug} className="absolute inset-0" />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-9">
              <h2 className="text-balance text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
                Kazadan bir gün önce orada olsaydınız?
              </h2>
              <p className="mt-3 text-base leading-relaxed text-white/80">
                {incidentStory(incident.slug)?.hook ?? incident.title} Sahada yaşanmış {timeMachine.length} olayın
                bir gün öncesine dönün ve işareti bulun.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
                <Link href={`/senaryo/${incident.slug}`} className="sw-btn-primary inline-flex items-center gap-1.5">
                  {timeTravelLabel(incident.incident_date)}
                  <ChevronRight size={16} />
                </Link>
                <Link href="/zaman-makinesi" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">
                  Tüm olaylar
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* ---------- 4 karar ---------- */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight text-erd-charcoal sm:text-3xl">Her görevde dört karar</h2>
          <ol className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
            {METHODOLOGY.map((item) => {
              const g = tabGlyph(item.id);
              return (
                <li key={item.id} className="flex items-start gap-3 border-t border-erd-line py-4">
                  <AppIcon icon={g.icon} tone={g.tone} size="sm" />
                  <div>
                    <h3 className="text-sm font-bold text-erd-charcoal">{item.title}</h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-erd-gray">{item.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="grid items-start gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-erd-line bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-erd-gray">Son tamamlanan</p>
            <p className="mt-1 text-base font-semibold text-erd-charcoal">
              {lastTitle ?? "Henüz yok — ilk vardiyanız sizi bekliyor."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/gelisim" className="sw-btn-ghost inline-flex items-center gap-1.5">
                <BarChart3 size={16} /> Gelişim raporum
              </Link>
              <Link href="/nasil-oynanir" className="sw-btn-ghost inline-flex items-center gap-1.5">
                <BookOpen size={16} /> Nasıl oynanır
              </Link>
            </div>
          </div>
          <FeedbackForm />
        </section>
      </div>

      <PrinciplesBar />
    </div>
  );
}

