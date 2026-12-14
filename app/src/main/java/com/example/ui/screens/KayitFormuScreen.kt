package com.example.ui.screens

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.asAndroidPath
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.FileProvider
import androidx.exifinterface.media.ExifInterface
import android.widget.Toast
import com.example.data.model.KayitModel
import com.example.data.model.OdaModel
import com.example.data.model.RezervasyonModel
import com.example.ui.localization.Localizer
import com.example.ui.viewmodel.BookingViewModel
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun KayitFormuScreen(
    viewModel: BookingViewModel,
    rezervasyon: RezervasyonModel,
    existingKayit: KayitModel? = null
) {
    val context = LocalContext.current
    val odalar by viewModel.odalar.collectAsState()
    val oda = odalar.find { it.id == rezervasyon.odaId }
    val bizName by viewModel.bizName.collectAsState()
    val bizAddress by viewModel.bizAddress.collectAsState()
    val konaklamaKurallari by viewModel.konaklamaKurallari.collectAsState()
    val appLanguage by viewModel.language.collectAsState()
    fun t(key: String) = Localizer.get(key, appLanguage)

    val paths = remember { mutableStateListOf<Path>() }
    val currentPoints = remember { mutableStateListOf<Offset>() }
    var existingSignatureBitmap by remember {
        mutableStateOf(decodeSignatureBase64(existingKayit?.signatureBase64))
    }

    // Beraberinde kalacak kişiler: Pair(adSoyad, tcKimlik)
    val beraberindekiler = remember {
        mutableStateListOf<Pair<String, String>>().apply {
            existingKayit?.beraberindekiler?.forEach { m ->
                add(Pair(m["ad"] ?: "", m["tc"] ?: ""))
            }
        }
    }
    var yeniKisiAd by remember { mutableStateOf("") }
    var yeniKisiTc by remember { mutableStateOf("") }

    // Kimlik fotoğrafı ile otomatik doldurma: fotoğraf sadece OCR için anlık kullanılır, hiçbir yerde saklanmaz
    var kimlikOkunuyor by remember { mutableStateOf(false) }
    var kimlikFotoUri by remember { mutableStateOf<Uri?>(null) }

    val kimlikCekLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.TakePicture()
    ) { success ->
        val uri = kimlikFotoUri
        if (success && uri != null) {
            kimlikOkunuyor = true
            recognizeKimlikFotografi(context, uri) { ad, tc ->
                kimlikOkunuyor = false
                if (ad != null) yeniKisiAd = ad
                if (tc != null) yeniKisiTc = tc
                Toast.makeText(
                    context,
                    if (ad != null || tc != null) t("kayit_id_read_success")
                    else t("kayit_id_read_fail"),
                    Toast.LENGTH_SHORT
                ).show()
            }
        }
        // Fotoğraf sadece OCR için kullanıldı, hemen siliniyor
        uri?.let { context.contentResolver.delete(it, null, null) }
    }

    fun kimlikFotografiCek() {
        val file = File(context.cacheDir, "kimlik_${System.currentTimeMillis()}.jpg")
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.provider", file)
        kimlikFotoUri = uri
        kimlikCekLauncher.launch(uri)
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(if (existingKayit != null) t("kayit_edit_title") else t("kayit_title"), fontWeight = FontWeight.Bold) },
                navigationIcon = {
                    IconButton(onClick = { viewModel.navigateBack() }) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = t("profil_back"))
                    }
                }
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // İşletme başlığı
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primary)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        bizName.ifEmpty { t("kayit_biz_default") },
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 20.sp,
                        color = Color.White
                    )
                    if (bizAddress.isNotEmpty()) {
                        Text(bizAddress, fontSize = 12.sp, color = Color.White.copy(alpha = 0.8f))
                    }
                    Text(
                        t("kayit_subtitle"),
                        fontSize = 14.sp,
                        color = Color.White.copy(alpha = 0.9f),
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }

            // Misafir ve rezervasyon bilgileri
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        t("kayit_guest_info_title"),
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                        color = MaterialTheme.colorScheme.primary
                    )
                    HorizontalDivider()
                    KayitFormRow(t("kayit_field_fullname"), "${rezervasyon.musteriAdi} ${rezervasyon.musteriSoyadi}".trim())
                    KayitFormRow(t("kayit_field_tc"), rezervasyon.tcKimlikNo.ifEmpty { "-" })
                    KayitFormRow(t("kayit_field_phone"), rezervasyon.telefonNo.ifEmpty { "-" })
                    KayitFormRow(t("kayit_field_email"), rezervasyon.email.ifEmpty { "-" })
                    if (rezervasyon.aracPlakasi.isNotEmpty()) {
                        KayitFormRow(t("kayit_field_plate"), rezervasyon.aracPlakasi)
                    }
                    HorizontalDivider()
                    KayitFormRow(t("kayit_field_room"), oda?.isim ?: "-")
                    KayitFormRow(t("kayit_field_checkin"), formatMsDate2(rezervasyon.girisTarihiMs, appLanguage))
                    KayitFormRow(t("kayit_field_checkout"), formatMsDate2(rezervasyon.cikisTarihiMs, appLanguage))
                    KayitFormRow(t("kayit_field_guest_count"), t("kayit_guest_count_value").replace("{adults}", rezervasyon.yetiskinSayisi.toString()).replace("{children}", rezervasyon.cocukSayisi.toString()))
                    if (rezervasyon.notlar.isNotEmpty()) {
                        KayitFormRow(t("kayit_field_note"), rezervasyon.notlar)
                    }
                }
            }

            // Beraberinde Kalacak Kişiler
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        t("kayit_companions_title"),
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                        color = MaterialTheme.colorScheme.primary
                    )
                    HorizontalDivider()

                    if (beraberindekiler.isEmpty()) {
                        Text(
                            t("kayit_no_companions"),
                            fontSize = 12.sp,
                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.4f)
                        )
                    } else {
                        beraberindekiler.forEachIndexed { index, (ad, tc) ->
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
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(ad, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                                    if (tc.isNotEmpty()) {
                                        Text(t("kayit_tc_prefix").replace("{tc}", tc), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f))
                                    }
                                }
                                IconButton(
                                    onClick = { beraberindekiler.removeAt(index) },
                                    modifier = Modifier.size(32.dp)
                                ) {
                                    Icon(
                                        Icons.Filled.Remove,
                                        contentDescription = t("kayit_remove"),
                                        tint = MaterialTheme.colorScheme.error,
                                        modifier = Modifier.size(18.dp)
                                    )
                                }
                            }
                            if (index < beraberindekiler.lastIndex) HorizontalDivider(thickness = 0.5.dp)
                        }
                        HorizontalDivider()
                    }

                    // Yeni kişi ekleme
                    OutlinedButton(
                        onClick = { kimlikFotografiCek() },
                        enabled = !kimlikOkunuyor,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        if (kimlikOkunuyor) {
                            CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(t("kayit_id_reading"))
                        } else {
                            Icon(Icons.Filled.CameraAlt, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(t("kayit_id_fill_btn"))
                        }
                    }
                    OutlinedTextField(
                        value = yeniKisiAd,
                        onValueChange = { yeniKisiAd = it },
                        label = { Text(t("kayit_companion_name_label")) },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp),
                        singleLine = true
                    )
                    OutlinedTextField(
                        value = yeniKisiTc,
                        onValueChange = {
                            val filtered = it.filter { c -> c.isLetterOrDigit() }.uppercase()
                            if (filtered.length <= 20) yeniKisiTc = filtered
                        },
                        label = { Text(t("kayit_companion_tc_label")) },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp),
                        singleLine = true,
                        keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(
                            keyboardType = androidx.compose.ui.text.input.KeyboardType.Text
                        )
                    )
                    FilledTonalButton(
                        onClick = {
                            if (yeniKisiAd.isNotBlank()) {
                                beraberindekiler.add(Pair(yeniKisiAd.trim(), yeniKisiTc.trim()))
                                yeniKisiAd = ""
                                yeniKisiTc = ""
                            }
                        },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(t("kayit_add_person_btn"), fontWeight = FontWeight.SemiBold)
                    }
                }
            }

            // Konaklama kuralları
            if (konaklamaKurallari.isNotEmpty()) {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(
                            t("kayit_rules_title"),
                            fontWeight = FontWeight.Bold,
                            fontSize = 16.sp,
                            color = MaterialTheme.colorScheme.primary
                        )
                        HorizontalDivider()
                        konaklamaKurallari.forEachIndexed { i, kural ->
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text(
                                    "${i + 1}.",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp,
                                    color = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.width(24.dp)
                                )
                                Text(kural, fontSize = 13.sp, lineHeight = 19.sp)
                            }
                        }
                        HorizontalDivider()
                        Text(
                            t("kayit_rules_accept"),
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                    }
                }
            }

            // İmza alanı
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            t("kayit_signature_title"),
                            fontWeight = FontWeight.Bold,
                            fontSize = 16.sp,
                            color = MaterialTheme.colorScheme.primary
                        )
                        TextButton(onClick = {
                            paths.clear()
                            currentPoints.clear()
                            existingSignatureBitmap = null
                        }) {
                            Text(t("kayit_clear"))
                        }
                    }

                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(160.dp)
                            .border(
                                1.dp,
                                MaterialTheme.colorScheme.outline,
                                RoundedCornerShape(8.dp)
                            )
                            .background(Color.White, RoundedCornerShape(8.dp))
                            .pointerInput(Unit) {
                                detectDragGestures(
                                    onDragStart = { offset ->
                                        existingSignatureBitmap = null
                                        currentPoints.clear()
                                        currentPoints.add(offset)
                                    },
                                    onDrag = { change, _ ->
                                        currentPoints.add(change.position)
                                    },
                                    onDragEnd = {
                                        if (currentPoints.size > 1) {
                                            val path = Path().apply {
                                                moveTo(currentPoints[0].x, currentPoints[0].y)
                                                currentPoints.drop(1).forEach { lineTo(it.x, it.y) }
                                            }
                                            paths.add(path)
                                        }
                                        currentPoints.clear()
                                    }
                                )
                            }
                    ) {
                        if (existingSignatureBitmap != null && paths.isEmpty() && currentPoints.isEmpty()) {
                            Image(
                                bitmap = existingSignatureBitmap!!.asImageBitmap(),
                                contentDescription = null,
                                modifier = Modifier.fillMaxSize()
                            )
                        }
                        Canvas(modifier = Modifier.fillMaxSize()) {
                            paths.forEach { path ->
                                drawPath(
                                    path = path,
                                    color = Color.Black,
                                    style = Stroke(
                                        width = 3f,
                                        cap = StrokeCap.Round,
                                        join = StrokeJoin.Round
                                    )
                                )
                            }
                            if (currentPoints.size > 1) {
                                val currentPath = Path().apply {
                                    moveTo(currentPoints[0].x, currentPoints[0].y)
                                    currentPoints.drop(1).forEach { lineTo(it.x, it.y) }
                                }
                                drawPath(
                                    path = currentPath,
                                    color = Color.Black,
                                    style = Stroke(
                                        width = 3f,
                                        cap = StrokeCap.Round,
                                        join = StrokeJoin.Round
                                    )
                                )
                            }
                        }
                        if (paths.isEmpty() && currentPoints.isEmpty() && existingSignatureBitmap == null) {
                            Text(
                                t("kayit_signature_hint"),
                                modifier = Modifier.align(Alignment.Center),
                                color = Color.LightGray,
                                fontSize = 14.sp
                            )
                        }
                    }
                    if (existingSignatureBitmap != null) {
                        Text(
                            t("kayit_signature_prev_note"),
                            fontSize = 11.sp,
                            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.5f)
                        )
                    }

                    Text(
                        t("kayit_signature_date").replace("{date}", SimpleDateFormat("dd.MM.yyyy", Locale.getDefault()).format(Date())),
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f)
                    )
                }
            }

            // PDF oluştur ve gönder
            Button(
                onClick = {
                    // Daha önce doldurulmuş form varsa aynı kayıt güncellenir (yeni kopya oluşmaz)
                    val yeniKayitId = existingKayit?.id ?: java.util.UUID.randomUUID().toString()
                    val signatureBitmap = if (paths.isNotEmpty()) {
                        renderSignatureToBitmap(paths, 1200, 480)
                    } else {
                        existingSignatureBitmap ?: renderSignatureToBitmap(paths, 1200, 480)
                    }
                    val pdfFile = generateKayitFormuPdf(
                        context, rezervasyon, oda, bizName, bizAddress,
                        konaklamaKurallari, signatureBitmap,
                        beraberindekiler.toList(), yeniKayitId
                    )
                    shareKayitFormuPdf(context, pdfFile, rezervasyon.telefonNo)

                    // Kaydı Firestore'a yaz
                    val kayit = KayitModel(
                        id = yeniKayitId,
                        rezervasyonId = rezervasyon.id,
                        musteriAdSoyad = "${rezervasyon.musteriAdi} ${rezervasyon.musteriSoyadi}".trim(),
                        odaIsim = oda?.isim ?: "",
                        girisTarihiMs = rezervasyon.girisTarihiMs,
                        cikisTarihiMs = rezervasyon.cikisTarihiMs,
                        telefonNo = rezervasyon.telefonNo,
                        email = rezervasyon.email,
                        olusturmaZamaniMs = existingKayit?.olusturmaZamaniMs ?: System.currentTimeMillis(),
                        userId = rezervasyon.userId,
                        beraberindekiler = beraberindekiler.toList().map { (ad, tc) -> mapOf("ad" to ad, "tc" to tc) },
                        signatureBase64 = encodeSignatureToBase64(signatureBitmap)
                    )
                    viewModel.saveKayit(kayit, pdfFile)
                    Toast.makeText(context, t("kayit_saved_toast"), Toast.LENGTH_SHORT).show()
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text(t("kayit_generate_pdf_btn"), fontWeight = FontWeight.Bold, fontSize = 16.sp)
            }

            Spacer(modifier = Modifier.height(16.dp))
        }
    }
}

