package app.bjjdrills.drills

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.sin

/*
 * The people in the drill animations: two players in gi, seen from the side, drawn around the
 * skeleton in Drills.kt. A port of apps/kmp/drills/figure.mjs, shape for shape, so the app
 * draws exactly what the preview tool drew; DrillTest checks the two against a fixture.
 * Change one side, change the other.
 */

/** Colours as #RRGGBB (or #RRGGBBAA) text: the same strings as figure.mjs. */
class Look(
    val gi: String, val shade: String, val far: String, val farShade: String, val edge: String,
    val skin: String, val skinShade: String, val skinFar: String, val skinEdge: String,
    val hair: String, val belt: String, val beltTip: String,
)

/** You in a blue gi with a black belt, your partner in white with a purple one. */
val LOOK_YOU = Look(
    gi = "#2C5FA6", shade = "#224D89", far = "#1F4579", farShade = "#1A3A66", edge = "#0F2747",
    skin = "#E2AE88", skinShade = "#C48D68", skinFar = "#C2916D", skinEdge = "#9C6B4A",
    hair = "#3A2A1F", belt = "#1C1C1C", beltTip = "#B3261E",
)
val LOOK_PARTNER = Look(
    gi = "#F7F7F4", shade = "#DCDDD7", far = "#CFD1CB", farShade = "#BFC1BB", edge = "#7C828A",
    skin = "#A9734F", skinShade = "#8B5B3D", skinFar = "#93613F", skinEdge = "#6B442C",
    hair = "#1C1917", belt = "#5E3A99", beltTip = "#1C1C1C",
)

object Scene {
    const val WALL = "#F4F2EE"
    const val MAT = "#B9CFE4"
    const val MAT_TOP = "#8FB0D1"
    const val SHADOW = "#141E2D21"
    const val ARROW = "#FF5A36"
    const val EYE = "#231A14"
}

/** One flat shape: a filled polygon, maybe outlined, or (open) just a line. */
class Shape(val pts: List<Pt>, val fill: String?, val edge: String? = null, val width: Float = 0f, val open: Boolean = false)

private operator fun Pt.plus(o: Pt) = Pt(x + o.x, y + o.y)
private operator fun Pt.minus(o: Pt) = Pt(x - o.x, y - o.y)
private operator fun Pt.times(k: Float) = Pt(x * k, y * k)
private infix fun Pt.dot(o: Pt) = x * o.x + y * o.y
private fun Pt.length() = hypot(x, y)
private fun Pt.unit(): Pt {
    val l = length().takeIf { it != 0f } ?: 1f
    return Pt(x / l, y / l)
}

/** A quarter turn clockwise on screen: for "up" it gives "right". */
private fun Pt.perp() = Pt(-y, x)
private fun rad(d: Float) = d * PI.toFloat() / 180f
private fun deg(r: Float) = r * 180f / PI.toFloat()
private fun dir(d: Float) = Pt(cos(rad(d)), sin(rad(d)))
private fun Pt.rot(d: Float): Pt {
    val c = cos(rad(d))
    val s = sin(rad(d))
    return Pt(x * c - y * s, x * s + y * c)
}
private fun mix(a: Pt, b: Pt, t: Float) = Pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)
private fun sign(v: Float) = if (v < 0f) -1f else 1f

/**
 * Which way a figure faces: 1 when its chest is on the right of the line from hip to neck (seen
 * as if that line pointed up), -1 when on the left. Read from the body: a knee bends toward the
 * front of its thigh and an elbow toward the front of its forearm, so each bent joint says
 * which side is the front. Thighs swinging forward, hands in front and the head count for less.
 */
fun Figure.facing(): Int {
    val j = joints()
    val n = (j.neck - j.hip).unit().perp()
    var s = 0f
    for (leg in listOf(j.legN, j.legF)) {
        val (h, k, f) = leg
        s += ((k - mix(h, f, 0.5f)) dot (k - h).unit().rot(-90f)) / Bones.THIGH
        s += 0.5f * ((k - h).unit() dot n)
    }
    for (arm in listOf(j.armN, j.armF)) {
        val (sh, e, hd) = arm
        s += ((e - mix(sh, hd, 0.5f)) dot (e - sh).unit().rot(90f)) / Bones.UPPER_ARM
        s += 0.3f * ((hd - sh).unit() dot n)
    }
    s += 0.3f * (dir(head) dot n)
    return if (s >= 0f) 1 else -1
}

/**
 * [n] + 1 points along a circle from one angle to another (degrees, increasing), ends included.
 * A fixed count, as in figure.mjs, so Float and Double maths give the same points.
 */
