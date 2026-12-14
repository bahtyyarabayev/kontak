package com.example.ui.screens

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.gestures.detectDragGesturesAfterLongPress
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.zIndex
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.example.data.model.OdaModel
import com.example.data.model.RezervasyonModel
import com.example.data.model.kapaliMi
import com.example.data.model.geceyiKapsayan
import com.example.ui.localization.Localizer
import com.example.ui.navigation.Screen
import com.example.ui.theme.*
import com.example.ui.viewmodel.BookingViewModel
import com.example.ui.viewmodel.MenuSection
import kotlinx.coroutines.launch
import android.content.ContentValues
import android.graphics.pdf.PdfDocument
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import java.io.ByteArrayOutputStream
import java.io.File
import java.text.SimpleDateFormat
import java.util.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(viewModel: BookingViewModel, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val coroutineScope = rememberCoroutineScope()
    val drawerState = rememberDrawerState(initialValue = DrawerValue.Closed)

    val currentSection by viewModel.currentMenuSection.collectAsState()
    val currentUser by viewModel.currentUser.collectAsState()
    val bizNameValue by viewModel.bizName.collectAsState()
    // Takvim şeridinde ekrana sığan gün aralığı (ör. "28 Tem - 02 Ağu 2026") — TakviumContent
    // gerçek kaydırma konumundan hesaplayıp buraya bildiriyor, başlıkta bu gösteriliyor.
    var takvimRangeLabel by remember { mutableStateOf("") }
    val odalarForFab by viewModel.odalar.collectAsState()
    val plan by viewModel.plan.collectAsState()
    val isPro = plan != "free"

    val appLanguage by viewModel.language.collectAsState()
    fun t(key: String): String = Localizer.get(key, appLanguage)

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                drawerContainerColor = MaterialTheme.colorScheme.surface,
                modifier = Modifier.width(300.dp)
            ) {
                // Drawer Header
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.3f))
                        .padding(24.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(48.dp)
                            .clip(CircleShape)
                            .background(MaterialTheme.colorScheme.primary),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = bizNameValue.take(2).uppercase(),
                            color = MaterialTheme.colorScheme.onPrimary,
                            fontWeight = FontWeight.Bold,
                            fontSize = 18.sp
                        )
                    }
                    Spacer(modifier = Modifier.height(12.dp))
                    Text(
                        text = bizNameValue,
                        fontWeight = FontWeight.Bold,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text(
                            text = currentUser?.isim ?: "",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                        )
                        Box(
                            modifier = Modifier
                                .background(
                                    if (isPro) Color(0xFFFFD700) else MaterialTheme.colorScheme.surfaceVariant,
                                    RoundedCornerShape(4.dp)
                                )
                                .padding(horizontal = 6.dp, vertical = 2.dp)
                        ) {
                            Text(
                                text = if (isPro) "PRO" else "FREE",
                                fontSize = 9.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = if (isPro) Color(0xFF0D47A1) else MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                // Menu Items
                val menuItems = listOf(
                    Triple(MenuSection.TAKVIUM, "menu_home", "🏠"),
                    Triple(MenuSection.ODALAR, "menu_rooms", "🛏️"),
                    Triple(MenuSection.REZERVASYONLAR, "menu_reservations", "📋"),
                    Triple(MenuSection.MUSTERILER, "menu_customers", "👥"),
                    Triple(MenuSection.MALI_RAPOR, "menu_finance", "💰"),
                    Triple(MenuSection.KAYITLAR, "Kayıtlar", "🗂️"),
                    Triple(MenuSection.AIRBNB, "Airbnb", "🔴"),
                    Triple(MenuSection.AYARLAR, "menu_settings", "⚙️")
                )

                menuItems.forEach { (section, labelKey, emoji) ->
                    val isSelected = currentSection == section
                    val isLocked = section == MenuSection.MALI_RAPOR && !isPro
                    NavigationDrawerItem(
                        icon = {
                            Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
                                Text(emoji, fontSize = 20.sp)
                                if (isLocked) Text("🔒", fontSize = 12.sp)
                            }
                        },
                        label = { Text(t(labelKey), fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal) },
                        selected = isSelected,
                        onClick = {
                            coroutineScope.launch { drawerState.close() }
                            if (isLocked) {
                                viewModel.setMenuSection(MenuSection.PREMIUM)
                            } else {
                                viewModel.setMenuSection(section)
                            }
                        },
                        modifier = Modifier.padding(NavigationDrawerItemDefaults.ItemPadding),
                        colors = NavigationDrawerItemDefaults.colors(
                            selectedContainerColor = MaterialTheme.colorScheme.primaryContainer,
                            selectedTextColor = MaterialTheme.colorScheme.onPrimaryContainer
                        )
                    )
                }

                // Premium menü kalemi (özel tasarım)
                val isPremiumSelected = currentSection == MenuSection.PREMIUM
                Box(modifier = Modifier.padding(NavigationDrawerItemDefaults.ItemPadding)) {
                    NavigationDrawerItem(
                        icon = { Text("👑", fontSize = 20.sp) },
                        label = {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Text(
                                    "Premium",
                                    fontWeight = if (isPremiumSelected) FontWeight.ExtraBold else FontWeight.Bold,
                                    color = if (isPremiumSelected) MaterialTheme.colorScheme.onPrimaryContainer else Color(0xFFE65100)
                                )
                                if (!isPro) {
                                    Box(
                                        modifier = Modifier
                                            .background(Color(0xFFFF6F00), RoundedCornerShape(5.dp))
                                            .padding(horizontal = 6.dp, vertical = 2.dp)
                                    ) {
                                        Text("YENİ", fontSize = 8.sp, fontWeight = FontWeight.ExtraBold, color = Color.White)
                                    }
                                }
                            }
                        },
                        selected = isPremiumSelected,
                        onClick = {
                            coroutineScope.launch { drawerState.close() }
                            viewModel.setMenuSection(MenuSection.PREMIUM)
                        },
                        colors = NavigationDrawerItemDefaults.colors(
                            selectedContainerColor = MaterialTheme.colorScheme.primaryContainer,
                            unselectedContainerColor = Color(0xFFFFF3E0)
                        )
                    )
                }

                Spacer(modifier = Modifier.weight(1f))

                // Sign Out Row
                HorizontalDivider()
                NavigationDrawerItem(
                    icon = { Icon(Icons.Default.ExitToApp, contentDescription = null, tint = MaterialTheme.colorScheme.error) },
                    label = { Text(t("action_sign_out"), color = MaterialTheme.colorScheme.error) },
                    selected = false,
                    onClick = {
                        coroutineScope.launch { drawerState.close() }
                        viewModel.handleSignOut()
                    },
                    modifier = Modifier.padding(NavigationDrawerItemDefaults.ItemPadding)
                )
                Spacer(modifier = Modifier.height(12.dp))
            }
        }
    ) {
        // Master view content
        Scaffold(
            modifier = modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.background),
            floatingActionButton = {
                if (currentSection == MenuSection.TAKVIUM && odalarForFab.isNotEmpty()) {
                    FloatingActionButton(
                        onClick = { viewModel.navigateTo(Screen.RezervasyonEkle()) },
                        containerColor = MaterialTheme.colorScheme.primary,
                        contentColor = Color.White,
                        modifier = Modifier.size(60.dp)
                    ) {
                        Icon(Icons.Default.Add, contentDescription = "Rezervasyon Ekle", modifier = Modifier.size(28.dp))
                    }
                }
            },
            topBar = {
                // Unified Responsive Top Bar matching html aesthetic
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .statusBarsPadding()
                        .padding(start = 16.dp, end = 16.dp, top = 16.dp, bottom = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(16.dp)
                    ) {
                        // Hamburg Menu Toggle Button
                        Box(
                            modifier = Modifier
                                .size(40.dp)
                                .clip(RoundedCornerShape(20.dp))
                                .background(MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.8f))
                                .clickable { coroutineScope.launch { drawerState.open() } }
                                .testTag("menu_hamburger_badge"),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Default.Menu,
                                contentDescription = t("menu_title"),
                                tint = MaterialTheme.colorScheme.onPrimaryContainer,
                                modifier = Modifier.size(20.dp)
                            )
                        }

                        // Text Title Section
                        Column {
                            Text(
                                text = when (currentSection) {
                                    MenuSection.TAKVIUM -> takvimRangeLabel
                                    MenuSection.ODALAR -> t("menu_rooms")
                                    MenuSection.REZERVASYONLAR -> t("menu_reservations")
                                    MenuSection.MUSTERILER -> t("menu_customers")
                                    MenuSection.MALI_RAPOR -> "${getMonthNameTurkish(viewModel.selectedMonth.collectAsState().value, appLanguage)} ${viewModel.selectedYear.collectAsState().value}"
                                    MenuSection.KAYITLAR -> t("menu_records")
                                    MenuSection.AIRBNB -> "Airbnb"
                                    MenuSection.PREMIUM -> "Premium"
                                    MenuSection.AYARLAR -> t("menu_settings")
                                },
                                style = MaterialTheme.typography.titleLarge.copy(
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.onBackground
                                )
                            )
                        }
                    }

                    // User Initials Badge
                    val initials = currentUser?.isim
                        ?.split(" ")
                        ?.mapNotNull { it.firstOrNull() }
                        ?.joinToString("")
                        ?.take(2)
                        ?.uppercase() ?: "JD"

                    Box(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .background(MaterialTheme.colorScheme.secondary)
                            .clickable { viewModel.navigateTo(Screen.ProfilDuzenle) },
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = initials,
                            color = MaterialTheme.colorScheme.onSecondary,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        ) { innerPadding ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
            ) {
                when (currentSection) {
                    MenuSection.TAKVIUM -> TakviumContent(viewModel, t = ::t, isPro = isPro, onRangeLabelChange = { takvimRangeLabel = it })
                    MenuSection.ODALAR -> OdalarContent(viewModel, t = ::t, isPro = isPro)
                    MenuSection.REZERVASYONLAR -> RezervasyonlarContent(viewModel, t = ::t, isPro = isPro)
                    MenuSection.MUSTERILER -> MusterilerContent(viewModel, t = ::t)
                    MenuSection.MALI_RAPOR -> MaliRaporContent(viewModel, t = ::t)
                    MenuSection.KAYITLAR -> KayitlarContent(viewModel)
                    MenuSection.AIRBNB -> AirbnbContent(viewModel)
                    MenuSection.PREMIUM -> PremiumContent(viewModel)
                    MenuSection.AYARLAR -> AyarlarContent(viewModel, t = ::t)
                }
            }
        }
    }
}

// -------------------------------------------------------------
// 1. TAKVİM TABLOSU (ANA SAYFA)
// -------------------------------------------------------------
/** Takvim şeridindeki tek bir gün. */
data class TakvimGunu(val day: Int, val month: Int, val year: Int)

/** [önceki ay, verilen ay, sonraki ay] günlerini kesintisiz tek bir liste hâlinde üretir. */
private fun buildDayWindow(month: Int, year: Int): List<TakvimGunu> {
    val cal = Calendar.getInstance().apply {
        clear(); set(year, month - 1, 1); add(Calendar.MONTH, -1)
    }
    var toplam = 0
    val sayac = cal.clone() as Calendar
    repeat(3) {
        toplam += sayac.getActualMaximum(Calendar.DAY_OF_MONTH)
        sayac.add(Calendar.MONTH, 1)
    }
    val liste = ArrayList<TakvimGunu>(toplam)
    repeat(toplam) {
        liste.add(TakvimGunu(cal.get(Calendar.DAY_OF_MONTH), cal.get(Calendar.MONTH) + 1, cal.get(Calendar.YEAR)))
        cal.add(Calendar.DAY_OF_MONTH, 1)
    }
    return liste
}

