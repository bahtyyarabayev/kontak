package com.example.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.database.AppDatabase
import com.example.data.model.KayitModel
import com.example.data.model.OdaModel
import com.example.data.model.PlanPricing
import com.example.data.model.RezervasyonModel
import com.example.data.model.User
import com.example.data.remote.FirebaseSyncService
import com.example.data.repository.BookingRepository
import android.content.Context
import com.example.ui.navigation.Screen
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.example.notifications.DailyReminderWorker
import java.util.Calendar
import java.util.UUID
import java.util.concurrent.TimeUnit

enum class MenuSection {
    TAKVIUM,
    ODALAR,
    REZERVASYONLAR,
    MUSTERILER,
    MALI_RAPOR,
    KAYITLAR,
    AIRBNB,
    PREMIUM,
    AYARLAR
}

data class AirbnbEntry(
    val odaId: String,
    val uid: String,
    val startMs: Long,
    val endMs: Long,
    val summary: String
)

class BookingViewModel(application: Application) : AndroidViewModel(application) {

    private val prefs = application.getSharedPreferences("rezervasyon_prefs", Context.MODE_PRIVATE)

    private val database = AppDatabase.getDatabase(application)
    private val repository = BookingRepository(
        database.userDao(),
        database.odaDao(),
        database.rezervasyonDao()
    )

    private val auth = FirebaseAuth.getInstance()
    private val firebase = FirebaseSyncService()

    private var odaListener: ListenerRegistration? = null
    private var rezListener: ListenerRegistration? = null
    private var planListener: ListenerRegistration? = null
    private var pricingListener: ListenerRegistration? = null

    private val _pricing = MutableStateFlow(
        mapOf(
            "starter" to PlanPricing(229, 2290, "🎁 7 Gün Ücretsiz"),
            "basic" to PlanPricing(379, 3790, "POPÜLER"),
            "pro" to PlanPricing(529, 5290, ""),
            "full" to PlanPricing(699, 6990, "EN İYİ DEĞER")
        )
    )
    val pricing: StateFlow<Map<String, PlanPricing>> = _pricing

    private val _currentUser = MutableStateFlow<User?>(null)
    val currentUser: StateFlow<User?> = _currentUser

    private val _currentScreen = MutableStateFlow<Screen>(Screen.Login)
    val currentScreen: StateFlow<Screen> = _currentScreen

    private val _isAuthReady = MutableStateFlow(false)
    val isAuthReady: StateFlow<Boolean> = _isAuthReady

    private val _authError = MutableStateFlow<String?>(null)
    val authError: StateFlow<String?> = _authError

    private val _authLoading = MutableStateFlow(false)
    val authLoading: StateFlow<Boolean> = _authLoading

    private val _currentMenuSection = MutableStateFlow(MenuSection.TAKVIUM)
    val currentMenuSection: StateFlow<MenuSection> = _currentMenuSection

    private val _darkMode = MutableStateFlow(prefs.getBoolean("dark_mode", false))
    val darkMode: StateFlow<Boolean> = _darkMode

    private val _language = MutableStateFlow(prefs.getString("app_language", "tr") ?: "tr")
    val language: StateFlow<String> = _language

    fun setLanguage(lang: String) {
        prefs.edit().putString("app_language", lang).apply()
        _language.value = lang
    }

    private val _plan = MutableStateFlow(prefs.getString("plan", "free") ?: "free")
    val plan: StateFlow<String> = _plan

    private val TRIAL_MS = 7L * 24 * 60 * 60 * 1000L
    private val UCRETSIZ_HAK = 15L

    private val _isOnTrial = MutableStateFlow(false)
    val isOnTrial: StateFlow<Boolean> = _isOnTrial

    private val _trialDaysLeft = MutableStateFlow(0)
    val trialDaysLeft: StateFlow<Int> = _trialDaysLeft

    private val _trialExpiredPlanId = MutableStateFlow(prefs.getString("trial_expired_plan", "") ?: "")
    val trialExpiredPlanId: StateFlow<String> = _trialExpiredPlanId

    private val _trialUsed = MutableStateFlow(prefs.getBoolean("trial_used", false))
    val trialUsed: StateFlow<Boolean> = _trialUsed

    private val _planEndMs = MutableStateFlow(prefs.getLong("plan_end_ms", 0L))
    val planEndMs: StateFlow<Long> = _planEndMs

    private val _pendingDowngrade = MutableStateFlow(prefs.getBoolean("pending_downgrade", false))
    val pendingDowngrade: StateFlow<Boolean> = _pendingDowngrade

    private fun checkPlanExpiry() {
        if (!_isOnTrial.value && kayitliPlan.isNotEmpty()) paketSuresiniKontrolEt(kayitliPlan, _planEndMs.value)
        val endMs = prefs.getLong("plan_end_ms", 0L)
        val isPendingDowngrade = prefs.getBoolean("pending_downgrade", false)
        if (endMs == 0L || !isPendingDowngrade) return
        if (System.currentTimeMillis() >= endMs) {
            prefs.edit()
                .putString("plan", "free")
                .putLong("plan_end_ms", 0L)
                .putBoolean("pending_downgrade", false)
                .apply()
            _plan.value = "free"
            _planEndMs.value = 0L
            _pendingDowngrade.value = false
            val uid = auth.currentUser?.uid ?: return
            viewModelScope.launch { try { firebase.savePlan(uid, "free") } catch (_: Exception) {} }
        }
    }

    private fun checkAndUpdateTrial() {
        val startMs = prefs.getLong("trial_start_ms", 0L)
        val trialPlan = prefs.getString("trial_plan_id", "") ?: ""
        if (trialPlan.isEmpty() || startMs == 0L) {
            _isOnTrial.value = false
            _trialDaysLeft.value = 0
            return
        }
        val elapsed = System.currentTimeMillis() - startMs
        if (elapsed >= TRIAL_MS) {
            prefs.edit()
                .putString("plan", "free")
                .remove("trial_start_ms")
                .remove("trial_plan_id")
                .putString("trial_expired_plan", trialPlan)
                .apply()
            _plan.value = "free"
            _isOnTrial.value = false
            _trialDaysLeft.value = 0
            _trialExpiredPlanId.value = trialPlan
        } else {
            val msLeft = TRIAL_MS - elapsed
            val daysLeft = kotlin.math.ceil(msLeft.toDouble() / (24 * 60 * 60 * 1000L)).toInt().coerceAtLeast(1)
            _isOnTrial.value = true
            _trialDaysLeft.value = daysLeft
        }
    }

