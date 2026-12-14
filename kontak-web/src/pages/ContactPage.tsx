import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from '../lib/firebase'
import SiteNavbar from '../components/SiteNavbar'
import SiteFooter from '../components/SiteFooter'

const EMPTY = { adSoyad: '', email: '', telefon: '', mesaj: '' }

// Sınırlar firestore.rules ile aynı; kural bunları sunucu tarafında da zorunlu kılar
const SINIR = { adSoyad: 100, email: 200, telefon: 30, mesaj: 5000 }
const BEKLEME_MS = 60_000
const SON_GONDERIM_ANAHTARI = 'kontak_iletisim_son_gonderim'

function sonGonderim(): number {
  try { return Number(localStorage.getItem(SON_GONDERIM_ANAHTARI)) || 0 } catch { return 0 }
}

export default function ContactPage() {
  const [form, setForm] = useState(EMPTY)
  const [tuzak, setTuzak] = useState('')   // gizli alan: insanlar görmez, botlar doldurur
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.adSoyad.trim() || !form.email.trim() || !form.mesaj.trim()) return
    if (tuzak) { setForm(EMPTY); setSent(true); return }
    const gecen = Date.now() - sonGonderim()
    if (gecen < BEKLEME_MS) {
      setError(`Az önce bir mesaj gönderdiniz. Lütfen ${Math.ceil((BEKLEME_MS - gecen) / 1000)} saniye sonra tekrar deneyin.`)
      return
    }
    setSending(true)
    setError('')
    try {
      await addDoc(collection(db, 'iletisimMesajlari'), {
        adSoyad: form.adSoyad.trim(),
        email: form.email.trim(),
        telefon: form.telefon.trim(),
        mesaj: form.mesaj.trim(),
        olusturmaZamaniMs: Date.now(),
        createdAt: serverTimestamp(),
      })
      try { localStorage.setItem(SON_GONDERIM_ANAHTARI, String(Date.now())) } catch { /* gizli sekmede olabilir */ }
      setForm(EMPTY)
      setSent(true)
    } catch {
      setError('Mesajınız gönderilemedi, lütfen daha sonra tekrar deneyin.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="font-sans text-gray-900 bg-white min-h-screen flex flex-col">
      <SiteNavbar />

      <main className="flex-1 pt-16">
        <section className="py-20 bg-gray-50">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-14">
              <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-4">Bize ulaşın</h1>
              <p className="text-gray-500 text-lg max-w-xl mx-auto">
                Sorularınız, talepleriniz veya destek ihtiyacınız için aşağıdaki formu doldurun,
                size en kısa sürede dönüş yapalım.
              </p>
            </div>

            <div className="grid md:grid-cols-5 gap-8 bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-10">
              {/* İletişim bilgileri */}
              <div className="md:col-span-2 space-y-6">
                <ContactInfo icon="📧" title="E-posta" value="destek.kontak@gmail.com" href="mailto:destek.kontak@gmail.com" />
                <ContactInfo icon="📍" title="Adres" value="İstanbul, Türkiye" />
              </div>

              {/* Form */}
              <div className="md:col-span-3">
                {sent ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-10">
                    <div className="text-4xl mb-4">✅</div>
                    <p className="font-bold text-gray-900 mb-1">Mesajınız alındı</p>
                    <p className="text-gray-500 text-sm mb-6">En kısa sürede size dönüş yapacağız.</p>
                    <button onClick={() => setSent(false)}
                      className="text-sm font-semibold text-blue-700 hover:text-blue-900">
                      Yeni mesaj gönder
                    </button>
                  </div>
                ) : (
                  <form onSubmit={submit} className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Ad Soyad</label>
                        <input required maxLength={SINIR.adSoyad} value={form.adSoyad} onChange={e => setForm(f => ({ ...f, adSoyad: e.target.value }))}
                          placeholder="Adınız Soyadınız"
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">E-posta</label>
                        <input required type="email" maxLength={SINIR.email} value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                          placeholder="ornek@eposta.com"
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">Telefon <span className="text-gray-400 font-normal">(opsiyonel)</span></label>
                      <input type="tel" maxLength={SINIR.telefon} value={form.telefon} onChange={e => setForm(f => ({ ...f, telefon: e.target.value }))}
                        placeholder="0555 000 00 00"
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">Mesajınız</label>
                      <textarea required rows={5} maxLength={SINIR.mesaj} value={form.mesaj} onChange={e => setForm(f => ({ ...f, mesaj: e.target.value }))}
                        placeholder="Size nasıl yardımcı olabiliriz?"
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      <p className="text-xs text-gray-400 text-right mt-1">{form.mesaj.length} / {SINIR.mesaj}</p>
                    </div>
                    {/* Bot tuzağı: ekranda ve ekran okuyucuda görünmez, sadece otomatik doldurucular doldurur */}
                    <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
                      <label>Web sitesi<input tabIndex={-1} autoComplete="off" value={tuzak} onChange={e => setTuzak(e.target.value)} /></label>
                    </div>
                    {error && <p className="text-sm text-red-600">{error}</p>}
                    <button type="submit" disabled={sending}
                      className="w-full gradient-bg text-white font-bold py-3 rounded-xl hover:opacity-90 transition-opacity text-sm disabled:opacity-50">
                      {sending ? 'Gönderiliyor...' : 'Gönder'}
                    </button>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Formda paylaştığınız bilgiler yalnızca talebinize yanıt vermek amacıyla işlenir.
                      Ayrıntılar için{' '}
                      <Link to="/gizlilik" className="text-blue-700 hover:underline">Aydınlatma Metni</Link>'ni
                      inceleyebilirsiniz.
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}

function ContactInfo({ icon, title, value, href }: { icon: string; title: string; value: string; href?: string }) {
  const content = (
    <>
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">{title}</p>
      <p className="text-gray-800 font-medium text-sm">{value}</p>
    </>
  )
  return (
    <div className="flex items-start gap-3">
      <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-lg flex-shrink-0">{icon}</div>
      {href ? <a href={href} className="hover:text-blue-700">{content}</a> : <div>{content}</div>}
    </div>
  )
}