@Composable
fun TakviumContent(
    viewModel: BookingViewModel,
    t: (String) -> String,
    isPro: Boolean = false,
    onRangeLabelChange: (String) -> Unit = {}
) {
    val context = LocalContext.current
    val odalar by viewModel.odalar.collectAsState()
    val rezervasyonlar by viewModel.rezervasyonlar.collectAsState()
    val airbnbDolular by viewModel.airbnbDolular.collectAsState()
    val kayitlar by viewModel.kayitlar.collectAsState()
    val selectedYear by viewModel.selectedYear.collectAsState()
    val selectedMonth by viewModel.selectedMonth.collectAsState()
    val bizPhone by viewModel.bizPhone.collectAsState()
    val appLanguage by viewModel.language.collectAsState()

    val horizontalScrollState = rememberScrollState()
    val verticalScrollState = rememberScrollState()
    var takvimViewportWidthPx by remember { mutableStateOf(0) }

    val density = LocalDensity.current
    val nowCal = remember { Calendar.getInstance() }
    val todayDay = nowCal.get(Calendar.DAY_OF_MONTH)
    val todayMonth = nowCal.get(Calendar.MONTH) + 1
    val todayYear = nowCal.get(Calendar.YEAR)

    val dayWidthPx = with(density) { 72.dp.toPx() }

    // Takvim kesintisiz bir gün şerididir: her zaman [önceki ay, seçili ay, sonraki ay]
    // çizilir. 31'in ardından doğrudan 1 gelir, kaydırma hiçbir yerde durmaz.
    val windowDays = remember(selectedMonth, selectedYear) { buildDayWindow(selectedMonth, selectedYear) }
    // Seçili ayın 1'inin şeritteki sırası = önceki ayın gün sayısı
    val selectedMonthStartIndex = remember(windowDays) {
        windowDays.indexOfFirst { it.day == 1 && it.month == selectedMonth && it.year == selectedYear }
            .coerceAtLeast(0)
    }
    val selectedMonthDayCount = remember(windowDays) {
        windowDays.count { it.month == selectedMonth && it.year == selectedYear }
    }

    // Açılışta bugüne konumlan (ekran her yeniden kurulduğunda bir kez — sonrası tamamen
    // kullanıcının kaydırması). rememberSaveable KULLANILMIYOR: uygulama tamamen kapatılıp
    // yeniden açıldığında bazen "zaten konumlandı" durumu geri geliyor, bugüne hiç gitmiyordu.
    // Bu, aşağıdaki ay-algılama dinleyicisinden ÖNCE tamamlanmalı: aksi halde dinleyici
    // henüz scroll=0 iken (her zaman bir önceki ayın 1'i) tetiklenip ayı yanlış değiştiriyordu.
    // ÖNEMLİ: bayrak gerçek kaydırma TAMAMLANDIKTAN SONRA true yapılıyor — başta true yapılırsa
    // dinleyici "konumlama bitti" sanıp henüz v=0 iken (kaydırma daha gerçekleşmeden) devreye
    // girip ayı yanlış değiştiriyordu, bugüne hiç varmadan.
    var ilkKonumlamaYapildi by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        if (ilkKonumlamaYapildi) return@LaunchedEffect
        withFrameNanos { }  // şerit ölçülene kadar bekle
        val bugunIndex = windowDays.indexOfFirst {
            it.day == todayDay && it.month == todayMonth && it.year == todayYear
        }
        horizontalScrollState.scrollTo(((if (bugunIndex >= 0) bugunIndex else selectedMonthStartIndex) * dayWidthPx).toInt())
        ilkKonumlamaYapildi = true
    }

    // Şerit kaydıkça sol kenardaki günün ayını başlığa yaz, pencereyi (windowDays) o aya göre
    // yeniden kur ve kaydırma konumunu AYNI ANDA telafi et. Bu ikisi eskiden iki AYRI effect
    // arasında el değiştiriyordu (biri diğerinin Compose tarafından yeniden oluşturulmasını
    // bekliyordu) — aralarında teorik olarak bir kare boşluk kalabiliyordu, bu da özellikle
    // rezervasyon barlarının olduğu bölgelerde görünür bir titreşime yol açabiliyordu. Şimdi
    // yeni pencere Compose'u beklemeden burada (buildDayWindow ile) doğrudan hesaplanıyor, ay
    // değişimi ve kaydırma düzeltmesi TEK bir senkron blokta art arda uygulanıyor — Compose
    // yeniden oluşturduğunda hem pencere hem kaydırma konumu zaten birbiriyle tutarlı.
    // dispatchRawDelta kullanılıyor (scrollTo değil): o, kullanıcının parmağıyla yaptığı aktif
    // kaydırmayla aynı kilidi (mutex) paylaşıp devreye girdiği an parmak hareketini iptal ediyordu.
    LaunchedEffect(selectedMonth, selectedYear) {
        // Bu effect (selectedMonth, selectedYear) değiştiğinde Compose tarafından iptal edilip
        // yeniden başlatılır — ama bu iptal ANINDA olmuyor. dispatchRawDelta'nın tetiklediği yeni
        // kaydırma değeri, İPTAL EDİLMEDEN ÖNCE aynı (artık bayat) windowDays/selectedMonth
        // kapanışıyla BU coroutine tarafından tekrar işlenebiliyordu — bu da yanlış bir ikinci
        // düzeltmeye ve "Temmuz'da takılı kalma" döngüsüne yol açıyordu. `handled` bayrağı, bu
        // coroutine örneği bir kez düzeltme yaptıktan sonra kendi tetiklediği ek olayları
        // yok sayar; Compose gerçekten yeniden başlattığında taze bir coroutine (taze `handled`)
        // devreye girer.
        var handled = false
        snapshotFlow { horizontalScrollState.value }.collect { v ->
            if (!ilkKonumlamaYapildi || handled) return@collect  // açılış konumlaması bitmeden ay algılama yapma
            val gun = windowDays.getOrNull((v / dayWidthPx).toInt()) ?: return@collect
            if (gun.month == selectedMonth && gun.year == selectedYear) return@collect
            handled = true
            val yeniPencere = buildDayWindow(gun.month, gun.year)
            val idx = yeniPencere.indexOfFirst { it.day == gun.day && it.month == gun.month && it.year == gun.year }
            viewModel.setMonthYear(gun.month, gun.year)
            if (idx >= 0) {
                horizontalScrollState.dispatchRawDelta(idx * dayWidthPx - horizontalScrollState.value)
            }
        }
    }

    // Başlıkta ekrana sığan gün aralığını göster (ör. "28 Tem - 02 Ağu 2026"), tek bir ay adı
    // yerine — bu, gerçek kaydırma konumundan doğrudan hesaplandığı için hiçbir zaman
    // senkron dışı kalmaz (ay takibi/pencere kaydırma mantığından tamamen bağımsız).
    LaunchedEffect(windowDays, takvimViewportWidthPx) {
        snapshotFlow { horizontalScrollState.value }.collect { v ->
            if (takvimViewportWidthPx <= 0 || dayWidthPx <= 0f) return@collect
            // Yuvarlama (floor değil): kaydırma tam gün sınırında durmayabiliyor, bu yüzden
            // solda yarıdan az görünen bir gün kırıntısı "ilk gün" sayılmamalı.
            val startIdx = Math.round(v / dayWidthPx).coerceIn(0, windowDays.lastIndex)
            val visibleCount = (takvimViewportWidthPx / dayWidthPx).toInt().coerceAtLeast(1)
            val endIdx = (startIdx + visibleCount - 1).coerceIn(0, windowDays.lastIndex)
            val startGun = windowDays[startIdx]
            val endGun = windowDays[endIdx]
            val startAy = getMonthNameTurkish(startGun.month, appLanguage).take(3)
            val endAy = getMonthNameTurkish(endGun.month, appLanguage).take(3)
            val label = if (startGun.year == endGun.year) {
                "${startGun.day} $startAy - ${endGun.day} $endAy ${endGun.year}"
            } else {
                "${startGun.day} $startAy ${startGun.year} - ${endGun.day} $endAy ${endGun.year}"
            }
            onRangeLabelChange(label)
        }
    }

    var showDetailsDialog by remember { mutableStateOf(false) }
    var selectedReservationDetails by remember { mutableStateOf<RezervasyonModel?>(null) }

    val stripDays = windowDays.size
    // Şeridin ilk gününün ve son gününün ertesinin gün-başı ms değerleri (rezervasyon barları için)
    val stripStartMs = remember(windowDays) {
        windowDays.first().let { g ->
            Calendar.getInstance().also { it.clear(); it.set(g.year, g.month - 1, g.day) }.timeInMillis
        }
    }
    val stripEndMs = remember(windowDays) {
        windowDays.last().let { g ->
            Calendar.getInstance().also {
                it.clear(); it.set(g.year, g.month - 1, g.day); it.add(Calendar.DAY_OF_MONTH, 1)
            }.timeInMillis
        }
    }

    Column(modifier = Modifier.fillMaxSize()) {
        // Month navigator bar inside the view
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = t("menu_home"),
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
            )

            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                // Oklar da aynı şerit üzerinde konumlanır: komşu ayın 1'ine kaydırır,
                // başlık kaydırmanın kendisinden güncellenir. dispatchRawDelta kullanılıyor
                // (scrollTo değil): o mutex kullanmadığı için aktif bir sürüklemeyle çakışıp
                // titreşim/durma yaratmıyor.
                IconButton(
                    onClick = {
                        horizontalScrollState.dispatchRawDelta(0f - horizontalScrollState.value)
                    },
                    modifier = Modifier
                        .size(36.dp)
                        .background(MaterialTheme.colorScheme.surfaceVariant, CircleShape)
                ) {
                    Icon(Icons.Default.KeyboardArrowLeft, contentDescription = "Önceki", modifier = Modifier.size(20.dp))
                }
                IconButton(
                    onClick = {
                        val hedefV = (selectedMonthStartIndex + selectedMonthDayCount) * dayWidthPx
                        horizontalScrollState.dispatchRawDelta(hedefV - horizontalScrollState.value)
                    },
                    modifier = Modifier
                        .size(36.dp)
                        .background(MaterialTheme.colorScheme.surfaceVariant, CircleShape)
                ) {
                    Icon(Icons.Default.KeyboardArrowRight, contentDescription = "Sonraki", modifier = Modifier.size(20.dp))
                }
            }
        }

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
        ) {
            if (odalar.isEmpty()) {
                Box(
                    modifier = Modifier.fillMaxSize(),
                    contentAlignment = Alignment.Center
                ) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier.padding(32.dp)
                    ) {
                        Text("🏠", fontSize = 48.sp)
                        Spacer(modifier = Modifier.height(12.dp))
                        Text(
                            text = t("res_empty_tip"),
                            fontWeight = FontWeight.Bold,
                            style = MaterialTheme.typography.titleMedium,
                            textAlign = TextAlign.Center
                        )
                        Spacer(modifier = Modifier.height(12.dp))
                        Button(onClick = {
                            if (viewModel.canAddOda()) {
                                viewModel.navigateTo(Screen.OdaEkle())
                            } else {
                                viewModel.setMenuSection(MenuSection.PREMIUM)
                            }
                        }) {
                            Text(t("action_add_room"))
                        }
                    }
                }
            } else {
                var localOdalar by remember { mutableStateOf(odalar) }
                var takvimDraggedId by remember { mutableStateOf<String?>(null) }
                var takvimDragOffset by remember { mutableStateOf(0f) }
                var takvimDragStartIndex by remember { mutableStateOf(-1) }
                val rowHeightPx = with(LocalDensity.current) { 72.dp.toPx() }

                val takvimTargetIndex = if (takvimDraggedId != null && takvimDragStartIndex >= 0) {
                    val shift = Math.round(takvimDragOffset / rowHeightPx)
                    (takvimDragStartIndex + shift).coerceIn(0, localOdalar.lastIndex)
                } else -1

                LaunchedEffect(odalar) {
                    if (takvimDraggedId == null) localOdalar = odalar
                }

                val gridLineColor = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.5f)
                val cellBg = MaterialTheme.colorScheme.background
                val kapaliGunZemin = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.07f)
                val kapaliGunCizgi = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.18f)

                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .verticalScroll(verticalScrollState)
                ) {
                    Row(modifier = Modifier.fillMaxWidth()) {
                        // Left Room Names block with drag handles
                        Column(modifier = Modifier.width(110.dp)) {
                            Box(
                                modifier = Modifier
                                    .height(60.dp)
                                    .fillMaxWidth()
                                    .background(MaterialTheme.colorScheme.surfaceVariant)
                                    .padding(horizontal = 8.dp),
                                contentAlignment = Alignment.CenterStart
                            ) {
                                Text(
                                    text = t("res_room").uppercase(),
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 10.sp,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f)
                                )
                            }
                            HorizontalDivider()

                            localOdalar.forEachIndexed { index, oda ->
                                val isDragging = takvimDraggedId == oda.id
                                val isTarget = takvimDraggedId != null && !isDragging && index == takvimTargetIndex

                                if (isTarget && takvimTargetIndex < takvimDragStartIndex) {
                                    Box(modifier = Modifier.fillMaxWidth().height(2.dp).background(MaterialTheme.colorScheme.primary))
                                }
                                Row(
                                    modifier = Modifier
                                        .height(72.dp)
                                        .fillMaxWidth()
                                        .background(
                                            when {
                                                isDragging -> MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.5f)
                                                else -> Color.Transparent
                                            }
                                        ),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .fillMaxHeight()
                                            .clickable { if (takvimDraggedId == null) viewModel.navigateTo(Screen.OdaEkle(oda)) }
                                            .padding(horizontal = 6.dp, vertical = 4.dp),
                                        contentAlignment = Alignment.CenterStart
                                    ) {
                                        Column {
                                            Row(verticalAlignment = Alignment.CenterVertically) {
                                                Text(getRoomTypeEmoji(oda.tur), modifier = Modifier.padding(end = 2.dp), fontSize = 11.sp)
                                                Text(
                                                    text = oda.isim,
                                                    fontWeight = FontWeight.Bold,
                                                    fontSize = 11.sp,
                                                    maxLines = 1,
                                                    color = MaterialTheme.colorScheme.onSurface,
                                                    overflow = TextOverflow.Ellipsis
                                                )
                                            }
                                            Text(
                                                text = if (!oda.aktif) "🔒 ${t("oda_etiket_pasif")}" else "${oda.kisiSayisi} ${t("res_guests")}",
                                                fontSize = 9.sp,
                                                color = if (!oda.aktif) MaterialTheme.colorScheme.error
                                                        else MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f),
                                                fontWeight = FontWeight.Medium
                                            )
                                        }
                                    }
                                    Icon(
                                        Icons.Default.DragHandle,
                                        contentDescription = null,
                                        tint = if (isDragging) MaterialTheme.colorScheme.primary
                                               else MaterialTheme.colorScheme.onSurface.copy(alpha = 0.25f),
                                        modifier = Modifier
                                            .size(18.dp)
                                            .pointerInput(oda.id) {
                                                detectDragGesturesAfterLongPress(
                                                    onDragStart = {
                                                        takvimDraggedId = oda.id
                                                        takvimDragStartIndex = localOdalar.indexOfFirst { it.id == oda.id }
                                                        takvimDragOffset = 0f
                                                    },
                                                    onDrag = { _, delta ->
                                                        takvimDragOffset += delta.y
                                                    },
                                                    onDragEnd = {
                                                        val from = takvimDragStartIndex
                                                        val shift = Math.round(takvimDragOffset / rowHeightPx)
                                                        val to = (from + shift).coerceIn(0, localOdalar.lastIndex)
                                                        if (from >= 0 && from != to) {
                                                            localOdalar = localOdalar.toMutableList().apply { add(to, removeAt(from)) }
                                                            viewModel.reorderOdalar(localOdalar)
                                                        }
                                                        takvimDraggedId = null
                                                        takvimDragOffset = 0f
                                                        takvimDragStartIndex = -1
                                                    },
                                                    onDragCancel = {
                                                        takvimDraggedId = null
                                                        takvimDragOffset = 0f
                                                        takvimDragStartIndex = -1
                                                    }
                                                )
                                            }
                                    )
                                }
                                if (isTarget && takvimTargetIndex >= takvimDragStartIndex) {
                                    Box(modifier = Modifier.fillMaxWidth().height(2.dp).background(MaterialTheme.colorScheme.primary))
                                }
                                HorizontalDivider()
                            }
                        }

                        // Right Grid area (Horizontal Scrolling)
                        // Overscroll (kenar gerilme) efekti kapalı: açıkken ay sonunda artan
                        // kaydırmayı kendine alıyor ve otomatik ay geçişi tetiklenemiyor
                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .onSizeChanged { takvimViewportWidthPx = it.width }
                                .horizontalScroll(horizontalScrollState)
                        ) {
                            // Headers (Days)
                            Row {
                                windowDays.forEach { gun ->
                                    val isCurrent = isToday(gun.day, gun.month, gun.year)
                                    val isWe = isWeekend(gun.day, gun.month, gun.year)

                                    val bgCol = when {
                                        isCurrent -> MaterialTheme.colorScheme.primaryContainer
                                        isWe -> WeekendPink
                                        else -> MaterialTheme.colorScheme.surfaceVariant
                                    }

                                    Box(
                                        modifier = Modifier
                                            .width(72.dp)
                                            .height(60.dp)
                                            .background(bgCol)
                                            .drawBehind {
                                                drawLine(
                                                    gridLineColor,
                                                    Offset(size.width, 0f),
                                                    Offset(size.width, size.height),
                                                    strokeWidth = 1f
                                                )
                                            },
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Column(
                                            horizontalAlignment = Alignment.CenterHorizontally,
                                            verticalArrangement = Arrangement.spacedBy(2.dp)
                                        ) {
                                            Text(
                                                text = if (gun.day == 1) "1 ${getMonthNameTurkish(gun.month, appLanguage).take(3)}" else gun.day.toString(),
                                                fontWeight = FontWeight.Bold,
                                                fontSize = if (gun.day == 1) 10.sp else 12.sp,
                                                color = if (isCurrent) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                            Text(
                                                text = getDayNameAbbreviation2Letter(gun.day, gun.month, gun.year, appLanguage),
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.Medium,
                                                color = if (isCurrent) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.8f)
                                            )
                                        }
                                    }
                                }
                            }
                            HorizontalDivider(modifier = Modifier.width((stripDays * 72).dp))

                            // Room rows grid filling cells
                            localOdalar.forEachIndexed { index, oda ->
                                val isDragging = takvimDraggedId == oda.id
                                val isTarget = takvimDraggedId != null && !isDragging && index == takvimTargetIndex
                                if (isTarget && takvimTargetIndex < takvimDragStartIndex) {
                                    Box(modifier = Modifier.height(2.dp).fillMaxWidth().background(MaterialTheme.colorScheme.primary))
                                }
                                Box(
                                    modifier = Modifier
                                        .height(72.dp)
                                        .width((stripDays * 72).dp)
                                        .background(
                                            when {
                                                isDragging -> MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.2f)
                                                else -> Color.Transparent
                                            }
                                        )
                                ) {
                                    // Renk + tıklama katmanı
                                    Row(modifier = Modifier.fillMaxSize()) {
                                        windowDays.forEach { gun ->
                                            val day = gun.day
                                            val rez = getReservationForDay(oda, day, gun.year, gun.month, rezervasyonlar)
                                            // Aynı gün hem çıkış hem giriş olabileceğinden bunu rez'den bağımsız hesapla
                                            val cikisRez = getCheckoutReservationForDay(oda, day, gun.year, gun.month, rezervasyonlar)
                                            val isStart = rez != null && isReservationStartDay(rez, day, gun.year, gun.month)
                                            val isLast = rez != null && isReservationLastOccupiedDay(rez, day, gun.year, gun.month)
                                            // Sadece tam olarak 1 günlük boşluk varsa (çıkıştan hemen sonraki gün dolu ise) + göster
                                            val gunMs = Calendar.getInstance().apply { clear(); set(gun.year, gun.month - 1, day) }.timeInMillis
                                            val airbnbBlok = if (rez == null) airbnbDolular[oda.id]?.geceyiKapsayan(gunMs) else null
                                            val airbnbBaslangic = airbnbBlok != null &&
                                                (getDayStartMsForCal(airbnbBlok.baslangicMs) == gunMs || gun == windowDays.first())
                                            val gunKapali = rez == null && airbnbBlok == null && oda.kapaliMi(gunMs)
                                            val isSingleNightGap = cikisRez != null && run {
                                                val nextDayMs = getDayStartMsForCal(cikisRez.cikisTarihiMs) + 24L * 60 * 60 * 1000
                                                rezervasyonlar.any { r ->
                                                    r.odaId == oda.id && r.id != cikisRez.id &&
                                                        getDayStartMsForCal(r.girisTarihiMs) <= nextDayMs &&
                                                        getDayStartMsForCal(r.cikisTarihiMs) > nextDayMs
                                                }
                                            }

                                            Box(
                                                modifier = Modifier
                                                    .width(72.dp)
                                                    .fillMaxHeight()
                                                    .drawBehind {
                                                        drawLine(
                                                            gridLineColor,
                                                            Offset(size.width, 0f),
                                                            Offset(size.width, size.height),
                                                            strokeWidth = 1f
                                                        )
                                                    }
                                                    .clickable {
                                                        if (rez != null) {
                                                            selectedReservationDetails = rez
                                                            showDetailsDialog = true
                                                        } else if (airbnbBlok != null) {
                                                            Toast.makeText(
                                                                context,
                                                                "Airbnb rezervasyonu: ${odaKisaTarih(airbnbBlok.baslangicMs)} – ${odaKisaTarih(airbnbBlok.bitisMs)}",
                                                                Toast.LENGTH_SHORT
                                                            ).show()
                                                        } else if (gunKapali) {
                                                            Toast.makeText(
                                                                context,
                                                                odaDurumEtiketi(oda, t) ?: t("oda_rez_kapali_uyari"),
                                                                Toast.LENGTH_SHORT
                                                            ).show()
                                                        } else if (!viewModel.canAddRezervasyon()) {
                                                            viewModel.setMenuSection(MenuSection.PREMIUM)
                                                        } else {
                                                            val startCal = Calendar.getInstance()
                                                            startCal.clear()
                                                            startCal.set(gun.year, gun.month - 1, day)
                                                            val endCal = Calendar.getInstance()
                                                            endCal.clear()
                                                            endCal.set(gun.year, gun.month - 1, day + 1)
                                                            viewModel.navigateTo(
                                                                Screen.RezervasyonEkle(
                                                                    RezervasyonModel(
                                                                        id = "",
                                                                        odaId = oda.id,
                                                                        girisTarihiMs = startCal.timeInMillis,
                                                                        cikisTarihiMs = endCal.timeInMillis,
                                                                        yetiskinSayisi = 1,
                                                                        cocukSayisi = 0,
                                                                        durum = "Beklemede",
                                                                        musteriAdi = "",
                                                                        musteriSoyadi = "",
                                                                        telefonNo = "",
                                                                        email = "",
                                                                        tcKimlikNo = "",
                                                                        toplamUcret = 0.0,
                                                                        kaporaTutari = 0.0,
                                                                        userId = ""
                                                                    )
                                                                )
                                                            )
                                                        }
                                                    }
                                            ) {
                                                Box(modifier = Modifier.fillMaxSize().padding(vertical = 3.dp)) {
                                                    if (airbnbBlok != null) {
                                                        Box(
                                                            modifier = Modifier.fillMaxSize().background(AirbnbRenk),
                                                            contentAlignment = Alignment.CenterStart
                                                        ) {
                                                            if (airbnbBaslangic) {
                                                                Text(
                                                                    "Airbnb",
                                                                    color = Color.White,
                                                                    fontSize = 10.sp,
                                                                    fontWeight = FontWeight.Bold,
                                                                    maxLines = 1,
                                                                    softWrap = false,
                                                                    modifier = Modifier.padding(start = 5.dp)
                                                                )
                                                            }
                                                        }
                                                    }
                                                    if (gunKapali) {
                                                        // Kapalı gün: gri zemin + çapraz tarama. Çıkış yapan misafir varsa üstüne çizilir.
                                                        Canvas(modifier = Modifier.fillMaxSize()) {
                                                            drawRect(kapaliGunZemin)
                                                            val aralik = 12.dp.toPx()
                                                            var x = -size.height
                                                            while (x < size.width) {
                                                                drawLine(
                                                                    kapaliGunCizgi,
                                                                    Offset(x, size.height),
                                                                    Offset(x + size.height, 0f),
                                                                    strokeWidth = 1.5f
                                                                )
                                                                x += aralik
                                                            }
                                                        }
                                                    }
                                                    if (rez != null) {
                                                        val cellCol = rezervasyonRengi(rez.durum)
                                                        // Aynı gün içinde başka bir rezervasyon çıkış yapıyorsa hücre çapraz olarak ikiye bölünür:
                                                        // üst-sol çıkan misafirin rengi, alt-sağ yeni gelen misafirin rengi
                                                        val sameDayCikisRez = if (isStart && cikisRez != null && cikisRez.id != rez.id) cikisRez else null
                                                        Canvas(modifier = Modifier.fillMaxSize()) {
                                                            val sk = size.height * 0.38f
                                                            if (sameDayCikisRez != null) {
                                                                val cikisPath = Path().apply {
                                                                    moveTo(0f, 0f)
                                                                    lineTo(size.width, 0f)
                                                                    lineTo(size.width - sk, size.height)
                                                                    lineTo(0f, size.height)
                                                                    close()
                                                                }
                                                                drawPath(cikisPath, rezervasyonRengi(sameDayCikisRez.durum))
                                                            }
                                                            val path = Path().apply {
                                                                if (isStart) {
                                                                    moveTo(sk, 0f)
                                                                    lineTo(size.width, 0f)
                                                                    lineTo(size.width, size.height)
                                                                    lineTo(0f, size.height)
                                                                } else {
                                                                    moveTo(0f, 0f)
                                                                    lineTo(size.width, 0f)
                                                                    lineTo(size.width, size.height)
                                                                    lineTo(0f, size.height)
                                                                }
                                                                close()
                                                            }
                                                            drawPath(path, cellCol)
                                                            if (sameDayCikisRez != null) {
                                                                // İki rengin birleşmemesi için çapraz kesim üzerine hafif bir boşluk çizgisi
                                                                drawLine(
                                                                    cellBg,
                                                                    Offset(sk, 0f),
                                                                    Offset(0f, size.height),
                                                                    strokeWidth = 3f
                                                                )
                                                            }
                                                        }
                                                    } else if (cikisRez != null) {
                                                        val cellCol = rezervasyonRengi(cikisRez.durum)
                                                        Canvas(modifier = Modifier.fillMaxSize()) {
                                                            val sk = size.height * 0.38f
                                                            val path = Path()
                                                            path.moveTo(0f, 0f)
                                                            path.lineTo(size.width, 0f)
                                                            path.lineTo(size.width - sk, size.height)
                                                            path.lineTo(0f, size.height)
                                                            path.close()
                                                            drawPath(path, cellCol)
                                                        }
                                                        // Sadece tam 1 günlük boşluksa (ertesi gün dolu ise) köşeye + eklenir
                                                        if (isSingleNightGap) {
                                                            Box(modifier = Modifier.fillMaxSize().padding(bottom = 4.dp, end = 2.dp), contentAlignment = Alignment.BottomEnd) {
                                                                Icon(
                                                                    Icons.Default.Add,
                                                                    contentDescription = "Rezervasyon Ekle",
                                                                    tint = MaterialTheme.colorScheme.primary.copy(alpha = 0.5f),
                                                                    modifier = Modifier.size(14.dp)
                                                                )
                                                            }
                                                        }
                                                    } else if (!gunKapali && airbnbBlok == null) {
                                                        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                                                            Icon(
                                                                Icons.Default.Add,
                                                                contentDescription = "Rezervasyon Ekle",
                                                                tint = MaterialTheme.colorScheme.primary.copy(alpha = 0.4f),
                                                                modifier = Modifier.size(20.dp)
                                                            )
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }

                                    // İsim overlay katmanı — tam bar genişliğinde, tıklamayı geçirir
                                    rezervasyonlar.filter { it.odaId == oda.id }.forEach { rez ->
                                        // Konumlar artık aya değil, çizilen gün şeridine göre hesaplanır
                                        if (getDayStartMsForCal(rez.cikisTarihiMs) <= stripStartMs) return@forEach
                                        if (getDayStartMsForCal(rez.girisTarihiMs) >= stripEndMs) return@forEach
                                        val startMs = maxOf(getDayStartMsForCal(rez.girisTarihiMs), stripStartMs)
                                        val endMs = minOf(getDayStartMsForCal(rez.cikisTarihiMs), stripEndMs)
                                        val startIndex = ((startMs - stripStartMs) / (24L * 60 * 60 * 1000)).toInt()
                                        val spanDays = ((endMs - startMs) / (24L * 60 * 60 * 1000)).toInt().coerceAtLeast(1)
                                        val fullName = "${rez.musteriAdi} ${rez.musteriSoyadi}".trim().ifEmpty { rez.email.substringBefore("@") }
                                        val initials = fullName.split(" ").mapNotNull { it.firstOrNull()?.uppercaseChar()?.toString() }.joinToString(".")
                                        val textColor = if (rez.durum == "Kapora Alındı") Color.DarkGray else Color.White
                                        key(rez.id) {
                                            var showInitials by remember { mutableStateOf(false) }
                                            Box(
                                                modifier = Modifier
                                                    .offset(x = (startIndex * 72).dp)
                                                    .width((spanDays * 72).dp)
                                                    .fillMaxHeight()
                                                    .padding(vertical = 3.dp),
                                                contentAlignment = Alignment.Center
                                            ) {
                                                Text(
                                                    text = if (showInitials) initials else fullName,
                                                    color = textColor,
                                                    overflow = TextOverflow.Clip,
                                                    softWrap = false,
                                                    maxLines = 1,
                                                    fontSize = 9.sp,
                                                    fontWeight = FontWeight.Bold,
                                                    textAlign = TextAlign.Center,
                                                    modifier = Modifier.padding(horizontal = 4.dp),
                                                    onTextLayout = { result ->
                                                        if (!showInitials && result.hasVisualOverflow) showInitials = true
                                                    }
                                                )
                                            }
                                        }
                                    }
                                }
                                if (isTarget && takvimTargetIndex >= takvimDragStartIndex) {
                                    Box(modifier = Modifier.height(2.dp).width((stripDays * 72).dp).background(MaterialTheme.colorScheme.primary))
                                }
                                HorizontalDivider(modifier = Modifier.width((stripDays * 72).dp))
                            }
                        }
                    }
                }
            }
        }

        // Color specs legend below
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f))
                .padding(horizontal = 16.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            LegendComponent(color = StatusBeklemede, label = t("res_status_pending"))
            LegendComponent(color = StatusKapora, label = t("res_status_deposit"))
            LegendComponent(color = StatusOdeme, label = t("res_status_paid"))
        }
    }

    // Reservation Details Overlay
    if (showDetailsDialog && selectedReservationDetails != null) {
        val rez = selectedReservationDetails!!
        val associatedRoom = odalar.find { it.id == rez.odaId }

        AlertDialog(
            onDismissRequest = { showDetailsDialog = false },
            confirmButton = {
                Button(
                    onClick = {
                        showDetailsDialog = false
                        viewModel.navigateTo(Screen.RezervasyonEkle(rez))
                    }
                ) {
                    Text(t("action_edit"))
                }
            },
            dismissButton = {
                OutlinedButton(
                    onClick = {
                        viewModel.deleteRezervasyon(rez)
                        showDetailsDialog = false
                    },
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error)
                ) {
                    Text(t("action_delete"))
                }
            },
            title = {
                Text(
                    text = "Rezervasyon Detayı",
                    fontWeight = FontWeight.Bold,
                    style = MaterialTheme.typography.titleMedium
                )
            },
            text = {
                Column(
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(8.dp))
                            .background(
                                when (rez.durum) {
                                    "Ödeme Yapıldı" -> StatusOdeme.copy(alpha = 0.15f)
                                    "Kapora Alındı" -> StatusKapora.copy(alpha = 0.15f)
                                    "Beklemede" -> StatusBeklemede.copy(alpha = 0.15f)
                                    else -> Color.Gray.copy(alpha = 0.15f)
                                }
                            )
                            .padding(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(12.dp)
                                .clip(CircleShape)
                                .background(
                                    when (rez.durum) {
                                        "Ödeme Yapıldı" -> StatusOdeme
                                        "Kapora Alındı" -> StatusKapora
                                        "Beklemede" -> StatusBeklemede
                                        else -> Color.Gray
                                    }
                                )
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = getLocalizedStatus(rez.durum, t),
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                    }

                    ReservationDisplayField(label = t("kayit_field_fullname"), value = "${rez.musteriAdi} ${rez.musteriSoyadi}".trim().ifEmpty { "-" })
                    ReservationDisplayField(label = t("res_room"), value = associatedRoom?.isim ?: "Oda")
                    ReservationDisplayField(label = t("resdetail_email"), value = rez.email.ifEmpty { "-" })
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column {
                            Text(text = t("kayit_field_phone"), fontSize = 9.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f), fontWeight = FontWeight.Medium)
                            Text(text = rez.telefonNo.ifEmpty { "-" }, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
                        }
                        if (rez.telefonNo.isNotBlank()) {
                            FilledTonalButton(
                                onClick = {
                                    val phone = rez.telefonNo.filter { it.isDigit() || it == '+' }
                                    try {
                                        val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:$phone"))
                                        context.startActivity(intent)
                                    } catch (_: Exception) {}
                                },
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                                modifier = Modifier.height(32.dp)
                            ) {
                                Text("📞 " + t("resdetail_call_btn"), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                    ReservationDisplayField(label = t("kayit_field_tc"), value = rez.tcKimlikNo.ifEmpty { "-" })
                    if (rez.aracPlakasi.isNotEmpty()) {
                        ReservationDisplayField(label = t("kayit_field_plate"), value = rez.aracPlakasi)
                    }
                    ReservationDisplayField(label = t("res_dates"), value = "${formatMsDate2(rez.girisTarihiMs, appLanguage)} — ${formatMsDate2(rez.cikisTarihiMs, appLanguage)}")
                    ReservationDisplayField(label = t("res_guests"), value = t("kayit_guest_count_value").replace("{adults}", rez.yetiskinSayisi.toString()).replace("{children}", rez.cocukSayisi.toString()))
                    ReservationDisplayField(label = t("res_total_price"), value = "${formatPrice(rez.toplamUcret)} ₺")
                    ReservationDisplayField(label = t("res_paid_deposit"), value = "${formatPrice(rez.kaporaTutari)} ₺")
                    if (rez.notlar.isNotEmpty()) {
                        ReservationDisplayField(label = t("kayit_field_note"), value = rez.notlar)
                    }
                    Spacer(modifier = Modifier.height(4.dp))
                    val mevcutKayit = kayitlar.firstOrNull { it.rezervasyonId == rez.id }
                    OutlinedButton(
                        onClick = {
                            showDetailsDialog = false
                            viewModel.navigateTo(Screen.KayitFormu(rez, existingKayit = mevcutKayit))
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            if (mevcutKayit != null) "📝 ${t("kayit_edit_btn")}" else "📋 ${t("kayit_create_btn")}",
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                }
            }
        )
    }
}

@Composable
fun LegendComponent(color: Color, label: String) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        Box(modifier = Modifier.size(10.dp).background(color, RoundedCornerShape(2.dp)))
        Text(text = label, fontSize = 9.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
    }
}

@Composable
fun ReservationDisplayField(label: String, value: String) {
    Column {
        Text(text = label, fontSize = 9.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f), fontWeight = FontWeight.Medium)
        Text(text = value, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
    }
}

// -------------------------------------------------------------
// 2. ODALAR EKRANI
// -------------------------------------------------------------
@Composable
fun OdalarContent(
    viewModel: BookingViewModel,
    t: (String) -> String,
    isPro: Boolean = false
) {
    val odalar by viewModel.odalar.collectAsState()
    val odaRezervasyonlari by viewModel.rezervasyonlar.collectAsState()
    var durumOda by remember { mutableStateOf<OdaModel?>(null) }

    durumOda?.let { oda ->
        OdaDurumDialog(
            oda = oda,
            rezervasyonlar = odaRezervasyonlari,
            t = t,
            onDismiss = { durumOda = null },
            onSave = { aktif, bas, bit, neden, onDone -> viewModel.setOdaDurum(oda.id, aktif, bas, bit, neden, onDone) }
        )
    }

    Box(modifier = Modifier.fillMaxSize()) {
        if (odalar.isEmpty()) {
            Column(
                modifier = Modifier.align(Alignment.Center),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("🛏️", fontSize = 48.sp)
                Text(
                    text = t("oda_list_empty"),
                    fontWeight = FontWeight.Bold,
                    style = MaterialTheme.typography.titleMedium
                )
                Text(
                    text = t("oda_list_empty_tip"),
                    fontSize = 13.sp,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f)
                )
            }
        } else {
            val lazyListState = rememberLazyListState()
            var localList by remember(odalar) { mutableStateOf(odalar) }
            var draggedId by remember { mutableStateOf<String?>(null) }
            var dragOffset by remember { mutableStateOf(0f) }

            LaunchedEffect(odalar) {
                if (draggedId == null) localList = odalar
            }

            LazyColumn(
                state = lazyListState,
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                item {
                    Text(
                        text = "${odalar.size} ${t("oda_list_count")}",
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f),
                        modifier = Modifier.padding(bottom = 4.dp)
                    )
                }
                itemsIndexed(localList, key = { _, oda -> oda.id }) { _, oda ->
                    val isDragging = draggedId == oda.id
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .zIndex(if (isDragging) 1f else 0f)
                            .graphicsLayer {
                                translationY = if (isDragging) dragOffset else 0f
                                shadowElevation = if (isDragging) 24f else 0f
                                scaleX = if (isDragging) 1.02f else 1f
                                scaleY = if (isDragging) 1.02f else 1f
                            }
                            .clickable { if (!isDragging) viewModel.navigateTo(Screen.OdaEkle(oda)) },
                        shape = RoundedCornerShape(14.dp),
                        colors = CardDefaults.cardColors(
                            containerColor = if (isDragging)
                                MaterialTheme.colorScheme.primaryContainer
                            else
                                MaterialTheme.colorScheme.surface
                        )
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(16.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(44.dp)
                                        .background(
                                            MaterialTheme.colorScheme.primaryContainer,
                                            RoundedCornerShape(10.dp)
                                        ),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(getRoomTypeEmoji(oda.tur), fontSize = 20.sp)
                                }
                                Column {
                                    Text(
                                        text = oda.isim,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp,
                                        color = MaterialTheme.colorScheme.onSurface
                                    )
                                    Text(
                                        text = "${oda.tur}  •  ${oda.kisiSayisi} ${t("oda_list_capacity")}  •  ${oda.yatakSayisi} ${t("oda_list_bed")}",
                                        fontSize = 11.sp,
                                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.55f)
                                    )
                                    odaDurumEtiketi(oda, t)?.let { etiket ->
                                        Text(
                                            text = etiket,
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.SemiBold,
                                            color = MaterialTheme.colorScheme.error,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }
                            }
                            IconButton(onClick = { durumOda = oda }) {
                                Icon(
                                    if (odaDurumEtiketi(oda, t) != null) Icons.Default.Lock else Icons.Default.LockOpen,
                                    contentDescription = t("oda_durum_title"),
                                    tint = if (odaDurumEtiketi(oda, t) != null) MaterialTheme.colorScheme.error
                                           else MaterialTheme.colorScheme.onSurface.copy(alpha = 0.4f)
                                )
                            }
                            Icon(
                                Icons.Default.DragHandle,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.3f),
                                modifier = Modifier
                                    .padding(start = 8.dp)
                                    .pointerInput(oda.id) {
                                        detectDragGesturesAfterLongPress(
                                            onDragStart = {
                                                draggedId = oda.id
                                                dragOffset = 0f
                                            },
                                            onDrag = { _, delta ->
                                                dragOffset += delta.y
                                                val draggingInfo = lazyListState.layoutInfo.visibleItemsInfo
                                                    .firstOrNull { it.key == draggedId }
                                                if (draggingInfo != null) {
                                                    val dragCenter = draggingInfo.offset + dragOffset + draggingInfo.size / 2
                                                    val target = lazyListState.layoutInfo.visibleItemsInfo
                                                        .firstOrNull { item ->
                                                            item.key is String &&
                                                            item.key != draggedId &&
                                                            dragCenter.toInt() in item.offset..(item.offset + item.size)
                                                        }
                                                    if (target != null) {
                                                        val fromIdx = localList.indexOfFirst { it.id == draggedId }
                                                        val toIdx = localList.indexOfFirst { it.id == target.key }
                                                        if (fromIdx >= 0 && toIdx >= 0) {
                                                            localList = localList.toMutableList().apply {
                                                                add(toIdx, removeAt(fromIdx))
                                                            }
                                                            dragOffset = 0f
                                                        }
                                                    }
                                                }
                                            },
                                            onDragEnd = {
                                                viewModel.reorderOdalar(localList)
                                                draggedId = null
                                                dragOffset = 0f
                                            },
                                            onDragCancel = {
                                                localList = odalar
                                                draggedId = null
                                                dragOffset = 0f
                                            }
                                        )
                                    }
                            )
                        }
                    }
                }
                item { Spacer(modifier = Modifier.height(80.dp)) }
            }
        }

        // FAB — Oda Ekle
        FloatingActionButton(
            onClick = {
                if (viewModel.canAddOda()) {
                    viewModel.navigateTo(Screen.OdaEkle())
                } else {
                    viewModel.setMenuSection(MenuSection.PREMIUM)
                }
            },
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(24.dp),
            containerColor = MaterialTheme.colorScheme.primary,
            contentColor = Color.White
        ) {
            Icon(androidx.compose.material.icons.Icons.Default.Add, contentDescription = "Oda Ekle")
        }

        // Free plan limit badge
        if (!isPro) {
            Box(
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .padding(start = 16.dp, bottom = 32.dp)
                    .background(
                        MaterialTheme.colorScheme.surfaceVariant,
                        RoundedCornerShape(8.dp)
                    )
                    .padding(horizontal = 10.dp, vertical = 6.dp)
            ) {
                Text(
                    text = "${odalar.size}/3 ${t("oda_list_count")} (${t("oda_list_free_badge")})",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Medium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

// -------------------------------------------------------------
// 4. REZERVASYONLAR EKRANI
// -------------------------------------------------------------
@Composable
fun RezervasyonlarContent(
    viewModel: BookingViewModel,
    t: (String) -> String,
    isPro: Boolean = false
) {
    val context = LocalContext.current
    val coroutineScope = rememberCoroutineScope()
    val rawReservations by viewModel.rezervasyonlar.collectAsState()
    val odalar by viewModel.odalar.collectAsState()
    val appLanguage by viewModel.language.collectAsState()

    var searchQuery by remember { mutableStateOf("") }
    var selectedStatusFilter by remember { mutableStateOf("Tümü") }
    var showDownloadDropdown by remember { mutableStateOf(false) }
    var isDownloadingBySim by remember { mutableStateOf(false) }

    val filteredReservations = rawReservations.filter { rez ->
        val matchesSearch = rez.email.contains(searchQuery, ignoreCase = true) ||
                rez.telefonNo.contains(searchQuery) ||
                (odalar.find { it.id == rez.odaId }?.isim ?: "").contains(searchQuery, ignoreCase = true)

        val matchesStatus = when (selectedStatusFilter) {
            "Tümü" -> true
            "Ödendi" -> rez.durum == "Ödeme Yapıldı"
            "Kapora" -> rez.durum == "Kapora Alındı"
            "Beklemede" -> rez.durum == "Beklemede"
            else -> true
        }
        matchesSearch && matchesStatus
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // Search & Export Header
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = { Text(t("res_search_hint"), fontSize = 13.sp) },
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, modifier = Modifier.size(18.dp)) },
                modifier = Modifier
                    .weight(1f)
                    .height(52.dp),
                textStyle = MaterialTheme.typography.bodyMedium,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = MaterialTheme.colorScheme.outline
                ),
                shape = RoundedCornerShape(12.dp),
                singleLine = true
            )

            Spacer(modifier = Modifier.width(8.dp))

            // Download dropdown trigger button
            Box {
                IconButton(
                    onClick = { showDownloadDropdown = true },
                    modifier = Modifier
                        .size(52.dp)
                        .background(MaterialTheme.colorScheme.primaryContainer, RoundedCornerShape(12.dp))
                ) {
                    Icon(Icons.Default.Share, contentDescription = t("action_download"), tint = MaterialTheme.colorScheme.onPrimaryContainer)
                }

                DropdownMenu(
                    expanded = showDownloadDropdown,
                    onDismissRequest = { showDownloadDropdown = false }
                ) {
                    val periods = listOf(
                        "Son 1 Ay"  to 1,
                        "Son 3 Ay"  to 3,
                        "Son 6 Ay"  to 6,
                        "Son 1 Yıl" to 12
                    )
                    periods.forEach { (label, months) ->
                        DropdownMenuItem(
                            text = { Text("📄  $label") },
                            onClick = {
                                showDownloadDropdown = false
                                coroutineScope.launch {
                                    isDownloadingBySim = true
                                    val cutoff = Calendar.getInstance().apply { add(Calendar.MONTH, -months) }.timeInMillis
                                    val periodRez = filteredReservations.filter { it.girisTarihiMs >= cutoff }
                                    val tag = label.replace(" ", "_")
                                    val filename = "Rezervasyonlar_${tag}_${SimpleDateFormat("yyyyMMdd", Locale.getDefault()).format(Date())}.pdf"
                                    val pdfBytes = generateReservationsPdf(periodRez, odalar)
                                    val ok = savePdfToDownloads(context, filename, pdfBytes)
                                    isDownloadingBySim = false
                                    Toast.makeText(context, if (ok) "$filename İndirilenler'e kaydedildi" else "Kaydetme başarısız", Toast.LENGTH_LONG).show()
                                }
                            }
                        )
                    }
                }
            }
        }

        // Status filter pills
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            val filters = listOf("Tümü", "Ödendi", "Kapora", "Beklemede")
            filters.forEach { filter ->
                val isSelected = selectedStatusFilter == filter
                val capCol = when (filter) {
                    "Ödendi" -> StatusOdeme
                    "Kapora" -> StatusKapora
                    "Beklemede" -> StatusBeklemede
                    else -> MaterialTheme.colorScheme.primary
                }
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(16.dp))
                        .background(if (isSelected) capCol else MaterialTheme.colorScheme.surfaceVariant)
                        .clickable { selectedStatusFilter = filter }
                        .padding(horizontal = 14.dp, vertical = 6.dp)
                ) {
                    Text(
                        text = when(filter) {
                            "Tümü" -> t("res_filter_all")
                            "Ödendi" -> t("res_status_paid")
                            "Kapora" -> t("res_status_deposit")
                            "Beklemede" -> t("res_status_pending")
                            else -> filter
                        },
                        color = if (isSelected) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }

        // Animation/Simulated Loader Overlay
        if (isDownloadingBySim) {
            LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
        }

        // List Container
        if (filteredReservations.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                contentAlignment = Alignment.Center
            ) {
                Text(t("res_empty_tip"), color = Color.Gray, style = MaterialTheme.typography.bodyMedium)
            }
        } else {
            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                contentPadding = PaddingValues(bottom = 80.dp)
            ) {
                items(filteredReservations) { rez ->
                    val o = odalar.find { it.id == rez.odaId }
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { viewModel.navigateTo(Screen.RezervasyonEkle(rez)) },
                        shape = RoundedCornerShape(12.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text(getRoomTypeEmoji(o?.tur ?: ""), fontSize = 16.sp, modifier = Modifier.padding(end = 6.dp))
                                    Text(
                                        text = o?.isim ?: "Bilinmeyen Oda",
                                        fontWeight = FontWeight.Bold,
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = MaterialTheme.colorScheme.onSurface
                                    )
                                }

                                val sCol = when (rez.durum) {
                                    "Ödeme Yapıldı" -> StatusOdeme
                                    "Kapora Alındı" -> StatusKapora
                                    else -> StatusBeklemede
                                }
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(8.dp))
                                        .background(sCol.copy(alpha = 0.15f))
                                        .padding(horizontal = 8.dp, vertical = 4.dp)
                                ) {
                                    Text(
                                        text = getLocalizedStatus(rez.durum, t),
                                        color = sCol,
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.height(6.dp))
                            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.3f))
                            Spacer(modifier = Modifier.height(6.dp))

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column {
                                    Text(text = t("resdetail_guest_prefix") + "${rez.musteriAdi} ${rez.musteriSoyadi}".trim().ifEmpty { rez.email.substringBefore("@").replaceFirstChar { it.uppercase() } }, fontWeight = FontWeight.SemiBold, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurface)
                                    Text(text = t("resdetail_phone_prefix") + rez.telefonNo.ifEmpty { "-" }, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f))
                                    Text(
                                        text = "${formatMsDate2(rez.girisTarihiMs, appLanguage).substringBefore(" ")} — ${formatMsDate2(rez.cikisTarihiMs, appLanguage)}",
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Medium,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                }

                                Column(horizontalAlignment = Alignment.End) {
                                    Text(text = "${formatPrice(rez.toplamUcret)} ₺", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = MaterialTheme.colorScheme.onSurface)
                                    if (rez.kaporaTutari > 0) {
                                        Text(text = "Kapora: ${formatPrice(rez.kaporaTutari)} ₺", fontSize = 10.sp, color = Color.Gray)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

// -------------------------------------------------------------
// 3. MÜŞTERİLER EKRANI
// -------------------------------------------------------------
data class MusteriHelper(
    val id: String,
    val adSoyad: String,
    val telefonNo: String,
    val email: String,
    val tcKimlikNo: String,
    val rezervasyonlar: List<RezervasyonModel>,
    val toplamHarcama: Double
)

@Composable
fun MusterilerContent(
    viewModel: BookingViewModel,
    t: (String) -> String
) {
    val context = LocalContext.current
    val coroutineScope = rememberCoroutineScope()
    val rawReservations by viewModel.rezervasyonlar.collectAsState()
    val odalar by viewModel.odalar.collectAsState()
    val appLanguage by viewModel.language.collectAsState()

    var customerSearchQuery by remember { mutableStateOf("") }
    var selectedCustomerForDetails by remember { mutableStateOf<MusteriHelper?>(null) }
    var duzenlenecekMusteri by remember { mutableStateOf<MusteriHelper?>(null) }
    var showReportTypeDropdown by remember { mutableStateOf(false) }
    var isSavingMusterilerSim by remember { mutableStateOf(false) }

    // Aggregate reservations into Unique Customers on-the-fly dynamically (no write race, fully consistent!)
    val customers = remember(rawReservations) {
        rawReservations.groupBy { rez ->
            // cluster by phone, if empty cluster by TC, if empty by email
            val clusteringKey = telefonAnahtari(rez.telefonNo).ifEmpty { rez.tcKimlikNo.ifEmpty { rez.email } }
            clusteringKey.trim().lowercase()
        }.filter { it.key.isNotEmpty() }.map { (clusterKey, group) ->
            val rep = group.maxByOrNull { it.girisTarihiMs } ?: group.first()
            val cleanEmail = rep.email.trim()
            val fullName = "${rep.musteriAdi} ${rep.musteriSoyadi}".trim()
            val formattedName = fullName.ifEmpty {
                cleanEmail.substringBefore("@").replaceFirstChar { it.uppercase() }.ifEmpty { "Misafir" }
            }
            MusteriHelper(
                id = clusterKey,
                adSoyad = formattedName,
                telefonNo = rep.telefonNo,
                email = cleanEmail,
                tcKimlikNo = rep.tcKimlikNo,
                rezervasyonlar = group.sortedByDescending { it.girisTarihiMs },
                toplamHarcama = group.sumOf { it.toplamUcret }
            )
        }.sortedBy { it.adSoyad }
    }

    // Filter customers on local search
    val filteredCustomers = customers.filter {
        it.adSoyad.contains(customerSearchQuery, ignoreCase = true) ||
                it.telefonNo.contains(customerSearchQuery) ||
                it.tcKimlikNo.contains(customerSearchQuery) ||
                it.email.contains(customerSearchQuery, ignoreCase = true)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // Search & Export Header
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            OutlinedTextField(
                value = customerSearchQuery,
                onValueChange = { customerSearchQuery = it },
                placeholder = { Text(t("cust_search_hint"), fontSize = 13.sp) },
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, modifier = Modifier.size(18.dp)) },
                modifier = Modifier
                    .weight(1f)
                    .height(52.dp),
                textStyle = MaterialTheme.typography.bodyMedium,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = MaterialTheme.colorScheme.outline
                ),
                shape = RoundedCornerShape(12.dp),
                singleLine = true
            )

        }

        // List View
        if (filteredCustomers.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                contentAlignment = Alignment.Center
            ) {
                Text(t("res_empty_tip"), color = Color.Gray)
            }
        } else {
            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                contentPadding = PaddingValues(bottom = 80.dp)
            ) {
                items(filteredCustomers) { cust ->
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { selectedCustomerForDetails = cust },
                        shape = RoundedCornerShape(12.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            // Circle Avatar with initials
                            Box(
                                modifier = Modifier
                                    .size(44.dp)
                                    .clip(CircleShape)
                                    .background(MaterialTheme.colorScheme.primaryContainer),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = cust.adSoyad.take(2).uppercase(),
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.onPrimaryContainer,
                                    fontSize = 14.sp
                                )
                            }

                            Spacer(modifier = Modifier.width(12.dp))

                            Column(modifier = Modifier.weight(1f)) {
                                Text(text = cust.adSoyad, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
                                Text(text = cust.telefonNo.ifEmpty { cust.email }, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f))
                            }

                            Column(horizontalAlignment = Alignment.End) {
                                Box(
                                    modifier = Modifier
                                        .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.12f), RoundedCornerShape(6.dp))
                                        .padding(horizontal = 6.dp, vertical = 2.dp)
                                ) {
                                    Text(
                                        text = "${cust.rezervasyonlar.size} Rez",
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 10.sp,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                }
                                Spacer(modifier = Modifier.height(3.dp))
                                Text(text = "${formatPrice(cust.toplamHarcama)} ₺", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = MaterialTheme.colorScheme.secondary)
                            }
                        }
                    }
                }
            }
        }
    }

    // Müşteri düzenleme: ad/telefon tüm rezervasyonlarına ve kayıt formlarına uygulanır
    duzenlenecekMusteri?.let { m ->
        var adInput by remember(m.id) { mutableStateOf(m.adSoyad) }
        var telInput by remember(m.id) { mutableStateOf(m.telefonNo) }
        var kaydediliyor by remember(m.id) { mutableStateOf(false) }
        val yeniAnahtar = telefonAnahtari(telInput)
        val birlesecek = customers.firstOrNull { it.id != m.id && yeniAnahtar.isNotEmpty() && it.id == yeniAnahtar }
        AlertDialog(
            onDismissRequest = { if (!kaydediliyor) duzenlenecekMusteri = null },
            title = { Text(t("cust_edit_title"), fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = adInput,
                        onValueChange = { adInput = it },
                        label = { Text(t("cust_edit_name")) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = telInput,
                        onValueChange = { telInput = it },
                        label = { Text(t("cust_edit_phone")) },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Text(
                        t("cust_edit_note").replace("{n}", m.rezervasyonlar.size.toString()),
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    if (birlesecek != null) {
                        Surface(color = MaterialTheme.colorScheme.tertiaryContainer, shape = RoundedCornerShape(10.dp)) {
                            Text(
                                t("cust_merge_warning").replace("{name}", birlesecek.adSoyad),
                                fontSize = 12.sp,
                                modifier = Modifier.padding(10.dp)
                            )
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(
                    enabled = !kaydediliyor && adInput.isNotBlank() && telInput.filter { it.isDigit() }.length >= 5,
                    onClick = {
                        kaydediliyor = true
                        viewModel.musteriBilgisiGuncelle(m.rezervasyonlar.map { it.id }, adInput, telInput) { ok ->
                            kaydediliyor = false
                            Toast.makeText(context, if (ok) t("cust_edit_saved") else t("cust_edit_failed"), Toast.LENGTH_LONG).show()
                            if (ok) {
                                duzenlenecekMusteri = null
                                selectedCustomerForDetails = null
                            }
                        }
                    }
                ) { Text(t("oda_durum_kaydet"), fontWeight = FontWeight.Bold) }
            },
            dismissButton = {
                TextButton(onClick = { duzenlenecekMusteri = null }, enabled = !kaydediliyor) { Text(t("oda_durum_iptal")) }
            }
        )
    }

    // Customer Detailed Sheet dialog representation
    if (selectedCustomerForDetails != null) {
        val cust = selectedCustomerForDetails!!
        Dialog(onDismissRequest = { selectedCustomerForDetails = null }) {
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 24.dp)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(t("cust_detail_title"), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
                        IconButton(onClick = { selectedCustomerForDetails = null }) {
                            Icon(Icons.Default.Close, contentDescription = null)
                        }
                    }

                    HorizontalDivider()

                    // Info Card Block
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            modifier = Modifier
                                .size(56.dp)
                                .clip(CircleShape)
                                .background(MaterialTheme.colorScheme.primary),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(cust.adSoyad.take(2).uppercase(), color = Color.White, fontWeight = FontWeight.Bold, fontSize = 20.sp)
                        }
                        Spacer(modifier = Modifier.width(16.dp))
                        Column {
                            Text(text = cust.adSoyad, fontWeight = FontWeight.Bold, fontSize = 18.sp, color = MaterialTheme.colorScheme.onSurface)
                            Text(text = "T.C. No: " + cust.tcKimlikNo.ifEmpty { t("res_empty_tip") }, fontSize = 11.sp, color = Color.Gray)
                        }
                    }

                    // Properties
                    val custContext = androidx.compose.ui.platform.LocalContext.current
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(text = "📞 Telefon: ${cust.telefonNo.ifEmpty { "-" }}", fontSize = 12.sp, fontWeight = FontWeight.Medium)
                            if (cust.telefonNo.isNotBlank()) {
                                FilledTonalButton(
                                    onClick = {
                                        val phone = cust.telefonNo.filter { it.isDigit() || it == '+' }
                                        custContext.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:$phone")))
                                    },
                                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                                    modifier = Modifier.height(32.dp)
                                ) { Text("📞 Ara", fontSize = 12.sp, fontWeight = FontWeight.Bold) }
                            }
                        }
                        Text(text = "✉️ Email: ${cust.email}", fontSize = 12.sp, fontWeight = FontWeight.Medium)
                    }

                    OutlinedButton(
                        onClick = { duzenlenecekMusteri = cust },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp)
                    ) { Text("✏️ ${t("cust_edit_btn")}", fontWeight = FontWeight.SemiBold) }

                    HorizontalDivider()

                    // Stays/Reservations History list
                    Text(text = t("cust_history"), fontWeight = FontWeight.Bold, fontSize = 11.sp, color = MaterialTheme.colorScheme.primary)

                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(max = 200.dp)
                            .verticalScroll(rememberScrollState()),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        cust.rezervasyonlar.forEach { rez ->
                            val currentRoomStr = odalar.find { it.id == rez.odaId }?.isim ?: "Oda"
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f))
                                    .padding(8.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column {
                                    Text(text = "$currentRoomStr | ${formatMsDate2(rez.girisTarihiMs, appLanguage).substringBefore(" ")}", fontWeight = FontWeight.Bold, fontSize = 11.sp)
                                    Text(text = getLocalizedStatus(rez.durum, t), fontSize = 9.sp, color = Color.Gray)
                                }
                                Text(text = "${formatPrice(rez.toplamUcret)} ₺", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                        }
                    }

                    HorizontalDivider()

                    // Total analytics line
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(text = t("cust_total_spent"), fontSize = 10.sp, color = Color.Gray)
                            Text(text = "${formatPrice(cust.toplamHarcama)} ₺", fontWeight = FontWeight.Bold, fontSize = 16.sp, color = MaterialTheme.colorScheme.primary)
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text(text = t("cust_bookings_count"), fontSize = 10.sp, color = Color.Gray)
                            Text(text = "${cust.rezervasyonlar.size} Adet", fontWeight = FontWeight.Bold, fontSize = 16.sp, color = MaterialTheme.colorScheme.secondary)
                        }
                    }
                }
            }
        }
    }
}

