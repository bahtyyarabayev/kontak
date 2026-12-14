// Ücretsiz araç sayfalarının metinleri. Hem React sayfaları (AraclarPage / AracPage) hem de
// build sonrası statik HTML üreten scripts/prerender.ts bu dosyayı okur; bu yüzden dosya yalnızca
// tip importu (Node çalıştırırken silinir) ve veri içerir. Hesaplayıcı bileşenleri AracPage'de eşlenir.
import type { Blok } from '../rehber/yazilar'

export interface Arac {
  slug: string
  baslik: string // sayfa H1
  kisaAd: string // kart ve menü
  ozet: string // meta description + kart metni
  giris: string // H1 altındaki kısa paragraf
  tarih: string // YYYY-MM-DD, son güncelleme
  bloklar: Blok[] // hesaplayıcının altındaki açıklama
}

export const ARACLAR_BASLIK = 'Ücretsiz Araçlar – Konaklama İşletmeleri İçin Hesaplayıcılar | KonTak'
export const ARACLAR_ACIKLAMA = 'Pansiyon, apart ve oteller için ücretsiz doluluk oranı, ADR, RevPAR, kapora, iptal iadesi, sezon fiyatı ve KDV / konaklama vergisi hesaplayıcıları. Üyelik gerekmez.'

