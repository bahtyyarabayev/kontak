import { useState } from 'react'
import { doc, writeBatch } from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { Kayit, Rezervasyon } from '../types'
import { aramaNormalize, telefonAnahtari } from '../lib/metin'

interface Musteri {
  id: string
  ad: string
  soyad: string
  telefon: string
  email: string
  rezCount: number
  toplamHarcama: number
  sonRezTarih: number
}

interface Props { rezervasyonlar: Rezervasyon[]; kayitlar: Kayit[]; uid: string }

export default function MusterilerSection({ rezervasyonlar, kayitlar, uid }: Props) {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Musteri | null>(null)
  const [duzenleniyor, setDuzenleniyor] = useState(false)
  const [adInput, setAdInput] = useState('')
  const [telInput, setTelInput] = useState('')
  const [kaydediliyor, setKaydediliyor] = useState(false)

  function musteriAc(m: Musteri) {
    setSelected(m)
    setDuzenleniyor(false)
  }

  function duzenlemeyiBaslat(m: Musteri) {
    setAdInput(`${m.ad} ${m.soyad}`.trim())
    setTelInput(m.telefon)
    setDuzenleniyor(true)
  }

  // Ad/telefon değişikliği o müşterinin tüm rezervasyonlarına ve kayıt formlarına tek seferde uygulanır
  async function musteriyiKaydet(m: Musteri) {
    const parcalar = adInput.trim().split(/\s+/)
    const soyad = parcalar.length > 1 ? parcalar.pop()! : ''
    const ad = parcalar.join(' ')
    const telefon = telInput.trim()
    const rezIdleri = musRezervasyonlar(m).map(r => r.id)
    const islemler = [
      ...rezIdleri.map(id => ({ ref: doc(db, 'users', uid, 'rezervasyonlar', id), veri: { musteriAdi: ad, musteriSoyadi: soyad, telefonNo: telefon } })),
      ...kayitlar.filter(k => rezIdleri.includes(k.rezervasyonId))
        .map(k => ({ ref: doc(db, 'users', uid, 'kayitlar', k.id), veri: { musteriAdSoyad: `${ad} ${soyad}`.trim(), telefonNo: telefon } })),
    ]
    setKaydediliyor(true)
    try {
      for (let i = 0; i < islemler.length; i += 450) {
        const batch = writeBatch(db)
        islemler.slice(i, i + 450).forEach(({ ref, veri }) => batch.update(ref, veri))
        await batch.commit()
      }
      setSelected(null)
      setDuzenleniyor(false)
    } catch {
      alert('Müşteri bilgileri kaydedilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.')
    } finally {
      setKaydediliyor(false)
    }
  }

  // Aynı kişi farklı yazılmış telefonla ("0555 123..." / "+90555123...") iki kez görünmesin
  const musteriAnahtari = (r: Rezervasyon) =>
    telefonAnahtari(r.telefonNo) || aramaNormalize(`${r.musteriAdi} ${r.musteriSoyadi}`)

  const musterilerMap = new Map<string, Musteri>()
  for (const r of [...rezervasyonlar].sort((a, b) => a.girisTarihiMs - b.girisTarihiMs)) {
    const key = musteriAnahtari(r)
    const existing = musterilerMap.get(key)
    if (existing) {
      existing.rezCount++
      existing.toplamHarcama += r.toplamUcret
      if (r.girisTarihiMs > existing.sonRezTarih) existing.sonRezTarih = r.girisTarihiMs
      // En son rezervasyondaki ad ve iletişim bilgisi gösterilsin
      if (r.musteriAdi.trim()) { existing.ad = r.musteriAdi; existing.soyad = r.musteriSoyadi }
      if (r.telefonNo.trim()) existing.telefon = r.telefonNo
      if (r.email.trim()) existing.email = r.email
    } else {
      musterilerMap.set(key, {
        id: key,
        ad: r.musteriAdi,
        soyad: r.musteriSoyadi,
        telefon: r.telefonNo,
        email: r.email,
        rezCount: 1,
        toplamHarcama: r.toplamUcret,
        sonRezTarih: r.girisTarihiMs,
      })
    }
  }

  const musteriler = Array.from(musterilerMap.values())
    .sort((a, b) => b.sonRezTarih - a.sonRezTarih)

  const q = aramaNormalize(search)
  const qTel = telefonAnahtari(search)
  const filtered = musteriler.filter(m =>
    !q
    || aramaNormalize(`${m.ad} ${m.soyad} ${m.email}`).includes(q)
    || (qTel.length >= 3 && telefonAnahtari(m.telefon).includes(qTel))
  )

  const musRezervasyonlar = (m: Musteri) =>
    rezervasyonlar.filter(r => musteriAnahtari(r) === m.id)
      .sort((a, b) => b.girisTarihiMs - a.girisTarihiMs)

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-5">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Müşteri ara..."
          className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-500">
          <div className="text-5xl mb-3">👥</div>
          <p className="font-medium">{search ? 'Sonuç bulunamadı' : 'Henüz müşteri yok'}</p>
          <p className="text-sm mt-1">Rezervasyon ekledikçe müşteriler burada görünür</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(m => (
            <div key={m.id} onClick={() => musteriAc(m)}
              className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
              <div className="w-11 h-11 rounded-full gradient-bg flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                {(m.ad[0] ?? '') + (m.soyad[0] ?? '')}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-gray-900 dark:text-gray-100">{m.ad} {m.soyad}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {m.telefon && <span>📞 {m.telefon} · </span>}
                  📋 {m.rezCount} rezervasyon
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="font-bold text-blue-700 dark:text-blue-300">₺{m.toplamHarcama.toLocaleString('tr-TR')}</p>
                <p className="text-xs text-gray-400 dark:text-gray-500">{new Date(m.sonRezTarih).toLocaleDateString('tr-TR')}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detay modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => !kaydediliyor && setSelected(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full gradient-bg flex items-center justify-center text-white font-bold">
                  {(selected.ad[0] ?? '') + (selected.soyad[0] ?? '')}
                </div>
                <div>
                  <h3 className="font-bold text-lg text-gray-900 dark:text-gray-100">{selected.ad} {selected.soyad}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{selected.rezCount} rezervasyon</p>
                </div>
              </div>
              <button onClick={() => setSelected(null)} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
            </div>

            {duzenleniyor ? (() => {
              const yeniAnahtar = telefonAnahtari(telInput)
              const birlesecek = yeniAnahtar && yeniAnahtar !== selected.id ? musteriler.find(x => x.id === yeniAnahtar) : undefined
              const gecerli = adInput.trim().length > 0 && telInput.replace(/\D/g, '').length >= 5
              return (
                <div className="space-y-3 mb-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Ad Soyad</label>
                    <input value={adInput} onChange={e => setAdInput(e.target.value)} autoFocus
                      className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Telefon</label>
                    <input type="tel" value={telInput} onChange={e => setTelInput(e.target.value)}
                      className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Değişiklik bu müşterinin {selected.rezCount} rezervasyonuna ve kayıt formlarına uygulanır.
                  </p>
                  {birlesecek && (
                    <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                      Bu numara "{birlesecek.ad} {birlesecek.soyad}" adlı müşteriye ait. Kaydedersen iki müşteri tek müşteride birleşir.
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button onClick={() => setDuzenleniyor(false)} disabled={kaydediliyor}
                      className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 font-semibold py-2.5 rounded-xl text-sm hover:bg-gray-50 dark:hover:bg-gray-700">
                      Vazgeç
                    </button>
                    <button onClick={() => musteriyiKaydet(selected)} disabled={kaydediliyor || !gecerli}
                      className="flex-1 gradient-bg text-white font-semibold py-2.5 rounded-xl text-sm hover:opacity-90 disabled:opacity-50">
                      {kaydediliyor ? 'Kaydediliyor...' : 'Kaydet'}
                    </button>
                  </div>
                </div>
              )
            })() : (
              <div className="space-y-2 text-sm mb-5">
                {selected.telefon && <p className="flex items-center gap-2"><span className="text-gray-400 dark:text-gray-500">📞</span>{selected.telefon}</p>}
                {selected.email  && <p className="flex items-center gap-2"><span className="text-gray-400 dark:text-gray-500">📧</span>{selected.email}</p>}
                <p className="flex items-center gap-2"><span className="text-gray-400 dark:text-gray-500">💰</span>
                  Toplam harcama: <b>₺{selected.toplamHarcama.toLocaleString('tr-TR')}</b>
                </p>
                <button onClick={() => duzenlemeyiBaslat(selected)}
                  className="w-full mt-2 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-semibold py-2.5 rounded-xl text-sm hover:bg-gray-50 dark:hover:bg-gray-700">
                  ✏️ Müşteriyi Düzenle
                </button>
              </div>
            )}

            <div className="border-t border-gray-100 dark:border-gray-700 pt-4">
              <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-3">Rezervasyon Geçmişi</p>
              <div className="space-y-2">
                {musRezervasyonlar(selected).map(r => (
                  <div key={r.id} className="bg-gray-50 dark:bg-gray-900 rounded-xl p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                        {new Date(r.girisTarihiMs).toLocaleDateString('tr-TR')} → {new Date(r.cikisTarihiMs).toLocaleDateString('tr-TR')}
                      </p>
                      <span className="text-xs font-bold text-blue-700 dark:text-blue-300">₺{r.toplamUcret.toLocaleString('tr-TR')}</span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{r.durum}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
