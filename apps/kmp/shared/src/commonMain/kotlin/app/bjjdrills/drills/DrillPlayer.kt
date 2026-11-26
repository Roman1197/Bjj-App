package app.bjjdrills.drills

import app.bjjdrills.i18n.localized
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.platform.LocalLayoutDirection
import app.bjjdrills.i18n.S
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.bjjdrills.ui.Muted
import app.bjjdrills.ui.Palette
import app.bjjdrills.ui.PrimaryButton
import app.bjjdrills.ui.SecondaryButton
import app.bjjdrills.ui.Space
import kotlinx.coroutines.delay
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin

/** You in a blue gi, your partner in white: the same colours as the preview tool. */
private class Look(val gi: Color, val edge: Color, val far: Color, val skin: Color)

private val YOU = Look(Color(0xFF1F6FEB), Color(0xFF0B3C8C), Color(0xFF4A8CF0), Color(0xFFEDB892))
private val PARTNER = Look(Color(0xFFFFFFFF), Color(0xFF8D97A8), Color(0xFFD3D9E3), Color(0xFFC9926E))
private val BACKGROUND = Color(0xFFFFFFFF)
private val MAT = Color(0xFFDCEBFF)
private val MAT_LINE = Color(0xFFB5D3FA)
private val BELT = Color(0xFF222222)
private val ARROW = Color(0xFFFF5A36)

private const val MOVE_MS = 700
private const val HOLD_MS = 1600

/** Autoplay goes round this many times and then stops, so it never runs unwatched forever. */
private const val LOOPS = 2

private fun DrawScope.bones(points: List<Pt>, color: Color, width: Float) {
    val path = Path().apply {
        moveTo(points[0].x, points[0].y)
        for (p in points.drop(1)) lineTo(p.x, p.y)
    }
    drawPath(path, color, style = Stroke(width = width, cap = StrokeCap.Round, join = StrokeJoin.Round))
}

private fun DrawScope.figurePart(figure: Figure, look: Look, part: Int) {
    val j = figure.joints()
    when (part) {
        0 -> { // the far side, half hidden behind the body
            bones(j.legF, look.edge, 8.5f); bones(j.legF, look.far, 6.5f)
            bones(j.armF, look.edge, 7f); bones(j.armF, look.far, 5f)
        }
        1 -> {
            bones(listOf(j.hip, j.neck), look.edge, 13f)
            bones(listOf(j.hip, j.neck), look.gi, 11f)
            drawCircle(look.edge, Bones.HEAD + 1f, Offset(j.head.x, j.head.y))
            drawCircle(look.skin, Bones.HEAD, Offset(j.head.x, j.head.y))
            drawCircle(BELT, 5f, Offset(j.hip.x, j.hip.y))
        }
        2 -> { bones(j.legN, look.edge, 9f); bones(j.legN, look.gi, 7f) }
        3 -> { bones(j.armN, look.edge, 7.5f); bones(j.armN, look.gi, 5.5f) }
    }
}

private fun DrawScope.arrow(a: Arrow) {
    val from = Offset(a.from.x, a.from.y)
    val to = Offset(a.to.x, a.to.y)
    drawLine(ARROW, from, to, strokeWidth = 2.5f, cap = StrokeCap.Round)
    val angle = atan2(to.y - from.y, to.x - from.x)
    val size = 6f
    val head = Path().apply {
        moveTo(to.x + cos(angle) * 2f, to.y + sin(angle) * 2f)
        lineTo(to.x - cos(angle - 0.5f) * size, to.y - sin(angle - 0.5f) * size)
        lineTo(to.x - cos(angle + 0.5f) * size, to.y - sin(angle + 0.5f) * size)
        close()
    }
    drawPath(head, ARROW)
}

/**
 * One moment of a drill, fitted to the canvas. Back to front: both far sides, both bodies, then
 * the near legs and arms, so a leg wrapped round a partner shows in front of them.
 */
internal fun DrawScope.drawPose(pose: Pose, arrows: List<Arrow>, frame: Frame) {
    val k = size.width / frame.width
    scale(k, k, pivot = Offset.Zero) {
        translate(-frame.x, -frame.y) {
            drawRect(BACKGROUND, Offset(frame.x, frame.y), Size(frame.width, frame.height))
            drawRect(MAT, Offset(frame.x, Bones.MAT), Size(frame.width, frame.y + frame.height - Bones.MAT))
            drawLine(MAT_LINE, Offset(frame.x, Bones.MAT), Offset(frame.x + frame.width, Bones.MAT), strokeWidth = 1f)
            val (back, front) = if (pose.front == 'b') (pose.a to YOU) to (pose.b to PARTNER) else (pose.b to PARTNER) to (pose.a to YOU)
            for (part in 0..1) {
                figurePart(back.first, back.second, part)
                figurePart(front.first, front.second, part)
            }
            figurePart(back.first, back.second, 2); figurePart(back.first, back.second, 3)
            figurePart(front.first, front.second, 2); figurePart(front.first, front.second, 3)
            arrows.forEach { arrow(it) }
        }
    }
}

