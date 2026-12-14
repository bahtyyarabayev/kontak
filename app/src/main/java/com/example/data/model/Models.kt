package com.example.data.model

import androidx.room.Entity
import androidx.room.PrimaryKey

data class KayitModel(
    val id: String,
    val rezervasyonId: String,
    val musteriAdSoyad: String,
    val odaIsim: String,
    val girisTarihiMs: Long,
    val cikisTarihiMs: Long,
    val telefonNo: String,
    val email: String,
    val olusturmaZamaniMs: Long,
    val userId: String,
    val pdfUrl: String = "",
    val beraberindekiler: List<Map<String, String>> = emptyList(),
    val signatureBase64: String = ""
)

@Entity(tableName = "users")
data class User(
    @PrimaryKey val id: String, // Firebase UID
    val isim: String,
    val email: String = ""
)

@Entity(tableName = "odalar")
data class OdaModel(
    @PrimaryKey val id: String,
    val isim: String,
    val tur: String,        // Daire, Oda, Stüdyo, Karavan, Villa, Apart
    val kisiSayisi: Int,
    val yatakSayisi: Int,
    val userId: String,     // Owner user ID
    @androidx.room.ColumnInfo(defaultValue = "0")
    val order: Long = 0L,
    @androidx.room.ColumnInfo(defaultValue = "")
    val airbnbUrl: String = "",
    // false = süresiz kapalı (pasif). Kapalı dönem: başlangıç ve bitiş günü dahil; 0 = dönem yok.
    @androidx.room.ColumnInfo(defaultValue = "1")
    val aktif: Boolean = true,
    @androidx.room.ColumnInfo(defaultValue = "0")
    val kapaliBaslangicMs: Long = 0L,
    @androidx.room.ColumnInfo(defaultValue = "0")
    val kapaliBitisMs: Long = 0L,
    @androidx.room.ColumnInfo(defaultValue = "")
    val kapaliNeden: String = ""
)

/** Airbnb takviminden senkronlanan dolu dönem (Firestore odalar/{id}.airbnbDolular); çıkış günü hariç. */
data class AirbnbDolu(val uid: String, val baslangicMs: Long, val bitisMs: Long)

fun List<AirbnbDolu>.geceyiKapsayan(gunMs: Long): AirbnbDolu? {
    val g = gunBasiMs(gunMs)
    return firstOrNull { gunBasiMs(it.baslangicMs) <= g && g < gunBasiMs(it.bitisMs) }
}

fun List<AirbnbDolu>.cakisan(girisMs: Long, cikisMs: Long): AirbnbDolu? {
    val g = gunBasiMs(girisMs); val c = gunBasiMs(cikisMs)
    return firstOrNull { g < gunBasiMs(it.bitisMs) && c > gunBasiMs(it.baslangicMs) }
}

private fun gunBasiMs(ms: Long): Long {
    val cal = java.util.Calendar.getInstance()
    cal.timeInMillis = ms
    cal.set(java.util.Calendar.HOUR_OF_DAY, 0)
    cal.set(java.util.Calendar.MINUTE, 0)
    cal.set(java.util.Calendar.SECOND, 0)
    cal.set(java.util.Calendar.MILLISECOND, 0)
    return cal.timeInMillis
}

fun OdaModel.kapaliDonemVar(): Boolean = kapaliBaslangicMs > 0L && kapaliBitisMs > 0L

fun OdaModel.kapaliMi(gunMs: Long): Boolean {
    if (!aktif) return true
    if (!kapaliDonemVar()) return false
    val g = gunBasiMs(gunMs)
    return g >= gunBasiMs(kapaliBaslangicMs) && g <= gunBasiMs(kapaliBitisMs)
}

/** Konaklama geceleri [giriş, çıkış) kapalı dönemle kesişiyor mu. */
fun OdaModel.kapaliDonemleCakisiyor(girisMs: Long, cikisMs: Long): Boolean {
    if (!kapaliDonemVar()) return false
    return gunBasiMs(girisMs) <= gunBasiMs(kapaliBitisMs) && gunBasiMs(cikisMs) > gunBasiMs(kapaliBaslangicMs)
}

/** Bugün veya ileride bitecek bir kapalı dönem var mı (geçmişte kalmış dönemler etiket olarak gösterilmez). */
fun OdaModel.gelecekKapaliDonemVar(): Boolean =
    kapaliDonemVar() && gunBasiMs(kapaliBitisMs) >= gunBasiMs(System.currentTimeMillis())

@Entity(tableName = "rezervasyonlar")
data class RezervasyonModel(
    @PrimaryKey val id: String,
    val odaId: String,
    val girisTarihiMs: Long,
    val cikisTarihiMs: Long,
    val yetiskinSayisi: Int,
    val cocukSayisi: Int,
    val durum: String,       // Ödeme Yapıldı, Kapora Alındı, Beklemede
    val musteriAdi: String,
    val musteriSoyadi: String,
    val telefonNo: String,
    val email: String,
    val tcKimlikNo: String,
    val toplamUcret: Double,
    val kaporaTutari: Double,
    @androidx.room.ColumnInfo(defaultValue = "0")
    val gunlukUcret: Double = 0.0,
    val userId: String,     // Owner user ID (for ease of security querying)
    val onKayitSuresiMs: Long = 0L,  // Epoch ms when "Beklemede" was set; 0 = not a pre-booking
    @androidx.room.ColumnInfo(defaultValue = "")
    val aracPlakasi: String = "",
    @androidx.room.ColumnInfo(defaultValue = "")
    val notlar: String = ""
)

data class PlanPricing(
    val monthly: Int,
    val yearly: Int,
    val badge: String = ""
)
