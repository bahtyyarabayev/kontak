package com.example.ui.screens

import android.app.DatePickerDialog
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import android.content.Intent
import android.net.Uri
import com.example.data.model.RezervasyonModel
import com.example.data.model.kapaliDonemleCakisiyor
import com.example.data.model.cakisan
import com.example.ui.localization.Localizer
import com.example.ui.viewmodel.BookingViewModel
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlinx.coroutines.delay

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RezervasyonEkleScreen(
    viewModel: BookingViewModel,
    editRezervasyon: RezervasyonModel? = null,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val appLanguage by viewModel.language.collectAsState()
    fun t(key: String) = Localizer.get(key, appLanguage)

    val isEditMode = editRezervasyon != null && editRezervasyon.id.isNotEmpty()


    val bizName by viewModel.bizName.collectAsState()
    val whatsappEnabled by viewModel.whatsappEnabled.collectAsState()
    val odalar by viewModel.odalar.collectAsState()

    // Internal status values (stored in DB as Turkish)
    val statusValues = listOf("Beklemede", "Kapora Alındı", "Ödeme Yapıldı")
    fun statusDisplay(status: String) = when (status) {
        "Beklemede" -> t("res_status_pending")
        "Kapora Alındı" -> t("res_status_deposit")
        "Ödeme Yapıldı" -> t("res_status_paid")
        else -> status
    }

    var selectedOdaId by remember { mutableStateOf(editRezervasyon?.odaId ?: odalar.firstOrNull()?.id ?: "") }
    var girisTarihiMs by remember { mutableStateOf(editRezervasyon?.girisTarihiMs ?: getDayStartMsForCal(System.currentTimeMillis())) }
    var cikisTarihiMs by remember { mutableStateOf(editRezervasyon?.cikisTarihiMs ?: (getDayStartMsForCal(System.currentTimeMillis()) + 24 * 3600 * 1000)) }

    var yetiskinSayisi by remember { mutableStateOf(editRezervasyon?.yetiskinSayisi ?: 1) }
    var cocukSayisi by remember { mutableStateOf(editRezervasyon?.cocukSayisi ?: 0) }
    var durum by remember { mutableStateOf(editRezervasyon?.durum ?: "Beklemede") }

    var musteriAdSoyad by remember {
        mutableStateOf(
            editRezervasyon?.let { "${it.musteriAdi} ${it.musteriSoyadi}".trim() } ?: ""
        )
    }
    var telefonNo by remember { mutableStateOf(editRezervasyon?.telefonNo ?: "") }
    var email by remember { mutableStateOf(editRezervasyon?.email ?: "") }
    var tcKimlikNo by remember { mutableStateOf(editRezervasyon?.tcKimlikNo ?: "") }
    var aracPlakasi by remember { mutableStateOf(editRezervasyon?.aracPlakasi ?: "") }
    var notlar by remember { mutableStateOf(editRezervasyon?.notlar ?: "") }

    fun fmtPriceStr(v: Double): String =
        if (v <= 0.0) "" else if (v % 1.0 == 0.0) v.toLong().toString() else "%.2f".format(v)

    var toplamUcretStr by remember { mutableStateOf(editRezervasyon?.toplamUcret?.let { if (it > 0) fmtPriceStr(it) else "" } ?: "") }
    var kaporaTutariStr by remember { mutableStateOf(editRezervasyon?.kaporaTutari?.let { if (it > 0) fmtPriceStr(it) else "" } ?: "") }
    var gunlukUcretStr by remember {
        val init = when {
            (editRezervasyon?.gunlukUcret ?: 0.0) > 0.0 -> fmtPriceStr(editRezervasyon!!.gunlukUcret)
            (editRezervasyon?.toplamUcret ?: 0.0) > 0.0 -> {
                val days = ((editRezervasyon!!.cikisTarihiMs - editRezervasyon.girisTarihiMs) / (1000L * 60 * 60 * 24)).coerceAtLeast(1)
                fmtPriceStr(editRezervasyon.toplamUcret / days)
            }
            else -> ""
        }
        mutableStateOf(init)
    }
    var priceFromGunluk by remember { mutableStateOf((editRezervasyon?.gunlukUcret ?: 0.0) > 0.0 || editRezervasyon == null) }

    var odaExpanded by remember { mutableStateOf(false) }
    var yetiskinExpanded by remember { mutableStateOf(false) }
    var cocukExpanded by remember { mutableStateOf(false) }
    var durumExpanded by remember { mutableStateOf(false) }

    var musteriAdSoyadError by remember { mutableStateOf(false) }
    var phoneError by remember { mutableStateOf(false) }
    var tcError by remember { mutableStateOf(false) }
    var roomsEmptyError by remember { mutableStateOf(false) }

    var recognizedCustomer by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(telefonNo) {
        delay(500)
        val match = viewModel.findCustomerByPhone(telefonNo.trim())
        if (match != null && !isEditMode) {
            musteriAdSoyad = "${match.musteriAdi} ${match.musteriSoyadi}".trim()
            email = match.email
            tcKimlikNo = match.tcKimlikNo
            musteriAdSoyadError = false
            recognizedCustomer = "${match.musteriAdi} ${match.musteriSoyadi}"
        } else {
            recognizedCustomer = null
        }
    }

    val rezervasyonlar by viewModel.rezervasyonlar.collectAsState()
    var musteriAdSoyadExpanded by remember { mutableStateOf(false) }
    val musteriSuggestions = remember(musteriAdSoyad, rezervasyonlar) {
        viewModel.findCustomersByNamePrefix(musteriAdSoyad)
    }
    val dateConflict by remember {
        derivedStateOf {
            selectedOdaId.isNotEmpty() && viewModel.hasDateConflict(
                selectedOdaId,
                girisTarihiMs,
                cikisTarihiMs,
                excludeId = editRezervasyon?.id ?: ""
            )
        }
    }

    // Kapalı oda kontrolü: mevcut bir rezervasyonun sadece durumu/fiyatı değişiyorsa engellenmez,
    // oda veya tarih değiştiyse (ya da yeni kayıtsa) kontrol edilir.
    val seciliOda = odalar.find { it.id == selectedOdaId }
    val odaVeyaTarihDegisti = !isEditMode ||
        selectedOdaId != editRezervasyon!!.odaId ||
        getDayStartMsForCal(girisTarihiMs) != getDayStartMsForCal(editRezervasyon.girisTarihiMs) ||
        getDayStartMsForCal(cikisTarihiMs) != getDayStartMsForCal(editRezervasyon.cikisTarihiMs)
    val airbnbDolular by viewModel.airbnbDolular.collectAsState()
    val airbnbCakisan = if (seciliOda != null && odaVeyaTarihDegisti)
        airbnbDolular[seciliOda.id]?.cakisan(girisTarihiMs, cikisTarihiMs) else null
    val kapaliOdaUyari: String? = when {
        seciliOda == null || !odaVeyaTarihDegisti -> null
        !seciliOda.aktif -> t("oda_rez_pasif_uyari")
        airbnbCakisan != null ->
            "${t("oda_rez_airbnb_uyari")}: ${odaKisaTarih(airbnbCakisan.baslangicMs)} – ${odaKisaTarih(airbnbCakisan.bitisMs)}"
        seciliOda.kapaliDonemleCakisiyor(girisTarihiMs, cikisTarihiMs) ->
            "${t("oda_rez_kapali_uyari")}: ${odaKisaTarih(seciliOda.kapaliBaslangicMs)} – ${odaKisaTarih(seciliOda.kapaliBitisMs)}" +
                if (seciliOda.kapaliNeden.isNotBlank()) " · ${seciliOda.kapaliNeden}" else ""
        else -> null
    }

    val turkishDateFormat = SimpleDateFormat("dd MMMM yyyy", Locale("tr"))

    fun getSelectedOdaName(): String {
        return odalar.find { it.id == selectedOdaId }?.isim ?: t("rez_room_select")
    }

    Scaffold(
        modifier = modifier.fillMaxSize(),
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        text = if (isEditMode) t("rez_edit_title") else t("rez_add_title"),
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp
                    )
                },
                navigationIcon = {
                    IconButton(onClick = { viewModel.navigateBack() }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = null)
                    }
                },
                actions = {
                    if (isEditMode) {
                        IconButton(
                            onClick = {
                                viewModel.deleteRezervasyon(editRezervasyon!!)
                                viewModel.navigateBack()
                            },
                            modifier = Modifier.testTag("delete_rezervasyon_button")
                        ) {
                            Icon(Icons.Default.Delete, contentDescription = null, tint = MaterialTheme.colorScheme.error)
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.4f)
                )
            )
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            if (odalar.isEmpty()) {
                Surface(
                    color = MaterialTheme.colorScheme.errorContainer,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = t("rez_no_room_warning"),
                        color = MaterialTheme.colorScheme.onErrorContainer,
                        modifier = Modifier.padding(16.dp),
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp
                    )
                }
            }

            if (odalar.isNotEmpty()) {
                ExposedDropdownMenuBox(
                    expanded = odaExpanded,
                    onExpandedChange = { odaExpanded = !odaExpanded }
                ) {
                    OutlinedTextField(
                        readOnly = true,
                        value = getSelectedOdaName(),
                        onValueChange = {},
                        label = { Text(t("rez_room_select")) },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = odaExpanded) },
                        colors = ExposedDropdownMenuDefaults.outlinedTextFieldColors(),
                        modifier = Modifier
                            .fillMaxWidth()
                            .menuAnchor()
                            .testTag("rez_oda_select"),
                        shape = RoundedCornerShape(12.dp)
                    )
                    ExposedDropdownMenu(
                        expanded = odaExpanded,
                        onDismissRequest = { odaExpanded = false }
                    ) {
                        odalar.forEach { r ->
                            DropdownMenuItem(
                                text = { Text("${r.isim} (${r.tur})" + if (!r.aktif) " — ${t("oda_etiket_pasif")}" else "") },
                                onClick = {
                                    selectedOdaId = r.id
                                    odaExpanded = false
                                }
                            )
                        }
                    }
                }
            }

            if (kapaliOdaUyari != null) {
                Surface(
                    color = MaterialTheme.colorScheme.errorContainer,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = "🔒 $kapaliOdaUyari",
                        color = MaterialTheme.colorScheme.onErrorContainer,
                        modifier = Modifier.padding(14.dp),
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 13.sp
                    )
                }
            }

            if (dateConflict) {
                Surface(
                    color = MaterialTheme.colorScheme.errorContainer,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text("⚠️", fontSize = 18.sp)
                        Column {
                            Text(
                                text = t("rez_date_conflict"),
                                color = MaterialTheme.colorScheme.onErrorContainer,
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp
                            )
                            Text(
                                text = t("rez_date_conflict_tip"),
                                color = MaterialTheme.colorScheme.onErrorContainer.copy(alpha = 0.8f),
                                fontSize = 12.sp
                            )
                        }
                    }
                }
            }

            OutlinedTextField(
                readOnly = true,
                value = turkishDateFormat.format(Date(girisTarihiMs)),
                onValueChange = {},
                label = { Text(t("rez_checkin")) },
                trailingIcon = {
                    Icon(
                        Icons.Default.DateRange,
                        contentDescription = t("rez_checkin"),
                        modifier = Modifier.clickable {
                            val c = Calendar.getInstance()
                            c.timeInMillis = girisTarihiMs
                            DatePickerDialog(
                                context,
                                { _, y, m, d ->
                                    val r = Calendar.getInstance()
                                    r.clear()
                                    r.set(y, m, d)
                                    val newGiris = r.timeInMillis
                                    girisTarihiMs = newGiris
                                    val effectiveCikis = if (cikisTarihiMs <= newGiris) {
                                        val nc = newGiris + 24 * 3600 * 1000
                                        cikisTarihiMs = nc; nc
                                    } else cikisTarihiMs
                                    val days = ((effectiveCikis - newGiris) / (1000L * 60 * 60 * 24)).coerceAtLeast(1)
                                    if (priceFromGunluk) {
                                        val g = gunlukUcretStr.toDoubleOrNull() ?: 0.0
                                        if (g > 0) toplamUcretStr = fmtPriceStr(g * days)
                                    } else {
                                        val t = toplamUcretStr.toDoubleOrNull() ?: 0.0
                                        if (t > 0) gunlukUcretStr = fmtPriceStr(t / days)
                                    }
                                },
                                c.get(Calendar.YEAR),
                                c.get(Calendar.MONTH),
                                c.get(Calendar.DAY_OF_MONTH)
                            ).show()
                        }
                    )
                },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            )

            OutlinedTextField(
                readOnly = true,
                value = turkishDateFormat.format(Date(cikisTarihiMs)),
                onValueChange = {},
                label = { Text(t("rez_checkout")) },
                trailingIcon = {
                    Icon(
                        Icons.Default.DateRange,
                        contentDescription = t("rez_checkout"),
                        modifier = Modifier.clickable {
                            val c = Calendar.getInstance()
                            c.timeInMillis = cikisTarihiMs
                            DatePickerDialog(
                                context,
                                { _, y, m, d ->
                                    val r = Calendar.getInstance()
                                    r.clear()
                                    r.set(y, m, d)
                                    val newCikis = r.timeInMillis
                                    cikisTarihiMs = newCikis
                                    val days = ((newCikis - girisTarihiMs) / (1000L * 60 * 60 * 24)).coerceAtLeast(1)
                                    if (priceFromGunluk) {
                                        val g = gunlukUcretStr.toDoubleOrNull() ?: 0.0
                                        if (g > 0) toplamUcretStr = fmtPriceStr(g * days)
                                    } else {
                                        val t = toplamUcretStr.toDoubleOrNull() ?: 0.0
                                        if (t > 0) gunlukUcretStr = fmtPriceStr(t / days)
                                    }
                                },
                                c.get(Calendar.YEAR),
                                c.get(Calendar.MONTH),
                                c.get(Calendar.DAY_OF_MONTH)
                            ).show()
                        }
                    )
                },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                Box(modifier = Modifier.weight(1f)) {
                    ExposedDropdownMenuBox(
                        expanded = yetiskinExpanded,
                        onExpandedChange = { yetiskinExpanded = !yetiskinExpanded }
                    ) {
                        OutlinedTextField(
                            readOnly = true,
                            value = "$yetiskinSayisi ${t("rez_adults_abbr")}",
                            onValueChange = {},
                            label = { Text(t("rez_adults_label")) },
                            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = yetiskinExpanded) },
                            colors = ExposedDropdownMenuDefaults.outlinedTextFieldColors(),
                            modifier = Modifier
                                .fillMaxWidth()
                                .menuAnchor()
                                .testTag("rez_adult_dropdown"),
                            shape = RoundedCornerShape(12.dp)
                        )
                        ExposedDropdownMenu(
                            expanded = yetiskinExpanded,
                            onDismissRequest = { yetiskinExpanded = false }
                        ) {
                            (1..10).forEach { num ->
                                DropdownMenuItem(
                                    text = { Text("$num ${t("rez_adults_suffix")}") },
                                    onClick = {
                                        yetiskinSayisi = num
                                        yetiskinExpanded = false
                                    }
                                )
                            }
                        }
                    }
                }

                Box(modifier = Modifier.weight(1f)) {
                    ExposedDropdownMenuBox(
                        expanded = cocukExpanded,
                        onExpandedChange = { cocukExpanded = !cocukExpanded }
                    ) {
                        OutlinedTextField(
                            readOnly = true,
                            value = "$cocukSayisi ${t("rez_children_abbr")}",
                            onValueChange = {},
                            label = { Text(t("rez_children_label")) },
                            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = cocukExpanded) },
                            colors = ExposedDropdownMenuDefaults.outlinedTextFieldColors(),
                            modifier = Modifier
                                .fillMaxWidth()
                                .menuAnchor()
                                .testTag("rez_child_dropdown"),
                            shape = RoundedCornerShape(12.dp)
                        )
                        ExposedDropdownMenu(
                            expanded = cocukExpanded,
                            onDismissRequest = { cocukExpanded = false }
                        ) {
                            (0..6).forEach { num ->
                                DropdownMenuItem(
                                    text = { Text("$num ${t("rez_children_suffix")}") },
                                    onClick = {
                                        cocukSayisi = num
                                        cocukExpanded = false
                                    }
                                )
                            }
                        }
                    }
                }
            }

            ExposedDropdownMenuBox(
                expanded = durumExpanded,
                onExpandedChange = { durumExpanded = !durumExpanded }
            ) {
                OutlinedTextField(
                    readOnly = true,
                    value = statusDisplay(durum),
                    onValueChange = {},
                    label = { Text(t("rez_status_label")) },
                    trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = durumExpanded) },
                    colors = ExposedDropdownMenuDefaults.outlinedTextFieldColors(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .menuAnchor()
                        .testTag("rez_durum_dropdown"),
                    shape = RoundedCornerShape(12.dp)
                )
                ExposedDropdownMenu(
                    expanded = durumExpanded,
                    onDismissRequest = { durumExpanded = false }
                ) {
                    statusValues.forEach { status ->
                        DropdownMenuItem(
                            text = { Text(statusDisplay(status)) },
                            onClick = {
                                durum = status
                                durumExpanded = false
                            }
                        )
                    }
                }
            }

            ExposedDropdownMenuBox(
                expanded = musteriAdSoyadExpanded && musteriSuggestions.isNotEmpty(),
                onExpandedChange = { musteriAdSoyadExpanded = it }
            ) {
                OutlinedTextField(
                    value = musteriAdSoyad,
                    onValueChange = {
                        musteriAdSoyad = it
                        musteriAdSoyadError = false
                        musteriAdSoyadExpanded = true
                    },
                    label = { Text(t("rez_fullname")) },
                    placeholder = { Text(t("rez_fullname_ph")) },
                    isError = musteriAdSoyadError,
                    supportingText = {
                        if (musteriAdSoyadError) Text(t("rez_fullname_error"))
                    },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(
                        keyboardType = KeyboardType.Text,
                        imeAction = ImeAction.Next
                    ),
                    modifier = Modifier
                        .fillMaxWidth()
                        .menuAnchor()
                        .testTag("rez_musteri_adsoyad"),
                    shape = RoundedCornerShape(12.dp)
                )
                ExposedDropdownMenu(
                    expanded = musteriAdSoyadExpanded && musteriSuggestions.isNotEmpty(),
                    onDismissRequest = { musteriAdSoyadExpanded = false }
                ) {
                    musteriSuggestions.forEach { s ->
                        DropdownMenuItem(
                            text = {
                                Column {
                                    Text(
                                        "${s.musteriAdi} ${s.musteriSoyadi}".trim(),
                                        fontWeight = FontWeight.SemiBold
                                    )
                                    if (s.telefonNo.isNotBlank()) {
                                        Text(
                                            s.telefonNo,
                                            fontSize = 12.sp,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                            },
                            onClick = {
                                musteriAdSoyad = "${s.musteriAdi} ${s.musteriSoyadi}".trim()
                                telefonNo = s.telefonNo
                                email = s.email
                                tcKimlikNo = s.tcKimlikNo
                                musteriAdSoyadError = false
                                musteriAdSoyadExpanded = false
                            }
                        )
                    }
                }
            }

            OutlinedTextField(
                value = telefonNo,
                onValueChange = {
                    val filtered = it.filter { c -> c.isDigit() || c == '+' || c == ' ' }
                    if (filtered.count { c -> c.isDigit() } <= 15) {
                        telefonNo = filtered
                        phoneError = false
                    }
                },
                label = { Text(t("rez_phone_label")) },
                placeholder = { Text(t("rez_phone_ph")) },
                isError = phoneError,
                supportingText = {
                    if (phoneError) Text(t("rez_phone_error"))
                },
                singleLine = true,
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Phone,
                    imeAction = ImeAction.Next
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("rez_telefon"),
                shape = RoundedCornerShape(12.dp)
            )

            if (recognizedCustomer != null) {
                Surface(
                    color = Color(0xFF1B5E20).copy(alpha = 0.12f),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text("✅", fontSize = 16.sp)
                        Column {
                            Text(
                                text = "${t("rez_recognized")}: $recognizedCustomer",
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 13.sp,
                                color = Color(0xFF2E7D32)
                            )
                            Text(
                                text = t("rez_recognized_auto"),
                                fontSize = 11.sp,
                                color = Color(0xFF388E3C)
                            )
                        }
                    }
                }
            }

            OutlinedTextField(
                value = email,
                onValueChange = { email = it },
                label = { Text(t("rez_email_label")) },
                placeholder = { Text(t("rez_email_ph")) },
                singleLine = true,
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Email,
                    imeAction = ImeAction.Next
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("rez_email"),
                shape = RoundedCornerShape(12.dp)
            )

            OutlinedTextField(
                value = tcKimlikNo,
                onValueChange = {
                    val filtered = it.filter { c -> c.isLetterOrDigit() }.uppercase()
                    if (filtered.length <= 20) {
                        tcKimlikNo = filtered
                        tcError = false
                    }
                },
                label = { Text(t("rez_tc_label")) },
                placeholder = { Text(t("rez_tc_ph")) },
                isError = tcError,
                supportingText = {
                    if (tcError) Text(t("rez_tc_error"))
                },
                singleLine = true,
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Text,
                    imeAction = ImeAction.Next
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("rez_tc"),
                shape = RoundedCornerShape(12.dp)
            )

            OutlinedTextField(
                value = aracPlakasi,
                onValueChange = { aracPlakasi = it.uppercase() },
                label = { Text("Araç Plakası") },
                placeholder = { Text("34ABC123") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Text,
                    imeAction = ImeAction.Next
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("rez_arac_plakasi"),
                shape = RoundedCornerShape(12.dp)
            )

            // Gece sayısı göstergesi
            val gunSayisi = ((cikisTarihiMs - girisTarihiMs) / (1000L * 60 * 60 * 24)).coerceAtLeast(1)
            Surface(
                color = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.5f),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text("🌙", fontSize = 14.sp)
                    Text(
                        text = "$gunSayisi gece konaklama",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = MaterialTheme.colorScheme.onSecondaryContainer
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                OutlinedTextField(
                    value = gunlukUcretStr,
                    onValueChange = { v ->
                        gunlukUcretStr = v
                        priceFromGunluk = true
                        val g = v.toDoubleOrNull() ?: 0.0
                        if (g > 0) toplamUcretStr = fmtPriceStr(g * gunSayisi)
                        else if (v.isBlank()) toplamUcretStr = ""
                    },
                    label = { Text("Günlük Ücret (₺)") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(
                        keyboardType = KeyboardType.Decimal,
                        imeAction = ImeAction.Next
                    ),
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(12.dp)
                )

                OutlinedTextField(
                    value = toplamUcretStr,
                    onValueChange = { v ->
                        toplamUcretStr = v
                        priceFromGunluk = false
                        val t = v.toDoubleOrNull() ?: 0.0
                        if (t > 0 && gunSayisi > 0) gunlukUcretStr = fmtPriceStr(t / gunSayisi)
                        else if (v.isBlank()) gunlukUcretStr = ""
                    },
                    label = { Text(t("rez_total_price_lbl")) },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(
                        keyboardType = KeyboardType.Decimal,
                        imeAction = ImeAction.Next
                    ),
                    modifier = Modifier
                        .weight(1f)
                        .testTag("rez_toplam"),
                    shape = RoundedCornerShape(12.dp)
                )
            }

            OutlinedTextField(
                value = kaporaTutariStr,
                onValueChange = { kaporaTutariStr = it },
                label = { Text(t("rez_deposit_lbl")) },
                singleLine = true,
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Decimal,
                    imeAction = ImeAction.Next
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("rez_kapora"),
                shape = RoundedCornerShape(12.dp)
            )

            OutlinedTextField(
                value = notlar,
                onValueChange = { notlar = it },
                label = { Text("Not") },
                placeholder = { Text("Müşteri hakkında not ekleyin...") },
                minLines = 3,
                maxLines = 6,
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Text,
                    imeAction = ImeAction.Default
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("rez_notlar"),
                shape = RoundedCornerShape(12.dp)
            )

            Spacer(modifier = Modifier.height(16.dp))

            Button(
                onClick = {
                    val finalEmail = email.trim()
                    val finalOdaId = selectedOdaId

                    if (!isEditMode && !viewModel.canAddRezervasyon()) {
                        viewModel.navigateBack(); viewModel.setMenuSection(com.example.ui.viewmodel.MenuSection.PREMIUM)
                    } else if (dateConflict || kapaliOdaUyari != null) {
                        // uyarı bandı zaten görünür
                    } else if (finalOdaId.isEmpty()) {
                        roomsEmptyError = true
                    } else if (musteriAdSoyad.isBlank()) {
                        musteriAdSoyadError = true
                    } else if (telefonNo.isBlank() || telefonNo.length < 5) {
                        phoneError = true
                    } else if (tcKimlikNo.isNotBlank() && tcKimlikNo.length < 5) {
                        tcError = true
                    } else {
                        val toplam = toplamUcretStr.toDoubleOrNull() ?: 0.0
                        val kapora = kaporaTutariStr.toDoubleOrNull() ?: 0.0
                        val gunluk = gunlukUcretStr.toDoubleOrNull() ?: 0.0

                        val adSoyadParcalari = musteriAdSoyad.trim().split(Regex("\\s+"))
                        val finalMusteriAdi = adSoyadParcalari.dropLast(1).joinToString(" ").ifBlank { adSoyadParcalari.first() }
                        val finalMusteriSoyadi = if (adSoyadParcalari.size > 1) adSoyadParcalari.last() else ""

                        val odaIsim = odalar.find { it.id == finalOdaId }?.isim ?: "—"
                        val prevDurum = editRezervasyon?.durum ?: ""
                        val isPaymentConfirmed = durum == "Ödeme Yapıldı" || durum == "Kapora Alındı"
                        val wasOnKayit = prevDurum == "Beklemede"

                        if (isEditMode) {
                            viewModel.updateRezervasyon(
                                editRezervasyon!!.id,
                                finalOdaId,
                                girisTarihiMs,
                                cikisTarihiMs,
                                yetiskinSayisi,
                                cocukSayisi,
                                durum,
                                finalMusteriAdi,
                                finalMusteriSoyadi,
                                telefonNo.trim(),
                                finalEmail,
                                tcKimlikNo.trim(),
                                toplam,
                                kapora,
                                gunluk,
                                aracPlakasi = aracPlakasi.trim(),
                                notlar = notlar.trim()
                            )
                            if (whatsappEnabled && telefonNo.trim().isNotBlank()) {
                                val phone = telefonNo.trim()
                                val greeting = musteriAdSoyad.trim()
                                val msg = when {
                                    durum == "Ödeme Yapıldı" && prevDurum != "Ödeme Yapıldı" ->
                                        buildOdemeYapildiMessage(greeting, odaIsim, girisTarihiMs, cikisTarihiMs, yetiskinSayisi, cocukSayisi, toplam, kapora, bizName)
                                    wasOnKayit && durum == "Kapora Alındı" ->
                                        buildReservationMessage(greeting, odaIsim, girisTarihiMs, cikisTarihiMs, yetiskinSayisi, cocukSayisi, durum, toplam, kapora, bizName)
                                    else -> null
                                }
                                msg?.let { dispatchWhatsApp(context, phone, it) }
                            }
                        } else {
                            viewModel.addRezervasyon(
                                finalOdaId,
                                girisTarihiMs,
                                cikisTarihiMs,
                                yetiskinSayisi,
                                cocukSayisi,
                                durum,
                                finalMusteriAdi,
                                finalMusteriSoyadi,
                                telefonNo.trim(),
                                finalEmail,
                                tcKimlikNo.trim(),
                                toplam,
                                kapora,
                                gunluk,
                                aracPlakasi = aracPlakasi.trim(),
                                notlar = notlar.trim()
                            )
                            if (whatsappEnabled && telefonNo.trim().isNotBlank()) {
                                val phone = telefonNo.trim()
                                val greeting = musteriAdSoyad.trim()
                                val msg = when (durum) {
                                    "Beklemede" -> buildOnKayitMessage(greeting, odaIsim, girisTarihiMs, cikisTarihiMs, yetiskinSayisi, cocukSayisi, toplam, bizName)
                                    "Ödeme Yapıldı" -> buildOdemeYapildiMessage(greeting, odaIsim, girisTarihiMs, cikisTarihiMs, yetiskinSayisi, cocukSayisi, toplam, kapora, bizName)
                                    else -> buildReservationMessage(greeting, odaIsim, girisTarihiMs, cikisTarihiMs, yetiskinSayisi, cocukSayisi, durum, toplam, kapora, bizName)
                                }
                                dispatchWhatsApp(context, phone, msg)
                            }

                        }
                        viewModel.navigateBack()
                    }
                },
                enabled = odalar.isNotEmpty() && !dateConflict,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
                    .testTag("rez_kaydet_button"),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text(
                    text = if (isEditMode) t("rez_update_btn") else t("rez_save_btn"),
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                )
            }
        }
    }
}

private fun buildOnKayitMessage(
    gorunenAd: String, odaIsim: String,
    girisTarihiMs: Long, cikisTarihiMs: Long,
    yetiskinSayisi: Int, cocukSayisi: Int,
    toplamUcret: Double, bizName: String
): String {
    val fmt = SimpleDateFormat("dd MMMM yyyy", Locale("tr"))
    val geceSayisi = ((cikisTarihiMs - girisTarihiMs) / (1000 * 60 * 60 * 24)).toInt().coerceAtLeast(1)
    val misafirStr = buildString {
        append("$yetiskinSayisi yetişkin")
        if (cocukSayisi > 0) append(", $cocukSayisi çocuk")
    }
    return """
🏨 *$bizName — Ön Kayıt Bildirimi*

Merhaba *$gorunenAd*,

Talebiniz alındı! Ön kaydınız başarıyla oluşturuldu.

━━━━━━━━━━━━━━━━━━
🛏️ *Oda:* $odaIsim
📅 *Giriş:* ${fmt.format(Date(girisTarihiMs))}
📅 *Çıkış:* ${fmt.format(Date(cikisTarihiMs))}
🌙 *Konaklama:* $geceSayisi gece
👥 *Misafir:* $misafirStr
━━━━━━━━━━━━━━━━━━
💰 *Toplam Ücret:* ${String.format("%,.0f", toplamUcret)} ₺
━━━━━━━━━━━━━━━━━━

⚠️ *Ön kaydınız 24 saat geçerlidir.*
Rezervasyonunuzu onaylatmak için kapora veya ödeme yapmanız gerekmektedir. Aksi takdirde ön kaydınız otomatik olarak iptal edilecektir.

Herhangi bir sorunuz için bizimle iletişime geçebilirsiniz.
    """.trimIndent()
}

private fun buildOdemeYapildiMessage(
    gorunenAd: String, odaIsim: String,
    girisTarihiMs: Long, cikisTarihiMs: Long,
    yetiskinSayisi: Int, cocukSayisi: Int,
    toplamUcret: Double, kapora: Double, bizName: String
): String {
    val fmt = SimpleDateFormat("dd MMMM yyyy", Locale("tr"))
    val geceSayisi = ((cikisTarihiMs - girisTarihiMs) / (1000 * 60 * 60 * 24)).toInt().coerceAtLeast(1)
    val misafirStr = buildString {
        append("$yetiskinSayisi yetişkin")
        if (cocukSayisi > 0) append(", $cocukSayisi çocuk")
    }
    val kaporaSatiri = if (kapora > 0) "\n💳 *Kapora:* ${String.format("%,.0f", kapora)} ₺" else ""
    return """
🏨 *$bizName — Ödeme Onayı*

Merhaba *$gorunenAd*,

Ödemeniz alındı. Rezervasyonunuz onaylanmıştır. ✅

━━━━━━━━━━━━━━━━━━
🛏️ *Oda:* $odaIsim
📅 *Giriş:* ${fmt.format(Date(girisTarihiMs))}
📅 *Çıkış:* ${fmt.format(Date(cikisTarihiMs))}
🌙 *Konaklama:* $geceSayisi gece
👥 *Misafir:* $misafirStr
━━━━━━━━━━━━━━━━━━
💰 *Toplam Ücret:* ${String.format("%,.0f", toplamUcret)} ₺$kaporaSatiri
✅ *Durum:* Ödeme Yapıldı
━━━━━━━━━━━━━━━━━━

📋 *T.C. Kimlik Bilgisi Talebi*
Yasal yükümlülüklerimiz gereğince, konaklama sırasında kalacak tüm misafirlerin T.C. kimlik numaralarını iletmenizi rica ederiz:
• Kendi T.C. kimlik numaranız
• Yanınızda kalacak diğer misafirlerin T.C. kimlik numaraları

Herhangi bir sorunuz için bizimle iletişime geçebilirsiniz.
    """.trimIndent()
}

private fun buildReservationMessage(
    gorunenAd: String, odaIsim: String,
    girisTarihiMs: Long, cikisTarihiMs: Long,
    yetiskinSayisi: Int, cocukSayisi: Int,
    durum: String, toplamUcret: Double, kapora: Double, bizName: String
): String {
    val fmt = SimpleDateFormat("dd MMMM yyyy", Locale("tr"))
    val geceSayisi = ((cikisTarihiMs - girisTarihiMs) / (1000 * 60 * 60 * 24)).toInt().coerceAtLeast(1)
    val misafirStr = buildString {
        append("$yetiskinSayisi yetişkin")
        if (cocukSayisi > 0) append(", $cocukSayisi çocuk")
    }
    val kaporaSatiri = if (kapora > 0) "\n💳 *Kapora:* ${String.format("%,.0f", kapora)} ₺" else ""
    val durumEmoji = when (durum) { "Kapora Alındı" -> "🟡"; else -> "🕐" }
    val tcTalebi = if (durum == "Kapora Alındı") """

📋 *T.C. Kimlik Bilgisi Talebi*
Yasal yükümlülüklerimiz gereğince, konaklama sırasında kalacak tüm misafirlerin T.C. kimlik numaralarını iletmenizi rica ederiz:
• Kendi T.C. kimlik numaranız
• Yanınızda kalacak diğer misafirlerin T.C. kimlik numaraları""" else ""
    return """
🏨 *$bizName — Rezervasyon Onayı*

Merhaba *$gorunenAd*,

Rezervasyonunuz başarıyla oluşturuldu. Detaylarınız aşağıda yer almaktadır:

━━━━━━━━━━━━━━━━━━
🛏️ *Oda:* $odaIsim
📅 *Giriş:* ${fmt.format(Date(girisTarihiMs))}
📅 *Çıkış:* ${fmt.format(Date(cikisTarihiMs))}
🌙 *Konaklama:* $geceSayisi gece
👥 *Misafir:* $misafirStr
━━━━━━━━━━━━━━━━━━
💰 *Toplam Ücret:* ${String.format("%,.0f", toplamUcret)} ₺$kaporaSatiri
$durumEmoji *Durum:* $durum
━━━━━━━━━━━━━━━━━━
$tcTalebi
Herhangi bir sorunuz için bizimle iletişime geçebilirsiniz. Keyifli tatiller dileriz! 🌟
    """.trimIndent()
}

private fun dispatchWhatsApp(
    context: android.content.Context,
    phone: String,
    message: String
) {
    val wpPhone = phone.filter { it.isDigit() }.let { digits ->
        when {
            digits.startsWith("90") -> digits
            digits.startsWith("0") -> "9$digits"
            else -> "90$digits"
        }
    }
    try {
        val intent = Intent(Intent.ACTION_VIEW).apply {
            data = Uri.parse("https://wa.me/$wpPhone?text=${Uri.encode(message)}")
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        context.startActivity(intent)
    } catch (e: Exception) {
        // WhatsApp yüklü değilse sessizce geç
    }
}

