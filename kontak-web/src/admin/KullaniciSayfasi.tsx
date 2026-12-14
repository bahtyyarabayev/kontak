import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { AdminKullanici, KullaniciDetayVerisi, SilinenKayit, SilinenTur } from '../lib/admin'
import { eskiSistem, kalanHakMetni, kullaniciDetayYukle, kullanilan, silineniKaliciSil, paketSuresiDoldu, ucretsizeDusur } from '../lib/admin'
import { PLAN_ADI } from '../lib/plan'
import { buildKayitFormuHtml, openKayitFormuPrintWindow } from '../lib/kayitFormuHtml'
import type { Kayit, Oda, Rezervasyon } from '../types'
import { Kart, PlanRozeti } from './ortak'
import { para, tarih } from './bicim'
import PaketEkleDialog from './PaketEkleDialog'
import Sayfalama from './Sayfalama'
import { useSayfalama } from './sayfalamaHook'

interface Props { kullanicilar: AdminKullanici[]; listeYukleniyor: boolean; yenilemeNo: number; onDegisti: () => void }

type Sekme = 'ozet' | 'rezervasyonlar' | 'kayitlar' | 'odalar' | 'silinenler'

const zaman = (ms: number) => (ms > 0 ? new Date(ms).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) : '—')
const adSoyad = (r: Partial<Rezervasyon>) => `${r.musteriAdi ?? ''} ${r.musteriSoyadi ?? ''}`.trim() || '—'
const TUR_ADI: Record<SilinenTur, string> = { rezervasyon: 'Rezervasyon', kayit: 'Kayıt formu', oda: 'Oda' }

