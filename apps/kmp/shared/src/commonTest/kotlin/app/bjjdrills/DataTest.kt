package app.bjjdrills

import app.bjjdrills.data.AccessTier
import app.bjjdrills.data.ApiJson
import app.bjjdrills.data.AttendanceEntry
import app.bjjdrills.data.AttendanceStatus
import app.bjjdrills.data.DemoBackend
import app.bjjdrills.data.MeResponse
import app.bjjdrills.data.normalizeServerUrl
import app.bjjdrills.util.formatMinute
import app.bjjdrills.util.parseTime
import kotlinx.coroutines.test.runTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class TimeTest {
    @Test
    fun readsTheWaysCoachesWriteATime() {
        assertEquals(1110, parseTime("18:30"))
        assertEquals(1110, parseTime("1830"))
        assertEquals(1110, parseTime("18h30"))
        assertEquals(390, parseTime("6:30"))
        assertEquals(420, parseTime(" 7 "))
    }

    @Test
    fun refusesWhatIsNotATime() {
        assertNull(parseTime(""))
        assertNull(parseTime("evening"))
        assertNull(parseTime("24:00"))
        assertNull(parseTime("18:60"))
    }

    @Test
    fun formatsAndRoundTrips() {
        assertEquals("01:05", formatMinute(65))
        for (minute in listOf(0, 59, 390, 1110, 1439)) assertEquals(minute, parseTime(formatMinute(minute)))
    }
}

class ServerUrlTest {
    @Test
    fun addsSchemeAndApiPath() {
        assertEquals("http://192.168.1.10:3000/v1", normalizeServerUrl("192.168.1.10:3000"))
        assertEquals("http://192.168.1.10:3000/v1", normalizeServerUrl(" http://192.168.1.10:3000/ "))
    }

    @Test
    fun keepsAFullUrl() {
        assertEquals("https://api.example.com/v1", normalizeServerUrl("https://api.example.com/v1"))
    }
}

class JsonTest {
    @Test
    fun readsTheMeResponseAndIgnoresFieldsTheAppDoesNotUse() {
        val me = ApiJson.decodeFromString<MeResponse>(
            """{"id":"u1","email":"a@b.c","role":"USER",
               "profile":{"displayName":"Ana","avatarUrl":null,"belt":"BLUE","stripes":2,"prefersGi":true,"timezone":"UTC"},
               "academies":[{"id":"x","name":"Gym","slug":"gym","role":"COACH"}],
               "entitlement":{"tier":"PRO","expiresAt":null,"unlockedProgramIds":[]}}""",
        )
        assertEquals("Ana", me.profile.displayName)
        assertEquals(AccessTier.PRO, me.entitlement.tier)
        assertEquals(1, me.coachAcademies.size)
    }
}

class DemoBackendTest {
    @Test
    fun locksPaidTechniquesUntilTheUpgrade() = runTest {
        val demo = DemoBackend()
        assertFalse(demo.technique("knee-cut-pass").isPlayable)
        assertTrue(demo.technique("armbar-from-closed-guard").isPlayable)
        demo.demoUpgrade(AccessTier.PRO)
        assertTrue(demo.technique("knee-cut-pass").isPlayable)
    }

    @Test
    fun earlyAccessOpensForEliteFirst() = runTest {
        val demo = DemoBackend()
        demo.demoUpgrade(AccessTier.PRO)
        val forPro = demo.technique("berimbolo")
        assertFalse(forPro.isPlayable)
        assertTrue(forPro.unlocksAt != null)
        demo.demoUpgrade(AccessTier.ELITE)
        assertTrue(demo.technique("berimbolo").isPlayable)
    }

    @Test
    fun aLockedProgramStillShowsItsFreeSample() = runTest {
        val program = DemoBackend().program("closed-guard-fundamentals")
        assertFalse(program.isUnlocked)
        assertEquals(1, program.lessons.count { it.isUnlocked })
        assertNull(program.lessons.first { !it.isUnlocked }.notes)
    }

    @Test
    fun openingTodaysSlotTwiceGivesOneClass() = runTest {
        val demo = DemoBackend()
        val academy = demo.me().academies.first().id
        val today = demo.timetableToday(academy)
        assertTrue(today.classes.isNotEmpty())
        val slot = today.classes.first().slot.id
        val first = demo.openSlot(academy, slot)
        assertEquals(first, demo.openSlot(academy, slot))
        assertEquals(first, demo.timetableToday(academy).classes.first().classId)
    }

    @Test
    fun clearingAMarkReturnsTheAthleteToUnmarked() = runTest {
        val demo = DemoBackend()
        val academy = demo.me().academies.first().id
        val classId = demo.classes(academy).first().id
        val someone = demo.classAttendance(academy, classId).rows.first().userId
        demo.markAttendance(academy, classId, listOf(AttendanceEntry(someone, AttendanceStatus.PRESENT)))
        assertEquals(AttendanceStatus.PRESENT, demo.classAttendance(academy, classId).rows.first { it.userId == someone }.status)
        demo.markAttendance(academy, classId, listOf(AttendanceEntry(someone, null)))
        assertNull(demo.classAttendance(academy, classId).rows.first { it.userId == someone }.status)
    }

    @Test
    fun theAdminSeesEverythingAndReachesGymsWithoutBelongingToThem() = runTest {
        val admin = DemoBackend(asAdmin = true)
        val me = admin.me()
        assertTrue(me.isAdmin)
        assertEquals(AccessTier.ELITE, me.entitlement.tier)
        assertTrue(me.academies.isEmpty())
        assertTrue(admin.technique("heel-hook-from-ashi-garami").isPlayable)
        assertTrue(admin.technique("berimbolo").isPlayable) // early access too
        val gym = admin.allAcademies().first()
        assertTrue(admin.roster(gym.id, app.bjjdrills.data.RosterSort.NAME, false).isNotEmpty())
    }

    @Test
    fun onlyAnAdminCanListEveryAcademy() = runTest {
        val failure = runCatching { DemoBackend().allAcademies() }.exceptionOrNull()
        assertEquals(403, (failure as? app.bjjdrills.data.ApiException)?.status)
    }

    @Test
    fun loggingASessionMovesTheStats() = runTest {
        val demo = DemoBackend()
        val before = demo.trainingStats()
        demo.logSession(app.bjjdrills.data.CreateTrainingSessionInput(app.bjjdrills.util.now().toString(), 60, app.bjjdrills.data.Ruleset.GI, 4))
        val after = demo.trainingStats()
        assertEquals(before.totalSessions + 1, after.totalSessions)
        assertEquals(before.sessionsThisWeek + 1, after.sessionsThisWeek)
    }
}
