package com.example.ui.screens

import android.app.Activity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.tween
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.R
import com.example.ui.localization.Localizer
import com.example.ui.viewmodel.BookingViewModel
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInOptions

private const val WEB_CLIENT_ID = "145043446875-v8recdpfjkab4qdklpg7kis8s3ckbii4.apps.googleusercontent.com"

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LoginScreen(viewModel: BookingViewModel, modifier: Modifier = Modifier) {
    var selectedTab by remember { mutableIntStateOf(0) }
    val authError by viewModel.authError.collectAsState()
    val authLoading by viewModel.authLoading.collectAsState()
    val context = LocalContext.current
    val appLanguage by viewModel.language.collectAsState()
    fun t(key: String) = Localizer.get(key, appLanguage)

    var showKosullar by remember { mutableStateOf(false) }
    var showKvkk by remember { mutableStateOf(false) }

    if (showKosullar) MetinDialog(t("login_terms_link"), KULLANIM_KOSULLARI_METNI, t("login_dialog_close"), t("login_dialog_understood")) { showKosullar = false }
    if (showKvkk) MetinDialog(t("login_kvkk_link"), KVKK_METNI, t("login_dialog_close"), t("login_dialog_understood")) { showKvkk = false }

    // Google Sign-In launcher
    val googleLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            val task = GoogleSignIn.getSignedInAccountFromIntent(result.data)
            viewModel.handleGoogleSignInResult(task)
        }
    }
    val onGoogleClick = {
        val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestIdToken(WEB_CLIENT_ID)
            .requestEmail()
            .build()
        val client = GoogleSignIn.getClient(context, gso)
        client.signOut() // önceki oturumu temizle
        googleLauncher.launch(client.signInIntent)
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.3f),
                        MaterialTheme.colorScheme.surface
                    )
                )
            )
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Logo
            Box(
                modifier = Modifier
                    .size(88.dp)
                    .clip(RoundedCornerShape(22.dp))
                    .background(Brush.radialGradient(colors = listOf(Color(0xFF1976D2), Color(0xFF1565C0)))),
                contentAlignment = Alignment.Center
            ) {
                Image(
                    painter = painterResource(id = R.drawable.ic_launcher_foreground),
                    contentDescription = null,
                    modifier = Modifier.size(88.dp)
                )
            }

            Text(
                text = "KonTak",
                style = MaterialTheme.typography.headlineLarge.copy(
                    fontWeight = FontWeight.ExtraBold,
                    color = MaterialTheme.colorScheme.onSurface
                )
            )
            Text(
                text = t("login_tagline"),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            Spacer(Modifier.height(4.dp))

            // ── Sekme ──────────────────────────────────────────────────────
            TabRow(
                selectedTabIndex = selectedTab,
                modifier = Modifier.clip(RoundedCornerShape(12.dp))
            ) {
                Tab(
                    selected = selectedTab == 0,
                    onClick = { selectedTab = 0; viewModel.clearAuthError() },
                    text = { Text(t("login_tab_login"), fontWeight = if (selectedTab == 0) FontWeight.Bold else FontWeight.Normal) }
                )
                Tab(
                    selected = selectedTab == 1,
                    onClick = { selectedTab = 1; viewModel.clearAuthError() },
                    text = { Text(t("login_tab_register"), fontWeight = if (selectedTab == 1) FontWeight.Bold else FontWeight.Normal) }
                )
            }

            // Hata mesajı
            if (authError != null) {
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = MaterialTheme.colorScheme.errorContainer,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = authError ?: "",
                        color = MaterialTheme.colorScheme.onErrorContainer,
                        fontSize = 13.sp,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                    )
                }
            }

            // ── İçerik ─────────────────────────────────────────────────────
            when (selectedTab) {
                0 -> GirisTab(
                    viewModel = viewModel,
                    authLoading = authLoading,
                    onGoogleClick = onGoogleClick
                )
                1 -> KayitTab(
                    viewModel = viewModel,
                    authLoading = authLoading,
                    onShowKosullar = { showKosullar = true },
                    onShowKvkk = { showKvkk = true }
                )
            }
        }
    }
}

