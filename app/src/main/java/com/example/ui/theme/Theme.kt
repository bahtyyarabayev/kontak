package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val HighDensityColorScheme = lightColorScheme(
    primary = PrimaryPurpleDeep,
    onPrimary = Color.White,
    primaryContainer = AccentPurpleLight,
    onPrimaryContainer = Color(0xFF21005D),
    secondary = TertiaryRose,
    onSecondary = Color.White,
    secondaryContainer = SoftToolbarBg,
    onSecondaryContainer = Color(0xFF1C1B1F),
    background = SoftWarmBg,
    onBackground = Color(0xFF1C1B1F),
    surface = SoftWarmBg,
    onSurface = Color(0xFF1C1B1F),
    surfaceVariant = SoftToolbarBg,
    onSurfaceVariant = Color(0xFF49454F),
    outline = Color(0xFFCAC4D0),
    outlineVariant = Color(0xFFCAC4D0).copy(alpha = 0.5f)
)

private val HighDensityDarkColorScheme = darkColorScheme(
    primary = AccentPurpleLight,
    onPrimary = Color(0xFF21005D),
    primaryContainer = PrimaryPurpleDeep,
    onPrimaryContainer = Color.White,
    secondary = WeekendPink,
    onSecondary = Color(0xFF21005D),
    background = Color(0xFF121212),
    surface = Color(0xFF121212),
    onBackground = Color.White,
    onSurface = Color.White
)

@Composable
fun MyApplicationTheme(
    darkTheme: Boolean = false, // Emphasize High Density aesthetics
    dynamicColor: Boolean = false, // Set false to ensure custom theme overrides always
    content: @Composable () -> Unit,
) {
    val colorScheme = if (darkTheme) HighDensityDarkColorScheme else HighDensityColorScheme

    MaterialTheme(
        colorScheme = colorScheme,
        typography = Typography,
        content = content
    )
}
