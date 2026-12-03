package app.bjjdrills

import app.bjjdrills.data.AccessTier
import app.bjjdrills.data.ApiException
import app.bjjdrills.data.ApiJson
import app.bjjdrills.data.CompletePlanSessionInput
import app.bjjdrills.data.DemoBackend
import app.bjjdrills.data.DrillCategory
import app.bjjdrills.data.DrillMode
import app.bjjdrills.data.GeneratePlanInput
import app.bjjdrills.data.Plan
import app.bjjdrills.data.PlanGoal
import app.bjjdrills.data.PlanKind
import app.bjjdrills.data.PlanPhase
import app.bjjdrills.data.Ruleset
import app.bjjdrills.data.SavePlanInput
import app.bjjdrills.data.TechniqueType
import app.bjjdrills.data.asPlan
import app.bjjdrills.i18n.Language
import app.bjjdrills.i18n.allTrainingStrings
import kotlinx.coroutines.test.runTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

class TrainingTest {
    private fun input(
        minutes: Int = 60,
        mode: DrillMode = DrillMode.PARTNER,
        goal: PlanGoal = PlanGoal.GENERAL,
        position: String? = null,
        weeks: Int? = null,
    ) = GeneratePlanInput(goal, position, minutes, mode, Ruleset.BOTH, seed = 11, weeks = weeks, sessionsPerWeek = weeks?.let { 3 })

    @Test
    fun aDemoSessionFillsItsMinutesInPhaseOrder() = runTest {
        val demo = DemoBackend()
        for (minutes in listOf(15, 30, 45, 60, 90)) {
            val plan = demo.generatePlan(input(minutes))
            val blocks = plan.sessions.single().blocks
            val seconds = blocks.sumOf { it.seconds }
            assertTrue(kotlin.math.abs(seconds - minutes * 60) <= 120, "$minutes min gave $seconds s")
            val order = blocks.map { it.phase.ordinal }
            assertEquals(order.sorted(), order, "phases out of order for $minutes min")
            assertEquals(PlanPhase.WARMUP, blocks.first().phase)
        }
    }

    @Test
    fun soloSessionsHaveNoSparringAndOnlyShadowableTechniques() = runTest {
        val plan = DemoBackend().generatePlan(input(mode = DrillMode.SOLO))
        val blocks = plan.sessions.single().blocks
        assertTrue(blocks.none { it.phase == PlanPhase.SITUATIONAL })
        val shadowable = setOf(TechniqueType.ESCAPE, TechniqueType.GUARD, TechniqueType.TRANSITION, TechniqueType.DRILL)
        assertTrue(blocks.mapNotNull { it.techniqueType }.all { it in shadowable })
    }

    @Test
    fun aFreeSessionShowsAtMostOneLockedTechnique() = runTest {
        val plan = DemoBackend().generatePlan(input(minutes = 90))
        assertTrue(plan.lockedBlocks <= 1, "locked: ${plan.lockedBlocks}")
    }

    @Test
    fun cyclesAndSavingArePro() = runTest {
        val demo = DemoBackend()
        val cycle = assertFailsWith<ApiException> { demo.generatePlan(input(weeks = 4)) }
        assertTrue(cycle.needsUpgrade)
        val session = demo.generatePlan(input())
        val save = assertFailsWith<ApiException> { demo.savePlan(SavePlanInput.of(session)) }
        assertTrue(save.needsUpgrade)
    }

    @Test
    fun proSavesACycleAndCompletingASessionLogsIt() = runTest {
        val demo = DemoBackend()
        demo.demoUpgrade(AccessTier.PRO)
        val cycle = demo.generatePlan(input(weeks = 2))
        assertEquals(PlanKind.CYCLE, cycle.kind)
        assertEquals(6, cycle.sessions.size)

        val before = demo.trainingStats().totalSessions
        val saved = demo.savePlan(SavePlanInput.of(cycle))
        val first = saved.sessions.first()
        demo.completePlanSession(first.id!!, CompletePlanSessionInput())
        assertEquals(before + 1, demo.trainingStats().totalSessions)
        assertEquals(1, demo.plans().single().sessionsDone)
        assertFailsWith<ApiException> { demo.completePlanSession(first.id!!, CompletePlanSessionInput()) }
    }

    @Test
    fun theSameSeedGivesTheSameSession() = runTest {
        val demo = DemoBackend()
        assertEquals(demo.generatePlan(input()), demo.generatePlan(input()))
    }

    @Test
    fun anExerciseBecomesAOneBlockSession() = runTest {
        val warmup = DemoBackend().trainingDrills(DrillCategory.WARMUP).first()
        val plan = warmup.asPlan()
        assertEquals(1, plan.sessions.single().blocks.size)
        assertEquals(warmup.totalSeconds, plan.sessions.single().blocks.single().seconds)
    }

    @Test
    fun readsAPlanAsTheApiSendsIt() {
        val json = """
            {"id":null,"title":"Half Guard · 45 min","kind":"SESSION","goal":"POSITION",
             "position":{"slug":"half-guard","name":"Half Guard"},"minutes":45,"weeks":1,"sessionsPerWeek":1,
             "mode":"PARTNER","ruleset":"BOTH","belt":"WHITE","seed":5,"createdAt":null,"lockedBlocks":0,
             "sessions":[{"id":null,"week":1,"day":1,"title":"Half Guard · 45 min","minutes":45,"completedAt":null,
               "blocks":[{"phase":"WARMUP","kind":"custom","slug":null,"title":"General warm-up","seconds":480,
                 "rounds":1,"workSeconds":480,"restSeconds":0,"perSide":false,"reps":null,"note":null,
                 "techniqueType":null,"animationSlug":null,"accessTier":"FREE","isPlayable":true,"extra":"ignored"}]}]}
        """.trimIndent()
        val plan = ApiJson.decodeFromString(Plan.serializer(), json)
        assertEquals("half-guard", plan.position?.slug)
        assertEquals(480, plan.sessions.single().blocks.single().seconds)
    }

    @Test
    fun everyLanguageHasTheTrainingText() {
        assertEquals(Language.entries.toSet(), allTrainingStrings.keys)
        for ((language, t) in allTrainingStrings) {
            listOf(t.buildTitle, t.generate, t.finishAndLog, t.lockedInPlan(2), t.cycleOption(4, 3), t.roundOf(1, 3), t.duration(90))
                .forEach { assertTrue(it.isNotBlank(), "${language.name}: blank text") }
            PlanGoal.entries.forEach { assertTrue(t.goal(it).isNotBlank(), "${language.name}: goal $it") }
        }
    }
}