@Composable
private fun KayitFormRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.Top
    ) {
        Text(
            label,
            fontSize = 12.sp,
            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.55f),
            fontWeight = FontWeight.Medium,
            modifier = Modifier.weight(0.38f)
        )
        Text(
            value,
            fontSize = 13.sp,
            fontWeight = FontWeight.SemiBold,
            color = MaterialTheme.colorScheme.onSurface,
            modifier = Modifier.weight(0.62f)
        )
    }
}

/** Kimlik fotoğrafını okuyup ad-soyad ve TC kimlik no çıkarır; fotoğrafın kendisi hiçbir yerde saklanmaz. */
private fun recognizeKimlikFotografi(
    context: Context,
    uri: Uri,
    onResult: (ad: String?, tc: String?) -> Unit
) {
    val bitmap = loadBitmapWithExifRotation(context, uri)
    if (bitmap == null) {
        onResult(null, null)
        return
    }
    val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
    recognizer.process(InputImage.fromBitmap(bitmap, 0))
        .addOnSuccessListener { visionText ->
            onResult(extractAdSoyad(visionText.text), extractTcKimlikNo(visionText.text))
        }
        .addOnFailureListener {
            onResult(null, null)
        }
}

private fun loadBitmapWithExifRotation(context: Context, uri: Uri): Bitmap? {
    val bitmap = context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it) } ?: return null
    val rotationDegrees = context.contentResolver.openInputStream(uri)?.use { stream ->
        when (ExifInterface(stream).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
            ExifInterface.ORIENTATION_ROTATE_90 -> 90f
            ExifInterface.ORIENTATION_ROTATE_180 -> 180f
            ExifInterface.ORIENTATION_ROTATE_270 -> 270f
            else -> 0f
        }
    } ?: 0f
    if (rotationDegrees == 0f) return bitmap
    val matrix = Matrix().apply { postRotate(rotationDegrees) }
    return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
}

