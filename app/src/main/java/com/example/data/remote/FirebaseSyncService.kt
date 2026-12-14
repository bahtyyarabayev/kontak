package com.example.data.remote

import com.example.data.model.AirbnbDolu
import com.example.data.model.KayitModel
import com.example.data.model.OdaModel
import com.example.data.model.PlanPricing
import com.example.data.model.RezervasyonModel
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import com.google.firebase.firestore.SetOptions
import com.google.firebase.storage.FirebaseStorage
import kotlinx.coroutines.tasks.await
import java.io.File

class FirebaseSyncService {
    private val db = FirebaseFirestore.getInstance()
    private val storage = FirebaseStorage.getInstance()

    private fun userDoc(uid: String) = db.collection("users").document(uid)
    private fun odalarCol(uid: String) = userDoc(uid).collection("odalar")
    private fun rezCol(uid: String) = userDoc(uid).collection("rezervasyonlar")
    private fun kayitlarCol(uid: String) = userDoc(uid).collection("kayitlar")

    /**
     * Rezervasyon / kayıt formu / oda silinirken önce birebir kopyası users/{uid}/silinenler/{tur}_{id}
     * dokümanına yazılır, silme aynı batch'te yapılır. Firestore kuralı kopyasız silmeyi reddeder;
     * silinenleri sadece admin görür. Web'deki lib/silme.ts ile aynı.
     */
    private suspend fun kopyalayarakSil(uid: String, koleksiyon: String, tur: String, id: String) {
        val ref = userDoc(uid).collection(koleksiyon).document(id)
        val veri = ref.get().await().data ?: return
        db.batch()
            .set(userDoc(uid).collection("silinenler").document("${tur}_$id"), mapOf(
                "tur" to tur,
                "orijinalId" to id,
                "silinmeZamaniMs" to System.currentTimeMillis(),
                "veri" to veri
            ))
            .delete(ref)
            .commit().await()
    }

    /** config/pricing herkese açık okunabilir bir doküman — web panelindeki "Fiyat Yönetimi"
     *  ile aynı kaynak. Doküman henüz yoksa/erişilemezse callback hiç çağrılmaz, çağıran taraf
     *  kendi varsayılan fiyatlarını korur. */
    fun listenPricing(onUpdate: (Map<String, PlanPricing>) -> Unit): ListenerRegistration =
        db.collection("config").document("pricing").addSnapshotListener { snap, _ ->
            val data = snap?.data ?: return@addSnapshotListener
            val result = mutableMapOf<String, PlanPricing>()
            for ((id, raw) in data) {
                val m = raw as? Map<*, *> ?: continue
                result[id] = PlanPricing(
                    monthly = (m["monthly"] as? Long)?.toInt() ?: (m["monthly"] as? Int) ?: 0,
                    yearly = (m["yearly"] as? Long)?.toInt() ?: (m["yearly"] as? Int) ?: 0,
                    badge = m["badge"] as? String ?: ""
                )
            }
            onUpdate(result)
        }

    suspend fun saveProfile(uid: String, isim: String, email: String) {
        userDoc(uid).set(mapOf("isim" to isim, "email" to email), SetOptions.merge()).await()
    }

    suspend fun saveBizDetails(uid: String, bizName: String, bizPhone: String, bizAddress: String, bizWhatsapp: String = "") {
        userDoc(uid).set(mapOf(
            "bizName" to bizName,
            "bizPhone" to bizPhone,
            "bizAddress" to bizAddress,
            "bizWhatsapp" to bizWhatsapp
        ), SetOptions.merge()).await()
    }

    suspend fun saveKonaklamaKurallari(uid: String, kurallar: List<String>) {
        userDoc(uid).set(mapOf("konaklamaKurallari" to kurallar), SetOptions.merge()).await()
    }

    suspend fun savePlan(uid: String, plan: String, isOnTrial: Boolean = false, trialStartMs: Long = 0L, planEndMs: Long = 0L) {
        val data = mutableMapOf<String, Any>("plan" to plan, "isOnTrial" to isOnTrial)
        if (isOnTrial && trialStartMs > 0L) {
            data["trialStartMs"] = trialStartMs
            data["trialUsed"] = true
        }
        if (planEndMs > 0L) data["planEndMs"] = planEndMs
        userDoc(uid).set(data, SetOptions.merge()).await()
    }

