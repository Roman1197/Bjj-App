package app.bjjdrills

import app.bjjdrills.data.Curriculum
import app.bjjdrills.drills.Bones
import app.bjjdrills.drills.DrillLibrary
import app.bjjdrills.drills.Figure
import app.bjjdrills.drills.Pt
import app.bjjdrills.drills.joints
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.float
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class DrillTest {
    private fun Figure.points(): List<Pt> {
        val j = joints()
        return listOf(j.hip, j.neck, j.head) + j.armN.drop(1) + j.armF.drop(1) + j.legN.drop(1) + j.legF.drop(1)
    }

    @Test
    fun everyDrillLoads() {
        val all = DrillLibrary.all
        assertEquals(38, all.size)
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
        for (drill in DrillLibrary.all.filter { !it.isPosition }) {
            assertTrue(drill.id in slugs, "${drill.id} is not a curriculum slug")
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
                val want = e.getValue(who).jsonArray.map { p -> p.jsonArray.let { Pt(it[0].jsonPrimitive.float, it[1].jsonPrimitive.float) } }
                val got = figure.points()
                assertEquals(want.size, got.size)
                want.zip(got).forEachIndexed { i, (w, g) ->
                    assertTrue(abs(w.x - g.x) < 0.05f && abs(w.y - g.y) < 0.05f, "$id step $step $who joint $i: want $w, got $g")
                }
            }
        }
    }

    @Test
    fun noKneeOrElbowGoesThroughTheMat() {
        for (drill in DrillLibrary.all) {
            for ((i, step) in drill.steps.withIndex()) {
                for (figure in listOf(step.pose.a, step.pose.b)) {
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
