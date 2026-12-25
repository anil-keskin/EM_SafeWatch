"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { enterAccount, leaveAccount, syncAccount } from "@/lib/progress";
import { RECOVERY_EVENT, getSupabase } from "@/lib/supabase/client";

/**
 * Oturum değişince ilerlemeyi doğru hesaba bağlar ve bulutla eşitler.
 * Kök düzende durur; böylece /giris dahil her sayfadaki giriş ve çıkış yakalanır.
 */
export default function ProgressSync() {
  const router = useRouter();

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;

    let active = true;
    let syncedUserId: string | null = null;

    const onUser = async (userId: string) => {
      enterAccount(userId);
      if (syncedUserId === userId) return;
      syncedUserId = userId;
      const ok = await syncAccount(userId);
      // Başarısızsa sonraki oturum olayında yeniden denenir.
      if (!ok && syncedUserId === userId) syncedUserId = null;
    };
    const onSignedOut = () => {
      syncedUserId = null;
      leaveAccount();
    };

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (data.session) void onUser(data.session.user.id);
      // Hata varsa oturum yok değil, doğrulanamadı demektir; kayda dokunulmaz.
      else if (!error) onSignedOut();
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") onSignedOut();
      else if (session && event !== "INITIAL_SESSION") {
        // Supabase bu geri çağrı içinde yeni istek yapılmamasını ister.
        setTimeout(() => active && void onUser(session.user.id), 0);
      }
    });

    const onRecovery = () => router.push("/giris");
    window.addEventListener(RECOVERY_EVENT, onRecovery);

    return () => {
      active = false;
      sub.subscription.unsubscribe();
      window.removeEventListener(RECOVERY_EVENT, onRecovery);
    };
  }, [router]);

  return null;
}
