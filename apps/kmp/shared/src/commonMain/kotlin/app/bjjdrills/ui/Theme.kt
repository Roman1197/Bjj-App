package app.bjjdrills.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.bjjdrills.data.AccessTier
import app.bjjdrills.data.Belt

/** One place for colors, carried over from the first app so the look stays the same. */
object Palette {
    val mat = Color(0xFF0B0B0F)
    val surface = Color(0xFF15151C)
    val surfaceAlt = Color(0xFF1E1E28)
    val text = Color(0xFFF4F4F6)
    val muted = Color(0xFF9A9AA8)
    val border = Color(0xFF2A2A36)
    val accent = Color(0xFFD7263D) // mat red
    val gold = Color(0xFFE0B44A) // early access / elite
    val success = Color(0xFF3FBF7F)
}

object Space {
    val xs = 4.dp
    val sm = 8.dp
    val md = 16.dp
    val lg = 24.dp
    val xl = 32.dp

    /** Apple asks for 44pt, Material for 48dp; nothing tappable goes under 48 here. */
    val tap = 48.dp
}

fun beltColor(belt: Belt): Color = when (belt) {
    Belt.WHITE -> Color(0xFFF4F4F6)
    Belt.BLUE -> Color(0xFF2F6FDB)
    Belt.PURPLE -> Color(0xFF7B3FC4)
    Belt.BROWN -> Color(0xFF7A4B2A)
    Belt.BLACK -> Color(0xFF101014)
    Belt.CORAL -> Color(0xFFE2584C)
    Belt.RED -> Color(0xFFC0182B)
}

fun tierColor(tier: AccessTier): Color = if (tier == AccessTier.ELITE) Palette.gold else Palette.accent

@Composable
fun BjjTheme(content: @Composable () -> Unit) {
    val base = Typography()
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = Palette.accent,
            onPrimary = Color.White,
            secondary = Palette.gold,
            onSecondary = Palette.mat,
            background = Palette.mat,
            onBackground = Palette.text,
            surface = Palette.surface,
            onSurface = Palette.text,
            surfaceVariant = Palette.surfaceAlt,
            onSurfaceVariant = Palette.muted,
            outline = Palette.border,
            error = Palette.accent,
        ),
        typography = base.copy(
            headlineMedium = TextStyle(fontSize = 28.sp, fontWeight = FontWeight.ExtraBold, color = Palette.text),
            titleLarge = TextStyle(fontSize = 20.sp, fontWeight = FontWeight.Bold, color = Palette.text),
            titleMedium = TextStyle(fontSize = 16.sp, fontWeight = FontWeight.Bold, color = Palette.text),
            bodyLarge = TextStyle(fontSize = 16.sp, color = Palette.text, lineHeight = 22.sp),
            bodyMedium = TextStyle(fontSize = 14.sp, color = Palette.text, lineHeight = 20.sp),
            labelSmall = TextStyle(fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 0.6.sp, color = Palette.muted),
        ),
        content = content,
    )
}
