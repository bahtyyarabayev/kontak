package com.example.ui.screens

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.localization.Localizer
import com.example.ui.viewmodel.BookingViewModel

// ─── Plan tanımları ──────────────────────────────────────────────────────────

private data class PremiumPlan(
    val id: String,
    val name: String,
    val emoji: String,
    val odaLimit: String,
    val monthlyPrice: Int,
    val yearlyTotal: Int,
    val badge: String? = null,
    val hasTrial: Boolean = false,
    val color: Color
)

private val PREMIUM_PLANS_DEFAULT = listOf(
    PremiumPlan(
        id = "starter", name = "Başlangıç", emoji = "🌱",
        odaLimit = "10 odaya kadar",
        monthlyPrice = 229, yearlyTotal = 2290,
        hasTrial = true,
        color = Color(0xFF43A047)
    ),
    PremiumPlan(
        id = "basic", name = "Temel", emoji = "⭐",
        odaLimit = "20 odaya kadar",
        monthlyPrice = 379, yearlyTotal = 3790,
        badge = "POPÜLER",
        color = Color(0xFF1976D2)
    ),
    PremiumPlan(
        id = "pro", name = "Pro", emoji = "🚀",
        odaLimit = "30 odaya kadar",
        monthlyPrice = 529, yearlyTotal = 5290,
        color = Color(0xFF7B1FA2)
    ),
    PremiumPlan(
        id = "full", name = "Full", emoji = "💎",
        odaLimit = "Sınırsız oda",
        monthlyPrice = 699, yearlyTotal = 6990,
        badge = "EN İYİ DEĞER",
        color = Color(0xFFE65100)
    ),
)

private data class FeatureRow(
    val name: String,
    val free: String,
    val starter: String,
    val basic: String,
    val pro: String,
    val full: String
)

private val FEATURE_TABLE = listOf(
    FeatureRow("Oda sayısı",           "3",   "10",  "20",  "30",  "Sınırsız"),
    FeatureRow("Rezervasyon/ay",        "15",  "100", "200", "450", "Sınırsız"),
    FeatureRow("Mali rapor",            "✗",   "✓",   "✓",   "✓",   "✓"),
    FeatureRow("PDF/Excel çıktısı",     "✗",   "✓",   "✓",   "✓",   "✓"),
    FeatureRow("Müşteri geçmişi",       "✗",   "✓",   "✓",   "✓",   "✓"),
    FeatureRow("WhatsApp entegrasyon",  "✗",   "✗",   "✓",   "✓",   "✓"),
    FeatureRow("Öncelikli destek",      "✗",   "✗",   "✗",   "✗",   "✓"),
)

// ─── Ana composable ───────────────────────────────────────────────────────────

