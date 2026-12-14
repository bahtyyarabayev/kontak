package com.example.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.OdaModel
import com.example.ui.localization.Localizer
import com.example.ui.viewmodel.BookingViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OdaEkleScreen(
    viewModel: BookingViewModel,
    editOda: OdaModel? = null,
    modifier: Modifier = Modifier
) {
    val appLanguage by viewModel.language.collectAsState()
    fun t(key: String) = Localizer.get(key, appLanguage)

    val isEditMode = editOda != null

    var isim by remember { mutableStateOf(editOda?.isim ?: "") }
    var tur by remember { mutableStateOf(editOda?.tur ?: "Oda") }
    var kisiSayisi by remember { mutableStateOf(editOda?.kisiSayisi ?: 2) }
    var yatakSayisi by remember { mutableStateOf(editOda?.yatakSayisi ?: 1) }

    val turSecenekleri = listOf("Oda", "Stüdyo", "Daire", "Çadır", "Karavan", "Bungalov", "Villa", "Dome")
    val kisiSecenekleri = listOf(1, 2, 3, 4, 5, 6, 7, 8)
    val yatakSecenekleri = listOf(1, 2, 3, 4, 5)

    var turExpanded by remember { mutableStateOf(false) }
    var kisiExpanded by remember { mutableStateOf(false) }
    var yatakExpanded by remember { mutableStateOf(false) }

    var isimError by remember { mutableStateOf(false) }

    Scaffold(
        modifier = modifier.fillMaxSize(),
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        text = if (isEditMode) t("oda_edit_title") else t("oda_add_title"),
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp
                    )
                },
                navigationIcon = {
                    IconButton(onClick = { viewModel.navigateBack() }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = null)
                    }
                },
                actions = {
                    if (isEditMode) {
                        IconButton(
                            onClick = {
                                viewModel.deleteOda(editOda!!)
                                viewModel.navigateBack()
                            },
                            modifier = Modifier.testTag("delete_oda_button")
                        ) {
                            Icon(Icons.Default.Delete, contentDescription = null, tint = MaterialTheme.colorScheme.error)
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.4f)
                )
            )
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            OutlinedTextField(
                value = isim,
                onValueChange = {
                    isim = it
                    isimError = false
                },
                label = { Text(t("oda_name_label")) },
                placeholder = { Text(t("oda_name_ph")) },
                isError = isimError,
                supportingText = {
                    if (isimError) Text(t("oda_name_error"))
                },
                singleLine = true,
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("oda_isim_input"),
                shape = RoundedCornerShape(12.dp)
            )

            ExposedDropdownMenuBox(
                expanded = turExpanded,
                onExpandedChange = { turExpanded = !turExpanded }
            ) {
                OutlinedTextField(
                    readOnly = true,
                    value = tur,
                    onValueChange = {},
                    label = { Text(t("oda_type_label")) },
                    trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = turExpanded) },
                    colors = ExposedDropdownMenuDefaults.outlinedTextFieldColors(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .menuAnchor()
                        .testTag("oda_tur_dropdown"),
                    shape = RoundedCornerShape(12.dp)
                )
                ExposedDropdownMenu(
                    expanded = turExpanded,
                    onDismissRequest = { turExpanded = false }
                ) {
                    turSecenekleri.forEach { sec ->
                        DropdownMenuItem(
                            text = { Text(sec) },
                            onClick = {
                                tur = sec
                                turExpanded = false
                            }
                        )
                    }
                }
            }

            ExposedDropdownMenuBox(
                expanded = kisiExpanded,
                onExpandedChange = { kisiExpanded = !kisiExpanded }
            ) {
                OutlinedTextField(
                    readOnly = true,
                    value = if (kisiSayisi == 8) t("oda_capacity_max") else "$kisiSayisi ${t("oda_capacity_suffix")}",
                    onValueChange = {},
                    label = { Text(t("oda_capacity_label")) },
                    trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = kisiExpanded) },
                    colors = ExposedDropdownMenuDefaults.outlinedTextFieldColors(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .menuAnchor()
                        .testTag("oda_kisi_dropdown"),
                    shape = RoundedCornerShape(12.dp)
                )
                ExposedDropdownMenu(
                    expanded = kisiExpanded,
                    onDismissRequest = { kisiExpanded = false }
                ) {
                    kisiSecenekleri.forEach { cap ->
                        DropdownMenuItem(
                            text = { Text(if (cap == 8) t("oda_capacity_max") else "$cap ${t("oda_capacity_suffix")}") },
                            onClick = {
                                kisiSayisi = cap
                                kisiExpanded = false
                            }
                        )
                    }
                }
            }

            ExposedDropdownMenuBox(
                expanded = yatakExpanded,
                onExpandedChange = { yatakExpanded = !yatakExpanded }
            ) {
                OutlinedTextField(
                    readOnly = true,
                    value = "$yatakSayisi ${t("oda_bed_suffix")}",
                    onValueChange = {},
                    label = { Text(t("oda_bed_label")) },
                    trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = yatakExpanded) },
                    colors = ExposedDropdownMenuDefaults.outlinedTextFieldColors(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .menuAnchor()
                        .testTag("oda_yatak_dropdown"),
                    shape = RoundedCornerShape(12.dp)
                )
                ExposedDropdownMenu(
                    expanded = yatakExpanded,
                    onDismissRequest = { yatakExpanded = false }
                ) {
                    yatakSecenekleri.forEach { b ->
                        DropdownMenuItem(
                            text = { Text("$b ${t("oda_bed_suffix")}") },
                            onClick = {
                                yatakSayisi = b
                                yatakExpanded = false
                            }
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.weight(1f))

            Button(
                onClick = {
                    if (isim.isBlank()) {
                        isimError = true
                    } else {
                        if (isEditMode) {
                            viewModel.updateOda(editOda!!.id, isim.trim(), tur, kisiSayisi, yatakSayisi)
                        } else {
                            viewModel.addOda(isim.trim(), tur, kisiSayisi, yatakSayisi)
                        }
                        viewModel.navigateBack()
                    }
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
                    .testTag("oda_kaydet_button"),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text(
                    text = if (isEditMode) t("oda_update_btn") else t("oda_save_btn"),
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                )
            }
        }
    }
}
