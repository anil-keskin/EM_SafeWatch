"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import type {
  ProgressEntry,
  ProgressMap,
  Scenario,
  ScenarioResult,
} from "@/lib/types";

/**
 * İlerleme deposu.
 *
 * Her zaman tarayıcıda (localStorage) tutulur; oyuncu giriş yapmadan da
 * kaldığı yerden devam edebilir. Supabase oturumu varsa kayıt bir hesaba
 * bağlanır (OWNER_KEY) ve `syncAccount` ile bulutla iki yönlü eşitlenir.
 *
 * Girişte misafir ilerlemesi hesaba taşınır. Çıkışta hesabın kaydı kendi
 * anahtarına kaldırılır; aynı cihazdaki sonraki kişi onu görmez.
 * Oturum olaylarını tek yerden `components/ProgressSync.tsx` dinler.
 */

const PROGRESS_KEY = "safewatch:progress:v1";
const COMPETENCY_KEY = "safewatch:competency:v1";
const OWNER_KEY = "safewatch:owner:v1";
/** Bulutla son başarılı eşitlemenin görüntüsü (buluttan silineni ayırt eder). */
const BASELINE_KEY = "safewatch:synced:v1";
const ACCOUNT_KEY_PREFIX = "safewatch:account:";
/** Eski sürümün misafir yedeği; yalnızca geçiş için okunur. */
const GUEST_PROGRESS_KEY = "safewatch:progress:guest-v1";
const GUEST_COMPETENCY_KEY = "safewatch:competency:guest-v1";
const RESULT_KEY_PREFIX = "safewatch:result:";
const CHANGED_EVENT = "safewatch:progress-changed";
const WEAK_SCORE = 55;

export type CompetencyMap = Record<
  string,
  { score: number; attempts: number; zone_id: string }
>;

export interface ProgressBundle {
  progress: ProgressMap;
  competencies: CompetencyMap;
}

const emptyBundle = (): ProgressBundle => ({ progress: {}, competencies: {} });

function isDev(): boolean {
  return process.env.NODE_ENV === "development";
}

function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Depolama kotası dolu veya gizli mod: sessizce yoksayılır.
  }
}

function removeKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* yok say */
  }
}

export function loadProgress(): ProgressMap {
  return readJSON<ProgressMap>(PROGRESS_KEY, {});
}

export function loadCompetencies(): CompetencyMap {
  return readJSON<CompetencyMap>(COMPETENCY_KEY, {});
}

export function saveLastResult(result: ScenarioResult): void {
  writeJSON(RESULT_KEY_PREFIX + result.slug, result);
}

export function loadLastResult(slug: string): ScenarioResult | null {
  return readJSON<ScenarioResult | null>(RESULT_KEY_PREFIX + slug, null);
}

function loadBundle(): ProgressBundle {
  return { progress: loadProgress(), competencies: loadCompetencies() };
}

function saveBundle(bundle: ProgressBundle): void {
  writeJSON(PROGRESS_KEY, bundle.progress);
  writeJSON(COMPETENCY_KEY, bundle.competencies);
}

function notifyChanged(): void {
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

function clearResults(): void {
  try {
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith(RESULT_KEY_PREFIX))
      .forEach((key) => window.localStorage.removeItem(key));
  } catch {
    /* yok say */
  }
}

function clearLegacyGuest(): void {
  removeKey(GUEST_PROGRESS_KEY);
  removeKey(GUEST_COMPETENCY_KEY);
}

interface StoredAccount extends ProgressBundle {
  baseline: ProgressBundle;
}

/** Tarayıcıdaki kaydı hesaba bağlar; misafir ilerlemesi hesaba taşınır. */
export function enterAccount(userId: string): void {
  const owner = readJSON<string | null>(OWNER_KEY, null);
  if (owner === userId) return;
  if (owner) leaveAccount();

  const stored = readJSON<StoredAccount | null>(ACCOUNT_KEY_PREFIX + userId, null);
  if (stored) {
    saveBundle(mergeBundles(loadBundle(), stored));
    writeJSON(BASELINE_KEY, stored.baseline);
    removeKey(ACCOUNT_KEY_PREFIX + userId);
  }
  clearLegacyGuest();
  writeJSON(OWNER_KEY, userId);
  notifyChanged();
}

/**
 * Oturum yokken çağrılır. Hesabın kaydı (buluta gidememiş sonuçlar dahil)
 * kendi anahtarına kaldırılır ve ekran misafire döner. Tekrar çağrılabilir.
 */