export const ARACLAR: Arac[] = [
  {
    slug: 'doluluk-orani-adr-revpar-hesaplama',
    baslik: 'Doluluk Oranı, ADR ve RevPAR Hesaplama Aracı',
    kisaAd: 'Doluluk / ADR / RevPAR',
    ozet: 'Pansiyon, apart ve oteller için ücretsiz doluluk oranı, ortalama gecelik fiyat (ADR) ve oda başı gelir (RevPAR) hesaplayıcı. Formüller, örnek hesap ve yorumlama ipuçları.',
    giris: 'Oda sayınızı, dönemin gün sayısını, satılan oda-gece sayısını ve konaklama gelirinizi girin; doluluk oranı, ortalama gecelik fiyat (ADR) ve kullanılabilir oda başına gelir (RevPAR) anında hesaplansın. Hesaplama tarayıcınızda yapılır, girdiğiniz rakamlar hiçbir yere gönderilmez.',
    tarih: '2026-11-11',
    bloklar: [
      { tur: 'h2', metin: 'Bu üç gösterge ne anlatır?' },
      { tur: 'p', metin: 'Konaklama sektöründe performans genellikle üç temel rakamla ölçülür. Doluluk oranı odalarınızın ne kadarının satıldığını, ADR (Average Daily Rate, ortalama günlük fiyat) satılan odaları ortalama kaça sattığınızı, RevPAR (Revenue Per Available Room, kullanılabilir oda başına gelir) ise bu ikisinin birlikte ne kadar para kazandırdığını gösterir. Tek başına doluluk ya da tek başına fiyat yanıltıcı olabilir; RevPAR ikisini tek bir rakamda birleştirdiği için dönemleri ve fiyat stratejilerini karşılaştırmanın en sağlıklı yoludur.' },
      { tur: 'h2', metin: 'Formüller' },
      { tur: 'tablo', basliklar: ['Gösterge', 'Formül', 'Ne söyler?'], satirlar: [
        ['Kullanılabilir oda-gece', 'Oda sayısı × dönemdeki gün sayısı', 'Satılabilecek en fazla gece sayısı'],
        ['Doluluk oranı', 'Satılan oda-gece ÷ kullanılabilir oda-gece × 100', 'Kapasitenin yüzde kaçı satıldı'],
        ['ADR', 'Konaklama geliri ÷ satılan oda-gece', 'Satılan bir gecenin ortalama fiyatı'],
        ['RevPAR', 'Konaklama geliri ÷ kullanılabilir oda-gece', 'Boş odalar dahil, oda başına bir gecelik gelir'],
      ] },
      { tur: 'p', metin: 'RevPAR aynı zamanda doluluk oranı ile ADR\'nin çarpımına eşittir. Yani doluluğunuz %80, ADR\'niz 2.500 TL ise RevPAR\'ınız 2.000 TL\'dir. Bu eşitlik, fiyatı mı artırmanız yoksa doluluğu mu yükseltmeniz gerektiğini düşünürken pratik bir kontrol sağlar.' },
      { tur: 'h2', metin: 'Örnek hesap: 8 odalı bir pansiyonun temmuz ayı' },
      { tur: 'p', metin: '8 odalı bir pansiyon düşünelim. Temmuz 31 gün sürdüğü için kullanılabilir oda-gece sayısı 8 × 31 = 248\'dir. Ay boyunca toplam 198 oda-gece satılmış ve konaklamadan 594.000 TL gelir elde edilmiş olsun.' },
      { tur: 'liste', maddeler: [
        'Doluluk oranı: 198 ÷ 248 = %79,8',
        'ADR: 594.000 ÷ 198 = 3.000 TL',
        'RevPAR: 594.000 ÷ 248 = yaklaşık 2.395 TL',
      ] },
      { tur: 'p', metin: 'Bu pansiyon temmuzda odalarının yaklaşık beşte dördünü satmış, satılan odalardan ortalama 3.000 TL almış ve boş geceler de hesaba katıldığında her oda her gece işletmeye yaklaşık 2.395 TL kazandırmıştır.' },
      { tur: 'h2', metin: 'Yüksek doluluk her zaman iyi mi?' },
      { tur: 'p', metin: 'Aşağıdaki iki senaryo, aynı 10 odalı tesisin 30 günlük bir dönemdeki iki farklı fiyat stratejisini gösteriyor. B senaryosunda fiyat daha düşük olmasına rağmen doluluk artışı daha fazla gelir getiriyor. Ancak tersi de sık görülür: fiyatı çok düşürüp odaları doldurmak, temizlik, enerji ve kahvaltı gibi gece başına değişen maliyetler nedeniyle kârı eritebilir.' },
      { tur: 'tablo', basliklar: ['', 'A: Yüksek fiyat', 'B: Düşük fiyat'], satirlar: [
        ['ADR', '3.000 TL', '2.500 TL'],
        ['Doluluk', '%60', '%80'],
        ['Satılan oda-gece', '180', '240'],
        ['Konaklama geliri', '540.000 TL', '600.000 TL'],
        ['RevPAR', '1.800 TL', '2.000 TL'],
      ] },
      { tur: 'not', metin: 'İpucu: Fiyat değişikliğinin etkisini ölçerken doluluğa ya da ADR\'ye tek tek değil, RevPAR\'a bakın. Ardından gece başına değişken maliyetinizi (temizlik, çamaşır, enerji, kahvaltı) düşerek gerçek kâr etkisini kontrol edin.' },
      { tur: 'h2', metin: 'Sık yapılan hatalar' },
      { tur: 'liste', maddeler: [
        'Gelire kahvaltı dışı ekstraları, transfer veya tur satışlarını eklemek: ADR ve RevPAR yalnızca oda (konaklama) geliriyle hesaplanır; ekstralar ayrı izlenmelidir.',
        'Satılan oda-gece yerine rezervasyon sayısını kullanmak: 5 gecelik tek rezervasyon 5 oda-gecedir.',
        'Tadilat nedeniyle satışa kapalı odaları kapasiteye dahil etmek veya etmemek konusunda tutarsız olmak: hangi yöntemi seçerseniz her dönem aynısını kullanın.',
        'Platform komisyonlarını unutmak: Airbnb veya Booking geliri için komisyon öncesi mi sonrası mı tutarı kullandığınızı belirleyin; net gelirle hesaplanan ADR gerçek kazancınızı daha iyi gösterir.',
        'Vergili ve vergisiz tutarları karıştırmak: ADR ve RevPAR genellikle KDV ve konaklama vergisi hariç gelirle hesaplanır. Misafirden tahsil ettiğiniz vergili tutarı girdiyseniz araçtaki “Tutarlar vergiler dahil” seçeneğiyle vergileri ayırabilirsiniz.',
        'Farklı uzunluktaki dönemleri toplam gelirle karşılaştırmak: 28 günlük şubat ile 31 günlük martı karşılaştırırken toplam ciro yerine RevPAR kullanın.',
      ] },
      { tur: 'h2', metin: 'Bu rakamları düzenli takip etmek' },
      { tur: 'p', metin: 'Bu göstergeleri aylık hesaplayıp geçen yılın aynı ayıyla karşılaştırmak, sezon planlamasında en çok işe yarayan alışkanlıklardan biridir. Bunun için her rezervasyonun giriş-çıkış tarihi, oda ve tutarının eksiksiz kaydedilmiş olması yeterlidir. KonTak gibi bir rezervasyon takvimi kullanıyorsanız gece sayıları ve gelir rezervasyonlardan otomatik toplandığı için bu hesap birkaç saniye sürer.' },
    ],
  },
  {
    slug: 'kapora-iptal-iade-hesaplama',
    baslik: 'Kapora ve İptal İadesi Hesaplama Aracı',
    kisaAd: 'Kapora ve İptal İadesi',
    ozet: 'Konaklama rezervasyonlarında alınacak kaporayı, kalan ödemeyi ve iptal durumunda iade edilecek tutarı iptal politikanıza göre hesaplayan ücretsiz araç. Örnek politikalar ve dikkat edilecek noktalar.',
    giris: 'Rezervasyon tutarını ve kapora oranını girin, iptal politikanızı seçin; alınacak kapora, girişte tahsil edilecek kalan tutar ve misafir iptal ederse iade edilecek miktar hesaplansın. Hazır politikalardan birini seçebilir ya da kendi kurallarınızı yazabilirsiniz.',
    tarih: '2026-11-11',
    bloklar: [
      { tur: 'h2', metin: 'Kapora neden alınır?' },
      { tur: 'p', metin: 'Kapora, misafirin rezervasyonu ciddiyetle yaptığını gösteren ve son dakika iptallerinde işletmenin zararını kısmen karşılayan ön ödemedir. Özellikle küçük işletmelerde tek bir odanın yoğun sezonda boş kalması, o haftanın gelirinin önemli bir kısmının kaybı demektir. Kapora alınmayan rezervasyonlarda “gelmeme” (no-show) oranı belirgin şekilde yüksektir.' },
      { tur: 'h2', metin: 'Ne kadar kapora alınmalı?' },
      { tur: 'p', metin: 'Türkiye\'deki pansiyon ve butik otellerde en yaygın uygulama toplam tutarın %20 ile %50 arasında kapora almaktır. Tek gecelik veya yoğun sezon rezervasyonlarında ilk gecenin tamamı, uzun konaklamalarda ise daha düşük bir oran tercih edilebilir. Oranı belirlerken misafirin kaybetmeyi göze alabileceği ama sizin de zararınızı makul ölçüde karşılayacak bir denge aranır.' },
      { tur: 'tablo', basliklar: ['Durum', 'Yaygın uygulama'], satirlar: [
        ['Düşük sezon, esnek talep', 'Toplamın %20-30\'u veya kapora yok'],
        ['Yüksek sezon, hafta sonu, bayram', 'Toplamın %30-50\'si veya ilk gece'],
        ['Tek gecelik rezervasyon', 'İlk gecenin tamamı'],
        ['7 gece ve üzeri', 'Toplamın %20-30\'u'],
        ['Grup veya tüm tesis kiralama', 'Toplamın %50\'si, kalan girişten önce'],
      ] },
      { tur: 'h2', metin: 'İptal politikası örnekleri' },
      { tur: 'p', metin: 'Araçtaki hazır politikalar sektörde sık görülen üç yaklaşımı temsil eder. Kendi işletmenize uygun kuralı “Özel” seçeneğiyle yazabilirsiniz. Gün sayısı, misafirin iptal bildirdiği gün ile giriş günü arasındaki gün farkıdır.' },
      { tur: 'tablo', basliklar: ['Politika', 'Kural'], satirlar: [
        ['Esnek', 'Girişe 3 gün ve daha fazla kala iptalde kaporanın tamamı iade edilir; daha geç iptalde iade yoktur.'],
        ['Orta', 'Girişe 14 gün ve daha fazla kala tamamı, 7-13 gün kala yarısı iade edilir; 7 günden az kala iade yoktur.'],
        ['Katı', 'Girişe 30 gün ve daha fazla kala tamamı, 14-29 gün kala yarısı iade edilir; 14 günden az kala iade yoktur.'],
      ] },
      { tur: 'h2', metin: 'Örnek hesap' },
      { tur: 'p', metin: 'Gecelik 3.000 TL\'den 4 gecelik, toplam 12.000 TL\'lik bir rezervasyon için %30 kapora alındığını varsayalım. Kapora 3.600 TL, girişte tahsil edilecek kalan tutar 8.400 TL\'dir. İşletme “Katı” politikayı uyguluyorsa ve misafir girişe 20 gün kala iptal ederse, 14-29 gün aralığına girdiği için kaporanın yarısı olan 1.800 TL iade edilir, 1.800 TL işletmede kalır. Aynı misafir girişe 10 gün kala iptal etseydi iade yapılmaz, 3.600 TL\'nin tamamı işletmede kalırdı.' },
      { tur: 'h2', metin: 'Dikkat edilmesi gerekenler' },
      { tur: 'liste', maddeler: [
        'Politikayı rezervasyon onayından önce yazılı bildirin: WhatsApp mesajı, e-posta veya web sitenizde açıkça yer alması, ileride çıkabilecek anlaşmazlıklarda sizi korur.',
        'Fiyatı vergiler hariç konuştuysanız kaporayı misafirin ödeyeceği vergili toplam üzerinden hesaplayın; araçta “Tutarlar vergiler hariç” seçeneği bunu otomatik yapar.',
        'Kaporanın tarihini, tutarını ve ödeme yöntemini rezervasyonla birlikte kaydedin; iade yaptığınızda bunu da not edin.',
        'İade yerine tarih değişikliği önermek, hem misafiri memnun eder hem de geliri korur. Birçok işletme iptal yerine bir yıl içinde kullanılabilecek tarih değişikliği hakkı tanır.',
        'Doğal afet, salgın veya ulaşım iptali gibi mücbir sebep durumlarında nasıl davranacağınızı önceden belirleyin.',
        'Platform (Airbnb, Booking) üzerinden gelen rezervasyonlarda platformun kendi iptal politikası geçerlidir; bu araç doğrudan aldığınız rezervasyonlar içindir.',
      ] },
      { tur: 'not', metin: 'Yasal not: Mesafeli Sözleşmeler Yönetmeliği, belirli bir tarih veya dönemde verilmesi gereken konaklama hizmetlerini cayma hakkı istisnaları arasında sayar; yine de iptal ve iade koşullarının misafire sözleşme öncesinde açık ve anlaşılır şekilde bildirilmesi gerekir. Bu sayfa bilgilendirme amaçlıdır, hukuki danışmanlık yerine geçmez.' },
      { tur: 'h2', metin: 'Kaporaları takipte tutmak' },
      { tur: 'p', metin: 'Sezon yoğunlaştığında hangi misafirin kapora gönderdiği, hangisinin henüz ödemediği ve girişte kimden ne kadar tahsil edileceği kolayca karışır. Her rezervasyonda kapora ve kalan tutarı ayrı alanlarda tutmak bu karmaşayı önler. KonTak\'ta her rezervasyon için kapora ve kalan bakiye kaydedilir, mali raporda toplam alınan kaporalar ayrıca görünür.' },
    ],
  },
  {
    slug: 'sezon-fiyati-hesaplama',
    baslik: 'Sezonluk Oda Fiyatı Hesaplama Aracı',
    kisaAd: 'Sezon Fiyatı',
    ozet: 'Baz gecelik fiyatınızdan düşük, orta ve yüksek sezon ile hafta sonu fiyatlarını hesaplayın; seçtiğiniz tarih aralığı için gece gece fiyat dökümü ve toplam tutarı görün. Ücretsiz sezon fiyatlandırma aracı.',
    giris: 'Baz gecelik fiyatınızı, sezon katsayılarını ve hafta sonu farkını girin; her sezon için hafta içi ve hafta sonu fiyat tablonuz oluşsun. Ardından giriş ve çıkış tarihi seçerek o konaklamanın gece gece fiyatını ve toplamını hesaplayın. Hangi ayın hangi sezona girdiğini kendiniz belirleyebilirsiniz.',
    tarih: '2026-11-11',
    bloklar: [
      { tur: 'h2', metin: 'Neden sezonluk fiyat?' },
      { tur: 'p', metin: 'Konaklama talebi yıl boyunca eşit dağılmaz. Sahil bölgelerinde haziran-eylül arası, kayak merkezlerinde aralık-mart arası, şehir otellerinde ise fuar ve bayram dönemleri yoğundur. Yıl boyunca tek fiyatla satış yapmak, yoğun dönemde odaları gereğinden ucuza satmak, sakin dönemde ise misafiri kaçırmak anlamına gelir. Sezon katsayısı yöntemi, tek bir baz fiyattan tutarlı bir fiyat listesi çıkarmanın en basit yoludur.' },
      { tur: 'h2', metin: 'Katsayı yöntemi nasıl çalışır?' },
      { tur: 'p', metin: 'Önce “normal” kabul ettiğiniz bir gecelik fiyat belirlersiniz; buna baz fiyat denir. Ardından her sezon için bir çarpan seçilir: örneğin düşük sezon 0,8, orta sezon 1,0, yüksek sezon 1,5. Hafta sonu geceleri (cuma ve cumartesi) için ayrıca yüzde olarak bir fark eklenir. Sezon fiyatı = baz fiyat × sezon katsayısı; hafta sonu fiyatı = sezon fiyatı × (1 + hafta sonu farkı) olarak hesaplanır.' },
      { tur: 'h2', metin: 'Örnek fiyat tablosu' },
      { tur: 'p', metin: 'Baz fiyat 2.000 TL, düşük sezon katsayısı 0,8, orta sezon 1,0, yüksek sezon 1,5 ve hafta sonu farkı %15 olsun. Ortaya çıkan fiyat listesi şöyledir:' },
      { tur: 'tablo', basliklar: ['Sezon', 'Katsayı', 'Hafta içi', 'Hafta sonu (+%15)'], satirlar: [
        ['Düşük (kasım-mart)', '0,8', '1.600 TL', '1.840 TL'],
        ['Orta (nisan-mayıs, ekim)', '1,0', '2.000 TL', '2.300 TL'],
        ['Yüksek (haziran-eylül)', '1,5', '3.000 TL', '3.450 TL'],
      ] },
      { tur: 'p', metin: 'Bu fiyatlarla temmuzda perşembe giriş, salı çıkış yapan bir misafir 5 gece kalır: perşembe, pazar ve pazartesi geceleri hafta içi (3 × 3.000 TL), cuma ve cumartesi geceleri hafta sonu (2 × 3.450 TL) fiyatından hesaplanır. Toplam 9.000 + 6.900 = 15.900 TL olur.' },
      { tur: 'h2', metin: 'Katsayıları belirlerken' },
      { tur: 'liste', maddeler: [
        'Geçmiş yılların doluluk oranlarına bakın: %85\'in üzerinde dolan aylar yüksek, %50\'nin altında kalanlar düşük sezon adayıdır.',
        'Çevrenizdeki benzer tesislerin aynı tarihlerdeki fiyatlarını platformlarda kontrol edin; çok altında kalmak da çok üstünde kalmak da satışı etkiler.',
        'Düşük sezon fiyatının, gece başına değişken maliyetinizin (temizlik, çamaşır, enerji, kahvaltı) altına inmemesine dikkat edin.',
        'Bayram, yılbaşı ve yerel festival gibi özel günler için yüksek sezon katsayısını da aşan ayrı bir fiyat belirlemeyi düşünün.',
        'Uzun konaklamalara (7 gece ve üzeri) indirim tanımak düşük sezonda doluluğu artırmanın etkili bir yoludur; araçtaki uzun konaklama indirimi alanını bunun için kullanabilirsiniz.',
      ] },
      { tur: 'h2', metin: 'Sık yapılan hatalar' },
      { tur: 'liste', maddeler: [
        'Hafta sonunu gün olarak saymak: fiyat geceye göre belirlenir; pazar gecesi çoğu tesis için hafta içi gecesidir.',
        'Sezon geçişine denk gelen konaklamalarda tüm geceleri tek fiyattan hesaplamak: 30 mayıs giriş, 3 haziran çıkış yapan bir misafirin ilk iki gecesi orta, son iki gecesi yüksek sezondan hesaplanmalıdır.',
        'Fiyat listesini yılda bir belirleyip hiç güncellememek: enflasyon dönemlerinde baz fiyatı en az sezon başında gözden geçirin.',
        'Fiyat listesinin vergiler dahil mi hariç mi olduğunu belirtmemek: misafire söylediğiniz fiyat genellikle vergiler dahil olmalıdır. Listeyi vergiler hariç hazırlıyorsanız araçtaki vergi seçeneğiyle misafirin ödeyeceği tutarı görebilirsiniz.',
        'Platformlarda ve doğrudan satışta farklı fiyat listeleri tutup karıştırmak: tek bir baz fiyattan türetilmiş liste bu hatayı azaltır.',
      ] },
      { tur: 'h2', metin: 'Fiyatı rezervasyona doğru yansıtmak' },
      { tur: 'p', metin: 'Fiyat listesi ne kadar iyi hazırlanırsa hazırlansın, rezervasyon alınırken yanlış gecelik fiyat yazılması ya da toplamın elle hesaplanması sık hata kaynağıdır. Rezervasyonu kaydederken gece sayısını ve toplamı otomatik hesaplayan bir sistem kullanmak, özellikle birden fazla kişinin rezervasyon aldığı işletmelerde tutarlılık sağlar.' },
    ],
  },
  {
    slug: 'konaklama-vergisi-kdv-hesaplama',
    baslik: 'Konaklama Vergisi ve KDV Hesaplama Aracı',
    kisaAd: 'Konaklama Vergisi ve KDV',
    ozet: 'Oda fiyatına konaklama vergisi ve KDV ekleyin ya da vergiler dahil tutarın içinden vergileri ayırın. Oranları değiştirilebilen ücretsiz hesaplayıcı, formül ve örnek tablo.',
    giris: 'Vergiler dahil bir tutarın içinde ne kadar konaklama vergisi ve KDV olduğunu ya da vergiler hariç bir fiyata vergiler eklendiğinde misafirin ne ödeyeceğini hesaplayın. Oranları kendiniz değiştirebilirsiniz; gece sayısı girerseniz gecelik tutarları da görürsünüz.',
    tarih: '2026-11-11',
    bloklar: [
      { tur: 'h2', metin: 'Konaklama hizmetinde hangi vergiler var?' },
      { tur: 'p', metin: 'Türkiye\'de otel, pansiyon, apart, motel, tatil köyü ve benzeri tesislerde verilen konaklama hizmetinde misafirden tahsil edilen tutarın içinde iki vergi bulunur: katma değer vergisi (KDV) ve 7194 sayılı Kanun ile getirilen konaklama vergisi. Her iki vergi de misafirden tahsil edilir ve işletme tarafından beyan edilip ödenir. Bu nedenle misafire söylediğiniz fiyatın vergiler dahil mi hariç mi olduğu, hem kârınızı hem de faturanızı doğrudan etkiler.' },
      { tur: 'p', metin: 'Bu sayfanın hazırlandığı tarihte araçta varsayılan olarak KDV için %10, konaklama vergisi için %2 oranı kullanılmaktadır. Vergi oranları Cumhurbaşkanı kararlarıyla değişebildiği için kendi faturanızdaki oranları kontrol edin ve farklıysa araçtaki oran alanlarını güncelleyin.' },
      { tur: 'h2', metin: 'Hesaplama nasıl yapılır?' },
      { tur: 'p', metin: 'Konaklama vergisi, KDV hariç konaklama bedeli üzerinden hesaplanır. KDV ise konaklama bedeli ile konaklama vergisinin toplamı üzerinden hesaplanır; yani konaklama vergisi KDV matrahına dahil edilir. Araçta bu ayar varsayılan olarak açıktır, muhasebeciniz farklı bir uygulama öneriyorsa kapatabilirsiniz.' },
      { tur: 'tablo', basliklar: ['Adım', 'Formül'], satirlar: [
        ['Konaklama vergisi', 'Net bedel × konaklama vergisi oranı'],
        ['KDV matrahı', 'Net bedel + konaklama vergisi'],
        ['KDV', 'KDV matrahı × KDV oranı'],
        ['Misafirin ödeyeceği', 'Net bedel + konaklama vergisi + KDV'],
      ] },
      { tur: 'p', metin: 'Varsayılan oranlarla bu hesap tek bir çarpana indirgenir: 1 + 0,02 + 0,10 × 1,02 = 1,122. Yani vergiler hariç fiyatı 1,122 ile çarptığınızda misafirin ödeyeceği tutarı, vergiler dahil tutarı 1,122\'ye böldüğünüzde de net konaklama bedelini bulursunuz.' },
      { tur: 'h2', metin: 'Örnek hesap' },
      { tur: 'p', metin: 'Gecelik net fiyatınız 3.000 TL olsun. Konaklama vergisi 3.000 × %2 = 60 TL, KDV matrahı 3.000 + 60 = 3.060 TL, KDV 3.060 × %10 = 306 TL olur. Misafirin ödeyeceği tutar 3.000 + 60 + 306 = 3.366 TL\'dir. Tersinden düşünürsek, misafirden vergiler dahil 3.366 TL aldığınızda bunun 3.000 TL\'si işletmenin net konaklama geliridir.' },
      { tur: 'tablo', basliklar: ['Net bedel', 'Konaklama vergisi (%2)', 'KDV (%10)', 'Vergiler dahil'], satirlar: [
        ['1.000 TL', '20 TL', '102 TL', '1.122 TL'],
        ['2.000 TL', '40 TL', '204 TL', '2.244 TL'],
        ['3.000 TL', '60 TL', '306 TL', '3.366 TL'],
        ['5.000 TL', '100 TL', '510 TL', '5.610 TL'],
      ] },
      { tur: 'h2', metin: 'Fiyatı vergiler dahil mi, hariç mi söylemeli?' },
      { tur: 'p', metin: 'Tüketiciye yapılan fiyat bildirimlerinde vergiler dahil son fiyatın gösterilmesi beklenir. Misafire “gecelik 3.000 TL” deyip faturada 3.366 TL tahsil etmek hem şikâyete hem de güven kaybına yol açar. Pratikte en sağlıklı yöntem fiyat listesini vergiler hariç hazırlayıp misafire vergiler dahil tutarı söylemektir; böylece hem kendi net gelirinizi bilir hem de misafiri sürprizle karşılaştırmazsınız.' },
      { tur: 'h2', metin: 'Dikkat edilmesi gerekenler' },
      { tur: 'liste', maddeler: [
        'Kahvaltı, yarım pansiyon veya her şey dahil gibi paketlerde konaklama ile birlikte verilen diğer hizmetlerin vergi matrahına nasıl dahil edileceğini muhasebecinizle netleştirin.',
        'Platformlardan (Airbnb, Booking vb.) gelen rezervasyonlarda platformun gösterdiği tutarın vergileri içerip içermediğini ve komisyonun hangi tutar üzerinden kesildiğini kontrol edin.',
        'Kapora alırken de kaporanın vergiler dahil toplam üzerinden hesaplandığından emin olun.',
        'Gelir ve doluluk analizlerinde (ADR, RevPAR) vergiler hariç tutarları kullanın; vergili tutarlar işletmenin gerçek gelirini olduğundan yüksek gösterir.',
      ] },
      { tur: 'not', metin: 'Bu araç bilgilendirme amaçlıdır ve mali müşavirlik hizmeti yerine geçmez. Güncel vergi oranları ve uygulama esasları için Gelir İdaresi Başkanlığı duyurularını takip edin veya mali müşavirinize danışın.' },
    ],
  },
]

export function aracBul(slug: string) {
  return ARACLAR.find(a => a.slug === slug)
}
