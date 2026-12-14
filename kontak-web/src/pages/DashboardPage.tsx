import { useEffect, useRef, useState } from 'react'
import { airbnbSenkronGerekli, airbnbTumunuSenkronize } from '../lib/airbnb'
import { PLAN_ADI } from '../lib/plan'
import { signOut } from 'firebase/auth'
import type { User } from 'firebase/auth'
import { kopyalayarakSil } from '../lib/silme'
import { auth } from '../lib/firebase'
import { useFirestoreData } from '../hooks/useFirestoreData'
import type { PlanData } from '../hooks/useFirestoreData'
import type { MenuSection, Rezervasyon } from '../types'
import TakvimSection from '../sections/TakvimSection'
import OdalarSection from '../sections/OdalarSection'
import RezervasyonlarSection from '../sections/RezervasyonlarSection'
import KayitlarSection from '../sections/KayitlarSection'
import MusterilerSection from '../sections/MusterilerSection'
import MaliRaporSection from '../sections/MaliRaporSection'
import AyarlarSection from '../sections/AyarlarSection'
import AirbnbSection from '../sections/AirbnbSection'
import PremiumSection from '../sections/PremiumSection'
import RezervasyonFormModal from '../components/RezervasyonFormModal'
import KayitFormuModal from '../components/KayitFormuModal'
import type { RezervasyonFormValues } from '../lib/rezervasyon'

const PLAN_BADGE_COLOR: Record<string, string> = {
  free: 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300',
  starter: 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300',
  basic: 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300',
  pro: 'bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300',
  full: 'bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-300',
}

const MENU_ITEMS: { key: MenuSection; emoji: string; label: string; proOnly?: boolean }[] = [
  { key: 'takvim',         emoji: '🏠', label: 'Ana Sayfa'      },
  { key: 'odalar',         emoji: '🛏️', label: 'Odalar'         },
  { key: 'rezervasyonlar', emoji: '📋', label: 'Rezervasyonlar' },
  { key: 'kayitlar',       emoji: '🗂️', label: 'Kayıtlar'       },
  { key: 'musteriler',     emoji: '👥', label: 'Müşteriler'     },
  { key: 'mali_rapor',     emoji: '💰', label: 'Mali Rapor', proOnly: true },
  { key: 'airbnb',         emoji: '🔴', label: 'Airbnb'         },
  { key: 'ayarlar',        emoji: '⚙️', label: 'Ayarlar'        },
]

interface SidebarProps {
  user: User
  planData: PlanData
  bizName: string
  section: MenuSection
  onNavigate: (s: MenuSection) => void
}

function SidebarContent({ user, planData, bizName, section, onNavigate }: SidebarProps) {
  const displayName = bizName || user.displayName || user.email || 'KonTak'
  const initials = displayName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Header */}
      <div className="p-6 bg-blue-50 dark:bg-blue-950 border-b border-gray-100 dark:border-gray-700 flex-shrink-0">
        <div className="w-12 h-12 rounded-full gradient-bg flex items-center justify-center mb-3">
          <span className="text-white font-bold text-lg">{initials}</span>
        </div>
        <p className="font-bold text-gray-900 dark:text-gray-100 truncate">{displayName}</p>
        <div className="flex items-center gap-2 mt-1">
          <p className="text-gray-500 dark:text-gray-400 text-sm truncate">{user.email}</p>
          <span className={`text-xs px-1.5 py-0.5 rounded font-bold flex-shrink-0 ${PLAN_BADGE_COLOR[planData.plan] ?? 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}>
            {PLAN_ADI[planData.plan] ?? planData.plan}
            {planData.isOnTrial ? ' (Deneme)' : ''}
          </span>
        </div>
      </div>

      {/* Menü */}
      <nav className="flex-1 min-h-0 p-3 space-y-1 overflow-y-auto">
        {MENU_ITEMS.map(item => {
          const isLocked = item.proOnly === true && planData.plan === 'free'
          return (
            <button
              key={item.key}
              onClick={() => isLocked ? onNavigate('premium') : onNavigate(item.key)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-left ${
                section === item.key
                  ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-semibold'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              <span className="text-lg">{item.emoji}</span>
              <span>{item.label}</span>
              {isLocked && <span className="ml-auto text-xs">🔒</span>}
            </button>
          )
        })}

        {/* Premium butonu */}
        <button
          onClick={() => onNavigate('premium')}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors text-left bg-orange-50 dark:bg-orange-950 hover:bg-orange-100 dark:hover:bg-orange-900 ${
            section === 'premium' ? 'ring-2 ring-orange-300' : ''
          }`}
        >
          <span className="text-lg">👑</span>
          <span className="text-orange-700 dark:text-orange-300">Premium</span>
          {planData.plan === 'free' && (
            <span className="ml-auto text-xs bg-orange-500 text-white px-1.5 py-0.5 rounded font-bold">YENİ</span>
          )}
        </button>
      </nav>

      {/* Çıkış */}
      <div className="p-3 pb-6 border-t border-gray-100 dark:border-gray-700 flex-shrink-0">
        <button
          onClick={() => signOut(auth)}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
        >
          <span>🚪</span>
          <span>Çıkış Yap</span>
        </button>
      </div>
    </div>
  )
}