@Composable
fun PremiumContent(viewModel: BookingViewModel) {
    val livePricing      by viewModel.pricing.collectAsState()
    val appLanguage by viewModel.language.collectAsState()
    fun t(key: String) = Localizer.get(key, appLanguage)
    val PREMIUM_PLANS = remember(livePricing, appLanguage) {
        PREMIUM_PLANS_DEFAULT.map { p ->
            val live = livePricing[p.id]
            val localizedBadge = when (p.id) {
                "basic" -> t("prem_badge_basic")
                "full" -> t("prem_badge_full")
                else -> null
            }
            p.copy(
                name = t("prem_name_${p.id}"),
                odaLimit = t("prem_limit_${p.id}"),
                monthlyPrice = live?.monthly ?: p.monthlyPrice,
                yearlyTotal = live?.yearly ?: p.yearlyTotal,
                badge = live?.badge?.ifBlank { null } ?: localizedBadge
            )
        }
    }
    val plan             by viewModel.plan.collectAsState()
    val isOnTrial        by viewModel.isOnTrial.collectAsState()
    val trialDaysLeft    by viewModel.trialDaysLeft.collectAsState()
    val expiredPlanId    by viewModel.trialExpiredPlanId.collectAsState()
    val trialUsed        by viewModel.trialUsed.collectAsState()
    val planEndMs        by viewModel.planEndMs.collectAsState()
    val pendingDowngrade by viewModel.pendingDowngrade.collectAsState()
    val context          = LocalContext.current
    var yearlySelected   by remember { mutableStateOf(true) }
    var showTable        by remember { mutableStateOf(false) }
    val isPro            = plan != "free"
    var odemeDialogPlan      by remember { mutableStateOf<PremiumPlan?>(null) }
    var showDowngradeConfirm by remember { mutableStateOf(false) }

    if (showDowngradeConfirm) {
        val endDate = if (planEndMs > 0L)
            java.text.SimpleDateFormat("dd.MM.yyyy", java.util.Locale.getDefault()).format(java.util.Date(planEndMs))
        else null
        val planLabel = t("prem_name_$plan")
        AlertDialog(
            onDismissRequest = { showDowngradeConfirm = false },
            title = { Text(t("prem_downgrade_cancel_title"), fontWeight = FontWeight.Bold) },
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

    odemeDialogPlan?.let { p ->
        val fiyat = if (yearlySelected) t("prem_per_year").replace("{amount}", p.yearlyTotal.toString()) else t("prem_per_month").replace("{amount}", p.monthlyPrice.toString())
        OdemeBilgileriDialog(planAdi = p.name, fiyat = fiyat, appLanguage = appLanguage, onDismiss = { odemeDialogPlan = null })
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(bottom = 32.dp)
    ) {
        // ── Hero banner ───────────────────────────────────────────────────────
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(
                    Brush.verticalGradient(colors = listOf(Color(0xFF0D47A1), Color(0xFF1976D2)))
                )
                .padding(24.dp),
            contentAlignment = Alignment.Center
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text("👑", fontSize = 44.sp)
                Text(
                    "KonTak Premium",
                    fontSize = 24.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = Color.White
                )
                Text(
                    t("prem_hero_subtitle"),
                    fontSize = 13.sp,
                    color = Color.White.copy(alpha = 0.82f),
                    textAlign = TextAlign.Center,
                    lineHeight = 19.sp
                )
                Spacer(Modifier.height(4.dp))
                val planLabel = when (plan) {
                    "free"    -> t("prem_plan_free_label")
                    "starter" -> if (isOnTrial) t("prem_plan_starter_trial_label") else t("prem_plan_starter_label")
                    "basic"   -> t("prem_plan_basic_label")
                    "pro"     -> t("prem_plan_pro_label")
                    "full"    -> t("prem_plan_full_label")
                    else      -> plan
                }
                Box(
                    modifier = Modifier
                        .background(Color.White.copy(alpha = 0.18f), RoundedCornerShape(20.dp))
                        .padding(horizontal = 16.dp, vertical = 6.dp)
                ) {
                    Text(
                        text = t("prem_active_plan").replace("{plan}", planLabel),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = Color.White
                    )
                }

                // Trial geri sayım banner
                if (isOnTrial) {
                    Box(
                        modifier = Modifier
                            .background(Color(0xFFFF6F00), RoundedCornerShape(12.dp))
                            .padding(horizontal = 16.dp, vertical = 6.dp)
                    ) {
                        Text(
                            text = t("prem_trial_days_left").replace("{days}", trialDaysLeft.toString()),
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                }
            }
        }

        // ── Deneme bitti uyarısı ──────────────────────────────────────────────
        if (expiredPlanId.isNotEmpty() && !isOnTrial && plan == "free") {
            val expiredPlan = PREMIUM_PLANS.find { it.id == expiredPlanId }
            if (expiredPlan != null) {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = CardDefaults.cardColors(containerColor = Color(0xFFFFF3E0))
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Icon(Icons.Default.Warning, null, tint = Color(0xFFE65100), modifier = Modifier.size(28.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                t("prem_trial_expired_title"),
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                                color = Color(0xFFE65100)
                            )
                            Text(
                                t("prem_trial_expired_desc").replace("{plan}", expiredPlan.name),
                                fontSize = 12.sp,
                                color = Color(0xFF5D4037),
                                lineHeight = 17.sp
                            )
                        }
                    }
                }
            }
        }

        // ── Ödeme tipi toggle ─────────────────────────────────────────────────
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.Center
        ) {
            BillingToggle(yearlySelected = yearlySelected, onToggle = { yearlySelected = it }, t = ::t)
        }

        // ── Plan kartları ─────────────────────────────────────────────────────
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            PREMIUM_PLANS.forEach { p ->
                PremiumPlanCard(
                    plan           = p,
                    isCurrent      = plan == p.id,
                    isOnTrial      = isOnTrial && plan == p.id,
                    trialDaysLeft  = if (isOnTrial && plan == p.id) trialDaysLeft else 0,
                    isExpired      = expiredPlanId == p.id && plan == "free",
                    trialUsed      = trialUsed,
                    yearlySelected = yearlySelected,
                    onStartTrial   = {
                        viewModel.startTrial(p.id)
                        Toast.makeText(context, t("prem_trial_toast").replace("{plan}", p.name), Toast.LENGTH_LONG).show()
                    },
                    onPurchase     = {
                        odemeDialogPlan = p
                    },
                    t = ::t
                )
            }

            if (isPro) {
                val endDate = if (planEndMs > 0L)
                    java.text.SimpleDateFormat("dd.MM.yyyy", java.util.Locale.getDefault()).format(java.util.Date(planEndMs))
                else null

                TextButton(
                    onClick = {
                        when {
                            pendingDowngrade -> {
                                Toast.makeText(
                                    context,
                                    if (endDate != null) t("prem_downgrade_pending_toast_dated").replace("{date}", endDate)
                                    else t("prem_downgrade_pending_toast"),
                                    Toast.LENGTH_LONG
                                ).show()
                            }
                            isOnTrial -> {
                                val msg = if (trialDaysLeft > 0)
                                    t("prem_trial_days_left_toast").replace("{days}", trialDaysLeft.toString())
                                else t("prem_trial_ends_today_toast")
                                Toast.makeText(context, msg, Toast.LENGTH_LONG).show()
                            }
                            else -> {
                                showDowngradeConfirm = true
                            }
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        when {
                            pendingDowngrade -> if (endDate != null) t("prem_pending_cancel_dated").replace("{date}", endDate) else t("prem_pending_cancel")
                            isOnTrial -> t("prem_cancel_trial")
                            else -> t("prem_back_to_free")
                        },
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        fontSize = 13.sp
                    )
                }
            }
        }

        Spacer(Modifier.height(8.dp))

        // ── Özellik karşılaştırma tablosu ─────────────────────────────────────
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f))
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { showTable = !showTable },
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(t("prem_compare_title"), fontWeight = FontWeight.Bold, fontSize = 15.sp)
                    Text(
                        if (showTable) t("prem_compare_hide") else t("prem_compare_show"),
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
                if (showTable) {
                    Spacer(Modifier.height(12.dp))
                    FeatureTable(t = ::t)
                }
            }
        }

        Spacer(Modifier.height(16.dp))

        // ── Alt notlar ────────────────────────────────────────────────────────
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(
                t("prem_footer_note"),
                fontSize = 11.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
                textAlign = TextAlign.Center
            )
            Text(
                t("prem_restore_purchase"),
                fontSize = 12.sp,
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier
                    .clickable {
                        Toast.makeText(context, t("prem_restore_toast"), Toast.LENGTH_SHORT).show()
                    }
                    .padding(8.dp)
            )
            Text(
                t("prem_support_line"),
                fontSize = 11.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f)
            )
        }
    }
}

