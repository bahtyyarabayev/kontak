import SiteNavbar from '../components/SiteNavbar'
import SiteFooter from '../components/SiteFooter'
import Bolum from '../components/Bolum'

export default function TermsPage() {
  return (
    <div className="font-sans text-gray-900 bg-white min-h-screen flex flex-col">
      <SiteNavbar />
      <main className="flex-1 pt-16">
        <section className="py-16 bg-gray-50">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-3">Kullanım Şartları</h1>
            <p className="text-gray-400 text-sm mb-10">Son güncelleme: Ağustos 2026</p>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-10 space-y-8 text-gray-600 text-sm leading-relaxed">
              <Bolum baslik="1. Hizmetin Kapsamı">
                KonTak, konaklama işletmelerinin oda, rezervasyon, misafir kaydı ve mali takip
                süreçlerini yönetebilmesi için sunulan bir yazılım hizmetidir (SaaS). Hesap oluşturarak
                bu şartları kabul etmiş sayılırsınız.
              </Bolum>
              <Bolum baslik="2. Hesap Sorumluluğu">
                Hesabınıza ait giriş bilgilerinin gizliliğinden ve hesabınız üzerinden yapılan tüm
                işlemlerden siz sorumlusunuz. Sisteme girdiğiniz misafir bilgilerinin doğruluğu ve
                yasal bildirim yükümlülüklerine (KBS/JBS gibi) uyum işletmenizin sorumluluğundadır.
              </Bolum>
              <Bolum baslik="3. Planlar ve Ödeme">
                KonTak, farklı özellik ve limitlere sahip ücretli planlar sunar. Ücretli bir plana
                geçtiğinizde, o plana ait limitler ve özellikler geçerli olur. Planınızı istediğiniz
                zaman değiştirebilir veya iptal edebilirsiniz.
              </Bolum>
              <Bolum baslik="4. Hizmetin Sürekliliği">
                Hizmetin kesintisiz ve hatasız çalışacağı garanti edilmez; bakım veya teknik
                zorunluluklar nedeniyle geçici kesintiler olabilir. Bu durumlarda mümkün olan en kısa
                sürede hizmet yeniden sağlanır.
              </Bolum>
              <Bolum baslik="5. Verilerin Kullanımı">
                Hizmeti kullanırken işlediğiniz veriler için ayrıca{' '}
                <a href="/gizlilik" className="text-blue-700 hover:underline">Gizlilik Politikamız</a>{' '}
                geçerlidir.
              </Bolum>
              <Bolum baslik="6. Değişiklikler">
                Bu kullanım şartları zaman zaman güncellenebilir. Önemli değişikliklerde kayıtlı
                e-posta adresiniz üzerinden bilgilendirilirsiniz.
              </Bolum>
              <Bolum baslik="7. İletişim">
                Sorularınız için{' '}
                <a href="mailto:destek.kontak@gmail.com" className="text-blue-700 hover:underline">destek.kontak@gmail.com</a>{' '}
                adresinden bize ulaşabilirsiniz.
              </Bolum>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