private fun extractTcKimlikNo(text: String): String? {
    val candidates = Regex("\\b\\d{11}\\b").findAll(text).map { it.value }.toList()
    return candidates.firstOrNull { isValidTcKimlikNo(it) } ?: candidates.firstOrNull()
}

private fun isValidTcKimlikNo(tc: String): Boolean {
    if (tc.length != 11 || tc[0] == '0') return false
    val d = tc.map { it - '0' }
    val d10 = (((d[0] + d[2] + d[4] + d[6] + d[8]) * 7) - (d[1] + d[3] + d[5] + d[7])).mod(10)
    if (d10 != d[9]) return false
    val d11 = d.take(10).sum().mod(10)
    return d11 == d[10]
}

/**
 * Ad-soyadı iki farklı yerden ayıklamayı dener:
 * 1) Kimliğin ARKA yüzündeki MRZ satırı (SOYAD<<AD)
 * 2) Kimliğin ÖN yüzündeki "Soyadı/Surname" ve "Adı/Given Name(s)" etiketlerinin altındaki satırlar
 */
private fun extractAdSoyad(text: String): String? {
    val lines = text.lines().map { it.trim() }.filter { it.isNotEmpty() }

    val mrzLine = lines.firstOrNull { it.contains("<<") }
    if (mrzLine != null) {
        val parts = mrzLine.split("<<")
        if (parts.size >= 2) {
            val soyad = parts[0].replace("<", " ").trim()
            val ad = parts[1].replace("<", " ").trim()
            if (soyad.isNotEmpty() && ad.isNotEmpty()) return formatAdSoyad(ad, soyad)
        }
    }

    fun etiketAltindakiDeger(etiketEslesir: (String) -> Boolean): String? {
        val idx = lines.indexOfFirst { etiketEslesir(it.lowercase(Locale("tr"))) }
        if (idx == -1 || idx + 1 >= lines.size) return null
        return lines[idx + 1].takeIf { it.any(Char::isLetter) }
    }

    val soyad = etiketAltindakiDeger { it.startsWith("soyad") }
    val ad = etiketAltindakiDeger { it.startsWith("ad") && !it.startsWith("soyad") }
    if (soyad != null && ad != null) return formatAdSoyad(ad, soyad)

    return null
}