    fun startTrial(planId: String) {
        if (_trialUsed.value) return
        val startMs = System.currentTimeMillis()
        prefs.edit()
            .putString("plan", planId)
            .putLong("trial_start_ms", startMs)
            .putString("trial_plan_id", planId)
            .putBoolean("trial_used", true)
            .remove("trial_expired_plan")
            .apply()
        _plan.value = planId
        _isOnTrial.value = true
        _trialDaysLeft.value = 7
        _trialExpiredPlanId.value = ""
        _trialUsed.value = true
        val uid = auth.currentUser?.uid ?: return
        viewModelScope.launch { try { firebase.savePlan(uid, planId, isOnTrial = true, trialStartMs = startMs) } catch (_: Exception) {} }
    }

    fun requestDowngrade() {
        val endMs = _planEndMs.value
        val uid = auth.currentUser?.uid
        if (endMs <= 0L || endMs <= System.currentTimeMillis()) {
            prefs.edit()
                .putString("plan", "free")
                .putLong("plan_end_ms", 0L)
                .putBoolean("pending_downgrade", false)
                .apply()
            _plan.value = "free"
            _planEndMs.value = 0L
            _pendingDowngrade.value = false
            if (uid != null) {
                viewModelScope.launch { try { firebase.savePlan(uid, "free") } catch (_: Exception) {} }
            }
        } else {
            prefs.edit().putBoolean("pending_downgrade", true).apply()
            _pendingDowngrade.value = true
            if (uid != null) {
                viewModelScope.launch { try { firebase.savePlan(uid, _plan.value, isOnTrial = false, planEndMs = endMs) } catch (_: Exception) {} }
            }
        }
    }

    fun odaLimit(): Int = when (_plan.value) {
        "free"                              -> 3
        "starter"                           -> 10
        "basic"                             -> 20
        "pro"                               -> 30
        "full", "pro_yearly", "pro_monthly" -> Int.MAX_VALUE
        else                                -> 3
    }

    fun isPro(): Boolean = _plan.value != "free"

    fun canAddOda(): Boolean = _odalar.value.size < odaLimit()

    // ─── Paket (kontör) sistemi — web'deki lib/plan.ts ile aynı kurallar ─────────
    // Her paket rezervasyon hakkı ekler, haklar birikir. Süre en son alınan paketten başlar
    // (aylık 30 gün, yıllık 1 yıl); süre dolunca kalan hak yanar ve plan ücretsize döner.
    // rezervasyonHakki alanı olmayan kullanıcılar eski sistemdedir: ücretli ise sınırsız devam eder,
    // ücretsiz ise toplam 15 hakkı vardır.
    private val _rezervasyonHakki = MutableStateFlow<Long?>(null)
    val rezervasyonHakki: StateFlow<Long?> = _rezervasyonHakki
    private val _kullanilanRezervasyon = MutableStateFlow(0L)
    val kullanilanRezervasyon: StateFlow<Long> = _kullanilanRezervasyon
    private var kayitliPlan = ""  // Firestore'da yazan plan (süre dolunca _plan yerelde 'free' olur)
    private val _paketSuresiDoldu = MutableStateFlow(false)
    val paketSuresiDoldu: StateFlow<Boolean> = _paketSuresiDoldu

    fun kullanilanHak(): Long = maxOf(_kullanilanRezervasyon.value, _rezervasyonlar.value.size.toLong())

    /** Kalan rezervasyon hakkı; Long.MAX_VALUE = sınırsız. */
    fun kalanRezervasyonHakki(): Long {
        if (_isOnTrial.value) return Long.MAX_VALUE
        val kullanilan = kullanilanHak()
        val hak = _rezervasyonHakki.value
        val plan = _plan.value
        return when {
            hak == null && plan != "free" -> Long.MAX_VALUE
            plan == "free" -> maxOf(0L, UCRETSIZ_HAK - kullanilan)
            plan == "full" -> Long.MAX_VALUE
            else -> maxOf(0L, (hak ?: UCRETSIZ_HAK) - kullanilan)
        }
    }

    fun canAddRezervasyon(): Boolean = kalanRezervasyonHakki() > 0

    /** Müşteriler menüsünden düzenleme: ad/telefon o müşterinin tüm rezervasyonlarına ve kayıt formlarına uygulanır. */
    fun musteriBilgisiGuncelle(rezIds: List<String>, adSoyad: String, telefon: String, onDone: (Boolean) -> Unit) {
        val uid = auth.currentUser?.uid ?: return onDone(false)
        val parcalar = adSoyad.trim().split(Regex("\\s+"))
        val soyad = if (parcalar.size > 1) parcalar.last() else ""
        val ad = if (parcalar.size > 1) parcalar.dropLast(1).joinToString(" ") else parcalar.first()
        val kayitIds = _kayitlar.value.filter { it.rezervasyonId in rezIds }.map { it.id }
        viewModelScope.launch {
            val ok = try {
                firebase.musteriBilgisiGuncelle(uid, rezIds, kayitIds, ad, soyad, telefon.trim())
                true
            } catch (_: Exception) { false }
            onDone(ok)
        }
    }

    /** Yeni sistemdeki (hak alanı olan) kullanıcının paket süresi dolduysa planı yerelde ücretsize çeker; Firestore'a yazmaz. */
    private fun paketSuresiniKontrolEt(kayitliPlan: String, planEndMs: Long) {
        val doldu = _rezervasyonHakki.value != null && kayitliPlan != "free" &&
            planEndMs > 0L && System.currentTimeMillis() >= planEndMs
        _paketSuresiDoldu.value = doldu
        if (doldu) {
            _plan.value = "free"
            prefs.edit().putString("plan", "free").apply()
        }
    }