    suspend fun fetchPlanData(uid: String): Map<String, Any>? {
        repeat(3) { attempt ->
            try {
                return userDoc(uid).get().await().data
            } catch (_: Exception) {
                if (attempt < 2) kotlinx.coroutines.delay(400L * (attempt + 1))
            }
        }
        return null
    }

    fun listenPlanData(uid: String, onUpdate: (Map<String, Any>) -> Unit): ListenerRegistration =
        userDoc(uid).addSnapshotListener { snap, _ ->
            val data = snap?.data ?: return@addSnapshotListener
            onUpdate(data)
        }

    // merge: modelde olmayan alanlar (ör. web'in yazdığı airbnbDolular) oda düzenlenince silinmesin
    suspend fun upsertOda(uid: String, oda: OdaModel) {
        odalarCol(uid).document(oda.id).set(oda.toMap(), SetOptions.merge()).await()
    }

    suspend fun updateOdaAirbnbDolular(uid: String, odaId: String, dolular: List<Map<String, Any>>) {
        odalarCol(uid).document(odaId).update(mapOf(
            "airbnbDolular" to dolular,
            "airbnbSonSenkronMs" to System.currentTimeMillis()
        )).await()
    }

    suspend fun removeOda(uid: String, odaId: String) {
        kopyalayarakSil(uid, "odalar", "oda", odaId)
    }

    suspend fun upsertRezervasyon(uid: String, rez: RezervasyonModel) {
        rezCol(uid).document(rez.id).set(rez.toMap()).await()
    }

    suspend fun removeRezervasyon(uid: String, rezId: String) {
        kopyalayarakSil(uid, "rezervasyonlar", "rezervasyon", rezId)
    }

    suspend fun uploadKayitPdf(uid: String, kayitId: String, pdfFile: File): String {
        val ref = storage.reference.child("kayitlar/$uid/$kayitId.pdf")
        ref.putFile(android.net.Uri.fromFile(pdfFile)).await()
        return ref.downloadUrl.await().toString()
    }

    suspend fun saveKayit(uid: String, kayit: KayitModel) {
        kayitlarCol(uid).document(kayit.id).set(mapOf(
            "rezervasyonId" to kayit.rezervasyonId,
            "musteriAdSoyad" to kayit.musteriAdSoyad,
            "odaIsim" to kayit.odaIsim,
            "girisTarihiMs" to kayit.girisTarihiMs,
            "cikisTarihiMs" to kayit.cikisTarihiMs,
            "telefonNo" to kayit.telefonNo,
            "email" to kayit.email,
            "olusturmaZamaniMs" to kayit.olusturmaZamaniMs,
            "userId" to kayit.userId,
            "pdfUrl" to kayit.pdfUrl,
            "beraberindekiler" to kayit.beraberindekiler,
            "signatureBase64" to kayit.signatureBase64
        )).await()
    }

    suspend fun deleteKayit(uid: String, kayitId: String) {
        kopyalayarakSil(uid, "kayitlar", "kayit", kayitId)
    }

    fun listenKayitlar(uid: String, onUpdate: (List<KayitModel>) -> Unit): ListenerRegistration =
        kayitlarCol(uid).addSnapshotListener { snap, _ ->
            onUpdate(snap?.documents?.mapNotNull { doc ->
                val d = doc.data ?: return@mapNotNull null
                KayitModel(
                    id = doc.id,
                    rezervasyonId = d["rezervasyonId"] as? String ?: "",
                    musteriAdSoyad = d["musteriAdSoyad"] as? String ?: "",
                    odaIsim = d["odaIsim"] as? String ?: "",
                    girisTarihiMs = d["girisTarihiMs"] as? Long ?: 0L,
                    cikisTarihiMs = d["cikisTarihiMs"] as? Long ?: 0L,
                    telefonNo = d["telefonNo"] as? String ?: "",
                    email = d["email"] as? String ?: "",
                    olusturmaZamaniMs = d["olusturmaZamaniMs"] as? Long ?: 0L,
                    userId = d["userId"] as? String ?: uid,
                    pdfUrl = d["pdfUrl"] as? String ?: "",
                    beraberindekiler = (d["beraberindekiler"] as? List<*>)?.mapNotNull { item ->
                        val m = item as? Map<*, *> ?: return@mapNotNull null
                        mapOf("ad" to (m["ad"] as? String ?: ""), "tc" to (m["tc"] as? String ?: ""))
                    } ?: emptyList(),
                    signatureBase64 = d["signatureBase64"] as? String ?: ""
                )
            }?.sortedByDescending { it.olusturmaZamaniMs } ?: emptyList())
        }

