import { useState } from 'react'
import { collection, updateDoc, doc, writeBatch } from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { Oda, Rezervasyon, MenuSection } from '../types'
import type { PlanData } from '../hooks/useFirestoreData'
import { canAddRezervasyon, rezervasyonHakkiBittiMesaji, EMPTY_FORM, sanitizePriceInput, parsePrice, fmtPriceStr, gunSayisiFromDates, localDayStart, msToDateInput, dateInputToMs } from '../lib/rezervasyon'
import type { RezervasyonFormValues } from '../lib/rezervasyon'
import { odaAktif, rezervasyonEngeli, kisaTarih } from '../lib/oda'
import { airbnbCakismasi } from '../lib/airbnb'
import { telefonAnahtari } from '../lib/metin'

const DURUMLAR = ['Ödeme Yapıldı', 'Kapora Alındı', 'Beklemede']

// ---- WhatsApp bilgilendirme mesajları (mobil uygulamayla aynı şablonlar) ----

function trDate(ms: number) {
  return new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
}
function geceSayisi(giris: number, cikis: number) {
  return Math.max(1, Math.round((cikis - giris) / 86_400_000))
}
function misafirStr(yetiskin: number, cocuk: number) {
  return cocuk > 0 ? `${yetiskin} yetişkin, ${cocuk} çocuk` : `${yetiskin} yetişkin`
}
function money(v: number) {
  return v.toLocaleString('tr-TR', { maximumFractionDigits: 0 })
}

function buildOnKayitMessage(ad: string, odaIsim: string, giris: number, cikis: number, yetiskin: number, cocuk: number, toplam: number, bizName: string) {
  return `🏨 *${bizName} — Ön Kayıt Bildirimi*

Merhaba *${ad}*,

Talebiniz alındı! Ön kaydınız başarıyla oluşturuldu.

━━━━━━━━━━━━━━━━━━
🛏️ *Oda:* ${odaIsim}
📅 *Giriş:* ${trDate(giris)}
📅 *Çıkış:* ${trDate(cikis)}
🌙 *Konaklama:* ${geceSayisi(giris, cikis)} gece
👥 *Misafir:* ${misafirStr(yetiskin, cocuk)}
━━━━━━━━━━━━━━━━━━
💰 *Toplam Ücret:* ${money(toplam)} ₺
━━━━━━━━━━━━━━━━━━

⚠️ *Ön kaydınız 24 saat geçerlidir.*
Rezervasyonunuzu onaylatmak için kapora veya ödeme yapmanız gerekmektedir. Aksi takdirde ön kaydınız otomatik olarak iptal edilecektir.

Herhangi bir sorunuz için bizimle iletişime geçebilirsiniz.`
}

function buildOdemeYapildiMessage(ad: string, odaIsim: string, giris: number, cikis: number, yetiskin: number, cocuk: number, toplam: number, kapora: number, bizName: string) {
  const kaporaSatiri = kapora > 0 ? `\n💳 *Kapora:* ${money(kapora)} ₺` : ''
  return `🏨 *${bizName} — Ödeme Onayı*

Merhaba *${ad}*,

Ödemeniz alındı. Rezervasyonunuz onaylanmıştır. ✅

━━━━━━━━━━━━━━━━━━
🛏️ *Oda:* ${odaIsim}
📅 *Giriş:* ${trDate(giris)}
📅 *Çıkış:* ${trDate(cikis)}
🌙 *Konaklama:* ${geceSayisi(giris, cikis)} gece
👥 *Misafir:* ${misafirStr(yetiskin, cocuk)}
━━━━━━━━━━━━━━━━━━
💰 *Toplam Ücret:* ${money(toplam)} ₺${kaporaSatiri}
✅ *Durum:* Ödeme Yapıldı
━━━━━━━━━━━━━━━━━━

📋 *T.C. Kimlik Bilgisi Talebi*
Yasal yükümlülüklerimiz gereğince, konaklama sırasında kalacak tüm misafirlerin T.C. kimlik numaralarını iletmenizi rica ederiz:
• Kendi T.C. kimlik numaranız
• Yanınızda kalacak diğer misafirlerin T.C. kimlik numaraları

Herhangi bir sorunuz için bizimle iletişime geçebilirsiniz.`
}

