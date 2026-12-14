import { useState } from 'react'
import type { Kayit, Rezervasyon } from '../types'
import { aramaNormalize, telefonAnahtari } from '../lib/metin'
import { buildKayitFormuHtml, buildKayitFormuBulkHtml, openKayitFormuPrintWindow } from '../lib/kayitFormuHtml'
import type { KayitFormuHtmlParams } from '../lib/kayitFormuHtml'

interface Props {
  kayitlar: Kayit[]
  rezervasyonlar: Rezervasyon[]
  bizName: string
  bizAddress: string
  konaklamaKurallari: string[]
  onYenidenGonder: (r: Rezervasyon) => void
  onDelete: (kayitId: string) => void
}

function trDateShort(ms: number) {
  return new Date(ms).toLocaleDateString('tr-TR')
}

export default function KayitlarSection({ kayitlar, rezervasyonlar, bizName, bizAddress, konaklamaKurallari, onYenidenGonder, onDelete }: Props) {
  const [tab, setTab] = useState<'tumu' | 'bugun'>('tumu')
  const [search, setSearch] = useState('')

  const bugunBaslangic = new Date(); bugunBaslangic.setHours(0, 0, 0, 0)
  const bugunBaslangicMs = bugunBaslangic.getTime()
  const bugunBitisMs = bugunBaslangicMs + 86_400_000

  const tabFiltered = tab === 'bugun'
    ? kayitlar.filter(k => k.olusturmaZamaniMs >= bugunBaslangicMs && k.olusturmaZamaniMs < bugunBitisMs)
    : kayitlar

  const q = aramaNormalize(search)
  const qTel = telefonAnahtari(search)
  const filtered = q === '' ? tabFiltered : tabFiltered.filter(k =>
    aramaNormalize(k.musteriAdSoyad).includes(q) ||
    aramaNormalize(k.odaIsim).includes(q) ||
    (qTel.length >= 3 && telefonAnahtari(k.telefonNo).includes(qTel))
  )
  const sorted = [...filtered].sort((a, b) => b.olusturmaZamaniMs - a.olusturmaZamaniMs)

  function kayitToParams(k: Kayit): KayitFormuHtmlParams {
    const rez = rezervasyonlar.find(r => r.id === k.rezervasyonId)
    return {
      misafirAdSoyad: k.musteriAdSoyad,
      tcKimlikNo: rez?.tcKimlikNo ?? '',
      telefonNo: k.telefonNo,
      email: k.email,
      aracPlakasi: rez?.aracPlakasi,
      odaIsim: k.odaIsim,
      girisTarihiMs: k.girisTarihiMs,
      cikisTarihiMs: k.cikisTarihiMs,
      yetiskinSayisi: rez?.yetiskinSayisi,
      cocukSayisi: rez?.cocukSayisi,
      notlar: rez?.notlar,
      beraberindekiler: k.beraberindekiler,
      konaklamaKurallari,
      bizName,
      bizAddress,
      signatureBase64: k.signatureBase64,
      formTarihiMs: k.olusturmaZamaniMs || Date.now(),
    }
  }

  function goruntule(k: Kayit) {
    try {
      openKayitFormuPrintWindow(buildKayitFormuHtml(kayitToParams(k)))
    } catch (err) {
      console.error(err)
      alert('Kayıt formu oluşturulurken bir hata oluştu.')
    }
  }

  function yazdirTumu() {
    if (sorted.length === 0) return
    try {
      const baslik = `${tab === 'bugun' ? 'Bugünkü' : 'Tüm'} Kayıt Formları — ${new Date().toLocaleDateString('tr-TR')}`
      openKayitFormuPrintWindow(buildKayitFormuBulkHtml(sorted.map(kayitToParams), baslik))
    } catch (err) {
      console.error(err)
      alert('Kayıt formları oluşturulurken bir hata oluştu.')
    }
  }

  function yenidenGonder(k: Kayit) {
    const rez = rezervasyonlar.find(r => r.id === k.rezervasyonId)
    if (!rez) { alert('Bu kayda ait rezervasyon bulunamadı.'); return }
    onYenidenGonder(rez)
  }

  return (
    <div className="p-4 sm:p-6">
      {/* Tab menüsü */}
      <div className="flex gap-2 mb-4">
        {([['tumu', 'Tüm Kayıtlar'], ['bugun', 'Bugünkü Kayıtlar']] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              tab === key ? 'gradient-bg text-white' : 'border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}>
            {label}
          </button>
        ))}
      </div>

      {/* Arama + toplu yazdır */}
      <div className="flex gap-2 mb-4">
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Müşteri adı veya oda ara..."
          className="flex-1 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        <button onClick={yazdirTumu} disabled={sorted.length === 0}
          className="border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 flex-shrink-0">
          🖨️ Tümünü Yazdır
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-500">
          <div className="text-5xl mb-3">🗂️</div>
          <p className="font-medium">{search || tab === 'bugun' ? 'Sonuç bulunamadı' : 'Henüz kayıt formu oluşturulmadı'}</p>
          {!search && tab === 'tumu' && (
            <p className="text-sm mt-1">Rezervasyon detayından "Kayıt Formu Oluştur" butonunu kullanın</p>
          )}
        </div>
      ) : (
        <>
          <p className="text-xs text-gray-400 dark:text-gray-500 mb-3">{sorted.length} kayıt</p>
          <div className="space-y-3">
            {sorted.map(k => (
              <div key={k.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900 dark:text-gray-100 truncate">{k.musteriAdSoyad}</p>
                    <p className="text-sm text-blue-600 dark:text-blue-400 font-semibold">{k.odaIsim}</p>
                  </div>
                  <button onClick={() => { if (confirm(`${k.musteriAdSoyad} adlı misafirin kayıt formu silinecek. Emin misiniz?`)) onDelete(k.id) }}
                    className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-red-100 dark:hover:bg-red-900 flex items-center justify-center text-sm hover:text-red-500 dark:hover:text-red-400 transition-colors flex-shrink-0">🗑️</button>
                </div>

                <div className="border-t border-gray-100 dark:border-gray-700 my-3" />

                <div className="flex items-start justify-between gap-3 text-sm">
                  <div className="space-y-1 text-gray-600 dark:text-gray-300">
                    <p>📅 Giriş: <span className="font-medium text-gray-800 dark:text-gray-100">{trDateShort(k.girisTarihiMs)}</span></p>
                    <p>📅 Çıkış: <span className="font-medium text-gray-800 dark:text-gray-100">{trDateShort(k.cikisTarihiMs)}</span></p>
                  </div>
                  <div className="space-y-1 text-gray-600 dark:text-gray-300 text-right">
                    {k.telefonNo && <p>📞 {k.telefonNo}</p>}
                    {k.email && <p className="truncate max-w-48">✉️ {k.email}</p>}
                  </div>
                </div>

                <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">Form tarihi: {trDateShort(k.olusturmaZamaniMs)}</p>

                <div className="flex gap-2 mt-3">
                  <button onClick={() => goruntule(k)}
                    className="flex-1 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-semibold py-2 rounded-xl text-sm">
                    👁 Görüntüle
                  </button>
                  <button onClick={() => yenidenGonder(k)}
                    className="flex-1 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-semibold py-2 rounded-xl text-sm">
                    📤 Yeniden Gönder
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
