package com.example

import android.Manifest
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.example.notifications.DailyReminderWorker
import com.example.notifications.NotificationHelper
import com.example.ui.navigation.Screen
import com.example.ui.screens.BusinessProfileScreen
import com.example.ui.screens.HomeScreen
import com.example.ui.screens.LoginScreen
import com.example.ui.screens.OdaEkleScreen
import com.example.ui.screens.OnboardingScreen
import com.example.ui.screens.ProfilDuzenleScreen
import com.example.ui.screens.KayitFormuScreen
import com.example.ui.screens.RezervasyonEkleScreen
import com.example.ui.theme.MyApplicationTheme
import com.example.ui.viewmodel.BookingViewModel
import java.util.Calendar
import java.util.concurrent.TimeUnit

class MainActivity : ComponentActivity() {

    private lateinit var notifPermissionLauncher: ActivityResultLauncher<String>

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        notifPermissionLauncher = registerForActivityResult(
            ActivityResultContracts.RequestPermission()
        ) { granted ->
            if (!granted) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                    shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)
                ) {
                    showNotifRationaleDialog()
                } else {
                    showNotifSettingsDialog()
                }
            }
        }

        NotificationHelper.createChannels(this)
        requestNotificationPermissionIfNeeded()
        scheduleDailyReminder()

        setContent {
            val viewModel: BookingViewModel = viewModel()
            val darkMode by viewModel.darkMode.collectAsState()
            MyApplicationTheme(darkTheme = darkMode) {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    val isAuthReady by viewModel.isAuthReady.collectAsState()
                    val currentScreen by viewModel.currentScreen.collectAsState()

                    if (!isAuthReady) {
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .background(
                                    Brush.verticalGradient(
                                        colors = listOf(Color(0xFF1565C0), Color(0xFF0D47A1))
                                    )
                                ),
                            contentAlignment = Alignment.Center
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(16.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(100.dp)
                                        .clip(RoundedCornerShape(26.dp))
                                        .background(
                                            Brush.radialGradient(
                                                colors = listOf(Color(0xFF1976D2), Color(0xFF1565C0))
                                            )
                                        ),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Image(
                                        painter = painterResource(id = R.drawable.ic_launcher_foreground),
                                        contentDescription = null,
                                        modifier = Modifier.size(100.dp)
                                    )
                                }
                                Text(
                                    text = "KonTak",
                                    fontSize = 32.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = Color.White
                                )
                                Text(
                                    text = "Rezervasyon yönetimi, kolaylaştı.",
                                    fontSize = 14.sp,
                                    color = Color.White.copy(alpha = 0.7f)
                                )
                            }
                        }
                    } else {
                        when (val screen = currentScreen) {
                            is Screen.Onboarding -> {
                                OnboardingScreen(onFinished = { viewModel.completeOnboarding() })
                            }
                            is Screen.Login -> {
                                LoginScreen(viewModel = viewModel)
                            }
                            is Screen.BusinessProfile -> {
                                BusinessProfileScreen(viewModel = viewModel)
                            }
                            is Screen.Home -> {
                                HomeScreen(viewModel = viewModel)
                            }
                            is Screen.OdaEkle -> {
                                OdaEkleScreen(viewModel = viewModel, editOda = screen.editOda)
                            }
                            is Screen.RezervasyonEkle -> {
                                RezervasyonEkleScreen(viewModel = viewModel, editRezervasyon = screen.editRezervasyon)
                            }
                            is Screen.ProfilDuzenle -> {
                                ProfilDuzenleScreen(viewModel = viewModel)
                            }
                            is Screen.KayitFormu -> {
                                KayitFormuScreen(viewModel = viewModel, rezervasyon = screen.rezervasyon, existingKayit = screen.existingKayit)
                            }
                        }
                    }
                }
            }
        }
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }

    private fun showNotifRationaleDialog() {
        AlertDialog.Builder(this)
            .setTitle("Bildirim İzni")
            .setMessage("Günlük giriş/çıkış hatırlatmaları için bildirim iznine ihtiyaç var.")
            .setPositiveButton("İzin Ver") { _, _ ->
                notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
            .setNegativeButton("Vazgeç", null)
            .show()
    }

    private fun showNotifSettingsDialog() {
        AlertDialog.Builder(this)
            .setTitle("Bildirim İzni Gerekli")
            .setMessage("Bildirimleri etkinleştirmek için Ayarlar > Uygulama İzinleri bölümüne gidin.")
            .setPositiveButton("Ayarları Aç") { _, _ ->
                startActivity(
                    Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                        data = Uri.fromParts("package", packageName, null)
                    }
                )
            }
            .setNegativeButton("Vazgeç", null)
            .show()
    }

    private fun scheduleDailyReminder() {
        val now = Calendar.getInstance()
        val target = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, 8)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
            if (!after(now)) add(Calendar.DAY_OF_MONTH, 1)
        }
        val initialDelayMs = target.timeInMillis - now.timeInMillis

        val workRequest = PeriodicWorkRequestBuilder<DailyReminderWorker>(1, TimeUnit.DAYS)
            .setInitialDelay(initialDelayMs, TimeUnit.MILLISECONDS)
            .build()

        WorkManager.getInstance(this).enqueueUniquePeriodicWork(
            "daily_booking_reminder",
            ExistingPeriodicWorkPolicy.KEEP,
            workRequest
        )
    }
}