    fun findCustomerByPhone(phone: String): RezervasyonModel? {
        if (phone.length < 7) return null
        return _rezervasyonlar.value
            .filter { it.telefonNo.trim() == phone.trim() && it.musteriAdi.isNotBlank() }
            .maxByOrNull { it.girisTarihiMs }
    }

    fun findCustomersByNamePrefix(query: String): List<RezervasyonModel> {
        val trLocale = java.util.Locale.forLanguageTag("tr")
        val q = query.trim().lowercase(trLocale)
        if (q.length < 2) return emptyList()
        return _rezervasyonlar.value
            .filter {
                it.musteriAdi.isNotBlank() &&
                    "${it.musteriAdi} ${it.musteriSoyadi}".trim().lowercase(trLocale).startsWith(q)
            }
            .distinctBy { "${it.musteriAdi.lowercase(trLocale)} ${it.musteriSoyadi.lowercase(trLocale)}".trim() + it.telefonNo.trim() }
            .sortedByDescending { it.girisTarihiMs }
            .take(5)
    }

    private fun dayStart(ms: Long): Long {
        val cal = Calendar.getInstance()
        cal.timeInMillis = ms
        cal.set(Calendar.HOUR_OF_DAY, 0)
        cal.set(Calendar.MINUTE, 0)
        cal.set(Calendar.SECOND, 0)
        cal.set(Calendar.MILLISECOND, 0)
        return cal.timeInMillis
    }

    fun hasDateConflict(odaId: String, girisTarihiMs: Long, cikisTarihiMs: Long, excludeId: String = ""): Boolean {
        val girisGun = dayStart(girisTarihiMs)
        val cikisGun = dayStart(cikisTarihiMs)
        return _rezervasyonlar.value.any { rez ->
            rez.odaId == odaId &&
            rez.id != excludeId &&
            girisGun < dayStart(rez.cikisTarihiMs) &&
            cikisGun > dayStart(rez.girisTarihiMs)
        }
    }

    private val _bizName = MutableStateFlow(prefs.getString("biz_name", "") ?: "")
    val bizName: StateFlow<String> = _bizName

    private val _bizPhone = MutableStateFlow(prefs.getString("biz_phone", "") ?: "")
    val bizPhone: StateFlow<String> = _bizPhone

    private val _bizAddress = MutableStateFlow(prefs.getString("biz_address", "") ?: "")
    val bizAddress: StateFlow<String> = _bizAddress

    private val _bizWhatsappNo = MutableStateFlow(prefs.getString("biz_whatsapp", "") ?: "")
    val bizWhatsappNo: StateFlow<String> = _bizWhatsappNo

    private val _konaklamaKurallari = MutableStateFlow<List<String>>(emptyList())
    val konaklamaKurallari: StateFlow<List<String>> = _konaklamaKurallari

    private val _kayitlar = MutableStateFlow<List<KayitModel>>(emptyList())
    val kayitlar: StateFlow<List<KayitModel>> = _kayitlar

    private var kayitlarListener: com.google.firebase.firestore.ListenerRegistration? = null

    private val _notificationsEnabled = MutableStateFlow(prefs.getBoolean("notif_enabled", true))
    val notificationsEnabled: StateFlow<Boolean> = _notificationsEnabled

    private val _whatsappEnabled = MutableStateFlow(prefs.getBoolean("whatsapp_enabled", false))
    val whatsappEnabled: StateFlow<Boolean> = _whatsappEnabled

    private val _airbnbUrls = MutableStateFlow<Map<String, String>>(emptyMap())
    val airbnbUrls: StateFlow<Map<String, String>> = _airbnbUrls

    private val _airbnbReservations = MutableStateFlow<List<AirbnbEntry>>(emptyList())
    val airbnbReservations: StateFlow<List<AirbnbEntry>> = _airbnbReservations

    // Firestore'daki (web veya mobil senkronundan gelen) Airbnb dolu günleri, oda id → dönemler
    private val _airbnbDolular = MutableStateFlow<Map<String, List<com.example.data.model.AirbnbDolu>>>(emptyMap())
    val airbnbDolular: StateFlow<Map<String, List<com.example.data.model.AirbnbDolu>>> = _airbnbDolular

    private var airbnbOtomatikKontrolEdildi = false

    private val _airbnbSyncing = MutableStateFlow(false)
    val airbnbSyncing: StateFlow<Boolean> = _airbnbSyncing

    private val _airbnbLastSyncMs = MutableStateFlow(prefs.getLong("airbnb_last_sync", 0L))
    val airbnbLastSyncMs: StateFlow<Long> = _airbnbLastSyncMs

    fun toggleWhatsapp() {
        val newVal = !_whatsappEnabled.value
        _whatsappEnabled.value = newVal
        prefs.edit().putBoolean("whatsapp_enabled", newVal).apply()
    }

    val consentGiven: Boolean
        get() = prefs.getBoolean("consent_terms", false) && prefs.getBoolean("consent_kvkk", false)

    val consentMarketing: Boolean
        get() = prefs.getBoolean("consent_marketing", false)

    fun saveConsent(terms: Boolean, kvkk: Boolean, marketing: Boolean) {
        prefs.edit()
            .putBoolean("consent_terms", terms)
            .putBoolean("consent_kvkk", kvkk)
            .putBoolean("consent_marketing", marketing)
            .putLong("consent_date", System.currentTimeMillis())
            .putString("consent_version", "1.0")
            .apply()
    }

    private val _selectedYear = MutableStateFlow(Calendar.getInstance().get(Calendar.YEAR))
    val selectedYear: StateFlow<Int> = _selectedYear

    private val _selectedMonth = MutableStateFlow(Calendar.getInstance().get(Calendar.MONTH) + 1)
    val selectedMonth: StateFlow<Int> = _selectedMonth

    private val _odalar = MutableStateFlow<List<OdaModel>>(emptyList())
    val odalar: StateFlow<List<OdaModel>> = _odalar

    private val _rezervasyonlar = MutableStateFlow<List<RezervasyonModel>>(emptyList())
    val rezervasyonlar: StateFlow<List<RezervasyonModel>> = _rezervasyonlar