private fun formatAdSoyad(ad: String, soyad: String): String =
    "$ad $soyad".split(Regex("\\s+"))
        .filter { it.isNotBlank() }
        .joinToString(" ") { it.lowercase(Locale("tr")).replaceFirstChar { c -> c.titlecase(Locale("tr")) } }

private fun renderSignatureToBitmap(paths: List<Path>, width: Int, height: Int): Bitmap {
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    val canvas = android.graphics.Canvas(bitmap)
    canvas.drawColor(android.graphics.Color.WHITE)
    val paint = Paint().apply {
        color = android.graphics.Color.BLACK
        strokeWidth = 6f
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
        isAntiAlias = true
    }
    paths.forEach { composePath ->
        canvas.drawPath(composePath.asAndroidPath(), paint)
    }
    return bitmap
}

private fun encodeSignatureToBase64(bitmap: Bitmap): String = try {
    val baos = java.io.ByteArrayOutputStream()
    bitmap.compress(Bitmap.CompressFormat.PNG, 100, baos)
    android.util.Base64.encodeToString(baos.toByteArray(), android.util.Base64.NO_WRAP)
} catch (_: Exception) { "" }

private fun decodeSignatureBase64(base64: String?): Bitmap? {
    if (base64.isNullOrBlank()) return null
    return try {
        val bytes = android.util.Base64.decode(base64, android.util.Base64.NO_WRAP)
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
    } catch (_: Exception) { null }
}

