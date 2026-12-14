import { useEffect, useRef, useState } from 'react'
import { updateProfile, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth'
import type { User } from 'firebase/auth'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { PlanData } from '../hooks/useFirestoreData'
import { useDarkMode } from '../hooks/useDarkMode'
import { PLAN_ADI } from '../lib/plan'
import { googleKullanicisi, hesabiVeVerileriSil, yenidenDogrula } from '../lib/hesapSilme'

const SIFRE_DEGISTI = 'Şifre başarıyla değiştirildi.'
const PLAN_BADGE: Record<string, string> = {
  free: 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300', starter: 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300',
  basic: 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300', pro: 'bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300', full: 'bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-300',
}

interface Props { user: User; planData: PlanData }

export default function AyarlarSection({ user, planData }: Props) {
  const { darkMode, setDarkMode } = useDarkMode()
  const [displayName, setDisplayName] = useState(user.displayName ?? '')
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')

  const [oldPass, setOldPass] = useState('')
  const [newPass, setNewPass] = useState('')
  const [passMsg, setPassMsg] = useState('')
  const [changingPass, setChangingPass] = useState(false)

  const [bizName, setBizName] = useState('')
  const [bizPhone, setBizPhone] = useState('')
  const [bizWhatsapp, setBizWhatsapp] = useState('')
  const [bizAddress, setBizAddress] = useState('')
  const [savingBiz, setSavingBiz] = useState(false)
  const [bizMsg, setBizMsg] = useState('')

  const [kurallar, setKurallar] = useState<string[]>([])
  const [yeniKural, setYeniKural] = useState('')
  const [savingKurallar, setSavingKurallar] = useState(false)
  const [kurallarMsg, setKurallarMsg] = useState('')

  // Kullanıcı bir bölümde değişiklik yapıp henüz kaydetmediyse, Firestore'dan gelen güncelleme
  // (ör. başka bir bölümün kaydedilmesi ya da mobilden gelen değişiklik) o bölümün üzerine yazmaz.
  const bizDegisti = useRef(false)
  const kurallarDegisti = useRef(false)

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'users', user.uid), snap => {
      const d = snap.data()
      if (!d) return
      if (!bizDegisti.current) {
        setBizName((d.bizName as string) || '')
        setBizPhone((d.bizPhone as string) || '')
        setBizWhatsapp((d.bizWhatsapp as string) || '')
        setBizAddress((d.bizAddress as string) || '')
      }
      if (!kurallarDegisti.current) {
        setKurallar((d.konaklamaKurallari as string[]) || [])
      }
    })
    return () => unsub()
  }, [user.uid])

  function bizAlaniniDegistir(setter: (v: string) => void) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      bizDegisti.current = true
      setBizMsg('')
      setter(e.target.value)
    }
  }

  async function saveBizDetails() {
    setSavingBiz(true)
    setBizMsg('')
    try {
      await setDoc(doc(db, 'users', user.uid), {
        bizName: bizName.trim(), bizPhone: bizPhone.trim(),
        bizWhatsapp: bizWhatsapp.trim(), bizAddress: bizAddress.trim(),
      }, { merge: true })
      bizDegisti.current = false
      setBizMsg('İşletme bilgileri kaydedildi.')
    } catch {
      setBizMsg('Hata oluştu.')
    } finally { setSavingBiz(false) }
  }

  function addKural() {
    if (!yeniKural.trim()) return
    kurallarDegisti.current = true
    setKurallarMsg('')
    setKurallar(k => [...k, yeniKural.trim()])
    setYeniKural('')
  }

  function removeKural(index: number) {
    kurallarDegisti.current = true
    setKurallarMsg('')
    setKurallar(k => k.filter((_, i) => i !== index))
  }

  async function saveKurallar() {
    setSavingKurallar(true)
    setKurallarMsg('')
    try {
      await setDoc(doc(db, 'users', user.uid), { konaklamaKurallari: kurallar }, { merge: true })
      kurallarDegisti.current = false
      setKurallarMsg('Kurallar kaydedildi.')
    } catch {
      setKurallarMsg('Hata oluştu.')
    } finally { setSavingKurallar(false) }
  }

  async function saveProfile() {
    if (!displayName.trim()) return
    setSaving(true)
    setSaveMsg('')
    try {
      await updateProfile(user, { displayName: displayName.trim() })
      setSaveMsg('Profil güncellendi.')
    } catch {
      setSaveMsg('Hata oluştu.')
    } finally { setSaving(false) }
  }

  async function changePassword() {
    if (!oldPass || newPass.length < 6) {
      setPassMsg('Yeni şifre en az 6 karakter olmalı.')
      return
    }
    setChangingPass(true)
    setPassMsg('')
    try {
      const cred = EmailAuthProvider.credential(user.email!, oldPass)
      await reauthenticateWithCredential(user, cred)
      await updatePassword(user, newPass)
      setPassMsg(SIFRE_DEGISTI)
      setOldPass(''); setNewPass('')
    } catch (e: unknown) {
      // Firebase'in yeni sürümleri yanlış şifrede 'auth/invalid-credential' döndürüyor
      const code = (e as { code?: string }).code
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') setPassMsg('Mevcut şifre yanlış.')
      else if (code === 'auth/too-many-requests') setPassMsg('Çok fazla deneme yapıldı. Biraz bekleyip tekrar deneyin.')
      else if (code === 'auth/weak-password') setPassMsg('Yeni şifre çok zayıf, en az 6 karakter olmalı.')
      else setPassMsg('Bir hata oluştu. İnternet bağlantınızı kontrol edip tekrar deneyin.')
    } finally { setChangingPass(false) }
  }

  const isGoogleUser = user.providerData.some(p => p.providerId === 'google.com')

  return (
    <div className="p-4 sm:p-6 max-w-lg mx-auto space-y-5">
      {/* Profil */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5 shadow-sm">
        <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-4">Profil Bilgileri</h3>
        <div className="flex items-center gap-4 mb-5">
          <div className="w-16 h-16 rounded-full gradient-bg flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
            {((user.displayName ?? user.email ?? 'KT').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2))}
          </div>
          <div>
            <p className="font-bold text-gray-900 dark:text-gray-100">{user.displayName || '—'}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
            <span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full font-semibold">
              {isGoogleUser ? 'Google Hesabı' : 'E-posta Hesabı'}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Ad Soyad</label>
            <input value={displayName} onChange={e => setDisplayName(e.target.value)}
              placeholder="Ad Soyad"
              className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">E-posta</label>
            <input value={user.email ?? ''} disabled
              className="w-full border border-gray-100 dark:border-gray-700 rounded-xl px-4 py-3 text-sm bg-gray-50 dark:bg-gray-900 text-gray-400 dark:text-gray-500 cursor-not-allowed" />
          </div>
        </div>

        {saveMsg && <p className={`text-sm mt-3 ${saveMsg.includes('Hata') ? 'text-red-500 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>{saveMsg}</p>}

        <button onClick={saveProfile} disabled={saving || !displayName.trim()}
          className="mt-4 w-full gradient-bg text-white font-semibold py-3 rounded-xl hover:opacity-90 disabled:opacity-50 text-sm">
          {saving ? 'Kaydediliyor...' : 'Kaydet'}
        </button>
      </div>

      {/* Şifre */}
      {!isGoogleUser && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5 shadow-sm">
          <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-4">Şifre Değiştir</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Mevcut Şifre</label>
              <input type="password" value={oldPass} onChange={e => setOldPass(e.target.value)}
                placeholder="Mevcut şifreniz"
                className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Yeni Şifre</label>
              <input type="password" value={newPass} onChange={e => setNewPass(e.target.value)}
                placeholder="En az 6 karakter"
                className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          {passMsg && <p className={`text-sm mt-3 ${passMsg === SIFRE_DEGISTI ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>{passMsg}</p>}
          <button onClick={changePassword} disabled={changingPass || !oldPass || newPass.length < 6}
            className="mt-4 w-full gradient-bg text-white font-semibold py-3 rounded-xl hover:opacity-90 disabled:opacity-50 text-sm">
            {changingPass ? 'Değiştiriliyor...' : 'Şifreyi Değiştir'}
          </button>
        </div>
      )}

      {/* İşletme Bilgileri */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5 shadow-sm">
        <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-4">🏢 İşletme Bilgileri</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">İşletme Adı</label>
            <input value={bizName} onChange={bizAlaniniDegistir(setBizName)}
              placeholder="İşletme adı"
              className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Telefon</label>
            <input type="tel" value={bizPhone} onChange={bizAlaniniDegistir(setBizPhone)}
              placeholder="Telefon numarası"
              className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">WhatsApp Hattı Numarası</label>
            <input type="tel" value={bizWhatsapp} onChange={bizAlaniniDegistir(setBizWhatsapp)}
              placeholder="WhatsApp numarası"
              className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Adres</label>
            <input value={bizAddress} onChange={bizAlaniniDegistir(setBizAddress)}
              placeholder="Adres"
              className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>
        {bizMsg && <p className={`text-sm mt-3 ${bizMsg.includes('Hata') ? 'text-red-500 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>{bizMsg}</p>}
        <button onClick={saveBizDetails} disabled={savingBiz}
          className="mt-4 w-full gradient-bg text-white font-semibold py-3 rounded-xl hover:opacity-90 disabled:opacity-50 text-sm">
          {savingBiz ? 'Kaydediliyor...' : 'Kaydet'}
        </button>
      </div>

      {/* Konaklama Kuralları */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5 shadow-sm">
        <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-4">📜 Konaklama Kuralları</h3>
        {kurallar.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500 mb-3">Henüz kural eklenmedi. Misafirleriniz için konaklama kuralları ekleyin.</p>
        ) : (
          <ul className="space-y-2 mb-3">
            {kurallar.map((kural, i) => (
              <li key={i} className="flex items-center gap-2 text-sm">
                <span className="font-bold text-blue-600 dark:text-blue-400 w-5 flex-shrink-0">{i + 1}.</span>
                <span className="flex-1 text-gray-700 dark:text-gray-300">{kural}</span>
                <button onClick={() => removeKural(i)} className="text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 text-xs font-semibold flex-shrink-0">Sil</button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center gap-2">
          <input value={yeniKural} onChange={e => setYeniKural(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addKural() } }}
            placeholder="Yeni kural ekle"
            className="flex-1 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <button onClick={addKural} className="w-11 h-11 flex-shrink-0 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-bold hover:bg-gray-200 dark:hover:bg-gray-600">+</button>
        </div>
        {kurallarMsg && <p className={`text-sm mt-3 ${kurallarMsg.includes('Hata') ? 'text-red-500 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>{kurallarMsg}</p>}
        <button onClick={saveKurallar} disabled={savingKurallar}
          className="mt-4 w-full gradient-bg text-white font-semibold py-3 rounded-xl hover:opacity-90 disabled:opacity-50 text-sm">
          {savingKurallar ? 'Kaydediliyor...' : 'Kuralları Kaydet'}
        </button>
      </div>

      {/* Plan bilgisi */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5 shadow-sm">
        <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-3">Mevcut Plan</h3>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-gray-900 dark:text-gray-100">
              {PLAN_ADI[planData.plan] ?? planData.plan} Plan
              {planData.isOnTrial ? ' (Deneme)' : ''}
            </p>
            {planData.isOnTrial && (
              <p className="text-sm text-orange-600 dark:text-orange-400 font-semibold">⏳ {planData.trialDaysLeft} gün kaldı</p>
            )}
            {!planData.isOnTrial && planData.planEndMs > 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Bitiş: {new Date(planData.planEndMs).toLocaleDateString('tr-TR')}
              </p>
            )}
            {planData.sureDoldu && (
              <p className="text-sm text-red-600 dark:text-red-400 font-semibold">Paket süresi doldu</p>
            )}
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Kalan rezervasyon hakkı: <b>{planData.kalanHak === Infinity ? 'Sınırsız' : planData.kalanHak}</b>
            </p>
          </div>
          <span className={`text-xs px-3 py-1.5 rounded-full font-bold ${PLAN_BADGE[planData.plan] ?? 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}>
            {(PLAN_ADI[planData.plan] ?? planData.plan).toLocaleUpperCase('tr-TR')}
          </span>
        </div>
        {planData.plan === 'free' && (
          <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Premium'a geçerek:</p>
            <ul className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
              <li>✅ Mali rapor & analitik</li>
              <li>✅ Daha fazla oda</li>
              <li>✅ Daha fazla rezervasyon hakkı</li>
              <li>✅ Öncelikli destek</li>
            </ul>
          </div>
        )}
      </div>

      {/* Görünüm */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5 shadow-sm">
        <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-4">🌓 Görünüm</h3>
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Karanlık Mod</span>
          <span className="relative inline-block w-11 h-6 flex-shrink-0">
            <input
              type="checkbox"
              checked={darkMode}
              onChange={e => setDarkMode(e.target.checked)}
              className="peer sr-only"
            />
            <span className="absolute inset-0 rounded-full bg-gray-200 dark:bg-gray-600 peer-checked:bg-blue-600 transition-colors" />
            <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white dark:bg-gray-800 shadow transition-transform peer-checked:translate-x-5" />
          </span>
        </label>
      </div>

      {/* Uygulama hakkında */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5 shadow-sm">
        <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-3">Uygulama Hakkında</h3>
        <div className="space-y-1 text-sm text-gray-500 dark:text-gray-400">
          <p>KonTak Rezervasyon Yönetimi</p>
          <p>Versiyon 1.0.0</p>
        </div>
      </div>

      <HesabiSilKarti user={user} />
    </div>
  )
}

function HesabiSilKarti({ user }: { user: User }) {
  const [acik, setAcik] = useState(false)
  const [onay, setOnay] = useState('')
  const [sifre, setSifre] = useState('')
  const [siliniyor, setSiliniyor] = useState(false)
  const [hata, setHata] = useState('')
  const google = googleKullanicisi(user)
  const hazir = ['SİL', 'SIL'].includes(onay.trim().toLocaleUpperCase('tr-TR')) && (google || sifre.length > 0)

  async function sil() {
    setSiliniyor(true)
    setHata('')
    try {
      await yenidenDogrula(user, sifre)
    } catch (e: unknown) {
      const code = (e as { code?: string }).code
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') setHata('Şifre yanlış.')
      else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') setHata('Google doğrulaması iptal edildi.')
      else if (code === 'auth/user-mismatch') setHata('Farklı bir Google hesabı seçtiniz. Bu hesapla doğrulayın.')
      else if (code === 'auth/too-many-requests') setHata('Çok fazla deneme yapıldı. Biraz bekleyip tekrar deneyin.')
      else setHata('Doğrulama başarısız. İnternet bağlantınızı kontrol edip tekrar deneyin.')
      setSiliniyor(false)
      return
    }
    try {
      await hesabiVeVerileriSil(user)
      alert('Hesabınız ve tüm verileriniz silindi.')
      window.location.replace('/')
    } catch {
      setHata('Silme sırasında bir hata oluştu. Sayfayı yenileyip tekrar deneyin; sorun sürerse destek.kontak@gmail.com adresine yazın.')
      setSiliniyor(false)
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-red-200 dark:border-red-900 p-5 shadow-sm">
      <h3 className="font-bold text-red-600 dark:text-red-400 mb-2">Hesabı Sil</h3>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Hesabınız; tüm odalarınız, rezervasyonlarınız, müşteri bilgileriniz, kayıt formlarınız ve paketiniz ile
        birlikte kalıcı olarak silinir. Bu işlem geri alınamaz, kalan paket hakları iade edilmez.
      </p>
      {!acik ? (
        <button onClick={() => { setAcik(true); setOnay(''); setSifre(''); setHata('') }}
          className="mt-4 w-full border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 font-semibold py-3 rounded-xl hover:bg-red-50 dark:hover:bg-red-950 text-sm">
          Hesabımı Sil
        </button>
      ) : (
        <div className="mt-4 space-y-3">
          {!google && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Şifreniz</label>
              <input type="password" value={sifre} onChange={e => setSifre(e.target.value)} disabled={siliniyor}
                placeholder="Güvenlik için şifrenizi girin"
                className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500" />
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Onaylamak için <b>SİL</b> yazın</label>
            <input value={onay} onChange={e => setOnay(e.target.value)} disabled={siliniyor}
              className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500" />
          </div>
          {google && <p className="text-xs text-gray-400 dark:text-gray-500">Silmeden önce güvenlik için Google hesabınızla tekrar doğrulama penceresi açılacak.</p>}
          {hata && <p className="text-sm text-red-500 dark:text-red-400">{hata}</p>}
          <div className="flex gap-2">
            <button onClick={() => setAcik(false)} disabled={siliniyor}
              className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold py-3 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 text-sm">
              Vazgeç
            </button>
            <button onClick={sil} disabled={!hazir || siliniyor}
              className="flex-1 bg-red-600 text-white font-semibold py-3 rounded-xl hover:bg-red-700 disabled:opacity-50 text-sm">
              {siliniyor ? 'Siliniyor...' : 'Kalıcı Olarak Sil'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
