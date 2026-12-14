package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.localization.Localizer
import com.example.ui.navigation.Screen
import com.example.ui.viewmodel.BookingViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BusinessProfileScreen(viewModel: BookingViewModel, modifier: Modifier = Modifier) {
    var bizName by remember { mutableStateOf("") }
    var bizPhone by remember { mutableStateOf("") }
    var bizWhatsappNo by remember { mutableStateOf("") }
    var bizAddress by remember { mutableStateOf("") }

    var nameError by remember { mutableStateOf(false) }
    val appLanguage by viewModel.language.collectAsState()
    fun t(key: String) = Localizer.get(key, appLanguage)

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.2f),
                        MaterialTheme.colorScheme.surface
                    )
                )
            ),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(24.dp)
                .verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Screen Header Emblem
            Box(
                modifier = Modifier
                    .size(72.dp)
                    .clip(RoundedCornerShape(18.dp))
                    .background(MaterialTheme.colorScheme.primary)
                    .padding(12.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "⚙️",
                    fontSize = 32.sp
                )
            }

            Text(
                text = t("bizprof_title"),
                style = MaterialTheme.typography.headlineSmall.copy(
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onSurface
                )
            )

            Text(
                text = t("bizprof_subtitle"),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(bottom = 8.dp)
            )

            // Business/Hotel Name Input
            OutlinedTextField(
                value = bizName,
                onValueChange = {
                    bizName = it
                    nameError = false
                },
                label = { Text(t("bizprof_name_label")) },
                placeholder = { Text(t("bizprof_name_ph")) },
                leadingIcon = { Icon(Icons.Default.Home, contentDescription = "Business Name") },
                isError = nameError,
                supportingText = {
                    if (nameError) {
                        Text(t("bizprof_name_error"))
                    }
                },
                singleLine = true,
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Text,
                    imeAction = ImeAction.Next
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("biz_name_input"),
                shape = RoundedCornerShape(12.dp)
            )

            // Phone Input
            OutlinedTextField(
                value = bizPhone,
                onValueChange = { bizPhone = it },
                label = { Text(t("bizprof_phone_label")) },
                placeholder = { Text(t("bizprof_phone_ph")) },
                leadingIcon = { Icon(Icons.Default.Phone, contentDescription = "Phone") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Phone,
                    imeAction = ImeAction.Next
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("biz_phone_input"),
                shape = RoundedCornerShape(12.dp)
            )

            // WhatsApp Number Input
            OutlinedTextField(
                value = bizWhatsappNo,
                onValueChange = { bizWhatsappNo = it },
                label = { Text(t("bizprof_whatsapp_label")) },
                placeholder = { Text(t("bizprof_phone_ph")) },
                leadingIcon = { Text("💬", modifier = androidx.compose.ui.Modifier.padding(start = 4.dp)) },
                singleLine = true,
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Phone,
                    imeAction = ImeAction.Next
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("biz_whatsapp_input"),
                shape = RoundedCornerShape(12.dp)
            )

            // Address Input
            OutlinedTextField(
                value = bizAddress,
                onValueChange = { bizAddress = it },
                label = { Text(t("bizprof_address_label")) },
                placeholder = { Text(t("bizprof_address_ph")) },
                leadingIcon = { Icon(Icons.Default.LocationOn, contentDescription = "Address") },
                minLines = 2,
                maxLines = 4,
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Text,
                    imeAction = ImeAction.Done
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("biz_address_input"),
                shape = RoundedCornerShape(12.dp)
            )

            Spacer(modifier = Modifier.height(12.dp))

            // Save and Continue button
            Button(
                onClick = {
                    if (bizName.trim().isEmpty()) {
                        nameError = true
                    } else {
                        viewModel.updateBusinessDetails(
                            name = bizName.trim(),
                            phone = bizPhone.trim(),
                            address = bizAddress.trim(),
                            whatsappNo = bizWhatsappNo.trim()
                        )
                        viewModel.navigateTo(Screen.Home)
                    }
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
                    .testTag("biz_save_button"),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text(
                    text = t("bizprof_save_btn"),
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold)
                )
            }
        }
    }
}
