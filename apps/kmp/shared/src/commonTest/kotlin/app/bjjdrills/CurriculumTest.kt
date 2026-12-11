package app.bjjdrills

import app.bjjdrills.data.AccessTier
import app.bjjdrills.data.Curriculum
import app.bjjdrills.data.CurriculumData
import app.bjjdrills.data.DemoBackend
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
    fun searchFindsTheNewSubmissions() = runTest {
        val demo = DemoBackend(asAdmin = true)
        assertTrue(demo.techniques("tarikoplata", null, null).items.isNotEmpty())
        assertTrue(demo.techniques("heel hook", TechniqueType.SUBMISSION, null).items.size >= 3)
    }
}