    init {
        pricingListener = firebase.listenPricing { map -> _pricing.value = map }
        checkAndUpdateTrial()
        checkPlanExpiry()
        viewModelScope.launch {
            while (true) {
                kotlinx.coroutines.delay(60 * 60 * 1000L)
                checkAndUpdateTrial()
                checkPlanExpiry()
            }
        }
        val firebaseUser = auth.currentUser
        if (firebaseUser == null && !prefs.getBoolean("onboarding_shown", false)) {
            _currentScreen.value = Screen.Onboarding
        }
        if (firebaseUser != null) {
            viewModelScope.launch {
                var user = repository.getUserById(firebaseUser.uid)
                if (user == null) {
                    user = User(
                        id = firebaseUser.uid,
                        isim = firebaseUser.displayName
                            ?: firebaseUser.email?.substringBefore("@")
                            ?: "Kullanıcı",
                        email = firebaseUser.email ?: ""
                    )
                    repository.insertUser(user)
                }
                onUserLoggedIn(user)
                _isAuthReady.value = true
            }
        } else {
            _isAuthReady.value = true
        }
    }

    fun navigateTo(screen: Screen) {
        _currentScreen.value = screen
    }

    fun completeOnboarding() {
        prefs.edit().putBoolean("onboarding_shown", true).apply()
        _isAuthReady.value = false
        _currentScreen.value = Screen.Login
        viewModelScope.launch {
            kotlinx.coroutines.delay(1200)
            _isAuthReady.value = true
        }
    }

    fun navigateBack() {
        _currentScreen.value = Screen.Home
    }

    /** Takvim kesintisiz kaydırılırken görünür aya göre başlığı günceller (ay+yıl birlikte). */
    fun setMonthYear(month: Int, year: Int) {
        if (_selectedMonth.value != month) _selectedMonth.value = month
        if (_selectedYear.value != year) _selectedYear.value = year
    }

    fun nextMonth() {
        if (_selectedMonth.value == 12) {
            _selectedMonth.value = 1
            _selectedYear.value += 1
        } else {
            _selectedMonth.value += 1
        }
    }

    fun prevMonth() {
        if (_selectedMonth.value == 1) {
            _selectedMonth.value = 12
            _selectedYear.value -= 1
        } else {
            _selectedMonth.value -= 1
        }
    }

    fun clearAuthError() {
        _authError.value = null
    }

    fun handleLogin(email: String, password: String) {
        val normalizedEmail = email.trim().lowercase()
        if (normalizedEmail.isEmpty() || password.isEmpty()) {
            _authError.value = "E-posta ve şifre gereklidir"
            return
        }
        _authLoading.value = true
        _authError.value = null
        viewModelScope.launch {
            try {
                auth.signInWithEmailAndPassword(normalizedEmail, password).await()
            } catch (e: Exception) {
                _authError.value = when {
                    e.message?.contains("INVALID_CREDENTIAL") == true ||
                    e.message?.contains("wrong-password") == true ||
                    e.message?.contains("user-not-found") == true ||
                    e.message?.contains("no user record") == true ->
                        "E-posta veya şifre hatalı."
                    e.message?.contains("network") == true ->
                        "İnternet bağlantınızı kontrol edin."
                    else -> "Giriş başarısız. Lütfen tekrar deneyin."
                }
                _authLoading.value = false
                return@launch
            }
            _authLoading.value = false
            afterAuth(isNew = false)
        }
    }

    fun handleRegister(email: String, password: String, name: String) {
        val normalizedEmail = email.trim().lowercase()
        if (normalizedEmail.isEmpty() || password.isEmpty() || name.trim().isEmpty()) {
            _authError.value = "Tüm alanları doldurunuz"
            return
        }
        if (password.length < 6) {
            _authError.value = "Şifre en az 6 karakter olmalıdır"
            return
        }
        _authLoading.value = true
        _authError.value = null
        viewModelScope.launch {
            try {
                auth.createUserWithEmailAndPassword(normalizedEmail, password).await()
            } catch (e: com.google.firebase.auth.FirebaseAuthUserCollisionException) {
                _authError.value = "Bu e-posta zaten kayıtlı. Giriş Yap sekmesini kullanın."
                _authLoading.value = false
                return@launch
            } catch (e: com.google.firebase.auth.FirebaseAuthWeakPasswordException) {
                _authError.value = "Şifre en az 6 karakter olmalıdır."
                _authLoading.value = false
                return@launch
            } catch (e: Exception) {
                _authError.value = "Kayıt başarısız. İnternetinizi kontrol edin."
                _authLoading.value = false
                return@launch
            }
            _authLoading.value = false
            afterAuth(isNew = true, name = name.trim())
        }
    }

    fun handleGoogleSignInResult(task: com.google.android.gms.tasks.Task<com.google.android.gms.auth.api.signin.GoogleSignInAccount>) {
        _authLoading.value = true
        _authError.value = null
        viewModelScope.launch {
            try {
                val account = task.getResult(com.google.android.gms.common.api.ApiException::class.java)
                val credential = com.google.firebase.auth.GoogleAuthProvider.getCredential(account.idToken, null)
                auth.signInWithCredential(credential).await()
                _authLoading.value = false
                afterAuth(name = account.displayName ?: "")
            } catch (e: Exception) {
                _authError.value = "Google ile giriş başarısız."
                _authLoading.value = false
            }
        }
    }

