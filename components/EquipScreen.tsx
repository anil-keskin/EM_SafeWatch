"use client";

import { useMemo, useState } from "react";
import { Check, Lightbulb, Wand2 } from "lucide-react";
import AppIcon from "@/components/AppIcon";
import CardHint from "@/components/CardHint";
import EquipmentArt from "@/components/EquipmentArt";
import WorkerAvatar from "@/components/WorkerAvatar";
import { TAB_SELECT_CONTEXT, whySelectFor } from "@/content/card-hints";
import { riskLayerFor, riskLayerLabel } from "@/lib/equipment-layers";
import { categoryGlyph, categoryTone } from "@/lib/icon-theme";
import { SOLUTION_CATEGORY_PENALTY, SOLUTION_FULL_PENALTY } from "@/lib/scoring";
import { codesInCategory, isExactSolved, isScopeSolved } from "@/lib/solutions";
import type { EquipmentCategory, EquipmentItem } from "@/lib/types";

const SHORT: Record<string, string> = {
  bas: "Baş", goz: "Göz/Yüz", solunum: "Solunum", isitme: "İşitme", el: "El", ayak: "Ayak",
  govde: "Gövde", yuksekte: "Yüksekte", olcum: "Ölçüm", alan: "Alan", dokuman: "Doküman",
};

export type EquipMode = "self" | "contractor" | "operator";

/** Her grubun sorusu kendi işine göre sorulur: belge takılmaz, kontrol edilir. */
const SELF_TEXT: Record<string, { ask: string; need: string; none: string }> = {
  giyim: { ask: "Bu bölge için ne takar ya da giyersiniz?", need: "Takmanız gereken: ", none: "Bu görevde bu bölge için bir şey takmanız gerekmiyor." },
  olcum: { ask: "Yanınıza hangi cihazı alırsınız?", need: "Yanınıza almanız gereken: ", none: "Bu görevde yanınıza cihaz almanız gerekmiyor." },
  alan: { ask: "Hangi alan tedbirini ararsınız?", need: "Aramanız gereken tedbir: ", none: "Bu görevde sizin arayacağınız ek bir alan tedbiri yok." },
  dokuman: { ask: "Hangi belgeyi kontrol edersiniz?", need: "Kontrol etmeniz gereken: ", none: "Bu görevde sizin kontrol edeceğiniz bir belge yok." },
};
const selfText = (categoryId: string) => SELF_TEXT[categoryId] ?? SELF_TEXT.giyim;

const GAP_ASK: Record<string, string> = {
  olcum: "Yanında olması gereken cihaz eksik mi?",
  alan: "Bu işte eksik bir alan tedbiri var mı?",
  dokuman: "Eksik ya da geçersiz bir belge var mı?",
};
const gapAsk = (mode: EquipMode, categoryId: string) =>
  GAP_ASK[categoryId] ??
  (mode === "operator"
    ? "İşletme personelinde bu bölgede eksik var mı?"
    : "Bu bölgede eksik ya da uygun olmayan var mı?");

/**
 * Karakter ekipman ekranı (rol yapma oyunlarındaki "envanter" düzeni).
 * Ortada karakter, solda bölge yuvaları; bölgeye dokununca yalnızca o
 * ailenin kartları açılır. Yüklenici/işletme modunda kişinin üzerindekiler
 * "Üzerinde" rozetiyle görünür; oyuncu eksik olanı işaretler.
 */