// ─── Billing toggle ───────────────────────────────────────────────────────────

@Composable
private fun BillingToggle(yearlySelected: Boolean, onToggle: (Boolean) -> Unit, t: (String) -> String) {
    Row(
        modifier = Modifier
            .background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(12.dp))
            .padding(4.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        listOf(true to t("prem_billing_yearly"), false to t("prem_billing_monthly")).forEach { (isYearly, label) ->
            val selected = yearlySelected == isYearly
            val bg by animateColorAsState(
                if (selected) MaterialTheme.colorScheme.primary else Color.Transparent,
                tween(200), label = "bg"
            )
            val textColor by animateColorAsState(
                if (selected) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
                tween(200), label = "tc"
            )
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(9.dp))
                    .background(bg)
                    .clickable { onToggle(isYearly) }
                    .padding(horizontal = 18.dp, vertical = 8.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(label, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = textColor)
            }
        }
    }
}

// ─── Plan kartı ──────────────────────────────────────────────────────────────

@Composable
private fun PremiumPlanCard(
    plan: PremiumPlan,
    isCurrent: Boolean,
    isOnTrial: Boolean,
    trialDaysLeft: Int,
    isExpired: Boolean,
    trialUsed: Boolean,
    yearlySelected: Boolean,
    onStartTrial: () -> Unit,
    onPurchase: () -> Unit,
    t: (String) -> String
) {
    val hasBadge       = plan.badge != null
    val displayPrice   = if (yearlySelected) t("prem_per_year").replace("{amount}", plan.yearlyTotal.toString()) else t("prem_per_month").replace("{amount}", plan.monthlyPrice.toString())
    val subPrice       = if (yearlySelected) t("prem_per_month_avg").replace("{amount}", plan.monthlyPrice.toString()) else t("prem_per_year").replace("{amount}", plan.yearlyTotal.toString())

    // Kart rengi duruma göre
    val containerColor = when {
        isExpired  -> Color(0xFFFFF3E0)
        isOnTrial  -> plan.color.copy(alpha = 0.1f)
        isCurrent  -> plan.color.copy(alpha = 0.12f)
        else       -> MaterialTheme.colorScheme.surface
    }
    val borderModifier = when {
        isExpired  -> Modifier.border(2.dp, Color(0xFFE65100), RoundedCornerShape(16.dp))
        isOnTrial  -> Modifier.border(2.dp, plan.color, RoundedCornerShape(16.dp))
        isCurrent  -> Modifier.border(2.dp, plan.color, RoundedCornerShape(16.dp))
        hasBadge   -> Modifier.border(2.dp, Color(0xFFFFD700), RoundedCornerShape(16.dp))
        else       -> Modifier
    }

    Box(modifier = Modifier.fillMaxWidth()) {
        Card(
            shape = RoundedCornerShape(16.dp),
            elevation = CardDefaults.cardElevation(if (hasBadge || isOnTrial || isExpired) 6.dp else 2.dp),
            colors = CardDefaults.cardColors(containerColor = containerColor),
            modifier = Modifier.fillMaxWidth().then(borderModifier)
        ) {
            Column(modifier = Modifier.padding(horizontal = 20.dp, vertical = 16.dp)) {

                // Üst satır: isim + fiyat
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Top
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Text(plan.emoji, fontSize = 22.sp)
                            Text(
                                plan.name.uppercase(),
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 16.sp,
                                color = if (isExpired) Color(0xFFE65100) else plan.color,
                                letterSpacing = 0.5.sp
                            )
                        }
                        Box(
                            modifier = Modifier
                                .background(plan.color.copy(alpha = 0.1f), RoundedCornerShape(6.dp))
                                .padding(horizontal = 8.dp, vertical = 3.dp)
                        ) {
                            Text(plan.odaLimit, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = plan.color)
                        }
                    }
                    Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(3.dp)) {
                        Text(displayPrice, fontSize = 18.sp, fontWeight = FontWeight.ExtraBold, color = MaterialTheme.colorScheme.onSurface)
                        Text(subPrice, fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }

                // Trial geri sayım satırı
                if (isOnTrial && trialDaysLeft > 0) {
                    Spacer(Modifier.height(8.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(plan.color.copy(alpha = 0.08f), RoundedCornerShape(8.dp))
                            .padding(horizontal = 12.dp, vertical = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(t("prem_trial_period_label"), fontSize = 12.sp, color = plan.color, fontWeight = FontWeight.SemiBold)
                        Text(
                            t("prem_days_left").replace("{days}", trialDaysLeft.toString()),
                            fontSize = 13.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = if (trialDaysLeft <= 2) Color(0xFFD32F2F) else plan.color
                        )
                    }
                }

                // Deneme bitti satırı
                if (isExpired) {
                    Spacer(Modifier.height(8.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(Color(0xFFFFE0B2), RoundedCornerShape(8.dp))
                            .padding(horizontal = 12.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(Icons.Default.Warning, null, tint = Color(0xFFE65100), modifier = Modifier.size(16.dp))
                        Text(t("prem_trial_expired_card"), fontSize = 12.sp, color = Color(0xFFBF360C), fontWeight = FontWeight.SemiBold)
                    }
                }

                // Trial başlama notu (henüz başlamadıysa ve daha önce kullanılmadıysa)
                if (plan.hasTrial && !isCurrent && !isExpired && !trialUsed) {
                    Spacer(Modifier.height(6.dp))
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Icon(Icons.Default.Check, null, tint = plan.color, modifier = Modifier.size(14.dp))
                        Text(t("prem_try_free_7"), fontSize = 12.sp, color = plan.color, fontWeight = FontWeight.SemiBold)
                    }
                }

                Spacer(Modifier.height(14.dp))

                // Buton — duruma göre değişir
                when {
                    isOnTrial -> {
                        // Deneme aktifken "Şimdi Satın Al" göster
                        Button(
                            onClick = onPurchase,
                            modifier = Modifier.fillMaxWidth().height(44.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = plan.color, contentColor = Color.White)
                        ) {
                            Text(t("prem_buy_now").replace("{price}", t("prem_per_year").replace("{amount}", plan.yearlyTotal.toString())), fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                    }
                    isCurrent && !isOnTrial -> {
                        // Satın alınmış aktif plan
                        Button(
                            onClick = {},
                            enabled = false,
                            modifier = Modifier.fillMaxWidth().height(44.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(
                                disabledContainerColor = plan.color.copy(alpha = 0.15f),
                                disabledContentColor = plan.color
                            )
                        ) {
                            Text("✓ " + t("prem_active_plan_btn"), fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        }
                    }
                    isExpired -> {
                        // Deneme doldu → satın al
                        Button(
                            onClick = onPurchase,
                            modifier = Modifier.fillMaxWidth().height(44.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFE65100), contentColor = Color.White)
                        ) {
                            Text(t("prem_buy").replace("{price}", t("prem_per_year").replace("{amount}", plan.yearlyTotal.toString())), fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                    }
                    plan.hasTrial && !trialUsed -> {
                        // Normal: 7 gün ücretsiz başla
                        Button(
                            onClick = onStartTrial,
                            modifier = Modifier.fillMaxWidth().height(44.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = plan.color, contentColor = Color.White)
                        ) {
                            Text(t("prem_start_trial_btn"), fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        }
                    }
                    else -> {
                        // Diğer planlar: satın al
                        Button(
                            onClick = onPurchase,
                            modifier = Modifier.fillMaxWidth().height(44.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = plan.color, contentColor = Color.White)
                        ) {
                            Text(t("prem_select_plan_btn"), fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        }
                    }
                }
            }
        }

        // Üst rozet (POPÜLER, EN İYİ DEĞER)
        if (hasBadge && !isOnTrial && !isExpired) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .offset(y = (-12).dp)
                    .background(Color(0xFFFFD700), RoundedCornerShape(8.dp))
                    .padding(horizontal = 12.dp, vertical = 4.dp)
            ) {
                Text(plan.badge ?: "", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = Color(0xFF0D47A1))
            }
        }

        // Deneme rozeti
        if (isOnTrial) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(top = 10.dp, end = 12.dp)
                    .background(Color(0xFFFF6F00), RoundedCornerShape(6.dp))
                    .padding(horizontal = 8.dp, vertical = 3.dp)
            ) {
                Text(t("prem_trial_badge"), fontSize = 9.sp, fontWeight = FontWeight.ExtraBold, color = Color.White)
            }
        }

        // Aktif rozet
        if (isCurrent && !isOnTrial) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(top = 10.dp, end = 12.dp)
                    .background(plan.color, RoundedCornerShape(6.dp))
                    .padding(horizontal = 8.dp, vertical = 3.dp)
            ) {
                Text(t("prem_active_badge"), fontSize = 9.sp, fontWeight = FontWeight.ExtraBold, color = Color.White)
            }
        }
    }
}

// ─── Özellik karşılaştırma tablosu ───────────────────────────────────────────

@Composable
private fun FeatureTable(t: (String) -> String) {
    val headerColor = MaterialTheme.colorScheme.primary
    val rowLabels = listOf(
        "prem_feat_rooms", "prem_feat_res_month", "prem_feat_finance", "prem_feat_export",
        "prem_feat_customer_history", "prem_feat_whatsapp", "prem_feat_priority_support"
    )
    Column(verticalArrangement = Arrangement.spacedBy(0.dp)) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(headerColor.copy(alpha = 0.08f), RoundedCornerShape(8.dp))
                .padding(horizontal = 8.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(t("prem_feat_col_feature"), modifier = Modifier.weight(2.2f), fontSize = 10.sp, fontWeight = FontWeight.Bold, color = headerColor)
            listOf("prem_feat_col_free", "prem_feat_col_starter", "prem_feat_col_basic", "prem_feat_col_pro", "prem_feat_col_full").forEach { key ->
                Text(t(key), modifier = Modifier.weight(1f), fontSize = 9.sp, fontWeight = FontWeight.Bold, color = headerColor, textAlign = TextAlign.Center, lineHeight = 12.sp)
            }
        }
        Spacer(Modifier.height(4.dp))
        FEATURE_TABLE.forEachIndexed { i, row ->
            val bg = if (i % 2 == 0) MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.25f) else Color.Transparent
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(bg)
                    .padding(horizontal = 8.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(t(rowLabels[i]), modifier = Modifier.weight(2.2f), fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurface)
                listOf(row.free, row.starter, row.basic, row.pro, row.full).forEach { rawCell ->
                    val isCheck = rawCell == "✓"
                    val isCross = rawCell == "✗"
                    val cell = if (rawCell == "Sınırsız") t("prem_unlimited") else rawCell
                    Text(
                        text = cell,
                        modifier = Modifier.weight(1f),
                        fontSize = if (isCheck || isCross) 13.sp else 10.sp,
                        textAlign = TextAlign.Center,
                        fontWeight = if (!isCheck && !isCross) FontWeight.SemiBold else FontWeight.Normal,
                        color = when {
                            isCheck -> Color(0xFF2E7D32)
                            isCross -> MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.35f)
                            else    -> MaterialTheme.colorScheme.onSurface
                        }
                    )
                }
            }
        }
    }
}