const SECTION_TITLE: Record<MenuSection, string> = {
  takvim: 'Ana Sayfa', odalar: 'Odalar', rezervasyonlar: 'Rezervasyonlar', kayitlar: 'Kayıtlar',
  musteriler: 'Müşteriler', mali_rapor: 'Mali Rapor', airbnb: 'Airbnb',
  premium: 'Premium', ayarlar: 'Ayarlar',
}

export default function DashboardPage() {
  const user = auth.currentUser!
  const [section, setSection] = useState<MenuSection>('takvim')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { odalar, rezervasyonlar, kayitlar, planData, bizName, bizAddress, konaklamaKurallari, odaTurleri, loading } = useFirestoreData(user.uid)

  const [rezSearch, setRezSearch] = useState('')
  const [rezFilter, setRezFilter] = useState('Tümü')
  const [formOpen, setFormOpen] = useState(false)
  const [formEditing, setFormEditing] = useState<Rezervasyon | null>(null)
  const [formInitial, setFormInitial] = useState<Partial<RezervasyonFormValues>>({})
  const [kayitFormRez, setKayitFormRez] = useState<Rezervasyon | null>(null)

  // Panel açılınca Airbnb takvimleri 3 saatten eskiyse arka planda sessizce yenilenir
  const airbnbKontrolEdildi = useRef(false)
  useEffect(() => {
    if (loading || airbnbKontrolEdildi.current) return
    airbnbKontrolEdildi.current = true
    if (airbnbSenkronGerekli(odalar)) airbnbTumunuSenkronize(user.uid, odalar)
  }, [loading, odalar, user.uid])

  const initials = (bizName || user.displayName || user.email || 'KT')
    .split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)

  function navigate(s: MenuSection) {
    setSection(s)
    setSidebarOpen(false)
  }

  // Limit kontrolü kaydederken, seçilen giriş tarihinin ayına göre yapılır (RezervasyonFormModal)
  function openAddReservation(overrides: Partial<RezervasyonFormValues> = {}) {
    setFormEditing(null)
    setFormInitial(overrides)
    setFormOpen(true)
  }

  function openEditReservation(r: Rezervasyon) {
    setFormEditing(r)
    setFormInitial({})
    setFormOpen(true)
  }

  async function removeReservation(id: string) {
    if (!confirm('Bu rezervasyonu silmek istediğinizden emin misiniz?')) return
    try {
      await kopyalayarakSil(user.uid, 'rezervasyonlar', id)
    } catch {
      alert('Rezervasyon silinemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.')
    }
  }

  async function removeKayit(id: string) {
    try {
      await kopyalayarakSil(user.uid, 'kayitlar', id)
    } catch {
      alert('Kayıt formu silinemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.')
    }
  }

  const sidebarProps: SidebarProps = { user, planData, bizName, section, onNavigate: navigate }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">

      {/* Sidebar — masaüstü */}
      <aside className="hidden lg:flex flex-col w-72 bg-white dark:bg-gray-800 border-r border-gray-100 dark:border-gray-700 shadow-sm flex-shrink-0 overflow-hidden h-screen">
        <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl gradient-bg flex items-center justify-center">
              <span className="text-white font-black text-sm">K</span>
            </div>
            <span className="font-extrabold text-xl text-blue-800 dark:text-blue-300">KonTak</span>
          </div>
        </div>
        <SidebarContent {...sidebarProps} />
      </aside>

      {/* Sidebar — mobil overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-50 flex flex-col w-72 bg-white dark:bg-gray-800 shadow-xl overflow-hidden h-screen">
            <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl gradient-bg flex items-center justify-center">
                  <span className="text-white font-black text-sm">K</span>
                </div>
                <span className="font-extrabold text-xl text-blue-800 dark:text-blue-300">KonTak</span>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 text-xl">✕</button>
            </div>
            <SidebarContent {...sidebarProps} />
          </aside>
        </div>
      )}

      {/* Ana içerik */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-4 sm:px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-9 h-9 flex items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300"
            >
              ☰
            </button>
            <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100">{SECTION_TITLE[section]}</h1>
          </div>
          <button
            onClick={() => navigate('ayarlar')}
            className="w-9 h-9 rounded-full gradient-bg flex items-center justify-center text-white text-sm font-bold hover:opacity-90 transition-opacity"
          >
            {initials}
          </button>
        </header>

        {/* Sayfa içeriği */}
        <main className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-12 h-12 border-4 border-blue-200 dark:border-blue-800 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
                <p className="text-gray-400 dark:text-gray-500 text-sm">Yükleniyor...</p>
              </div>
            </div>
          ) : (
            <>
              {section === 'takvim'         && <TakvimSection odalar={odalar} rezervasyonlar={rezervasyonlar} onNavigate={navigate} onAddReservation={openAddReservation} onEditReservation={openEditReservation} onKayitFormu={setKayitFormRez} kayitlar={kayitlar} />}
              {section === 'odalar'         && <OdalarSection odalar={odalar} odaTurleri={odaTurleri} rezervasyonlar={rezervasyonlar} uid={user.uid} planData={planData} onNavigate={navigate} />}
              {section === 'rezervasyonlar' && <RezervasyonlarSection odalar={odalar} rezervasyonlar={rezervasyonlar} kayitlar={kayitlar} bizName={bizName} search={rezSearch} onSearchChange={setRezSearch} filter={rezFilter} onFilterChange={setRezFilter} onAdd={() => openAddReservation()} onEdit={openEditReservation} onDelete={removeReservation} onKayitFormu={setKayitFormRez} />}
              {section === 'kayitlar'       && <KayitlarSection kayitlar={kayitlar} rezervasyonlar={rezervasyonlar} bizName={bizName} bizAddress={bizAddress} konaklamaKurallari={konaklamaKurallari} onYenidenGonder={setKayitFormRez} onDelete={removeKayit} />}
              {section === 'musteriler'     && <MusterilerSection rezervasyonlar={rezervasyonlar} kayitlar={kayitlar} uid={user.uid} />}
              {section === 'mali_rapor'     && <MaliRaporSection rezervasyonlar={rezervasyonlar} odalar={odalar} bizName={bizName} />}
              {section === 'airbnb'         && <AirbnbSection odalar={odalar} uid={user.uid} />}
              {section === 'premium'        && <PremiumSection planData={planData} />}
              {section === 'ayarlar'        && <AyarlarSection user={user} planData={planData} />}
            </>
          )}
        </main>
      </div>

      {formOpen && (
        <RezervasyonFormModal
          odalar={odalar}
          rezervasyonlar={rezervasyonlar}
          uid={user.uid}
          planData={planData}
          bizName={bizName}
          editing={formEditing}
          initialOverrides={formInitial}
          onClose={() => setFormOpen(false)}
          onNavigate={navigate}
        />
      )}

      {kayitFormRez && (
        <KayitFormuModal
          key={kayitFormRez.id}
          rezervasyon={kayitFormRez}
          odaIsim={odalar.find(o => o.id === kayitFormRez.odaId)?.isim ?? ''}
          bizName={bizName}
          bizAddress={bizAddress}
          konaklamaKurallari={konaklamaKurallari}
          uid={user.uid}
          existingKayit={kayitlar.find(k => k.rezervasyonId === kayitFormRez.id) ?? null}
          onClose={() => setKayitFormRez(null)}
        />
      )}
    </div>
  )
}