export default function EquipScreen({
  mode,
  categories,
  items,
  selected,
  onToggle,
  worn = [],
  caption,
  correctCodes,
  requiredSelf,
  usedKeys,
  onFillScope,
  onFillAll,
}: {
  mode: EquipMode;
  categories: EquipmentCategory[];
  items: EquipmentItem[];
  selected: string[];
  onToggle: (code: string) => void;
  worn?: string[];
  caption: string;
  correctCodes: string[];
  requiredSelf?: string[];
  usedKeys: Set<string>;
  onFillScope?: (categoryId: string) => void;
  onFillAll?: () => void;
}) {
  const cats = useMemo(
    () => categories.slice().sort((a, b) => a.order_index - b.order_index),
    [categories]
  );
  const [active, setActive] = useState<string>(cats[0]?.id ?? "bas");
  const [openInfo, setOpenInfo] = useState<string | null>(null);
  const selectedSet = new Set(selected);
  const wornSet = new Set(worn);
  const assistTab = mode === "operator" ? null : mode;

  const catItems = (id: string) =>
    items.filter((i) => i.category_id === id).sort((a, b) => a.order_index - b.order_index);
  const visible = catItems(active);
  const activeCat = cats.find((c) => c.id === active);
  const activeIndex = cats.findIndex((c) => c.id === active);
  const scopeCodes = codesInCategory(items, active);
  const scopeSolved = isScopeSolved(selected, correctCodes, scopeCodes);
  const tabSolved = isExactSolved(selected, correctCodes);
  const scopeHelpUsed = assistTab ? usedKeys.has(`${assistTab}:cat:${active}`) || usedKeys.has(`${assistTab}:all`) : false;
  const allHelpUsed = assistTab ? usedKeys.has(`${assistTab}:all`) : false;

  // Yardım düğmesi yalnızca kullanıldıktan sonra kapanır. Önceden kapalı görünmesi
  // "bu bölge tamam" diye cevabı bedava ele verirdi.
  const helpedNames = scopeHelpUsed
    ? visible.filter((i) => correctCodes.includes(i.code)).map((i) => i.name)
    : [];

  const pickZone = (id: string) => {
    setActive(id);
    setOpenInfo(null);
  };

  return (
    <div className="@container">
      <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 @3xl:grid-cols-[13rem_minmax(0,1fr)] @3xl:gap-4">
        {/* Karakter */}
        <div className="self-start @3xl:sticky @3xl:top-36 @3xl:row-span-3">
          <div className="w-full">
            <WorkerAvatar
              equipment={items}
              worn={mode === "self" ? selected : worn}
              flagged={mode === "self" ? [] : selected}
              caption={caption}
              tone={mode === "self" ? "self" : mode === "contractor" ? "contractor" : "operator"}
              onZone={pickZone}
              activeZone={active}
            />
          </div>
        </div>

          {/* bölge yuvaları */}
          <div className="grid min-w-0 grid-cols-3 content-start gap-1.5 @3xl:flex @3xl:flex-wrap">
            {cats.map((c) => {
              const ids = catItems(c.id).map((i) => i.code);
              const picked = ids.filter((code) => selectedSet.has(code)).length;
              const on = ids.filter((code) => wornSet.has(code)).length;
              const isActive = c.id === active;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => pickZone(c.id)}
                  aria-pressed={isActive}
                  data-zone={c.id}
                  className={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1.5 text-[11px] font-semibold leading-tight transition-all @3xl:flex-row @3xl:gap-1.5 @3xl:px-2.5 @3xl:text-xs ${
                    isActive
                      ? "border-erd-charcoal bg-erd-charcoal text-white shadow-md"
                      : "border-erd-line bg-white text-erd-charcoal hover:border-erd-gray/50"
                  }`}
                >
                  <AppIcon icon={categoryGlyph(c.id)} tone={categoryTone(c.id)} size="xs" onDark={isActive} />
                  {SHORT[c.id] ?? c.name}
                  {picked > 0 && (
                    <span
                      className={`absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ring-2 ring-white @3xl:static @3xl:ring-0 ${
                        mode === "self" ? "bg-emerald-500" : "bg-erd-red"
                      }`}
                    >
                      {picked}
                    </span>
                  )}
                  {mode !== "self" && on > 0 && picked === 0 && (
                    <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-sky-400 @3xl:static" title="Üzerinde bu bölgeden donanım var" />
                  )}
                </button>
              );
            })}
          </div>

          {/* aktif bölge */}
          <div className="col-span-2 min-w-0 rounded-2xl border border-erd-line bg-erd-light/40 p-3 @3xl:col-span-1 @3xl:col-start-2 sm:p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-erd-gray">
                  {activeIndex + 1}/{cats.length} · {activeCat?.name}
                </p>
                <p className="text-sm font-bold text-erd-charcoal">{mode === "self" ? selfText(active).ask : gapAsk(mode, active)}</p>
              </div>
              <div className="flex items-center gap-1.5">
                {assistTab && onFillScope && (
                  <button
                    type="button"
                    onClick={() => onFillScope(active)}
                    disabled={scopeHelpUsed && scopeSolved}
                    className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-dashed border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40"
                    title="Bu grubun doğrusunu gösterir"
                  >
                    <Lightbulb size={13} /> Bu grubu göster {scopeHelpUsed ? "" : `−${SOLUTION_CATEGORY_PENALTY}`}
                  </button>
                )}
                {activeIndex < cats.length - 1 && (
                  <button
                    type="button"
                    onClick={() => pickZone(cats[activeIndex + 1].id)}
                    className="min-h-10 rounded-lg bg-erd-charcoal px-3 py-1.5 text-xs font-semibold text-white hover:bg-black"
                  >
                    Sonraki grup →
                  </button>
                )}
              </div>
            </div>

            {scopeHelpUsed && (
              <p className="sw-rise mb-3 rounded-xl border-l-4 border-amber-400 bg-amber-50 px-3 py-2 text-xs leading-snug text-amber-900" role="status">
                {helpedNames.length > 0 ? (
                  <>
                    <strong>{mode === "self" ? selfText(active).need : "Eksik olan: "}</strong>
                    {helpedNames.join(", ")}
                  </>
                ) : mode === "self" ? (
                  selfText(active).none
                ) : (
                  "Burada eksik yok; boş bırakmak doğru."
                )}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 @xl:grid-cols-3">
              {visible.map((item) => {
                const isSel = selectedSet.has(item.code);
                const isWorn = wornSet.has(item.code);
                const infoOpen = openInfo === item.code;
                return (
                  <div
                    key={item.code}
                    className={`relative rounded-2xl border-2 bg-white transition-all duration-200 ${
                      isSel
                        ? mode === "self"
                          ? "border-emerald-500 shadow-[0_8px_20px_-12px_rgba(16,185,129,0.9)]"
                          : "border-erd-red shadow-[0_8px_20px_-12px_rgba(225,37,27,0.9)]"
                        : "border-transparent ring-1 ring-erd-line hover:-translate-y-0.5 hover:shadow-md"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggle(item.code)}
                      aria-pressed={isSel}
                      className="group flex h-full w-full flex-col items-start gap-1.5 rounded-2xl p-2 pb-3 text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-400/60"
                    >
                      <span
                        className={`flex h-24 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-b p-1.5 transition-colors ${
                          isSel
                            ? mode === "self"
                              ? "from-emerald-100 to-emerald-50"
                              : "from-red-100 to-red-50"
                            : "from-slate-200 to-slate-100"
                        }`}
                      >
                        <span className={`flex h-full w-full items-center justify-center transition-transform duration-300 ${isSel ? "scale-110" : "group-hover:scale-105"}`}>
                          <EquipmentArt code={item.code} categoryId={item.category_id} tone={mode} />
                        </span>
                      </span>
                      <span className="px-1 text-[13px] font-bold leading-tight text-erd-charcoal">{item.name}</span>
                      <span className="mt-auto flex flex-wrap gap-1 px-1 pr-8">
                        {isWorn && (
                          <span className="rounded-md bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800">Üzerinde</span>
                        )}
                        {item.standard && item.standard !== "—" && (
                          <span className="rounded-md bg-erd-charcoal/5 px-1.5 py-0.5 text-[10px] font-semibold text-erd-gray">
                            {item.standard}
                          </span>
                        )}
                        {mode === "self" && !["alan", "dokuman"].includes(item.category_id) && (
                          <span className="rounded-md bg-erd-charcoal/5 px-1.5 py-0.5 text-[10px] text-erd-gray">
                            {riskLayerLabel(riskLayerFor(item.code, requiredSelf))}
                          </span>
                        )}
                      </span>
                    </button>
                    {isSel && (
                      <span
                        className={`sw-pop pointer-events-none absolute bottom-2 right-2 flex h-6 w-6 items-center justify-center rounded-full text-white ${
                          mode === "self" ? "bg-emerald-500" : "bg-erd-red"
                        }`}
                        aria-hidden
                      >
                        {mode === "self" ? <Check size={14} strokeWidth={3} /> : <span className="text-xs font-black">!</span>}
                      </span>
                    )}
                    <div className="absolute right-1.5 top-1.5">
                      <CardHint
                        label={item.name}
                        context={TAB_SELECT_CONTEXT[mode === "operator" ? "contractor" : mode]}
                        why={item.why_select?.trim() || whySelectFor(item.code, item.description)}
                        caution={item.not_for || undefined}
                        open={infoOpen}
                        onToggle={() => setOpenInfo(infoOpen ? null : item.code)}
                        onClose={() => setOpenInfo(null)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            {visible.length === 0 && (
              <p className="py-6 text-center text-sm text-erd-gray">Bu grupta kart yok.</p>
            )}
          </div>

          {/* Bütün seçimler: karakterde çizilemeyen tedbir ve belgeler de burada görünür. */}
          {selected.length > 0 && (
            <div className="col-span-2 min-w-0 rounded-2xl border border-erd-line bg-white p-3 @3xl:col-span-1 @3xl:col-start-2" data-testid="secilenler">
              <p className="text-xs font-bold text-erd-charcoal">
                {mode === "self" ? "Seçtikleriniz" : "Eksik dedikleriniz"} ({selected.length})
              </p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {cats.flatMap((c) => catItems(c.id)).filter((i) => selectedSet.has(i.code)).map((i) => (
                  <li key={i.code}>
                    <button
                      type="button"
                      onClick={() => pickZone(i.category_id)}
                      className={`min-h-9 rounded-lg border px-2 py-1 text-left text-xs font-semibold ${
                        mode === "self"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                          : "border-red-200 bg-red-50 text-erd-red"
                      }`}
                    >
                      {i.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {assistTab && onFillAll && (
            <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-erd-gray @3xl:col-span-1 @3xl:col-start-2">
              <span>
                {selected.length} {mode === "self" ? "kart seçildi" : "eksik işaretlendi"} · (i) açıklamaları puan düşürmez
              </span>
              <button
                type="button"
                onClick={onFillAll}
                disabled={allHelpUsed && tabSolved}
                className="inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-erd-gray underline-offset-2 hover:text-erd-charcoal hover:underline disabled:opacity-40"
              >
                <Wand2 size={12} /> Tümünü göster {allHelpUsed ? "" : `(−${SOLUTION_FULL_PENALTY})`}
              </button>
            </div>
          )}
      </div>
    </div>
  );
}