export function leaveAccount(): void {
  const owner = readJSON<string | null>(OWNER_KEY, null);
  if (owner) {
    const account: StoredAccount = {
      ...loadBundle(),
      baseline: readJSON(BASELINE_KEY, emptyBundle()),
    };
    writeJSON(ACCOUNT_KEY_PREFIX + owner, account);
    saveBundle(emptyBundle());
  } else {
    // Eski sürümde /giris üzerinden çıkılmışsa hesabın kaydı ekranda kalmıştır.
    const guest = readJSON<ProgressMap | null>(GUEST_PROGRESS_KEY, null);
    if (!guest) return;
    saveBundle({
      progress: guest,
      competencies: readJSON<CompetencyMap>(GUEST_COMPETENCY_KEY, {}),
    });
  }
  clearResults();
  clearLegacyGuest();
  removeKey(BASELINE_KEY);
  removeKey(OWNER_KEY);
  notifyChanged();
}

function mergeProgressEntries(
  local: ProgressEntry | undefined,
  cloud: ProgressEntry | undefined
): ProgressEntry | undefined {
  if (!local) return cloud;
  if (!cloud) return local;
  return {
    status:
      local.status === "tamamlandi" || cloud.status === "tamamlandi"
        ? "tamamlandi"
        : "acik",
    best_technical: Math.max(local.best_technical, cloud.best_technical),
    best_behavior: Math.max(local.best_behavior, cloud.best_behavior),
    attempts: Math.max(local.attempts, cloud.attempts),
    hints_used: Math.max(local.hints_used, cloud.hints_used),
    updated_at:
      local.updated_at >= cloud.updated_at ? local.updated_at : cloud.updated_at,
  };
}

function mergeProgressMaps(local: ProgressMap, cloud: ProgressMap): ProgressMap {
  const slugs = new Set([...Object.keys(local), ...Object.keys(cloud)]);
  const next: ProgressMap = {};
  for (const slug of slugs) {
    const merged = mergeProgressEntries(local[slug], cloud[slug]);
    if (merged) next[slug] = merged;
  }
  return next;
}

function mergeCompetencyMaps(local: CompetencyMap, cloud: CompetencyMap): CompetencyMap {
  const keys = new Set([...Object.keys(local), ...Object.keys(cloud)]);
  const next: CompetencyMap = {};
  for (const key of keys) {
    const a = local[key];
    const b = cloud[key];
    if (!a) {
      next[key] = b;
      continue;
    }
    if (!b) {
      next[key] = a;
      continue;
    }
    next[key] = {
      zone_id: a.zone_id || b.zone_id,
      score: Math.max(a.score, b.score),
      attempts: Math.max(a.attempts, b.attempts),
    };
  }
  return next;
}

export function mergeBundles(a: ProgressBundle, b: ProgressBundle): ProgressBundle {
  return {
    progress: mergeProgressMaps(a.progress, b.progress),
    competencies: mergeCompetencyMaps(a.competencies, b.competencies),
  };
}

function sameProgress(a?: ProgressEntry, b?: ProgressEntry): boolean {
  return (
    Boolean(a && b) &&
    a!.status === b!.status &&
    a!.best_technical === b!.best_technical &&
    a!.best_behavior === b!.best_behavior &&
    a!.attempts === b!.attempts &&
    a!.hints_used === b!.hints_used
  );
}

function sameCompetency(a?: CompetencyMap[string], b?: CompetencyMap[string]): boolean {
  return Boolean(a && b) && a!.score === b!.score && a!.attempts === b!.attempts;
}

function dropDeleted<T>(
  local: Record<string, T>,
  cloud: Record<string, T>,
  baseline: Record<string, T>,
  same: (a?: T, b?: T) => boolean
): Record<string, T> {
  return Object.fromEntries(
    Object.entries(local).filter(
      ([key, value]) => key in cloud || !same(value, baseline[key])
    )
  );
}

/**
 * Yerel ve bulut kaydını birleştirir. Daha önce eşitlenmiş, o günden beri
 * yerelde değişmemiş ve artık bulutta olmayan kayıt başka bir cihazda
 * sıfırlanmıştır; geri yüklenmez.
 */
export function reconcile(
  local: ProgressBundle,
  cloud: ProgressBundle,
  baseline: ProgressBundle
): ProgressBundle {
  return mergeBundles(
    {
      progress: dropDeleted(local.progress, cloud.progress, baseline.progress, sameProgress),
      competencies: dropDeleted(
        local.competencies,
        cloud.competencies,
        baseline.competencies,
        sameCompetency
      ),
    },
    cloud
  );
}

