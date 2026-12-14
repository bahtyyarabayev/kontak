package com.example.notifications

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.tasks.await
import java.util.Calendar

class DailyReminderWorker(
    context: Context,
    params: WorkerParameters
) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        val prefs = applicationContext.getSharedPreferences("rezervasyon_prefs", android.content.Context.MODE_PRIVATE)
        if (!prefs.getBoolean("notif_enabled", true)) return Result.success()

        val uid = FirebaseAuth.getInstance().currentUser?.uid ?: return Result.success()

        val todayStart = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }.timeInMillis
        val todayEnd = todayStart + 24 * 60 * 60 * 1000L

        val rezCol = FirebaseFirestore.getInstance()
            .collection("users").document(uid).collection("rezervasyonlar")

        val girisSnap = rezCol
            .whereGreaterThanOrEqualTo("girisTarihiMs", todayStart)
            .whereLessThan("girisTarihiMs", todayEnd)
            .get().await()

        val cikisSnap = rezCol
            .whereGreaterThanOrEqualTo("cikisTarihiMs", todayStart)
            .whereLessThan("cikisTarihiMs", todayEnd)
            .get().await()

        val girisNames = girisSnap.documents.mapNotNull { doc ->
            val ad = doc.getString("musteriAdi") ?: return@mapNotNull null
            val soyad = doc.getString("musteriSoyadi") ?: ""
            "$ad $soyad".trim()
        }

        val cikisNames = cikisSnap.documents.mapNotNull { doc ->
            val ad = doc.getString("musteriAdi") ?: return@mapNotNull null
            val soyad = doc.getString("musteriSoyadi") ?: ""
            "$ad $soyad".trim()
        }

        if (girisNames.isNotEmpty()) {
            NotificationHelper.sendGirisNotification(applicationContext, girisNames)
        }
        if (cikisNames.isNotEmpty()) {
            NotificationHelper.sendCikisNotification(applicationContext, cikisNames)
        }

        return Result.success()
    }
}
