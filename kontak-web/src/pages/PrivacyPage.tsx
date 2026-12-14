import { Link } from 'react-router-dom'
import SiteNavbar from '../components/SiteNavbar'
import SiteFooter from '../components/SiteFooter'
import Bolum from '../components/Bolum'

const EPOSTA = 'destek.kontak@gmail.com'

function Eposta() {
  return <a href={`mailto:${EPOSTA}`} className="text-blue-700 hover:underline">{EPOSTA}</a>
}

export default function PrivacyPage() {
  return (
    <div className="font-sans text-gray-900 bg-white min-h-screen flex flex-col">
      <SiteNavbar />
      <main className="flex-1 pt-16">
        <section className="py-16 bg-gray-50">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-3">Gizlilik Politikası ve KVKK Aydınlatma Metni</h1>
            <p className="text-gray-400 text-sm mb-10">Son güncelleme: Ekim 2026</p>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-10 space-y-8 text-gray-600 text-sm leading-relaxed">
              <Bolum baslik="1. Kapsam">
                Bu metin, KonTak web uygulaması (kontak-rezervasyon.web.app) ve KonTak Android
                mobil uygulaması ("Hizmet") kullanılırken işlenen kişisel verileri, 6698 sayılı Kişisel
                Verilerin Korunması Kanunu ("KVKK") madde 10 kapsamında açıklamak amacıyla hazırlanmıştır.
              </Bolum>

              <Bolum baslik="2. Veri Sorumlusu ve Veri İşleyen">
                <strong>İşletme sahibi kullanıcıların</strong> (Hizmet'e üye olan pansiyon, otel vb.
                işletmeler) hesap verileri bakımından veri sorumlusu Destek KonTak Ekibi'dir
                (Adres: İstanbul, Türkiye · E-posta: <Eposta />).
                <br /><br />
                İşletmelerin Hizmet'e kaydettiği <strong>misafir verileri</strong> (misafir adı, telefonu,
                kimlik/pasaport numarası, imza vb.) bakımından veri sorumlusu ilgili <strong>işletmenin
                kendisidir</strong>; KonTak bu veriler için yalnızca işletme adına ve onun talimatıyla
                hareket eden <strong>veri işleyen</strong> konumundadır. Misafirlerin bu verilere ilişkin
                talepleri öncelikle konakladıkları işletmeye yöneltilmelidir; KonTak'a ulaşan talepler
                ilgili işletmeye iletilir ve işletmeye gerekli destek sağlanır.
              </Bolum>

              <Bolum baslik="3. İşlenen Kişisel Veriler">
                <strong>İşletme sahibi:</strong> ad soyad, e-posta adresi, Google ile girişte Google
                hesabının temel profil bilgileri, işletme adı, işletme telefonu ve adresi, abonelik/paket
                bilgileri.
                <br /><br />
                <strong>Misafir (işletme tarafından girilen):</strong> ad soyad, telefon, e-posta, T.C.
                kimlik veya pasaport numarası, giriş-çıkış tarihleri, oda bilgisi, ödeme/kapora tutarları,
                konaklama kayıt formundaki imza ve beraberinde kalan kişilerin ad ve kimlik numaraları.
                <br /><br />
                <strong>İletişim formu:</strong> ad soyad, e-posta, telefon (isteğe bağlı) ve mesaj içeriği.
              </Bolum>

              <Bolum baslik="4. İşleme Amaçları ve Hukuki Sebepler">
                Veriler; hesabın oluşturulması ve yönetilmesi, rezervasyon ve oda takibi, konaklama kayıt
                formunun oluşturulması, mali raporlama, abonelik/paket işlemleri, destek taleplerinin
                yanıtlanması ve Hizmet'in güvenliğinin sağlanması amaçlarıyla işlenir.
                <br /><br />
                Bu işleme, KVKK madde 5/2 uyarınca <em>bir sözleşmenin kurulması veya ifasıyla doğrudan
                ilgili olması</em> (c), <em>veri sorumlusunun hukuki yükümlülüğünü yerine getirmesi</em> (ç)
                — örneğin konaklama tesislerinin misafir bildirim yükümlülükleri — ve <em>ilgili kişinin
                temel hak ve özgürlüklerine zarar vermemek kaydıyla veri sorumlusunun meşru menfaati</em> (f)
                hukuki sebeplerine dayanır. Verileriniz pazarlama amacıyla üçüncü kişilere satılmaz veya
                kiralanmaz.
                <br /><br />
                Web sitesinde reklam gösterilmesi (Google AdSense), ziyaretçilere Google'da KonTak
                reklamları gösterilmesi (yeniden pazarlama) ve reklamların kayıt sağlayıp sağlamadığının
                ölçülmesi amacıyla yapılan işleme, yalnızca
                çerez bandında verdiğiniz <em>açık rızaya</em> (KVKK madde 5/1) dayanır; rızanızı dilediğiniz
                an sayfa altındaki <strong>Çerez Tercihleri</strong> bağlantısından geri alabilirsiniz.
              </Bolum>

              <Bolum baslik="5. Mobil Uygulamaya Özgü Hususlar">
                <strong>Kimlik fotoğrafı ile doldurma:</strong> Bu özellik kullanıldığında telefonun kendi
                kamera uygulamasıyla çekilen fotoğraf, yalnızca cihaz üzerinde (Google ML Kit, çevrimdışı)
                metin tanıma için işlenir; fotoğraf sunuculara gönderilmez ve işlem bitince cihazdan
                hemen silinir. Yalnızca kullanıcının onayladığı ad ve kimlik numarası kaydedilir.
                <br /><br />
                <strong>Bildirimler:</strong> Günlük giriş/çıkış hatırlatmaları cihaz üzerinde oluşturulur;
                bildirim izni istenir ve ayarlardan kapatılabilir.
                <br /><br />
                Uygulama reklam, reklam kimliği veya üçüncü taraf analiz/izleme aracı kullanmaz.
              </Bolum>

              <Bolum baslik="6. Verilerin Aktarılması ve Yurt Dışına Aktarım">
                Veriler, Hizmet'in altyapı sağlayıcısı Google LLC'ye ait <strong>Google Firebase</strong>
                (kimlik doğrulama, veritabanı, dosya depolama ve barındırma) hizmetleri üzerinde saklanır.
                Bu sunucular Türkiye dışında bulunabileceğinden, verileriniz KVKK madde 9 kapsamında yurt
                dışına aktarılmış olur. Google ile giriş yapılması halinde kimlik doğrulama Google
                tarafından gerçekleştirilir. Airbnb takvim senkronu kullanılıyorsa, işletmenin girdiği
                takvim bağlantısından yalnızca dolu tarih bilgisi çekilir; Airbnb'ye kişisel veri gönderilmez.
                <br /><br />
                Web sitesinin ana sayfasında ve rehber yazılarında reklam
                gösterilmesi için <strong>Google AdSense</strong> (Google LLC) kullanılır. Çerez bandında
                onay verilmemişse yalnızca <strong>kişiselleştirilmemiş</strong> reklamlar gösterilir; bu
                reklamlar ilgi alanlarınıza veya geçmiş gezinmenize göre değil, sayfanın içeriğine göre
                seçilir. Bu kapsamda
                Google; IP adresi, tarayıcı/cihaz bilgisi ve çerez tanımlayıcıları gibi verileri kendi
                gizlilik politikası çerçevesinde, yurt dışındaki sunucularında işleyebilir. İşletme
                panelinde reklam gösterilmez. Rezervasyon, misafir ve kayıt formu verileri
                Google AdSense ile <strong>paylaşılmaz</strong>.
                <br /><br />
                Çerez bandında onay vermeniz halinde, web sitesinin herkese açık sayfalarında (ana sayfa,
                kayıt, giriş ve bilgi sayfaları) <strong>Google Ads</strong> (Google LLC) etiketi çalışır.
                Google; ziyaret edilen sayfa, IP adresi, tarayıcı/cihaz bilgisi ve çerez tanımlayıcılarını
                yeniden pazarlama ve dönüşüm ölçümü için yurt dışındaki sunucularında işleyebilir. İşletme
                paneli ve yönetim sayfalarında bu etiket çalışmaz; rezervasyon, misafir ve kayıt formu
                verileri Google Ads ile <strong>paylaşılmaz</strong>.
                <br /><br />
                Bunların dışında veriler, yalnızca yasal bir zorunluluk halinde yetkili kamu kurum ve
                kuruluşlarıyla paylaşılır.
              </Bolum>

              <Bolum baslik="7. Saklama Süresi ve Silme">
                Veriler, hesap aktif olduğu sürece saklanır. İşletmenin sildiği rezervasyon, oda ve kayıt
                formlarının bir kopyası, yanlışlıkla silmeye karşı geri getirme ve olası uyuşmazlıklarda
                kayıt tutma amacıyla silme tarihinden itibaren <strong>90 gün</strong> saklanır. Bu süre
                dolduğunda kopyalar (kayıt formu belgeleri dahil) otomatik olarak kalıcı biçimde silinir;
                işletmenin talebi üzerine veya hesabın kapatılmasıyla birlikte daha önce de silinebilir.
                <br /><br />
                Hesabınızı ve ilişkili tüm verilerinizi (yukarıdaki kopyalar dahil) mobil uygulamada veya web
                panelinde <strong>Ayarlar → Hesabımı Sil</strong> adımlarıyla dilediğiniz an kendiniz kalıcı
                olarak silebilirsiniz; silme anında gerçekleşir. Uygulamaya erişemiyorsanız <Eposta /> adresine
                hesabınıza kayıtlı e-posta adresinden yazarak da talep edebilirsiniz. Yasal olarak saklanması
                zorunlu veriler hariç tüm veriler kalıcı olarak silinir. Ayrıntılar için{' '}
                <Link to="/hesap-silme" className="text-blue-700 hover:underline">Hesap Silme</Link> sayfasına bakabilirsiniz.
              </Bolum>

              <Bolum baslik="8. Güvenlik">
                Veriler şifreli bağlantı (HTTPS/TLS) üzerinden iletilir. Her işletme hesabı yalnızca kendi
                verilerine erişebilir; erişim, sunucu tarafında tanımlı güvenlik kurallarıyla sınırlandırılmıştır.
                Konaklama kayıt formu belgelerine yalnızca ilgili işletme erişebilir.
              </Bolum>

              <Bolum baslik="9. KVKK Madde 11 Kapsamındaki Haklarınız">
                Kişisel verilerinizin işlenip işlenmediğini öğrenme; işlenmişse buna ilişkin bilgi talep
                etme; işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme; yurt içinde
                veya yurt dışında aktarıldığı üçüncü kişileri bilme; eksik veya yanlış işlenmişse
                düzeltilmesini isteme; KVKK madde 7 çerçevesinde silinmesini veya yok edilmesini isteme;
                düzeltme ve silme işlemlerinin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme;
                işlenen verilerin münhasıran otomatik sistemlerle analiz edilmesi suretiyle aleyhinize bir
                sonucun ortaya çıkmasına itiraz etme ve kanuna aykırı işleme sebebiyle zarara uğramanız
                halinde zararın giderilmesini talep etme haklarına sahipsiniz.
                <br /><br />
                Taleplerinizi <Eposta /> adresine iletebilirsiniz. Başvurular, talebin niteliğine göre en
                geç <strong>30 gün</strong> içinde ücretsiz olarak sonuçlandırılır.
              </Bolum>

              <Bolum baslik="10. Çerezler">
                Web uygulaması, oturumun açık tutulması ve çerez tercihinizin hatırlanması için gerekli
                teknik depolamayı kullanır. Çerez bandında onay verdiyseniz, reklam gösterilen sayfalarda
                (ana sayfa ve rehber yazıları) Google AdSense, reklamların sunulması ve ölçülmesi
                için çerez kullanabilir; reklamın kişiselleştirilmesi Google hesap
                ayarlarınızdaki tercihlere bağlıdır ve{' '}
                <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline">Google Reklam Ayarları</a>{' '}
                sayfasından kapatılabilir. Ayrıntılar için{' '}
                <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline">Google'ın reklam politikasına</a>{' '}
                bakabilirsiniz.
                <br /><br />
                Kişiselleştirilmiş reklam çerezleri ile Google Ads yeniden pazarlama ve dönüşüm çerezleri
                yalnızca çerez bandında <strong>Kabul Et</strong> seçildiğinde kullanılır. Reddedilmesi
                halinde Google Ads etiketi hiç yüklenmez; AdSense yalnızca kişiselleştirilmemiş reklam
                gösterir ve Google bu reklamlarda dahi sıklık sınırlama, dolandırıcılık önleme ve toplu
                raporlama amacıyla sınırlı çerez kullanabilir. Tercihinizi
                sayfa altındaki <strong>Çerez Tercihleri</strong> bağlantısından değiştirebilirsiniz.
              </Bolum>

              <Bolum baslik="11. Çocukların Gizliliği">
                Hizmet işletmelere yöneliktir ve 18 yaşından küçüklerin hesap açması amaçlanmamıştır.
              </Bolum>

              <Bolum baslik="12. Değişiklikler ve İletişim">
                Bu metin gerektiğinde güncellenebilir; güncel hali her zaman bu sayfada yayımlanır.
                Önemli değişikliklerde kayıtlı e-posta adresiniz üzerinden bilgilendirilirsiniz. Sorularınız
                için <Eposta /> adresinden bize ulaşabilirsiniz.
              </Bolum>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
