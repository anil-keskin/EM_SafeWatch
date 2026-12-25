export const FEEDBACK_CATEGORIES = [
  "Hata Bildirimi",
  "İçerik Hatası",
  "Öneri",
  "Diğer",
] as const;

export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export const FEEDBACK_TO = "anil.keskin@hotmail.com";
export const FEEDBACK_SUBJECT = "[SafeWatch] Yeni Geri Bildirim";
export const FEEDBACK_ENDPOINT = "/api/send-feedback";
export const FEEDBACK_SUCCESS =
  "Geri bildiriminiz alınmıştır.\nTeşekkür ederiz.";
export const FEEDBACK_ERROR = "Gönderim sırasında bir sorun oluştu.";

export const FEEDBACK_MAIL_OPENED =
  "E-posta uygulamanız açıldı. Mesajı oradan gönderdiğinizde bize ulaşır.";

/** Statik yayında (Firebase, GitHub Pages) form sunucusu yoktur. */
export const FEEDBACK_HAS_SERVER =
  process.env.NEXT_PUBLIC_STATIC_EXPORT !== "true";

export interface FeedbackPayload {
  category: FeedbackCategory;
  name: string;
  email: string;
  message: string;
}

export function isFeedbackCategory(value: string): value is FeedbackCategory {
  return (FEEDBACK_CATEGORIES as readonly string[]).includes(value);
}

export function parseFeedbackPayload(input: unknown): FeedbackPayload | null {
  if (!input || typeof input !== "object") return null;
  const data = input as Record<string, unknown>;
  const category = typeof data.category === "string" ? data.category.trim() : "";
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim() : "";
  const message = typeof data.message === "string" ? data.message.trim() : "";
  if (!isFeedbackCategory(category)) return null;
  if (message.length < 8) return null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return { category, name, email, message };
}

export function formatFeedbackDate(sentAt = new Date()): string {
  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Europe/Istanbul",
  }).format(sentAt);
}

export function buildFeedbackEmail(
  payload: FeedbackPayload,
  sentAt = new Date()
): string {
  return [
    "Kategori:",
    payload.category,
    "",
    "Ad Soyad:",
    payload.name || "Belirtilmedi",
    "",
    "E-posta:",
    payload.email || "Belirtilmedi",
    "",
    "Tarih:",
    formatFeedbackDate(sentAt),
    "",
    "Mesaj:",
    payload.message,
  ].join("\n");
}

/** Aynı mesajı kullanıcının kendi e-posta uygulamasında açar. */
export function feedbackMailto(payload: FeedbackPayload): string {
  const body = buildFeedbackEmail(payload).replace(/\n/g, "\r\n");
  return `mailto:${FEEDBACK_TO}?subject=${encodeURIComponent(
    FEEDBACK_SUBJECT
  )}&body=${encodeURIComponent(body)}`;
}

export async function sendFeedback(
  payload: FeedbackPayload,
  honey = ""
): Promise<void> {
  const response = await fetch(FEEDBACK_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, honey }),
  });

  if (!response.ok) {
    throw new Error("Gönderilemedi");
  }
}