// ─── Giriş Yap sekmesi ───────────────────────────────────────────────────────
@Composable
private fun GirisTab(
    viewModel: BookingViewModel,
    authLoading: Boolean,
    onGoogleClick: () -> Unit
) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var passwordVisible by remember { mutableStateOf(false) }
    val appLanguage by viewModel.language.collectAsState()
    fun t(key: String) = Localizer.get(key, appLanguage)

    val butonAktif = !authLoading
    val butonScale by animateFloatAsState(if (butonAktif) 1f else 0.97f, tween(200), label = "s")

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        OutlinedTextField(
            value = email,
            onValueChange = { email = it; viewModel.clearAuthError() },
            label = { Text(t("login_email")) },
            leadingIcon = { Icon(Icons.Default.Email, null) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next),
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp)
        )

        OutlinedTextField(
            value = password,
            onValueChange = { password = it; viewModel.clearAuthError() },
            label = { Text(t("login_password")) },
            leadingIcon = { Icon(Icons.Default.Lock, null) },
            trailingIcon = {
                IconButton(onClick = { passwordVisible = !passwordVisible }) {
                    Icon(
                        if (passwordVisible) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                        contentDescription = null
                    )
                }
            },
            visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp)
        )

        Button(
            onClick = { viewModel.handleLogin(email, password) },
            enabled = butonAktif,
            modifier = Modifier.fillMaxWidth().height(52.dp).scale(butonScale),
            shape = RoundedCornerShape(12.dp)
        ) {
            if (authLoading) {
                CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.5.dp, color = Color.White)
            } else {
                Text(t("login_tab_login"), fontWeight = FontWeight.Bold, fontSize = 16.sp)
            }
        }

        // VEYA
        Row(
            modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            HorizontalDivider(Modifier.weight(1f), color = MaterialTheme.colorScheme.outlineVariant)
            Text(
                " " + t("login_or") + " ",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            HorizontalDivider(Modifier.weight(1f), color = MaterialTheme.colorScheme.outlineVariant)
        }

        // Google Butonu
        OutlinedButton(
            onClick = onGoogleClick,
            enabled = butonAktif,
            modifier = Modifier.fillMaxWidth().height(52.dp),
            shape = RoundedCornerShape(12.dp),
            colors = ButtonDefaults.outlinedButtonColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
                Text("G", fontWeight = FontWeight.Black, color = Color(0xFF4285F4), fontSize = 20.sp)
                Spacer(Modifier.width(10.dp))
                Text(t("login_google_btn"), fontWeight = FontWeight.Medium, fontSize = 15.sp)
            }
        }
    }
}

