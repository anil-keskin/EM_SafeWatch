import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  enterAccount,
  leaveAccount,
  loadCompetencies,
  loadProgress,
  reconcile,
  type ProgressBundle,
} from "@/lib/progress";
import type { ProgressEntry } from "@/lib/types";

const entry = (technical: number, attempts = 1): ProgressEntry => ({
  status: "tamamlandi",
  best_technical: technical,
  best_behavior: 50,
  attempts,
  hints_used: 0,
  updated_at: "2026-12-01T00:00:00Z",
});
const empty: ProgressBundle = { progress: {}, competencies: {} };
const comp = (score: number, attempts: number) => ({ zone_id: "z", score, attempts });

describe("reconcile", () => {
  it("eşitlenmemiş yerel kaydı korur, en iyi puanı ve deneme sayısını alır", () => {
    const merged = reconcile(
      { progress: { a: entry(40), b: entry(90, 3) }, competencies: { "z:k": comp(80, 2) } },
      { progress: { b: entry(70, 1) }, competencies: { "z:k": comp(30, 0) } },
      empty
    );
    expect(merged.progress.a.best_technical).toBe(40);
    expect(merged.progress.b).toMatchObject({ best_technical: 90, attempts: 3 });
    expect(merged.competencies["z:k"]).toMatchObject({ score: 80, attempts: 2 });
  });

  it("başka cihazda sıfırlanan kaydı geri getirmez, sonradan oynananı korur", () => {
    const merged = reconcile(
      { progress: { a: entry(40), b: entry(60, 2) }, competencies: { "z:k": comp(80, 2) } },
      empty,
      { progress: { a: entry(40), b: entry(50, 1) }, competencies: { "z:k": comp(80, 2) } }
    );
    expect(Object.keys(merged.progress)).toEqual(["b"]);
    expect(merged.competencies).toEqual({});
  });
});

describe("hesap değişimi", () => {
  const P = "safewatch:progress:v1";
  let storage: Record<string, string>;

  beforeEach(() => {
    storage = {};
    // Object.keys(localStorage) tarayıcıdaki gibi yalnızca kayıtları verir.
    const localStorage = Object.create(
      {
        getItem: (key: string) => storage[key] ?? null,
        setItem: (key: string, value: string) => void (storage[key] = value),
        removeItem: (key: string) => void delete storage[key],
      }
    );
    vi.stubGlobal("window", {
      localStorage: new Proxy(localStorage, {
        ownKeys: () => Object.keys(storage),
        getOwnPropertyDescriptor: (_t, key) => ({
          value: storage[key as string],
          enumerable: true,
          configurable: true,
        }),
      }),
      dispatchEvent: () => true,
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("çıkan kişinin ilerlemesini sonrakine göstermez, geri dönünce verir", () => {
    storage[P] = JSON.stringify({ misafir: entry(10) });
    enterAccount("ali");
    expect(Object.keys(loadProgress())).toEqual(["misafir"]);
    storage["safewatch:result:misafir"] = "{}";

    leaveAccount();
    leaveAccount();
    expect(loadProgress()).toEqual({});
    expect(storage["safewatch:result:misafir"]).toBeUndefined();

    enterAccount("veli");
    expect(loadProgress()).toEqual({});
    enterAccount("ali");
    expect(Object.keys(loadProgress())).toEqual(["misafir"]);
  });

  it("eski sürümden kalan hesap kaydını misafir yedeğiyle değiştirir", () => {
    storage[P] = JSON.stringify({ hesap: entry(90) });
    storage["safewatch:progress:guest-v1"] = JSON.stringify({ misafir: entry(10) });
    leaveAccount();
    expect(Object.keys(loadProgress())).toEqual(["misafir"]);
    expect(loadCompetencies()).toEqual({});
  });

  it("hesap kullanılmamışsa misafir ilerlemesine dokunmaz", () => {
    storage[P] = JSON.stringify({ misafir: entry(10) });
    leaveAccount();
    expect(Object.keys(loadProgress())).toEqual(["misafir"]);
  });
});