private fun generateKayitFormuPdf(
    context: Context,
    rez: RezervasyonModel,
    oda: OdaModel?,
    bizName: String,
    bizAddress: String,
    kurallar: List<String>,
    signatureBitmap: Bitmap,
    beraberindekiler: List<Pair<String, String>> = emptyList(),
    kayitId: String = ""
): File {
    val pdfDoc = PdfDocument()
    val pageHeight = 842f
    val topMargin = 40f
    val bottomMargin = 812f
    var pageNumber = 1
    var pageInfo = PdfDocument.PageInfo.Builder(595, pageHeight.toInt(), pageNumber).create()
    var page = pdfDoc.startPage(pageInfo)
    var canvas = page.canvas

    val leftM = 40f
    val rightM = 555f
    val blue = android.graphics.Color.parseColor("#1565C0")
    val divPaint = Paint().apply { color = android.graphics.Color.parseColor("#CCCCCC"); strokeWidth = 1f }

    // ── ÜST BİLGİ ŞERİDİ (resmi antet): işletme adı + adres solda, tarih sağda ──
    // Başlık bantı bundan tamamen ayrı, her zaman bunun ALTINDA çizildiği için
    // adres ne kadar uzun/çok satırlı olursa olsun başlıkla asla çakışmaz.
    val addressPaint = pdfTextPaint(9f, android.graphics.Color.GRAY)
    val addressLines = if (bizAddress.isNotEmpty()) {
        wrapPdfTextLines(bizAddress, addressPaint, maxWidth = rightM - leftM - 140f, maxLines = 2)
    } else emptyList()

    canvas.drawText(
        bizName.ifEmpty { "İşletme" },
        leftM, 26f,
        pdfTextPaint(14f, android.graphics.Color.BLACK, bold = true)
    )
    addressLines.forEachIndexed { i, line ->
        canvas.drawText(line, leftM, 40f + i * 12f, addressPaint)
    }

    val todayStr = SimpleDateFormat("dd.MM.yyyy", Locale.getDefault()).format(Date())
    val datePaintHeader = pdfTextPaint(10f, android.graphics.Color.DKGRAY).apply {
        textAlign = Paint.Align.RIGHT
    }
    canvas.drawText("Tarih: $todayStr", rightM, 26f, datePaintHeader)

    val infoSectionHeight = 54f + (addressLines.size - 1).coerceAtLeast(0) * 12f
    canvas.drawLine(leftM, infoSectionHeight - 8f, rightM, infoSectionHeight - 8f, divPaint)

    // ── BAŞLIK BANDI: tam genişlik mavi şerit, üst bilgi şeridinin HEP altında ──
    val bannerTop = infoSectionHeight
    val bannerHeight = 56f
    val headerBg = Paint().apply { color = blue }
    canvas.drawRect(0f, bannerTop, 595f, bannerTop + bannerHeight, headerBg)

    val titlePaint1 = pdfTextPaint(20f, android.graphics.Color.WHITE, bold = true).apply {
        textAlign = Paint.Align.CENTER
        letterSpacing = 0.10f
    }
    val titlePaint2 = pdfTextPaint(12f, android.graphics.Color.argb(220, 255, 255, 255)).apply {
        textAlign = Paint.Align.CENTER
        letterSpacing = 0.06f
    }
    canvas.drawText("KONAKLAMA KAYIT FORMU", 297f, bannerTop + 26f, titlePaint1)
    canvas.drawText("MİSAFİR KAYIT BELGESİ", 297f, bannerTop + 42f, titlePaint2)
    val decoLinePaint = Paint().apply { color = android.graphics.Color.argb(120, 255, 255, 255); strokeWidth = 1.5f }
    canvas.drawLine(180f, bannerTop + 48f, 414f, bannerTop + 48f, decoLinePaint)

    var y = bannerTop + bannerHeight + 38f

    // Sayfa dolduğunda yeni sayfa açar; imza ve kurallar hiçbir zaman sayfa
    // sınırının dışına taşıp birbirinin üstüne binmesin diye tüm bölümler
    // bu fonksiyon üzerinden alan kontrolü yapar.
    fun newPage() {
        pdfDoc.finishPage(page)
        pageNumber++
        pageInfo = PdfDocument.PageInfo.Builder(595, pageHeight.toInt(), pageNumber).create()
        page = pdfDoc.startPage(pageInfo)
        canvas = page.canvas
        y = topMargin
    }

    fun ensureSpace(needed: Float) {
        if (y + needed > bottomMargin) newPage()
    }

    // ── Misafir Bilgileri ──
    val sectionPaint = pdfTextPaint(13f, blue, bold = true)
    canvas.drawText("MİSAFİR BİLGİLERİ", leftM, y, sectionPaint)
    y += 6f
    canvas.drawLine(leftM, y, rightM, y, divPaint); y += 16f

    val dateFormat = SimpleDateFormat("dd.MM.yyyy", Locale.getDefault())
    val labelPaint = pdfTextPaint(11f, android.graphics.Color.GRAY)
    val valuePaint = pdfTextPaint(12f, android.graphics.Color.BLACK, bold = true)

    fun row(label: String, value: String) {
        canvas.drawText(label, leftM, y, labelPaint)
        canvas.drawText(value.ifEmpty { "-" }, leftM + 160f, y, valuePaint)
    }

    row("Ad Soyad", "${rez.musteriAdi} ${rez.musteriSoyadi}".trim()); y += 20f
    row("T.C. Kimlik No / Pasaport No", rez.tcKimlikNo.ifEmpty { "-" }); y += 20f
    row("Telefon", rez.telefonNo.ifEmpty { "-" }); y += 20f
    row("E-posta", rez.email.ifEmpty { "-" }); y += 20f
    if (rez.aracPlakasi.isNotEmpty()) { row("Araç Plakası", rez.aracPlakasi); y += 20f }
    y += 4f
    canvas.drawLine(leftM, y, rightM, y, divPaint); y += 14f
    row("Oda", oda?.isim ?: "-"); y += 20f
    row("Giriş Tarihi", dateFormat.format(Date(rez.girisTarihiMs))); y += 20f
    row("Çıkış Tarihi", dateFormat.format(Date(rez.cikisTarihiMs))); y += 20f
    row("Kişi Sayısı", "${rez.yetiskinSayisi} Yetişkin, ${rez.cocukSayisi} Çocuk"); y += 20f
    if (rez.notlar.isNotEmpty()) { row("Not", rez.notlar); y += 20f }
    y += 14f

    // ── Beraberinde Kalacak Kişiler ── (3 sütunlu ızgara: her satırda 3 kişi yan yana)
    if (beraberindekiler.isNotEmpty()) {
        ensureSpace(30f)
        canvas.drawText("BERABERİNDE KALACAK KİŞİLER", leftM, y, sectionPaint)
        y += 6f
        canvas.drawLine(leftM, y, rightM, y, divPaint)
        y += 16f

        val colCount = 3
        val colWidth = (rightM - leftM) / colCount
        val rowHeight = 30f
        val namePaint = pdfTextPaint(11f, android.graphics.Color.BLACK, bold = true)
        val tcPaint = pdfTextPaint(9f, android.graphics.Color.GRAY)

        fun ellipsize(text: String, paint: Paint, maxWidth: Float): String {
            if (paint.measureText(text) <= maxWidth) return text
            var t = text
            while (t.isNotEmpty() && paint.measureText("$t…") > maxWidth) t = t.dropLast(1)
            return "$t…"
        }

        beraberindekiler.forEachIndexed { i, (ad, tc) ->
            val col = i % colCount
            if (col == 0) ensureSpace(rowHeight)
            val cellX = leftM + col * colWidth
            val cellMaxWidth = colWidth - 12f
            canvas.drawText(ellipsize("${i + 1}. $ad", namePaint, cellMaxWidth), cellX, y, namePaint)
            if (tc.isNotEmpty()) {
                canvas.drawText(ellipsize("TC: $tc", tcPaint, cellMaxWidth), cellX, y + 13f, tcPaint)
            }
            if (col == colCount - 1 || i == beraberindekiler.lastIndex) y += rowHeight
        }
        y += 10f
    }

    // ── Konaklama Kuralları ──
    val sigBlockHeight = 110f
    if (kurallar.isNotEmpty()) {
        ensureSpace(38f)
        canvas.drawText("KONAKLAMA KURALLARI", leftM, y, sectionPaint)
        y += 6f
        canvas.drawLine(leftM, y, rightM, y, divPaint); y += 16f

        val bodyPaint = pdfTextPaint(11f, android.graphics.Color.BLACK)
        val numPaint = pdfTextPaint(11f, blue, bold = true)
        val maxWidth = rightM - leftM - 28f

        kurallar.forEachIndexed { i, kural ->
            ensureSpace(18f)
            canvas.drawText("${i + 1}.", leftM, y, numPaint)
            val words = kural.split(" ")
            var line = ""
            for (word in words) {
                val test = if (line.isEmpty()) word else "$line $word"
                if (bodyPaint.measureText(test) > maxWidth - 20f && line.isNotEmpty()) {
                    ensureSpace(16f)
                    canvas.drawText(line, leftM + 20f, y, bodyPaint)
                    y += 16f
                    line = word
                } else {
                    line = test
                }
            }
            if (line.isNotEmpty()) {
                ensureSpace(18f)
                canvas.drawText(line, leftM + 20f, y, bodyPaint)
                y += 18f
            }
        }
        ensureSpace(30f)
        y += 6f
        canvas.drawLine(leftM, y, rightM, y, divPaint); y += 12f
        canvas.drawText(
            "Yukarıdaki konaklama kurallarını okudum ve kabul ediyorum.",
            leftM, y, pdfTextPaint(11f, android.graphics.Color.BLACK, bold = true)
        )
        y += 22f
    }

    // ── İmza ── (kurallardan hemen sonra, doğal akışta; sığmazsa yeni sayfaya taşar)
    ensureSpace(sigBlockHeight)
    val sigTop = y + 6f
    val lineY = sigTop + 6f
    canvas.drawLine(leftM, lineY, rightM, lineY, divPaint)

    // Sağ: "MİSAFİR İMZASI" başlığı + imza bitmap
    val sigSectionPaint = pdfTextPaint(13f, blue, bold = true).apply { textAlign = Paint.Align.RIGHT }
    canvas.drawText("MİSAFİR İMZASI", rightM, sigTop, sigSectionPaint)

    val sigRight = rightM
    val sigLeft = rightM - 240f
    val sigRect = android.graphics.RectF(sigLeft, lineY + 8f, sigRight, lineY + 100f)
    canvas.drawBitmap(signatureBitmap, null, sigRect, null)

    pdfDoc.finishPage(page)
    val file = File(context.cacheDir, "kayit_formu_${rez.id.take(8)}.pdf")
    FileOutputStream(file).use { pdfDoc.writeTo(it) }
    pdfDoc.close()

    // Kalıcı kopyayı kayitlar dizinine yaz
    if (kayitId.isNotEmpty()) {
        try {
            val dir = context.getExternalFilesDir("kayitlar")
            dir?.mkdirs()
            val kaliciDosya = File(dir, "kayit_$kayitId.pdf")
            file.copyTo(kaliciDosya, overwrite = true)
        } catch (_: Exception) {}
    }
    return file
}

