package app.bjjdrills.drills

import androidx.compose.runtime.setValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.getValue
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.float
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

/*
 * The drill animations: two figures seen from the side, posed by joint angles, moving from step
 * to step. The model matches apps/kmp/drills/pose.mjs exactly, the preview tool the poses are
 * checked with; drills.json is the one source both read (embedded here as DrillData.kt).
 *
 * Angles are degrees in screen terms: 0 points right, 90 points down, -90 points up.
 */

object Bones {
    const val TORSO = 28f
    const val NECK = 6f
    const val HEAD = 6f
    const val UPPER_ARM = 16f
    const val FOREARM = 15f
    const val THIGH = 21f
    const val SHIN = 20f

    /** The mat line. Nothing bends below it. */
    const val MAT = 105f
}

data class Pt(val x: Float, val y: Float)

/** A two-bone limb: the angle of the bone at the body, then the one at the end. */
data class Limb(val first: Float, val second: Float)

/** One person's pose, every field resolved to plain angles. */
data class Figure(
    val hip: Pt,
    val torso: Float,
    val head: Float,
    val armN: Limb,
    val armF: Limb,
    val legN: Limb,
    val legF: Limb,
)

class Joints(val hip: Pt, val neck: Pt, val head: Pt, val armN: List<Pt>, val armF: List<Pt>, val legN: List<Pt>, val legF: List<Pt>)

private fun rad(d: Float) = d * PI.toFloat() / 180f
private fun deg(r: Float) = r * 180f / PI.toFloat()
private fun Pt.step(angle: Float, length: Float) = Pt(x + cos(rad(angle)) * length, y + sin(rad(angle)) * length)

fun Figure.joints(): Joints {
    val neck = hip.step(torso, Bones.TORSO)
    fun limb(origin: Pt, l: Limb, a: Float, b: Float): List<Pt> {
        val mid = origin.step(l.first, a)
        return listOf(origin, mid, mid.step(l.second, b))
    }
    return Joints(
        hip = hip,
        neck = neck,
        head = neck.step(head, Bones.NECK + Bones.HEAD),
        armN = limb(neck, armN, Bones.UPPER_ARM, Bones.FOREARM),
        armF = limb(neck, armF, Bones.UPPER_ARM, Bones.FOREARM),
        legN = limb(hip, legN, Bones.THIGH, Bones.SHIN),
        legF = limb(hip, legF, Bones.THIGH, Bones.SHIN),
    )
}

/**
 * The angles that put a two-bone limb's end on [to], bending to [bend]'s side, unless that
 * would push the knee or elbow through the mat. Out of reach, the limb points straight at it.
 */
fun reach(origin: Pt, to: Pt, l1: Float, l2: Float, bend: Int): Limb {
    val dx = to.x - origin.x
    val dy = to.y - origin.y
    val d = min(max(hypot(dx, dy), abs(l1 - l2) + 0.01f), l1 + l2 - 0.01f)
    val toward = atan2(dy, dx)
    val spread = acos(((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)).coerceIn(-1f, 1f))
    fun elbow(side: Int): Pair<Float, Pt> {
        val a = toward + side * spread
        return a to Pt(origin.x + cos(a) * l1, origin.y + sin(a) * l1)
    }
    var (first, mid) = elbow(bend)
    if (mid.y > Bones.MAT) {
        val (otherFirst, otherMid) = elbow(-bend)
        if (otherMid.y <= Bones.MAT) {
            first = otherFirst
            mid = otherMid
        }
    }
    return Limb(deg(first), deg(atan2(to.y - mid.y, to.x - mid.x)))
}

/** Shortest way round, so a limb never spins the long way between two steps. */
private fun lerpAngle(a: Float, b: Float, t: Float): Float {
    var diff = (b - a) % 360f
    if (diff > 180f) diff -= 360f
    if (diff < -180f) diff += 360f
    return a + diff * t
}

private fun lerp(a: Float, b: Float, t: Float) = a + (b - a) * t
private fun Limb.lerp(o: Limb, t: Float) = Limb(lerpAngle(first, o.first, t), lerpAngle(second, o.second, t))

fun Figure.lerp(o: Figure, t: Float) = Figure(
    hip = Pt(lerp(hip.x, o.hip.x, t), lerp(hip.y, o.hip.y, t)),
    torso = lerpAngle(torso, o.torso, t),
    head = lerpAngle(head, o.head, t),
    armN = armN.lerp(o.armN, t),
    armF = armF.lerp(o.armF, t),
    legN = legN.lerp(o.legN, t),
    legF = legF.lerp(o.legF, t),
)

