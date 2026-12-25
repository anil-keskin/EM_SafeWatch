"use client";

import { useState } from "react";
import { Check, Lightbulb, Wand2 } from "lucide-react";
import CardHint from "@/components/CardHint";
import AppIcon from "@/components/AppIcon";
import { ACTIONS } from "@/content/actions";
import { TAB_SELECT_CONTEXT, whySelectFor } from "@/content/card-hints";
import {
  SOLUTION_CATEGORY_PENALTY,
  SOLUTION_FULL_PENALTY,
} from "@/lib/scoring";
import { actionCodesInKind, isExactSolved, isScopeSolved } from "@/lib/solutions";
import { actionKindGlyph } from "@/lib/icon-theme";

interface ActionPickerProps {
  selected: string[];
  onToggle: (code: string) => void;
  correctCodes: string[];
  usedKeys: Set<string>;
  onFillScope: (kind: string) => void;
  onFillAll: () => void;
}

const KINDS = [
  { id: "gozlem", label: "Gözlem" },
  { id: "durdurma", label: "Durdurma" },
  { id: "bildirim", label: "Bildirim" },
  { id: "kayit", label: "Kayıt" },
] as const;

/** Müdahale sekmesi: bütün adımlar tek listede; birden fazlası seçilebilir. */
export default function ActionPicker({
  selected,
  onToggle,
  correctCodes,
  usedKeys,
  onFillScope,
  onFillAll,
}: ActionPickerProps) {
  const selectedSet = new Set(selected);
  const [openInfo, setOpenInfo] = useState<string | null>(null);
  const allUsed = usedKeys.has("action:all");
  const tabSolved = isExactSolved(selected, correctCodes);

  return (
    <div className="space-y-5">
      {KINDS.map((kind) => {
        const codes = actionCodesInKind(kind.id);
        const used = allUsed || usedKeys.has(`action:kind:${kind.id}`);
        const solved = isScopeSolved(selected, correctCodes, codes);
        const hasCorrect = codes.some((code) => correctCodes.includes(code));
        const glyph = actionKindGlyph(kind.id);
        return (
          <section key={kind.id} aria-labelledby={`kind-${kind.id}`}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 id={`kind-${kind.id}`} className="text-sm font-bold text-erd-charcoal">
                {kind.label}
              </h2>
              <button
                type="button"
                onClick={() => onFillScope(kind.id)}
                disabled={used && solved}
                className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Lightbulb size={13} aria-hidden="true" /> Bu grubu göster{" "}
                {used ? "" : `−${SOLUTION_CATEGORY_PENALTY}`}
              </button>
            </div>
            {used && !hasCorrect && (
              <p className="sw-rise mb-2 rounded-xl border-l-4 border-amber-400 bg-amber-50 px-3 py-2 text-xs text-amber-900" role="status">
                Bu senaryoda bu gruptan bir adım gerekmiyor.
              </p>
            )}
            <ul className="grid gap-2 @container sm:grid-cols-2">
              {ACTIONS.filter((action) => action.kind === kind.id).map((action) => {
                const isSelected = selectedSet.has(action.code);
                const infoOpen = openInfo === action.code;
                return (
                  <li
                    key={action.code}
                    className={`relative rounded-2xl border-2 transition-all duration-200 ${
                      isSelected
                        ? "border-erd-red bg-red-50/60 shadow-[0_8px_20px_-14px_rgba(225,37,27,0.9)]"
                        : "border-transparent bg-white ring-1 ring-erd-line hover:shadow-md"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggle(action.code)}
                      aria-pressed={isSelected}
                      className="flex h-full w-full items-start gap-3 rounded-2xl p-3.5 pr-12 text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-400/60"
                    >
                      {isSelected ? (
                        <span className="sw-pop flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-erd-red text-white" aria-hidden="true">
                          <Check size={20} strokeWidth={3} />
                        </span>
                      ) : (
                        <AppIcon icon={glyph.icon} tone={glyph.tone} size="sm" />
                      )}
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-erd-charcoal">{action.label}</span>
                        <span className="mt-1 block text-xs leading-snug text-erd-gray">{action.description}</span>
                      </span>
                    </button>
                    <div className="absolute right-2 top-2">
                      <CardHint
                        label={action.label}
                        context={TAB_SELECT_CONTEXT.action}
                        why={whySelectFor(action.code)}
                        open={infoOpen}
                        onToggle={() => setOpenInfo(infoOpen ? null : action.code)}
                        onClose={() => setOpenInfo(null)}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-erd-gray">
        <span>{selected.length} adım seçildi · (i) açıklamaları puan düşürmez</span>
        <button
          type="button"
          onClick={onFillAll}
          disabled={allUsed && tabSolved}
          className="inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-erd-gray underline-offset-2 hover:text-erd-charcoal hover:underline disabled:opacity-50"
        >
          <Wand2 size={12} aria-hidden="true" /> Tümünü göster {allUsed ? "" : `(−${SOLUTION_FULL_PENALTY})`}
        </button>
      </div>
    </div>
  );
}
