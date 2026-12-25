# SafeWatch — Erdemir Mühendislik

KKD ve İSG saha simülasyonu. Demir çelik sahasında kontrollük görevi yapan
personelin kendi saha hazırlığını yapmasını, müteahhit çalışanlarını
denetlemesini ve işletmede gördüğü uygunsuzlukları yetki sınırlarına uygun
kanallardan bildirmesini öğreten görsel bir antrenman aracıdır.

Bu bir sınav değildir. Can sistemi yoktur, oyun asla başarısızlıkla bitmez ve
sistem tanı koymaz; yalnızca gelişim göstergesi üretir.

## Teknoloji

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS 4
- Supabase (PostgreSQL + Auth) — opsiyonel
- PWA (manifest + service worker)

## Hızlı Başlangıç

```bash
npm install
npm run dev
```

Tarayıcıda <http://localhost:3000> adresini açın.

Supabase yapılandırılmadan da uygulama çalışır: bölgeler, ekipman kartları ve
senaryolar `content/` klasöründeki yerel veriden okunur, ilerleme tarayıcıda
(`localStorage`) saklanır.

## Supabase Bağlantısı (opsiyonel)

Bulut kaydı ve çoklu cihaz desteği için:

1. Supabase panelinde **SQL Editor**'ı açın ve sırasıyla çalıştırın:
   - `supabase/migrations/0001_init.sql` (tablolar, Row Level Security)
   - `supabase/seed.sql` (11 bölge, ekipman kartları, 6 tam + 24 taslak senaryo)
2. **Project Settings > API** sayfasından `Project URL` ve `anon public`
   anahtarını kopyalayın.
3. Proje kökündeki `.env.local` dosyasını açıp iki satırı doldurun:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
```

Değerlerin başına/sonuna tırnak veya boşluk koymayın.

4. Dev sunucusunu yeniden başlatın (`Ctrl+C`, ardından `npm run dev`).
   Next.js ortam değişkenlerini yalnızca başlangıçta okur.

Bağlantının çalışıp çalışmadığını ana menünün altındaki durum satırından
görebilirsiniz:

| Gösterge          | Anlamı                                                       |
| ----------------- | ------------------------------------------------------------ |
| Gri — yerel içerik | Anahtarlar boş; uygulama `content/` verisiyle çalışıyor       |
| Yeşil — Supabase   | Veriler veritabanından okunuyor, kurulum tamam                |
| Kırmızı — hata     | Anahtar var ama okunamadı; SQL dosyalarını çalıştırın         |

Her iki SQL dosyası da tekrar tekrar çalıştırılabilir; mevcut kayıtları
günceller, çakışma üretmez. Anahtarlar hatalı veya eksikse uygulama çökmez,
yerel içeriğe düşer.

## Klasör Yapısı

```
app/                    Sayfalar (App Router)
  page.tsx              Ana menü
  saha/                 Saha (bölge) seçimi
  senaryo/[id]/         Senaryo oyun ekranı
  sonuc/[id]/           Sonuç ve değerlendirme
  gelisim/              Gelişim Raporum
  nasil-oynanir/        Kurallar
  giris/                Supabase e-posta/parola girişi ve parola sıfırlama
components/             Arayüz bileşenleri
content/                Yerel içerik (bölge, ekipman, senaryo, aksiyon)
lib/                    Tipler, puanlama motoru, ilerleme deposu, veri katmanı
supabase/               SQL şeması ve seed verisi
public/                 PWA manifest, service worker, ikonlar
```

## Logo

Erdemir Mühendislik logosunu `public/logo.png` olarak ekleyin; üst barda
otomatik görünür. Dosya yoksa yazı gösterimi kullanılır.

## Senaryo İçeriği

İlk 6 senaryo tam içerikle hazırdır:

1. Yüksek Fırın — Döküm Kanalı Gözlemi
2. Çelikhane — Döküm Platformu (işletmede uygunsuzluk)
3. Çelikhane — Kaynaklı Tadilat (müteahhit denetimi)
4. Gaz Hatları — Saha İncelemesi
5. Yüksekte/İskele — Kaynak Dikişi Kalite Kontrolü
6. Radyografi — Sahaya Yaklaşım

Kalan 24 senaryo aynı formatta taslak olarak durur ve saha seçiminde "Yakında"
etiketiyle görünür. Bir taslağı doldurmak için:

- Yerel içerik: `content/scenarios.ts` içindeki `draft(...)` satırını tam bir
  senaryo nesnesiyle değiştirin.
- Veritabanı: `scenarios` tablosunda ilgili `slug` kaydının jsonb alanlarını
  doldurup `is_draft` değerini `false` yapın.

## Puanlama

İki eksen ayrı ayrı hesaplanır ve sonuç ekranında ayrı gösterilir:

- **Teknik doğruluk**: tehlike tanıma (%30), kendi donanımı (%40), yüklenici
  denetimi (%15), işletme gözlemi (%15).
- **Kontrollük davranışı**: doğru kanala bildirme, gerektiğinde durdurma,
  yetki sınırını aşmama, kayıt tutma.

Her ipucu kademesi iki eksenden 5 puan düşürür. Geçme/kalma eşiği yoktur.

## Yayın (GitHub Pages)

Canlı adres: <https://anil-keskin.github.io/EM_SafeWatch/>

GitHub kullanıcı adı değiştiği için site proje klasöründe yayınlanır. `main`
dalına her gönderimde `.github/workflows/deploy-github-pages.yml` statik
siteyi derleyip Pages’e yükler.

İlk kurulum (bir kez):

1. Depo **Settings > Pages**
2. **Build and deployment > Source** = **GitHub Actions**
   (Branch/root seçiliyse README görünür, oyun açılmaz.)
   Alternatif: **Deploy from a branch** → `gh-pages` / `/ (root)`
3. Supabase Dashboard → **Authentication → URL Configuration**
   - Site URL: `https://anil-keskin.github.io/EM_SafeWatch`
   - Redirect URLs: `https://em-safewatch.web.app/**`,
     `https://anil-keskin.github.io/EM_SafeWatch/**`
     ve yerel geliştirme için `http://localhost:3000/**`

Üretim derlemesi `.env.production` içindeki publishable anahtarı kullanır
(`service_role` yoktur). GitHub Secrets ile aynı iki değişkeni verirseniz
onlar öncelikli olur.

## Yayın (Vercel)

Repo `anil-keskin/EM_SafeWatch` olmalı (eski `gulsahanillexi` hesabı değil). `gh-pages`
dalı yayınlanmaz; üretim `main` dalıdır.

1. <https://vercel.com> → proje → **Settings > Git**: GitHub reposu
   `anil-keskin/EM_SafeWatch`.
2. **Settings > Environment Variables** — bu iki değer Production + Preview:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://waxigsgovqiwncybppab.supabase.co`
     (`/rest/v1` eklemeyin)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `.env.production` içindeki
     `sb_publishable_…` değeri
3. Dashboard’daki eski/yanlış değerler `.env.production` dosyasını ezer.
   URL’de `/rest/v1` varsa silin, sonra **Deployments → ⋮ → Redeploy**.
4. Supabase **Authentication → URL Configuration** Redirect URLs listesine
   `https://<proje>.vercel.app/**` ekleyin.

## Komutlar

| Komut           | Açıklama                        |
| --------------- | ------------------------------- |
| `npm run dev`   | Geliştirme sunucusu             |
| `npm run build` | Üretim yapısı                   |
| `npm start`     | Üretim sunucusu (build sonrası) |
| `npm run lint`  | ESLint denetimi                 |
