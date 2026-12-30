/**
 * Saha diyaloğu: yetki sınırı ve iletişim antrenmanı.
 *
 * Turlar senaryonun kendi verisinden üretilir (yüklenici eksikleri, işletme
 * personeli, iş izni, doğru aksiyonlar). Böylece her senaryoda ayrı içerik
 * yazmadan gerçekçi bir saha konuşması çıkar. Her seçeneğin gerekçesi
 * kurumsal ve öğretici dilde yazılmıştır.
 */

import { incidentStory } from "@/content/time-machine";
import type { EquipmentItem, Scenario } from "@/lib/types";

export type Verdict = "dogru" | "yetki" | "zayif";

export interface DialogueOption {
  id: string;
  text: string;
  verdict: Verdict;
  feedback: string;
  /** Karşı tarafın bu cevaba tepkisi. */
  reply: string;
}

export interface DialogueRound {
  id: string;
  speaker: { role: "yuklenici" | "isletme"; title: string; org: string };
  situation: string;
  line: string;
  options: DialogueOption[];
}

export interface DialoguePick {
  roundId: string;
  optionId: string;
  verdict: Verdict;
}

export interface DialogueResult {
  correct: number;
  total: number;
  picks: (DialoguePick & { line: string; answer: string; feedback: string; speaker: string })[];
}

const WEARABLE = new Set(["bas", "goz", "solunum", "isitme", "el", "ayak", "govde", "yuksekte", "olcum"]);

/** Cümle içinde küçük harf; CO, IR, FFP3, HI3 gibi kısaltmalar olduğu gibi kalır. */
function inSentence(name: string): string {
  return name
    .split(" ")
    .map((w) => (/^[^a-zçğıöşü]*[A-Z]{2}[^a-zçğıöşü]*$/.test(w) ? w : w.toLocaleLowerCase("tr")))
    .join(" ");
}

/** Bu işte işletmenin keseceği enerji ne? Yoksa vana ya da şalter sorulmaz. */
function isolationPoint(scenario: Scenario): "vana" | "şalter" | null {
  const b = scenario.briefing;
  if (b.gaz) return "vana";
  return /EKED|kilit|enerji|trafo|şalter|gerilim|hidrolik|basın/i.test(`${b.is_izni ?? ""} ${b.ozel_not ?? ""}`)
    ? "şalter"
    : null;
}

