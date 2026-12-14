import { Link } from 'react-router-dom'
import SiteNavbar from '../components/SiteNavbar'
import SiteFooter from '../components/SiteFooter'
import Bolum from '../components/Bolum'

const EPOSTA = 'destek.kontak@gmail.com'

function Eposta() {
  return <a href={`mailto:${EPOSTA}?subject=Hesap%20silme%20talebi`} className="text-blue-700 hover:underline">{EPOSTA}</a>
}

// Google Play'in "hesap silme bağlantısı" zorunluluğu için herkese açık sayfa: uygulama yüklü olmadan da
// hesabın nasıl silineceğini, nelerin silindiğini anlatır.
export default function HesapSilmePage() {
  return (
    <div className="font-sans text-gray-900 bg-white min-h-screen flex flex-col">
      <SiteNavbar />
      <main className="flex-1 pt-16">
        <section className="py-16 bg-gray-50">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-3">KonTak Hesap Silme</h1>
            <p className="text-gray-500 mb-10">
              KonTak (Android uygulaması ve web paneli) hesabınızı ve ilişkili tüm verilerinizi aşağıdaki
              yollardan biriyle kalıcı olarak silebilirsiniz.
            </p>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-10 space-y-8 text-gray-600 text-sm leading-relaxed">
              <Bolum baslik="1. Mobil uygulamadan">
                KonTak uygulamasını açın → sol menüden <strong>Ayarlar</strong> → sayfanın en altındaki
                <strong> Hesabımı Sil</strong> butonuna dokunun → onay kutusuna <strong>SİL</strong> yazıp onaylayın.
                Uzun süredir giriş yapılmışsa güvenlik için önce tekrar giriş yapmanız istenir.
              </Bolum>

              <Bolum baslik="2. Web panelinden">
                <Link to="/giris" className="text-blue-700 hover:underline">Giriş yapın</Link> → <strong>Ayarlar</strong> →
                sayfanın en altındaki <strong>Hesabımı Sil</strong> butonuna tıklayın → güvenlik doğrulamasını
                (şifre veya Google) tamamlayıp <strong>SİL</strong> yazarak onaylayın.
              </Bolum>

              <Bolum baslik="3. E-posta ile talep">
                Uygulamaya erişemiyorsanız, hesabınıza kayıtlı e-posta adresinden <Eposta /> adresine
                "Hesap silme talebi" konulu bir e-posta gönderin. Talebiniz kimliğiniz doğrulandıktan sonra
                en geç 30 gün içinde yerine getirilir ve size bilgi verilir.
              </Bolum>

              <Bolum baslik="Silinen veriler">
                Hesap bilgileriniz (ad, e-posta, giriş bilgileri), işletme bilgileriniz, tüm odalarınız,
                rezervasyonlarınız, müşteri/misafir bilgileri (ad, telefon, e-posta, kimlik/pasaport numarası),
                konaklama kayıt formları ve PDF dosyaları, imzalar, daha önce sildiğiniz kayıtların sistemde
                tutulan kopyaları, abonelik ve paket bilgileriniz.
              </Bolum>

              <Bolum baslik="Saklanan veriler ve süre">
                Uygulama veya web panelinden yapılan silme işleminde yukarıdaki veriler <strong>anında ve
                kalıcı olarak</strong> silinir; ek bir saklama süresi yoktur. Yalnızca yürürlükteki mevzuatın
                saklanmasını zorunlu kıldığı kayıtlar (örneğin ödeme yapılmışsa fatura bilgileri) yasal süre
                boyunca saklanır. Kalan paket hakları iade edilmez.
              </Bolum>

              <Bolum baslik="Sorular">
                Hesap silme ile ilgili sorularınız için <Eposta /> adresine yazabilirsiniz. Ayrıntılı bilgi için{' '}
                <Link to="/gizlilik" className="text-blue-700 hover:underline">Gizlilik Politikası</Link>'na bakabilirsiniz.
              </Bolum>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