    fun listenOdalar(
        uid: String,
        onAirbnb: (Map<String, List<AirbnbDolu>>) -> Unit,
        onUpdate: (List<OdaModel>) -> Unit
    ): ListenerRegistration =
        odalarCol(uid).addSnapshotListener { snap, _ ->
            onAirbnb(snap?.documents?.associate { doc ->
                doc.id to ((doc.get("airbnbDolular") as? List<*>)?.mapNotNull { item ->
                    val m = item as? Map<*, *> ?: return@mapNotNull null
                    val bas = (m["baslangicMs"] as? Number)?.toLong() ?: return@mapNotNull null
                    val bit = (m["bitisMs"] as? Number)?.toLong() ?: return@mapNotNull null
                    AirbnbDolu(m["uid"] as? String ?: "", bas, bit)
                } ?: emptyList())
            } ?: emptyMap())
            onUpdate(snap?.documents?.mapNotNull { doc ->
                val d = doc.data ?: return@mapNotNull null
                OdaModel(
                    id = doc.id,
                    isim = d["isim"] as? String ?: return@mapNotNull null,
                    tur = d["tur"] as? String ?: "",
                    kisiSayisi = (d["kisiSayisi"] as? Long)?.toInt() ?: 0,
                    yatakSayisi = (d["yatakSayisi"] as? Long)?.toInt() ?: 0,
                    userId = d["userId"] as? String ?: uid,
                    order = d["order"] as? Long ?: Long.MAX_VALUE,
                    airbnbUrl = d["airbnbUrl"] as? String ?: "",
                    aktif = d["aktif"] as? Boolean ?: true,
                    kapaliBaslangicMs = (d["kapaliBaslangicMs"] as? Number)?.toLong() ?: 0L,
                    kapaliBitisMs = (d["kapaliBitisMs"] as? Number)?.toLong() ?: 0L,
                    kapaliNeden = d["kapaliNeden"] as? String ?: ""
                )
            } ?: emptyList())
        }

    suspend fun reorderOdalar(uid: String, orderedList: List<OdaModel>) {
        val batch = db.batch()
        orderedList.forEachIndexed { index, oda ->
            batch.update(odalarCol(uid).document(oda.id), "order", index.toLong())
        }
        batch.commit().await()
    }

    fun listenRezervasyonlar(uid: String, onUpdate: (List<RezervasyonModel>) -> Unit): ListenerRegistration =
        rezCol(uid).addSnapshotListener { snap, _ ->
            onUpdate(snap?.documents?.mapNotNull { doc ->
                val d = doc.data ?: return@mapNotNull null
                RezervasyonModel(
                    id = doc.id,
                    odaId = d["odaId"] as? String ?: return@mapNotNull null,
                    girisTarihiMs = d["girisTarihiMs"] as? Long ?: 0L,
                    cikisTarihiMs = d["cikisTarihiMs"] as? Long ?: 0L,
                    yetiskinSayisi = (d["yetiskinSayisi"] as? Long)?.toInt() ?: 0,
                    cocukSayisi = (d["cocukSayisi"] as? Long)?.toInt() ?: 0,
                    durum = d["durum"] as? String ?: "",
                    musteriAdi = d["musteriAdi"] as? String ?: "",
                    musteriSoyadi = d["musteriSoyadi"] as? String ?: "",
                    telefonNo = d["telefonNo"] as? String ?: "",
                    email = d["email"] as? String ?: "",
                    tcKimlikNo = d["tcKimlikNo"] as? String ?: "",
                    toplamUcret = (d["toplamUcret"] as? Double)
                        ?: (d["toplamUcret"] as? Long)?.toDouble() ?: 0.0,
                    kaporaTutari = (d["kaporaTutari"] as? Double)
                        ?: (d["kaporaTutari"] as? Long)?.toDouble() ?: 0.0,
                    gunlukUcret = (d["gunlukUcret"] as? Double)
                        ?: (d["gunlukUcret"] as? Long)?.toDouble() ?: 0.0,
                    userId = d["userId"] as? String ?: uid,
                    onKayitSuresiMs = d["onKayitSuresiMs"] as? Long ?: 0L,
                    aracPlakasi = d["aracPlakasi"] as? String ?: "",
                    notlar = d["notlar"] as? String ?: ""
                )
            } ?: emptyList())
        }