export default function KullaniciSayfasi({ kullanicilar, listeYukleniyor, yenilemeNo, onDegisti }: Props) {
  const { uid = '' } = useParams()
  const u = kullanicilar.find(k => k.uid === uid)
  const [detay, setDetay] = useState<KullaniciDetayVerisi | null>(null)
  const [hata, setHata] = useState('')
  const [sekme, setSekme] = useState<Sekme>('ozet')
  const [seciliRez, setSeciliRez] = useState<Rezervasyon | null>(null)

  useEffect(() => {
    let iptal = false
    kullaniciDetayYukle(uid)
      .then(d => { if (!iptal) setDetay(d) })
      .catch(() => { if (!iptal) setHata('Kullanıcı verileri yüklenemedi.') })
    return () => { iptal = true }
  }, [uid, yenilemeNo])

  if (!u) {
    return (
      <div className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">
        {listeYukleniyor ? 'Yükleniyor...' : <>Kullanıcı bulunamadı. <Link to="/admin" className="text-blue-600 dark:text-blue-400">Listeye dön</Link></>}
      </div>
    )
  }

  const odaAdi = (id: string) => detay?.odalar.find(o => o.id === id)?.isim
    ?? (detay?.silinenler.find(s => s.tur === 'oda' && s.orijinalId === id)?.veri.isim as string | undefined)
    ?? '—'

  // Kayıt formundaki TC/plaka gibi bilgiler rezervasyondan gelir; rezervasyon silinmişse silinenlerdeki kopyası kullanılır
  function rezervasyonBul(id: string): Partial<Rezervasyon> | undefined {
    return detay?.rezervasyonlar.find(r => r.id === id)
      ?? (detay?.silinenler.find(s => s.tur === 'rezervasyon' && s.orijinalId === id)?.veri as Partial<Rezervasyon> | undefined)
  }

  function kayitFormunuAc(k: Partial<Kayit>) {
    if (!detay) return
    const rez = rezervasyonBul(k.rezervasyonId ?? '')
    try {
      openKayitFormuPrintWindow(buildKayitFormuHtml({
        misafirAdSoyad: k.musteriAdSoyad ?? '',
        tcKimlikNo: rez?.tcKimlikNo ?? '',
        telefonNo: k.telefonNo ?? '',
        email: k.email ?? '',
        aracPlakasi: rez?.aracPlakasi,
        odaIsim: k.odaIsim ?? '',
        girisTarihiMs: k.girisTarihiMs ?? 0,
        cikisTarihiMs: k.cikisTarihiMs ?? 0,
        yetiskinSayisi: rez?.yetiskinSayisi,
        cocukSayisi: rez?.cocukSayisi,
        notlar: rez?.notlar,
        beraberindekiler: k.beraberindekiler ?? [],
        konaklamaKurallari: detay.konaklamaKurallari,
        bizName: detay.bizName,
        bizAddress: detay.bizAddress,
        signatureBase64: k.signatureBase64 ?? '',
        formTarihiMs: k.olusturmaZamaniMs || Date.now(),
      }))
    } catch (err) {
      console.error(err)
      alert('Kayıt formu oluşturulurken bir hata oluştu.')
    }
  }

  async function kaliciSil(s: SilinenKayit) {
    if (!confirm('Bu kayıt kalıcı olarak silinecek ve geri getirilemez. Emin misiniz?')) return
    try {
      await silineniKaliciSil(uid, s)
      setDetay(d => d && { ...d, silinenler: d.silinenler.filter(x => x.id !== s.id) })
    } catch {
      alert('Silinemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.')
    }
  }

  const sekmeler: { key: Sekme; label: string; sayi?: number }[] = [
    { key: 'ozet', label: 'Özet' },
    { key: 'rezervasyonlar', label: 'Rezervasyonlar', sayi: detay?.rezervasyonlar.length },
    { key: 'kayitlar', label: 'Kayıt Formları', sayi: detay?.kayitlar.length },
    { key: 'odalar', label: 'Odalar', sayi: detay?.odalar.length },
    { key: 'silinenler', label: 'Silinenler', sayi: detay?.silinenler.length },
  ]

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-4">
      <div className="flex items-start gap-3">
        <Link to="/admin" className="w-9 h-9 flex-shrink-0 flex items-center justify-center rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300">←</Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-extrabold text-gray-900 dark:text-gray-100 truncate">{u.bizName || u.isim || '—'}</h2>
            <PlanRozeti plan={u.plan} deneme={u.isOnTrial} />
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{u.email}{u.bizPhone ? ` · ${u.bizPhone}` : ''}</p>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-gray-700">
        {sekmeler.map(s => (
          <button key={s.key} onClick={() => setSekme(s.key)}
            className={`px-3 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 -mb-px ${sekme === s.key
              ? 'border-blue-600 text-blue-700 dark:text-blue-300' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>
            {s.label}{s.sayi !== undefined && <span className={`ml-1.5 text-xs ${s.key === 'silinenler' && s.sayi > 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-400'}`}>{s.sayi}</span>}
          </button>
        ))}
      </div>

      {hata && <p className="p-3 rounded-xl bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 text-sm">{hata}</p>}
      {!detay && !hata ? <p className="text-sm text-gray-400 dark:text-gray-500 py-8 text-center">Yükleniyor...</p> : detay && (
        <>
          {sekme === 'ozet' && <Ozet u={u} d={detay} onDegisti={onDegisti} onRez={setSeciliRez} odaAdi={odaAdi} />}
          {sekme === 'rezervasyonlar' && <RezervasyonListesi rezervasyonlar={detay.rezervasyonlar} odaAdi={odaAdi} onSec={setSeciliRez} />}
          {sekme === 'kayitlar' && <KayitListesi kayitlar={detay.kayitlar} onAc={kayitFormunuAc} />}
          {sekme === 'odalar' && <OdaListesi odalar={detay.odalar} rezervasyonlar={detay.rezervasyonlar} />}
          {sekme === 'silinenler' && <Silinenler silinenler={detay.silinenler} odaAdi={odaAdi} onRez={setSeciliRez} onKayit={kayitFormunuAc} onKaliciSil={kaliciSil} />}
        </>
      )}

      {seciliRez && detay && (
        <RezervasyonDetay r={seciliRez} odaAdi={odaAdi(seciliRez.odaId)}
          kayit={detay.kayitlar.find(k => k.rezervasyonId === seciliRez.id)
            ?? (detay.silinenler.find(s => s.tur === 'kayit' && s.veri.rezervasyonId === seciliRez.id)?.veri as Partial<Kayit> | undefined)}
          onKayit={kayitFormunuAc} onKapat={() => setSeciliRez(null)} />
      )}
    </div>
  )
}

// ── Özet ───────────────────────────────────────────────────────────────────

function Ozet({ u, d, onDegisti, onRez, odaAdi }: {
  u: AdminKullanici; d: KullaniciDetayVerisi; onDegisti: () => void; onRez: (r: Rezervasyon) => void; odaAdi: (id: string) => string
}) {
  const [paketAcik, setPaketAcik] = useState(false)
  const [mesaj, setMesaj] = useState('')
  const [isleniyor, setIsleniyor] = useState(false)
  const [now] = useState(() => Date.now())

  const ayBasi = new Date(now); ayBasi.setDate(1); ayBasi.setHours(0, 0, 0, 0)
  const sonrakiAy = new Date(ayBasi); sonrakiAy.setMonth(sonrakiAy.getMonth() + 1)
  const buAy = d.rezervasyonlar.filter(r => r.girisTarihiMs >= ayBasi.getTime() && r.girisTarihiMs < sonrakiAy.getTime())
  const bugun = new Date(now); bugun.setHours(0, 0, 0, 0)
  const yaklasan = d.rezervasyonlar.filter(r => r.girisTarihiMs >= bugun.getTime())
    .sort((a, b) => a.girisTarihiMs - b.girisTarihiMs).slice(0, 5)
  const ciro = d.rezervasyonlar.reduce((t, r) => t + (r.toplamUcret || 0), 0)
  const kapora = d.rezervasyonlar.reduce((t, r) => t + (r.kaporaTutari || 0), 0)

  async function dusur() {
    if (!confirm(`${u.bizName || u.email} ücretsiz plana düşürülsün mü? Kalan paket hakkı kullanılamaz hale gelir.`)) return
    setIsleniyor(true)
    try {
      await ucretsizeDusur(u)
      setMesaj('Ücretsiz plana düşürüldü.')
      onDegisti()
    } catch {
      setMesaj('Hata: işlem yapılamadı.')
    } finally { setIsleniyor(false) }
  }

  const kutular = [
    { etiket: 'Kalan hak', deger: kalanHakMetni(u) },
    { etiket: 'Kullanılan hak', deger: String(kullanilan(u)) },
    { etiket: 'Rezervasyon', deger: String(d.rezervasyonlar.length) },
    { etiket: 'Bu ay giriş', deger: String(buAy.length) },
    { etiket: 'Toplam ciro', deger: para(ciro) },
    { etiket: 'Toplam kapora', deger: para(kapora) },
    { etiket: 'Kayıt formu', deger: String(d.kayitlar.length) },
    { etiket: 'Silinen', deger: String(d.silinenler.length) },
  ]

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kutular.map(k => (
          <Kart key={k.etiket} className="!p-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">{k.etiket}</p>
            <p className="text-lg font-extrabold text-gray-900 dark:text-gray-100 mt-1 tabular-nums truncate">{k.deger}</p>
          </Kart>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Kart>
          <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-3">Paket</h3>
          <dl className="grid grid-cols-2 gap-y-1.5 text-sm">
            <dt className="text-gray-500 dark:text-gray-400">Plan</dt><dd className="text-gray-800 dark:text-gray-100 font-semibold">{PLAN_ADI[u.plan] ?? u.plan}{u.isOnTrial ? ' (Deneme)' : ''}</dd>
            <dt className="text-gray-500 dark:text-gray-400">Bitiş</dt>
            <dd className={paketSuresiDoldu(u) ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-gray-800 dark:text-gray-100'}>
              {u.isOnTrial ? `Deneme: ${tarih(u.trialStartMs + 7 * 86_400_000)}` : tarih(u.planEndMs)}{paketSuresiDoldu(u) ? ' (doldu)' : ''}
            </dd>
            {eskiSistem(u) && <><dt className="text-gray-500 dark:text-gray-400">Sistem</dt><dd className="text-gray-800 dark:text-gray-100">Eski (paket yok)</dd></>}
            <dt className="text-gray-500 dark:text-gray-400">Kayıt tarihi</dt><dd className="text-gray-800 dark:text-gray-100">{tarih(u.createdAt)}</dd>
          </dl>
          {mesaj && <p className={`text-sm mt-3 ${mesaj.startsWith('Hata') ? 'text-red-500 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>{mesaj}</p>}
          <div className="flex gap-2 mt-4">
            <button onClick={() => { setMesaj(''); setPaketAcik(true) }}
              className="flex-1 gradient-bg text-white font-semibold py-2.5 rounded-xl hover:opacity-90 text-sm">Paket Ekle</button>
            {u.plan !== 'free' && (
              <button onClick={dusur} disabled={isleniyor}
                className="flex-1 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 font-semibold py-2.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-950 text-sm disabled:opacity-50">
                Ücretsize Düşür
              </button>
            )}
          </div>
          {u.paketGecmisi.length > 0 && (
            <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">Paket geçmişi</p>
              <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
                {[...u.paketGecmisi].sort((a, b) => b.tarihMs - a.tarihMs).map((p, i) => (
                  <li key={i}>{tarih(p.tarihMs)} — {PLAN_ADI[p.paket] ?? p.paket} ({p.sure === 'yillik' ? 'yıllık' : 'aylık'}){p.eklenenHak > 0 ? `, +${p.eklenenHak} hak` : ', sınırsız'}</li>
                ))}
              </ul>
            </div>
          )}
        </Kart>

        <Kart>
          <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-3">İşletme</h3>
          <dl className="grid grid-cols-[80px_1fr] gap-y-1.5 text-sm">
            <dt className="text-gray-500 dark:text-gray-400">Ad</dt><dd className="text-gray-800 dark:text-gray-100">{u.bizName || '—'}</dd>
            <dt className="text-gray-500 dark:text-gray-400">Sahibi</dt><dd className="text-gray-800 dark:text-gray-100">{u.isim || '—'}</dd>
            <dt className="text-gray-500 dark:text-gray-400">Telefon</dt>
            <dd>{u.bizPhone ? <a href={`tel:${u.bizPhone}`} className="text-blue-600 dark:text-blue-400">{u.bizPhone}</a> : '—'}</dd>
            <dt className="text-gray-500 dark:text-gray-400">E-posta</dt>
            <dd className="truncate"><a href={`mailto:${u.email}`} className="text-blue-600 dark:text-blue-400">{u.email}</a></dd>
            <dt className="text-gray-500 dark:text-gray-400">Adres</dt><dd className="text-gray-800 dark:text-gray-100">{u.bizAddress || '—'}</dd>
            <dt className="text-gray-500 dark:text-gray-400">Oda</dt><dd className="text-gray-800 dark:text-gray-100">{d.odalar.length}</dd>
          </dl>
        </Kart>
      </div>

      <Kart>
        <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-3">Yaklaşan girişler</h3>
        {yaklasan.length === 0 ? <p className="text-sm text-gray-400 dark:text-gray-500">Yaklaşan rezervasyon yok.</p> : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700 text-sm">
            {yaklasan.map(r => (
              <li key={r.id}>
                <button onClick={() => onRez(r)} className="w-full text-left py-2 flex justify-between gap-2 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <span className="text-gray-800 dark:text-gray-100 truncate">{adSoyad(r)} <span className="text-xs text-gray-500 dark:text-gray-400">· {odaAdi(r.odaId)}</span></span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">{tarih(r.girisTarihiMs)} → {tarih(r.cikisTarihiMs)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Kart>

      {paketAcik && (
        <PaketEkleDialog u={u} onKapat={() => setPaketAcik(false)}
          onEklendi={() => { setPaketAcik(false); setMesaj('Paket eklendi.'); onDegisti() }} />
      )}
    </div>
  )
}

// ── Rezervasyonlar ──────────────────────────────────────────────────────────

function RezervasyonListesi({ rezervasyonlar, odaAdi, onSec }: {
  rezervasyonlar: Rezervasyon[]; odaAdi: (id: string) => string; onSec: (r: Rezervasyon) => void
}) {
  const [arama, setArama] = useState('')
  const q = arama.trim().toLocaleLowerCase('tr-TR')
  const liste = rezervasyonlar
    .filter(r => !q || [adSoyad(r), r.telefonNo ?? '', r.tcKimlikNo ?? '', r.email ?? '', odaAdi(r.odaId)]
      .some(v => v.toLocaleLowerCase('tr-TR').includes(q)))
    .sort((a, b) => b.girisTarihiMs - a.girisTarihiMs)

  const sf = useSayfalama(liste, q)

  return (
    <div data-sayfali className="space-y-3 scroll-mt-4">
      <input value={arama} onChange={e => setArama(e.target.value)} placeholder="Misafir adı, telefon, TC, e-posta veya oda ara..."
        className="w-full bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        {liste.length === 0 ? <p className="p-5 text-sm text-gray-400 dark:text-gray-500">Rezervasyon bulunamadı.</p> : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {sf.sayfadakiler.map(r => (
              <li key={r.id}>
                <button onClick={() => onSec(r)} className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 flex justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-800 dark:text-gray-100 truncate">{adSoyad(r)}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{odaAdi(r.odaId)} · {tarih(r.girisTarihiMs)} → {tarih(r.cikisTarihiMs)}{r.telefonNo ? ` · ${r.telefonNo}` : ''}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 tabular-nums">{para(r.toplamUcret || 0)}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{r.durum}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Sayfalama {...sf} />
    </div>
  )
}

function RezervasyonDetay({ r, odaAdi, kayit, onKayit, onKapat }: {
  r: Partial<Rezervasyon>; odaAdi: string; kayit?: Partial<Kayit>; onKayit: (k: Partial<Kayit>) => void; onKapat: () => void
}) {
  const gece = r.girisTarihiMs && r.cikisTarihiMs ? Math.round((r.cikisTarihiMs - r.girisTarihiMs) / 86_400_000) : 0
  const satirlar: [string, React.ReactNode][] = [
    ['Misafir', adSoyad(r)],
    ['TC Kimlik No', r.tcKimlikNo || '—'],
    ['Telefon', r.telefonNo ? <a href={`tel:${r.telefonNo}`} className="text-blue-600 dark:text-blue-400">{r.telefonNo}</a> : '—'],
    ['E-posta', r.email ? <a href={`mailto:${r.email}`} className="text-blue-600 dark:text-blue-400">{r.email}</a> : '—'],
    ['Araç plakası', r.aracPlakasi || '—'],
    ['Oda', odaAdi],
    ['Giriş', tarih(r.girisTarihiMs ?? 0)],
    ['Çıkış', `${tarih(r.cikisTarihiMs ?? 0)}${gece > 0 ? ` (${gece} gece)` : ''}`],
    ['Kişi', `${r.yetiskinSayisi ?? 0} yetişkin${r.cocukSayisi ? `, ${r.cocukSayisi} çocuk` : ''}`],
    ['Durum', r.durum || '—'],
    ['Günlük ücret', para(r.gunlukUcret || 0)],
    ['Toplam ücret', para(r.toplamUcret || 0)],
    ['Kapora', para(r.kaporaTutari || 0)],
    ['Kalan', para((r.toplamUcret || 0) - (r.kaporaTutari || 0))],
    ['Notlar', r.notlar || '—'],
  ]
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onKapat} />
      <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-900 dark:text-gray-100">Rezervasyon Detayı</h3>
          <button onClick={onKapat} className="text-gray-400 dark:text-gray-500 text-xl">✕</button>
        </div>
        <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-sm">
          {satirlar.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-gray-500 dark:text-gray-400">{k}</dt>
              <dd className="text-gray-800 dark:text-gray-100 break-words whitespace-pre-wrap">{v}</dd>
            </div>
          ))}
        </dl>
        {kayit && (
          <button onClick={() => onKayit(kayit)} className="mt-5 w-full gradient-bg text-white font-semibold py-2.5 rounded-xl hover:opacity-90 text-sm">
            📄 Kayıt Formunu Aç
          </button>
        )}
      </div>
    </div>
  )
}

// ── Kayıt formları ──────────────────────────────────────────────────────────

function KayitListesi({ kayitlar, onAc }: { kayitlar: Kayit[]; onAc: (k: Kayit) => void }) {
  const [arama, setArama] = useState('')
  const q = arama.trim().toLocaleLowerCase('tr-TR')
  const liste = kayitlar
    .filter(k => !q || [k.musteriAdSoyad ?? '', k.odaIsim ?? '', k.telefonNo ?? ''].some(v => v.toLocaleLowerCase('tr-TR').includes(q)))
    .sort((a, b) => b.olusturmaZamaniMs - a.olusturmaZamaniMs)

  const sf = useSayfalama(liste, q)

  return (
    <div data-sayfali className="space-y-3 scroll-mt-4">
      <input value={arama} onChange={e => setArama(e.target.value)} placeholder="Misafir adı, oda veya telefon ara..."
        className="w-full bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        {liste.length === 0 ? <p className="p-5 text-sm text-gray-400 dark:text-gray-500">Kayıt formu bulunamadı.</p> : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {sf.sayfadakiler.map(k => (
              <li key={k.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-800 dark:text-gray-100 truncate">{k.musteriAdSoyad || '—'}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {k.odaIsim} · {tarih(k.girisTarihiMs)} → {tarih(k.cikisTarihiMs)} · Form: {zaman(k.olusturmaZamaniMs)}
                    {k.signatureBase64 ? '' : ' · imzasız'}
                  </p>
                </div>
                <button onClick={() => onAc(k)}
                  className="flex-shrink-0 text-xs font-semibold px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900">
                  Görüntüle / Yazdır
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Sayfalama {...sf} />
    </div>
  )
}

// ── Odalar ──────────────────────────────────────────────────────────────────

function OdaListesi({ odalar, rezervasyonlar }: { odalar: Oda[]; rezervasyonlar: Rezervasyon[] }) {
  const sirali = [...odalar].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
      {sirali.length === 0 ? <p className="p-5 text-sm text-gray-400 dark:text-gray-500">Henüz oda eklenmemiş.</p> : (
        <ul className="divide-y divide-gray-100 dark:divide-gray-700">
          {sirali.map(o => {
            const rezSayisi = rezervasyonlar.filter(r => r.odaId === o.id).length
            const ciro = rezervasyonlar.filter(r => r.odaId === o.id).reduce((t, r) => t + (r.toplamUcret || 0), 0)
            const kapali = o.aktif === false
            return (
              <li key={o.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-800 dark:text-gray-100 truncate">
                    🛏️ {o.isim}
                    {kapali && <span className="ml-2 text-xs font-bold text-red-600 dark:text-red-400">kapalı</span>}
                    {o.airbnbUrl && <span className="ml-2 text-xs font-bold text-rose-600 dark:text-rose-400">Airbnb</span>}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {o.tur} · {o.kisiSayisi} kişi · {o.yatakSayisi} yatak
                    {o.kapaliBaslangicMs ? ` · Kapalı dönem: ${tarih(o.kapaliBaslangicMs)} → ${tarih(o.kapaliBitisMs ?? 0)}` : ''}
                    {o.kapaliNeden ? ` (${o.kapaliNeden})` : ''}
                  </p>
                </div>
                <div className="text-right text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
                  <p>{rezSayisi} rezervasyon</p>
                  <p className="font-semibold text-gray-700 dark:text-gray-200">{para(ciro)}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

// ── Silinenler ──────────────────────────────────────────────────────────────

function Silinenler({ silinenler, odaAdi, onRez, onKayit, onKaliciSil }: {
  silinenler: SilinenKayit[]; odaAdi: (id: string) => string; onRez: (r: Rezervasyon) => void; onKayit: (k: Partial<Kayit>) => void; onKaliciSil: (s: SilinenKayit) => void
}) {
  const [tur, setTur] = useState<SilinenTur | 'hepsi'>('hepsi')
  const liste = tur === 'hepsi' ? silinenler : silinenler.filter(s => s.tur === tur)

  function ozet(s: SilinenKayit): string {
    const v = s.veri
    if (s.tur === 'rezervasyon') {
      const r = v as Partial<Rezervasyon>
      return `${adSoyad(r)} · ${odaAdi(r.odaId ?? '')} · ${tarih(r.girisTarihiMs ?? 0)} → ${tarih(r.cikisTarihiMs ?? 0)}`
    }
    if (s.tur === 'kayit') {
      const k = v as Partial<Kayit>
      return `${k.musteriAdSoyad || '—'} · ${k.odaIsim ?? ''} · ${tarih(k.girisTarihiMs ?? 0)} → ${tarih(k.cikisTarihiMs ?? 0)}`
    }
    const o = v as Partial<Oda>
    return `${o.isim || '—'} · ${o.tur ?? ''}`
  }

  const sf = useSayfalama(liste, tur)

  return (
    <div data-sayfali className="space-y-3 scroll-mt-4">
      <div className="flex flex-wrap gap-2">
        {(['hepsi', 'rezervasyon', 'kayit', 'oda'] as const).map(t => (
          <button key={t} onClick={() => setTur(t)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-full ${tur === t
              ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'}`}>
            {t === 'hepsi' ? 'Hepsi' : TUR_ADI[t]}
          </button>
        ))}
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        {liste.length === 0 ? (
          <p className="p-5 text-sm text-gray-400 dark:text-gray-500">Silinen kayıt yok.</p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {sf.sayfadakiler.map(s => (
              <li key={s.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-gray-800 dark:text-gray-100 truncate">
                    <span className="text-xs font-bold text-red-600 dark:text-red-400 mr-2">{TUR_ADI[s.tur]}</span>{ozet(s)}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Silinme: {zaman(s.silinmeZamaniMs)}</p>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  {s.tur !== 'oda' && (
                    <button onClick={() => s.tur === 'kayit'
                      ? onKayit(s.veri as Partial<Kayit>)
                      : onRez({ ...(s.veri as unknown as Rezervasyon), id: s.orijinalId })}
                      className="flex-shrink-0 text-xs font-semibold px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
                      {s.tur === 'kayit' ? 'Formu Aç' : 'Detay'}
                    </button>
                  )}
                  <button onClick={() => onKaliciSil(s)}
                    className="text-xs font-semibold px-3 py-2 rounded-lg border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950">
                    Kalıcı Sil
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Sayfalama {...sf} />
    </div>
  )
}
