package com.example.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.localization.Localizer
import com.example.ui.viewmodel.BookingViewModel
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun AirbnbContent(viewModel: BookingViewModel) {
    val context = LocalContext.current
    val appLanguage by viewModel.language.collectAsState()
    fun t(key: String) = Localizer.get(key, appLanguage)
    val odalar by viewModel.odalar.collectAsState()
    val airbnbUrls by viewModel.airbnbUrls.collectAsState()
    val airbnbSyncing by viewModel.airbnbSyncing.collectAsState()
    val airbnbLastSyncMs by viewModel.airbnbLastSyncMs.collectAsState()
    val airbnbReservations by viewModel.airbnbReservations.collectAsState()

    // Per-oda URL input state (draft, henüz kaydedilmemiş)
    val urlDrafts = remember(odalar) {
        mutableStateMapOf<String, String>().also { map ->
            odalar.forEach { oda -> map[oda.id] = "" }
        }
    }
    // Kaydedilmiş URL'leri draft'a yansıt
    LaunchedEffect(airbnbUrls) {
        odalar.forEach { oda ->
            if (urlDrafts[oda.id].isNullOrBlank()) {
                urlDrafts[oda.id] = airbnbUrls[oda.id] ?: ""
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Başlık
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .background(Color(0xFFFF5A5F), RoundedCornerShape(12.dp)),
                contentAlignment = Alignment.Center
            ) {
                Text("🏠", fontSize = 22.sp)
            }
            Column {
                Text(t("airbnb_title"), fontSize = 20.sp, fontWeight = FontWeight.Bold)
                Text(t("airbnb_subtitle"), fontSize = 12.sp, color = Color.Gray)
            }
        }

        // Nasıl çalışır kartı
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp),
            colors = CardDefaults.cardColors(containerColor = Color(0xFFFFF3E0))
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(t("airbnb_howto_title"), fontSize = 14.sp, fontWeight = FontWeight.Bold, color = Color(0xFFE65100))
                StepRow(step = "1", text = t("airbnb_step1"))
                StepRow(step = "2", text = t("airbnb_step2"))
                StepRow(step = "3", text = t("airbnb_step3"))
                StepRow(step = "4", text = t("airbnb_step4"))
                Divider(color = Color(0xFFFFCC80))
                Text(
                    t("airbnb_footer_note"),
                    fontSize = 12.sp,
                    color = Color(0xFF5D4037)
                )
            }
        }

        // Oda bazlı URL girişleri
        if (odalar.isEmpty()) {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)
            ) {
                Box(modifier = Modifier.padding(24.dp).fillMaxWidth(), contentAlignment = Alignment.Center) {
                    Text(t("airbnb_no_rooms"), color = Color.Gray, textAlign = TextAlign.Center)
                }
            }
        } else {
            Text(t("airbnb_room_links_title"), fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
            odalar.forEach { oda ->
                val savedUrl = airbnbUrls[oda.id] ?: ""
                val draft = urlDrafts[oda.id] ?: ""
                val isConnected = savedUrl.isNotBlank()

                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(
                        containerColor = if (isConnected) Color(0xFFE8F5E9) else MaterialTheme.colorScheme.surfaceVariant
                    ),
                    border = if (isConnected) CardDefaults.outlinedCardBorder() else null
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(oda.isim, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            if (isConnected) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    Icon(Icons.Default.Check, contentDescription = null, tint = Color(0xFF388E3C), modifier = Modifier.size(16.dp))
                                    Text(t("airbnb_connected_badge"), fontSize = 11.sp, color = Color(0xFF388E3C), fontWeight = FontWeight.Medium)
                                }
                            }
                        }

                        OutlinedTextField(
                            value = draft,
                            onValueChange = { urlDrafts[oda.id] = it },
                            placeholder = { Text("https://www.airbnb.com/calendar/ical/...", fontSize = 11.sp, color = Color.Gray) },
                            modifier = Modifier.fillMaxWidth(),
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
                            shape = RoundedCornerShape(8.dp),
                            textStyle = LocalTextStyle.current.copy(fontSize = 11.sp)
                        )

                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = {
                                    viewModel.saveAirbnbUrl(oda.id, draft)
                                    if (draft.isNotBlank()) viewModel.syncAirbnb()
                                },
                                enabled = draft.isNotBlank() && draft != savedUrl,
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(8.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFF5A5F))
                            ) {
                                Text(t("action_save"), fontWeight = FontWeight.Bold)
                            }
                            if (isConnected) {
                                OutlinedButton(
                                    onClick = {
                                        urlDrafts[oda.id] = ""
                                        viewModel.saveAirbnbUrl(oda.id, "")
                                    },
                                    shape = RoundedCornerShape(8.dp),
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.Gray)
                                ) {
                                    Icon(Icons.Default.Delete, contentDescription = t("action_delete"), modifier = Modifier.size(18.dp))
                                }
                            }
                        }

                        // Bu oda için bağlı rezervasyon sayısı
                        val count = airbnbReservations.count { it.odaId == oda.id }
                        if (isConnected && count > 0) {
                            Text(
                                t("airbnb_synced_count").replace("{count}", count.toString()),
                                fontSize = 11.sp,
                                color = Color(0xFF388E3C)
                            )
                        }
                    }
                }
            }
        }

        // Senkronize Et + son sync zamanı
        if (airbnbUrls.isNotEmpty()) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Button(
                    onClick = { viewModel.syncAirbnb() },
                    enabled = !airbnbSyncing,
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1E88E5))
                ) {
                    if (airbnbSyncing) {
                        CircularProgressIndicator(modifier = Modifier.size(18.dp), color = Color.White, strokeWidth = 2.dp)
                        Spacer(Modifier.width(8.dp))
                        Text(t("airbnb_syncing"))
                    } else {
                        Text("🔄  " + t("airbnb_sync_button"))
                    }
                }
                if (airbnbLastSyncMs > 0L) {
                    Text(
                        t("airbnb_last_sync").replace("{time}", SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date(airbnbLastSyncMs))),
                        fontSize = 11.sp,
                        color = Color.Gray
                    )
                }
            }
        }

        // Airbnb'yi Aç butonu
        Spacer(Modifier.height(4.dp))
        OutlinedButton(
            onClick = {
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse("https://www.airbnb.com/hosting"))
                context.startActivity(intent)
            },
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(10.dp),
            border = ButtonDefaults.outlinedButtonBorder,
            colors = ButtonDefaults.outlinedButtonColors(contentColor = Color(0xFFFF5A5F))
        ) {
            Text("🔗  " + t("airbnb_open_btn"), fontWeight = FontWeight.SemiBold)
        }

        Spacer(Modifier.height(16.dp))
    }
}

@Composable
private fun StepRow(step: String, text: String) {
    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.Top) {
        Box(
            modifier = Modifier
                .size(22.dp)
                .background(Color(0xFFFF5A5F), RoundedCornerShape(50))
                .padding(2.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(step, fontSize = 11.sp, fontWeight = FontWeight.Bold, color = Color.White)
        }
        Text(text, fontSize = 12.sp, color = Color(0xFF5D4037), modifier = Modifier.weight(1f))
    }
}