    private fun OdaModel.toMap() = mapOf(
        "isim" to isim,
        "tur" to tur,
        "kisiSayisi" to kisiSayisi,
        "yatakSayisi" to yatakSayisi,
        "userId" to userId,
        "order" to order,
        "airbnbUrl" to airbnbUrl,
        "aktif" to aktif,
        "kapaliBaslangicMs" to kapaliBaslangicMs,
        "kapaliBitisMs" to kapaliBitisMs,
        "kapaliNeden" to kapaliNeden
    )

    /** Müşterinin adını/telefonunu tüm rezervasyonlarında ve kayıt formlarında tek seferde günceller. */
    suspend fun musteriBilgisiGuncelle(
        uid: String,
        rezIds: List<String>,
        kayitIds: List<String>,
        musteriAdi: String,
        musteriSoyadi: String,
        telefon: String
    ) {
        val islemler = rezIds.map { id ->
            rezCol(uid).document(id) to mapOf<String, Any>("musteriAdi" to musteriAdi, "musteriSoyadi" to musteriSoyadi, "telefonNo" to telefon)
        } + kayitIds.map { id ->
            kayitlarCol(uid).document(id) to mapOf<String, Any>("musteriAdSoyad" to "$musteriAdi $musteriSoyadi".trim(), "telefonNo" to telefon)
        }
        islemler.chunked(450).forEach { parca ->
            val batch = db.batch()
            parca.forEach { (ref, veri) -> batch.update(ref, veri) }
            batch.commit().await()
        }
    }

    /**
     * Hesap silme: önce geri alınamaz hesapSiliniyor işareti yazılır (Firestore kuralı ancak bundan
     * sonra kopyasız silmeye izin verir), sonra kayıt formu PDF'leri, tüm alt koleksiyonlar
     * (silinenler kopyaları dahil) ve en son kullanıcı dokümanı silinir. Firebase Auth hesabı
     * çağıran tarafta silinir.
     */
    suspend fun hesabinTumVerileriniSil(uid: String) {
        userDoc(uid).set(mapOf("hesapSiliniyor" to true), SetOptions.merge()).await()

        val pdfler = storage.reference.child("kayitlar/$uid").listAll().await()
        pdfler.items.forEach { it.delete().await() }

        for (koleksiyon in listOf("odalar", "rezervasyonlar", "kayitlar", "silinenler")) {
            val docs = userDoc(uid).collection(koleksiyon).get().await().documents
            docs.chunked(450).forEach { parca ->
                val batch = db.batch()
                parca.forEach { batch.delete(it.reference) }
                batch.commit().await()
            }
        }
        userDoc(uid).delete().await()
    }

    suspend fun setKullanilanRezervasyon(uid: String, sayi: Long) {
        userDoc(uid).set(mapOf("kullanilanRezervasyon" to sayi), SetOptions.merge()).await()
    }

    suspend fun updateOdaDurum(uid: String, odaId: String, aktif: Boolean, baslangicMs: Long, bitisMs: Long, neden: String) {
        odalarCol(uid).document(odaId).update(mapOf(
            "aktif" to aktif,
            "kapaliBaslangicMs" to baslangicMs,
            "kapaliBitisMs" to bitisMs,
            "kapaliNeden" to neden
        )).await()
    }

    suspend fun updateOdaAirbnbUrl(uid: String, odaId: String, url: String) {
        val veri = if (url.isBlank())
            mapOf("airbnbUrl" to "", "airbnbDolular" to emptyList<Any>(), "airbnbSonSenkronMs" to 0L)
        else mapOf("airbnbUrl" to url)
        odalarCol(uid).document(odaId).update(veri).await()
    }

    private fun RezervasyonModel.toMap() = mapOf(
        "odaId" to odaId,
        "girisTarihiMs" to girisTarihiMs,
        "cikisTarihiMs" to cikisTarihiMs,
        "yetiskinSayisi" to yetiskinSayisi,
        "cocukSayisi" to cocukSayisi,
        "durum" to durum,
        "musteriAdi" to musteriAdi,
        "musteriSoyadi" to musteriSoyadi,
        "telefonNo" to telefonNo,
        "email" to email,
        "tcKimlikNo" to tcKimlikNo,
        "toplamUcret" to toplamUcret,
        "kaporaTutari" to kaporaTutari,
        "gunlukUcret" to gunlukUcret,
        "userId" to userId,
        "onKayitSuresiMs" to onKayitSuresiMs,
        "aracPlakasi" to aracPlakasi,
        "notlar" to notlar
    )
}