    private suspend fun afterAuth(isNew: Boolean = false, name: String = "") {
        val firebaseUser = auth.currentUser ?: run {
            _authError.value = "Giriş başarısız"
            return
        }
        val uid = firebaseUser.uid
        val userEmail = firebaseUser.email ?: ""
        val existingUser = repository.getUserById(uid)
        val metadata = firebaseUser.metadata
        val isBrandNewAccount = metadata != null && metadata.creationTimestamp == metadata.lastSignInTimestamp
        val isNewUser = isNew || isBrandNewAccount
        val user = User(
            id = uid,
            isim = name.ifEmpty { existingUser?.isim ?: userEmail.substringBefore("@") },
            email = userEmail
        )
        repository.insertUser(user)
        viewModelScope.launch { try { firebase.saveProfile(uid, user.isim, userEmail) } catch (_: Exception) {} }
        if (isNewUser) {
            // Yeni cihazda Room DB boş olsa bile Firestore'da işletme profili mevcut olabilir.
            // Çıkış yapıp hemen tekrar giriş yapıldığında auth token henüz oturmamış olabileceğinden
            // Firestore sorgusu başarısız/boş dönebilir; bu durumda daha önce kaydedilmiş yerel
            // önbelleği (sign-out ile temizlenmez) yedek kaynak olarak kullanıyoruz.
            val firestoreData = try { firebase.fetchPlanData(uid) } catch (_: Exception) { null }
            val firestoreBizName = firestoreData?.get("bizName") as? String ?: ""
            val cachedBizName = prefs.getString("biz_name", "") ?: ""
            if (firestoreBizName.isNotBlank()) {
                applyBizDetailsFromData(firestoreData!!)
                onUserLoggedIn(user)
            } else if (cachedBizName.isNotBlank()) {
                onUserLoggedIn(user)
            } else {
                _currentUser.value = user
                startFirestoreListeners(uid)
                _currentScreen.value = Screen.BusinessProfile
            }
        } else {
            onUserLoggedIn(user)
        }
    }

    fun updateUserName(newName: String) {
        val user = _currentUser.value ?: return
        val updated = user.copy(isim = newName.trim())
        viewModelScope.launch {
            repository.insertUser(updated)
            _currentUser.value = updated
            try { firebase.saveProfile(user.id, newName.trim(), user.email) } catch (_: Exception) {}
        }
    }

    fun handleSignOut() {
        auth.signOut()
        odaListener?.remove()
        rezListener?.remove()
        planListener?.remove()
        odaListener = null
        rezListener = null
        planListener = null
        _currentUser.value = null
        _odalar.value = emptyList()
        _rezervasyonlar.value = emptyList()
        _currentScreen.value = Screen.Login
    }

    enum class HesapSilmeSonucu { BASARILI, TEKRAR_GIRIS_GEREKLI, HATA }

    /**
     * Hesabı ve tüm verileri kalıcı olarak siler. Firebase Auth hesap silmeyi sadece son birkaç
     * dakika içinde giriş yapılmışsa kabul eder; giriş eskiyse HİÇBİR ŞEY silinmeden oturum kapatılır
     * ve kullanıcıdan tekrar giriş yapması istenir (verisi silinmiş ama hesabı açık kalmış kullanıcı olmasın).
     */
    fun hesabiSil(onSonuc: (HesapSilmeSonucu) -> Unit) {
        val firebaseUser = auth.currentUser ?: return
        viewModelScope.launch {
            try {
                val girisSn = firebaseUser.getIdToken(false).await().authTimestamp
                if (System.currentTimeMillis() / 1000 - girisSn > 4 * 60) {
                    handleSignOut()
                    onSonuc(HesapSilmeSonucu.TEKRAR_GIRIS_GEREKLI)
                    return@launch
                }
                odaListener?.remove()
                rezListener?.remove()
                planListener?.remove()
                kayitlarListener?.remove()
                kayitlarListener = null
                firebase.hesabinTumVerileriniSil(firebaseUser.uid)
                firebaseUser.delete().await()
                withContext(Dispatchers.IO) { database.clearAllTables() }
                // Tanıtım ekranı ve dil tercihi cihaza ait, hesapla birlikte silinmez
                val onboarding = prefs.getBoolean("onboarding_shown", false)
                val dil = prefs.getString("app_language", null)
                val editor = prefs.edit().clear().putBoolean("onboarding_shown", onboarding)
                if (dil != null) editor.putString("app_language", dil)
                editor.apply()
                handleSignOut()
                onSonuc(HesapSilmeSonucu.BASARILI)
            } catch (e: Exception) {
                handleSignOut()
                onSonuc(if (e is com.google.firebase.auth.FirebaseAuthRecentLoginRequiredException)
                    HesapSilmeSonucu.TEKRAR_GIRIS_GEREKLI else HesapSilmeSonucu.HATA)
            }
        }
    }

    private fun applyPlanData(data: Map<String, Any>) {
        val plan = data["plan"] as? String ?: return
        val isOnTrial = data["isOnTrial"] as? Boolean ?: false
        val trialStartMs = data["trialStartMs"] as? Long ?: 0L
        val trialUsed = data["trialUsed"] as? Boolean ?: false
        val planEndMs = data["planEndMs"] as? Long ?: 0L
        kayitliPlan = plan
        _rezervasyonHakki.value = (data["rezervasyonHakki"] as? Number)?.toLong()
        _kullanilanRezervasyon.value = (data["kullanilanRezervasyon"] as? Number)?.toLong() ?: 0L

        if (trialUsed) {
            prefs.edit().putBoolean("trial_used", true).apply()
            _trialUsed.value = true
        }

        if (isOnTrial && trialStartMs > 0L) {
            prefs.edit()
                .putString("plan", plan)
                .putLong("trial_start_ms", trialStartMs)
                .putString("trial_plan_id", plan)
                .putBoolean("trial_used", true)
                .remove("trial_expired_plan")
                .apply()
            _plan.value = plan
            checkAndUpdateTrial()
        } else {
            val planChanged = plan != _plan.value
            val editor = prefs.edit()
                .putString("plan", plan)
                .putLong("plan_end_ms", planEndMs)
                .remove("trial_start_ms")
                .remove("trial_plan_id")
            if (planChanged) {
                editor.putBoolean("pending_downgrade", false)
                _pendingDowngrade.value = false
            }
            editor.apply()
            _plan.value = plan
            _planEndMs.value = planEndMs
            _isOnTrial.value = false
            _trialDaysLeft.value = 0
            paketSuresiniKontrolEt(plan, planEndMs)
        }
    }

    fun saveKonaklamaKurallari(kurallar: List<String>) {
        _konaklamaKurallari.value = kurallar
        val uid = auth.currentUser?.uid ?: return
        viewModelScope.launch { try { firebase.saveKonaklamaKurallari(uid, kurallar) } catch (_: Exception) {} }
    }

