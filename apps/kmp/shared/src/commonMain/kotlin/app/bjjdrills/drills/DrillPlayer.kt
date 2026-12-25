package app.bjjdrills.drills

import app.bjjdrills.i18n.localized
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.platform.LocalLayoutDirection
import app.bjjdrills.i18n.S
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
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

private const val HOLD_MS = 1600

/** One slow breath, so a held step still looks alive. */
private const val BREATH_MS = 3400

/** Autoplay goes round this many times and then stops, so it never runs unwatched forever. */
private const val LOOPS = 2

private val colours = HashMap<String, Color>()

/** #RRGGBB or #RRGGBBAA, as figure.mjs writes them. */
private fun colour(hex: String): Color = colours.getOrPut(hex) {
    val v = hex.removePrefix("#")
    fun byte(i: Int) = v.substring(i, i + 2).toInt(16)
    Color(byte(0), byte(2), byte(4), if (v.length >= 8) byte(6) else 0xFF)
}

private fun DrawScope.shape(s: Shape) {
    val path = Path().apply {
        moveTo(s.pts[0].x, s.pts[0].y)
        for (i in 1 until s.pts.size) lineTo(s.pts[i].x, s.pts[i].y)
        if (!s.open) close()
    }
    s.fill?.let { drawPath(path, colour(it)) }
    s.edge?.let { drawPath(path, colour(it), style = Stroke(width = s.width, cap = StrokeCap.Round, join = StrokeJoin.Round)) }
}

private fun DrawScope.arrow(a: Arrow) {
    val from = Offset(a.from.x, a.from.y)
    val to = Offset(a.to.x, a.to.y)
    val red = colour(Scene.ARROW)
    drawLine(red, from, to, strokeWidth = 2.5f, cap = StrokeCap.Round)
    val angle = atan2(to.y - from.y, to.x - from.x)
    val size = 6f
    val head = Path().apply {
        moveTo(to.x + cos(angle) * 2f, to.y + sin(angle) * 2f)
        lineTo(to.x - cos(angle - 0.5f) * size, to.y - sin(angle - 0.5f) * size)
        lineTo(to.x - cos(angle + 0.5f) * size, to.y - sin(angle + 0.5f) * size)
        close()
    }
    drawPath(head, red)
}

/**
 * One moment of a drill, fitted to the canvas: the wall, the mat, both people in gi (back to
 * front, as [sceneShapes] orders them) and the step's arrows.
 */
internal fun DrawScope.drawPose(pose: Pose, arrows: List<Arrow>, frame: Frame) {
    val k = size.width / frame.width
    scale(k, k, pivot = Offset.Zero) {
        translate(-frame.x, -frame.y) {
            drawRect(colour(Scene.WALL), Offset(frame.x, frame.y), Size(frame.width, frame.height))
            drawRect(colour(Scene.MAT), Offset(frame.x, Bones.MAT), Size(frame.width, frame.y + frame.height - Bones.MAT))
            drawLine(colour(Scene.MAT_TOP), Offset(frame.x, Bones.MAT), Offset(frame.x + frame.width, Bones.MAT), strokeWidth = 1.2f)
            sceneShapes(pose).forEach { shape(it) }
            arrows.forEach { arrow(it) }
        }
    }
}

/**
 * The drill, animated: it moves from step to step on its own, with the step's caption under it.
 * Below, a still picture of every step; tapping one goes to it.
 *
 * [compact] is for an exercise, in the library or while a session runs: just the animation,
 * going round for as long as it is on screen (a tap pauses it), with the step's caption only for
 * a position or technique. An exercise animation has no captions to show: it is a picture of the
 * movement, next to the exercise's name, and the library lists its cues in words.
 */
@Composable
fun DrillPlayer(drill: Drill, modifier: Modifier = Modifier, compact: Boolean = false) {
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
            // Easing is per body part (Pose.move), so the clock itself runs evenly.
            progress.animateTo(1f, tween(moveMillis(steps[from].pose, steps[current].pose), easing = LinearEasing))
            from = current
        }
        if (playing && steps.size > 1) {
            delay(HOLD_MS.toLong())
            if (current == steps.lastIndex) {
                played++
                if (played >= LOOPS && !compact) {
                    playing = false
                    return@LaunchedEffect
                }
            }
            goTo((current + 1) % steps.size)
        }
    }

    // Breathing only while it plays: a stopped drill is a still picture and costs nothing.
    val breath = if (playing) {
        val phase by rememberInfiniteTransition(label = "breath").animateFloat(
            initialValue = 0f, targetValue = 1f,
            animationSpec = infiniteRepeatable(tween(BREATH_MS, easing = LinearEasing)), label = "phase",
        )
        phase
    } else {
        null
    }

    val step = steps[current]
    Column(modifier, verticalArrangement = Arrangement.spacedBy(Space.sm)) {
        Canvas(
            Modifier.fillMaxWidth().aspectRatio(drill.frame.width / drill.frame.height).clip(RoundedCornerShape(16.dp))
                .border(1.dp, Palette.border, RoundedCornerShape(16.dp))
                .then(
                    if (compact && steps.size > 1) {
                        Modifier.clickable {
                            if (!playing) played = 0
                            playing = !playing
                        }
                    } else {
                        Modifier
                    },
                )
                .semantics {
                    contentDescription = if (drill.isExercise) {
                        drill.title.localized()
                    } else {
                        "${drill.title.localized()}, ${S.stepOf(current + 1, steps.size)}: ${step.caption.localized()}"
                    }
                },
        ) {
            val t = progress.value
            val moving = if (from == current) step.pose else steps[from].pose.move(step.pose, t)
            val pose = breath?.let { moving.breathe(it) } ?: moving
            drawPose(pose, if (t >= 1f || from == current) step.arrows else emptyList(), drill.frame)
        }
        if (compact) {
            if (!drill.isExercise) Muted(step.caption.localized(), size = 14)
        } else {
            Controls(drill, current, playing, onStep = ::goTo, onPlay = {
                if (!playing) played = 0
                playing = !playing
            }, onPick = {
                playing = false
                goTo(it)
            })
        }
    }
}

/** The full player's caption, buttons and a still of every step. */
@Composable
private fun Controls(drill: Drill, current: Int, playing: Boolean, onStep: (Int) -> Unit, onPlay: () -> Unit, onPick: (Int) -> Unit) {
    val steps = drill.steps
    val step = steps[current]
    Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
        if (steps.size > 1) {
            Text(S.stepOf(current + 1, steps.size), color = Palette.coral, fontWeight = FontWeight.Bold, fontSize = 13.sp)
        }
        Text(step.caption.localized(), fontSize = 16.sp)
        if (steps.size > 1) {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.sm), verticalAlignment = Alignment.CenterVertically) {
                // The row mirrors in a right-to-left language; the arrows turn with it.
                val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
                SecondaryButton(if (rtl) "▶" else "◀", { onStep((current - 1 + steps.size) % steps.size) }, Modifier.weight(1f))
                PrimaryButton(if (playing) S.pause else S.play, onPlay, Modifier.weight(1.4f))
                SecondaryButton(if (rtl) "◀" else "▶", { onStep((current + 1) % steps.size) }, Modifier.weight(1f))
            }
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                steps.forEachIndexed { i, s ->
                    StepPicture(drill, s, i, selected = i == current) { onPick(i) }
                }
            }
        }
        if (steps.any { it.pose.b != null }) Muted(S.youInBlue, size = 12)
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