function applyResultToEntry(
  previous: ProgressEntry | undefined,
  result: ScenarioResult
): ProgressEntry {
  return {
    status: "tamamlandi",
    best_technical: Math.max(previous?.best_technical ?? 0, result.technical),
    best_behavior: Math.max(previous?.best_behavior ?? 0, result.behavior),
    attempts: (previous?.attempts ?? 0) + 1,
    hints_used:
      (previous?.hints_used ?? 0) +
      result.hintsUsed +
      (result.categorySolutions ?? 0) +
      (result.fullSolutions ?? 0),
    updated_at: result.completedAt,
  };
}

async function pullCloudProgress(userId: string): Promise<ProgressBundle | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  const { data: rows, error } = await supabase
    .from("user_progress")
    .select(
      "scenario_id, status, best_technical, best_behavior, attempts, hints_used, updated_at"
    )
    .eq("user_id", userId);
  if (error) {
    if (isDev()) console.error("SafeWatch progress sync failed:", error.message);
    return null;
  }

  const ids = [
    ...new Set((rows ?? []).map((row) => row.scenario_id).filter(Boolean)),
  ] as string[];

  const slugById = new Map<string, string>();
  if (ids.length > 0) {
    const { data: scens, error: scenarioError } = await supabase
      .from("scenarios")
      .select("id, slug")
      .in("id", ids);
    if (scenarioError) {
      // Eksik eşleme "buluttan silinmiş" gibi görünürdü; eşitleme iptal edilir.
      if (isDev()) {
        console.error("SafeWatch progress sync failed:", scenarioError.message);
      }
      return null;
    }
    for (const item of scens ?? []) {
      if (item.id && item.slug) slugById.set(item.id, item.slug);
    }
  }

  const progress: ProgressMap = {};
  for (const row of rows ?? []) {
    const slug = slugById.get(row.scenario_id);
    if (!slug) continue;
    progress[slug] = {
      status: row.status === "tamamlandi" ? "tamamlandi" : "acik",
      best_technical: Number(row.best_technical) || 0,
      best_behavior: Number(row.best_behavior) || 0,
      attempts: Number(row.attempts) || 0,
      hints_used: Number(row.hints_used) || 0,
      updated_at: row.updated_at || new Date(0).toISOString(),
    };
  }

  const competencies: CompetencyMap = {};
  const { data: comps, error: compError } = await supabase
    .from("competency_summary")
    .select("zone_id, competency, score, attempts")
    .eq("user_id", userId);
  if (compError) {
    if (isDev()) console.error("SafeWatch progress sync failed:", compError.message);
    return null;
  }
  for (const row of comps ?? []) {
    if (!row.zone_id || !row.competency) continue;
    const key = `${row.zone_id}:${row.competency}`;
    competencies[key] = {
      zone_id: row.zone_id,
      score: Number(row.score) || 0,
      attempts: Number(row.attempts) || 0,
    };
  }

  return { progress, competencies };
}

/** Bulutta eksik veya geride kalan kayıtları yazar. */
async function pushToCloud(
  userId: string,
  merged: ProgressBundle,
  cloud: ProgressBundle
): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  const now = new Date().toISOString();

  const slugs = Object.keys(merged.progress).filter(
    (slug) => !sameProgress(merged.progress[slug], cloud.progress[slug])
  );
  if (slugs.length > 0) {
    const { data, error } = await supabase
      .from("scenarios")
      .select("id, slug")
      .in("slug", slugs);
    if (error) return false;
    const rows = (data ?? [])
      .filter((item) => merged.progress[item.slug])
      .map((item) => ({
        user_id: userId,
        scenario_id: item.id,
        ...merged.progress[item.slug],
      }));
    if (rows.length > 0) {
      const { error: writeError } = await supabase
        .from("user_progress")
        .upsert(rows, { onConflict: "user_id,scenario_id" });
      if (writeError) return false;
    }
  }

  const compRows = Object.entries(merged.competencies)
    .filter(([key, value]) => !sameCompetency(value, cloud.competencies[key]))
    .map(([key, value]) => ({
      user_id: userId,
      zone_id: value.zone_id,
      competency: key.slice(key.indexOf(":") + 1),
      score: value.score,
      attempts: value.attempts,
      weak_flag: value.score < WEAK_SCORE,
      updated_at: now,
    }));
  if (compRows.length > 0) {
    const { error } = await supabase
      .from("competency_summary")
      .upsert(compRows, { onConflict: "user_id,zone_id,competency" });
    if (error) return false;
  }
  return true;
}

function ownerIs(userId: string): boolean {
  return readJSON<string | null>(OWNER_KEY, null) === userId;
}