    private fun applyBizDetailsFromData(data: Map<String, Any>) {
        @Suppress("UNCHECKED_CAST")
        val kurallar = (data["konaklamaKurallari"] as? List<*>)?.filterIsInstance<String>() ?: emptyList()
        _konaklamaKurallari.value = kurallar

        val bizName = data["bizName"] as? String ?: return
        if (bizName.isBlank()) return
        val bizPhone = data["bizPhone"] as? String ?: ""
        val bizAddress = data["bizAddress"] as? String ?: ""
        val bizWhatsapp = data["bizWhatsapp"] as? String ?: ""
        prefs.edit()
            .putString("biz_name", bizName)
            .putString("biz_phone", bizPhone)
            .putString("biz_address", bizAddress)
            .apply()
        _bizName.value = bizName
        _bizPhone.value = bizPhone
        _bizAddress.value = bizAddress
        if (bizWhatsapp.isNotBlank()) {
            prefs.edit().putString("biz_whatsapp", bizWhatsapp).apply()
            _bizWhatsappNo.value = bizWhatsapp
        }
    }

    private suspend fun syncTrialFromFirebase(uid: String) {
        try {
            val data = firebase.fetchPlanData(uid) ?: return
            applyPlanData(data)
        } catch (_: Exception) {}
    }

    private fun onUserLoggedIn(user: User) {
        _currentUser.value = user
        _currentScreen.value = Screen.Home
        startFirestoreListeners(user.id)
        viewModelScope.launch {
            syncTrialFromFirebase(user.id)
            checkAndUpdateTrial()
        }
    }

    private fun startFirestoreListeners(uid: String) {
        odaListener?.remove()
        rezListener?.remove()
        planListener?.remove()
        kayitlarListener?.remove()

        odaListener = firebase.listenOdalar(uid, onAirbnb = { _airbnbDolular.value = it }) { list ->
            _odalar.value = list.sortedBy { it.order }
            migrateLocalAirbnbUrls(uid, list)
            _airbnbUrls.value = list
                .filter { it.airbnbUrl.isNotBlank() }
                .associate { it.id to it.airbnbUrl }
            // Uygulama açılışında Airbnb takvimleri 3 saatten eskiyse bir kez otomatik yenilenir (web ile aynı)
            if (!airbnbOtomatikKontrolEdildi && _airbnbUrls.value.isNotEmpty()) {
                airbnbOtomatikKontrolEdildi = true
                if (System.currentTimeMillis() - _airbnbLastSyncMs.value > 3L * 60 * 60 * 1000) syncAirbnb()
            }
        }
        rezListener = firebase.listenRezervasyonlar(uid) { list ->
            _rezervasyonlar.value = list
        }
        planListener = firebase.listenPlanData(uid) { data ->
            applyPlanData(data)
            applyBizDetailsFromData(data)
        }
        kayitlarListener = firebase.listenKayitlar(uid) { list ->
            _kayitlar.value = list
        }
    }

    fun saveKayit(kayit: KayitModel, pdfFile: java.io.File? = null) {
        val uid = auth.currentUser?.uid ?: return
        viewModelScope.launch {
            try {
                val pdfUrl = if (pdfFile != null && pdfFile.exists()) {
                    try { firebase.uploadKayitPdf(uid, kayit.id, pdfFile) } catch (_: Exception) { "" }
                } else ""
                firebase.saveKayit(uid, kayit.copy(pdfUrl = pdfUrl))
            } catch (_: Exception) {}
        }
    }

    private val _kayitSilmeHata = MutableStateFlow<String?>(null)
    val kayitSilmeHata: StateFlow<String?> = _kayitSilmeHata

    fun deleteKayit(kayitId: String) {
        val uid = auth.currentUser?.uid ?: return
        viewModelScope.launch {
            try {
                firebase.deleteKayit(uid, kayitId)
            } catch (e: Exception) {
                _kayitSilmeHata.value = e.message ?: "Silme hatası"
            }
        }
    }

    fun clearKayitSilmeHata() { _kayitSilmeHata.value = null }

    // ─── Oda işlemleri ───────────────────────────────────────────────────────
    fun addOda(isim: String, tur: String, kisiSayisi: Int, yatakSayisi: Int) {
        val user = _currentUser.value ?: return
        val oda = OdaModel(
            id = UUID.randomUUID().toString(),
            isim = isim,
            tur = tur,
            kisiSayisi = kisiSayisi,
            yatakSayisi = yatakSayisi,
            userId = user.id,
            order = System.currentTimeMillis()
        )
        viewModelScope.launch {
            try { firebase.upsertOda(user.id, oda) } catch (_: Exception) {}
        }
    }

    fun updateOda(id: String, isim: String, tur: String, kisiSayisi: Int, yatakSayisi: Int) {
        val user = _currentUser.value ?: return
        val existing = _odalar.value.firstOrNull { it.id == id }
        val oda = OdaModel(
            id = id,
            isim = isim,
            tur = tur,
            kisiSayisi = kisiSayisi,
            yatakSayisi = yatakSayisi,
            userId = user.id,
            order = existing?.order ?: System.currentTimeMillis(),
            airbnbUrl = existing?.airbnbUrl ?: "",
            aktif = existing?.aktif ?: true,
            kapaliBaslangicMs = existing?.kapaliBaslangicMs ?: 0L,
            kapaliBitisMs = existing?.kapaliBitisMs ?: 0L,
            kapaliNeden = existing?.kapaliNeden ?: ""
        )
        viewModelScope.launch {
            try { firebase.upsertOda(user.id, oda) } catch (_: Exception) {}
        }
    }

    fun setOdaDurum(odaId: String, aktif: Boolean, baslangicMs: Long, bitisMs: Long, neden: String, onDone: (Boolean) -> Unit) {
        val user = _currentUser.value ?: return onDone(false)
        viewModelScope.launch {
            val ok = try {
                firebase.updateOdaDurum(
                    user.id, odaId, aktif,
                    if (baslangicMs > 0L) dayStart(baslangicMs) else 0L,
                    if (bitisMs > 0L) dayStart(bitisMs) else 0L,
                    neden
                )
                true
            } catch (_: Exception) { false }
            onDone(ok)
        }
    }