/**
 * Both people at one moment. [front] is whose body is drawn nearer the viewer. [b] is null in a
 * solo drill: an exercise done alone.
 */
data class Pose(val a: Figure, val b: Figure?, val front: Char) {
    fun lerp(o: Pose, t: Float) = Pose(a.lerp(o.a, t), partner(o, t) { p, q -> p.lerp(q, t) }, if (t < 0.5f) front else o.front)

    /** The partner on the way to [o]'s, or whichever exists when only one step has a partner. */
    private fun partner(o: Pose, t: Float, between: (Figure, Figure) -> Figure): Figure? {
        val p = b
        val q = o.b
        return if (p != null && q != null) between(p, q) else if (t < 0.5f) p ?: q else q ?: p
    }

    /**
     * On the way to [o] at time [t] (0 to 1), the way a body moves: the hips and torso lead,
     * arms and legs follow a beat later, and the head settles last. Each part eases in and out.
     */
    fun move(o: Pose, t: Float): Pose {
        val tBody = ease(t, 0f, 0.85f)
        val tLimbs = ease(t, 0.08f, 1f)
        val tHead = ease(t, 0.15f, 1f)
        fun Figure.toward(to: Figure) = Figure(
            hip = Pt(hip.x + (to.hip.x - hip.x) * tBody, hip.y + (to.hip.y - hip.y) * tBody),
            torso = lerpAngle(torso, to.torso, tBody),
            head = lerpAngle(head, to.head, tHead),
            armN = armN.lerp(to.armN, tLimbs),
            armF = armF.lerp(to.armF, tLimbs),
            legN = legN.lerp(to.legN, tLimbs),
            legF = legF.lerp(to.legF, tLimbs),
        )
        return Pose(a.toward(o.a), partner(o, t) { p, q -> p.toward(q) }, if (t < 0.5f) front else o.front)
    }

    /** A slow breath at [phase] (0 to 1 round the cycle): chests rise and heads follow a little. */
    fun breathe(phase: Float): Pose {
        fun Figure.breath(shift: Float): Figure {
            val w = 2f * PI.toFloat() * (phase + shift)
            return copy(torso = torso + 1.0f * sin(w), head = head + 1.6f * sin(w - 0.9f))
        }
        return copy(a = a.breath(0f), b = b?.breath(0.37f))
    }
}

/** Smoothstep over the part of 0..1 between [start] and [end]. */
private fun ease(t: Float, start: Float, end: Float): Float {
    val x = ((t - start) / (end - start)).coerceIn(0f, 1f)
    return x * x * (3f - 2f * x)
}

/** How long a move takes: a small adjustment is quick, a roll across the mat takes longer. */
fun moveMillis(from: Pose, to: Pose): Int {
    fun points(p: Pose) = listOfNotNull(p.a, p.b).flatMap { f ->
        val j = f.joints()
        listOf(j.hip, j.neck, j.head) + j.armN + j.armF + j.legN + j.legF
    }
    val farthest = points(from).zip(points(to)).maxOf { (p, q) -> hypot(p.x - q.x, p.y - q.y) }
    return (450 + 12 * farthest).toInt().coerceIn(600, 1400)
}

data class Arrow(val from: Pt, val to: Pt)

data class DrillStep(val caption: String, val pose: Pose, val arrows: List<Arrow>)

/** A drill's fixed viewport, in pose units: the box around both people in every step. */
data class Frame(val x: Float, val y: Float, val width: Float, val height: Float)

data class Drill(val id: String, val kind: String, val title: String, val steps: List<DrillStep>) {
    val isPosition: Boolean get() = kind == "position"

    /** An exercise's animation, shown while it runs in a session; often solo. */
    val isExercise: Boolean get() = kind == "exercise"
    val frame: Frame by lazy { frameFor(steps.map { it.pose }) }
}

private fun Figure.extent(): List<Pt> {
    val j = joints()
    val r = Bones.HEAD
    return listOf(j.hip, j.neck) + j.armN + j.armF + j.legN + j.legF +
        listOf(Pt(j.head.x - r, j.head.y - r), Pt(j.head.x + r, j.head.y + r))
}

/** Padded box at the player's 5:3 shape, extra room going above so the mat stays at the bottom. */
fun frameFor(poses: List<Pose>, aspect: Float = 5f / 3f, pad: Float = 10f): Frame {
    val pts = poses.flatMap { it.a.extent() + (it.b?.extent() ?: emptyList()) }
    var x0 = pts.minOf { it.x } - pad
    val x1 = pts.maxOf { it.x } + pad
    var y0 = pts.minOf { it.y } - pad
    val y1 = max(Bones.MAT + 6f, pts.maxOf { it.y } + pad)
    var w = x1 - x0
    var h = y1 - y0
    if (w / h > aspect) {
        y0 -= w / aspect - h
        h = w / aspect
    } else {
        x0 -= (h * aspect - w) / 2f
        w = h * aspect
    }
    return Frame(x0, y0, w, h)
}

