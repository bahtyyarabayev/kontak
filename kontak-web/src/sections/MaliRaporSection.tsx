import { useState } from 'react'
import type { Oda, Rezervasyon } from '../types'
import { localDayStart as dayStartMs } from '../lib/rezervasyon'
import { escapeHtml } from '../lib/metin'

interface Props { rezervasyonlar: Rezervasyon[]; odalar: Oda[]; bizName?: string }

const AYLAR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık']

type Preset = '1ay' | '3ay' | '6ay' | '1yil' | 'ozel'

const PRESETLER: { key: Preset; label: string }[] = [
  { key: '1ay',  label: '1 Ay' },
  { key: '3ay',  label: '3 Ay' },
  { key: '6ay',  label: '6 Ay' },
  { key: '1yil', label: '1 Yıl' },
]

function fmtInput(d: Date) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
function fmtTr(ms: number) {
  return new Date(ms).toLocaleDateString('tr-TR')
}

export default function MaliRaporSection({ rezervasyonlar, odalar, bizName }: Props) {
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth())
  const [year, setYear]   = useState(now.getFullYear())

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1) } else setMonth(m => m - 1)
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1) } else setMonth(m => m + 1)
  }

  const [printModalOpen, setPrintModalOpen] = useState(false)
  const [printPreset, setPrintPreset] = useState<Preset>('1ay')
  const todayForInput = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const [printCustomStart, setPrintCustomStart] = useState(() => fmtInput(new Date(todayForInput.getFullYear(), todayForInput.getMonth() - 1, todayForInput.getDate())))
  const [printCustomEnd, setPrintCustomEnd]     = useState(() => fmtInput(todayForInput))

  function computePrintRange(preset: Preset, customStart: string, customEnd: string) {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const tomorrowMs = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).getTime()
    if (preset === 'ozel') {
      const s = customStart ? new Date(customStart + 'T00:00:00').getTime() : today.getTime()
      const eBase = customEnd ? new Date(customEnd + 'T00:00:00') : today
      const e = new Date(eBase.getFullYear(), eBase.getMonth(), eBase.getDate() + 1).getTime()
      const endMs = Math.max(e, s + 86_400_000)
      return { startMs: s, endMs, label: `${fmtTr(s)} – ${fmtTr(endMs - 86_400_000)}` }
    }
    const monthsBack = preset === '1ay' ? 1 : preset === '3ay' ? 3 : preset === '6ay' ? 6 : 12
    const startMs = new Date(today.getFullYear(), today.getMonth() - monthsBack, today.getDate()).getTime()
    return { startMs, endMs: tomorrowMs, label: `${fmtTr(startMs)} – ${fmtTr(tomorrowMs - 86_400_000)}` }
  }

  const printPreview = computePrintRange(printPreset, printCustomStart, printCustomEnd)

  const ayRezervasyonlar = rezervasyonlar.filter(r => {
    const d = new Date(r.girisTarihiMs)
    return d.getMonth() === month && d.getFullYear() === year
  })

  // Tahsil edilen: ödemesi tamamlananların tüm tutarı + henüz tamamlanmayanların alınan kaporası.
  // Ödemesi tamamlanan rezervasyonun kaporası zaten toplam tutarın içinde olduğu için ayrıca sayılmaz.
  const tahsilEdilenTutar = (r: Rezervasyon) =>
    r.durum === 'Ödeme Yapıldı' ? r.toplamUcret : Math.min(r.kaporaTutari, r.toplamUcret)
  const toplamGelir   = ayRezervasyonlar.reduce((s, r) => s + r.toplamUcret, 0)
  const odenmis       = ayRezervasyonlar.reduce((s, r) => s + tahsilEdilenTutar(r), 0)
  const toplamKapora  = ayRezervasyonlar.filter(r => r.durum !== 'Ödeme Yapıldı').reduce((s, r) => s + Math.min(r.kaporaTutari, r.toplamUcret), 0)
  const bekleyen      = Math.max(0, toplamGelir - odenmis)

  // Doluluk: bu ay içindeki dolu oda-geceleri / (oda sayısı × ayın gün sayısı).
  // Aydan taşan konaklamaların sadece bu aya düşen geceleri sayılır.
  const ayBasiMs = new Date(year, month, 1).getTime()
  const aySonuMs = new Date(year, month + 1, 1).getTime()
  const aydakiGunSayisi = new Date(year, month + 1, 0).getDate()
  const doluGeceSayisi = odalar.reduce((toplam, oda) => {
    const geceler = new Set<number>()
    rezervasyonlar.filter(r => r.odaId === oda.id).forEach(r => {
      const d = new Date(dayStartMs(r.girisTarihiMs))
      const bitis = dayStartMs(r.cikisTarihiMs)
      while (d.getTime() < bitis) {
        const t = d.getTime()
        if (t >= ayBasiMs && t < aySonuMs) geceler.add(t)
        d.setDate(d.getDate() + 1)
      }
    })
    return toplam + geceler.size
  }, 0)
  const toplamOdaGece = odalar.length * aydakiGunSayisi
  const dolulukYuzde = toplamOdaGece > 0 ? Math.round((doluGeceSayisi / toplamOdaGece) * 100) : 0

  const odaMap = Object.fromEntries(odalar.map(o => [o.id, o.isim]))

  const odaBazliGelir = odalar.map(oda => {
    const total = ayRezervasyonlar.filter(r => r.odaId === oda.id).reduce((s, r) => s + r.toplamUcret, 0)
    return { id: oda.id, isim: oda.isim, total }
  }).filter(o => o.total > 0).sort((a, b) => b.total - a.total)

  const durumDagilim = [
    { label: 'Ödeme Yapıldı', count: ayRezervasyonlar.filter(r => r.durum === 'Ödeme Yapıldı').length, color: 'bg-green-500' },
    { label: 'Kapora Alındı', count: ayRezervasyonlar.filter(r => r.durum === 'Kapora Alındı').length, color: 'bg-yellow-400' },
    { label: 'Beklemede',     count: ayRezervasyonlar.filter(r => r.durum === 'Beklemede').length,     color: 'bg-blue-400'   },
  ]

  function yazdirRange(startMs: number, endMs: number, label: string) {
    const rangeRez = rezervasyonlar.filter(r => r.girisTarihiMs >= startMs && r.girisTarihiMs < endMs)
    const daysInRange = Math.round((endMs - startMs) / 86_400_000)

    const roomStatsR = odalar.map(oda => {
      const roomBookings = rangeRez.filter(r => r.odaId === oda.id)
      const gelir = roomBookings.reduce((s, r) => s + r.toplamUcret, 0)
      const kapora = roomBookings.reduce((s, r) => s + r.kaporaTutari, 0)
      const occDays = new Set<number>()
      roomBookings.forEach(r => {
        let s = dayStartMs(r.girisTarihiMs)
        const e = dayStartMs(r.cikisTarihiMs)
        while (s < e) {
          if (s >= startMs && s < endMs) occDays.add(s)
          s += 86_400_000
        }
      })
      return { isim: oda.isim, count: roomBookings.length, occDays: occDays.size, gelir, kapora }
    })

    const occupiedDaysR = roomStatsR.reduce((s, o) => s + o.occDays, 0)
    const totalRoomDaysR = odalar.length * daysInRange
    const vacantDaysR = Math.max(0, totalRoomDaysR - occupiedDaysR)
    const toplamGelirR = rangeRez.reduce((s, r) => s + r.toplamUcret, 0)
    const durumR = {
      odenmis: rangeRez.filter(r => r.durum === 'Ödeme Yapıldı').length,
      kapora: rangeRez.filter(r => r.durum === 'Kapora Alındı').length,
      bekleyen: rangeRez.filter(r => r.durum === 'Beklemede').length,
    }

    const satirlar = roomStatsR.map(o => `
      <tr>
        <td>${escapeHtml(o.isim)}</td>
        <td>${o.count}</td>
        <td>${o.occDays}</td>
        <td>₺${o.gelir.toLocaleString('tr-TR')}</td>
        <td>₺${o.kapora.toLocaleString('tr-TR')}</td>
      </tr>`).join('')

    const html = `<!doctype html>
<html lang="tr"><head><meta charset="UTF-8" />
<title>Mali Rapor — ${label}</title>
<style>
  body { font-family: Arial, sans-serif; padding: 24px; color: #1e293b; }
  h1 { font-size: 20px; margin: 0 0 2px; color: #1565c0; }
  .alt { color: #64748b; font-size: 12px; margin-bottom: 18px; }
  h2 { font-size: 13px; color: #0d47a1; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin: 22px 0 10px; }
  .ozet { display: flex; gap: 24px; flex-wrap: wrap; font-size: 12px; }
  .ozet div span { display: block; }
  .ozet .label { color: #94a3b8; }
  .ozet .value { font-weight: 700; font-size: 14px; color: #1e293b; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; }
  th { background: #e3f2fd; font-weight: 700; color: #0d47a1; }
  .durum { display: flex; gap: 20px; font-size: 12px; }
  .durum span.dot { display: inline-block; width: 9px; height: 9px; border-radius: 999px; margin-right: 6px; }
  .footer { margin-top: 28px; padding-top: 10px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; }
  @media print { body { padding: 0; } }
</style></head>
<body>
  <h1>MALİ RAPOR</h1>
  <p class="alt">${bizName ? escapeHtml(bizName) + ' — ' : ''}${label}</p>

  <h2>GENEL ÖZET</h2>
  <div class="ozet">
    <div><span class="label">Toplam Gelir</span><span class="value">₺${toplamGelirR.toLocaleString('tr-TR')}</span></div>
    <div><span class="label">Toplam Rezervasyon</span><span class="value">${rangeRez.length} Adet</span></div>
    <div><span class="label">Dolu Gün</span><span class="value">${occupiedDaysR} Gün</span></div>
    <div><span class="label">Boş Gün</span><span class="value">${vacantDaysR} Gün</span></div>
  </div>

  <h2>ODA BAZLI DETAY</h2>
  ${roomStatsR.length === 0 ? '<p>Oda bulunmuyor.</p>' : `
  <table>
    <thead><tr><th>Oda Adı</th><th>Rez.</th><th>Dolu Gün</th><th>Gelir</th><th>Kapora</th></tr></thead>
    <tbody>${satirlar}</tbody>
  </table>`}

  <h2>DURUM DAĞILIMI</h2>
  <div class="durum">
    <span><span class="dot" style="background:#4caf50"></span>Ödeme Yapıldı: ${durumR.odenmis} Adet</span>
    <span><span class="dot" style="background:#ffb74d"></span>Kapora Alındı: ${durumR.kapora} Adet</span>
    <span><span class="dot" style="background:#90a4ae"></span>Beklemede: ${durumR.bekleyen} Adet</span>
  </div>

  <div class="footer">
    <span>Oluşturulma: ${new Date().toLocaleString('tr-TR')}</span>
    <span>KonTak</span>
  </div>
  <script>window.onload = () => { window.print() }</script>
</body></html>`

    const win = window.open('', '_blank')
    if (!win) { alert('Yazdırma penceresi açılamadı — tarayıcınız pop-up engelliyor olabilir.'); return }
    win.document.open()
    win.document.write(html)
    win.document.close()
  }

  function handlePrintConfirm() {
    const { startMs, endMs, label } = computePrintRange(printPreset, printCustomStart, printCustomEnd)
    yazdirRange(startMs, endMs, label)
    setPrintModalOpen(false)
  }

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-5">
      {/* Ay navigasyon */}
      <div className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4">
        <button onClick={prevMonth} className="w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center text-gray-600 dark:text-gray-300">‹</button>
        <span className="font-bold text-gray-800 dark:text-gray-100">{AYLAR[month]} {year}</span>
        <div className="flex items-center gap-2">
          <button onClick={() => setPrintModalOpen(true)} title="Mali Raporu Yazdır"
            className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950 hover:bg-blue-100 dark:hover:bg-blue-900 flex items-center justify-center text-blue-700 dark:text-blue-300">🖨️</button>
          <button onClick={nextMonth} className="w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center text-gray-600 dark:text-gray-300">›</button>
        </div>
      </div>

      {/* Özet kartları */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 shadow-sm">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold mb-1">Toplam Gelir</p>
          <p className="text-2xl font-black text-gray-900 dark:text-gray-100">₺{toplamGelir.toLocaleString('tr-TR')}</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{ayRezervasyonlar.length} rezervasyon</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 shadow-sm">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold mb-1">Tahsil Edilen</p>
          <p className="text-2xl font-black text-green-600 dark:text-green-400">₺{odenmis.toLocaleString('tr-TR')}</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Bunun ₺{toplamKapora.toLocaleString('tr-TR')} kısmı kapora</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 shadow-sm">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold mb-1">Bekleyen</p>
          <p className="text-2xl font-black text-orange-500 dark:text-orange-400">₺{bekleyen.toLocaleString('tr-TR')}</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Henüz tahsil edilmedi</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 shadow-sm">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold mb-1">Doluluk</p>
          <p className="text-2xl font-black text-blue-600 dark:text-blue-400">%{dolulukYuzde}</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{doluGeceSayisi} / {toplamOdaGece} oda-gece dolu</p>
        </div>
      </div>

      {/* Durum dağılımı */}
      {ayRezervasyonlar.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 shadow-sm">
          <p className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Durum Dağılımı</p>
          <div className="space-y-2">
            {durumDagilim.map(d => (
              <div key={d.label} className="flex items-center gap-3">
                <span className={`w-2.5 h-2.5 rounded-full ${d.color} flex-shrink-0`} />
                <span className="text-sm text-gray-600 dark:text-gray-300 flex-1">{d.label}</span>
                <span className="text-sm font-bold text-gray-800 dark:text-gray-100">{d.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Oda bazlı gelir */}
      {odaBazliGelir.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 shadow-sm">
          <p className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Oda Bazlı Gelir</p>
          <div className="space-y-3">
            {odaBazliGelir.map(o => (
              <div key={o.id}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600 dark:text-gray-300">{o.isim}</span>
                  <span className="text-sm font-bold text-gray-800 dark:text-gray-100">₺{o.total.toLocaleString('tr-TR')}</span>
                </div>
                <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full gradient-bg rounded-full" style={{ width: `${Math.round((o.total / toplamGelir) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rezervasyon listesi */}
      {ayRezervasyonlar.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 shadow-sm">
          <p className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Bu Aydaki Rezervasyonlar</p>
          <div className="space-y-2">
            {ayRezervasyonlar.map(r => (
              <div key={r.id} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-gray-800 last:border-0">
                <div>
                  <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{r.musteriAdi} {r.musteriSoyadi}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{odaMap[r.odaId] ?? '—'} · {new Date(r.girisTarihiMs).toLocaleDateString('tr-TR')}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-800 dark:text-gray-100">₺{r.toplamUcret.toLocaleString('tr-TR')}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">{r.durum}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {ayRezervasyonlar.length === 0 && (
        <div className="text-center py-12 text-gray-400 dark:text-gray-500">
          <div className="text-5xl mb-3">💰</div>
          <p className="font-medium">Bu ay için veri yok</p>
        </div>
      )}

      {/* Yazdırma modalı */}
      {printModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
          onClick={() => setPrintModalOpen(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 w-full max-w-sm space-y-4" onClick={e => e.stopPropagation()}>
            <p className="font-bold text-gray-800 dark:text-gray-100">Mali Rapor Yazdır</p>

            <div className="grid grid-cols-4 gap-2">
              {PRESETLER.map(p => (
                <button key={p.key} onClick={() => setPrintPreset(p.key)}
                  className={`py-2 rounded-xl text-sm font-semibold border ${printPreset === p.key ? 'bg-blue-600 text-white border-blue-600' : 'bg-gray-50 dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-100 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
                  {p.label}
                </button>
              ))}
            </div>

            <button onClick={() => setPrintPreset('ozel')}
              className={`w-full py-2 rounded-xl text-sm font-semibold border ${printPreset === 'ozel' ? 'bg-blue-600 text-white border-blue-600' : 'bg-gray-50 dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-100 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
              Özel Tarih Aralığı
            </button>

            {printPreset === 'ozel' && (
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <label className="text-xs text-gray-500 dark:text-gray-400 font-semibold block mb-1">Başlangıç</label>
                  <input type="date" value={printCustomStart} onChange={e => setPrintCustomStart(e.target.value)}
                    className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1.5 text-sm" />
                </div>
                <div className="flex-1">
                  <label className="text-xs text-gray-500 dark:text-gray-400 font-semibold block mb-1">Bitiş</label>
                  <input type="date" value={printCustomEnd} onChange={e => setPrintCustomEnd(e.target.value)}
                    className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1.5 text-sm" />
                </div>
              </div>
            )}

            <p className="text-xs text-gray-400 dark:text-gray-500 text-center">{printPreview.label}</p>

            <div className="flex gap-2 pt-1">
              <button onClick={() => setPrintModalOpen(false)}
                className="flex-1 py-2 rounded-xl text-sm font-semibold bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600">İptal</button>
              <button onClick={handlePrintConfirm}
                className="flex-1 py-2 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700">🖨️ Yazdır</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