/**
 * The drill, animated: it moves from step to step on its own, with the step's caption under it.
 * Below, a still picture of every step; tapping one goes to it.
 */
@Composable
fun DrillPlayer(drill: Drill, modifier: Modifier = Modifier) {
    val steps = drill.steps
    var from by remember(drill.id) { mutableIntStateOf(0) }
    var current by remember(drill.id) { mutableIntStateOf(0) }
    var playing by remember(drill.id) { mutableStateOf(steps.size > 1) }
    var played by remember(drill.id) { mutableIntStateOf(0) }
    val progress = remember(drill.id) { Animatable(1f) }

    fun goTo(step: Int) {
        from = current
        current = step
    }

    LaunchedEffect(drill.id, current, playing) {
        if (from != current) {
            progress.snapTo(0f)
            progress.animateTo(1f, tween(MOVE_MS, easing = FastOutSlowInEasing))
            from = current
        }
        if (playing && steps.size > 1) {
            delay(HOLD_MS.toLong())
            if (current == steps.lastIndex) {
                played++
                if (played >= LOOPS) {
                    playing = false
                    return@LaunchedEffect
                }
            }
            goTo((current + 1) % steps.size)
        }
    }

    val step = steps[current]
    Column(modifier, verticalArrangement = Arrangement.spacedBy(Space.sm)) {
        Canvas(
            Modifier.fillMaxWidth().aspectRatio(drill.frame.width / drill.frame.height).clip(RoundedCornerShape(16.dp))
                .border(1.dp, Palette.border, RoundedCornerShape(16.dp))
                .semantics { contentDescription = "${drill.title.localized()}, ${S.stepOf(current + 1, steps.size)}: ${step.caption.localized()}" },
        ) {
            val t = progress.value
            val pose = if (from == current) step.pose else steps[from].pose.lerp(step.pose, t)
            drawPose(pose, if (t >= 1f || from == current) step.arrows else emptyList(), drill.frame)
        }
        if (steps.size > 1) {
            Text(S.stepOf(current + 1, steps.size), color = Palette.coral, fontWeight = FontWeight.Bold, fontSize = 13.sp)
        }
        Text(step.caption.localized(), fontSize = 16.sp)
        if (steps.size > 1) {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.sm), verticalAlignment = Alignment.CenterVertically) {
                // The row mirrors in a right-to-left language; the arrows turn with it.
                val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
                SecondaryButton(if (rtl) "▶" else "◀", { goTo((current - 1 + steps.size) % steps.size) }, Modifier.weight(1f))
                PrimaryButton(if (playing) S.pause else S.play, {
                    if (!playing) played = 0
                    playing = !playing
                }, Modifier.weight(1.4f))
                SecondaryButton(if (rtl) "◀" else "▶", { goTo((current + 1) % steps.size) }, Modifier.weight(1f))
            }
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                steps.forEachIndexed { i, s ->
                    StepPicture(drill, s, i, selected = i == current) {
                        playing = false
                        goTo(i)
                    }
                }
            }
        }
        Muted(S.youInBlue, size = 12)
    }
}

@Composable
private fun StepPicture(drill: Drill, step: DrillStep, index: Int, selected: Boolean, onClick: () -> Unit) {
    val shape = RoundedCornerShape(12.dp)
    Column(Modifier.width(112.dp).clickable(onClick = onClick), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            Modifier.fillMaxWidth().aspectRatio(drill.frame.width / drill.frame.height).clip(shape)
                .border(2.dp, if (selected) Palette.coral else Palette.border, shape),
        ) {
            Canvas(Modifier.fillMaxWidth().aspectRatio(drill.frame.width / drill.frame.height)) {
                drawPose(step.pose, step.arrows, drill.frame)
            }
        }
        Text(
            "${index + 1}",
            color = if (selected) Palette.coral else Palette.muted,
            fontWeight = FontWeight.Bold, fontSize = 12.sp,
            modifier = Modifier.padding(top = Space.xs),
        )
    }
}
