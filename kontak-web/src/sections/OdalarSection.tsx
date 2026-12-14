import { useState } from 'react'
import { collection, addDoc, updateDoc, doc, setDoc, arrayUnion, writeBatch } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { kopyalayarakSil } from '../lib/silme'
import type { Oda, Rezervasyon, MenuSection } from '../types'
import type { PlanData } from '../hooks/useFirestoreData'
import { ODA_LIMIT, canAddOda, msToDateInput, dateInputToMs, localDayStart } from '../lib/rezervasyon'
import { odaAktif, odaDurumEtiketi, kapaliDonemVar } from '../lib/oda'

type DurumModu = 'acik' | 'donem' | 'pasif'

const TURLER = ['Oda','Daire','Stüdyo','Karavan','Villa','Apart']
const TUR_EMOJI: Record<string, string> = { Oda:'🛏️', Daire:'🏠', Stüdyo:'🏢', Karavan:'🚐', Villa:'🏡', Apart:'🏬' }

interface Props {
  odalar: Oda[]
  odaTurleri: string[]
  rezervasyonlar: Rezervasyon[]
  uid: string
  planData: PlanData
  onNavigate: (s: MenuSection) => void
}

const HATA_MESAJI = 'İşlem kaydedilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.'

const EMPTY: Omit<Oda, 'id' | 'userId' | 'order'> = { isim: '', tur: 'Oda', kisiSayisi: 2, yatakSayisi: 1 }