// ─── Ödeme Bilgileri Dialogu ─────────────────────────────────────────────────

private const val ODEME_WHATSAPP = "05551652798"

@Composable
fun OdemeBilgileriDialog(
    planAdi: String,
    fiyat: String,
    appLanguage: String = "tr",
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    fun t(key: String) = Localizer.get(key, appLanguage)
    androidx.compose.ui.window.Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = MaterialTheme.colorScheme.surface,
            modifier = androidx.compose.ui.Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = androidx.compose.ui.Modifier.padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                Text(t("prem_payment_title"), fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                Text("$planAdi — $fiyat", fontSize = 14.sp, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.SemiBold)
                HorizontalDivider()
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.4f)
                ) {
                    Text(
                        t("prem_transfer_note"),
                        fontSize = 12.sp,
                        modifier = androidx.compose.ui.Modifier.padding(12.dp),
                        lineHeight = 18.sp
                    )
                }
                Button(
                    onClick = {
                        val no = ODEME_WHATSAPP.removePrefix("0")
                        val msg = t("prem_wp_message_template").replace("{plan}", planAdi).replace("{fiyat}", fiyat)
                        val url = "https://wa.me/90$no?text=${Uri.encode(msg)}"
                        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                    },
                    modifier = androidx.compose.ui.Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF25D366))
                ) {
                    Text(t("prem_whatsapp_notify_btn"), fontWeight = FontWeight.Bold, color = Color.White)
                }
                TextButton(onClick = onDismiss, modifier = androidx.compose.ui.Modifier.fillMaxWidth()) {
                    Text(t("login_dialog_close"))
                }
            }
        }
    }
}
