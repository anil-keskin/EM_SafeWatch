import { Eye, EyeOff, History, ShieldCheck } from "lucide-react";
import AppIcon from "@/components/AppIcon";
import { incidentStory } from "@/content/time-machine";
import { formatDayBefore, formatIncidentDate } from "@/lib/incident";
import type { Scenario, ScenarioResult } from "@/lib/types";

/**
 * "Peki gerçekte ne oldu?" bloğu.
 *
 * Yalnızca time_machine senaryolarda, puan kartının hemen ALTINDA görünür:
 * oyuncu önce kendi kararını görür, sonra gerçeği öğrenir. Ton öğreticidir,
 * suçlayıcı değildir; kişi, sicil veya firma bilgisi geçmez.
 *
 * Olay alanları boşsa (eğitim senaryoları) hiç render edilmez.
 */
export default function IncidentOutcome({
  scenario,
  result,
}: {
  scenario: Scenario;
  result?: ScenarioResult;
}) {
  const { incident_outcome, incident_lesson, incident_unit } = scenario;
  if (!incident_outcome && !incident_lesson) return null;

  const date = formatIncidentDate(scenario.incident_date);
  const heading = [date, incident_unit].filter(Boolean).join(" — ");
  const story = incidentStory(scenario.slug);
  const sign = scenario.hazards.find((h) => h.code === story?.critical);

  return (
    <section className="overflow-hidden rounded-2xl border-l-4 border-erd-red bg-erd-charcoal">
      <div className="flex items-center gap-2.5 border-b border-white/10 px-5 py-3.5">
        <AppIcon icon={History} tone="crane" size="sm" onDark />
        <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-white">
          Peki gerçekte ne oldu?
        </h2>
      </div>

      <div className="space-y-4 px-5 py-5">
        <div>
          {heading && (
            <p className="text-xs font-semibold tabular-nums text-[#FFCDD2]">
              {heading}
            </p>
          )}
          {story?.revealTitle && (
            <p className="mt-1.5 text-balance text-xl font-bold leading-snug text-white sm:text-2xl">
              {story.revealTitle}
            </p>
          )}
          {incident_outcome && (
            <p className="mt-2 text-[15px] leading-relaxed text-white/85">
              {incident_outcome}
            </p>
          )}
        </div>

        {story?.injury && (
          <dl className="flex flex-wrap gap-x-10 gap-y-3 border-y border-white/10 py-3.5">
            <div>
              <dt className="text-xs text-white/60">Yaralanma</dt>
              <dd className="mt-0.5 text-sm font-semibold text-white">{story.injury}</dd>
            </div>
            <div>
              <dt className="text-xs text-white/60">İş göremezlik</dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                {story.lostDays ?? 0} gün
              </dd>
            </div>
          </dl>
        )}

        {sign && result && (
          <SignVerdict sign={sign} day={formatDayBefore(scenario.incident_date)} result={result} />
        )}

        {incident_lesson && (
          <div className="rounded-xl bg-white/[0.07] px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFCDD2]">
              Çıkarılan ders
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-white/85">
              {incident_lesson}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

/** Oyuncu olayı doğuran işareti gördü mü, işi durdurdu mu? */
function SignVerdict({
  sign,
  day,
  result,
}: {
  sign: Scenario["hazards"][number];
  day: string;
  result: ScenarioResult;
}) {
  const saw = result.sections.hazards.hits.includes(sign.code);
  const stopped = result.sections.actions.hits.includes("durdur_muteahhit");
  const verdict =
    saw && stopped
      ? { Icon: ShieldCheck, tone: "border-emerald-400/40 bg-emerald-500/15 text-emerald-100", title: "Zinciri kırdınız", text: "İşareti gördünüz ve işi durdurdunuz. Yarına giden zincir burada koptu." }
      : saw
        ? { Icon: Eye, tone: "border-amber-400/40 bg-amber-500/15 text-amber-100", title: "Gördünüz ama iş durmadı", text: "İşareti fark ettiniz. Çalışma durdurulmadığı için aynı yöntem yarına kaldı." }
        : { Icon: EyeOff, tone: "border-amber-400/40 bg-amber-500/15 text-amber-100", title: "İşaret oradaydı", text: "Kazayı doğuran işareti seçmediniz. Sahada benzer bir iş gördüğünüzde önce buna bakın." };
  const { Icon } = verdict;
  return (
    <div className={`rounded-xl border px-4 py-3.5 ${verdict.tone}`}>
      <p className="flex items-center gap-2 text-base font-bold">
        <Icon size={20} aria-hidden /> {verdict.title}
      </p>
      <p className="mt-1 text-sm leading-relaxed">{verdict.text}</p>
      <p className="mt-3 text-sm leading-relaxed text-white/85">
        <strong className="text-white">
          {day} günü görülebilecek işaret: {sign.label}.
        </strong>{" "}
        {sign.explanation}
      </p>
    </div>
  );
}