// -------------------------------------------------------------
// 4. MALİ RAPOR VE DASHBOARD ANALİTİKLERİ
// -------------------------------------------------------------
@Composable
fun MaliRaporContent(
    viewModel: BookingViewModel,
    t: (String) -> String
) {
    val context = LocalContext.current
    val coroutineScope = rememberCoroutineScope()
    val rInCurrentMonth by viewModel.rezervasyonlar.collectAsState()
    val odalar by viewModel.odalar.collectAsState()
    val selectedYear by viewModel.selectedYear.collectAsState()
    val selectedMonth by viewModel.selectedMonth.collectAsState()
    val appLanguage by viewModel.language.collectAsState()

    var showReportDropdown by remember { mutableStateOf(false) }
    var isSavingMaliSim by remember { mutableStateOf(false) }

    // Computations reactively corresponding only to selected screen's Month & Year context window
    val monthlyBookings = remember(rInCurrentMonth, selectedMonth, selectedYear) {
        rInCurrentMonth.filter { rez ->
            val cal = Calendar.getInstance()
            cal.timeInMillis = rez.girisTarihiMs
            val rYear = cal.get(Calendar.YEAR)
            val rMonth = cal.get(Calendar.MONTH) + 1
            rYear == selectedYear && rMonth == selectedMonth
        }
    }

    val totalRevenue = monthlyBookings.sumOf { it.toplamUcret }
    val totalBookingsCount = monthlyBookings.size

    // Seçili ayın sınırları (dolu günleri ay içine kıstlamak için)
    val monthStartMs = remember(selectedMonth, selectedYear) {
        Calendar.getInstance().apply { clear(); set(selectedYear, selectedMonth - 1, 1) }.timeInMillis
    }
    val monthEndMs = remember(selectedMonth, selectedYear) {
        Calendar.getInstance().apply { clear(); set(selectedYear, selectedMonth - 1, 1); add(Calendar.MONTH, 1) }.timeInMillis
    }

    val occupiedDaysCount = remember(monthlyBookings, monthStartMs, monthEndMs) {
        // Oda + gün bazlı benzersiz dolu gün sayısı (aynı gün farklı odalar ayrı sayılır)
        val uniqueRoomDays = mutableSetOf<String>()
        monthlyBookings.forEach { r ->
            var start = getDayStartMsForCal(r.girisTarihiMs)
            val end = getDayStartMsForCal(r.cikisTarihiMs)
            while (start < end) {
                if (start in monthStartMs until monthEndMs) {
                    uniqueRoomDays.add("${r.odaId}|$start")
                }
                start += 24 * 3600 * 1000
            }
        }
        uniqueRoomDays.size
    }

    val daysInThisMonth = getDaysInMonth(selectedMonth, selectedYear)
    val totalApplicableRoomDays = odalar.size * daysInThisMonth
    val vacantDaysCount = if (totalApplicableRoomDays > occupiedDaysCount) totalApplicableRoomDays - occupiedDaysCount else 0

    // Room based statistics computations
    val roomStatsList = remember(monthlyBookings, odalar, monthStartMs, monthEndMs) {
        odalar.map { oda ->
            val roomBookings = monthlyBookings.filter { it.odaId == oda.id }
            val sumRevenues = roomBookings.sumOf { it.toplamUcret }
            val sumDeposits = roomBookings.sumOf { it.kaporaTutari }

            val roomOccDays = mutableSetOf<Long>()
            roomBookings.forEach { r ->
                var s = getDayStartMsForCal(r.girisTarihiMs)
                val e = getDayStartMsForCal(r.cikisTarihiMs)
                while (s < e) {
                    if (s in monthStartMs until monthEndMs) roomOccDays.add(s)
                    s += 24 * 3600 * 1000
                }
            }

            Triple(oda, roomBookings.size, sumRevenues) to (roomOccDays.size to sumDeposits)
        }
    }

    // Status counts
    val statusPaidCount = monthlyBookings.count { it.durum == "Ödeme Yapıldı" }
    val statusDepositCount = monthlyBookings.count { it.durum == "Kapora Alındı" }
    val statusPendingCount = monthlyBookings.count { it.durum == "Beklemede" }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Month navigator bar - ana sayfa stili
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            IconButton(
                onClick = { viewModel.prevMonth() },
                modifier = Modifier
                    .size(36.dp)
                    .background(MaterialTheme.colorScheme.surfaceVariant, CircleShape)
            ) {
                Icon(Icons.Default.KeyboardArrowLeft, contentDescription = t("fin_prev_month"))
            }

            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    text = getMonthNameTurkish(selectedMonth, appLanguage),
                    fontWeight = FontWeight.Bold,
                    style = MaterialTheme.typography.titleMedium
                )
                Text(
                    text = "$selectedYear",
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                )
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                IconButton(
                    onClick = { viewModel.nextMonth() },
                    modifier = Modifier
                        .size(36.dp)
                        .background(MaterialTheme.colorScheme.surfaceVariant, CircleShape)
                ) {
                    Icon(Icons.Default.KeyboardArrowRight, contentDescription = t("fin_next_month"))
                }

                Box {
                    IconButton(
                        onClick = { showReportDropdown = true },
                        modifier = Modifier
                            .size(36.dp)
                            .background(MaterialTheme.colorScheme.primaryContainer, CircleShape)
                    ) {
                        Icon(Icons.Default.Share, contentDescription = t("action_download"), tint = MaterialTheme.colorScheme.onPrimaryContainer, modifier = Modifier.size(18.dp))
                    }

                    DropdownMenu(
                        expanded = showReportDropdown,
                        onDismissRequest = { showReportDropdown = false }
                    ) {
                        DropdownMenuItem(
                            text = { Text(t("export_excel")) },
                            onClick = {
                                showReportDropdown = false
                                coroutineScope.launch {
                                    isSavingMaliSim = true
                                    val monthName = getMonthNameTurkish(selectedMonth, appLanguage)
                                    val filename = "MaliRapor_${monthName}_${selectedYear}.csv"
                                    val csv = generateFinanceCsv(
                                        monthName, selectedYear, totalRevenue, totalBookingsCount,
                                        occupiedDaysCount, vacantDaysCount, roomStatsList,
                                        statusPaidCount, statusDepositCount, statusPendingCount
                                    )
                                    val ok = saveCsvToDownloads(context, filename, csv)
                                    isSavingMaliSim = false
                                    Toast.makeText(context, if (ok) t("fin_saved_toast").replace("{filename}", filename) else t("fin_save_failed_toast"), Toast.LENGTH_LONG).show()
                                }
                            }
                        )
                        DropdownMenuItem(
                            text = { Text(t("export_pdf")) },
                            onClick = {
                                showReportDropdown = false
                                coroutineScope.launch {
                                    isSavingMaliSim = true
                                    val monthName = getMonthNameTurkish(selectedMonth, appLanguage)
                                    val filename = "MaliRapor_${monthName}_${selectedYear}.pdf"
                                    val pdfBytes = generateFinancePdf(
                                        monthName, selectedYear, totalRevenue, totalBookingsCount,
                                        occupiedDaysCount, vacantDaysCount, roomStatsList,
                                        statusPaidCount, statusDepositCount, statusPendingCount
                                    )
                                    val ok = savePdfToDownloads(context, filename, pdfBytes)
                                    isSavingMaliSim = false
                                    Toast.makeText(context, if (ok) t("fin_saved_toast").replace("{filename}", filename) else t("fin_save_failed_toast"), Toast.LENGTH_LONG).show()
                                }
                            }
                        )
                    }
                }
            }
        }

        if (isSavingMaliSim) {
            LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
        }

        // Dashboard statistics responsive row slots (2x2 grid representing stats beautifully)
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                MiniStatWidget(
                    title = t("fin_total_income"),
                    value = "${formatPrice(totalRevenue)} ₺",
                    icon = "💰",
                    color = MaterialTheme.colorScheme.primaryContainer,
                    modifier = Modifier.weight(1f)
                )
                MiniStatWidget(
                    title = t("fin_total_res"),
                    value = "${totalBookingsCount} Adet",
                    icon = "📋",
                    color = MaterialTheme.colorScheme.secondaryContainer,
                    modifier = Modifier.weight(1f)
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                MiniStatWidget(
                    title = t("fin_occupied_days"),
                    value = "${occupiedDaysCount} Gün",
                    icon = "🟢",
                    color = ResourceGreen.copy(alpha = 0.2f),
                    modifier = Modifier.weight(1f)
                )
                MiniStatWidget(
                    title = t("fin_vacant_days"),
                    value = "${vacantDaysCount} Gün",
                    icon = "⚪",
                    color = MaterialTheme.colorScheme.surfaceVariant,
                    modifier = Modifier.weight(1f)
                )
            }
        }

        // ----------------- ROOMS INCOME CHART (CUSTOM BAR CHART DRAWN BY CANVAS GORGEOUSLY) -----------------
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = t("fin_income_chart"),
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.padding(bottom = 12.dp)
                )

                val maxIncomeOfAll = roomStatsList.maxOfOrNull { it.first.third } ?: 1.0
                val maxWeightFactor = if (maxIncomeOfAll > 0) maxIncomeOfAll else 1.0

                Column(
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    roomStatsList.forEach { item ->
                        val oda = item.first.first
                        val sumIncome = item.first.third
                        val fractionalWidth = (sumIncome / maxWeightFactor).toFloat()

                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = oda.isim,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.SemiBold,
                                modifier = Modifier.width(100.dp),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )

                            Spacer(modifier = Modifier.width(8.dp))

                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .height(20.dp)
                                    .background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(4.dp))
                            ) {
                                if (fractionalWidth > 0) {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxHeight()
                                            .fillMaxWidth(fractionalWidth.coerceIn(0.02f, 1f))
                                            .background(MaterialTheme.colorScheme.primary, RoundedCornerShape(4.dp))
                                    )
                                }
                            }

                            Spacer(modifier = Modifier.width(8.dp))

                            Text(
                                text = "${sumIncome.toInt()} ₺",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.width(50.dp),
                                textAlign = TextAlign.End
                            )
                        }
                    }
                }
            }
        }

        // ----------------- ODA BAZLI GELİR TABLOSU -----------------
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = t("fin_room_table_header"),
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.padding(bottom = 12.dp)
                )

                // Headers
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(4.dp))
                        .padding(horizontal = 8.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(t("fin_col_room"), fontWeight = FontWeight.Bold, fontSize = 9.sp, modifier = Modifier.weight(1.5f))
                    Text(t("fin_col_res_count"), fontWeight = FontWeight.Bold, fontSize = 9.sp, modifier = Modifier.weight(1f), textAlign = TextAlign.Center)
                    Text(t("fin_col_dur_days"), fontWeight = FontWeight.Bold, fontSize = 9.sp, modifier = Modifier.weight(1f), textAlign = TextAlign.Center)
                    Text(t("fin_col_total_income"), fontWeight = FontWeight.Bold, fontSize = 9.sp, modifier = Modifier.weight(1.2f), textAlign = TextAlign.End)
                }

                // Table rows
                Spacer(modifier = Modifier.height(4.dp))
                roomStatsList.forEach { item ->
                    val (oda, sizeCount, totalRev) = item.first
                    val (durDays, _) = item.second

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 8.dp, vertical = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(text = oda.isim, fontSize = 10.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1.5f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(text = "$sizeCount", fontSize = 10.sp, modifier = Modifier.weight(1f), textAlign = TextAlign.Center)
                        Text(text = "$durDays", fontSize = 10.sp, modifier = Modifier.weight(1f), textAlign = TextAlign.Center)
                        Text(text = "${formatPrice(totalRev)} ₺", fontSize = 10.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1.2f), textAlign = TextAlign.End)
                    }
                    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.3f))
                }
            }
        }

        // ----------------- STATUS DISTRIBUTION COMPONENT -----------------
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = t("fin_status_distribution"),
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp,
                    color = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.padding(bottom = 12.dp)
                )

                // Beautiful custom drawn stacking linear percentages
                val totalStatusAccum = (statusPaidCount + statusDepositCount + statusPendingCount).toFloat()
                if (totalStatusAccum > 0) {
                    val pcPaid = statusPaidCount / totalStatusAccum
                    val pcDeposit = statusDepositCount / totalStatusAccum
                    val pcPending = statusPendingCount / totalStatusAccum

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(14.dp)
                            .clip(RoundedCornerShape(7.dp))
                    ) {
                        if (pcPaid > 0) {
                            Box(modifier = Modifier.fillMaxHeight().fillMaxWidth(pcPaid).background(StatusOdeme))
                        }
                        if (pcDeposit > 0) {
                            Box(modifier = Modifier.fillMaxHeight().fillMaxWidth(pcDeposit / (1f - pcPaid)).background(StatusKapora))
                        }
                        if (pcPending > 0) {
                            Box(modifier = Modifier.fillMaxHeight().fillMaxWidth(1f).background(StatusBeklemede))
                        }
                    }

                    Spacer(modifier = Modifier.height(12.dp))
                }

                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    StatusRowItem(color = StatusOdeme, label = t("res_status_paid"), count = statusPaidCount, totalRevenue = monthlyBookings.filter { it.durum == "Ödeme Yapıldı" }.sumOf { it.toplamUcret }, unitLabel = t("unit_piece"))
                    StatusRowItem(color = StatusKapora, label = t("res_status_deposit"), count = statusDepositCount, totalRevenue = monthlyBookings.filter { it.durum == "Kapora Alındı" }.sumOf { it.toplamUcret }, unitLabel = t("unit_piece"))
                    StatusRowItem(color = StatusBeklemede, label = t("res_status_pending"), count = statusPendingCount, totalRevenue = monthlyBookings.filter { it.durum == "Beklemede" }.sumOf { it.toplamUcret }, unitLabel = t("unit_piece"))
                }
            }
        }

        Spacer(modifier = Modifier.height(60.dp))
    }
}