private fun MutableList<Pt>.arc(c: Pt, r: Float, from: Float, to: Float, n: Int) {
    for (i in 0..n) add(c + dir(from + (to - from) * i / n) * r)
}

internal fun circle(c: Pt, r: Float): List<Pt> = mutableListOf<Pt>().apply { arc(c, r, 0f, 345f, 23) }

/** A limb segment: two circles and the lines touching both, as one outline. */
internal fun capsule(p: Pt, q: Pt, r1: Float, r2: Float): List<Pt> {
    val d = (q - p).length()
    if (d < abs(r1 - r2) + 0.01f) return circle(if (r1 >= r2) p else q, max(r1, r2))
    val base = deg(atan2(q.y - p.y, q.x - p.x))
    val a = deg(acos((r1 - r2) / d))
    return mutableListOf<Pt>().apply {
        arc(q, r2, base - a, base + a, 10)
        arc(p, r1, base + a, base + 360f - a, 12)
    }
}

/** A closed curve through the points (Catmull-Rom), as a polygon. */
internal fun smooth(points: List<Pt>, k: Int = 4): List<Pt> {
    val n = points.size
    val out = ArrayList<Pt>(n * k)
    for (i in 0 until n) {
        val p0 = points[(i - 1 + n) % n]
        val p1 = points[i]
        val p2 = points[(i + 1) % n]
        val p3 = points[(i + 2) % n]
        for (s in 0 until k) {
            val t = s.toFloat() / k
            val t2 = t * t
            val t3 = t2 * t
            fun c(a0: Float, a1: Float, a2: Float, a3: Float) =
                0.5f * (2 * a1 + (a2 - a0) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t2 + (3 * a1 - a0 - 3 * a2 + a3) * t3)
            out.add(Pt(c(p0.x, p1.x, p2.x, p3.x), c(p0.y, p1.y, p2.y, p3.y)))
        }
    }
    return out
}

/** Local points (x along [ax], y along [ay]) placed in the scene around [origin]. */
private fun place(origin: Pt, ax: Pt, ay: Pt, pts: List<Pt>) = pts.map { origin + ax * it.x + ay * it.y }

private fun ellipse(c: Pt, ax: Pt, ay: Pt, rx: Float, ry: Float): List<Pt> = (0 until 24).map {
    val t = it / 24f * 2f * PI.toFloat()
    c + ax * (cos(t) * rx) + ay * (sin(t) * ry)
}

private fun line(pts: List<Pt>, edge: String, width: Float) = Shape(pts, null, edge, width, open = true)

private class Segment(val p: Pt, val q: Pt, val r1: Float, val r2: Float)

/** Segments drawn as one limb: outlines first, so joints show no seam. */
private fun limb(segments: List<Segment>, fill: String, edge: String, grow: Float = 0.6f): List<Shape> =
    segments.map { Shape(capsule(it.p, it.q, it.r1 + grow, it.r2 + grow), edge) } +
        segments.map { Shape(capsule(it.p, it.q, it.r1, it.r2), fill) }

private fun pts(vararg xy: Float) = (xy.indices step 2).map { Pt(xy[it], xy[it + 1]) }

// A bare foot, the ankle at the origin: x toward the toes, y toward the top of the foot.
private val FOOT = pts(
    -2.4f, -1.4f, -1.9f, -2.5f, 0.5f, -2.7f, 4.5f, -2.6f, 7.8f, -2.1f, 9.4f, -1.5f, 9.9f, -0.6f,
    9.4f, 0.4f, 7.0f, 0.9f, 4.0f, 1.6f, 1.6f, 2.3f, -1.4f, 1.6f, -2.4f, 0.2f,
)

/**
 * Where the toes point. On the mat a foot lies flat: sole down when standing or squatting, top
 * of the foot down when kneeling. In the air, or lying on the back, it points a little.
 */
internal fun footDirection(knee: Pt, ankle: Pt, face: Int): Pt {
    val s = -face.toFloat()
    val shin = (ankle - knee).unit()
    val front = shin.rot(s * 90f)
    var toes = shin.rot(s * 75f)
    if (ankle.y >= Bones.MAT - 6f) {
        if (abs(shin.y) >= 0.55f) toes = Pt(sign(front.x), 0f)
        else if (front.y > 0.3f) toes = Pt(sign(shin.x), 0f)
    }
    if (toes.y > 0f && ankle.y + toes.y * 9.9f > Bones.MAT + 0.5f) toes = Pt(sign(toes.x), 0f)
    return toes
}