async function runSync(userId: string): Promise<boolean> {
  if (!ownerIs(userId)) return false;
  const cloud = await pullCloudProgress(userId);
  // İstek sürerken çıkış yapılmış olabilir.
  if (!cloud || !ownerIs(userId)) return false;

  const merged = reconcile(
    loadBundle(),
    cloud,
    readJSON(BASELINE_KEY, emptyBundle())
  );
  saveBundle(merged);
  notifyChanged();

  if (!(await pushToCloud(userId, merged, cloud))) return false;
  if (ownerIs(userId)) writeJSON(BASELINE_KEY, merged);
  return true;
}

/** Eşitleme ve sıfırlama birbirinin üstüne yazmasın diye sıraya girer. */
let cloudQueue: Promise<unknown> = Promise.resolve();

function enqueue(job: () => Promise<boolean>): Promise<boolean> {
  const next = cloudQueue.then(job).catch(() => false);
  cloudQueue = next;
  return next;
}

/** Yerel ilerlemeyi hesapla iki yönlü eşitler. Başarısızsa false döner. */
export function syncAccount(userId: string): Promise<boolean> {
  return enqueue(() => runSync(userId));
}

function clearLocalProgress(): void {
  saveBundle(emptyBundle());
  clearResults();
  clearLegacyGuest();
  removeKey(BASELINE_KEY);
  notifyChanged();
}

/**
 * İlerlemeyi siler. Giriş yapılmışsa önce buluttaki kayıt silinir; buluta
 * ulaşılamazsa yerel kayda dokunulmaz ve false döner.
 */
function resetProgress(): Promise<boolean> {
  return enqueue(async () => {
    const owner = readJSON<string | null>(OWNER_KEY, null);
    if (owner) {
      const supabase = getSupabase();
      if (!supabase) return false;
      const { data } = await supabase.auth.getSession();
      if (data.session?.user.id !== owner) return false;
      for (const table of ["user_progress", "competency_summary"]) {
        const { error } = await supabase.from(table).delete().eq("user_id", owner);
        if (error) return false;
      }
    }
    clearLocalProgress();
    return true;
  });
}

/** Onay ister, siler ve başarısızlığı kullanıcıya bildirir. */
async function confirmAndReset(): Promise<void> {
  const confirmed = window.confirm(
    "Tüm ilerlemeniz ve gelişim özetiniz silinecek. Giriş yaptıysanız hesabınızdaki kayıt da silinir. Devam edilsin mi?"
  );
  if (!confirmed) return;
  if (!(await resetProgress())) {
    window.alert(
      "Hesabınızdaki kayıt silinemedi, sıfırlama tamamlanmadı. Bağlantınızı kontrol edip tekrar deneyin."
    );
  }
}

export function useProgress() {
  const [progress, setProgress] = useState<ProgressMap>({});
  const [competencies, setCompetencies] = useState<CompetencyMap>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const refresh = () => {
      setProgress(loadProgress());
      setCompetencies(loadCompetencies());
    };
    refresh();
    setReady(true);
    window.addEventListener(CHANGED_EVENT, refresh);
    return () => window.removeEventListener(CHANGED_EVENT, refresh);
  }, []);

  const recordResult = useCallback(
    (scenario: Scenario, result: ScenarioResult) => {
      const current = loadProgress();
      const entry = applyResultToEntry(current[scenario.slug], result);
      const nextProgress = { ...current, [scenario.slug]: entry };
      writeJSON(PROGRESS_KEY, nextProgress);
      setProgress(nextProgress);

      const currentComp = loadCompetencies();
      const nextComp: CompetencyMap = { ...currentComp };
      for (const [competency, score] of Object.entries(
        result.competencyScores
      )) {
        const key = `${scenario.zone_id}:${competency}`;
        const prev = nextComp[key];
        nextComp[key] = {
          zone_id: scenario.zone_id,
          score: Math.max(prev?.score ?? 0, score),
          attempts: (prev?.attempts ?? 0) + 1,
        };
      }
      writeJSON(COMPETENCY_KEY, nextComp);
      setCompetencies(nextComp);

      saveLastResult(result);

      const owner = readJSON<string | null>(OWNER_KEY, null);
      if (isSupabaseConfigured && owner) void syncAccount(owner);
    },
    []
  );

  return { progress, competencies, ready, recordResult, reset: confirmAndReset };
}

export function completedCount(progress: ProgressMap): number {
  return Object.values(progress).filter((p) => p.status === "tamamlandi")
    .length;
}

/**
 * Belirli bir senaryo havuzunda tamamlananların sayısı.
 *
 * Eğitim ve Zaman Makinesi havuzları ayrı sayılır: payda da pay da yalnızca
 * verilen havuzdan gelir, iki havuz birbirine karışmaz.
 */
export function completedIn(
  progress: ProgressMap,
  pool: Array<{ slug: string }>
): number {
  return pool.filter((s) => progress[s.slug]?.status === "tamamlandi").length;
}