@Composable
fun MiniStatWidget(
    title: String,
    value: String,
    icon: String,
    color: Color,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier,
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = color)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(text = title, fontSize = 9.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.8f))
                Text(text = icon, fontSize = 16.sp)
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(text = value, fontSize = 16.sp, fontWeight = FontWeight.ExtraBold, color = MaterialTheme.colorScheme.onSurface)
        }
    }
}

@Composable
fun StatusRowItem(
    color: Color,
    label: String,
    count: Int,
    totalRevenue: Double,
    unitLabel: String = "Adet"
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(modifier = Modifier.size(10.dp).background(color, CircleShape))
            Text(text = label, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier
                    .background(color.copy(alpha = 0.12f), RoundedCornerShape(4.dp))
                    .padding(horizontal = 6.dp, vertical = 2.dp)
            ) {
                Text(text = "$count $unitLabel", fontSize = 9.sp, fontWeight = FontWeight.Bold, color = color)
            }
            Text(text = "${formatPrice(totalRevenue)} ₺", fontWeight = FontWeight.Bold, fontSize = 11.sp)
        }
    }
}

// -------------------------------------------------------------
// 5. KAYITLAR EKRANI
// -------------------------------------------------------------
@Composable
fun KayitlarContent(viewModel: BookingViewModel) {
    val kayitlar by viewModel.kayitlar.collectAsState()
    val context = LocalContext.current
    val odalar by viewModel.odalar.collectAsState()
    val appLanguage by viewModel.language.collectAsState()
    fun t(key: String) = Localizer.get(key, appLanguage)
    val kayitSilmeHata by viewModel.kayitSilmeHata.collectAsState()

    var deleteTarget by remember { mutableStateOf<com.example.data.model.KayitModel?>(null) }
    var searchQuery by remember { mutableStateOf("") }
    var sadeceBugün by remember { mutableStateOf(false) }

    LaunchedEffect(kayitSilmeHata) {
        kayitSilmeHata?.let {
            android.widget.Toast.makeText(context, t("kayitlar_delete_error").replace("{error}", it), android.widget.Toast.LENGTH_LONG).show()
            viewModel.clearKayitSilmeHata()
        }
    }

    if (deleteTarget != null) {
        AlertDialog(
            onDismissRequest = { deleteTarget = null },
            title = { Text(t("kayitlar_delete_title"), fontWeight = FontWeight.Bold) },
            text = { Text(t("kayitlar_delete_confirm").replace("{name}", deleteTarget!!.musteriAdSoyad)) },
            confirmButton = {
                Button(
                    onClick = {
                        viewModel.deleteKayit(deleteTarget!!.id)
                        deleteTarget = null
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error)
                ) { Text(t("action_delete"), color = Color.White) }
            },
            dismissButton = {
                TextButton(onClick = { deleteTarget = null }) { Text(t("prem_giveup")) }
            }
        )
    }

    Column(modifier = Modifier.fillMaxSize()) {

        // Bugün / Tüm Kayıtlar tab menüsü
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            val tabShape = RoundedCornerShape(10.dp)
            listOf(false to t("kayitlar_tab_all"), true to t("kayitlar_tab_today")).forEach { (isBugün, label) ->
                if (sadeceBugün == isBugün) {
                    Button(
                        onClick = { sadeceBugün = isBugün },
                        modifier = Modifier.weight(1f),
                        shape = tabShape
                    ) { Text(label, fontSize = 13.sp, fontWeight = FontWeight.SemiBold) }
                } else {
                    OutlinedButton(
                        onClick = { sadeceBugün = isBugün },
                        modifier = Modifier.weight(1f),
                        shape = tabShape
                    ) { Text(label, fontSize = 13.sp) }
                }
            }
        }

        // Arama
        OutlinedTextField(
            value = searchQuery,
            onValueChange = { searchQuery = it },
            placeholder = { Text(t("kayitlar_search_hint")) },
            leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 4.dp),
            shape = RoundedCornerShape(12.dp),
            singleLine = true
        )

        if (kayitlar.isEmpty()) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("🗂️", fontSize = 48.sp)
                    Text(
                        "Henüz kayıt formu oluşturulmadı",
                        fontSize = 16.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f)
                    )
                    Text(
                        "Rezervasyon detayından 'Kayıt Formu Oluştur'\nbutonunu kullanın",
                        fontSize = 13.sp,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.4f),
                        textAlign = TextAlign.Center
                    )
                }
            }
        } else {
            val bugunBaslangic = run {
                val cal = java.util.Calendar.getInstance()
                cal.set(java.util.Calendar.HOUR_OF_DAY, 0)
                cal.set(java.util.Calendar.MINUTE, 0)
                cal.set(java.util.Calendar.SECOND, 0)
                cal.set(java.util.Calendar.MILLISECOND, 0)
                cal.timeInMillis
            }
            val bugunBitis = bugunBaslangic + 86_400_000L

            val tabFiltered = if (sadeceBugün)
                kayitlar.filter { it.olusturmaZamaniMs in bugunBaslangic until bugunBitis }
            else kayitlar

            val filtered = if (searchQuery.isBlank()) tabFiltered
            else tabFiltered.filter {
                it.musteriAdSoyad.contains(searchQuery, ignoreCase = true) ||
                it.odaIsim.contains(searchQuery, ignoreCase = true) ||
                it.telefonNo.contains(searchQuery)
            }

            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                item {
                    Text(
                        "${filtered.size} kayıt",
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f),
                        modifier = Modifier.padding(bottom = 2.dp)
                    )
                }
                items(filtered, key = { it.id }) { kayit ->
                    KayitCard(
                        kayit = kayit,
                        onDelete = { deleteTarget = kayit },
                        onPdfGoruntule = {
                            when {
                                kayit.pdfUrl.isNotEmpty() -> {
                                    // Firebase Storage URL'si varsa direkt aç
                                    val intent = android.content.Intent(android.content.Intent.ACTION_VIEW,
                                        android.net.Uri.parse(kayit.pdfUrl))
                                    context.startActivity(intent)
                                }
                                else -> {
                                    // Yerel dosyaya bak
                                    val dir = context.getExternalFilesDir("kayitlar")
                                    val dosya = java.io.File(dir, "kayit_${kayit.id}.pdf")
                                    if (dosya.exists()) {
                                        val uri = androidx.core.content.FileProvider.getUriForFile(
                                            context, "${context.packageName}.provider", dosya
                                        )
                                        val intent = android.content.Intent(android.content.Intent.ACTION_VIEW).apply {
                                            setDataAndType(uri, "application/pdf")
                                            addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION)
                                        }
                                        context.startActivity(android.content.Intent.createChooser(intent, "PDF Görüntüle"))
                                    } else {
                                        Toast.makeText(context, "PDF bulunamadı. Yeniden oluşturun.", Toast.LENGTH_SHORT).show()
                                    }
                                }
                            }
                        },
                        onPdfYeniden = {
                            val rez = viewModel.rezervasyonlar.value.find { it.id == kayit.rezervasyonId }
                            if (rez != null) {
                                viewModel.navigateTo(com.example.ui.navigation.Screen.KayitFormu(rez, existingKayit = kayit))
                            } else {
                                Toast.makeText(context, "Rezervasyon bulunamadı", Toast.LENGTH_SHORT).show()
                            }
                        }
                    )
                }
                item { Spacer(modifier = Modifier.height(80.dp)) }
            }
        }
    }
}

