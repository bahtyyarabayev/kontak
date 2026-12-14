import { useState } from 'react'
import { Alan, HesapKutusu, SonucKarti, Uyari } from './ortak'
import { sayiOku, tl } from './bicim'
import { useVergiAyari, vergiAyristir } from './vergi'
import { VergiSecimi, VergiTablosu } from './VergiAlani'

type Sezon = 'dusuk' | 'orta' | 'yuksek'
const SEZON_AD: Record<Sezon, string> = { dusuk: 'Düşük', orta: 'Orta', yuksek: 'Yüksek' }
const SIRADAKI: Record<Sezon, Sezon> = { dusuk: 'orta', orta: 'yuksek', yuksek: 'dusuk' }
const SEZON_RENK: Record<Sezon, string> = {
  dusuk: 'bg-sky-50 text-sky-800 border-sky-200',
  orta: 'bg-amber-50 text-amber-800 border-amber-200',
  yuksek: 'bg-rose-50 text-rose-800 border-rose-200',
}
const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']
const GUNLER = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt']
const VARSAYILAN_AYLAR: Sezon[] = ['dusuk', 'dusuk', 'dusuk', 'orta', 'orta', 'yuksek', 'yuksek', 'yuksek', 'yuksek', 'orta', 'dusuk', 'dusuk']
const EN_FAZLA_GECE = 60

// Tarihler UTC gece yarısı olarak işlenir; yaz saati geçişleri gün sayısını bozmasın
function utc(tarih: string) {
  const [y, a, g] = tarih.split('-').map(Number)
  return Date.UTC(y, a - 1, g)
}
function isoTarih(ms: number) {
  return new Date(ms).toISOString().slice(0, 10)
}
const GUN_MS = 86_400_000

function varsayilanTarihler() {
  const bugun = new Date()
  const g = Date.UTC(bugun.getFullYear(), bugun.getMonth(), bugun.getDate()) + 7 * GUN_MS
  return [isoTarih(g), isoTarih(g + 5 * GUN_MS)]
}

