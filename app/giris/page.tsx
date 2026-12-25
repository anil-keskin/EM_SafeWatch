"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SceneBackdrop from "@/components/SceneBackdrop";
import {
  RECOVERY_EVENT,
  finishRecovery,
  getSupabase,
  isRecoveryPending,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import { withBase } from "@/lib/paths";

type Mode = "giris" | "kayit" | "unuttum" | "yeni";

const SUBMIT_LABEL: Record<Mode, string> = {
  giris: "Giriş Yap",
  kayit: "Hesap Aç",
  unuttum: "Sıfırlama Bağlantısı Gönder",
  yeni: "Yeni Parolayı Kaydet",
};

/** Supabase hata mesajlarını oyuncunun anlayacağı Türkçeye çevirir. */
function authErrorMessage(raw: string): string {
  const m = raw.toLowerCase();
  if (m.includes("failed to fetch") || m.includes("network") || m.includes("load failed"))
    return "Giriş sunucusuna ulaşılamadı. Bulut hesabı şu an kapalı olabilir; girişsiz oynamaya devam edebilirsiniz, ilerlemeniz bu tarayıcıda saklanır.";
  if (m.includes("invalid login credentials"))
    return "E-posta veya parola hatalı.";
  if (m.includes("email not confirmed"))
    return "E-posta adresiniz henüz doğrulanmamış. Gelen kutunuzdaki (ve gereksiz klasöründeki) doğrulama bağlantısına tıklayın.";
  if (m.includes("already registered") || m.includes("already exists"))
    return "Bu e-posta ile zaten bir hesap var. \"Giriş Yap\" sekmesini kullanın.";
  if (m.includes("different from the old"))
    return "Yeni parola eskisinden farklı olmalı.";
  if (m.includes("password should be") || m.includes("weak password"))
    return "Parola en az 6 karakter olmalı.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar deneyin.";
  if (m.includes("signups not allowed") || m.includes("signup is disabled"))
    return "Yeni hesap açma şu an kapalı. Yöneticinize başvurun.";
  if (m.includes("invalid api key") || m.includes("invalid jwt"))
    return "Uygulamanın bulut anahtarı geçersiz. Yöneticiye bildirin; girişsiz oynamaya devam edebilirsiniz.";
  return raw;
}

/** Ana sayfadaki gece sahnesinin devamı: form, tesisin önünde durur. */
function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex min-h-[calc(100dvh-7.75rem)] items-center overflow-hidden bg-[#060a13] px-4 py-8 lg:min-h-[calc(100dvh-4.5rem)]">
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <SceneBackdrop zoneId="yuksek_firin" />
        <div className="absolute inset-0 bg-[#060a13]/65" />
      </div>
      <div className="sw-rise w-full">{children}</div>
    </div>
  );
}

/**
 * Basit e-posta / parola girişi.
 * Giriş zorunlu değildir: giriş yapmadan da oynanabilir, ilerleme tarayıcıda
 * saklanır. Giriş yapıldığında ilerleme Supabase'e de yazılır.
 */