export default function OdalarSection({ odalar, odaTurleri, rezervasyonlar, uid, planData, onNavigate }: Props) {
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Oda | null>(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [customTur, setCustomTur] = useState(false)
  const [showTurForm, setShowTurForm] = useState(false)
  const [yeniTur, setYeniTur] = useState('')
  const [savingTur, setSavingTur] = useState(false)
  // Sürükleme sırasında geçici sıra; sürükleme yokken liste doğrudan Firestore'dan (odalar) gelir
  const [items, setItems] = useState<Oda[]>([])
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const liste = dragIndex !== null ? items : odalar
  const [bugun] = useState(() => localDayStart(Date.now()))

  const [durumOda, setDurumOda] = useState<Oda | null>(null)
  const [durumModu, setDurumModu] = useState<DurumModu>('acik')
  const [kapaliBas, setKapaliBas] = useState('')
  const [kapaliBit, setKapaliBit] = useState('')
  const [kapaliNeden, setKapaliNeden] = useState('')
  const [savingDurum, setSavingDurum] = useState(false)

  function openDurum(o: Oda) {
    const gelecekDonem = kapaliDonemVar(o) && localDayStart(o.kapaliBitisMs!) >= bugun
    setDurumModu(!odaAktif(o) ? 'pasif' : gelecekDonem ? 'donem' : 'acik')
    setKapaliBas(msToDateInput(kapaliDonemVar(o) ? o.kapaliBaslangicMs! : bugun))
    const varsayilanBitis = new Date(bugun); varsayilanBitis.setDate(varsayilanBitis.getDate() + 30)
    setKapaliBit(msToDateInput(kapaliDonemVar(o) ? o.kapaliBitisMs! : varsayilanBitis.getTime()))
    setKapaliNeden(o.kapaliNeden ?? '')
    setDurumOda(o)
  }

  const basMs = dateInputToMs(kapaliBas)
  const bitMs = dateInputToMs(kapaliBit)
  const durumBitisHatali = durumModu === 'donem' && (!basMs || !bitMs || bitMs < basMs)
  const durumCakisanSayisi = !durumOda ? 0 : rezervasyonlar.filter(r => {
    if (r.odaId !== durumOda.id) return false
    if (durumModu === 'donem') return localDayStart(r.girisTarihiMs) <= bitMs && localDayStart(r.cikisTarihiMs) > basMs
    if (durumModu === 'pasif') return localDayStart(r.cikisTarihiMs) > bugun
    return false
  }).length

  async function saveDurum() {
    if (!durumOda || durumBitisHatali) return
    setSavingDurum(true)
    const veri = durumModu === 'acik'
      ? { aktif: true, kapaliBaslangicMs: 0, kapaliBitisMs: 0, kapaliNeden: '' }
      : durumModu === 'donem'
        ? { aktif: true, kapaliBaslangicMs: basMs, kapaliBitisMs: bitMs, kapaliNeden: kapaliNeden.trim() }
        : { aktif: false, kapaliBaslangicMs: 0, kapaliBitisMs: 0, kapaliNeden: kapaliNeden.trim() }
    try {
      await updateDoc(doc(db, 'users', uid, 'odalar', durumOda.id), veri)
      setDurumOda(null)
    } catch {
      alert(HATA_MESAJI)
    } finally { setSavingDurum(false) }
  }

  const turSecenekleri = Array.from(new Set([...TURLER, ...odaTurleri, ...odalar.map(o => o.tur)]))

  function onRowDragStart(e: React.DragEvent, i: number) {
    setItems(odalar)
    setDragIndex(i)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(i))
  }

  function onRowDragOver(e: React.DragEvent, i: number) {
    e.preventDefault()
    if (dragIndex === null || dragIndex === i) return
    setItems(prev => {
      const next = [...prev]
      const [moved] = next.splice(dragIndex, 1)
      next.splice(i, 0, moved)
      return next
    })
    setDragIndex(i)
  }

  async function onRowDragEnd() {
    setDragIndex(null)
    const batch = writeBatch(db)
    items.forEach((oda, idx) => batch.update(doc(db, 'users', uid, 'odalar', oda.id), { order: idx }))
    try {
      await batch.commit()
    } catch {
      alert('Oda sıralaması kaydedilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.')
    }
  }

  async function saveTur() {
    const t = yeniTur.trim()
    if (!t) return
    setSavingTur(true)
    try {
      await setDoc(doc(db, 'users', uid), { odaTurleri: arrayUnion(t) }, { merge: true })
      setYeniTur('')
      setShowTurForm(false)
    } catch {
      alert(HATA_MESAJI)
    } finally { setSavingTur(false) }
  }

  function openAdd() {
    if (!canAddOda(planData, odalar.length)) {
      alert(`Planınızın oda limitine (${ODA_LIMIT[planData.plan] ?? 3}) ulaştınız. Daha fazla oda eklemek için planınızı yükseltin.`)
      onNavigate('premium')
      return
    }
    setForm(EMPTY); setEditing(null); setCustomTur(false); setShowForm(true)
  }
  function openEdit(o: Oda) {
    setForm({ isim: o.isim, tur: o.tur, kisiSayisi: o.kisiSayisi, yatakSayisi: o.yatakSayisi })
    setEditing(o)
    setCustomTur(!TURLER.includes(o.tur))
    setShowForm(true)
  }

  async function save() {
    if (!form.isim.trim() || !form.tur.trim()) return
    setSaving(true)
    try {
      if (editing) {
        await updateDoc(doc(db, 'users', uid, 'odalar', editing.id), { ...form })
      } else {
        await addDoc(collection(db, 'users', uid, 'odalar'), { ...form, userId: uid, order: Date.now() })
      }
      setShowForm(false)
    } catch {
      alert(HATA_MESAJI)
    } finally { setSaving(false) }
  }

  // Mobildeki deleteOda ile aynı: oda silinince ona bağlı rezervasyonlar da silinir.
  // Kayıt formları resmi belge olduğu için korunur.
  async function remove(oda: Oda) {
    const bagli = rezervasyonlar.filter(r => r.odaId === oda.id)
    const mesaj = bagli.length > 0
      ? `"${oda.isim}" odası ve bu odaya ait ${bagli.length} rezervasyon kalıcı olarak silinecek. Emin misiniz?`
      : `"${oda.isim}" odasını silmek istediğinizden emin misiniz?`
    if (!confirm(mesaj)) return
    // Her silme kendi kopyasıyla birlikte ayrı batch'te gider (kural başına doküman okuma sınırı var)
    try {
      for (let i = 0; i < bagli.length; i += 10) {
        await Promise.all(bagli.slice(i, i + 10).map(r => kopyalayarakSil(uid, 'rezervasyonlar', r.id)))
      }
      await kopyalayarakSil(uid, 'odalar', oda.id)
    } catch {
      alert('Oda silinemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.')
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <p className="text-gray-500 dark:text-gray-400 text-sm">{odalar.length} oda</p>
        <div className="flex gap-2">
          <button onClick={() => { setYeniTur(''); setShowTurForm(true) }}
            className="border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2">
            <span>+</span> Tür Ekle
          </button>
          <button onClick={openAdd}
            className="gradient-bg text-white px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 flex items-center gap-2">
            <span>+</span> Oda Ekle
          </button>
        </div>
      </div>

      {odalar.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-500">
          <div className="text-5xl mb-3">🛏️</div>
          <p className="font-medium">Henüz oda eklenmemiş</p>
          <p className="text-sm mt-1">Takvimi kullanmak için önce oda ekleyin</p>
        </div>
      ) : (
        <div className="space-y-3">
          {liste.map((oda, i) => (
            <div key={oda.id}
              draggable
              onDragStart={e => onRowDragStart(e, i)}
              onDragOver={e => onRowDragOver(e, i)}
              onDrop={e => e.preventDefault()}
              onDragEnd={onRowDragEnd}
              className={`bg-white dark:bg-gray-800 rounded-2xl border p-4 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow ${dragIndex === i ? 'opacity-50 border-blue-300 dark:border-blue-700' : 'border-gray-100 dark:border-gray-700'}`}>
              <span className="text-gray-300 hover:text-gray-400 dark:hover:text-gray-500 cursor-grab active:cursor-grabbing flex-shrink-0 select-none" title="Sürükleyip sırala">⠿</span>
              <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-2xl flex-shrink-0">
                {TUR_EMOJI[oda.tur] ?? '🛏️'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-gray-900 dark:text-gray-100 truncate">{oda.isim}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{oda.tur} · {oda.kisiSayisi} kişi · {oda.yatakSayisi} yatak</p>
                {odaDurumEtiketi(oda) && (
                  <p className="text-xs font-semibold text-red-600 dark:text-red-400 truncate mt-0.5">{odaDurumEtiketi(oda)}</p>
                )}
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={() => openDurum(oda)} title="Oda durumu (açık / kapalı)"
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${odaDurumEtiketi(oda)
                    ? 'bg-red-50 dark:bg-red-950 hover:bg-red-100 dark:hover:bg-red-900'
                    : 'bg-gray-100 dark:bg-gray-700 hover:bg-amber-100 dark:hover:bg-amber-900'}`}>
                  {odaDurumEtiketi(oda) ? '🔒' : '🔓'}
                </button>
                <button onClick={() => openEdit(oda)}
                  className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-blue-100 dark:hover:bg-blue-900 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  ✏️
                </button>
                <button onClick={() => remove(oda)}
                  className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-red-100 dark:hover:bg-red-900 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors">
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg text-gray-900 dark:text-gray-100">{editing ? 'Odayı Düzenle' : 'Yeni Oda'}</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Oda Adı</label>
                <input value={form.isim} onChange={e => setForm(f => ({ ...f, isim: e.target.value }))}
                  placeholder="Örn: Deniz Manzaralı Oda"
                  className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Tür</label>
                {customTur ? (
                  <div className="flex gap-2">
                    <input value={form.tur} onChange={e => setForm(f => ({ ...f, tur: e.target.value }))}
                      placeholder="Örn: Bungalov"
                      autoFocus
                      className="flex-1 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    <button type="button" onClick={() => { setCustomTur(false); setForm(f => ({ ...f, tur: turSecenekleri[0] ?? 'Oda' })) }}
                      className="px-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 text-sm hover:bg-gray-50 dark:hover:bg-gray-700">
                      Listeden Seç
                    </button>
                  </div>
                ) : (
                  <select value={form.tur} onChange={e => {
                    if (e.target.value === '__yeni__') { setCustomTur(true); setForm(f => ({ ...f, tur: '' })) }
                    else setForm(f => ({ ...f, tur: e.target.value }))
                  }}
                    className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    {turSecenekleri.map(t => <option key={t}>{t}</option>)}
                    <option value="__yeni__">+ Yeni tür ekle...</option>
                  </select>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Kişi Sayısı</label>
                  <input type="number" min={1} value={form.kisiSayisi} onChange={e => setForm(f => ({ ...f, kisiSayisi: +e.target.value }))}
                    className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Yatak Sayısı</label>
                  <input type="number" min={1} value={form.yatakSayisi} onChange={e => setForm(f => ({ ...f, yatakSayisi: +e.target.value }))}
                    className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowForm(false)}
                className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 font-semibold py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 text-sm">
                Vazgeç
              </button>
              <button onClick={save} disabled={saving || !form.isim.trim() || !form.tur.trim()}
                className="flex-1 gradient-bg text-white font-semibold py-3 rounded-xl hover:opacity-90 text-sm disabled:opacity-50">
                {saving ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Oda Durumu Modal */}
      {durumOda && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => !savingDurum && setDurumOda(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg text-gray-900 dark:text-gray-100">Oda Durumu — {durumOda.isim}</h3>
              <button onClick={() => setDurumOda(null)} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
            </div>
            <div className="space-y-2 mb-4">
              {([['acik', 'Açık'], ['donem', 'Belirli tarihlerde kapalı'], ['pasif', 'Süresiz kapalı (pasif)']] as const).map(([deger, etiket]) => (
                <label key={deger} className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer text-sm ${durumModu === deger
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950 text-blue-800 dark:text-blue-200 font-semibold'
                  : 'border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300'}`}>
                  <input type="radio" name="odaDurumu" checked={durumModu === deger} onChange={() => setDurumModu(deger)} className="accent-blue-600" />
                  {etiket}
                </label>
              ))}
            </div>
            {durumModu === 'donem' && (
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Başlangıç</label>
                  <input type="date" value={kapaliBas} onChange={e => setKapaliBas(e.target.value)}
                    className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Bitiş (dahil)</label>
                  <input type="date" value={kapaliBit} onChange={e => setKapaliBit(e.target.value)}
                    className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                {durumBitisHatali && <p className="col-span-2 text-sm text-red-600 dark:text-red-400">Bitiş tarihi başlangıçtan önce olamaz.</p>}
              </div>
            )}
            {durumModu !== 'acik' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Neden (ör. Tadilat)</label>
                  <input value={kapaliNeden} maxLength={40} onChange={e => setKapaliNeden(e.target.value)} placeholder="Tadilat"
                    className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                {durumCakisanSayisi > 0 && (
                  <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-2.5 text-amber-800 dark:text-amber-300 text-sm">
                    Bu dönemde {durumCakisanSayisi} rezervasyon var. Silinmeyecek, takvimde görünmeye devam edecek.
                  </div>
                )}
                <p className="text-xs text-gray-400 dark:text-gray-500">Kapalı odalar plan limitine sayılmaya devam eder.</p>
              </div>
            )}
            <div className="flex gap-3 mt-6">
              <button onClick={() => setDurumOda(null)} disabled={savingDurum}
                className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 font-semibold py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 text-sm">
                Vazgeç
              </button>
              <button onClick={saveDurum} disabled={savingDurum || durumBitisHatali}
                className="flex-1 gradient-bg text-white font-semibold py-3 rounded-xl hover:opacity-90 text-sm disabled:opacity-50">
                {savingDurum ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tür Ekle Modal */}
      {showTurForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowTurForm(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg text-gray-900 dark:text-gray-100">Yeni Oda Türü</h3>
              <button onClick={() => setShowTurForm(false)} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Tür Adı</label>
              <input value={yeniTur} onChange={e => setYeniTur(e.target.value)}
                placeholder="Örn: Bungalov"
                autoFocus
                onKeyDown={e => { if (e.key === 'Enter') saveTur() }}
                className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowTurForm(false)}
                className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 font-semibold py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 text-sm">
                Vazgeç
              </button>
              <button onClick={saveTur} disabled={savingTur || !yeniTur.trim()}
                className="flex-1 gradient-bg text-white font-semibold py-3 rounded-xl hover:opacity-90 text-sm disabled:opacity-50">
                {savingTur ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