@Composable
private fun KayitCard(
    kayit: com.example.data.model.KayitModel,
    onDelete: () -> Unit,
    onPdfYeniden: () -> Unit,
    onPdfGoruntule: () -> Unit
) {
    val dateFormat = remember { java.text.SimpleDateFormat("dd.MM.yyyy", java.util.Locale.getDefault()) }

    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(14.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        kayit.musteriAdSoyad,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 16.sp,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Text(
                        kayit.odaIsim,
                        fontSize = 13.sp,
                        color = MaterialTheme.colorScheme.primary,
                        fontWeight = FontWeight.SemiBold
                    )
                }
                IconButton(onClick = onDelete) {
                    Icon(
                        Icons.Filled.Delete,
                        contentDescription = "Sil",
                        tint = MaterialTheme.colorScheme.error
                    )
                }
            }

            HorizontalDivider(thickness = 0.5.dp)

            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    KayitInfoRow("📅", "Giriş", dateFormat.format(java.util.Date(kayit.girisTarihiMs)))
                    KayitInfoRow("📅", "Çıkış", dateFormat.format(java.util.Date(kayit.cikisTarihiMs)))
                }
                Column(verticalArrangement = Arrangement.spacedBy(4.dp), horizontalAlignment = Alignment.End) {
                    if (kayit.telefonNo.isNotEmpty()) {
                        KayitInfoRow("📞", "", kayit.telefonNo)
                    }
                    if (kayit.email.isNotEmpty()) {
                        KayitInfoRow("✉️", "", kayit.email)
                    }
                }
            }

            Text(
                "Form tarihi: ${dateFormat.format(java.util.Date(kayit.olusturmaZamaniMs))}",
                fontSize = 10.sp,
                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.4f)
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                FilledTonalButton(
                    onClick = onPdfGoruntule,
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(10.dp)
                ) {
                    Text("👁 Görüntüle", fontWeight = FontWeight.SemiBold, fontSize = 12.sp)
                }
                FilledTonalButton(
                    onClick = onPdfYeniden,
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(10.dp)
                ) {
                    Text("📤 Yeniden Gönder", fontWeight = FontWeight.SemiBold, fontSize = 12.sp)
                }
            }
        }
    }
}

