import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom'
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { auth } from './lib/firebase'
import LandingPage from './pages/LandingPage'
import CerezBandi from './components/CerezBandi'

// Anasayfa dışındaki sayfalar ayrı dosyalara bölünür; ziyaretçi sadece açtığı sayfanın kodunu indirir
const ContactPage = lazy(() => import('./pages/ContactPage'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'))
const TermsPage = lazy(() => import('./pages/TermsPage'))
const HesapSilmePage = lazy(() => import('./pages/HesapSilmePage'))
const RehberPage = lazy(() => import('./pages/RehberPage'))
const RehberYaziPage = lazy(() => import('./pages/RehberYaziPage'))
const AraclarPage = lazy(() => import('./pages/AraclarPage'))
const AracPage = lazy(() => import('./pages/AracPage'))
const HakkimizdaPage = lazy(() => import('./pages/HakkimizdaPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))

function YukleniyorEkrani() {
  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center mx-auto mb-4">
          <span className="text-white font-black text-2xl">K</span>
        </div>
        <p className="text-white/70 text-sm">Yükleniyor...</p>
      </div>
    </div>
  )
}

// /admin'den girişe gelindiyse giriş sonrası tekrar admin sayfasına dönülür
function GirisSonrasi() {
  const [params] = useSearchParams()
  return <Navigate to={params.get('devam') === 'admin' ? '/admin' : '/panel'} />
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u)
      setLoading(false)
    })
  }, [])

  // Herkese açık sayfalar oturum kontrolünü beklemez: ana sayfanın build'de üretilen statik HTML'i
  // yükleme ekranıyla yer değiştirip yanıp sönmesin. Oturuma bağlı sayfalar kontrol bitene kadar bekler.
  const oturumla = (sayfa: ReactNode) => (loading ? <YukleniyorEkrani /> : sayfa)

  return (
    <BrowserRouter>
      <Suspense fallback={<YukleniyorEkrani />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/iletisim" element={<ContactPage />} />
          <Route path="/hakkimizda" element={<HakkimizdaPage />} />
          <Route path="/gizlilik" element={<PrivacyPage />} />
          <Route path="/kullanim-sartlari" element={<TermsPage />} />
          <Route path="/hesap-silme" element={<HesapSilmePage />} />
          <Route path="/rehber" element={<RehberPage />} />
          <Route path="/rehber/:slug" element={<RehberYaziPage />} />
          <Route path="/araclar" element={<AraclarPage />} />
          <Route path="/araclar/:slug" element={<AracPage />} />
          <Route path="/giris" element={oturumla(user ? <GirisSonrasi /> : <LoginPage />)} />
          <Route path="/kayit" element={oturumla(user ? <Navigate to="/panel" /> : <RegisterPage />)} />
          <Route path="/panel/*" element={oturumla(user ? <DashboardPage /> : <Navigate to="/giris" />)} />
          <Route path="/admin/*" element={oturumla(<AdminPage />)} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      <CerezBandi />
    </BrowserRouter>
  )
}

export default App