/** Seçenek sırası senaryoya göre sabit ama doğru cevap hep aynı yerde değil. */
function shuffle<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildDialogue(scenario: Scenario, equipment: EquipmentItem[]): DialogueRound[] {
  const byCode = new Map(equipment.map((e) => [e.code, e]));
  const name = (code: string) => byCode.get(code)?.name ?? code;
  const contractor = scenario.actors.find((a) => a.type === "yuklenici");
  const operator = scenario.actors.find((a) => a.type === "isletme");
  const actions = new Set(scenario.correct_actions);
  const rounds: DialogueRound[] = [];

  // Zaman Makinesi: bu olaya özel konuşma, genel turların yerini alır.
  const story = incidentStory(scenario.slug);
  if (story?.talk && contractor) {
    const { who, situation, line, options } = story.talk;
    rounds.push({
      id: "olay",
      speaker: { role: "yuklenici", title: who, org: contractor.employer },
      situation,
      line,
      options: shuffle(
        options.map(([verdict, text, feedback, reply], i) => ({ id: `o${i + 1}`, text, verdict, feedback, reply: reply ?? "" })),
        scenario.slug + "tm1"
      ),
    });
    rounds.push({
      id: "yarin",
      speaker: { role: "yuklenici", title: who, org: contractor.employer },
      situation: "Gün bitiyor. Yarının iş programını konuşuyorsunuz.",
      line: `${story.habit} Bugün bir şey olmadı, yarın da aynı şekilde devam ederiz.`,
      options: shuffle(
        [
          {
            id: "sart",
            text: `Bugün olmaması yarın olmayacağı anlamına gelmez. ${story.rule}`,
            verdict: "dogru" as const,
            feedback: "Doğru. Yarını değiştiren şey uyarı değil, net bir şarttır: ne yapılmadan işin başlamayacağı belli.",
            reply: "Anlaşıldı şefim. Sabah ekibe ilk bunu anlatırım.",
          },
          {
            id: "dikkat",
            text: "Tamam, ama yarın daha dikkatli olun.",
            verdict: "zayif" as const,
            feedback: "“Dikkatli olun” bir önlem değildir. Yöntem aynı kaldıkça risk de aynı kalır.",
            reply: "Oluruz şefim, merak etmeyin.",
          },
          {
            id: "ben-yonetirim",
            text: "Yarın ben de gelirim, işi başınızda ben yönetirim.",
            verdict: "yetki" as const,
            feedback: "Yetki aşımı. İşi yüklenici yönetir. Siz şartı koyar, uygulandığını denetler, uygulanmazsa durdurursunuz.",
            reply: "O zaman sorumluluk da sizde şefim.",
          },
        ],
        scenario.slug + "tm2"
      ),
    });
  }

  // 1) Yüklenici şefi eksik KKD için göz yumulmasını ister.
  const gap = scenario.contractor_gaps.find((c) => WEARABLE.has(byCode.get(c)?.category_id ?? ""));
  if (!story?.talk && contractor && gap) {
    const item = name(gap);
    const stop = actions.has("durdur_muteahhit");
    rounds.push({
      id: "kkd-pazarlik",
      speaker: { role: "yuklenici", title: "Müteahhit saha şefi", org: contractor.employer },
      situation: `${item} eksikliğini fark ettiniz ve ekibe söylediniz. Saha şefi yanınıza geliyor.`,
      line: `Şefim, ${inSentence(item)} şu an depoda kaldı. İş beş dakikalık, bitirince hemen tamamlarız. Bu seferlik göz yumun, iş programı sıkışık.`,
      options: shuffle(
        [
          {
            id: "net",
            text: stop
              ? `Olmaz. ${item} gelmeden bu iş devam etmez; çalışmayı şu an durduruyorum. Firma saha sorumlunuza da bildiriyorum.`
              : `${item} tamamlanmadan bu noktada çalışma yok. Eksik gelene kadar bekleyin; durumu firma sorumlunuza iletip kayda alıyorum.`,
            verdict: "dogru" as const,
            feedback:
              "KKD eksikliği pazarlık konusu değildir. Yüklenici çalışmasını durdurma yetkiniz sözleşme kapsamındadır; eksiği firma saha sorumlusuna iletmek doğru kanaldır. Net, sakin ve gerekçeli talimat işbirliğini korur.",
            reply: "Tamam şefim, haklısınız. Hemen getirtiyorum, gelene kadar kimse başlamıyor.",
          },
          {
            id: "goz-yum",
            text: "Peki, çabuk bitirin ama bir dahakine dikkat edin.",
            verdict: "zayif" as const,
            feedback:
              "Göz yummak uygunsuzluğu onaylamaktır. Bir olay olursa kayıtlara 'mühendislik gördü ve izin verdi' olarak geçer. Beş dakikalık işler, kazaların en sık görüldüğü işlerdir.",
            reply: "Sağ olun şefim, iki dakikada bitiriyoruz.",
          },
          {
            id: "kendi-kkd",
            text: `Al, bende yedek ${inSentence(item)} var; bunu kullanın, devam edin.`,
            verdict: "zayif" as const,
            feedback:
              "İyi niyetli ama yanlış. KKD temini, uygunluğu ve eğitimi çalışanın işvereninin, yani yüklenicinin yükümlülüğüdür (6331 sayılı Kanun, KKD Kullanımı Hakkında Yönetmelik). Kendi donanımınızı vermek sistemi atlar ve sorumluluğu üstlenmenize yol açar.",
            reply: "Eyvallah şefim, siz olmasanız ne yapardık.",
          },
          {
            id: "tehdit",
            text: "Sizi bu sahadan attırırım, firmanıza ceza kesilecek!",
            verdict: "zayif" as const,
            feedback:
              "Tehdit dili eksiği çözmez, işbirliğini bozar ve sahada gizlemeyi artırır. Yaptırımı sözleşme süreci belirler; sizin işiniz net talimat ve doğru kanala bildirimdir.",
            reply: "Abi niye bağırıyorsun, tamam getiriyoruz...",
          },
        ],
        scenario.slug + "r1"
      ),
    });
  }

  // 2) İşletme ile yetki sınırı.
  if (!story?.talk && operator) {
    const opGap = scenario.operator_gaps[0];
    if (opGap) {
      const item = name(opGap);
      rounds.push({
        id: "isletme-yetki",
        speaker: { role: "isletme", title: "İşletme personeli", org: operator.employer },
        situation: `İşletme personelinde ${inSentence(item)} eksik. Uyardığınızda tepki geliyor.`,
        line: "Kusura bakmayın, biz işletmeyiz. Bizim KKD'mize siz karışamazsınız, siz müteahhide bakın.",
        options: shuffle(
          [
            {
              id: "kanal",
              text: `Size talimat vermiyorum. Ama ${inSentence(item)} eksikliğini işletme sorumlunuza ve İSG birimine bildiriyorum; kaydını da alıyorum.`,
              verdict: "dogru" as const,
              feedback:
                "Doğru. İşletme personeline doğrudan talimat yetkiniz yoktur, ama gördüğünüz tehlikeyi tehlikenin sahibine (işletme sorumlusu) ve kurumsal İSG birimine bildirmek yükümlülüğünüzdür.",
              reply: "Peki, siz bildirin. Amirim gelince konuşuruz.",
            },
            {
              id: "talimat",
              text: `Ben kontrolüm. ${item} olmadan burada çalışamazsın, hemen alanı terk et!`,
              verdict: "yetki" as const,
              feedback:
                "Yetki aşımı. Niyetiniz doğru olsa da işletme personeline talimat veremezsiniz; bu sorumluluk karmaşası yaratır ve işletmeyle ilişkiyi zedeler. Doğru yol işletme sorumlusu ve İSG birimine bildirmektir.",
              reply: "Sen kimsin de bana alan terk ettiriyorsun? Amirime şikâyet edeceğim.",
            },
            {
              id: "sessiz",
              text: "Haklısınız, beni ilgilendirmez.",
              verdict: "zayif" as const,
              feedback:
                "Yetkiniz olmaması sorumluluğunuzun olmadığı anlamına gelmez. Gördüğünüz tehlikeyi bildirmemek, bir olay sonrası 'gördü ama söylemedi' sonucunu doğurur.",
              reply: "Tamam o zaman.",
            },
          ],
          scenario.slug + "r2"
        ),
      });
    } else if (!isolationPoint(scenario)) {
      rounds.push({
        id: "isletme-yonetim",
        speaker: { role: "isletme", title: "İşletme vardiya amiri", org: operator.employer },
        situation: "İşletme vardiya amiri telsizden size ulaşıyor.",
        line: "Ben başka hattayım, yetişemiyorum. Bizim elemanlara da siz söyleyin ne yapacaklarını, işi siz yönetin.",
        options: shuffle(
          [
            {
              id: "isletme-sorumlu",
              text: "İşletme personelini ben yönetemem; sizin ya da yetkili birinizin gelmesi gerekir. Sahada gördüğüm riski size şimdi iletiyorum.",
              verdict: "dogru" as const,
              feedback:
                "Doğru. İşletme personeline talimatı kendi sorumlusu verir. Siz gördüğünüz riski işletme sorumlusuna iletirsiniz.",
              reply: "Haklısınız, vardiya mühendisini gönderiyorum.",
            },
            {
              id: "ben-yonetirim",
              text: "Tamam, sizin ekibi de ben yönlendiririm.",
              verdict: "yetki" as const,
              feedback:
                "Yetki aşımı. İşletme personeline iş vermek görev tanımınızda değildir; kimin talimat verdiği belirsizleşir ve sorumluluk karışır.",
              reply: "Süper, çocuklara haber veriyorum.",
            },
            {
              id: "bekle",
              text: "Bizi ilgilendirmez, siz bilirsiniz.",
              verdict: "zayif" as const,
              feedback:
                "Üstlenmemek doğru ama yeterli değil. Gördüğünüz riski işletme sorumlusuna iletmek görevinizdir.",
              reply: "Peki, bakarız bir şekilde.",
            },
          ],
          scenario.slug + "r2c"
        ),
      });
    } else {
      const valve = isolationPoint(scenario) === "vana";
      rounds.push({
        id: "izolasyon",
        speaker: { role: "isletme", title: "İşletme vardiya amiri", org: operator.employer },
        situation: "İşletme vardiya amiri telsizden size ulaşıyor.",
        line: `Bizim ekip yetişemiyor. Müteahhit başlamadan önce ${valve ? "hattaki vanayı" : "ekipmanın şalterini"} sizin ekip kapatıversin, iş hızlansın.`,
        options: shuffle(
          [
            {
              id: "isletme-sorumlu",
              text: `İzolasyon işletmenin sorumluluğunda. ${valve ? "Vanayı" : "Şalteri"} sizin yetkili personeliniz kapatıp kilitlemeli; teyidi iş iznine işlendikten sonra iş başlar.`,
              verdict: "dogru" as const,
              feedback:
                "Doğru. Enerji/akış izolasyonu ve kilitleme işletmenin sorumluluğundadır. Siz izolasyonu yapmaz, teyit edilip iş iznine işlendiğini kontrol edersiniz.",
              reply: "Anlaşıldı, operatörü gönderiyorum. Kilit-etiket yapılınca haber veririz.",
            },
            {
              id: "biz-kapatalim",
              text: "Tamam, bizim ekipten biri kapatsın, beklemeyelim.",
              verdict: "yetki" as const,
              feedback:
                "Yetki aşımı. İşletmenin tesisatına müdahale etmek sizin görev tanımınızda değildir; yanlış nokta, eksik kilitleme veya izinsiz müdahale ciddi olaylara yol açar.",
              reply: "Süper, hangisi olduğunu çocuklara tarif ederim.",
            },
            {
              id: "bekle",
              text: "Bizi ilgilendirmez, siz bilirsiniz.",
              verdict: "zayif" as const,
              feedback:
                "Müdahale etmemek doğru ama yeterli değil. İzolasyonun nasıl yapılacağını netleştirmek ve iş izni teyidi olmadan işin başlamayacağını belirtmek kontrollüğün işidir.",
              reply: "Peki, bakarız bir şekilde.",
            },
          ],
          scenario.slug + "r2b"
        ),
      });
    }
  }

  // 3) İş izni / ölçüm güncelliği.
  if (!story?.talk && actions.has("izin_kontrol") && contractor) {
    const permit = scenario.briefing.is_izni ?? "";
    const talk = /HAZIRLIK|TAMAMLANMADI/.test(permit)
      ? {
          line: "İzin zaten hazırlanıyor, nasıl olsa çıkacak. Vakit kaybetmeyelim, başlayalım.",
          right: "İzin tamamlanmadan iş başlamaz. Eksik şartlar sahada sağlanıp izne işlenecek, izin onaylanacak, ondan sonra başlarsınız.",
          why: "Doğru. Hazırlık aşamasındaki izin, izin değildir. Şartlar sağlanıp yetkili onaylamadan çalışma başlamaz.",
          weak: "Çıkacaksa sorun yok, siz hazırlanıp başlayın.",
          weakWhy: "Çıkacağı varsayılan izin koruma sağlamaz. İzin, eksik şartların tamamlandığını göstermek için vardır.",
          over: "Ben kefilim, izni ben onaylamış sayın.",
          overReply: "Siz onayladıysanız tamam, başlıyoruz o zaman.",
          ok: "Peki şefim, izin çıkana kadar bekliyoruz.",
        }
      : /ölçüm/i.test(permit)
        ? {
            line: "İzin sabah imzalandı, ölçüm de yapıldı. Tekrar ölçtürmeye gerek yok, başlayalım.",
            right: "İzin, ölçüm anındaki koşullar için geçerlidir. Güncel ölçüm yapılıp izne işlenmeden başlamayın.",
            why: "Doğru. İş izni bir kâğıt değil, belirli koşullara verilmiş onaydır. Ölçümün üzerinden zaman geçtiyse veya ortam değiştiyse izin şartları yeniden kontrol ettirilir.",
            weak: "İmzalıysa sorun yok, başlayabilirsiniz.",
            weakWhy: "İmza, koşulların hâlâ geçerli olduğunu göstermez. Gaz birikmesi, sıcaklık veya kapsam değişikliği izni geçersiz kılabilir.",
            over: "Ben dedektörümle bakayım, temizse ben onay veririm, başlarsınız.",
            overReply: "Siz ölçtüyseniz tamam, başlıyoruz o zaman.",
            ok: "Peki şefim, ölçüm ekibini çağırıyorum.",
          }
        : {
            line: "İzin imzalı şefim. Şartlara tek tek bakmaya gerek yok, devam edelim.",
            right: "İzin, şartları sahada sağlandığı sürece geçerlidir. Şartları yerinde görüp teyit ettirmeden devam etmeyin.",
            why: "Doğru. İş izni bir kâğıt değil, belirli koşullara verilmiş onaydır. Sahadaki durum izinle uyuşmuyorsa şartlar yeniden kontrol ettirilir.",
            weak: "İmzalıysa sorun yok, devam edebilirsiniz.",
            weakWhy: "İmza, şartların şu anda sağlandığını göstermez. Kapsam ya da saha değiştiyse izin de yeniden değerlendirilir.",
            over: "Ben bir göz atayım; uygunsa ben onay veririm.",
            overReply: "Siz baktıysanız tamam, devam ediyoruz o zaman.",
            ok: "Peki şefim, izin sorumlusunu çağırıyorum.",
          };
    rounds.push({
      id: "izin",
      speaker: { role: "yuklenici", title: "Müteahhit saha şefi", org: contractor.employer },
      situation: scenario.briefing.is_izni
        ? `İş izni notu: "${scenario.briefing.is_izni}"`
        : "İş izninin koşulları sahadaki durumla örtüşmüyor.",
      line: talk.line,
      options: shuffle(
        [
          {
            id: "yeniden",
            text: talk.right,
            verdict: "dogru" as const,
            feedback: talk.why,
            reply: talk.ok,
          },
          {
            id: "imzaliysa",
            text: talk.weak,
            verdict: "zayif" as const,
            feedback: talk.weakWhy,
            reply: "Tamamdır, başlıyoruz.",
          },
          {
            id: "ben-olcerim",
            text: talk.over,
            verdict: "yetki" as const,
            feedback:
              "Yetki aşımı. İzni onaylamak ve giriş öncesi ölçümü resmileştirmek iş izni sisteminin yetkilisine aittir. Kişisel dedektörünüz yalnızca kendi güvenliğiniz içindir.",
            reply: talk.overReply,
          },
        ],
        scenario.slug + "r3"
      ),
    });
  }

  // 4) Kayıt: "tutanağa yazmasanız?"
  if (contractor) {
    rounds.push({
      id: "kayit",
      speaker: { role: "yuklenici", title: "Müteahhit saha şefi", org: contractor.employer },
      situation: "Eksikler giderildi. Ayrılmadan önce şef bir ricada bulunuyor.",
      line: "Şefim eksikleri tamamladık. Tutanağa yazmasanız olmaz mı? Firmada başımız ağrır.",
      options: shuffle(
        [
          {
            id: "kayit-al",
            text: "Kayda alıyorum. Amaç ceza değil, tekrarını önlemek. Giderildiğini de aynı tutanağa yazıyorum.",
            verdict: "dogru" as const,
            feedback:
              "Doğru. Kayıt altına alınmayan uygunsuzluk izlenemez ve tekrar eder. Giderildiğini de yazmak hem adil hem de iyi bir saha pratiğidir.",
            reply: "Peki, giderildi diye de yazarsanız sorun yok.",
          },
          {
            id: "yazmam",
            text: "Madem giderildi, bu seferlik yazmıyorum.",
            verdict: "zayif" as const,
            feedback:
              "Kayıtsız uygunsuzluk, istatistikte görünmez ve kök neden analizi yapılamaz. Aynı eksik başka vardiyada tekrar eder.",
            reply: "Sağ olun şefim, unutmayız.",
          },
          {
            id: "pazarlik",
            text: "Yazmam ama bundan sonra her eksiğiniz için sözleşme cezası işletirim.",
            verdict: "zayif" as const,
            feedback:
              "Kayıt ile yaptırım arasında pazarlık yapılmaz. Kayıt standart prosedürdür; yaptırım kararı sözleşme yönetimine aittir.",
            reply: "Anlaştık şefim.",
          },
        ],
        scenario.slug + "r4"
      ),
    });
  }

  return rounds;
}

export function summarizeDialogue(rounds: DialogueRound[], picks: DialoguePick[]): DialogueResult {
  const seen = new Set<string>();
  const rows = picks
    .filter((p) => (seen.has(p.roundId) ? false : (seen.add(p.roundId), true)))
    .map((p) => {
      const round = rounds.find((r) => r.id === p.roundId);
      const option = round?.options.find((o) => o.id === p.optionId);
      if (!round || !option) return null;
      return {
        ...p,
        line: round.line,
        answer: option.text,
        feedback: option.feedback,
        speaker: `${round.speaker.title} · ${round.speaker.org}`,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  return {
    correct: rows.filter((r) => r.verdict === "dogru").length,
    total: rounds.length,
    picks: rows,
  };
}
