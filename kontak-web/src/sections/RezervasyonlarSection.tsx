import { useState } from 'react'
import type { Oda, Rezervasyon, Kayit } from '../types'
import { aramaNormalize, telefonAnahtari, escapeHtml } from '../lib/metin'

const DURUMLAR = ['Ödeme Yapıldı', 'Kapora Alındı', 'Beklemede']
const DURUM_COLOR: Record<string, string> = {
  'Ödeme Yapıldı': 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300',
  'Kapora Alındı': 'bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300',
  'Beklemede':     'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300',
}
const AYLAR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık']


interface Props {
  odalar: Oda[]
  rezervasyonlar: Rezervasyon[]
  kayitlar: Kayit[]
  bizName?: string
  search: string
  onSearchChange: (v: string) => void
  filter: string
  onFilterChange: (v: string) => void
  onAdd: () => void
  onEdit: (r: Rezervasyon) => void
  onDelete: (id: string) => void
  onKayitFormu: (r: Rezervasyon) => void
}

export default function RezervasyonlarSection({ odalar, rezervasyonlar, kayitlar, bizName, search, onSearchChange, filter, onFilterChange, onAdd, onEdit, onDelete, onKayitFormu }: Props) {
  const now = new Date()
  const [showPrint, setShowPrint] = useState(false)
  const [printAy, setPrintAy] = useState(now.getMonth())
  const [printYil, setPrintYil] = useState(now.getFullYear())

  const q = aramaNormalize(search)
  const qTel = telefonAnahtari(search)
  const filtered = rezervasyonlar.filter(r => {
    const matchSearch = !q
      || aramaNormalize(`${r.musteriAdi} ${r.musteriSoyadi}`).includes(q)
      || (qTel.length >= 3 && telefonAnahtari(r.telefonNo).includes(qTel))
    const matchFilter = filter === 'Tümü' || r.durum === filter
    return matchSearch && matchFilter
  })

  const odaMap = Object.fromEntries(odalar.map(o => [o.id, o.isim]))

  const yillar = Array.from(new Set([now.getFullYear(), ...rezervasyonlar.map(r => new Date(r.girisTarihiMs).getFullYear())])).sort((a, b) => b - a)

  function yazdir() {
    const ayRezervasyonlari = rezervasyonlar
      .filter(r => {
        const d = new Date(r.girisTarihiMs)
        return d.getMonth() === printAy && d.getFullYear() === printYil
      })
      .sort((a, b) => a.girisTarihiMs - b.girisTarihiMs)

    const satirlar = ayRezervasyonlari.map(r => `
      <tr>
        <td>${escapeHtml(r.musteriAdi)} ${escapeHtml(r.musteriSoyadi)}</td>
        <td>${escapeHtml(odaMap[r.odaId] ?? '—')}</td>
        <td>${new Date(r.girisTarihiMs).toLocaleDateString('tr-TR')}</td>
        <td>${new Date(r.cikisTarihiMs).toLocaleDateString('tr-TR')}</td>
        <td>${r.yetiskinSayisi}${r.cocukSayisi > 0 ? ` + ${r.cocukSayisi} çocuk` : ''}</td>
        <td>${escapeHtml(r.durum)}</td>
        <td>₺${r.toplamUcret.toLocaleString('tr-TR')}</td>
        <td>₺${r.kaporaTutari.toLocaleString('tr-TR')}</td>
        <td>${escapeHtml(r.telefonNo || '—')}</td>
      </tr>`).join('')

    const toplam = ayRezervasyonlari.reduce((s, r) => s + r.toplamUcret, 0)

    const html = `<!doctype html>
<html lang="tr"><head><meta charset="UTF-8" />
<title>${AYLAR[printAy]} ${printYil} Rezervasyonları</title>
<style>
  body { font-family: Arial, sans-serif; padding: 24px; color: #1e293b; }
  h1 { font-size: 18px; margin: 0 0 2px; }
  .alt { color: #64748b; font-size: 12px; margin-bottom: 18px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; }
  th { background: #f8fafc; font-weight: 700; }
  tfoot td { font-weight: 700; background: #f8fafc; }
  @media print { body { padding: 0; } }
</style></head>
<body>
  <h1>${bizName ? escapeHtml(bizName) + ' — ' : ''}${AYLAR[printAy]} ${printYil} Rezervasyonları</h1>
  <p class="alt">${ayRezervasyonlari.length} rezervasyon · Toplam ciro: ₺${toplam.toLocaleString('tr-TR')}</p>
  ${ayRezervasyonlari.length === 0 ? '<p>Bu ay için rezervasyon bulunmuyor.</p>' : `
  <table>
    <thead><tr>
      <th>Misafir</th><th>Oda</th><th>Giriş</th><th>Çıkış</th><th>Kişi</th><th>Durum</th><th>Tutar</th><th>Kapora</th><th>Telefon</th>
    </tr></thead>
    <tbody>${satirlar}</tbody>
    <tfoot><tr><td colspan="6">Toplam</td><td>₺${toplam.toLocaleString('tr-TR')}</td><td colspan="2"></td></tr></tfoot>
  </table>`}
  <script>window.onload = () => { window.print() }</script>
</body></html>`

    const win = window.open('', '_blank')
    if (!win) { alert('Yazdırma penceresi açılamadı — tarayıcınız pop-up engelliyor olabilir.'); return }
    win.document.open()
    win.document.write(html)
    win.document.close()
    setShowPrint(false)
  }

  return (
    <div className="p-4 sm:p-6">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-3 mb-5">
        <input value={search} onChange={e => onSearchChange(e.target.value)} placeholder="Misafir ara..."
          className="flex-1 min-w-40 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        <select value={filter} onChange={e => onFilterChange(e.target.value)}
          className="bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option>Tümü</option>
          {DURUMLAR.map(d => <option key={d}>{d}</option>)}
        </select>
        <button onClick={() => setShowPrint(true)}
          className="border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2">
          🖨️ Yazdır
        </button>
        <button onClick={onAdd} disabled={odalar.length === 0}
          className="gradient-bg text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 disabled:opacity-40 flex items-center gap-2">
          <span>+</span> Rezervasyon Ekle
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-500">
          <div className="text-5xl mb-3">📋</div>
          <p className="font-medium">{search || filter !== 'Tümü' ? 'Sonuç bulunamadı' : 'Henüz rezervasyon yok'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(r => (
            <div key={r.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full gradient-bg flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  {(r.musteriAdi[0] ?? '') + (r.musteriSoyadi[0] ?? '')}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-gray-900 dark:text-gray-100">{r.musteriAdi} {r.musteriSoyadi}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${DURUM_COLOR[r.durum] ?? 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}>
                      {r.durum}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                    🛏️ {odaMap[r.odaId] ?? '—'} &nbsp;·&nbsp;
                    📅 {new Date(r.girisTarihiMs).toLocaleDateString('tr-TR')} → {new Date(r.cikisTarihiMs).toLocaleDateString('tr-TR')}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    👥 {r.yetiskinSayisi} yetişkin{r.cocukSayisi > 0 ? ` + ${r.cocukSayisi} çocuk` : ''} &nbsp;·&nbsp;
                    💰 ₺{r.toplamUcret.toLocaleString('tr-TR')}
                  </p>
                  {r.telefonNo && <p className="text-sm text-gray-400 dark:text-gray-500">📞 {r.telefonNo}</p>}
                  {r.notlar && <p className="text-sm text-gray-400 dark:text-gray-500 italic mt-0.5">📝 {r.notlar}</p>}
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button onClick={() => onKayitFormu(r)} title={kayitlar.some(k => k.rezervasyonId === r.id) ? 'Kayıt Formunu Güncelle' : 'Kayıt Formu Oluştur'}
                    className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-purple-100 dark:hover:bg-purple-900 flex items-center justify-center text-sm hover:text-purple-600 dark:hover:text-purple-400 transition-colors">{kayitlar.some(k => k.rezervasyonId === r.id) ? '📝' : '📋'}</button>
                  <button onClick={() => onEdit(r)}
                    className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-blue-100 dark:hover:bg-blue-900 flex items-center justify-center text-sm hover:text-blue-600 dark:hover:text-blue-400 transition-colors">✏️</button>
                  <button onClick={() => onDelete(r.id)}
                    className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-red-100 dark:hover:bg-red-900 flex items-center justify-center text-sm hover:text-red-500 dark:hover:text-red-400 transition-colors">🗑️</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Yazdır Modal */}
      {showPrint && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowPrint(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg text-gray-900 dark:text-gray-100">Aylık Rezervasyon Listesi Yazdır</h3>
              <button onClick={() => setShowPrint(false)} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Ay</label>
                <select value={printAy} onChange={e => setPrintAy(+e.target.value)}
                  className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {AYLAR.map((a, i) => <option key={a} value={i}>{a}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Yıl</label>
                <select value={printYil} onChange={e => setPrintYil(+e.target.value)}
                  className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {yillar.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowPrint(false)}
                className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 font-semibold py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 text-sm">
                Vazgeç
              </button>
              <button onClick={yazdir}
                className="flex-1 gradient-bg text-white font-semibold py-3 rounded-xl hover:opacity-90 text-sm">
                🖨️ Yazdır
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
