import { useCallback, useEffect, useState } from 'react'
import { Navigate, Link, Routes, Route, useNavigate, useMatch } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../lib/firebase'
import { adminMi, kullanicilariYukle, mesajlariYukle } from '../lib/admin'
import type { AdminKullanici, IletisimMesaji } from '../lib/admin'
import NotFoundPage from './NotFoundPage'
import GenelBakis from '../admin/GenelBakis'
import Kullanicilar from '../admin/Kullanicilar'
import FiyatYonetimi from '../admin/FiyatYonetimi'
import IletisimMesajlari from '../admin/IletisimMesajlari'
import KullaniciSayfasi from '../admin/KullaniciSayfasi'

type AdminBolum = 'genel' | 'kullanicilar' | 'fiyatlar' | 'mesajlar'

const MENU: { key: AdminBolum; emoji: string; label: string }[] = [
  { key: 'genel',        emoji: '📊', label: 'Genel Bakış' },
  { key: 'kullanicilar', emoji: '👥', label: 'Kullanıcılar' },
  { key: 'fiyatlar',     emoji: '💲', label: 'Fiyat Yönetimi' },
  { key: 'mesajlar',     emoji: '✉️', label: 'İletişim Mesajları' },
]

function Yukleniyor({ metin = 'Yükleniyor...' }: { metin?: string }) {
  return (
    <div className="flex items-center justify-center h-full min-h-[50vh]">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-blue-200 dark:border-blue-800 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-gray-400 dark:text-gray-500 text-sm">{metin}</p>
      </div>
    </div>
  )
}

export default function AdminPage() {
  const user = auth.currentUser
  const [yetki, setYetki] = useState<'bekliyor' | 'var' | 'yok'>('bekliyor')

  useEffect(() => {
    if (!user) return
    adminMi().then(ok => setYetki(ok ? 'var' : 'yok'))
  }, [user])

  if (!user) return <Navigate to="/giris?devam=admin" />
  if (yetki === 'bekliyor') return <div className="min-h-screen bg-gray-50 dark:bg-gray-900"><Yukleniyor /></div>
  // Yetkisiz kullanıcıya admin sayfasının varlığı belli edilmez
  if (yetki === 'yok') return <NotFoundPage />
  return <AdminPanel email={user.email ?? ''} />
}

function AdminPanel({ email }: { email: string }) {
  const [bolum, setBolum] = useState<AdminBolum>('genel')
  const [menuAcik, setMenuAcik] = useState(false)
  const [kullanicilar, setKullanicilar] = useState<AdminKullanici[]>([])
  const [mesajlar, setMesajlar] = useState<IletisimMesaji[]>([])
  const [yukleniyor, setYukleniyor] = useState(true)
  const [hata, setHata] = useState('')
  const [yenilemeNo, setYenilemeNo] = useState(0)
  const navigate = useNavigate()
  const kullaniciSayfasinda = useMatch('/admin/kullanici/:uid') !== null
  const aktifBolum: AdminBolum = kullaniciSayfasinda ? 'kullanicilar' : bolum

  const getir = useCallback(() =>
    Promise.all([kullanicilariYukle(), mesajlariYukle()])
      .then(([k, m]) => { setKullanicilar(k); setMesajlar(m) })
      .catch(() => setHata('Veriler yüklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.'))
      .finally(() => setYukleniyor(false)), [])

  function yenile() {
    setYukleniyor(true)
    setHata('')
    setYenilemeNo(n => n + 1)
    getir()
  }

  useEffect(() => { getir() }, [getir])

  const okunmamis = mesajlar.filter(m => !m.okundu).length

  function git(b: AdminBolum) {
    setBolum(b)
    setMenuAcik(false)
    if (kullaniciSayfasinda) navigate('/admin')
  }

  const menu = (
    <div className="flex flex-col flex-1 min-h-0">
      <nav className="flex-1 min-h-0 p-3 space-y-1 overflow-y-auto">
        {MENU.map(item => (
          <button key={item.key} onClick={() => git(item.key)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-left ${
              aktifBolum === item.key
                ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-semibold'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}>
            <span className="text-lg">{item.emoji}</span>
            <span>{item.label}</span>
            {item.key === 'mesajlar' && okunmamis > 0 && (
              <span className="ml-auto text-xs bg-red-500 text-white px-1.5 py-0.5 rounded-full font-bold">{okunmamis}</span>
            )}
          </button>
        ))}
      </nav>
      <div className="p-3 pb-6 border-t border-gray-100 dark:border-gray-700 flex-shrink-0 space-y-1">
        <p className="px-4 pb-2 text-xs text-gray-400 dark:text-gray-500 truncate">{email}</p>
        <Link to="/panel" className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">
          <span>🏠</span><span>Müşteri Paneline Dön</span>
        </Link>
        <button onClick={() => signOut(auth)}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950">
          <span>🚪</span><span>Çıkış Yap</span>
        </button>
      </div>
    </div>
  )

  const logo = (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-xl bg-gray-900 dark:bg-gray-100 flex items-center justify-center">
        <span className="text-white dark:text-gray-900 font-black text-sm">K</span>
      </div>
      <span className="font-extrabold text-xl text-gray-900 dark:text-gray-100">KonTak <span className="text-xs font-bold text-red-600 dark:text-red-400 align-middle">ADMIN</span></span>
    </div>
  )

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
      <aside className="hidden lg:flex flex-col w-64 bg-white dark:bg-gray-800 border-r border-gray-100 dark:border-gray-700 flex-shrink-0 h-screen">
        <div className="p-4 border-b border-gray-100 dark:border-gray-700">{logo}</div>
        {menu}
      </aside>

      {menuAcik && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMenuAcik(false)} />
          <aside className="relative z-50 flex flex-col w-64 bg-white dark:bg-gray-800 shadow-xl h-screen">
            <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
              {logo}
              <button onClick={() => setMenuAcik(false)} className="text-gray-400 dark:text-gray-500 text-xl">✕</button>
            </div>
            {menu}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-4 sm:px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={() => setMenuAcik(true)}
              className="lg:hidden w-9 h-9 flex items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">☰</button>
            <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100">{kullaniciSayfasinda ? "Kullanıcı Detayı" : MENU.find(m => m.key === bolum)!.label}</h1>
          </div>
          {(kullaniciSayfasinda || bolum !== 'fiyatlar') && (
            <button onClick={yenile} disabled={yukleniyor}
              className="text-sm font-semibold px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50">
              {yukleniyor ? 'Yükleniyor...' : '↻ Yenile'}
            </button>
          )}
        </header>

        <main className="flex-1 overflow-y-auto">
          {hata && <p className="m-4 p-3 rounded-xl bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 text-sm">{hata}</p>}
          <Routes>
            <Route path="kullanici/:uid" element={
              <KullaniciSayfasi yenilemeNo={yenilemeNo} kullanicilar={kullanicilar} listeYukleniyor={yukleniyor} onDegisti={yenile} />
            } />
            <Route path="*" element={
              bolum === 'fiyatlar' ? <FiyatYonetimi /> : yukleniyor && kullanicilar.length === 0 ? <Yukleniyor metin="Veriler yükleniyor..." /> : (
                <>
                  {bolum === 'genel'        && <GenelBakis kullanicilar={kullanicilar} okunmamisMesaj={okunmamis} />}
                  {bolum === 'kullanicilar' && <Kullanicilar kullanicilar={kullanicilar} />}
                  {bolum === 'mesajlar'     && <IletisimMesajlari mesajlar={mesajlar} setMesajlar={setMesajlar} />}
                </>
              )
            } />
          </Routes>
        </main>
      </div>
    </div>
  )
}
