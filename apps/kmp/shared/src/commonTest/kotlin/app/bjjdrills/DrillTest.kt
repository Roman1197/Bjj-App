package app.bjjdrills

import app.bjjdrills.data.Curriculum
import app.bjjdrills.drills.Bones
import app.bjjdrills.drills.DrillLibrary
import app.bjjdrills.drills.Figure
import app.bjjdrills.drills.Pt
import app.bjjdrills.drills.facing
import app.bjjdrills.drills.joints
import app.bjjdrills.drills.moveMillis
import app.bjjdrills.drills.sceneShapes
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.float
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class DrillTest {
    private fun Figure.points(): List<Pt> {
        val j = joints()
        return listOf(j.hip, j.neck, j.head) + j.armN.drop(1) + j.armF.drop(1) + j.legN.drop(1) + j.legF.drop(1)
    }

    @Test
    fun everyDrillLoads() {
        val all = DrillLibrary.all
        assertEquals(93, all.size)
        assertEquals(12, DrillLibrary.positions.size)
        assertTrue(all.all { it.steps.isNotEmpty() && it.steps.all { s -> s.caption.isNotBlank() } })
        assertNotNull(DrillLibrary.forSlug("armbar-from-closed-guard"))
    }

    /** The Positions tab shows every curriculum position, and each one now has a picture. */
    @Test
    fun everyCurriculumPositionHasAnAnimation() {
        for (slug in Curriculum.POSITION_NAMES.keys) assertNotNull(DrillLibrary.forSlug(slug), slug)
    }

    /** A technique animation is found by the technique's slug, so it must be a real one. */
    @Test
    fun everyTechniqueAnimationIsACurriculumTechnique() {
        val slugs = Curriculum.techniques.map { it.slug }.toSet()
        for (drill in DrillLibrary.all.filter { it.kind == "technique" }) {
            assertTrue(drill.id in slugs, "${drill.id} is not a curriculum slug")
        }
    }

    /**
     * Every exercise a session can hand out shows an animation, and an exercise animation never
     * takes a technique's slug, which would put it on that technique's page instead.
     */
    @Test
    fun everyExerciseHasAnAnimation() {
        assertEquals(126, Curriculum.exercises.size)
        for (exercise in Curriculum.exercises) {
            val slug = assertNotNull(exercise.animationSlug, "${exercise.slug} has no animation")
            assertNotNull(DrillLibrary.forSlug(slug), "${exercise.slug}: no animation called $slug")
        }
        val techniques = Curriculum.techniques.map { it.slug }.toSet()
        for (drill in DrillLibrary.all.filter { it.isExercise }) {
            assertTrue(drill.id !in techniques, "${drill.id} is also a technique slug")
        }
    }

    /** The app draws exactly what the preview tool showed when the poses were checked. */
    @Test
    fun jointsMatchThePreviewModel() {
        val expected = Json.parseToJsonElement(EXPECTED_JOINTS).jsonArray
        assertTrue(expected.isNotEmpty())
        for (entry in expected) {
            val e = entry.jsonObject
            val id = e.getValue("id").jsonPrimitive.content
            val step = e.getValue("step").jsonPrimitive.int
            val pose = DrillLibrary.forSlug(id)!!.steps[step].pose
            for ((who, figure) in listOf("a" to pose.a, "b" to pose.b)) {
                val element = e.getValue(who)
                if (element is JsonNull || figure == null) {
                    assertTrue(element is JsonNull && figure == null, "$id step $step $who: solo in one model only")
                    continue
                }
                val want = element.jsonArray.map { p -> p.jsonArray.let { Pt(it[0].jsonPrimitive.float, it[1].jsonPrimitive.float) } }
                val got = figure.points()
                assertEquals(want.size, got.size)
                want.zip(got).forEachIndexed { i, (w, g) ->
                    assertTrue(abs(w.x - g.x) < 0.05f && abs(w.y - g.y) < 0.05f, "$id step $step $who joint $i: want $w, got $g")
                }
            }
        }
    }

    /**
     * The people the app draws are the ones the preview tool drew: everyone faces the same way in
     * every step, and every drill's first picture has the same shapes, colours and places.
     */
    @Test
    fun figuresMatchThePreview() {
        val expected = Json.parseToJsonElement(EXPECTED_FIGURES).jsonArray
        assertTrue(expected.isNotEmpty())
        for (entry in expected) {
            val e = entry.jsonObject
            val id = e.getValue("id").jsonPrimitive.content
            val step = e.getValue("step").jsonPrimitive.int
            val pose = DrillLibrary.forSlug(id)!!.steps[step].pose
            val faces = e.getValue("faces").jsonArray.map { it.jsonPrimitive.int }
            assertEquals(faces, listOfNotNull(pose.a.facing(), pose.b?.facing()), "$id step $step facing")
            val want = e["shapes"]?.jsonArray ?: continue
            val got = sceneShapes(pose)
            assertEquals(want.size, got.size, "$id shape count")
            want.zip(got).forEachIndexed { i, (w, g) ->
                val (colour, x, y) = w.jsonArray.let { Triple(it[0].jsonPrimitive.content, it[1].jsonPrimitive.float, it[2].jsonPrimitive.float) }
                assertEquals(colour, g.fill ?: g.edge, "$id shape $i colour")
                val cx = g.pts.sumOf { it.x.toDouble() } / g.pts.size
                val cy = g.pts.sumOf { it.y.toDouble() } / g.pts.size
                assertTrue(abs(cx - x) < 0.05 && abs(cy - y) < 0.05, "$id shape $i: want ($x, $y), got ($cx, $cy)")
            }
        }
    }

    /** Moving between steps starts on one, ends on the next, and takes longer the farther it goes. */
    @Test
    fun movesStartAndEndOnTheSteps() {
        val steps = DrillLibrary.forSlug("hip-bump-sweep")!!.steps
        val from = steps[0].pose
        val to = steps.last().pose
        assertEquals(from.a.hip, from.move(to, 0f).a.hip)
        assertEquals(to.a.hip, from.move(to, 1f).a.hip)
        from.move(to, 1f).b!!.points().zip(to.b!!.points()).forEach { (g, w) ->
            assertTrue(abs(g.x - w.x) < 0.01f && abs(g.y - w.y) < 0.01f, "move ends on the step: $g vs $w")
        }
        assertTrue(moveMillis(from, from) == 600)
        assertTrue(moveMillis(from, to) in 601..1400)
        assertEquals(from.a.torso, from.breathe(0f).a.torso, 0.01f)
    }

    /** A solo exercise has no partner at any point of a move, a breath or the frame. */
    @Test
    fun aSoloExerciseMovesAlone() {
        val drill = DrillLibrary.forSlug("shrimp-up-the-mat")!!
        assertTrue(drill.isExercise)
        val (from, to) = drill.steps[0].pose to drill.steps[1].pose
        assertNull(from.b)
        for (t in listOf(0f, 0.5f, 1f)) {
            assertNull(from.move(to, t).b)
            assertNull(from.lerp(to, t).b)
        }
        assertNull(from.breathe(0.3f).b)
        assertTrue(moveMillis(from, to) in 600..1400)
        assertEquals(to.a.hip, from.move(to, 1f).a.hip)
        assertTrue(sceneShapes(from).isNotEmpty())
    }

    @Test
    fun noKneeOrElbowGoesThroughTheMat() {
        for (drill in DrillLibrary.all) {
            for ((i, step) in drill.steps.withIndex()) {
                for (figure in listOfNotNull(step.pose.a, step.pose.b)) {
                    val j = figure.joints()
                    for (mid in listOf(j.armN[1], j.armF[1], j.legN[1], j.legF[1])) {
                        assertTrue(mid.y <= Bones.MAT + 0.5f, "${drill.id} step ${i + 1}: joint at ${mid.y}")
                    }
                }
            }
        }
    }

    @Test
    fun interpolationStartsAndEndsOnTheSteps() {
        val steps = DrillLibrary.forSlug("hip-bump-sweep")!!.steps
        val from = steps[0].pose
        val to = steps[1].pose
        assertEquals(from.a.hip, from.lerp(to, 0f).a.hip)
        val end = from.lerp(to, 1f).a
        assertTrue(abs(end.torso - to.a.torso) % 360f < 0.01f || abs(abs(end.torso - to.a.torso) - 360f) < 0.01f)
    }
}