private fun leg(points: List<Pt>, face: Int, look: Look, far: Boolean): List<Shape> {
    val (h, k, a) = points
    val cuff = mix(k, a, 0.86f)
    val toes = footDirection(k, a, face)
    val top = toes.rot(-face * 90f)
    val gi = if (far) look.far else look.gi
    val skin = if (far) look.skinFar else look.skin
    val across = (a - k).unit().perp()
    return listOf(Shape(smooth(place(a, toes, top, FOOT)), skin, look.skinEdge, 0.7f)) +
        limb(listOf(Segment(cuff, a, 2.3f, 2.1f)), skin, look.skinEdge, 0.4f) +
        limb(listOf(Segment(h, k, 6.0f, 4.9f), Segment(k, cuff, 4.9f, 3.9f)), gi, look.edge) +
        line(listOf(cuff + across * 3.7f, cuff + across * -3.7f), if (far) look.farShade else look.shade, 1.1f)
}

private fun arm(points: List<Pt>, u: Pt, look: Look, far: Boolean): List<Shape> {
    val (n, e, hand) = points
    val shoulder = n - u * 2f
    val wrist = mix(e, hand, 0.8f)
    val along = (hand - e).unit()
    val gi = if (far) look.far else look.gi
    val skin = if (far) look.skinFar else look.skin
    val across = along.perp()
    return listOf(Shape(ellipse(hand + along * 1.5f, along, along.perp(), 3.1f, 2.3f), skin, look.skinEdge, 0.7f)) +
        limb(listOf(Segment(wrist, hand, 2.0f, 1.9f)), skin, look.skinEdge, 0.4f) +
        limb(listOf(Segment(shoulder, e, 4.6f, 4.0f), Segment(e, wrist, 4.0f, 3.6f)), gi, look.edge) +
        line(listOf(wrist + across * 3.4f, wrist + across * -3.4f), if (far) look.farShade else look.shade, 1.1f)
}

// The jacket's outline from the hip (0) to the neck (1): how far it reaches in front (chest,
// belly) and behind (back, seat), in pose units.
private val FRONT = pts(-0.2f, 5.6f, 0.0f, 6.6f, 0.2f, 6.2f, 0.45f, 6.4f, 0.68f, 7.2f, 0.88f, 6.0f, 1.04f, 3.4f)
private val BACK = pts(1.06f, 3.6f, 0.96f, 5.8f, 0.78f, 6.6f, 0.5f, 5.8f, 0.22f, 5.4f, -0.05f, 7.2f, -0.2f, 6.4f)

// A head in profile, facing +y, its centre at the origin: x up toward the crown.
private val HEAD = pts(
    -4.2f, -3.2f, -1.6f, -5.4f, 1.8f, -5.6f, 4.6f, -4.2f, 6.1f, -1.5f, 6.2f, 1.1f, 4.9f, 3.6f,
    2.9f, 4.8f, 1.5f, 5.0f, 0.8f, 4.7f, 0.2f, 5.0f, -1.1f, 6.0f, -1.8f, 5.1f, -2.5f, 5.0f,
    -3.1f, 4.7f, -3.6f, 4.9f, -4.6f, 4.5f, -5.6f, 3.7f, -5.9f, 2.2f, -5.2f, 0.4f, -4.3f, -1.2f,
)
private val HAIR = pts(
    4.4f, 3.9f, 5.9f, 2.2f, 6.6f, -0.6f, 6.0f, -3.2f, 4.6f, -4.9f, 1.8f, -6.1f, -1.5f, -5.9f,
    -3.9f, -4.3f, -2.6f, -3.5f, -0.4f, -2.6f, 1.6f, -1.2f, 2.6f, 0.9f, 3.4f, 2.9f,
)

/** The outline's reach at [t], straight between the table's points. */
private fun profile(table: List<Pt>, t: Float): Float {
    val rows = table.sortedBy { it.x }
    for (i in 1 until rows.size) {
        if (t <= rows[i].x) {
            val (t0, o0) = rows[i - 1]
            val (t1, o1) = rows[i]
            return o0 + (o1 - o0) * (t - t0) / (t1 - t0)
        }
    }
    return rows.last().y
}

