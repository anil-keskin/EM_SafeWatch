import IncidentScene, { hasIncidentScene } from "@/components/IncidentScene";
import { incidentStory } from "@/content/time-machine";

/** Görev Kartı'ndan önce okunan kısa hikâye: bir gün önce sahada ne var? */
export default function IncidentStoryIntro({ slug }: { slug: string }) {
  const story = incidentStory(slug);
  if (!story) return null;
  return (
    <section aria-label="Bir gün önce" className="overflow-hidden rounded-2xl bg-erd-charcoal text-white">
      {hasIncidentScene(slug) && (
        <div className="relative aspect-[16/9] max-h-80 w-full">
          <IncidentScene slug={slug} />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-erd-charcoal to-transparent" aria-hidden />
        </div>
      )}
      <div className="px-5 pb-5 pt-4 sm:px-7 sm:pb-7">
        <p className="max-w-2xl text-balance text-xl font-bold leading-snug sm:text-2xl">{story.hook}</p>
        <ol className="mt-4 max-w-2xl space-y-3 border-l-2 border-erd-red/60 pl-4">
          {story.scenes.map((text, i) => (
            <li key={text} className="sw-rise text-[15px] leading-relaxed text-white/85" style={{ animationDelay: `${i * 0.18}s` }}>
              {text}
            </li>
          ))}
        </ol>
        <p className="mt-5 text-sm font-semibold text-[#FFCDD2]">
          Yarın burada bir kaza oldu. İşareti bugün görebilir misin?
        </p>
        <p className="mt-1.5 text-xs leading-snug text-white/60">
          Olay gerçektir. Bir gün öncesi, eğitim için kurgulanmıştır.
        </p>
      </div>
    </section>
  );
}