@Composable
private fun KayitInfoRow(emoji: String, label: String, value: String) {
    Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(emoji, fontSize = 12.sp)
        if (label.isNotEmpty()) Text("$label:", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f))
        Text(value, fontSize = 12.sp, fontWeight = FontWeight.Medium)
    }
}

// -------------------------------------------------------------
// 5. AYARLAR EKRANI
// -------------------------------------------------------------
@Composable
fun AyarlarContent(
    viewModel: BookingViewModel,
    t: (String) -> String
) {
    val focusManager = LocalFocusManager.current

    val darkModeSec by viewModel.darkMode.collectAsState()
    val notifSec by viewModel.notificationsEnabled.collectAsState()
    val languageSec by viewModel.language.collectAsState()
    val plan by viewModel.plan.collectAsState()
    val isPro = plan != "free"
    val planEndMs by viewModel.planEndMs.collectAsState()
    val pendingDowngrade by viewModel.pendingDowngrade.collectAsState()
    var showDowngradeConfirm by remember { mutableStateOf(false) }

    if (showDowngradeConfirm) {
        val endDate = if (planEndMs > 0L)
            java.text.SimpleDateFormat("dd.MM.yyyy", java.util.Locale.getDefault()).format(java.util.Date(planEndMs))
        else null
        val planLabel = t("prem_name_$plan")
        androidx.compose.material3.AlertDialog(
            onDismissRequest = { showDowngradeConfirm = false },
            title = { Text(t("set_cancel_title"), fontWeight = FontWeight.Bold) },
            text = {
                Text(
                    if (endDate != null)
                        t("prem_downgrade_confirm_msg_dated").replace("{plan}", planLabel).replace("{date}", endDate)
                    else
                        t("prem_downgrade_confirm_msg_default"),
                    fontSize = 14.sp,
                    lineHeight = 20.sp
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        viewModel.requestDowngrade()
                        showDowngradeConfirm = false
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFD32F2F))
                ) { Text(t("prem_confirm"), color = Color.White) }
            },
            dismissButton = {
                TextButton(onClick = { showDowngradeConfirm = false }) { Text(t("prem_giveup")) }
            }
        )
    }

    val initialName by viewModel.bizName.collectAsState()
    val initialPhone by viewModel.bizPhone.collectAsState()
    val initialAddress by viewModel.bizAddress.collectAsState()
    val initialWhatsappNo by viewModel.bizWhatsappNo.collectAsState()

    var nameInput by remember { mutableStateOf(initialName) }
    var phoneInput by remember { mutableStateOf(initialPhone) }
    var addressInput by remember { mutableStateOf(initialAddress) }
    var whatsappNoInput by remember { mutableStateOf(initialWhatsappNo) }

    // Sync input values if viewmodel updates from external sources
    LaunchedEffect(initialName, initialPhone, initialAddress, initialWhatsappNo) {
        nameInput = initialName
        phoneInput = initialPhone
        addressInput = initialAddress
        whatsappNoInput = initialWhatsappNo
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Plan Status Card
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(
                containerColor = if (isPro) Color(0xFF0D47A1) else MaterialTheme.colorScheme.surfaceVariant
            )
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        val planEmoji = when (plan) {
                            "starter" -> "🌱"; "basic" -> "⭐"; "pro" -> "🚀"; "full" -> "💎"; else -> "🔒"
                        }
                        val planLabel = when (plan) {
                            "starter" -> t("prem_plan_starter_label")
                            "basic"   -> t("prem_plan_basic_label")
                            "pro"     -> t("prem_plan_pro_label")
                            "full"    -> t("prem_plan_full_label")
                            else      -> t("prem_plan_free_label")
                        }
                        Text(
                            text = "$planEmoji $planLabel",
                            fontWeight = FontWeight.ExtraBold,
                            fontSize = 16.sp,
                            color = if (isPro) Color.White else MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Text(
                        text = when (plan) {
                            "starter" -> t("set_plan_desc_starter")
                            "basic"   -> t("set_plan_desc_basic")
                            "pro"     -> t("set_plan_desc_pro")
                            "full"    -> t("set_plan_desc_full")
                            else      -> t("set_plan_desc_free")
                        },
                        fontSize = 12.sp,
                        color = if (isPro) Color.White.copy(alpha = 0.7f) else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f)
                    )
                    val hakDurumu by viewModel.rezervasyonHakki.collectAsState()
                    val sayacDurumu by viewModel.kullanilanRezervasyon.collectAsState()
                    val rezDurumu by viewModel.rezervasyonlar.collectAsState()
                    val sureDoldu by viewModel.paketSuresiDoldu.collectAsState()
                    val kalan = remember(hakDurumu, sayacDurumu, rezDurumu, plan) { viewModel.kalanRezervasyonHakki() }
                    val bilgiRengi = if (isPro) Color.White else MaterialTheme.colorScheme.onSurfaceVariant
                    Text(
                        text = t("set_kalan_hak").replace("{n}", if (kalan == Long.MAX_VALUE) t("prem_unlimited") else kalan.toString()),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = bilgiRengi,
                        modifier = Modifier.padding(top = 4.dp)
                    )
                    if (sureDoldu) {
                        Text(t("set_paket_doldu"), fontSize = 12.sp, fontWeight = FontWeight.Bold, color = Color(0xFFE57373))
                    } else if (hakDurumu != null && isPro && planEndMs > 0L) {
                        Text(
                            t("set_paket_bitis").replace("{date}", java.text.SimpleDateFormat("dd.MM.yyyy", java.util.Locale.getDefault()).format(java.util.Date(planEndMs))),
                            fontSize = 12.sp,
                            color = bilgiRengi.copy(alpha = 0.8f)
                        )
                    }
                }
                if (!isPro) {
                    Button(
                        onClick = { viewModel.setMenuSection(MenuSection.PREMIUM) },
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF0D47A1))
                    ) {
                        Text(t("set_go_premium"), fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    }
                } else {
                    val context = androidx.compose.ui.platform.LocalContext.current
                    TextButton(
                        onClick = {
                            if (pendingDowngrade) {
                                val endDate = if (planEndMs > 0L)
                                    java.text.SimpleDateFormat("dd.MM.yyyy", java.util.Locale.getDefault()).format(java.util.Date(planEndMs))
                                else null
                                android.widget.Toast.makeText(
                                    context,
                                    if (endDate != null) t("prem_downgrade_pending_toast_dated").replace("{date}", endDate)
                                    else t("prem_downgrade_pending_toast"),
                                    android.widget.Toast.LENGTH_LONG
                                ).show()
                            } else {
                                showDowngradeConfirm = true
                            }
                        }
                    ) {
                        Text(
                            if (pendingDowngrade) t("prem_pending_cancel") else t("set_cancel_title"),
                            color = Color.White.copy(alpha = 0.6f),
                            fontSize = 11.sp
                        )
                    }
                }
            }
        }

        // Business Section Card
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("🏢", fontSize = 18.sp)
                    Text(t("set_biz_title"), fontWeight = FontWeight.ExtraBold, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                }

                OutlinedTextField(
                    value = nameInput,
                    onValueChange = { nameInput = it },
                    label = { Text(t("set_biz_name")) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp)
                )

                OutlinedTextField(
                    value = phoneInput,
                    onValueChange = { phoneInput = it },
                    label = { Text(t("set_biz_phone")) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone)
                )

                OutlinedTextField(
                    value = whatsappNoInput,
                    onValueChange = { whatsappNoInput = it },
                    label = { Text(t("bizprof_whatsapp_label")) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone)
                )

                OutlinedTextField(
                    value = addressInput,
                    onValueChange = { addressInput = it },
                    label = { Text(t("set_biz_address")) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp)
                )

                Button(
                    onClick = {
                        focusManager.clearFocus()
                        viewModel.updateBusinessDetails(nameInput, phoneInput, addressInput, whatsappNoInput)
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text(t("action_save"))
                }
            }
        }

        // Theme and notification segment cards
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                // Topic header
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("🎨", fontSize = 18.sp)
                    Text(t("set_theme_title"), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                }

                // Dark mode toggle
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(t("set_theme_dark"), color = MaterialTheme.colorScheme.onSurface)
                    Switch(
                        checked = darkModeSec,
                        onCheckedChange = { viewModel.setDarkMode(it) }
                    )
                }

                HorizontalDivider()

                // Notifications toggle
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("🔔", fontSize = 18.sp)
                    Column {
                        Text(t("set_notifications"), fontWeight = FontWeight.Bold, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurface)
                        Text(t("set_notif_desc"), fontSize = 10.sp, color = Color.Gray)
                    }
                    Spacer(modifier = Modifier.weight(1f))
                    Switch(
                        checked = notifSec,
                        onCheckedChange = { viewModel.setNotificationsEnabled(it) }
                    )
                }

                HorizontalDivider()

                // WhatsApp mesaj toggle
                val wpEnabled by viewModel.whatsappEnabled.collectAsState()
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("💬", fontSize = 18.sp)
                    Column {
                        Text(t("set_wp_message_title"), fontWeight = FontWeight.Bold, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurface)
                        Text(t("set_wp_message_desc"), fontSize = 10.sp, color = Color.Gray)
                    }
                    Spacer(modifier = Modifier.weight(1f))
                    Switch(
                        checked = wpEnabled,
                        onCheckedChange = { viewModel.toggleWhatsapp() },
                        colors = SwitchDefaults.colors(
                            checkedThumbColor = Color.White,
                            checkedTrackColor = Color(0xFF25D366)
                        )
                    )
                }
            }
        }

        // Language Card
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("🌐", fontSize = 18.sp)
                    Text(t("set_language_title"), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("tr" to "Türkçe", "en" to "English", "ru" to "Русский").forEach { (code, label) ->
                        FilterChip(
                            selected = languageSec == code,
                            onClick = { viewModel.setLanguage(code) },
                            label = { Text(label) }
                        )
                    }
                }
            }
        }

        // Web Paneli Kartı
        val webCtx = LocalContext.current
        val webUrl = "https://kontak-rezervasyon.web.app"
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("💻", fontSize = 18.sp)
                    Text(t("set_web_title"), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                }
                Text(t("set_web_desc"), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, lineHeight = 17.sp)
                Text("kontak-rezervasyon.web.app", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = MaterialTheme.colorScheme.onSurface)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = { webCtx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(webUrl))) },
                        shape = RoundedCornerShape(10.dp)
                    ) { Text(t("set_web_open")) }
                    OutlinedButton(
                        onClick = {
                            val cm = webCtx.getSystemService(Context.CLIPBOARD_SERVICE) as android.content.ClipboardManager
                            cm.setPrimaryClip(android.content.ClipData.newPlainText("KonTak Web", webUrl))
                            Toast.makeText(webCtx, t("set_web_copied"), Toast.LENGTH_SHORT).show()
                        },
                        shape = RoundedCornerShape(10.dp)
                    ) { Text(t("set_web_copy")) }
                }
            }
        }

        // Konaklama Kuralları Editörü
        val konaklamaKurallari by viewModel.konaklamaKurallari.collectAsState()
        var kurallarDraft by remember(konaklamaKurallari) { mutableStateOf(konaklamaKurallari) }
        var yeniKural by remember { mutableStateOf("") }
        var kurallarExpanded by remember { mutableStateOf(false) }

        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { kurallarExpanded = !kurallarExpanded },
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("📜", fontSize = 18.sp)
                        Text(
                            t("kayit_rules_title"),
                            fontWeight = FontWeight.ExtraBold,
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.primary
                        )
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        if (kurallarDraft.isNotEmpty()) {
                            Text(
                                t("set_rules_count").replace("{n}", kurallarDraft.size.toString()),
                                fontSize = 11.sp,
                                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f)
                            )
                        }
                        Icon(
                            if (kurallarExpanded) Icons.Filled.KeyboardArrowUp else Icons.Filled.KeyboardArrowDown,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f)
                        )
                    }
                }

                if (kurallarExpanded) {
                    HorizontalDivider()

                    if (kurallarDraft.isEmpty()) {
                        Text(
                            t("set_rules_empty"),
                            fontSize = 12.sp,
                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f)
                        )
                    } else {
                        kurallarDraft.forEachIndexed { index, kural ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Text(
                                    "${index + 1}.",
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.width(22.dp)
                                )
                                Text(
                                    kural,
                                    fontSize = 13.sp,
                                    modifier = Modifier.weight(1f),
                                    lineHeight = 18.sp
                                )
                                IconButton(
                                    onClick = { kurallarDraft = kurallarDraft.toMutableList().also { it.removeAt(index) } },
                                    modifier = Modifier.size(32.dp)
                                ) {
                                    Icon(
                                        Icons.Filled.Delete,
                                        contentDescription = t("action_delete"),
                                        tint = MaterialTheme.colorScheme.error,
                                        modifier = Modifier.size(18.dp)
                                    )
                                }
                            }
                            if (index < kurallarDraft.lastIndex) HorizontalDivider(thickness = 0.5.dp)
                        }
                    }

                    HorizontalDivider()

                    // Yeni kural ekleme
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedTextField(
                            value = yeniKural,
                            onValueChange = { yeniKural = it },
                            label = { Text(t("set_rules_add_label")) },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(10.dp),
                            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                            keyboardActions = KeyboardActions(onDone = {
                                if (yeniKural.isNotBlank()) {
                                    kurallarDraft = kurallarDraft + yeniKural.trim()
                                    yeniKural = ""
                                }
                            }),
                            maxLines = 3
                        )
                        FilledTonalButton(
                            onClick = {
                                if (yeniKural.isNotBlank()) {
                                    kurallarDraft = kurallarDraft + yeniKural.trim()
                                    yeniKural = ""
                                }
                            },
                            modifier = Modifier.height(56.dp),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Text("+", fontSize = 18.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    Button(
                        onClick = {
                            focusManager.clearFocus()
                            viewModel.saveKonaklamaKurallari(kurallarDraft)
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text(t("set_rules_save_btn"))
                    }
                }
            }
        }

        // About Box
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f))
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(t("set_about"), fontWeight = FontWeight.Bold, fontSize = 11.sp, color = MaterialTheme.colorScheme.primary)
                Text(t("set_about_desc"), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(modifier = Modifier.height(6.dp))
                Text(t("set_version"), fontWeight = FontWeight.Bold, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f))
            }
        }

        HesabiSilKarti(viewModel, t)

        Spacer(modifier = Modifier.height(80.dp))
    }
}

