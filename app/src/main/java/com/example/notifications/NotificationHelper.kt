package com.example.notifications

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import androidx.core.app.NotificationCompat
import com.example.R

object NotificationHelper {
    const val CHANNEL_GIRIS = "giris_channel"
    const val CHANNEL_CIKIS = "cikis_channel"

    fun createChannels(context: Context) {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL_GIRIS, "Bugünkü Girişler", NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = "Bugün giriş yapacak misafirlerin bildirimleri"
            }
        )
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL_CIKIS, "Bugünkü Çıkışlar", NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = "Bugün çıkış yapacak misafirlerin bildirimleri"
            }
        )
    }

    fun sendGirisNotification(context: Context, names: List<String>) {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val title = "Bugün ${names.size} misafir giriş yapıyor"
        val text = names.joinToString("\n")
        val notification = NotificationCompat.Builder(context, CHANNEL_GIRIS)
            .setSmallIcon(R.drawable.ic_launcher_foreground)
            .setContentTitle(title)
            .setContentText(names.joinToString(", "))
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setAutoCancel(true)
            .build()
        nm.notify(1001, notification)
    }

    fun sendCikisNotification(context: Context, names: List<String>) {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val title = "Bugün ${names.size} misafir çıkış yapıyor"
        val text = names.joinToString("\n")
        val notification = NotificationCompat.Builder(context, CHANNEL_CIKIS)
            .setSmallIcon(R.drawable.ic_launcher_foreground)
            .setContentTitle(title)
            .setContentText(names.joinToString(", "))
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setAutoCancel(true)
            .build()
        nm.notify(1002, notification)
    }
}