function buildReservationMessage(ad: string, odaIsim: string, giris: number, cikis: number, yetiskin: number, cocuk: number, durum: string, toplam: number, kapora: number, bizName: string) {
  const kaporaSatiri = kapora > 0 ? `\n💳 *Kapora:* ${money(kapora)} ₺` : ''
  const durumEmoji = durum === 'Kapora Alındı' ? '🟡' : '🕐'
  const tcTalebi = durum === 'Kapora Alındı'
    ? `\n\n📋 *T.C. Kimlik Bilgisi Talebi*\nYasal yükümlülüklerimiz gereğince, konaklama sırasında kalacak tüm misafirlerin T.C. kimlik numaralarını iletmenizi rica ederiz:\n• Kendi T.C. kimlik numaranız\n• Yanınızda kalacak diğer misafirlerin T.C. kimlik numaraları`
    : ''
  return `🏨 *${bizName} — Rezervasyon Onayı*

Merhaba *${ad}*,

Rezervasyonunuz başarıyla oluşturuldu. Detaylarınız aşağıda yer almaktadır:

━━━━━━━━━━━━━━━━━━
🛏️ *Oda:* ${odaIsim}
📅 *Giriş:* ${trDate(giris)}
📅 *Çıkış:* ${trDate(cikis)}
🌙 *Konaklama:* ${geceSayisi(giris, cikis)} gece
👥 *Misafir:* ${misafirStr(yetiskin, cocuk)}
━━━━━━━━━━━━━━━━━━
💰 *Toplam Ücret:* ${money(toplam)} ₺${kaporaSatiri}
${durumEmoji} *Durum:* ${durum}
━━━━━━━━━━━━━━━━━━${tcTalebi}

Herhangi bir sorunuz için bizimle iletişime geçebilirsiniz. Keyifli tatiller dileriz! 🌟`
}

// win: save() içinde tıklama anında window.open('', '_blank') ile önceden açılmış sekme —
// await sonrasında window.open çağırmak popup engelleyiciye takılabiliyor, bu yüzden
// sekmeyi kullanıcı tıklaması sırasında senkron açıp adresini sonradan dolduruyoruz.
function dispatchWhatsApp(win: Window | null, phone: string, message: string) {
  let digits = phone.replace(/\D/g, '')
  if (digits.startsWith('90')) {
    // olduğu gibi kalsın
  } else if (digits.startsWith('0')) {
    digits = '9' + digits
  } else {
    digits = '90' + digits
  }
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
  if (win) win.location.href = url
  else window.open(url, '_blank')
}

function ertesiGun(s: string) {
  const ms = dateInputToMs(s)
  if (!ms) return ''
  const d = new Date(ms)
  d.setDate(d.getDate() + 1)
  return msToDateInput(d.getTime())
}

interface Props {
  odalar: Oda[]
  rezervasyonlar: Rezervasyon[]
  uid: string
  planData: PlanData
  bizName: string
  editing: Rezervasyon | null
  initialOverrides?: Partial<RezervasyonFormValues>
  onClose: () => void
  onNavigate: (s: MenuSection) => void
}