// ─── Kayıt Ol sekmesi ────────────────────────────────────────────────────────
@Composable
private fun KayitTab(
    viewModel: BookingViewModel,
    authLoading: Boolean,
    onShowKosullar: () -> Unit,
    onShowKvkk: () -> Unit
) {
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var passwordConfirm by remember { mutableStateOf("") }
    var passwordVisible by remember { mutableStateOf(false) }
    var passwordConfirmVisible by remember { mutableStateOf(false) }
    var passwordMismatch by remember { mutableStateOf(false) }

    var kosullarKabul by remember { mutableStateOf(viewModel.consentGiven) }
    var kvkkKabul by remember { mutableStateOf(viewModel.consentGiven) }
    var ePostaOnay by remember { mutableStateOf(viewModel.consentMarketing) }
    val appLanguage by viewModel.language.collectAsState()
    fun t(key: String) = Localizer.get(key, appLanguage)

    val butonAktif = !authLoading && kosullarKabul && kvkkKabul
    val butonScale by animateFloatAsState(if (butonAktif) 1f else 0.97f, tween(200), label = "s")

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {

        OutlinedTextField(
            value = name,
            onValueChange = { name = it; viewModel.clearAuthError() },
            label = { Text(t("login_name")) },
            leadingIcon = { Icon(Icons.Default.Person, null) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Text, imeAction = ImeAction.Next),
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp)
        )

        OutlinedTextField(
            value = email,
            onValueChange = { email = it; viewModel.clearAuthError() },
            label = { Text(t("login_email")) },
            leadingIcon = { Icon(Icons.Default.Email, null) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next),
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp)
        )

        OutlinedTextField(
            value = password,
            onValueChange = { password = it; passwordMismatch = false; viewModel.clearAuthError() },
            label = { Text(t("login_password")) },
            leadingIcon = { Icon(Icons.Default.Lock, null) },
            trailingIcon = {
                IconButton(onClick = { passwordVisible = !passwordVisible }) {
                    Icon(if (passwordVisible) Icons.Default.VisibilityOff else Icons.Default.Visibility, null)
                }
            },
            visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
            supportingText = { Text(t("login_password_hint"), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Next),
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp)
        )

        OutlinedTextField(
            value = passwordConfirm,
            onValueChange = { passwordConfirm = it; passwordMismatch = false; viewModel.clearAuthError() },
            label = { Text(t("login_password_repeat")) },
            leadingIcon = { Icon(Icons.Default.Lock, null) },
            trailingIcon = {
                IconButton(onClick = { passwordConfirmVisible = !passwordConfirmVisible }) {
                    Icon(if (passwordConfirmVisible) Icons.Default.VisibilityOff else Icons.Default.Visibility, null)
                }
            },
            visualTransformation = if (passwordConfirmVisible) VisualTransformation.None else PasswordVisualTransformation(),
            isError = passwordMismatch,
            supportingText = { if (passwordMismatch) Text(t("login_password_mismatch")) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp)
        )

        // Onay kutucukları
        Surface(
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                OnayKutucugu(
                    isaretli = kosullarKabul,
                    onDegisti = { kosullarKabul = it },
                    metin = t("login_terms_prefix"),
                    linkMetin = t("login_terms_link"),
                    zorunlu = true,
                    onLinkTikla = onShowKosullar
                )
                HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.2f))
                OnayKutucugu(
                    isaretli = kvkkKabul,
                    onDegisti = { kvkkKabul = it },
                    metin = t("login_kvkk_prefix"),
                    linkMetin = t("login_kvkk_link"),
                    zorunlu = true,
                    onLinkTikla = onShowKvkk
                )
                HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.2f))
                OnayKutucugu(
                    isaretli = ePostaOnay,
                    onDegisti = { ePostaOnay = it },
                    metin = t("login_marketing_consent"),
                    linkMetin = null,
                    zorunlu = false,
                    onLinkTikla = {}
                )
            }
        }

        if (!butonAktif && !authLoading) {
            Text(
                t("login_consent_required"),
                fontSize = 11.sp,
                color = MaterialTheme.colorScheme.error,
                modifier = Modifier.align(Alignment.Start)
            )
        }

        Button(
            onClick = {
                if (!butonAktif) return@Button
                if (password != passwordConfirm) { passwordMismatch = true; return@Button }
                viewModel.saveConsent(kosullarKabul, kvkkKabul, ePostaOnay)
                viewModel.handleRegister(email, password, name)
            },
            enabled = butonAktif,
            modifier = Modifier.fillMaxWidth().height(52.dp).scale(butonScale),
            shape = RoundedCornerShape(12.dp)
        ) {
            if (authLoading) {
                CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.5.dp, color = Color.White)
            } else {
                Text(t("login_tab_register"), fontWeight = FontWeight.Bold, fontSize = 16.sp)
            }
        }
    }
}

// ─── Onay Kutucuğu ───────────────────────────────────────────────────────────
@Composable
private fun OnayKutucugu(
    isaretli: Boolean,
    onDegisti: (Boolean) -> Unit,
    metin: String,
    linkMetin: String?,
    zorunlu: Boolean,
    onLinkTikla: () -> Unit
) {
    Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Checkbox(
            checked = isaretli,
            onCheckedChange = onDegisti,
            colors = CheckboxDefaults.colors(
                checkedColor = MaterialTheme.colorScheme.primary,
                uncheckedColor = if (zorunlu) MaterialTheme.colorScheme.error.copy(alpha = 0.6f)
                else MaterialTheme.colorScheme.outline
            )
        )
        Spacer(Modifier.width(4.dp))
        val annotated = buildAnnotatedString {
            append(metin)
            if (linkMetin != null) {
                append(" ")
                withStyle(SpanStyle(
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.SemiBold,
                    textDecoration = TextDecoration.Underline
                )) { append(linkMetin) }
            }
            if (zorunlu) {
                withStyle(SpanStyle(color = MaterialTheme.colorScheme.error, fontWeight = FontWeight.Bold)) {
                    append(" *")
                }
            }
        }
        if (linkMetin != null) {
            Box(Modifier.weight(1f).clickable(onClick = onLinkTikla)) {
                Text(annotated, fontSize = 12.sp, lineHeight = 17.sp)
            }
        } else {
            Text(annotated, fontSize = 12.sp, lineHeight = 17.sp, modifier = Modifier.weight(1f))
        }
    }
}

