import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import type { Oda, Rezervasyon, MenuSection, Kayit } from '../types'
import type { RezervasyonFormValues } from '../lib/rezervasyon'
import { localDayStart as dayStartMs, localDateMs } from '../lib/rezervasyon'
import { odaAktif, odaKapaliMi, odaDurumEtiketi, kisaTarih } from '../lib/oda'
import { airbnbGunu } from '../lib/airbnb'

const AIRBNB_RENK = '#FF5A5F'

const KAPALI_TARAMA = 'repeating-linear-gradient(135deg, var(--cal-border) 0 2px, var(--cal-bg-alt) 2px 10px)'

const AYLAR_KISA = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara']
const TUR_EMOJI: Record<string, string> = { Oda:'🛏️', Daire:'🏠', Stüdyo:'🏢', Karavan:'🚐', Villa:'🏡', Apart:'🏬' }
const DURUM_COLOR: Record<string, string> = {
  'Ödeme Yapıldı': '#16a34a',
  'Kapora Alındı': '#d97706',
  'Beklemede':     '#2563eb',
}

const DAY_W      = 56   // gün sütun genişliği px
const ROW_H      = 72   // satır yüksekliği px
const ROOM_COL_W = 120  // sticky "Oda" sütunu genişliği px
const SLASH      = DAY_W   // giriş günü normal "/" açısı px — köşeden köşeye tam çapraz
const CIKIS_SK   = DAY_W   // aynı gün çıkış/giriş çakışmasında kullanılan çapraz kesim — köşeden köşeye tam çapraz

interface Gun { day: number; month: number; year: number }

function daysInMonthOf(month: number, year: number) {
  return new Date(year, month, 0).getDate()
}

/** [önceki ay, verilen ay, sonraki ay] günlerini kesintisiz tek bir liste hâlinde üretir (mobildeki buildDayWindow ile aynı mantık). */
function buildDayWindow(month: number, year: number): Gun[] {
  let m = month - 1
  let y = year
  if (m < 1) { m = 12; y -= 1 }
  const gunler: Gun[] = []
  for (let k = 0; k < 3; k++) {
    const dim = daysInMonthOf(m, y)
    for (let d = 1; d <= dim; d++) gunler.push({ day: d, month: m, year: y })
    m += 1
    if (m > 12) { m = 1; y += 1 }
  }
  return gunler
}

function formatRangeLabel(a: Gun, b: Gun) {
  if (a.year === b.year) {
    return `${a.day} ${AYLAR_KISA[a.month - 1]} - ${b.day} ${AYLAR_KISA[b.month - 1]} ${b.year}`
  }
  return `${a.day} ${AYLAR_KISA[a.month - 1]} ${a.year} - ${b.day} ${AYLAR_KISA[b.month - 1]} ${b.year}`
}

interface Props {
  odalar: Oda[]
  rezervasyonlar: Rezervasyon[]
  onNavigate: (s: MenuSection) => void
  onAddReservation: (overrides: Partial<RezervasyonFormValues>) => void
  onEditReservation: (r: Rezervasyon) => void
  onKayitFormu: (r: Rezervasyon) => void
  kayitlar: Kayit[]
}

function pad2(n: number) {
  return String(n).padStart(2, '0')
}
function ymd(y: number, m: number, d: number) {
  return `${y}-${pad2(m)}-${pad2(d)}`
}
function addDaysStr(y: number, m: number, d: number, days: number) {
  return new Date(Date.UTC(y, m - 1, d) + days * 86_400_000).toISOString().split('T')[0]
}
interface CellInfo {
  rez: Rezervasyon
  color: string
  isEntry: boolean
  showName: boolean
  nameWidth: number
}

