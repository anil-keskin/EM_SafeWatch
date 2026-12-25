/**
 * Supabase'deki yayımlanmış senaryoları `content/scenarios.snapshot.json`
 * dosyasına kopyalar. Uygulama veritabanına ulaşamazsa (proje duraklatılmış,
 * saha interneti yok) bu kopya ile tüm senaryolar oynanabilir kalır.
 *
 * Yalnızca herkese açık anahtarla, RLS'in izin verdiği satırlar okunur.
 * Kullanım: npm run snapshot
 */
import { readFileSync, writeFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.production", "utf8")
    .split(/\r?\n/)
    .filter((line) => /^[A-Z_]+=/.test(line))
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i), line.slice(i + 1).trim().replace(/^"|"$/g, "")];
    })
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key =
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error(".env.production içinde Supabase adresi/anahtarı yok.");

const res = await fetch(
  `${url.replace(/\/$/, "")}/rest/v1/scenarios?select=*&is_published=eq.true&order=slug`,
  { headers: { apikey: key } }
);
if (!res.ok) throw new Error(`Supabase yanıtı: ${res.status}`);
const rows = await res.json();
if (!Array.isArray(rows) || rows.length < 30) {
  throw new Error(`Beklenenden az senaryo geldi (${rows?.length}); kopya güncellenmedi.`);
}

const DROP = new Set(["id", "created_at", "updated_at", "created_by"]);
const clean = rows.map((row) =>
  Object.fromEntries(Object.entries(row).filter(([k, v]) => !DROP.has(k) && v !== null))
);
writeFileSync("content/scenarios.snapshot.json", JSON.stringify(clean, null, 1) + "\n");
console.log(`${clean.length} senaryo kaydedildi.`);