// ─── Metin Diyalog ───────────────────────────────────────────────────────────
@Composable
private fun MetinDialog(baslik: String, metin: String, kapatLabel: String = "Kapat", anladimLabel: String = "Okudum, Anladım", onKapat: () -> Unit) {
    Dialog(onDismissRequest = onKapat, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Surface(
            modifier = Modifier.fillMaxWidth(0.95f).fillMaxHeight(0.85f),
            shape = RoundedCornerShape(20.dp),
            color = MaterialTheme.colorScheme.surface
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.4f))
                        .padding(horizontal = 20.dp, vertical = 16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(baslik, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    TextButton(onClick = onKapat) { Text(kapatLabel) }
                }
                Column(
                    modifier = Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(20.dp)
                ) { Text(metin, fontSize = 13.sp, lineHeight = 20.sp) }
                Box(Modifier.fillMaxWidth().padding(16.dp), contentAlignment = Alignment.Center) {
                    Button(
                        onClick = onKapat,
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(12.dp)
                    ) { Text(anladimLabel, fontWeight = FontWeight.Bold) }
                }
            }
        }
    }
}

// ─── Metin İçerikleri ────────────────────────────────────────────────────────
private val KULLANIM_KOSULLARI_METNI = """
KULLANIM KOŞULLARI — Versiyon 1.0

1. KABUL
KonTak uygulamasını kullanarak bu koşulları kabul etmiş sayılırsınız.

2. HİZMET KAPSAMI
KonTak, konaklama işletmelerine yönelik rezervasyon yönetim sistemi sunar.

3. KULLANICI YÜKÜMLÜLÜKLERİ
- Uygulamaya girilen tüm bilgilerin doğruluğundan kullanıcı sorumludur.
- Hesap güvenliğini sağlamak kullanıcının sorumluluğundadır.
- Üçüncü kişilerin verilerini yalnızca yasal izin çerçevesinde işleyebilirsiniz.

4. VERİ SORUMLULUĞU
Uygulamaya girilen müşteri verileri Firebase bulut altyapısında güvenli şekilde saklanır.

5. FİKRİ MÜLKİYET
Uygulama ve içeriği telif hakkı kapsamında korunmaktadır.

6. UYGULANACAK HUKUK
Bu koşullar Türk Hukuku'na tabidir.

İletişim: destek@bookstay.app
""".trimIndent()

private val KVKK_METNI = """
KİŞİSEL VERİLERİN KORUNMASI KANUNU (KVKK) AYDINLATMA METNİ — Versiyon 1.0

6698 sayılı Kanun kapsamında kişisel verilerinizin işlenmesine ilişkin bilgiler:

1. VERİ SORUMLUSU
KonTak uygulaması veri sorumlusu sıfatıyla hareket etmektedir.

2. İŞLENEN KİŞİSEL VERİLER
- Ad, soyad, e-posta adresi (hesap bilgileri)
- Müşteri adı, soyadı, telefon, e-posta, TC kimlik numarası (rezervasyon verileri)

3. İŞLENME AMACI
- Rezervasyon ve konaklama yönetimi hizmetinin sunulması
- Kullanıcı hesabının oluşturulması ve yönetilmesi

4. VERİ AKTARIMI
Verileriniz Google Firebase altyapısında güvenli şekilde saklanır. Üçüncü kişilerle paylaşılmaz.

5. HAKLARINIZ
Verilerinizin silinmesini, düzeltilmesini talep edebilirsiniz.

Başvuru: destek@bookstay.app
""".trimIndent()