private fun pdfTextPaint(size: Float, color: Int, bold: Boolean = false) = Paint().apply {
    textSize = size
    this.color = color
    typeface = if (bold) Typeface.DEFAULT_BOLD else Typeface.DEFAULT
    isAntiAlias = true
}

/** Metni kelime bazlı olarak verilen genişliğe göre satırlara böler; maxLines aşılırsa son satırı "…" ile kısaltır. */
private fun wrapPdfTextLines(text: String, paint: Paint, maxWidth: Float, maxLines: Int): List<String> {
    val words = text.split(" ")
    val allLines = mutableListOf<String>()
    var line = ""
    for (word in words) {
        val test = if (line.isEmpty()) word else "$line $word"
        if (paint.measureText(test) > maxWidth && line.isNotEmpty()) {
            allLines.add(line)
            line = word
        } else {
            line = test
        }
    }
    if (line.isNotEmpty()) allLines.add(line)

    if (allLines.size <= maxLines) return allLines

    val visible = allLines.take(maxLines).toMutableList()
    var last = visible[maxLines - 1]
    while (paint.measureText("$last…") > maxWidth && last.length > 1) {
        last = last.dropLast(1)
    }
    visible[maxLines - 1] = "$last…"
    return visible
}

private fun shareKayitFormuPdf(context: Context, file: File, phoneNumber: String) {
    val uri = FileProvider.getUriForFile(context, "${context.packageName}.provider", file)
    val formattedPhone = formatPhoneForWhatsApp(phoneNumber)

    // Önce WhatsApp'a direkt göndermeyi dene (jid ile direkt chat açar)
    if (formattedPhone.isNotEmpty()) {
        val wpIntent = Intent(Intent.ACTION_SEND).apply {
            type = "application/pdf"
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra("jid", "$formattedPhone@s.whatsapp.net")
            setPackage("com.whatsapp")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        try {
            context.startActivity(wpIntent)
            return
        } catch (_: Exception) {}

        // Business WhatsApp da dene
        val wpBizIntent = Intent(Intent.ACTION_SEND).apply {
            type = "application/pdf"
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra("jid", "$formattedPhone@s.whatsapp.net")
            setPackage("com.whatsapp.w4b")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        try {
            context.startActivity(wpBizIntent)
            return
        } catch (_: Exception) {}
    }

    // WhatsApp yoksa genel paylaş diyalogu
    val shareIntent = Intent(Intent.ACTION_SEND).apply {
        type = "application/pdf"
        putExtra(Intent.EXTRA_STREAM, uri)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    context.startActivity(Intent.createChooser(shareIntent, "Kayıt Formunu Gönder"))
}

private fun formatPhoneForWhatsApp(phone: String): String {
    var digits = phone.filter { it.isDigit() }
    if (digits.isEmpty()) return ""
    // Başında 0 varsa Türkiye kodu ekle (90)
    if (digits.startsWith("0")) digits = "90" + digits.substring(1)
    // 10 haneli ise Türkiye kodu eksik demektir
    if (digits.length == 10) digits = "90$digits"
    return digits
}
