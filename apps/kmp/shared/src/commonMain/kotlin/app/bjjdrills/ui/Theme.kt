package app.bjjdrills.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.bjjdrills.data.AccessTier
import app.bjjdrills.data.Belt
import app.bjjdrills.resources.Res
import app.bjjdrills.resources.lexend_bold
import app.bjjdrills.resources.lexend_extrabold
import app.bjjdrills.resources.lexend_medium
import app.bjjdrills.resources.lexend_regular
import app.bjjdrills.resources.lexend_semibold
import org.jetbrains.compose.resources.Font

/**
 * Open Mat: bright and friendly. Mat blue for anything you can act on, coral for progress and
 * the step you're on, gold for ELITE and early access. Names say what a colour is for.
 */
object Palette {
    /** The screen background. */
    val mat = Color(0xFFF3F7FC)
    val surface = Color(0xFFFFFFFF)
    val surfaceAlt = Color(0xFFE6EEF8)
    val text = Color(0xFF1B2433)
    val muted = Color(0xFF6B7689)
    val border = Color(0xFFE3EAF3)

    /** Mat blue: buttons, selection, links. */
    val accent = Color(0xFF1F6FEB)
    val accentSoft = Color(0xFFE3EEFF)

    /** Streaks, progress, the drill step you're on. */
    val coral = Color(0xFFFF5A36)
    val coralSoft = Color(0xFFFFE6DF)

    /** Errors, overdue, destructive actions. */
    val danger = Color(0xFFD83A14)

    /** ELITE and early access. [gold] is a fill (dark text on it); [goldInk] is gold for text. */
    val gold = Color(0xFFFFC83D)
    val goldInk = Color(0xFF8A5A00)
    val goldSoft = Color(0xFFFFF4D6)

    val success = Color(0xFF138A45)
    val successSoft = Color(0xFFE2F7EA)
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
    Belt.WHITE -> Color(0xFFFFFFFF)
    Belt.BLUE -> Color(0xFF2F6FDB)
    Belt.PURPLE -> Color(0xFF7B3FC4)
    Belt.BROWN -> Color(0xFF7A4B2A)
    Belt.BLACK -> Color(0xFF101014)
    Belt.CORAL -> Color(0xFFE2584C)
    Belt.RED -> Color(0xFFC0182B)
}

fun tierColor(tier: AccessTier): Color = if (tier == AccessTier.ELITE) Palette.gold else Palette.accent

/** Lexend, bundled with the app. */
@Composable
fun lexend(): FontFamily = FontFamily(
    Font(Res.font.lexend_regular, FontWeight.Normal),
    Font(Res.font.lexend_medium, FontWeight.Medium),
    Font(Res.font.lexend_semibold, FontWeight.SemiBold),
    Font(Res.font.lexend_bold, FontWeight.Bold),
    Font(Res.font.lexend_extrabold, FontWeight.ExtraBold),
)

@Composable
fun BjjTheme(content: @Composable () -> Unit) {
    val font = lexend()
    val base = Typography()
    fun TextStyle.lexend() = copy(fontFamily = font)
    MaterialTheme(
        colorScheme = lightColorScheme(
            primary = Palette.accent,
            onPrimary = Color.White,
            primaryContainer = Palette.accentSoft,
            onPrimaryContainer = Palette.accent,
            secondary = Palette.coral,
            onSecondary = Color.White,
            background = Palette.mat,
            onBackground = Palette.text,
            surface = Palette.surface,
            onSurface = Palette.text,
            surfaceVariant = Palette.surfaceAlt,
            onSurfaceVariant = Palette.muted,
            surfaceContainer = Palette.surface,
            surfaceContainerHigh = Palette.surface,
            outline = Palette.border,
            error = Palette.danger,
        ),
        typography = Typography(
            displayLarge = base.displayLarge.lexend(),
            displayMedium = base.displayMedium.lexend(),
            displaySmall = base.displaySmall.lexend(),
            headlineLarge = base.headlineLarge.lexend(),
            headlineMedium = TextStyle(fontFamily = font, fontSize = 28.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = (-0.5).sp, color = Palette.text),
            headlineSmall = base.headlineSmall.lexend(),
            titleLarge = TextStyle(fontFamily = font, fontSize = 20.sp, fontWeight = FontWeight.Bold, color = Palette.text),
            titleMedium = TextStyle(fontFamily = font, fontSize = 16.sp, fontWeight = FontWeight.Bold, color = Palette.text),
            titleSmall = base.titleSmall.lexend(),
            bodyLarge = TextStyle(fontFamily = font, fontSize = 16.sp, color = Palette.text, lineHeight = 23.sp),
            bodyMedium = TextStyle(fontFamily = font, fontSize = 14.sp, color = Palette.text, lineHeight = 20.sp),
            bodySmall = base.bodySmall.lexend(),
            labelLarge = base.labelLarge.lexend(),
            labelMedium = base.labelMedium.lexend(),
            labelSmall = TextStyle(fontFamily = font, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = Palette.text),
        ),
        content = content,
    )
}