export default function SezonFiyatHesaplayici() {
  const [baz, setBaz] = useState('2.000')
  const [katsayi, setKatsayi] = useState<Record<Sezon, string>>({ dusuk: '0,8', orta: '1', yuksek: '1,5' })
  const [haftaSonu, setHaftaSonu] = useState('15')
  const [aySezon, setAySezon] = useState<Sezon[]>(VARSAYILAN_AYLAR)
  const [uzunGece, setUzunGece] = useState('7')
  const [uzunIndirim, setUzunIndirim] = useState('0')
  const [vergi, setVergi] = useVergiAyari()
  const [[giris, cikis], setTarihler] = useState(varsayilanTarihler)

  const b = sayiOku(baz), hs = sayiOku(haftaSonu), ug = sayiOku(uzunGece), ui = sayiOku(uzunIndirim)
  const k: Record<Sezon, number> = { dusuk: sayiOku(katsayi.dusuk), orta: sayiOku(katsayi.orta), yuksek: sayiOku(katsayi.yuksek) }
  const fiyatGecerli = Number.isFinite(b) && b > 0 && Number.isFinite(hs) && hs >= -50 && hs <= 200
    && Object.values(k).every(n => Number.isFinite(n) && n > 0 && n <= 10)
  const indirimGecerli = Number.isFinite(ug) && ug >= 1 && Number.isFinite(ui) && ui >= 0 && ui < 100

  const fiyat = (s: Sezon, haftaSonuMu: boolean) => Math.round(b * k[s] * (haftaSonuMu ? 1 + hs / 100 : 1))

  // Gece gece döküm: giriş gününden çıkıştan bir önceki güne kadar her gece
  const geceler: { tarih: number; sezon: Sezon; haftaSonu: boolean; fiyat: number }[] = []
  let tarihHatasi = ''
  if (giris && cikis) {
    const bas = utc(giris), son = utc(cikis)
    const geceSayisi = Math.round((son - bas) / GUN_MS)
    if (!(geceSayisi > 0)) tarihHatasi = 'Çıkış tarihi giriş tarihinden sonra olmalı.'
    else if (geceSayisi > EN_FAZLA_GECE) tarihHatasi = `En fazla ${EN_FAZLA_GECE} gecelik konaklama hesaplanabilir.`
    else if (fiyatGecerli) {
      for (let t = bas; t < son; t += GUN_MS) {
        const d = new Date(t)
        const sezon = aySezon[d.getUTCMonth()]
        const haftaSonuMu = d.getUTCDay() === 5 || d.getUTCDay() === 6 // cuma ve cumartesi geceleri
        geceler.push({ tarih: t, sezon, haftaSonu: haftaSonuMu, fiyat: fiyat(sezon, haftaSonuMu) })
      }
    }
  } else {
    tarihHatasi = 'Giriş ve çıkış tarihi seçin.'
  }
  const araToplam = geceler.reduce((t, g) => t + g.fiyat, 0)
  const indirimUygulanir = indirimGecerli && ui > 0 && geceler.length >= ug
  const indirim = indirimUygulanir ? Math.round((araToplam * ui) / 100) : 0
  const toplam = araToplam - indirim
  const dokum = geceler.length > 0 ? vergiAyristir(toplam, vergi) : null

  return (
    <HesapKutusu>
      <div className="grid gap-4 sm:grid-cols-2">
        <Alan etiket="Baz gecelik fiyat" deger={baz} degistir={setBaz} sonEk="TL" ipucu="Orta sezon hafta içi fiyatınız" />
        <Alan etiket="Hafta sonu farkı" deger={haftaSonu} degistir={setHaftaSonu} sonEk="%" ipucu="Cuma ve cumartesi gecelerine eklenir" />
      </div>
      <div className="grid gap-4 grid-cols-3">
        {(Object.keys(SEZON_AD) as Sezon[]).map(s => (
          <Alan key={s} etiket={`${SEZON_AD[s]} sezon katsayısı`} deger={katsayi[s]}
            degistir={v => setKatsayi(o => ({ ...o, [s]: v }))} sonEk="×" />
        ))}
      </div>

      <div>
        <span className="block text-sm font-semibold text-gray-700 mb-1.5">Aylar hangi sezonda? <span className="font-normal text-gray-400">(değiştirmek için aya dokunun)</span></span>
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2">
          {AYLAR.map((ay, i) => (
            <button key={ay} type="button"
              onClick={() => setAySezon(a => a.map((s, j) => (j === i ? SIRADAKI[s] : s)))}
              className={`border rounded-xl py-2 text-center transition-colors ${SEZON_RENK[aySezon[i]]}`}>
              <span className="block text-sm font-bold">{ay}</span>
              <span className="block text-[11px]">{SEZON_AD[aySezon[i]]}</span>
            </button>
          ))}
        </div>
      </div>

      {!fiyatGecerli && <Uyari>Baz fiyat sıfırdan büyük, katsayılar 0 ile 10 arasında, hafta sonu farkı -%50 ile %200 arasında olmalı.</Uyari>}

      {fiyatGecerli && (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm sm:text-base">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3">Sezon</th>
                <th className="text-left px-4 py-3">Hafta içi</th>
                <th className="text-left px-4 py-3">Hafta sonu</th>
              </tr>
            </thead>
            <tbody>
              {(Object.keys(SEZON_AD) as Sezon[]).map(s => (
                <tr key={s} className="border-t border-gray-100">
                  <td className="px-4 py-3 font-semibold">{SEZON_AD[s]} <span className="font-normal text-gray-400">({katsayi[s]}×)</span></td>
                  <td className="px-4 py-3">{tl(fiyat(s, false))}</td>
                  <td className="px-4 py-3">{tl(fiyat(s, true))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="border-t border-gray-200 pt-6 space-y-4">
        <p className="font-bold text-gray-900">Bir konaklamanın toplamını hesaplayın</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="block text-sm font-semibold text-gray-700 mb-1.5">Giriş tarihi</span>
            <input type="date" value={giris} onChange={e => setTarihler([e.target.value, cikis])}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base bg-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </label>
          <label className="block">
            <span className="block text-sm font-semibold text-gray-700 mb-1.5">Çıkış tarihi</span>
            <input type="date" value={cikis} onChange={e => setTarihler([giris, e.target.value])}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base bg-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </label>
        </div>
        <div className="grid gap-4 grid-cols-2">
          <Alan etiket="Uzun konaklama: en az" deger={uzunGece} degistir={setUzunGece} sonEk="gece" ondalik={false} />
          <Alan etiket="İndirim" deger={uzunIndirim} degistir={setUzunIndirim} sonEk="%" ipucu="0 bırakırsanız uygulanmaz" />
        </div>
        <VergiSecimi ayar={vergi} degistir={setVergi} />
        {!indirimGecerli && <Uyari>Uzun konaklama gece sayısı en az 1, indirim 0 ile 100 arasında olmalı.</Uyari>}
        {tarihHatasi && <Uyari>{tarihHatasi}</Uyari>}

        {geceler.length > 0 && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <SonucKarti baslik="Gece sayısı" deger={String(geceler.length)}
                aciklama={`${geceler.filter(g => g.haftaSonu).length} hafta sonu gecesi`} />
              <SonucKarti baslik="Ortalama gecelik" deger={tl(toplam / geceler.length)} />
              <SonucKarti baslik="Toplam" deger={tl(toplam)} vurgu
                aciklama={indirim > 0 ? `${tl(araToplam)} − ${tl(indirim)} uzun konaklama indirimi` : undefined} />
            </div>
            {dokum && <VergiTablosu dokum={dokum} baslik="Konaklamanın vergi dökümü" />}
            <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-4 py-2.5">Gece</th>
                    <th className="text-left px-4 py-2.5">Sezon</th>
                    <th className="text-right px-4 py-2.5">Fiyat</th>
                  </tr>
                </thead>
                <tbody>
                  {geceler.map(g => {
                    const d = new Date(g.tarih)
                    return (
                      <tr key={g.tarih} className="border-t border-gray-100">
                        <td className="px-4 py-2.5">
                          {d.getUTCDate()} {AYLAR[d.getUTCMonth()]} {d.getUTCFullYear()} <span className="text-gray-400">{GUNLER[d.getUTCDay()]}</span>
                          {g.haftaSonu && <span className="ml-2 text-[11px] font-semibold text-blue-700 bg-blue-50 rounded-md px-1.5 py-0.5">hafta sonu</span>}
                        </td>
                        <td className="px-4 py-2.5">{SEZON_AD[g.sezon]}</td>
                        <td className="px-4 py-2.5 text-right font-semibold">{tl(g.fiyat)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </HesapKutusu>
  )
}