export default function RezervasyonFormModal({ odalar, rezervasyonlar, uid, planData, bizName, editing, initialOverrides, onClose, onNavigate }: Props) {
  const [form, setForm] = useState<RezervasyonFormValues>(() => {
    if (editing) {
      return {
        odaId: editing.odaId, musteriAdi: `${editing.musteriAdi} ${editing.musteriSoyadi}`.trim(), musteriSoyadi: '',
        telefonNo: editing.telefonNo, email: editing.email, tcKimlikNo: editing.tcKimlikNo,
        durum: editing.durum, girisTarihi: msToDateInput(editing.girisTarihiMs), cikisTarihi: msToDateInput(editing.cikisTarihiMs),
        yetiskinSayisi: editing.yetiskinSayisi, cocukSayisi: editing.cocukSayisi,
        toplamUcret: fmtPriceStr(editing.toplamUcret), kaporaTutari: fmtPriceStr(editing.kaporaTutari), gunlukUcret: fmtPriceStr(editing.gunlukUcret),
        aracPlakasi: editing.aracPlakasi ?? '', notlar: editing.notlar ?? '',
      }
    }
    return { ...EMPTY_FORM, odaId: (odalar.find(odaAktif) ?? odalar[0])?.id ?? '', ...initialOverrides }
  })
  const [saving, setSaving] = useState(false)
  const [sendWhatsapp, setSendWhatsapp] = useState(false)
  const [musteriAdSoyadError, setMusteriAdSoyadError] = useState(false)
  const [phoneError, setPhoneError] = useState(false)
  const [showNameSuggestions, setShowNameSuggestions] = useState(false)
  // true: günlük ücret girilince toplam hesaplanır; false: toplam girilince günlük hesaplanır
  const [priceFromGunluk, setPriceFromGunluk] = useState(() => !editing || editing.gunlukUcret > 0)

  const gunSayisi = gunSayisiFromDates(form.girisTarihi, form.cikisTarihi)

  function onGirisTarihiChange(value: string) {
    setForm(f => {
      // Mobildeki gibi: çıkış girişten sonra değilse otomatik olarak ertesi güne kaydırılır
      const girisMs = dateInputToMs(value)
      const cikisTarihi = girisMs && dateInputToMs(f.cikisTarihi) <= girisMs ? ertesiGun(value) : f.cikisTarihi
      const days = gunSayisiFromDates(value, cikisTarihi)
      if (priceFromGunluk) {
        const g = parsePrice(f.gunlukUcret)
        return { ...f, girisTarihi: value, cikisTarihi, toplamUcret: g > 0 ? fmtPriceStr(g * days) : f.toplamUcret }
      }
      const t = parsePrice(f.toplamUcret)
      return { ...f, girisTarihi: value, cikisTarihi, gunlukUcret: t > 0 ? fmtPriceStr(t / days) : f.gunlukUcret }
    })
  }
  function onCikisTarihiChange(value: string) {
    setForm(f => {
      const days = gunSayisiFromDates(f.girisTarihi, value)
      if (priceFromGunluk) {
        const g = parsePrice(f.gunlukUcret)
        return { ...f, cikisTarihi: value, toplamUcret: g > 0 ? fmtPriceStr(g * days) : f.toplamUcret }
      }
      const t = parsePrice(f.toplamUcret)
      return { ...f, cikisTarihi: value, gunlukUcret: t > 0 ? fmtPriceStr(t / days) : f.gunlukUcret }
    })
  }
  function onGunlukUcretChange(value: string) {
    const v = sanitizePriceInput(value)
    setPriceFromGunluk(true)
    setForm(f => {
      const g = parsePrice(v)
      return { ...f, gunlukUcret: v, toplamUcret: g > 0 ? fmtPriceStr(g * gunSayisi) : (v === '' ? '' : f.toplamUcret) }
    })
  }
  function onToplamUcretChange(value: string) {
    const v = sanitizePriceInput(value)
    setPriceFromGunluk(false)
    setForm(f => {
      const t = parsePrice(v)
      return { ...f, toplamUcret: v, gunlukUcret: t > 0 && gunSayisi > 0 ? fmtPriceStr(t / gunSayisi) : (v === '' ? '' : f.gunlukUcret) }
    })
  }

  // Ad Soyad yazarken önceki müşterilerden ismi aynı harflerle başlayanları öner
  const gecmisMusteriler = (() => {
    const seen = new Map<string, Rezervasyon>()
    for (const r of [...rezervasyonlar].sort((a, b) => b.girisTarihiMs - a.girisTarihiMs)) {
      const adSoyad = `${r.musteriAdi.trim()} ${r.musteriSoyadi.trim()}`.trim()
      if (!adSoyad) continue
      const key = adSoyad.toLocaleLowerCase('tr-TR')
      if (!seen.has(key)) seen.set(key, r)
    }
    return Array.from(seen.entries()).map(([, r]) => r)
  })()
  const nameQuery = form.musteriAdi.trim().toLocaleLowerCase('tr-TR')
  const nameSuggestions = nameQuery.length > 0
    ? gecmisMusteriler.filter(r => `${r.musteriAdi} ${r.musteriSoyadi}`.trim().toLocaleLowerCase('tr-TR').startsWith(nameQuery)
        && `${r.musteriAdi} ${r.musteriSoyadi}`.trim().toLocaleLowerCase('tr-TR') !== nameQuery).slice(0, 5)
    : []

  function selectMusteriSuggestion(r: Rezervasyon) {
    setForm(f => ({
      ...f,
      musteriAdi: `${r.musteriAdi} ${r.musteriSoyadi}`.trim(),
      telefonNo: r.telefonNo, email: r.email, tcKimlikNo: r.tcKimlikNo,
    }))
    setMusteriAdSoyadError(false)
    setShowNameSuggestions(false)
  }

  function hasDateConflict(odaId: string, girisMs: number, cikisMs: number, excludeId: string) {
    if (!odaId || !girisMs || !cikisMs) return false
    return rezervasyonlar.some(r =>
      r.odaId === odaId && r.id !== excludeId &&
      girisMs < localDayStart(r.cikisTarihiMs) && cikisMs > localDayStart(r.girisTarihiMs)
    )
  }

  const dateConflict = hasDateConflict(
    form.odaId, dateInputToMs(form.girisTarihi), dateInputToMs(form.cikisTarihi),
    editing?.id ?? ''
  )
  const tarihSirasiHatali = !!form.girisTarihi && !!form.cikisTarihi
    && dateInputToMs(form.cikisTarihi) <= dateInputToMs(form.girisTarihi)
  const [saveError, setSaveError] = useState('')

  // Kapalı oda kontrolü: mevcut rezervasyonun sadece durumu/fiyatı değişiyorsa engellenmez
  const seciliOda = odalar.find(o => o.id === form.odaId)
  const odaVeyaTarihDegisti = !editing
    || form.odaId !== editing.odaId
    || dateInputToMs(form.girisTarihi) !== localDayStart(editing.girisTarihiMs)
    || dateInputToMs(form.cikisTarihi) !== localDayStart(editing.cikisTarihiMs)
  const airbnbCakisan = seciliOda && odaVeyaTarihDegisti
    ? airbnbCakismasi(seciliOda, dateInputToMs(form.girisTarihi), dateInputToMs(form.cikisTarihi))
    : undefined
  const kapaliOdaUyari = seciliOda && odaVeyaTarihDegisti
    ? rezervasyonEngeli(seciliOda, dateInputToMs(form.girisTarihi), dateInputToMs(form.cikisTarihi))
      ?? (airbnbCakisan ? `Bu tarihlerde Airbnb rezervasyonu var: ${kisaTarih(airbnbCakisan.baslangicMs)} – ${kisaTarih(airbnbCakisan.bitisMs)}` : null)
    : null

  // Telefon numarasıyla daha önce kaydedilmiş bir müşteri varsa bilgilerini otomatik doldur (yalnızca yeni kayıtta)
  function onTelefonChange(value: string) {
    setForm(f => ({ ...f, telefonNo: value }))
    setPhoneError(false)
    if (editing) return
    const anahtar = telefonAnahtari(value)
    if (anahtar.length < 7) return
    const match = rezervasyonlar
      .filter(r => telefonAnahtari(r.telefonNo) === anahtar && r.musteriAdi.trim())
      .sort((a, b) => b.girisTarihiMs - a.girisTarihiMs)[0]
    if (match) {
      setForm(f => ({
        ...f,
        musteriAdi: `${match.musteriAdi} ${match.musteriSoyadi}`.trim(),
        email: match.email, tcKimlikNo: match.tcKimlikNo,
      }))
    }
  }

  async function save() {
    const adOk = form.musteriAdi.trim().length > 0
    const telOk = form.telefonNo.trim().length >= 5
    setMusteriAdSoyadError(!adOk)
    setPhoneError(!telOk)
    if (!adOk || !telOk || !form.girisTarihi || !form.cikisTarihi || tarihSirasiHatali || dateConflict || kapaliOdaUyari) return
    if (!editing && !canAddRezervasyon(planData)) {
      alert(rezervasyonHakkiBittiMesaji(planData))
      onNavigate('premium')
      return
    }

    // Popup engelleyiciye takılmamak için sekmeyi tıklama anında (await'ten önce) senkron açıyoruz
    const phone = form.telefonNo.trim()
    const waWin = sendWhatsapp && phone ? window.open('', '_blank') : null

    setSaving(true)
    setSaveError('')
    const toplamUcret = parsePrice(form.toplamUcret)
    const kaporaTutari = parsePrice(form.kaporaTutari)
    const gunlukUcret = parsePrice(form.gunlukUcret)
    const adSoyadParcalari = form.musteriAdi.trim().split(/\s+/)
    const musteriSoyadi = adSoyadParcalari.length > 1 ? adSoyadParcalari.pop()! : ''
    const musteriAdi = adSoyadParcalari.join(' ')
    const data = {
      odaId: form.odaId, musteriAdi, musteriSoyadi,
      telefonNo: phone, email: form.email.trim(), tcKimlikNo: form.tcKimlikNo.trim(),
      durum: form.durum, girisTarihiMs: dateInputToMs(form.girisTarihi), cikisTarihiMs: dateInputToMs(form.cikisTarihi),
      yetiskinSayisi: form.yetiskinSayisi, cocukSayisi: form.cocukSayisi,
      toplamUcret, kaporaTutari, gunlukUcret,
      aracPlakasi: form.aracPlakasi.trim(), notlar: form.notlar.trim(),
      userId: uid, onKayitSuresiMs: 0,
    }
    try {
      const odaIsim = odalar.find(o => o.id === form.odaId)?.isim ?? '—'
      const prevDurum = editing?.durum ?? ''

      if (editing) {
        await updateDoc(doc(db, 'users', uid, 'rezervasyonlar', editing.id), data)
      } else {
        // Rezervasyon ve kullanılan hak sayacı birlikte yazılır; silinen rezervasyon hakkı geri vermez
        const batch = writeBatch(db)
        batch.set(doc(collection(db, 'users', uid, 'rezervasyonlar')), data)
        batch.update(doc(db, 'users', uid), { kullanilanRezervasyon: planData.kullanilan + 1 })
        await batch.commit()
      }

      if (waWin) {
        const ad = form.musteriAdi.trim()
        let msg: string | null = null
        if (editing) {
          if (form.durum === 'Ödeme Yapıldı' && prevDurum !== 'Ödeme Yapıldı') {
            msg = buildOdemeYapildiMessage(ad, odaIsim, data.girisTarihiMs, data.cikisTarihiMs, form.yetiskinSayisi, form.cocukSayisi, toplamUcret, kaporaTutari, bizName)
          } else if (prevDurum === 'Beklemede' && form.durum === 'Kapora Alındı') {
            msg = buildReservationMessage(ad, odaIsim, data.girisTarihiMs, data.cikisTarihiMs, form.yetiskinSayisi, form.cocukSayisi, form.durum, toplamUcret, kaporaTutari, bizName)
          }
        } else {
          if (form.durum === 'Beklemede') msg = buildOnKayitMessage(ad, odaIsim, data.girisTarihiMs, data.cikisTarihiMs, form.yetiskinSayisi, form.cocukSayisi, toplamUcret, bizName)
          else if (form.durum === 'Ödeme Yapıldı') msg = buildOdemeYapildiMessage(ad, odaIsim, data.girisTarihiMs, data.cikisTarihiMs, form.yetiskinSayisi, form.cocukSayisi, toplamUcret, kaporaTutari, bizName)
          else msg = buildReservationMessage(ad, odaIsim, data.girisTarihiMs, data.cikisTarihiMs, form.yetiskinSayisi, form.cocukSayisi, form.durum, toplamUcret, kaporaTutari, bizName)
        }
        if (msg) dispatchWhatsApp(waWin, phone, msg)
        else waWin.close()
      }

      onClose()
    } catch {
      waWin?.close()
      setSaveError('Rezervasyon kaydedilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.')
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-lg text-gray-900 dark:text-gray-100">{editing ? 'Rezervasyonu Düzenle' : 'Yeni Rezervasyon'}</h3>
          <button onClick={onClose} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Oda</label>
            <select value={form.odaId} onChange={e => setForm(f => ({ ...f, odaId: e.target.value }))}
              className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {odalar.map(o => <option key={o.id} value={o.id}>{o.isim}{odaAktif(o) ? '' : ' — Pasif'}</option>)}
            </select>
          </div>
          <div className="relative">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Müşteri Ad Soyad</label>
            <input value={form.musteriAdi}
              onChange={e => { setForm(f => ({ ...f, musteriAdi: e.target.value })); setMusteriAdSoyadError(false); setShowNameSuggestions(true) }}
              onFocus={() => setShowNameSuggestions(true)}
              onBlur={() => setTimeout(() => setShowNameSuggestions(false), 150)}
              placeholder="Ad Soyad" autoComplete="off"
              className={`w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${musteriAdSoyadError ? 'border-red-400' : 'border-gray-200 dark:border-gray-600'}`} />
            {showNameSuggestions && nameSuggestions.length > 0 && (
              <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl shadow-lg overflow-hidden">
                {nameSuggestions.map(r => (
                  <button key={r.id} type="button" onMouseDown={() => selectMusteriSuggestion(r)}
                    className="w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 dark:hover:bg-blue-950 flex items-center justify-between gap-2">
                    <span className="font-medium text-gray-800 dark:text-gray-100">{r.musteriAdi} {r.musteriSoyadi}</span>
                    {r.telefonNo && <span className="text-xs text-gray-400 dark:text-gray-500 flex-shrink-0">{r.telefonNo}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Giriş Tarihi</label>
              <input type="date" value={form.girisTarihi} onChange={e => onGirisTarihiChange(e.target.value)}
                className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Çıkış Tarihi</label>
              <input type="date" value={form.cikisTarihi} onChange={e => onCikisTarihiChange(e.target.value)}
                className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500 -mt-2">🌙 {gunSayisi} gece konaklama</p>
          {kapaliOdaUyari && (
            <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-xl px-4 py-2.5 text-red-600 dark:text-red-400 text-sm">
              🔒 {kapaliOdaUyari}
            </div>
          )}
          {tarihSirasiHatali && (
            <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-xl px-4 py-2.5 text-red-600 dark:text-red-400 text-sm">
              ⚠️ Çıkış tarihi giriş tarihinden sonra olmalı.
            </div>
          )}
          {dateConflict && (
            <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-xl px-4 py-2.5 text-red-600 dark:text-red-400 text-sm">
              ⚠️ Bu oda seçilen tarih aralığında dolu. Farklı bir oda veya tarih seçin.
            </div>
          )}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Yetişkin</label>
              <input type="number" min={1} value={form.yetiskinSayisi} onChange={e => setForm(f => ({ ...f, yetiskinSayisi: +e.target.value }))}
                className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Çocuk</label>
              <input type="number" min={0} value={form.cocukSayisi} onChange={e => setForm(f => ({ ...f, cocukSayisi: +e.target.value }))}
                className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Durum</label>
              <select value={form.durum} onChange={e => setForm(f => ({ ...f, durum: e.target.value }))}
                className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-2 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                {DURUMLAR.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Günlük ₺</label>
              <input type="text" inputMode="decimal" value={form.gunlukUcret} onChange={e => onGunlukUcretChange(e.target.value)}
                placeholder="0" className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Kapora ₺</label>
              <input type="text" inputMode="decimal" value={form.kaporaTutari} onChange={e => setForm(f => ({ ...f, kaporaTutari: sanitizePriceInput(e.target.value) }))}
                placeholder="0" className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Toplam ₺</label>
              <input type="text" inputMode="decimal" value={form.toplamUcret} onChange={e => onToplamUcretChange(e.target.value)}
                placeholder="0" className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Telefon</label>
              <input value={form.telefonNo} onChange={e => onTelefonChange(e.target.value)}
                placeholder="05xx xxx xx xx" className={`w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${phoneError ? 'border-red-400' : 'border-gray-200 dark:border-gray-600'}`} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">T.C./Pasaport No</label>
              <input value={form.tcKimlikNo} onChange={e => setForm(f => ({ ...f, tcKimlikNo: e.target.value }))}
                placeholder="T.C. Kimlik No" className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">E-posta</label>
              <input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="ornek@email.com" className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Araç Plakası</label>
              <input value={form.aracPlakasi} onChange={e => setForm(f => ({ ...f, aracPlakasi: e.target.value }))}
                placeholder="34 ABC 123" className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Not</label>
            <textarea value={form.notlar} onChange={e => setForm(f => ({ ...f, notlar: e.target.value }))}
              placeholder="Müşteri hakkında not ekleyin..." rows={3}
              className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <label className="flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-300 select-none cursor-pointer">
            <input type="checkbox" checked={sendWhatsapp} onChange={e => setSendWhatsapp(e.target.checked)}
              className="w-4 h-4 rounded accent-green-600" />
            <span>💬 Kaydettikten sonra WhatsApp'tan bilgilendirme mesajı gönder</span>
          </label>
        </div>
        {saveError && (
          <div className="mt-4 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-xl px-4 py-2.5 text-red-600 dark:text-red-400 text-sm">
            {saveError}
          </div>
        )}
        <div className="flex gap-3 mt-6">
          <button onClick={onClose}
            className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 font-semibold py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 text-sm">Vazgeç</button>
          <button onClick={save} disabled={saving || dateConflict || tarihSirasiHatali || !!kapaliOdaUyari}
            className="flex-1 gradient-bg text-white font-semibold py-3 rounded-xl hover:opacity-90 text-sm disabled:opacity-50">
            {saving ? 'Kaydediliyor...' : editing ? 'Güncelle' : 'Kaydet'}
          </button>
        </div>
      </div>
    </div>
  )
}
