package app.bjjdrills.data

import app.bjjdrills.i18n.S

/**
 * Everything the app asks of a server. Two implementations: [HttpBackend] talks to the real API,
 * and [DemoBackend] answers from built-in data, so the app can be explored with no server.
 * Screens only ever see this interface.
 */
interface Backend {
    /** Shown in the Me tab: "Demo data" or the server's address. */
    val label: String
    val isDemo: Boolean

    suspend fun me(): MeResponse
    suspend fun signOut()
    suspend fun deleteAccount()

    /** [positionSlug] narrows to one position's techniques (the API's `positionSlug` filter). */
    suspend fun techniques(query: String?, type: TechniqueType?, cursor: String?, positionSlug: String? = null): Page<TechniqueListItem>
    suspend fun technique(slug: String): TechniqueDetail
    suspend fun programs(): List<ProgramListItem>
    suspend fun program(slug: String): ProgramDetail
    suspend fun enroll(programId: String)
    suspend fun completeLesson(lessonId: String)

    suspend fun trainingStats(): TrainingStats
    suspend fun logSession(input: CreateTrainingSessionInput)
    suspend fun myAssignments(): List<AthleteAssignment>
    suspend fun setAssignmentStatus(assignmentId: String, status: AssignmentStatus)

    /**
     * The drill animations as drills.json text, from the server's admin-managed library. Null:
     * use the ones built into the app (the demo, or a server that has none).
     */
    suspend fun drillLibrary(): String? = null

    /** Content translations edited on the admin site, keyed by the English text. */
    suspend fun contentTranslations(language: app.bjjdrills.i18n.Language): Map<String, String> = emptyMap()

    // ─────────── Training engine: warm-ups, drills, and the session builder ───────────
    // Defaults refuse, so a backend without the feature says so instead of failing to build.

    /**
     * Warm-ups, mobility and drills; [positionSlug] narrows to the ones that suit it, and
     * [techniqueSlug] to the ones written for that technique.
     */
    suspend fun trainingDrills(
        category: DrillCategory? = null,
        positionSlug: String? = null,
        techniqueSlug: String? = null,
    ): List<TrainingDrillItem> = emptyList()

    /** A session, or with [GeneratePlanInput.weeks] a multi-week cycle (Pro). Not saved. */
    suspend fun generatePlan(input: GeneratePlanInput): Plan = throw ApiException(501, S.somethingWrong)

    /** Saving is Pro: a FREE account gets UPGRADE_REQUIRED. */
    suspend fun savePlan(input: SavePlanInput): Plan = throw ApiException(501, S.somethingWrong)
    suspend fun plans(): List<PlanListItem> = emptyList()
    suspend fun plan(id: String): Plan = throw ApiException(404, S.somethingWrong)
    suspend fun deletePlan(id: String) {}

    /** Marks a saved plan's session done and writes it to the training log. */
    suspend fun completePlanSession(sessionId: String, input: CompletePlanSessionInput) {}

    suspend fun createAcademy(input: CreateAcademyInput): CreatedAcademy

    /** Admins only: every academy on the platform. */
    suspend fun allAcademies(): List<AdminAcademy>
    suspend fun academy(academyId: String): AcademyDetail
    suspend fun roster(academyId: String, sort: RosterSort, inactiveOnly: Boolean): List<RosterEntry>
    suspend fun assignableAthletes(academyId: String): List<AssignableAthlete>
    suspend fun athlete(academyId: String, athleteId: String): AthleteDetail
    suspend fun coachAssignments(academyId: String, filter: AssignmentFilter): List<CoachAssignment>
    suspend fun createAssignment(input: CreateAssignmentInput)

    suspend fun classes(academyId: String): List<ClassSessionSummary>
    suspend fun createClass(academyId: String, input: CreateClassInput): String
    suspend fun classAttendance(academyId: String, classId: String): ClassAttendance
    suspend fun markAttendance(academyId: String, classId: String, entries: List<AttendanceEntry>)
    suspend fun deleteClass(academyId: String, classId: String)

    suspend fun timetable(academyId: String): Timetable
    suspend fun setTimezone(academyId: String, timezone: String)
    suspend fun addSlot(academyId: String, input: TimetableSlotInput)
    suspend fun removeSlot(academyId: String, slotId: String)
    suspend fun timetableToday(academyId: String): TimetableDay
    suspend fun openSlot(academyId: String, slotId: String): String

    /** Demo only: what a purchase would do. The real app buys through the stores. */
    suspend fun demoUpgrade(tier: AccessTier) {}
}

/**
 * A refusal from the API, with its message ready to show. [code] carries the API's machine
 * reason where it gave one: UPGRADE_REQUIRED opens the paywall, EARLY_ACCESS_ONLY shows a date.
 */
class ApiException(
    val status: Int,
    override val message: String,
    val code: String? = null,
) : Exception(message) {
    val isUnreachable: Boolean get() = status == 0
    val needsUpgrade: Boolean get() = code == "UPGRADE_REQUIRED"
}

/** The words a person should see for any failure. */
fun Throwable.friendlyMessage(): String = when (this) {
    is ApiException -> message
    else -> message?.takeIf { it.isNotBlank() } ?: app.bjjdrills.i18n.S.somethingWrong
}