private fun body(p: Figure, j: Joints, face: Int, look: Look): List<Shape> {
    val u = (j.neck - j.hip).unit()
    val f = u.perp() * face.toFloat()
    fun at(t: Float, off: Float) = j.hip + u * (t * Bones.TORSO) + f * off
    val out = mutableListOf<Shape>()

    // Neck, under the collar.
    val hd = dir(p.head)
    out += limb(listOf(Segment(j.neck - u * 1.5f, j.neck + hd * 5f, 3.0f, 2.7f)), look.skinShade, look.skinEdge, 0.4f)

    // Jacket, with its back in shadow.
    out += Shape(smooth(FRONT.map { at(it.x, it.y) } + BACK.map { at(it.x, -it.y) }), look.gi, look.edge, 1.2f)
    out += Shape(smooth(BACK.map { at(it.x, -it.y + 0.6f) } + BACK.reversed().map { at(it.x, -it.y * 0.35f) }), look.shade)

    // Lapel: from behind the neck, round the front and down to the belt.
    val lapel = mutableListOf(at(1.04f, -3.4f), at(1.02f, 0f), at(1.0f, 2.6f))
    var t = 0.95
    while (t >= 0.24) {
        lapel += at(t.toFloat(), 6.2f - 1.6f - 0.6f * sin(PI.toFloat() * t.toFloat()))
        t -= 0.0875
    }
    out += line(lapel, look.shade, 2.2f)

    // Belt and knot, the ends hanging the way gravity pulls.
    fun fr(t: Float) = profile(FRONT, t) + 0.4f
    fun bk(t: Float) = -profile(BACK, t) - 0.4f
    out += Shape(listOf(at(0.11f, bk(0.11f)), at(0.11f, fr(0.11f)), at(0.2f, fr(0.2f)), at(0.2f, bk(0.2f))), look.belt)
    val knot = at(0.155f, profile(FRONT, 0.155f) + 0.6f)
    val hang = (Pt(0f, 0.75f) + u * -0.25f).unit()
    for (turn in listOf(-14f, 10f)) {
        val d = hang.rot(turn)
        val end = knot + d * 5.8f
        out += limb(listOf(Segment(knot, end, 0.9f, 0.8f)), look.belt, look.belt, 0f)
        out += limb(listOf(Segment(mix(knot, end, 0.8f), end, 0.85f, 0.8f)), look.beltTip, look.beltTip, 0f)
    }
    out += Shape(circle(knot, 1.5f), look.belt)

    // Head: face, ear, hair, eye.
    val front = hd.perp() * face.toFloat()
    val c = j.head
    out += Shape(smooth(place(c, hd, front, HEAD)), look.skin, look.skinEdge, 0.7f)
    out += Shape(ellipse(c + hd * -0.6f + front * -1.0f, hd, front, 1.9f, 1.2f), look.skinShade)
    out += Shape(smooth(place(c, hd, front, HAIR)), look.hair)
    out += Shape(circle(c + hd * 1.2f + front * 3.9f, 0.55f), Scene.EYE)
    return out
}

/** One person's shapes, in the four layers the scene interleaves with the other person's. */
class FigureParts(val far: List<Shape>, val body: List<Shape>, val nearLeg: List<Shape>, val nearArm: List<Shape>)

fun figureParts(p: Figure, look: Look): FigureParts {
    val j = p.joints()
    val face = p.facing()
    val u = (j.neck - j.hip).unit()
    return FigureParts(
        far = leg(j.legF, face, look, true) + arm(j.armF, u, look, true),
        body = body(p, j, face, look),
        nearLeg = leg(j.legN, face, look, false),
        nearArm = arm(j.armN, u, look, false),
    )
}

/** A soft shadow on the mat under whatever part of a figure is near it. */
fun contactShadow(p: Figure): List<Pt>? {
    val j = p.joints()
    val low = (listOf(j.hip, j.neck, j.head) + j.armN + j.armF + j.legN + j.legF).filter { it.y > Bones.MAT - 14f }
    if (low.isEmpty()) return null
    val x0 = low.minOf { it.x }
    val x1 = low.maxOf { it.x }
    return ellipse(Pt((x0 + x1) / 2f, Bones.MAT + 1.6f), Pt(1f, 0f), Pt(0f, 1f), (x1 - x0) / 2f + 5f, 2.3f)
}

/** Back to front: both shadows, both far sides, both bodies, then near legs and arms. */
fun sceneShapes(pose: Pose): List<Shape> {
    val you = figureParts(pose.a, LOOK_YOU)
    val partnerFigure = pose.b
    if (partnerFigure == null) {
        // A solo drill: just you.
        return listOfNotNull(contactShadow(pose.a)).map { Shape(it, Scene.SHADOW) } +
            you.far + you.body + you.nearLeg + you.nearArm
    }
    val partner = figureParts(partnerFigure, LOOK_PARTNER)
    val (back, front) = if (pose.front == 'b') you to partner else partner to you
    return listOfNotNull(contactShadow(pose.a), contactShadow(partnerFigure)).map { Shape(it, Scene.SHADOW) } +
        back.far + front.far + back.body + front.body +
        back.nearLeg + back.nearArm + front.nearLeg + front.nearArm
}
