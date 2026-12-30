import type { DecisionTab } from "@/lib/types";

/** Karar paneli sekmeleri. Ana sayfa kahraman metni ile aynı metinler. */
export const DECISION_TABS: Array<{
  id: DecisionTab;
  label: string;
  short: string;
}> = [
  { id: "self", label: "Bana ne gerekli?", short: "Ben" },
  { id: "contractor", label: "Yüklenicide ne eksik?", short: "Yüklenici" },
  { id: "operator", label: "İşletmede ne eksik?", short: "İşletme" },
  { id: "action", label: "Nasıl müdahale etmeliyim?", short: "Müdahale" },
];