@Composable
private fun HesabiSilKarti(viewModel: BookingViewModel, t: (String) -> String) {
    val context = LocalContext.current
    var dialogAcik by remember { mutableStateOf(false) }
    var onayMetni by remember { mutableStateOf("") }
    var siliniyor by remember { mutableStateOf(false) }
    val onayKelimesi = t("set_delete_confirm_word")

    if (dialogAcik) {
        androidx.compose.material3.AlertDialog(
            onDismissRequest = { if (!siliniyor) dialogAcik = false },
            title = { Text(t("set_delete_title"), fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.error) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(t("set_delete_desc"), fontSize = 14.sp)
                    Text(t("set_delete_type_hint").replace("{word}", onayKelimesi), fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    OutlinedTextField(
                        value = onayMetni,
                        onValueChange = { onayMetni = it },
                        singleLine = true,
                        enabled = !siliniyor,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp)
                    )
                    if (siliniyor) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                            Text(t("set_delete_progress"), fontSize = 13.sp)
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(
                    enabled = !siliniyor && onayMetni.trim().equals(onayKelimesi, ignoreCase = true),
                    onClick = {
                        siliniyor = true
                        viewModel.hesabiSil { sonuc ->
                            siliniyor = false
                            dialogAcik = false
                            val mesaj = when (sonuc) {
                                BookingViewModel.HesapSilmeSonucu.BASARILI -> t("set_delete_done")
                                BookingViewModel.HesapSilmeSonucu.TEKRAR_GIRIS_GEREKLI -> t("set_delete_relogin")
                                BookingViewModel.HesapSilmeSonucu.HATA -> t("set_delete_error")
                            }
                            Toast.makeText(context, mesaj, Toast.LENGTH_LONG).show()
                        }
                    }
                ) { Text(t("set_delete_btn"), color = MaterialTheme.colorScheme.error, fontWeight = FontWeight.Bold) }
            },
            dismissButton = {
                TextButton(enabled = !siliniyor, onClick = { dialogAcik = false }) { Text(t("action_cancel")) }
            }
        )
    }

    OutlinedButton(
        onClick = { onayMetni = ""; dialogAcik = true },
        modifier = Modifier.fillMaxWidth().height(48.dp),
        shape = RoundedCornerShape(12.dp),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.error.copy(alpha = 0.6f))
    ) {
        Icon(Icons.Filled.Delete, contentDescription = null, modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(8.dp))
        Text(t("set_delete_btn"), fontWeight = FontWeight.SemiBold)
    }
}

// -------------------------------------------------------------
// EXTRA HELPER UTILITIES
// -------------------------------------------------------------
fun getLocalizedStatus(durum: String, t: (String) -> String): String {
    return when(durum) {
        "Ödeme Yapıldı" -> t("res_status_paid")
        "Kapora Alındı" -> t("res_status_deposit")
        "Beklemede" -> t("res_status_pending")
        else -> durum
    }
}

fun getDayNameAbbreviation2Letter(day: Int, month: Int, year: Int, lang: String = "tr"): String {
    val cal = Calendar.getInstance()
    cal.clear()
    cal.set(year, month - 1, day)
    val dow = cal.get(Calendar.DAY_OF_WEEK)
    return when (lang) {
        "en" -> when (dow) {
            Calendar.MONDAY -> "Mo"; Calendar.TUESDAY -> "Tu"; Calendar.WEDNESDAY -> "We"
            Calendar.THURSDAY -> "Th"; Calendar.FRIDAY -> "Fr"; Calendar.SATURDAY -> "Sa"; Calendar.SUNDAY -> "Su"
            else -> ""
        }
        "ru" -> when (dow) {
            Calendar.MONDAY -> "Пн"; Calendar.TUESDAY -> "Вт"; Calendar.WEDNESDAY -> "Ср"
            Calendar.THURSDAY -> "Чт"; Calendar.FRIDAY -> "Пт"; Calendar.SATURDAY -> "Сб"; Calendar.SUNDAY -> "Вс"
            else -> ""
        }
        else -> when (dow) {
            Calendar.MONDAY -> "Pt"
            Calendar.TUESDAY -> "Sa"
            Calendar.WEDNESDAY -> "Ça"
            Calendar.THURSDAY -> "Pe"
            Calendar.FRIDAY -> "Cu"
            Calendar.SATURDAY -> "Ct"
            Calendar.SUNDAY -> "Pz"
            else -> ""
        }
    }
}

private fun localeFor(lang: String): Locale = when (lang) {
    "en" -> Locale.ENGLISH
    "ru" -> Locale("ru")
    else -> Locale("tr")
}

fun formatMsDate2(ms: Long, lang: String = "tr"): String {
    return SimpleDateFormat("dd MMM yyyy", localeFor(lang)).format(Date(ms))
}

// Tutarı düzgün biçimlendirir: tam sayıysa ondalık göstermez, binlik ayraç ekler
fun formatPrice(value: Double): String {
    return if (value == value.toLong().toDouble())
        String.format(Locale("tr"), "%,d", value.toLong())
    else
        String.format(Locale("tr"), "%,.2f", value)
}

fun getMonthNameTurkish(month: Int, lang: String = "tr"): String {
    if (lang != "tr") {
        return java.text.DateFormatSymbols(localeFor(lang)).months.getOrElse(month - 1) { "" }
            .replaceFirstChar { it.uppercase() }
    }
    return when (month) {
        1 -> "Ocak"; 2 -> "Şubat"; 3 -> "Mart"; 4 -> "Nisan"
        5 -> "Mayıs"; 6 -> "Haziran"; 7 -> "Temmuz"; 8 -> "Ağustos"
        9 -> "Eylül"; 10 -> "Ekim"; 11 -> "Kasım"; 12 -> "Aralık"
        else -> ""
    }
}

// Global Color declarations
val WeekendPink = Color(0xFFFFEBEE)
val StatusOdeme = Color(0xFF4CAF50)
val StatusKapora = Color(0xFFFFB74D)
val StatusBeklemede = Color(0xFFE53935)
val ResourceGreen = Color(0xFF2E7D32)

// Helper operations
fun getDaysInMonth(month: Int, year: Int): Int {
    val cal = Calendar.getInstance()
    cal.set(Calendar.YEAR, year)
    cal.set(Calendar.MONTH, month - 1)
    return cal.getActualMaximum(Calendar.DAY_OF_MONTH)
}

fun getRoomTypeEmoji(tur: String): String {
    return when (tur.lowercase(Locale.ROOT)) {
        "daire" -> "🏢"
        "oda" -> "🔑"
        "stüdyo" -> "🏠"
        "karavan" -> "🚐"
        "villa" -> "🏡"
        "apart" -> "🏬"
        else -> "🏨"
    }
}

fun isToday(day: Int, month: Int, year: Int): Boolean {
    val today = Calendar.getInstance()
    return today.get(Calendar.DAY_OF_MONTH) == day &&
            today.get(Calendar.MONTH) + 1 == month &&
            today.get(Calendar.YEAR) == year
}

fun isWeekend(day: Int, month: Int, year: Int): Boolean {
    val cal = Calendar.getInstance()
    cal.set(year, month - 1, day)
    val dayOfWeek = cal.get(Calendar.DAY_OF_WEEK)
    return dayOfWeek == Calendar.SATURDAY || dayOfWeek == Calendar.SUNDAY
}

fun getDayStartMsForCal(ms: Long): Long {
    val cal = Calendar.getInstance()
    cal.timeInMillis = ms
    cal.set(Calendar.HOUR_OF_DAY, 0)
    cal.set(Calendar.MINUTE, 0)
    cal.set(Calendar.SECOND, 0)
    cal.set(Calendar.MILLISECOND, 0)
    return cal.timeInMillis
}

private val AirbnbRenk = Color(0xFFFF5A5F)

/** "0555 123 45 67", "+90 555 123 4567" ve "5551234567" aynı anahtarı verir (web'deki lib/metin.ts ile aynı). */
fun telefonAnahtari(tel: String): String {
    val rakamlar = tel.filter { it.isDigit() }
    return when {
        rakamlar.length == 12 && rakamlar.startsWith("90") -> rakamlar.drop(2)
        rakamlar.length == 11 && rakamlar.startsWith("0") -> rakamlar.drop(1)
        else -> rakamlar
    }
}

fun rezervasyonRengi(durum: String): Color = when (durum) {
    "Ödeme Yapıldı" -> StatusOdeme
    "Kapora Alındı" -> StatusKapora
    "Beklemede" -> StatusBeklemede
    else -> Color.LightGray
}

fun getReservationForDay(
    oda: OdaModel,
    day: Int,
    year: Int,
    month: Int,
    reservations: List<RezervasyonModel>
): RezervasyonModel? {
    val cal = Calendar.getInstance()
    cal.clear()
    cal.set(year, month - 1, day, 12, 0)
    val dayMs = cal.timeInMillis

    return reservations.find { r ->
        r.odaId == oda.id && dayMs >= getDayStartMsForCal(r.girisTarihiMs) && dayMs < getDayStartMsForCal(r.cikisTarihiMs)
    }
}

