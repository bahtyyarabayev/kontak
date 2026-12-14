import { useRef, useState } from 'react'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { Rezervasyon, Kayit } from '../types'
import { buildKayitFormuHtml, openKayitFormuPrintWindow } from '../lib/kayitFormuHtml'

interface Props {
  rezervasyon: Rezervasyon
  odaIsim: string
  bizName: string
  bizAddress: string
  konaklamaKurallari: string[]
  uid: string
  existingKayit: Kayit | null
  onClose: () => void
}

function trDate(ms: number) {
  return new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
}

// Kaydetme anının zamanı (tıklama işleyicisinde çağrılır, render sırasında değil)
function simdiMs() {
  return Date.now()
}

const CANVAS_W = 600
const CANVAS_H = 200

export default function KayitFormuModal({ rezervasyon, odaIsim, bizName, bizAddress, konaklamaKurallari, uid, existingKayit, onClose }: Props) {
  const [beraberindekiler, setBeraberindekiler] = useState(
    existingKayit?.beraberindekiler.map(m => ({ ad: m.ad ?? '', tc: m.tc ?? '' })) ?? []
  )
  const [yeniAd, setYeniAd] = useState('')
  const [yeniTc, setYeniTc] = useState('')
  const [saving, setSaving] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawingRef = useRef(false)
  const [hasNewStrokes, setHasNewStrokes] = useState(false)
  const [existingCleared, setExistingCleared] = useState(false)

  const showExisting = !!existingKayit?.signatureBase64 && !hasNewStrokes && !existingCleared

  function ekleKisi() {
    if (!yeniAd.trim()) return
    setBeraberindekiler(prev => [...prev, { ad: yeniAd.trim(), tc: yeniTc.trim() }])
    setYeniAd(''); setYeniTc('')
  }
  function silKisi(i: number) {
    setBeraberindekiler(prev => prev.filter((_, idx) => idx !== i))
  }

  function getPos(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    }
  }
  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.preventDefault()
    const canvas = canvasRef.current!
    canvas.setPointerCapture(e.pointerId)
    drawingRef.current = true
    setHasNewStrokes(true)
    const ctx = canvas.getContext('2d')!
    const { x, y } = getPos(e)
    ctx.beginPath()
    ctx.moveTo(x, y)
  }
  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const { x, y } = getPos(e)
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineTo(x, y)
    ctx.stroke()
  }
  function onPointerUp() { drawingRef.current = false }

  function clearSignature() {
    const canvas = canvasRef.current
    if (canvas) canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height)
    setHasNewStrokes(false)
    setExistingCleared(true)
  }

  async function kaydetVeYazdir() {
    // Pencere tıklama anında açılır; kayıt bitince içi doldurulur (pop-up engelini önler)
    const yazdirmaPenceresi = window.open('', '_blank')
    setSaving(true)
    try {
      let signatureBase64 = ''
      if (hasNewStrokes) {
        const canvas = canvasRef.current!
        signatureBase64 = canvas.toDataURL('image/png').split(',')[1] ?? ''
      } else if (!existingCleared && existingKayit?.signatureBase64) {
        signatureBase64 = existingKayit.signatureBase64
      }

      const kayitId = existingKayit?.id ?? crypto.randomUUID()
      const kayitData = {
        rezervasyonId: rezervasyon.id,
        musteriAdSoyad: `${rezervasyon.musteriAdi} ${rezervasyon.musteriSoyadi}`.trim(),
        odaIsim,
        girisTarihiMs: rezervasyon.girisTarihiMs,
        cikisTarihiMs: rezervasyon.cikisTarihiMs,
        telefonNo: rezervasyon.telefonNo,
        email: rezervasyon.email,
        olusturmaZamaniMs: existingKayit?.olusturmaZamaniMs ?? simdiMs(),
        userId: uid,
        // Mobilin yüklediği eski PDF'i geçersiz kılar; yoksa mobil "Görüntüle" formun eski halini açar
        pdfUrl: '',
        beraberindekiler,
        signatureBase64,
      }
      await setDoc(doc(db, 'users', uid, 'kayitlar', kayitId), kayitData)

      yazdir(signatureBase64, kayitData.olusturmaZamaniMs, yazdirmaPenceresi)
      onClose()
    } catch {
      yazdirmaPenceresi?.close()
      alert('Kayıt formu kaydedilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.')
    } finally { setSaving(false) }
  }

  function yazdir(signatureBase64: string, formTarihiMs: number, pencere: Window | null) {
    const html = buildKayitFormuHtml({
      misafirAdSoyad: `${rezervasyon.musteriAdi} ${rezervasyon.musteriSoyadi}`.trim(),
      tcKimlikNo: rezervasyon.tcKimlikNo,
      telefonNo: rezervasyon.telefonNo,
      email: rezervasyon.email,
      aracPlakasi: rezervasyon.aracPlakasi,
      odaIsim,
      girisTarihiMs: rezervasyon.girisTarihiMs,
      cikisTarihiMs: rezervasyon.cikisTarihiMs,
      yetiskinSayisi: rezervasyon.yetiskinSayisi,
      cocukSayisi: rezervasyon.cocukSayisi,
      notlar: rezervasyon.notlar,
      beraberindekiler,
      konaklamaKurallari,
      bizName,
      bizAddress,
      signatureBase64,
      formTarihiMs,
    })
    openKayitFormuPrintWindow(html, pencere)
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-lg text-gray-900 dark:text-gray-100">{existingKayit ? 'Kayıt Formunu Güncelle' : 'Konaklama Kayıt Formu'}</h3>
          <button onClick={onClose} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
        </div>

        <div className="space-y-5">
          {/* Misafir bilgileri özeti (rezervasyondan) */}
          <div className="bg-gray-50 dark:bg-gray-900 rounded-xl p-4 text-sm space-y-1">
            <p className="font-bold text-gray-900 dark:text-gray-100">{rezervasyon.musteriAdi} {rezervasyon.musteriSoyadi}</p>
            <p className="text-gray-500 dark:text-gray-400">🛏️ {odaIsim} &nbsp;·&nbsp; 📅 {trDate(rezervasyon.girisTarihiMs)} → {trDate(rezervasyon.cikisTarihiMs)}</p>
            <p className="text-gray-500 dark:text-gray-400">📞 {rezervasyon.telefonNo || '—'} &nbsp;·&nbsp; 🪪 {rezervasyon.tcKimlikNo || '—'}</p>
          </div>

          {/* Beraberindekiler */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Beraberinde Kalacak Kişiler</label>
            {beraberindekiler.length > 0 && (
              <div className="space-y-2 mb-3">
                {beraberindekiler.map((k, i) => (
                  <div key={i} className="flex items-center gap-3 bg-gray-50 dark:bg-gray-900 rounded-xl px-3 py-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">{k.ad}</p>
                      {k.tc && <p className="text-xs text-gray-400 dark:text-gray-500">{k.tc}</p>}
                    </div>
                    <button onClick={() => silKisi(i)} className="text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 text-sm flex-shrink-0">✕</button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input value={yeniAd} onChange={e => setYeniAd(e.target.value)}
                placeholder="Ad Soyad"
                className="flex-1 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input value={yeniTc} onChange={e => setYeniTc(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 20))}
                placeholder="T.C./Pasaport No"
                className="w-40 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <button onClick={ekleKisi} disabled={!yeniAd.trim()}
                className="px-4 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 text-sm font-semibold disabled:opacity-40">
                Ekle
              </button>
            </div>
          </div>

          {/* İmza */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Misafir İmzası</label>
              <button onClick={clearSignature} className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium">Temizle</button>
            </div>
            <div className="relative bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 overflow-hidden" style={{ height: 200 }}>
              {showExisting && (
                <img src={`data:image/png;base64,${existingKayit!.signatureBase64}`}
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
              )}
              {!showExisting && !hasNewStrokes && (
                <p className="absolute inset-0 flex items-center justify-center text-gray-300 text-sm pointer-events-none">
                  Fare veya dokunmatik ekranla buraya imza atın
                </p>
              )}
              <canvas ref={canvasRef} width={CANVAS_W} height={CANVAS_H}
                className="absolute inset-0 w-full h-full"
                style={{ touchAction: 'none', cursor: 'crosshair' }}
                onPointerDown={onPointerDown} onPointerMove={onPointerMove}
                onPointerUp={onPointerUp} onPointerLeave={onPointerUp} />
            </div>
            {showExisting && (
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5">Önceki imza gösteriliyor. Değiştirmek için üzerine çizin veya "Temizle"ye basın.</p>
            )}
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose}
            className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 font-semibold py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 text-sm">
            Vazgeç
          </button>
          <button onClick={kaydetVeYazdir} disabled={saving}
            className="flex-1 gradient-bg text-white font-semibold py-3 rounded-xl hover:opacity-90 text-sm disabled:opacity-50">
            {saving ? 'Kaydediliyor...' : '🖨️ Kaydet ve Yazdır'}
          </button>
        </div>
      </div>
    </div>
  )
}
