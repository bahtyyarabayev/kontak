// Hakkımızda sayfasının metni. React sayfası (HakkimizdaPage) ve scripts/prerender.ts bu dosyayı okur;
// bu yüzden yalnızca tip importu ve veri içerir.
import type { Blok } from '../rehber/yazilar'

export const HAKKIMIZDA_BASLIK = 'Hakkımızda | KonTak'
export const HAKKIMIZDA_ACIKLAMA = 'KonTak, pansiyon, apart, butik otel ve villa gibi küçük konaklama işletmeleri için geliştirilen Türkçe rezervasyon takvimidir. Amacımız, ilkelerimiz ve içeriklerimizi nasıl hazırladığımız.'
export const HAKKIMIZDA_TARIH = '2026-11-11'

export const HAKKIMIZDA_GIRIS = 'KonTak, pansiyon, apart, butik otel, villa ve bungalov gibi küçük ve orta ölçekli konaklama işletmeleri için geliştirilmiş, Türkçe bir rezervasyon takvimidir. Web tarayıcısından ve Android uygulamasından aynı hesapla kullanılır.'

export const HAKKIMIZDA_BLOKLAR: Blok[] = [
  { tur: 'h2', metin: 'Neden KonTak?' },
  { tur: 'p', metin: 'Türkiye\'deki konaklama işletmelerinin büyük bir kısmı birkaç ile birkaç düzine oda arasında hizmet veren aile işletmeleridir. Bu işletmelerde rezervasyonlar çoğu zaman bir ajandaya, duvar takvimine, telefon notlarına ve WhatsApp yazışmalarına dağılmış durumdadır. Sezon yoğunlaştığında aynı odanın iki kez satılması, alınan kaporanın unutulması ya da misafir bilgisinin bulunamaması gibi sorunlar kaçınılmaz hâle gelir.' },
  { tur: 'p', metin: 'Büyük oteller için geliştirilmiş yazılımlar ise küçük bir işletme için çoğu zaman fazla karmaşık ve pahalıdır. KonTak bu boşluğu doldurmak için yola çıktı: kurulum gerektirmeyen, birkaç dakikada öğrenilen ve telefondan rahatça kullanılan bir rezervasyon takvimi.' },
  { tur: 'h2', metin: 'Neler sunuyoruz?' },
  { tur: 'liste', maddeler: [
    'Odaları satır, günleri sütun olarak gösteren görsel rezervasyon takvimi',
    'Oda, daire, villa, stüdyo gibi farklı birim türlerinin yönetimi',
    'Kapora, tam ödeme ve kalan bakiye takibi ile mali rapor',
    'Misafir kayıtları ve yazdırılabilir kayıt formu',
    'Her sabah o gün giriş ve çıkış yapacak misafirler için hatırlatma',
    'Rezervasyon sonrası misafire WhatsApp ile bilgilendirme mesajı',
    'Airbnb takvim senkronizasyonu',
    'Web ve mobil uygulama arasında anlık eşitleme',
  ] },
  { tur: 'p', metin: 'Bunlara ek olarak sitemizde, üyelik gerektirmeyen ücretsiz hesaplayıcılar (doluluk oranı, kapora ve iptal iadesi, sezon fiyatı, konaklama vergisi) ve konaklama işletmecileri için hazırlanmış rehber yazıları yayımlıyoruz.' },
  { tur: 'h2', metin: 'İlkelerimiz' },
  { tur: 'liste', maddeler: [
    'Sadelik: Her yeni özelliği, bir pansiyon işletmecisinin yoğun bir sezon gününde kullanıp kullanmayacağını düşünerek ekliyoruz.',
    'Verileriniz sizindir: Rezervasyon ve misafir bilgileriniz yalnızca hizmeti sunmak için işlenir, üçüncü kişilere satılmaz. Hesabınızı ve tüm verilerinizi istediğiniz zaman silebilirsiniz.',
    'Ücretsiz başlangıç: Küçük işletmelerin KonTak\'ı ücretsiz planla denemesini ve ihtiyaç duyduğunda paket almasını istiyoruz.',
    'Türkçe ve yerel: Arayüz, destek ve içeriklerimiz Türkçedir; Türkiye\'deki işletmelerin günlük ihtiyaçlarını esas alır.',
  ] },
  { tur: 'h2', metin: 'İçeriklerimizi nasıl hazırlıyoruz?' },
  { tur: 'p', metin: 'Rehber yazıları ve araç sayfalarındaki açıklamalar KonTak Ekibi tarafından yazılır. Amacımız, konaklama işletmecilerinin günlük işlerinde karşılaştıkları sorulara pratik ve anlaşılır cevaplar vermektir. Hesaplama araçlarındaki formüller sayfada açıkça gösterilir; böylece sonuçları kendiniz de kontrol edebilirsiniz.' },
  { tur: 'p', metin: 'Vergi, kişisel verilerin korunması veya tüketici hakları gibi mevzuatla ilgili konularda ilgili kanun ve resmî kurum duyurularını esas alırız. Ancak bu içerikler bilgilendirme amaçlıdır; hukuki veya mali danışmanlık yerine geçmez. Mevzuat değiştiğinde ilgili sayfaları güncelleriz ve her sayfada son güncelleme tarihini belirtiriz.' },
  { tur: 'not', metin: 'Bir içerikte hata veya güncelliğini yitirmiş bir bilgi fark ederseniz destek.kontak@gmail.com adresine yazmanız veya iletişim formunu kullanmanız yeterli; en kısa sürede inceleyip düzeltiriz.' },
  { tur: 'h2', metin: 'Bize ulaşın' },
  { tur: 'p', metin: 'Soru, öneri, hata bildirimi veya iş birliği talepleriniz için destek.kontak@gmail.com adresinden ya da sitemizdeki iletişim formundan bize ulaşabilirsiniz. Mesajlarınızı KonTak Ekibi okur ve yanıtlar.' },
]