fun isReservationStartDay(rez: RezervasyonModel, day: Int, year: Int, month: Int): Boolean {
    val cal = Calendar.getInstance()
    cal.timeInMillis = rez.girisTarihiMs
    return cal.get(Calendar.DAY_OF_MONTH) == day &&
            cal.get(Calendar.MONTH) + 1 == month &&
            cal.get(Calendar.YEAR) == year
}

fun isReservationLastOccupiedDay(rez: RezervasyonModel, day: Int, year: Int, month: Int): Boolean {
    val cal = Calendar.getInstance()
    cal.clear()
    cal.set(year, month - 1, day)
    val nextDayMs = getDayStartMsForCal(cal.timeInMillis) + 24L * 60 * 60 * 1000
    return nextDayMs == getDayStartMsForCal(rez.cikisTarihiMs)
}

fun getCheckoutReservationForDay(
    oda: OdaModel,
    day: Int,
    year: Int,
    month: Int,
    reservations: List<RezervasyonModel>
): RezervasyonModel? {
    val cal = Calendar.getInstance()
    cal.clear()
    cal.set(year, month - 1, day)
    val dayMs = getDayStartMsForCal(cal.timeInMillis)
    return reservations.find { r ->
        r.odaId == oda.id && getDayStartMsForCal(r.cikisTarihiMs) == dayMs
    }
}

// -------------------------------------------------------------
// DOSYA KAYDETME & RAPOR ÜRETME
// -------------------------------------------------------------

fun saveCsvToDownloads(context: Context, filename: String, content: String): Boolean {
    return try {
        val bytes = content.toByteArray(Charsets.UTF_8)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, filename)
                put(MediaStore.Downloads.MIME_TYPE, "text/csv")
                put(MediaStore.Downloads.IS_PENDING, 1)
            }
            val uri = context.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: return false
            context.contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
            values.clear()
            values.put(MediaStore.Downloads.IS_PENDING, 0)
            context.contentResolver.update(uri, values, null, null)
        } else {
            @Suppress("DEPRECATION")
            val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
            File(dir, filename).writeBytes(bytes)
        }
        true
    } catch (e: Exception) {
        false
    }
}

fun savePdfToDownloads(context: Context, filename: String, bytes: ByteArray): Boolean {
    return try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, filename)
                put(MediaStore.Downloads.MIME_TYPE, "application/pdf")
                put(MediaStore.Downloads.IS_PENDING, 1)
            }
            val uri = context.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: return false
            context.contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
            values.clear()
            values.put(MediaStore.Downloads.IS_PENDING, 0)
            context.contentResolver.update(uri, values, null, null)
        } else {
            @Suppress("DEPRECATION")
            val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
            File(dir, filename).writeBytes(bytes)
        }
        true
    } catch (e: Exception) {
        false
    }
}

fun generateFinanceCsv(
    monthName: String, year: Int,
    totalRevenue: Double, totalBookingsCount: Int,
    occupiedDaysCount: Int, vacantDaysCount: Int,
    roomStatsList: List<Pair<Triple<OdaModel, Int, Double>, Pair<Int, Double>>>,
    statusPaidCount: Int, statusDepositCount: Int, statusPendingCount: Int
): String {
    val df = SimpleDateFormat("dd.MM.yyyy HH:mm", Locale.getDefault())
    val sb = StringBuilder()
    sb.appendLine("MALİ RAPOR;$monthName $year")
    sb.appendLine()
    sb.appendLine("GENEL ÖZET")
    sb.appendLine("Toplam Gelir;${totalRevenue} TL")
    sb.appendLine("Toplam Rezervasyon;$totalBookingsCount Adet")
    sb.appendLine("Dolu Gün;$occupiedDaysCount Gün")
    sb.appendLine("Boş Gün;$vacantDaysCount Gün")
    sb.appendLine()
    sb.appendLine("ODA BAZLI DETAY")
    sb.appendLine("Oda Adı;Rezervasyon Sayısı;Dolu Gün;Toplam Gelir;Kapora")
    roomStatsList.forEach { item ->
        val (oda, count, totalRev) = item.first
        val (durDays, deposit) = item.second
        sb.appendLine("${oda.isim};$count;$durDays;$totalRev TL;$deposit TL")
    }
    sb.appendLine()
    sb.appendLine("DURUM DAĞILIMI")
    sb.appendLine("Ödeme Yapıldı;$statusPaidCount Adet")
    sb.appendLine("Kapora Alındı;$statusDepositCount Adet")
    sb.appendLine("Beklemede;$statusPendingCount Adet")
    sb.appendLine()
    sb.appendLine("Oluşturulma Tarihi;${df.format(Date())}")
    return sb.toString()
}

fun generateFinancePdf(
    monthName: String, year: Int,
    totalRevenue: Double, totalBookingsCount: Int,
    occupiedDaysCount: Int, vacantDaysCount: Int,
    roomStatsList: List<Pair<Triple<OdaModel, Int, Double>, Pair<Int, Double>>>,
    statusPaidCount: Int, statusDepositCount: Int, statusPendingCount: Int
): ByteArray {
    val document = PdfDocument()
    val pageInfo = PdfDocument.PageInfo.Builder(595, 842, 1).create()
    val page = document.startPage(pageInfo)
    val canvas = page.canvas

    val titlePaint = android.graphics.Paint().apply {
        textSize = 22f; isFakeBoldText = true
        color = android.graphics.Color.parseColor("#1565C0")
    }
    val sectionPaint = android.graphics.Paint().apply {
        textSize = 13f; isFakeBoldText = true
        color = android.graphics.Color.parseColor("#0D47A1")
    }
    val bodyPaint = android.graphics.Paint().apply {
        textSize = 11f
        color = android.graphics.Color.BLACK
    }
    val headerCellPaint = android.graphics.Paint().apply {
        textSize = 10f; isFakeBoldText = true
        color = android.graphics.Color.parseColor("#0D47A1")
    }
    val linePaint = android.graphics.Paint().apply {
        color = android.graphics.Color.parseColor("#BBBBBB"); strokeWidth = 1f
    }
    val thinLinePaint = android.graphics.Paint().apply {
        color = android.graphics.Color.parseColor("#EEEEEE"); strokeWidth = 0.5f
    }
    val bgHeaderPaint = android.graphics.Paint().apply {
        color = android.graphics.Color.parseColor("#E3F2FD")
        style = android.graphics.Paint.Style.FILL
    }
    val footerPaint = android.graphics.Paint().apply {
        textSize = 9f; color = android.graphics.Color.parseColor("#AAAAAA")
    }

    val lm = 50f
    val rm = 545f
    var y = 70f

    // Başlık
    canvas.drawText("MALİ RAPOR", lm, y, titlePaint)
    y += 26f
    canvas.drawText("$monthName $year", lm, y, sectionPaint)
    y += 10f
    canvas.drawLine(lm, y, rm, y, linePaint)
    y += 22f

    // Özet
    canvas.drawText("GENEL ÖZET", lm, y, sectionPaint)
    y += 18f
    canvas.drawText("Toplam Gelir:  ${totalRevenue} TL", lm + 10f, y, bodyPaint)
    y += 16f
    canvas.drawText("Toplam Rezervasyon:  $totalBookingsCount Adet", lm + 10f, y, bodyPaint)
    y += 16f
    canvas.drawText("Dolu Gün:  $occupiedDaysCount  |  Boş Gün:  $vacantDaysCount", lm + 10f, y, bodyPaint)
    y += 14f
    canvas.drawLine(lm, y, rm, y, linePaint)
    y += 22f

    // Oda tablosu
    canvas.drawText("ODA BAZLI DETAY", lm, y, sectionPaint)
    y += 18f

    val cols = floatArrayOf(lm, lm + 185f, lm + 265f, lm + 345f, lm + 445f)
    canvas.drawRect(lm, y - 14f, rm, y + 5f, bgHeaderPaint)
    canvas.drawText("Oda Adı", cols[0], y, headerCellPaint)
    canvas.drawText("Rez.", cols[1], y, headerCellPaint)
    canvas.drawText("Dolu Gün", cols[2], y, headerCellPaint)
    canvas.drawText("Gelir", cols[3], y, headerCellPaint)
    canvas.drawText("Kapora", cols[4], y, headerCellPaint)
    y += 6f
    canvas.drawLine(lm, y, rm, y, linePaint)
    y += 14f

    roomStatsList.forEach { item ->
        val (oda, count, totalRev) = item.first
        val (durDays, deposit) = item.second
        canvas.drawText(oda.isim.take(24), cols[0], y, bodyPaint)
        canvas.drawText("$count", cols[1], y, bodyPaint)
        canvas.drawText("$durDays", cols[2], y, bodyPaint)
        canvas.drawText("${totalRev.toInt()} TL", cols[3], y, bodyPaint)
        canvas.drawText("${deposit.toInt()} TL", cols[4], y, bodyPaint)
        y += 15f
        canvas.drawLine(lm, y - 3f, rm, y - 3f, thinLinePaint)
    }

    y += 10f
    canvas.drawLine(lm, y, rm, y, linePaint)
    y += 22f

    // Durum dağılımı
    canvas.drawText("DURUM DAĞILIMI", lm, y, sectionPaint)
    y += 18f

    val paidCircle = android.graphics.Paint().apply { color = android.graphics.Color.parseColor("#4CAF50"); style = android.graphics.Paint.Style.FILL }
    val depositCircle = android.graphics.Paint().apply { color = android.graphics.Color.parseColor("#FFB74D"); style = android.graphics.Paint.Style.FILL }
    val pendingCircle = android.graphics.Paint().apply { color = android.graphics.Color.parseColor("#90A4AE"); style = android.graphics.Paint.Style.FILL }

    canvas.drawCircle(lm + 5f, y - 4f, 5f, paidCircle)
    canvas.drawText("Ödeme Yapıldı:  $statusPaidCount Adet", lm + 16f, y, bodyPaint)
    y += 16f
    canvas.drawCircle(lm + 5f, y - 4f, 5f, depositCircle)
    canvas.drawText("Kapora Alındı:  $statusDepositCount Adet", lm + 16f, y, bodyPaint)
    y += 16f
    canvas.drawCircle(lm + 5f, y - 4f, 5f, pendingCircle)
    canvas.drawText("Beklemede:  $statusPendingCount Adet", lm + 16f, y, bodyPaint)

    // Footer
    canvas.drawLine(lm, 812f, rm, 812f, linePaint)
    canvas.drawText("Oluşturulma: ${SimpleDateFormat("dd.MM.yyyy HH:mm", Locale.getDefault()).format(Date())}", lm, 828f, footerPaint)
    canvas.drawText("Rezervasyon Takvimi", rm - 130f, 828f, footerPaint)

    document.finishPage(page)
    val baos = ByteArrayOutputStream()
    document.writeTo(baos)
    document.close()
    return baos.toByteArray()
}

fun generateReservationsPdf(reservations: List<RezervasyonModel>, rooms: List<OdaModel>): ByteArray {
    val df = SimpleDateFormat("dd.MM.yyyy", Locale.getDefault())
    val now = SimpleDateFormat("dd.MM.yyyy HH:mm", Locale.getDefault()).format(Date())
    val document = PdfDocument()

    // Paint tanımları
    val titlePaint   = android.graphics.Paint().apply { textSize = 18f; isFakeBoldText = true;  color = android.graphics.Color.parseColor("#1565C0") }
    val subPaint     = android.graphics.Paint().apply { textSize = 9f;                            color = android.graphics.Color.parseColor("#555555") }
    val hdrPaint     = android.graphics.Paint().apply { textSize = 8f;  isFakeBoldText = true;  color = android.graphics.Color.parseColor("#0D47A1") }
    val bodyPaint    = android.graphics.Paint().apply { textSize = 8f;                            color = android.graphics.Color.BLACK }
    val bodyGrayPaint= android.graphics.Paint().apply { textSize = 8f;                            color = android.graphics.Color.parseColor("#444444") }
    val linePaint    = android.graphics.Paint().apply { color = android.graphics.Color.parseColor("#BBBBBB"); strokeWidth = 1f }
    val rowLinePaint = android.graphics.Paint().apply { color = android.graphics.Color.parseColor("#E8E8E8"); strokeWidth = 0.5f }
    val bgHdrPaint   = android.graphics.Paint().apply { color = android.graphics.Color.parseColor("#E3F2FD"); style = android.graphics.Paint.Style.FILL }
    val bgAltPaint   = android.graphics.Paint().apply { color = android.graphics.Color.parseColor("#F9F9F9"); style = android.graphics.Paint.Style.FILL }
    val footerPaint  = android.graphics.Paint().apply { textSize = 8f;                            color = android.graphics.Color.parseColor("#AAAAAA") }

    // Sayfa boyutları: A4 yatay (842 x 595)
    val PW = 842f; val PH = 595f
    val lm = 28f;  val rm = PW - 28f
    val bottomMargin = PH - 30f

    // Sütun x pozisyonları (toplam kullanılabilir: 786px)
    // Ad Soyad | Oda | Telefon | T.C. No | Giriş | Çıkış | Kişi | Araç Plakası
    val C = floatArrayOf(lm, lm+130f, lm+225f, lm+320f, lm+415f, lm+488f, lm+563f, lm+610f)
    val rowH = 16f

    var pageNum = 1
    var pageInfo = PdfDocument.PageInfo.Builder(PW.toInt(), PH.toInt(), pageNum).create()
    var page   = document.startPage(pageInfo)
    var canvas = page.canvas
    var y = 40f

    fun drawPageHeader() {
        canvas.drawText("MÜŞTERİ REZERVASYON LİSTESİ", lm, y, titlePaint); y += 14f
        canvas.drawText("Oluşturulma: $now   •   Toplam: ${reservations.size} rezervasyon", lm, y, subPaint); y += 6f
        canvas.drawLine(lm, y, rm, y, linePaint); y += 12f
    }

    fun drawTableHeader() {
        canvas.drawRect(lm, y - rowH + 4f, rm, y + 4f, bgHdrPaint)
        canvas.drawText("Ad Soyad",       C[0], y, hdrPaint)
        canvas.drawText("Oda",            C[1], y, hdrPaint)
        canvas.drawText("Telefon",        C[2], y, hdrPaint)
        canvas.drawText("T.C. No",        C[3], y, hdrPaint)
        canvas.drawText("Giriş",          C[4], y, hdrPaint)
        canvas.drawText("Çıkış",          C[5], y, hdrPaint)
        canvas.drawText("Kişi",           C[6], y, hdrPaint)
        canvas.drawText("Araç Plakası",   C[7], y, hdrPaint)
        y += 5f; canvas.drawLine(lm, y, rm, y, linePaint); y += rowH - 4f
    }

    fun drawFooter() {
        canvas.drawLine(lm, bottomMargin, rm, bottomMargin, linePaint)
        canvas.drawText("KonTak Rezervasyon Sistemi  •  $now", lm, bottomMargin + 14f, footerPaint)
        canvas.drawText("Sayfa $pageNum", rm - 35f, bottomMargin + 14f, footerPaint)
    }

    fun newPage() {
        drawFooter()
        document.finishPage(page)
        pageNum++
        pageInfo = PdfDocument.PageInfo.Builder(PW.toInt(), PH.toInt(), pageNum).create()
        page   = document.startPage(pageInfo)
        canvas = page.canvas
        y = 28f
        drawTableHeader()
    }

    drawPageHeader()
    drawTableHeader()

    reservations.forEachIndexed { idx, r ->
        if (y + rowH > bottomMargin) newPage()

        // Alternatif satır arka planı
        if (idx % 2 == 1) canvas.drawRect(lm, y - rowH + 4f, rm, y + 4f, bgAltPaint)

        val adSoyad  = "${r.musteriAdi} ${r.musteriSoyadi}".trim().take(16).ifEmpty { "-" }
        val oda      = rooms.find { it.id == r.odaId }?.isim?.take(12) ?: "-"
        val telefon  = r.telefonNo.ifEmpty { "-" }
        val tc       = r.tcKimlikNo.ifEmpty { "-" }
        val giris    = df.format(Date(r.girisTarihiMs))
        val cikis    = df.format(Date(r.cikisTarihiMs))
        val kisi     = buildString {
            append("${r.yetiskinSayisi}Y")
            if (r.cocukSayisi > 0) append("+${r.cocukSayisi}Ç")
        }
        val plaka    = r.aracPlakasi.ifEmpty { "-" }

        canvas.drawText(adSoyad, C[0], y, bodyPaint)
        canvas.drawText(oda,     C[1], y, bodyPaint)
        canvas.drawText(telefon, C[2], y, bodyGrayPaint)
        canvas.drawText(tc,      C[3], y, bodyGrayPaint)
        canvas.drawText(giris,   C[4], y, bodyPaint)
        canvas.drawText(cikis,   C[5], y, bodyPaint)
        canvas.drawText(kisi,    C[6], y, bodyPaint)
        canvas.drawText(plaka,   C[7], y, bodyGrayPaint)

        y += rowH
        canvas.drawLine(lm, y - rowH/2f, rm, y - rowH/2f, rowLinePaint)
    }

    drawFooter()
    document.finishPage(page)
    val baos = ByteArrayOutputStream()
    document.writeTo(baos)
    document.close()
    return baos.toByteArray()
}