export default function TakvimSection({ odalar, rezervasyonlar, onNavigate, onAddReservation, onEditReservation, onKayitFormu, kayitlar }: Props) {
  const now = new Date()
  const todayDay = now.getDate(), todayMonth = now.getMonth() + 1, todayYear = now.getFullYear()

  const [center, setCenter] = useState<{ month: number; year: number }>({ month: todayMonth, year: todayYear })
  const [selected, setSelected] = useState<Rezervasyon | null>(null)
  const [rangeLabel, setRangeLabel] = useState('')

  // Bugünün brifing kartı — günde bir kez gösterilip kapatılabilir (mobildeki sabah bildirimi mantığının web karşılığı)
  const todayKey = `${todayYear}-${todayMonth}-${todayDay}`
  const [brifingKapatildi, setBrifingKapatildi] = useState(() => localStorage.getItem('kontak_brifing_kapatildi') === todayKey)
  const todayStartMs = useMemo(() => localDateMs(todayYear, todayMonth, todayDay), [todayYear, todayMonth, todayDay])
  const bugunGirisler = useMemo(() =>
    rezervasyonlar.filter(r => dayStartMs(r.girisTarihiMs) === todayStartMs),
    [rezervasyonlar, todayStartMs])
  const bugunCikislar = useMemo(() =>
    rezervasyonlar.filter(r => dayStartMs(r.cikisTarihiMs) === todayStartMs),
    [rezervasyonlar, todayStartMs])
  const odaMap = useMemo(() => Object.fromEntries(odalar.map(o => [o.id, o.isim])), [odalar])
  function dismissBrifing() {
    localStorage.setItem('kontak_brifing_kapatildi', todayKey)
    setBrifingKapatildi(true)
  }

  const scrollRef = useRef<HTMLDivElement>(null)
  const centerRef = useRef(center)
  const pendingScrollTarget = useRef<number | null>(null)
  const initializedRef = useRef(false)

  // Görünür scrollbar yok — fare ile basılı tutup sürükleyerek yatay kaydırma.
  // Bağıl (delta) hareket: her mousemove, scrollLeft'i son bilinen fare konumuna göre
  // artımlı kaydırır (sabit bir "başlangıç" referansına göre DEĞİL). Böylece ay geçişinde
  // otomatik konum düzeltmesi scrollLeft'i değiştirdiğinde sürükleme onunla çakışıp
  // birbirini beslemiyor — bir sonraki delta her zaman GÜNCEL scrollLeft üzerinden uygulanır.
  const isDraggingRef = useRef(false)
  const dragMovedRef = useRef(false)
  const dragTotalRef = useRef(0)
  const lastDragXRef = useRef(0)
  const [isDragging, setIsDragging] = useState(false)

  const windowDays = useMemo(() => buildDayWindow(center.month, center.year), [center.month, center.year])
  const dayIndex = useMemo(() => {
    const map = new Map<string, number>()
    windowDays.forEach((g, i) => map.set(`${g.year}-${g.month}-${g.day}`, i))
    return map
  }, [windowDays])
  const windowStartMs = useMemo(() => localDateMs(windowDays[0].year, windowDays[0].month, windowDays[0].day), [windowDays])

  function updateRangeLabel(el: HTMLDivElement, days: Gun[]) {
    const startIdx = Math.max(0, Math.min(days.length - 1, Math.round(el.scrollLeft / DAY_W)))
    const visibleCount = Math.max(1, Math.floor((el.clientWidth - ROOM_COL_W) / DAY_W))
    const endIdx = Math.max(startIdx, Math.min(days.length - 1, startIdx + visibleCount - 1))
    setRangeLabel(formatRangeLabel(days[startIdx], days[endIdx]))
  }

  // Şerit kaydıkça sol kenardaki günün ayını izler; pencere o aya göre değişirse
  // kaydırma konumu aynı güne denk gelecek şekilde telafi edilir (mobildeki
  // dispatchRawDelta düzeltmesiyle aynı mantık — burada useLayoutEffect ile).
  function handleScroll() {
    const el = scrollRef.current
    if (!el) return
    const c = centerRef.current
    const days = buildDayWindow(c.month, c.year)
    const idx = Math.max(0, Math.min(days.length - 1, Math.floor(el.scrollLeft / DAY_W)))
    const gun = days[idx]
    if (gun.month !== c.month || gun.year !== c.year) {
      const yeniPencere = buildDayWindow(gun.month, gun.year)
      const yeniIdx = yeniPencere.findIndex(g => g.day === gun.day && g.month === gun.month && g.year === gun.year)
      pendingScrollTarget.current = yeniIdx >= 0 ? yeniIdx * DAY_W : null
      centerRef.current = { month: gun.month, year: gun.year }
      setCenter({ month: gun.month, year: gun.year })
    } else {
      updateRangeLabel(el, days)
    }
  }

  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    centerRef.current = center

    if (!initializedRef.current) {
      initializedRef.current = true
      const idx = dayIndex.get(`${todayYear}-${todayMonth}-${todayDay}`)
      el.scrollLeft = idx !== undefined ? idx * DAY_W : 0
    } else if (pendingScrollTarget.current !== null) {
      el.scrollLeft = pendingScrollTarget.current
      pendingScrollTarget.current = null
    }
    updateRangeLabel(el, windowDays)

    el.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll)
    return () => {
      el.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [windowDays])

  function scrollToWindowStart() {
    if (scrollRef.current) scrollRef.current.scrollLeft = 0
  }
  function scrollToNextMonth() {
    const el = scrollRef.current
    if (!el) return
    const c = centerRef.current
    const startIdx = windowDays.findIndex(g => g.day === 1 && g.month === c.month && g.year === c.year)
    const dayCount = windowDays.filter(g => g.month === c.month && g.year === c.year).length
    el.scrollLeft = (startIdx + dayCount) * DAY_W
  }
  function goToday() {
    const days = buildDayWindow(todayMonth, todayYear)
    const idx = days.findIndex(g => g.day === todayDay && g.month === todayMonth && g.year === todayYear)
    pendingScrollTarget.current = idx >= 0 ? idx * DAY_W : 0
    centerRef.current = { month: todayMonth, year: todayYear }
    setCenter({ month: todayMonth, year: todayYear })
  }

  function onDragStart(e: ReactMouseEvent) {
    const el = scrollRef.current
    if (!el) return
    isDraggingRef.current = true
    dragMovedRef.current = false
    dragTotalRef.current = 0
    lastDragXRef.current = e.pageX
    setIsDragging(true)
  }
  function onDragMove(e: ReactMouseEvent) {
    if (!isDraggingRef.current) return
    const el = scrollRef.current
    if (!el) return
    const dx = e.pageX - lastDragXRef.current
    lastDragXRef.current = e.pageX
    dragTotalRef.current += Math.abs(dx)
    if (dragTotalRef.current > 4) dragMovedRef.current = true
    el.scrollLeft -= dx
  }
  function onDragEnd() {
    isDraggingRef.current = false
    setIsDragging(false)
  }

  function getCellInfo(odaId: string, gi: number): CellInfo | null {
    const g = windowDays[gi]
    const dayStart = localDateMs(g.year, g.month, g.day)
    // Not: çıkış günü kasten hariç — o gün "getCheckoutRez" ile ayrıca ele alınıyor.
    // Karşılaştırma, tarihlerin gün-içi saat bileşeninden etkilenmemesi için dayStartMs ile normalize edilir
    // (aksi halde çıkan rezervasyon, aynı gün giren rezervasyonun yerini yanlışlıkla alabiliyordu).
    const rez = rezervasyonlar.find(r =>
      r.odaId === odaId && dayStartMs(r.girisTarihiMs) <= dayStart && dayStart < dayStartMs(r.cikisTarihiMs)
    )
    if (!rez) return null

    const isEntry = dayStartMs(rez.girisTarihiMs) === dayStart

    const entryBeforeWindow = dayStartMs(rez.girisTarihiMs) < windowStartMs
    const showName = isEntry || (entryBeforeWindow && gi === 0)

    const exitDayStart = dayStartMs(rez.cikisTarihiMs)
    const exitDate = new Date(exitDayStart)
    const exitGi = dayIndex.get(`${exitDate.getFullYear()}-${exitDate.getMonth() + 1}-${exitDate.getDate()}`)
    const exitGiClamped = exitGi === undefined ? windowDays.length : exitGi
    const spanDays = Math.min(exitGiClamped - 1, windowDays.length - 1) - gi + 1
    // Giriş/çıkış artık köşeden köşeye tam çapraz kesildiği için, o günün ortasında
    // (dikey merkezde) mavi alan sadece yarım hücre genişliğinde kalıyor. İsim metni
    // bu yüzden çapraz çizginin ortasından (DAY_W/2) başlayıp sadece maviye taşan kısmı kullanır.
    const nameWidth = isEntry
      ? Math.max(0, spanDays * DAY_W - 12)
      : Math.max(0, spanDays * DAY_W + DAY_W / 2 - 14)

    return { rez, color: DURUM_COLOR[rez.durum] ?? '#2563eb', isEntry, showName, nameWidth }
  }

  // O gün tam olarak çıkış yapan rezervasyon
  function getCheckoutRez(odaId: string, gi: number): Rezervasyon | undefined {
    const g = windowDays[gi]
    const dayStart = localDateMs(g.year, g.month, g.day)
    return rezervasyonlar.find(r => r.odaId === odaId && dayStartMs(r.cikisTarihiMs) === dayStart)
  }

  // "/" clip-path — sol üstten çapraz kesik (giriş günü)
  function getEntryClip(sk: number): string {
    return `polygon(${sk}px 0%, 100% 0%, 100% 100%, 0% 100%)`
  }
  // Çıkış yapan rezervasyonun hücrenin çoğunluğunu kaplayan trapez şekli (sağ altta küçük bir boşluk bırakır)
  function getCikisClip(sk: number): string {
    return `polygon(0% 0%, 100% 0%, calc(100% - ${sk}px) 100%, 0% 100%)`
  }

  return (
    <div className="flex flex-col h-full">
      {/* Başlık */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 sticky top-0 z-10 flex-shrink-0">
        <span className="font-bold text-gray-700 dark:text-gray-300">{rangeLabel}</span>
        <div className="flex gap-2">
          <button onClick={scrollToWindowStart} className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center text-gray-600 dark:text-gray-300">‹</button>
          <button onClick={goToday} className="px-3 h-8 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-xs font-medium text-gray-600 dark:text-gray-300">Bugün</button>
          <button onClick={scrollToNextMonth} className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center text-gray-600 dark:text-gray-300">›</button>
        </div>
      </div>

      {/* Bugünün brifing kartı */}
      {!brifingKapatildi && (bugunGirisler.length > 0 || bugunCikislar.length > 0) && (
        <div className="mx-4 mt-3 rounded-2xl border border-blue-100 dark:border-blue-900 bg-gradient-to-r from-blue-50 via-white to-white dark:from-blue-950 dark:via-gray-800 dark:to-gray-800 shadow-sm flex-shrink-0 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-blue-100/70 dark:border-blue-900/70">
            <span className="text-sm font-bold text-blue-800 dark:text-blue-300">🌅 Bugünün Özeti — {todayDay} {AYLAR_KISA[todayMonth - 1]}</span>
            <button onClick={dismissBrifing} title="Bugün için kapat" className="text-blue-300 hover:text-blue-500 text-lg leading-none px-1">✕</button>
          </div>
          <div className="px-4 py-3 space-y-2.5">
            {bugunGirisler.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-green-600 dark:text-green-400 mb-1.5">🟢 Giriş Yapacaklar ({bugunGirisler.length})</p>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {bugunGirisler.map(r => (
                    <button key={r.id} onClick={() => setSelected(r)}
                      className="flex items-center gap-2 flex-shrink-0 bg-white dark:bg-gray-800 border border-green-100 rounded-full pl-1.5 pr-3 py-1.5 hover:border-green-300 hover:shadow-sm transition-all">
                      <span className="w-6 h-6 rounded-full bg-green-500 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                        {(r.musteriAdi[0] ?? '') + (r.musteriSoyadi[0] ?? '')}
                      </span>
                      <span className="text-xs font-semibold text-gray-800 dark:text-gray-100 whitespace-nowrap">{r.musteriAdi} {r.musteriSoyadi}</span>
                      <span className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap">· {odaMap[r.odaId] ?? '—'}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {bugunCikislar.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-red-500 dark:text-red-400 mb-1.5">🔴 Çıkış Yapacaklar ({bugunCikislar.length})</p>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {bugunCikislar.map(r => (
                    <button key={r.id} onClick={() => setSelected(r)}
                      className="flex items-center gap-2 flex-shrink-0 bg-white dark:bg-gray-800 border border-red-100 dark:border-red-900 rounded-full pl-1.5 pr-3 py-1.5 hover:border-red-300 hover:shadow-sm transition-all">
                      <span className="w-6 h-6 rounded-full bg-red-400 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                        {(r.musteriAdi[0] ?? '') + (r.musteriSoyadi[0] ?? '')}
                      </span>
                      <span className="text-xs font-semibold text-gray-800 dark:text-gray-100 whitespace-nowrap">{r.musteriAdi} {r.musteriSoyadi}</span>
                      <span className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap">· {odaMap[r.odaId] ?? '—'}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {odalar.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1 gap-4 text-center p-8">
          <span className="text-5xl">🏠</span>
          <p className="font-bold text-gray-700 dark:text-gray-300">Henüz oda eklenmemiş</p>
          <button onClick={() => onNavigate('odalar')}
            className="gradient-bg text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90">
            Oda Ekle
          </button>
        </div>
      ) : (
        <>
        <div
          className="overflow-auto flex-1 no-scrollbar"
          ref={scrollRef}
          onMouseDown={onDragStart}
          onMouseMove={onDragMove}
          onMouseUp={onDragEnd}
          onMouseLeave={onDragEnd}
          style={{ cursor: isDragging ? 'grabbing' : 'grab', userSelect: isDragging ? 'none' : undefined }}
        >
          <table className="border-collapse" style={{ minWidth: `${ROOM_COL_W + windowDays.length * DAY_W}px` }}>
            <thead>
              <tr style={{ background: 'var(--cal-header-bg)', position: 'sticky', top: 0, zIndex: 10 }}>
                {/* Oda başlığı */}
                <th style={{ width: ROOM_COL_W, minWidth: ROOM_COL_W, position: 'sticky', left: 0, zIndex: 20, background: 'var(--cal-header-bg)', borderBottom: '1px solid var(--cal-border)', borderRight: '1px solid var(--cal-border)', textAlign: 'left', padding: '8px 12px', fontSize: 11, fontWeight: 700, color: 'var(--cal-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Oda
                </th>
                {windowDays.map(g => {
                  const isToday = g.day === todayDay && g.month === todayMonth && g.year === todayYear
                  return (
                    <th key={`${g.year}-${g.month}-${g.day}`} style={{
                      width: DAY_W, minWidth: DAY_W,
                      borderBottom: '1px solid var(--cal-border)',
                      textAlign: 'center', fontSize: 12, fontWeight: 600, padding: '8px 0',
                      background: isToday ? '#2563eb' : 'var(--cal-header-bg)',
                      color:      isToday ? '#fff'    : 'var(--cal-text-muted)',
                    }}>
                      {g.day}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {odalar.map((oda, ri) => (
                <tr key={oda.id} style={{ background: ri % 2 === 0 ? 'var(--cal-bg)' : 'var(--cal-bg-alt)' }}>
                  {/* Oda adı */}
                  <td style={{
                    width: ROOM_COL_W, minWidth: ROOM_COL_W, height: ROW_H,
                    position: 'sticky', left: 0, zIndex: 5,
                    background: 'inherit',
                    borderBottom: '1px solid var(--cal-border-soft)',
                    borderRight: '1px solid var(--cal-border)',
                    padding: '4px 8px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 13 }}>{TUR_EMOJI[oda.tur] ?? '🛏️'}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--cal-text-strong)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 80 }}>{oda.isim}</span>
                    </div>
                    {odaAktif(oda)
                      ? <div style={{ fontSize: 11, color: 'var(--cal-text-faint)', marginTop: 1 }}>{oda.kisiSayisi} kişi</div>
                      : <div style={{ fontSize: 11, color: '#dc2626', fontWeight: 600, marginTop: 1 }}>🔒 Pasif</div>}
                  </td>

                  {/* Gün hücreleri */}
                  {windowDays.map((g, gi) => {
                    const cell = getCellInfo(oda.id, gi)
                    const checkoutRez = getCheckoutRez(oda.id, gi)
                    const isToday = g.day === todayDay && g.month === todayMonth && g.year === todayYear
                    const gunMs = localDateMs(g.year, g.month, g.day)
                    const airbnbBlok = !cell ? airbnbGunu(oda, gunMs) : undefined
                    const airbnbBaslangic = !!airbnbBlok && (dayStartMs(airbnbBlok.baslangicMs) === gunMs || gi === 0)
                    const gunKapali = !cell && !airbnbBlok && odaKapaliMi(oda, gunMs)
                    // Aynı gün içinde biri çıkış yaparken başka biri giriş yapıyorsa hücre ikiye bölünür
                    const sameDayCikisRez = cell && cell.isEntry && checkoutRez && checkoutRez.id !== cell.rez.id ? checkoutRez : undefined
                    const entrySk = sameDayCikisRez ? CIKIS_SK : SLASH
                    const clip = cell?.isEntry ? getEntryClip(entrySk) : undefined

                    // Orta/çıkış hücreler sola 1px taşar → sınır çizgisi rengi kapanır
                    const barLeft = cell && !cell.isEntry ? -1 : 0

                    return (
                      <td
                        key={`${g.year}-${g.month}-${g.day}`}
                        onClick={() => {
                          if (dragMovedRef.current) return
                          if (cell) { setSelected(cell.rez); return }
                          if (airbnbBlok) { alert(`Airbnb rezervasyonu: ${kisaTarih(airbnbBlok.baslangicMs)} – ${kisaTarih(airbnbBlok.bitisMs)}`); return }
                          if (gunKapali) { alert(odaDurumEtiketi(oda) ?? 'Oda bu tarihte kapalı.'); return }
                          onAddReservation({ odaId: oda.id, girisTarihi: ymd(g.year, g.month, g.day), cikisTarihi: addDaysStr(g.year, g.month, g.day, 1) })
                        }}
                        title={cell ? undefined : airbnbBlok ? 'Airbnb rezervasyonu' : gunKapali ? (odaDurumEtiketi(oda) ?? 'Kapalı') : checkoutRez ? 'Bugün çıkış var — buradan yeni rezervasyon başlatabilirsiniz' : 'Rezervasyon eklemek için tıklayın'}
                        style={{
                          width: DAY_W, minWidth: DAY_W, height: ROW_H,
                          position: 'relative',
                          overflow: 'visible',
                          cursor: gunKapali ? 'not-allowed' : 'pointer',
                          borderBottom: '1px solid var(--cal-border-soft)',
                          // Renkli bir barın olduğu hücrede sol kenarlık kasten yok — aksi halde bitişik
                          // günler arasında ince bir çizgi kalıp rengi bölünmüş gibi gösteriyordu.
                          borderLeft: (cell || checkoutRez || (airbnbBlok && !airbnbBaslangic))
                            ? 'none'
                            : isToday
                              ? '2px solid #93c5fd'
                              : '1px solid var(--cal-border-soft)',
                        }}
                      >
                        {gunKapali && (
                          <div style={{ position: 'absolute', top: 3, bottom: 3, left: 0, right: 0, background: KAPALI_TARAMA, zIndex: 0 }} />
                        )}
                        {airbnbBlok && (
                          <div style={{
                            position: 'absolute', top: 3, bottom: 3, left: airbnbBaslangic ? 0 : -1, right: 0,
                            backgroundColor: AIRBNB_RENK, zIndex: 0, display: 'flex', alignItems: 'center',
                          }}>
                            {airbnbBaslangic && (
                              <span style={{ color: '#fff', fontSize: 11, fontWeight: 700, paddingLeft: 6, whiteSpace: 'nowrap', pointerEvents: 'none', zIndex: 3, textShadow: '0 1px 2px rgba(0,0,0,0.35)' }}>
                                Airbnb
                              </span>
                            )}
                          </div>
                        )}
                        {cell ? (
                          <>
                            {/* Aynı gün çıkış yapan misafirin rengi — sol üst köşede, giriş barının altında kalır */}
                            {sameDayCikisRez && (
                              <div style={{
                                position: 'absolute',
                                top: 3, bottom: 3,
                                left: 0, right: 0,
                                backgroundColor: DURUM_COLOR[sameDayCikisRez.durum] ?? '#94a3b8',
                                clipPath: getCikisClip(CIKIS_SK),
                                zIndex: 1,
                              }} />
                            )}
                            {/* Renkli bar — tam satır yüksekliği, küçük dikey boşluk */}
                            <div style={{
                              position: 'absolute',
                              top: 3, bottom: 3,
                              left: barLeft, right: 0,
                              backgroundColor: cell.color,
                              clipPath: clip,
                              zIndex: 2,
                            }} />
                            {/* Misafir adı */}
                            {cell.showName && cell.nameWidth > 20 && (
                              <div style={{
                                position: 'absolute',
                                top: '50%',
                                left: cell.isEntry ? DAY_W / 2 + 6 : 8,
                                transform: 'translateY(-50%)',
                                maxWidth: cell.nameWidth,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                color: '#fff',
                                fontSize: 13,
                                fontWeight: 700,
                                letterSpacing: '0.01em',
                                textShadow: '0 1px 3px rgba(0,0,0,0.5)',
                                pointerEvents: 'none',
                                zIndex: 3,
                              }}>
                                {cell.rez.musteriAdi} {cell.rez.musteriSoyadi}
                              </div>
                            )}
                          </>
                        ) : checkoutRez ? (
                          // Sadece çıkış var, kimse aynı gün girmiyor — girişteki "/" çentiğin aynısı, ayna simetrik
                          // ("\"), böylece bar başlangıçtaki gibi büyük ölçüde yatay kalır; sağ altta boş kalan
                          // köşeden tıklayınca bu günden başlayan yeni rezervasyon açılabiliyor
                          <div style={{
                            position: 'absolute',
                            top: 3, bottom: 3,
                            left: -1, right: 0,
                            backgroundColor: DURUM_COLOR[checkoutRez.durum] ?? '#94a3b8',
                            clipPath: getCikisClip(SLASH),
                            zIndex: 1,
                          }} />
                        ) : null}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

          {/* Renk açıklaması — takvim kaydırmasından bağımsız, her zaman görünür */}
          <div style={{ display: 'flex', gap: 16, padding: '10px 16px', borderTop: '1px solid var(--cal-border-soft)', background: 'var(--cal-bg)', flexWrap: 'wrap', flexShrink: 0 }}>
            {[...Object.entries(DURUM_COLOR), ...(odalar.some(o => o.airbnbDolular?.length) ? [['Airbnb', AIRBNB_RENK]] : [])].map(([label, color]) => (
              <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--cal-text-muted)' }}>
                <span style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: color, display: 'inline-block' }} />
                {label}
              </span>
            ))}
          </div>
        </>
      )}

      {/* Detay modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg text-gray-900 dark:text-gray-100">{selected.musteriAdi} {selected.musteriSoyadi}</h3>
              <button onClick={() => setSelected(null)} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 text-xl">✕</button>
            </div>
            <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
              <p>📅 <b>Giriş:</b>  {new Date(selected.girisTarihiMs).toLocaleDateString('tr-TR')}</p>
              <p>📅 <b>Çıkış:</b>  {new Date(selected.cikisTarihiMs).toLocaleDateString('tr-TR')}</p>
              <p>👥 <b>Kişi:</b>   {selected.yetiskinSayisi} yetişkin{selected.cocukSayisi > 0 ? `, ${selected.cocukSayisi} çocuk` : ''}</p>
              <p>📞 <b>Tel:</b>    {selected.telefonNo || '—'}</p>
              <p>💰 <b>Toplam:</b> ₺{selected.toplamUcret.toLocaleString('tr-TR')}</p>
              <p>💳 <b>Kapora:</b> ₺{selected.kaporaTutari.toLocaleString('tr-TR')}</p>
              <div className="mt-3">
                <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700, color: '#fff', backgroundColor: DURUM_COLOR[selected.durum] ?? '#94a3b8' }}>
                  {selected.durum}
                </span>
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button
                onClick={() => { const r = selected; setSelected(null); onEditReservation(r) }}
                className="flex-1 gradient-bg text-white font-semibold py-2.5 rounded-xl text-sm hover:opacity-90"
              >
                ✏️ Düzenle
              </button>
              <button
                onClick={() => { const r = selected; setSelected(null); onKayitFormu(r) }}
                className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-semibold py-2.5 rounded-xl text-sm hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                {kayitlar.some(k => k.rezervasyonId === selected.id) ? '📝 Kayıt Formunu Düzenle' : '📋 Kayıt Formu Oluştur'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