    fun reorderOdalar(newOrder: List<OdaModel>) {
        val user = _currentUser.value ?: return
        viewModelScope.launch {
            try { firebase.reorderOdalar(user.id, newOrder) } catch (_: Exception) {}
        }
    }

    fun deleteOda(oda: OdaModel) {
        val user = _currentUser.value ?: return
        viewModelScope.launch {
            try { firebase.removeOda(user.id, oda.id) } catch (_: Exception) {}
            val linked = _rezervasyonlar.value.filter { it.odaId == oda.id }
            linked.forEach {
                try { firebase.removeRezervasyon(user.id, it.id) } catch (_: Exception) {}
            }
        }
    }

    // ─── Rezervasyon işlemleri ────────────────────────────────────────────────
    fun addRezervasyon(
        odaId: String,
        girisTarihiMs: Long,
        cikisTarihiMs: Long,
        yetiskinSayisi: Int,
        cocukSayisi: Int,
        durum: String,
        musteriAdi: String,
        musteriSoyadi: String,
        telefonNo: String,
        email: String,
        tcKimlikNo: String,
        toplamUcret: Double,
        kaporaTutari: Double,
        gunlukUcret: Double = 0.0,
        aracPlakasi: String = "",
        notlar: String = ""
    ) {
        val user = _currentUser.value ?: return
        val rez = RezervasyonModel(
            id = UUID.randomUUID().toString(),
            odaId = odaId,
            girisTarihiMs = dayStart(girisTarihiMs),
            cikisTarihiMs = dayStart(cikisTarihiMs),
            yetiskinSayisi = yetiskinSayisi,
            cocukSayisi = cocukSayisi,
            durum = durum,
            musteriAdi = musteriAdi,
            musteriSoyadi = musteriSoyadi,
            telefonNo = telefonNo,
            email = email,
            tcKimlikNo = tcKimlikNo,
            toplamUcret = toplamUcret,
            kaporaTutari = kaporaTutari,
            gunlukUcret = gunlukUcret,
            userId = user.id,
            onKayitSuresiMs = if (durum == "Beklemede") System.currentTimeMillis() else 0L,
            aracPlakasi = aracPlakasi,
            notlar = notlar
        )
        val yeniSayac = kullanilanHak() + 1
        viewModelScope.launch {
            try {
                firebase.upsertRezervasyon(user.id, rez)
                // Silinen rezervasyon hakkı geri vermez: sayaç sadece artar
                firebase.setKullanilanRezervasyon(user.id, yeniSayac)
            } catch (_: Exception) {}
        }
    }

    fun updateRezervasyon(
        id: String,
        odaId: String,
        girisTarihiMs: Long,
        cikisTarihiMs: Long,
        yetiskinSayisi: Int,
        cocukSayisi: Int,
        durum: String,
        musteriAdi: String,
        musteriSoyadi: String,
        telefonNo: String,
        email: String,
        tcKimlikNo: String,
        toplamUcret: Double,
        kaporaTutari: Double,
        gunlukUcret: Double = 0.0,
        previousDurum: String = "",
        aracPlakasi: String = "",
        notlar: String = ""
    ) {
        val user = _currentUser.value ?: return
        val existing = _rezervasyonlar.value.find { it.id == id }
        val rez = RezervasyonModel(
            id = id,
            odaId = odaId,
            girisTarihiMs = dayStart(girisTarihiMs),
            cikisTarihiMs = dayStart(cikisTarihiMs),
            yetiskinSayisi = yetiskinSayisi,
            cocukSayisi = cocukSayisi,
            durum = durum,
            musteriAdi = musteriAdi,
            musteriSoyadi = musteriSoyadi,
            telefonNo = telefonNo,
            email = email,
            tcKimlikNo = tcKimlikNo,
            toplamUcret = toplamUcret,
            kaporaTutari = kaporaTutari,
            gunlukUcret = gunlukUcret,
            userId = user.id,
            onKayitSuresiMs = when {
                durum == "Beklemede" && existing?.onKayitSuresiMs == 0L -> System.currentTimeMillis()
                durum == "Beklemede" -> existing?.onKayitSuresiMs ?: System.currentTimeMillis()
                else -> 0L
            },
            aracPlakasi = aracPlakasi,
            notlar = notlar
        )
        viewModelScope.launch {
            try { firebase.upsertRezervasyon(user.id, rez) } catch (_: Exception) {}
        }
    }

    fun deleteRezervasyon(rezervasyon: RezervasyonModel) {
        val user = _currentUser.value ?: return
        viewModelScope.launch {
            try { firebase.removeRezervasyon(user.id, rezervasyon.id) } catch (_: Exception) {}
        }
    }

    fun setMenuSection(section: MenuSection) {
        _currentMenuSection.value = section
    }


    fun setDarkMode(enabled: Boolean) {
        _darkMode.value = enabled
        prefs.edit().putBoolean("dark_mode", enabled).apply()
    }

    fun updateBusinessDetails(name: String, phone: String, address: String, whatsappNo: String = "") {
        _bizName.value = name
        _bizPhone.value = phone
        _bizAddress.value = address
        _bizWhatsappNo.value = whatsappNo
        prefs.edit()
            .putString("biz_name", name)
            .putString("biz_phone", phone)
            .putString("biz_address", address)
            .putString("biz_whatsapp", whatsappNo)
            .apply()
        val uid = auth.currentUser?.uid ?: return
        viewModelScope.launch { try { firebase.saveBizDetails(uid, name, phone, address, whatsappNo) } catch (_: Exception) {} }
    }

