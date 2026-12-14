import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger } from "firebase-functions";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

initializeApp();

const ALLOWED_HOSTS = new Set(["www.airbnb.com", "airbnb.com"]);

/**
 * Tarayıcıdan Airbnb'nin .ics takvim linkine doğrudan fetch atmak CORS'a takılıyor
 * (Airbnb Access-Control-Allow-Origin göndermiyor). Bu fonksiyon sunucu tarafında
 * indirip ham metni geri döner. SSRF'e açık bir proxy olmasın diye sadece
 * airbnb.com host'una izin veriyoruz.
 */
export const fetchAirbnbIcal = onCall(
  { region: "europe-west1", cors: true },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Giriş yapmanız gerekiyor.");
    }

    const url = request.data?.url;
    if (typeof url !== "string" || url.trim() === "") {
      throw new HttpsError("invalid-argument", "Geçerli bir URL gönderilmedi.");
    }

    let parsed: URL;
    try {
      parsed = new URL(url.trim());
    } catch {
      throw new HttpsError("invalid-argument", "URL çözümlenemedi.");
    }

    if (parsed.protocol !== "https:" || !ALLOWED_HOSTS.has(parsed.hostname)) {
      throw new HttpsError(
        "invalid-argument",
        "Sadece airbnb.com'un takvim linkine izin veriliyor."
      );
    }

    let res: Response;
    try {
      res = await fetch(parsed.toString(), {
        headers: { "User-Agent": "KonTak/1.0 (+https://kontak-rezervasyon.web.app)" },
      });
    } catch {
      throw new HttpsError("unavailable", "Airbnb'ye ulaşılamadı.");
    }

    if (!res.ok) {
      throw new HttpsError(
        "unavailable",
        `Airbnb linki alınamadı (HTTP ${res.status}).`
      );
    }

    const text = await res.text();
    return { icsContent: text };
  }
);

// Gizlilik politikası md.7 ile aynı süre: silinen kopyalar bu kadar gün sonra kalıcı silinir (KVKK md.7).
const SILINEN_SAKLAMA_GUN = 90;

/**
 * Her gece users/{uid}/silinenler altındaki süresi dolmuş kopyaları ve kayıt formu kopyalarının
 * Storage'daki PDF'lerini kalıcı siler. Collection group sorgusu ayrı indeks istediği için
 * kullanıcı kullanıcı geziliyor (kullanıcı sayısı küçük).
 */
export const eskiSilinenleriTemizle = onSchedule(
  { schedule: "every day 03:00", timeZone: "Europe/Istanbul", region: "europe-west1" },
  async () => {
    const db = getFirestore();
    const bucket = getStorage().bucket("kontak-rezervasyon.firebasestorage.app");
    const sinirMs = Date.now() - SILINEN_SAKLAMA_GUN * 24 * 60 * 60 * 1000;
    let toplam = 0;

    for (const user of (await db.collection("users").listDocuments())) {
      const eskiler = await user.collection("silinenler").where("silinmeZamaniMs", "<", sinirMs).get();
      for (const s of eskiler.docs) {
        if (s.get("tur") === "kayit") {
          // PDF hiç yüklenmemiş olabilir
          await bucket.file(`kayitlar/${user.id}/${s.get("orijinalId")}.pdf`).delete({ ignoreNotFound: true });
        }
        await s.ref.delete();
        toplam++;
      }
    }
    logger.info(`${SILINEN_SAKLAMA_GUN} günü geçen ${toplam} silinen kopya kalıcı silindi.`);
  }
);
