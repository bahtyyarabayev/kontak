package com.example.ui.screens

import android.app.DatePickerDialog
import android.widget.Toast
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.OdaModel
import com.example.data.model.RezervasyonModel
import com.example.data.model.gelecekKapaliDonemVar
import com.example.data.model.kapaliDonemVar
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

private const val GUN_MS = 24L * 60 * 60 * 1000

fun odaKisaTarih(ms: Long): String = SimpleDateFormat("dd.MM.yyyy", Locale("tr")).format(Date(ms))
/** Oda kartında / takvimde gösterilecek kısa durum etiketi; oda açıksa null. */
fun odaDurumEtiketi(oda: OdaModel, t: (String) -> String): String? {
    val neden = if (oda.kapaliNeden.isNotBlank()) " · ${oda.kapaliNeden}" else ""
    return when {
        !oda.aktif -> "🔒 ${t("oda_etiket_pasif")}$neden"
        oda.gelecekKapaliDonemVar() ->
            "🔧 ${t("oda_etiket_kapali")}: ${odaKisaTarih(oda.kapaliBaslangicMs)} – ${odaKisaTarih(oda.kapaliBitisMs)}$neden"
        else -> null
    }
}

@Composable
fun OdaDurumDialog(
    oda: OdaModel,
    rezervasyonlar: List<RezervasyonModel>,
    t: (String) -> String,
    onDismiss: () -> Unit,
    onSave: (aktif: Boolean, baslangicMs: Long, bitisMs: Long, neden: String, onDone: (Boolean) -> Unit) -> Unit
) {
    val context = LocalContext.current
    val bugun = getDayStartMsForCal(System.currentTimeMillis())

    // 0 = açık, 1 = belirli tarihlerde kapalı, 2 = süresiz pasif
    var mod by remember {
        mutableStateOf(
            when {
                !oda.aktif -> 2
                oda.gelecekKapaliDonemVar() -> 1
                else -> 0
            }
        )
    }
    var baslangicMs by remember { mutableStateOf(if (oda.kapaliDonemVar()) oda.kapaliBaslangicMs else bugun) }
    var bitisMs by remember { mutableStateOf(if (oda.kapaliDonemVar()) oda.kapaliBitisMs else bugun + 30 * GUN_MS) }
    var neden by remember { mutableStateOf(oda.kapaliNeden) }
    var kaydediliyor by remember { mutableStateOf(false) }

    val bitisHatali = mod == 1 && getDayStartMsForCal(bitisMs) < getDayStartMsForCal(baslangicMs)

    val cakisanSayisi = remember(mod, baslangicMs, bitisMs, rezervasyonlar) {
        rezervasyonlar.count { r ->
            r.odaId == oda.id && when (mod) {
                1 -> getDayStartMsForCal(r.girisTarihiMs) <= getDayStartMsForCal(bitisMs) &&
                    getDayStartMsForCal(r.cikisTarihiMs) > getDayStartMsForCal(baslangicMs)
                2 -> getDayStartMsForCal(r.cikisTarihiMs) > bugun
                else -> false
            }
        }
    }

    fun tarihSec(baslangic: Long, onSec: (Long) -> Unit) {
        val c = Calendar.getInstance().apply { timeInMillis = baslangic }
        DatePickerDialog(context, { _, y, m, d ->
            val r = Calendar.getInstance()
            r.clear()
            r.set(y, m, d)
            onSec(r.timeInMillis)
        }, c.get(Calendar.YEAR), c.get(Calendar.MONTH), c.get(Calendar.DAY_OF_MONTH)).show()
    }

    AlertDialog(
        onDismissRequest = { if (!kaydediliyor) onDismiss() },
        title = { Text("${t("oda_durum_title")} — ${oda.isim}", fontWeight = FontWeight.Bold, fontSize = 17.sp) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                listOf(0 to t("oda_durum_acik"), 1 to t("oda_durum_donem"), 2 to t("oda_durum_pasif")).forEach { (deger, etiket) ->
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.fillMaxWidth().clickable { mod = deger }
                    ) {
                        RadioButton(selected = mod == deger, onClick = { mod = deger })
                        Text(etiket, fontSize = 14.sp)
                    }
                }

                if (mod == 1) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = { tarihSec(baslangicMs) { secilen -> baslangicMs = secilen } },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(t("oda_durum_baslangic"), fontSize = 10.sp)
                                Text(odaKisaTarih(baslangicMs), fontSize = 13.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                        OutlinedButton(
                            onClick = { tarihSec(bitisMs) { secilen -> bitisMs = secilen } },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(t("oda_durum_bitis"), fontSize = 10.sp)
                                Text(odaKisaTarih(bitisMs), fontSize = 13.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                    if (bitisHatali) {
                        Text(t("oda_durum_bitis_hata"), color = MaterialTheme.colorScheme.error, fontSize = 12.sp)
                    }
                }

                if (mod != 0) {
                    OutlinedTextField(
                        value = neden,
                        onValueChange = { neden = it.take(40) },
                        label = { Text(t("oda_durum_neden")) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp)
                    )
                    if (cakisanSayisi > 0) {
                        Surface(
                            color = MaterialTheme.colorScheme.tertiaryContainer,
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Text(
                                t("oda_durum_cakisan").replace("{n}", cakisanSayisi.toString()),
                                fontSize = 12.sp,
                                modifier = Modifier.padding(10.dp)
                            )
                        }
                    }
                    Text(
                        t("oda_durum_limit_notu"),
                        fontSize = 11.sp,
                        color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.55f)
                    )
                }
            }
        },
        confirmButton = {
            TextButton(
                enabled = !kaydediliyor && !bitisHatali,
                onClick = {
                    kaydediliyor = true
                    val sonuc: (Boolean) -> Unit = { ok ->
                        kaydediliyor = false
                        if (ok) onDismiss()
                        else Toast.makeText(context, t("oda_durum_hata"), Toast.LENGTH_LONG).show()
                    }
                    when (mod) {
                        0 -> onSave(true, 0L, 0L, "", sonuc)
                        1 -> onSave(true, baslangicMs, bitisMs, neden.trim(), sonuc)
                        else -> onSave(false, 0L, 0L, neden.trim(), sonuc)
                    }
                }
            ) { Text(t("oda_durum_kaydet"), fontWeight = FontWeight.Bold) }
        },
        dismissButton = {
            TextButton(onClick = onDismiss, enabled = !kaydediliyor) { Text(t("oda_durum_iptal")) }
        }
    )
}