    fun setNotificationsEnabled(enabled: Boolean) {
        _notificationsEnabled.value = enabled
        prefs.edit().putBoolean("notif_enabled", enabled).apply()
        val wm = WorkManager.getInstance(getApplication())
        if (enabled) {
            val now = Calendar.getInstance()
            val target = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, 8); set(Calendar.MINUTE, 0)
                set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
                if (!after(now)) add(Calendar.DAY_OF_MONTH, 1)
            }
            val req = PeriodicWorkRequestBuilder<DailyReminderWorker>(1, TimeUnit.DAYS)
                .setInitialDelay(target.timeInMillis - now.timeInMillis, TimeUnit.MILLISECONDS)
                .build()
            wm.enqueueUniquePeriodicWork("daily_booking_reminder", ExistingPeriodicWorkPolicy.REPLACE, req)
        } else {
            wm.cancelUniqueWork("daily_booking_reminder")
        }
    }

    fun saveAirbnbUrl(odaId: String, url: String) {
        val uid = auth.currentUser?.uid ?: return
        val trimmed = url.trim()
        val updated = _airbnbUrls.value.toMutableMap()
        if (trimmed.isBlank()) updated.remove(odaId) else updated[odaId] = trimmed
        _airbnbUrls.value = updated
        viewModelScope.launch {
            try { firebase.updateOdaAirbnbUrl(uid, odaId, trimmed) } catch (_: Exception) {}
        }
    }

    /** Eski sürümlerde Airbnb linki sadece bu cihazda (SharedPreferences) tutuluyordu.
     *  Firestore'da henüz bu alan boşsa, cihazdaki eski değeri bir kerelik oraya taşır. */
    private fun migrateLocalAirbnbUrls(uid: String, odalarFromFirestore: List<OdaModel>) {
        odalarFromFirestore.forEach { oda ->
            if (oda.airbnbUrl.isBlank()) {
                val legacyKey = "airbnb_url_${oda.id}"
                val legacyUrl = prefs.getString(legacyKey, null)
                if (!legacyUrl.isNullOrBlank()) {
                    viewModelScope.launch {
                        try { firebase.updateOdaAirbnbUrl(uid, oda.id, legacyUrl) } catch (_: Exception) {}
                    }
                    prefs.edit().remove(legacyKey).apply()
                }
            }
        }
    }

    fun syncAirbnb() {
        if (_airbnbSyncing.value) return
        _airbnbSyncing.value = true
        viewModelScope.launch {
            val all = mutableListOf<AirbnbEntry>()
            for ((odaId, url) in _airbnbUrls.value) {
                try {
                    val content = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
                        java.net.URL(url).openStream().bufferedReader().readText()
                    }
                    val entries = parseIcal(odaId, content)
                    all += entries
                    // Web takvimi de görsün ve çakışan rezervasyonu engellesin diye Firestore'a yazılır
                    // (web'deki lib/airbnb.ts ile aynı biçim: yerel gece yarısı, son 60 günden eskiler atılır)
                    val uid = auth.currentUser?.uid
                    if (uid != null) {
                        val esik = System.currentTimeMillis() - 60L * 24 * 60 * 60 * 1000
                        val dolular = entries
                            .map { e -> Triple(e.uid, utcGunuYerele(e.startMs), utcGunuYerele(e.endMs)) }
                            .filter { (_, bas, bit) -> bit > bas && bit >= esik }
                            .map { (u, bas, bit) -> mapOf<String, Any>("uid" to u, "baslangicMs" to bas, "bitisMs" to bit) }
                        try { firebase.updateOdaAirbnbDolular(uid, odaId, dolular) } catch (_: Exception) {}
                    }
                } catch (_: Exception) {}
            }
            _airbnbReservations.value = all
            _airbnbLastSyncMs.value = System.currentTimeMillis()
            prefs.edit().putLong("airbnb_last_sync", _airbnbLastSyncMs.value).apply()
            _airbnbSyncing.value = false
        }
    }

    private fun parseIcal(odaId: String, icsContent: String): List<AirbnbEntry> {
        val result = mutableListOf<AirbnbEntry>()
        var uid = ""; var dtstart = ""; var dtend = ""; var summary = ""; var inEvent = false
        for (rawLine in icsContent.lines()) {
            val line = rawLine.trimEnd()
            when {
                line == "BEGIN:VEVENT" -> { inEvent = true; uid = ""; dtstart = ""; dtend = ""; summary = "" }
                line == "END:VEVENT" && inEvent -> {
                    inEvent = false
                    val startMs = parseIcalDate(dtstart)
                    val endMs = parseIcalDate(dtend)
                    val isBlocked = summary.contains("Not available", ignoreCase = true) ||
                        summary.contains("Airbnb (Not available)", ignoreCase = true) ||
                        summary.isBlank()
                    if (startMs > 0 && endMs > 0 && !isBlocked) {
                        result += AirbnbEntry(odaId, uid, startMs, endMs, summary)
                    }
                }
                inEvent && line.startsWith("UID:") -> uid = line.substringAfter("UID:")
                inEvent && (line.startsWith("DTSTART:") || line.startsWith("DTSTART;")) ->
                    dtstart = line.substringAfter(":")
                inEvent && (line.startsWith("DTEND:") || line.startsWith("DTEND;")) ->
                    dtend = line.substringAfter(":")
                inEvent && line.startsWith("SUMMARY:") -> summary = line.substringAfter("SUMMARY:")
            }
        }
        return result
    }

    private fun utcGunuYerele(ms: Long): Long {
        val utc = Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC")).apply { timeInMillis = ms }
        return Calendar.getInstance().apply {
            clear()
            set(utc.get(Calendar.YEAR), utc.get(Calendar.MONTH), utc.get(Calendar.DAY_OF_MONTH))
        }.timeInMillis
    }

    private fun parseIcalDate(date: String): Long {
        val d = date.trim()
        return try {
            when {
                d.length >= 15 && d.contains("T") ->
                    java.text.SimpleDateFormat("yyyyMMdd'T'HHmmss", java.util.Locale.US)
                        .also { it.timeZone = java.util.TimeZone.getTimeZone("UTC") }
                        .parse(d.take(15))?.time ?: 0L
                d.length >= 8 ->
                    java.text.SimpleDateFormat("yyyyMMdd", java.util.Locale.US)
                        .also { it.timeZone = java.util.TimeZone.getTimeZone("UTC") }
                        .parse(d.take(8))?.time ?: 0L
                else -> 0L
            }
        } catch (_: Exception) { 0L }
    }

    override fun onCleared() {
        super.onCleared()
        odaListener?.remove()
        rezListener?.remove()
        planListener?.remove()
        kayitlarListener?.remove()
        pricingListener?.remove()
    }
}