/** Every drill, read once from the embedded drills.json. */
object DrillLibrary {
    private val builtIn: List<Drill> by lazy { parse(DRILLS_JSON) }

    /** Drills from the server's admin-managed library, when signed in to one that has them. */
    private var fromServer by mutableStateOf<List<Drill>?>(null)

    val all: List<Drill> get() = fromServer ?: builtIn

    /**
     * Uses the server's drills (drills.json text), or the built-in ones for null. A library that
     * does not parse, or is empty, is ignored: the built-in drills are better than none.
     */
    fun use(json: String?) {
        fromServer = json?.let { runCatching { parse(it) }.getOrNull() }?.takeIf { it.isNotEmpty() }
    }

    fun forSlug(slug: String): Drill? = all.firstOrNull { it.id == slug }

    val positions: List<Drill> get() = all.filter { it.isPosition }

    internal fun parse(text: String): List<Drill> {
        val root = Json.parseToJsonElement(text).jsonObject
        val library = root["poses"]?.jsonObject ?: JsonObject(emptyMap())
        return root.getValue("drills").jsonArray.map { element ->
            val drill = element.jsonObject
            Drill(
                id = drill.string("id"),
                kind = drill.string("kind"),
                title = drill.string("title"),
                steps = drill.getValue("steps").jsonArray.map { stepElement ->
                    val step = stepElement.jsonObject
                    val base = step["from"]?.jsonPrimitive?.content?.let { name ->
                        library[name]?.jsonObject ?: error("Unknown pose \"$name\" in ${drill.string("id")}")
                    }
                    DrillStep(
                        caption = step.string("caption"),
                        pose = Pose(
                            a = solve(merge(base?.get("a")?.jsonObject, step["a"]?.jsonObject)),
                            // Solo: no partner in the base pose or the step.
                            b = if (base?.get("b") == null && step["b"] == null) null
                            else solve(merge(base?.get("b")?.jsonObject, step["b"]?.jsonObject)),
                            front = (step["front"] ?: base?.get("front"))?.jsonPrimitive?.content?.firstOrNull() ?: 'a',
                        ),
                        arrows = step["arrows"]?.jsonArray?.map { a ->
                            val n = a.jsonArray.map { it.jsonPrimitive.float }
                            Arrow(Pt(n[0], n[1]), Pt(n[2], n[3]))
                        }.orEmpty(),
                    )
                },
            )
        }
    }

    private fun JsonObject.string(key: String) = getValue(key).jsonPrimitive.content

    /** A step's changes laid over its base pose. A new torso replaces an inherited neck, and back. */
    private fun merge(base: JsonObject?, over: JsonObject?): Map<String, JsonElement> {
        val out = (base ?: JsonObject(emptyMap())).toMutableMap()
        over?.forEach { (k, v) ->
            out[k] = v
            if (k == "torso") out.remove("neck")
            if (k == "neck") out.remove("torso")
        }
        return out
    }

    private fun JsonElement.pt(): Pt = jsonArray.let { Pt(it[0].jsonPrimitive.float, it[1].jsonPrimitive.float) }

    private fun solve(p: Map<String, JsonElement>): Figure {
        val hip = p.getValue("hip").pt()
        val torso = p["neck"]?.pt()?.let { n -> deg(atan2(n.y - hip.y, n.x - hip.x)) }
            ?: p.getValue("torso").jsonPrimitive.float
        val neck = hip.step(torso, Bones.TORSO)
        fun limb(key: String): Limb {
            val arm = key.startsWith("arm")
            return when (val v = p.getValue(key)) {
                is JsonArray -> Limb(v[0].jsonPrimitive.float, v[1].jsonPrimitive.float)
                is JsonObject -> reach(
                    origin = if (arm) neck else hip,
                    to = v.getValue("to").pt(),
                    l1 = if (arm) Bones.UPPER_ARM else Bones.THIGH,
                    l2 = if (arm) Bones.FOREARM else Bones.SHIN,
                    bend = (v["bend"] as? JsonPrimitive)?.int ?: 1,
                )
                else -> error("Bad limb $key")
            }
        }
        return Figure(hip, torso, p.getValue("head").jsonPrimitive.float, limb("armN"), limb("armF"), limb("legN"), limb("legF"))
    }
}
