package app.bjjdrills

import app.bjjdrills.data.AccessTier
import app.bjjdrills.data.Curriculum
import app.bjjdrills.data.CurriculumData
import app.bjjdrills.data.DemoBackend
import app.bjjdrills.data.DrillMode
import app.bjjdrills.data.GeneratePlanInput
import app.bjjdrills.data.PlanGoal
import app.bjjdrills.data.PlanPhase
import app.bjjdrills.data.Ruleset
import app.bjjdrills.data.TechniqueType
import app.bjjdrills.data.parseTechniqueBody
import kotlinx.coroutines.test.runTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class CurriculumTest {
    @Test
    fun theWholeCurriculumIsInTheApp() {
        val all = Curriculum.techniques
        assertEquals(CurriculumData.COUNT, all.size)
        assertTrue(all.size >= 600)
        assertEquals(all.size, all.map { it.slug }.toSet().size, "slugs are unique")
        assertTrue(all.count { it.type == TechniqueType.SUBMISSION } >= 140)
        assertTrue(all.all { it.steps.size in 2..6 && it.goldenRule.isNotBlank() })
    }

    @Test
    fun theDemoLibraryHoldsEveryTechniqueWithItsSteps() = runTest {
        val demo = DemoBackend()
        val list = demo.techniques(null, null, null).items
        assertTrue(list.size >= Curriculum.techniques.size, "demo has ${list.size}")
        val necktie = demo.technique("japanese-necktie")
        val (position, steps) = parseTechniqueBody(assertNotNull(necktie.body))
        assertEquals("Front headlock or turtle, top", position)
        assertEquals(3, steps.size)
        // A hand-written demo technique keeps its summary and gains the curriculum steps.
        assertNotNull(demo.technique("armbar-from-closed-guard").body)
    }

    @Test
    fun aFreeDemoSeesLocksAndTheAdminDemoOpensEverything() = runTest {
        val free = DemoBackend().techniques(null, null, null).items
        assertTrue(free.any { !it.isPlayable }, "a free account sees locked techniques")
        val admin = DemoBackend(asAdmin = true).techniques(null, null, null).items
        assertTrue(admin.all { it.isPlayable }, "admin opens every technique")
        assertTrue(admin.any { it.accessTier == AccessTier.ELITE })
    }

    @Test
    fun everyPositionListsItsTechniquesBySlug() = runTest {
        val demo = DemoBackend(asAdmin = true)
        for (slug in Curriculum.POSITION_NAMES.keys) {
            val items = demo.techniques(null, null, null, positionSlug = slug).items
            assertTrue(items.isNotEmpty(), "$slug has no techniques")
            assertTrue(items.all { it.position?.slug == slug }, "$slug lists another position's technique")
        }
        // Hand-written as "De La Riva Guard"; filed under the seed's slug like the curriculum.
        val dlr = demo.techniques(null, null, null, positionSlug = "de-la-riva").items
        assertTrue(dlr.any { it.slug == "berimbolo" })
        assertTrue(dlr.size >= 30, "de-la-riva has ${dlr.size}")
    }

    @Test
    fun searchFindsTheNewSubmissions() = runTest {
        val demo = DemoBackend(asAdmin = true)
        assertTrue(demo.techniques("tarikoplata", null, null).items.isNotEmpty())
        assertTrue(demo.techniques("heel hook", TechniqueType.SUBMISSION, null).items.size >= 3)
    }

    @Test
    fun everyExerciseIsInTheAppAndLinksToRealTechniques() {
        val exercises = Curriculum.exercises
        assertEquals(CurriculumData.EXERCISE_COUNT, exercises.size)
        val slugs = Curriculum.techniques.map { it.slug }.toSet()
        val linked = exercises.flatMap { it.techniques }
        assertTrue(linked.size >= 200, "links: ${linked.size}")
        assertTrue(linked.all { it in slugs }, "unknown: ${linked.filterNot { it in slugs }.take(5)}")
    }

    @Test
    fun aTechniqueListsTheExercisesWrittenForIt() = runTest {
        val drills = DemoBackend().trainingDrills(techniqueSlug = "armbar-from-closed-guard")
        assertTrue(drills.size >= 2)
        assertTrue(drills.all { "armbar-from-closed-guard" in it.techniques })
    }

    @Test
    fun aPositionSessionWarmsUpForItsOwnTechniques() = runTest {
        val plan = DemoBackend(asAdmin = true).generatePlan(
            GeneratePlanInput(PlanGoal.POSITION, "mount", 60, DrillMode.PARTNER, Ruleset.BOTH, seed = 3),
        )
        val blocks = plan.sessions.single().blocks
        val picked = blocks.filter { it.kind == "technique" }.mapNotNull { it.slug }.toSet()
        val firstWarmup = Curriculum.exercises.first { it.slug == blocks.first { b -> b.phase == PlanPhase.WARMUP }.slug }
        assertTrue(firstWarmup.techniques.any { it in picked } || firstWarmup.positions.contains("mount"),
            "warm-up ${firstWarmup.slug} is not for ${picked}")
    }
}