export default function GirisPage() {
  const [mode, setMode] = useState<Mode>("giris");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [currentEmail, setCurrentEmail] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    supabase.auth
      .getUser()
      .then(({ data }) => setCurrentEmail(data.user?.email ?? null))
      .catch(() => setCurrentEmail(null));

    const startRecovery = () => {
      setMode("yeni");
      setPassword("");
      setError(null);
      setStatus(null);
    };
    if (isRecoveryPending()) startRecovery();
    window.addEventListener(RECOVERY_EVENT, startRecovery);
    return () => window.removeEventListener(RECOVERY_EVENT, startRecovery);
  }, []);

  // Süresi dolmuş e-posta bağlantısı hatayı adres çubuğunda getirir.
  useEffect(() => {
    const { search, hash } = window.location;
    if (/[?#&]error(_code|_description)?=/.test(search + hash)) {
      setError("Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı isteyin.");
    }
  }, []);

  const changeMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setStatus(null);
  };

  if (!isSupabaseConfigured) {
    return (
      <AuthFrame>
      <div className="sw-card mx-auto max-w-md p-6 text-center">
        <h1 className="text-xl font-bold text-erd-charcoal">
          Giriş şu an devre dışı
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-erd-gray">
          Supabase bağlantısı yapılandırılmamış. Uygulamayı giriş yapmadan
          kullanabilirsiniz; ilerlemeniz bu tarayıcıda saklanır.
        </p>
        <p className="mt-3 rounded-xl bg-erd-light px-3 py-2.5 text-xs leading-snug text-erd-gray">
          Bulut kaydını açmak için <code>.env.local</code> dosyasına
          <code className="mx-1">NEXT_PUBLIC_SUPABASE_URL</code> ve
          <code className="mx-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
          değerlerini ekleyin.
        </p>
        <Link href="/saha" className="sw-btn-primary mt-5">
          Oynamaya Devam Et
        </Link>
      </div>
      </AuthFrame>
    );
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const supabase = getSupabase();
    if (!supabase) return;

    setBusy(true);
    setError(null);
    setStatus(null);

    const emailRedirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}${withBase("/giris/")}`
        : undefined;

    if (mode === "unuttum" || mode === "yeni") {
      let failure: string | null = null;
      try {
        const { error: authError } =
          mode === "unuttum"
            ? await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: emailRedirectTo,
              })
            : await supabase.auth.updateUser({ password });
        failure = authError?.message ?? null;
      } catch (err) {
        failure = err instanceof Error ? err.message : String(err);
      }
      setBusy(false);
      if (failure) {
        setError(authErrorMessage(failure));
        return;
      }
      if (mode === "unuttum") {
        setStatus(
          "Bu e-postayla bir hesap varsa sıfırlama bağlantısı gönderildi. Bağlantıyı bu cihazda, aynı tarayıcıda açın."
        );
        return;
      }
      finishRecovery();
      setPassword("");
      setMode("giris");
      setStatus("Parolanız değiştirildi.");
      const { data } = await supabase.auth.getSession();
      setCurrentEmail(data.session?.user.email ?? null);
      return;
    }

    let result;
    try {
      result =
        mode === "giris"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({
              email,
              password,
              options: emailRedirectTo ? { emailRedirectTo } : undefined,
            });
    } catch (err) {
      setBusy(false);
      setError(authErrorMessage(err instanceof Error ? err.message : String(err)));
      return;
    }

    setBusy(false);

    if (result.error) {
      setError(authErrorMessage(result.error.message));
      return;
    }

    if (mode === "kayit" && !result.data.session) {
      setStatus(
        "Kayıt alındı. E-posta adresinize gönderilen doğrulama bağlantısına tıklayın."
      );
      return;
    }

    setCurrentEmail(result.data.user?.email ?? email);
    setStatus("Giriş yapıldı. İlerlemeniz artık hesabınıza da kaydedilecek.");
  };

  const handleSignOut = async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    setError(null);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setStatus(null);
      setError("Çıkış yapılamadı. Bağlantınızı kontrol edip tekrar deneyin.");
      return;
    }
    setCurrentEmail(null);
    setStatus("Çıkış yapıldı.");
  };

  const messages = (
    <>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-xs leading-snug text-erd-red">
          {error}
        </p>
      )}
      {status && (
        <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2.5 text-xs leading-snug text-emerald-800">
          {status}
        </p>
      )}
    </>
  );

  return (
    <AuthFrame>
    <div className="mx-auto max-w-md space-y-4">
      <header>
        <h1 className="text-3xl font-black tracking-tight text-white">
          Giriş
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-white/80">
          Giriş yapmak zorunlu değildir. Hesap açarsanız ilerlemeniz
          cihazlar arasında taşınır.
        </p>
      </header>

      {currentEmail && mode !== "yeni" ? (
        <div className="sw-card p-5">
          <p className="text-sm text-erd-charcoal">
            <span className="font-semibold">{currentEmail}</span> olarak giriş
            yaptınız.
          </p>
          <div className="mt-3 space-y-2">{messages}</div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/saha" className="sw-btn-primary">
              Saha Seçimi
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="sw-btn-ghost"
            >
              Çıkış Yap
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="sw-card space-y-4 p-5">
          {mode === "giris" || mode === "kayit" ? (
            <div className="flex gap-1 rounded-xl bg-erd-light p-1">
              {(["giris", "kayit"] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => changeMode(m)}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    mode === m
                      ? "bg-white text-erd-charcoal"
                      : "text-erd-gray hover:text-erd-charcoal"
                  }`}
                >
                  {m === "giris" ? "Giriş Yap" : "Hesap Aç"}
                </button>
              ))}
            </div>
          ) : (
            <h2 className="text-base font-bold text-erd-charcoal">
              {mode === "unuttum" ? "Parola sıfırlama" : "Yeni parola belirleyin"}
            </h2>
          )}

          {mode !== "yeni" && (
            <label className="block">
              <span className="text-sm font-semibold text-erd-charcoal">
                E-posta
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="mt-1 w-full rounded-xl border border-erd-line px-3.5 py-2.5 text-base outline-none focus:border-erd-red focus:ring-2 focus:ring-erd-red/25"
              />
            </label>
          )}

          {mode !== "unuttum" && (
            <label className="block">
              <span className="text-sm font-semibold text-erd-charcoal">
                Parola
              </span>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={
                  mode === "giris" ? "current-password" : "new-password"
                }
                className="mt-1 w-full rounded-xl border border-erd-line px-3.5 py-2.5 text-base outline-none focus:border-erd-red focus:ring-2 focus:ring-erd-red/25"
              />
            </label>
          )}

          {messages}

          <button
            type="submit"
            disabled={busy}
            className="sw-btn-primary w-full disabled:opacity-60"
          >
            {busy
              ? "İşleniyor…"
              : SUBMIT_LABEL[mode]}
          </button>

          {(mode === "giris" || mode === "unuttum") && (
            <button
              type="button"
              onClick={() => changeMode(mode === "giris" ? "unuttum" : "giris")}
              className="block min-h-11 w-full text-center text-sm font-medium text-erd-gray underline underline-offset-2"
            >
              {mode === "giris" ? "Parolamı unuttum" : "Girişe dön"}
            </button>
          )}

          <Link
            href="/saha"
            className="flex min-h-11 items-center justify-center text-sm font-medium text-erd-gray underline underline-offset-2"
          >
            Girişsiz devam et
          </Link>
        </form>
      )}
    </div>
    </AuthFrame>
  );
}
