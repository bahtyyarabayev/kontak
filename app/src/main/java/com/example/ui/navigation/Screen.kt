package com.example.ui.navigation

import com.example.data.model.KayitModel
import com.example.data.model.OdaModel
import com.example.data.model.RezervasyonModel

sealed interface Screen {
    object Onboarding : Screen
    object Login : Screen
    object BusinessProfile : Screen
    object Home : Screen
    object ProfilDuzenle : Screen
    data class OdaEkle(val editOda: OdaModel? = null) : Screen
    data class RezervasyonEkle(val editRezervasyon: RezervasyonModel? = null) : Screen
    data class KayitFormu(val rezervasyon: RezervasyonModel, val existingKayit: KayitModel? = null) : Screen
}
