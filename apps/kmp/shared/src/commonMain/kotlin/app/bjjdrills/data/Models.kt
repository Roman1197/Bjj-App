package app.bjjdrills.data

import kotlinx.serialization.Serializable

// Mirrors packages/shared, the API's contract. Field names match the JSON exactly; anything the
// app does not read is left out, and unknown fields are ignored when decoding.

@Serializable enum class AccessTier { FREE, PRO, ELITE }
@Serializable enum class AcademyRole { OWNER, COACH, ATHLETE }
@Serializable enum class Ruleset { GI, NOGI, BOTH }
@Serializable enum class Level { FUNDAMENTAL, INTERMEDIATE, ADVANCED }
@Serializable enum class Belt { WHITE, BLUE, PURPLE, BROWN, BLACK, CORAL, RED }
@Serializable enum class AssignmentStatus { ASSIGNED, IN_PROGRESS, COMPLETED, SKIPPED }
@Serializable enum class AttendanceStatus { PRESENT, LATE, ABSENT, EXCUSED }

@Serializable
enum class TechniqueType {
    SUBMISSION, SWEEP, PASS, ESCAPE, TAKEDOWN, GUARD, CONTROL, TRANSITION, DRILL, CONCEPT
}

/** Tiers are ordered, not flags: every gate is one comparison. */
fun AccessTier.atLeast(required: AccessTier): Boolean = ordinal >= required.ordinal

/** LATE still made the class. */
fun AttendanceStatus?.countsAsAttended(): Boolean =
    this == AttendanceStatus.PRESENT || this == AttendanceStatus.LATE

// ─────────────────────────────── Auth ───────────────────────────────

@Serializable
data class AuthTokens(val accessToken: String, val refreshToken: String, val expiresIn: Int = 900)

@Serializable data class LoginInput(val email: String, val password: String)

@Serializable
data class RegisterInput(
    val email: String,
    val password: String,
    val displayName: String,
    val belt: Belt = Belt.WHITE,
    val timezone: String = "UTC",
)

/** Step one of a forgotten password. [locale] picks the email's language. */
@Serializable data class ForgotPasswordInput(val email: String, val locale: String)

/** Step two: the six digits from the email and the new password. Signs the user in. */
@Serializable data class ResetPasswordInput(val email: String, val code: String, val password: String)

/** A provider's ID token, checked by the server against the provider's keys. */
@Serializable
data class SocialLoginInput(val provider: String, val idToken: String, val displayName: String? = null)

@Serializable data class RefreshInput(val refreshToken: String)

@Serializable
data class MeResponse(
    val id: String,
    val email: String,
    /** USER, CREATOR or ADMIN. Admins see all content and every academy's coach tools. */
    val role: String = "USER",
    val profile: Profile,
    val academies: List<MyAcademy> = emptyList(),
    val entitlement: Entitlement,
) {
    @Serializable
    data class Profile(
        val displayName: String,
        val avatarUrl: String? = null,
        val belt: Belt = Belt.WHITE,
        val stripes: Int = 0,
        val timezone: String = "UTC",
    )

    @Serializable
    data class MyAcademy(val id: String, val name: String, val slug: String, val role: AcademyRole)

    @Serializable
    data class Entitlement(
        val tier: AccessTier = AccessTier.FREE,
        val expiresAt: String? = null,
        val unlockedProgramIds: List<String> = emptyList(),
    )

    val isAdmin: Boolean get() = role == "ADMIN"

    /** Academies where this person owns or coaches; the Coach tab shows only when non-empty. */
    val coachAcademies: List<MyAcademy>
        get() = academies.filter { it.role != AcademyRole.ATHLETE }
}

// ────────────────────────────── Catalog ─────────────────────────────

/** [total] is how many match in all, when the backend knows it (the demo does). */
@Serializable data class Page<T>(val items: List<T>, val nextCursor: String? = null, val total: Int? = null)

@Serializable data class Named(val slug: String, val name: String)

@Serializable
data class TechniqueListItem(
    val id: String,
    val slug: String,
    val name: String,
    val type: TechniqueType,
    val level: Level,
    val ruleset: Ruleset,
    val position: Named? = null,
    val durationSeconds: Int? = null,
    val accessTier: AccessTier,
    val isPlayable: Boolean,
    val unlocksAt: String? = null,
)

@Serializable
data class TechniqueDetail(
    val id: String,
    val slug: String,
    val name: String,
    val type: TechniqueType,
    val level: Level,
    val ruleset: Ruleset,
    val position: Named? = null,
    val accessTier: AccessTier,
    val isPlayable: Boolean,
    val unlocksAt: String? = null,
    val summary: String? = null,
    val body: String? = null,
    val keyDetails: List<String> = emptyList(),
    val commonMistakes: List<String> = emptyList(),
    val aliases: List<String> = emptyList(),
    val related: List<Related> = emptyList(),
    val videoId: String? = null,
) {
    @Serializable
    data class Related(val kind: String, val technique: RelatedTechnique)

    @Serializable
    data class RelatedTechnique(
        val id: String,
        val slug: String,
        val name: String,
        val type: TechniqueType,
        val isPlayable: Boolean,
    )
}

@Serializable
data class ProgramListItem(
    val id: String,
    val slug: String,
    val title: String,
    val subtitle: String? = null,
    val level: Level,
    val ruleset: Ruleset,
    val accessTier: AccessTier,
    val moduleCount: Int = 0,
    val coach: String? = null,
    val isUnlocked: Boolean,
    val unlocksAt: String? = null,
)

@Serializable
data class ProgramLesson(
    val id: String,
    val title: String,
    val drillReps: Int? = null,
    val drillMinutes: Int? = null,
    val durationSeconds: Int? = null,
    val technique: LessonTechnique? = null,
    val videoId: String? = null,
    val isUnlocked: Boolean,
    val isPreview: Boolean = false,
    val notes: String? = null,
    val isCompleted: Boolean = false,
) {
    @Serializable data class LessonTechnique(val slug: String, val name: String, val type: TechniqueType)
}

@Serializable
data class ProgramModule(
    val id: String,
    val title: String,
    val summary: String? = null,
    val lessons: List<ProgramLesson>,
)

@Serializable
data class ProgramDetail(
    val id: String,
    val slug: String,
    val title: String,
    val subtitle: String? = null,
    val description: String? = null,
    val level: Level,
    val ruleset: Ruleset,
    val accessTier: AccessTier,
    val isUnlocked: Boolean,
    val unlocksAt: String? = null,
    val coach: Person? = null,
    val enrollment: Enrollment? = null,
    val modules: List<ProgramModule>,
) {
    @Serializable data class Person(val id: String, val displayName: String)

    @Serializable
    data class Enrollment(val startedAt: String, val completedAt: String? = null, val lastLessonId: String? = null)

    val lessons: List<ProgramLesson> get() = modules.flatMap { it.lessons }
    val completedCount: Int get() = lessons.count { it.isCompleted }

    /** The lesson "Continue" opens: the first unfinished one the user can play. */
    val nextLesson: ProgramLesson?
        get() {
            val playable = lessons.filter { it.isUnlocked }
            return playable.firstOrNull { !it.isCompleted } ?: playable.firstOrNull()
        }
}

@Serializable data class LessonProgressInput(val secondsWatched: Int, val completed: Boolean)

// ───────────────────────────── Training ─────────────────────────────

@Serializable
data class TrainingStats(
    val totalSessions: Int = 0,
    val totalMinutes: Int = 0,
    val currentStreakWeeks: Int = 0,
    val sessionsThisWeek: Int = 0,
)

@Serializable
data class CreateTrainingSessionInput(
    val date: String,
    val minutes: Int,
    val ruleset: Ruleset,
    val rounds: Int = 0,
)

@Serializable
data class AthleteAssignment(
    val id: String,
    val message: String? = null,
    val dueAt: String? = null,
    val isOverdue: Boolean = false,
    val myStatus: AssignmentStatus,
    val scope: String,
    val coach: Coach,
    val content: Content,
) {
    @Serializable data class Coach(val displayName: String)

    @Serializable data class Content(val kind: String, val slug: String, val title: String)
}

@Serializable data class UpdateAssignmentInput(val status: AssignmentStatus)

// ────────────────────────────── Coaching ────────────────────────────

@Serializable
data class CreateAcademyInput(
    val name: String,
    val slug: String,
    val city: String? = null,
    val timezone: String? = null,
)

@Serializable data class CreatedAcademy(val id: String, val name: String, val slug: String)

@Serializable
data class AcademyDetail(
    val id: String,
    val name: String,
    val slug: String,
    val city: String? = null,
    val inviteCode: String,
    val myRole: AcademyRole,
    val memberCount: Int,
    val coachCount: Int,
)

/** Every academy on the platform, as an admin's picker lists them. */
@Serializable
data class AdminAcademy(val id: String, val name: String, val slug: String, val city: String? = null, val memberCount: Int = 0)

@Serializable
data class RosterEntry(
    val userId: String,
    val displayName: String,
    val belt: Belt,
    val stripes: Int = 0,
    val role: AcademyRole,
    val joinedAt: String,
    val totalSessions: Int = 0,
    val sessionsLast30Days: Int = 0,
    val minutesLast30Days: Int = 0,
    val openAssignments: Int = 0,
    val lastTrainedAt: String? = null,
)

enum class RosterSort(val query: String) {
    ACTIVITY("activity"),
    NAME("name"),
    BELT("belt"),
    JOINED("joined"),
}

@Serializable
data class AttendanceSummary(
    val classesHeld: Int = 0,
    val attended: Int = 0,
    val excused: Int = 0,
    val rate: Double = 0.0,
    val lastAttendedAt: String? = null,
    val streak: Int = 0,
)

@Serializable
data class AthleteDetail(
    val userId: String,
    val displayName: String,
    val belt: Belt,
    val stripes: Int = 0,
    val role: AcademyRole,
    val joinedAt: String,
    val stats: Stats,
    val attendance: AttendanceSummary = AttendanceSummary(),
    val recentSessions: List<Session> = emptyList(),
    val assignments: List<Assignment> = emptyList(),
    val programs: List<ProgramProgress> = emptyList(),
) {
    @Serializable
    data class Stats(
        val totalSessions: Int = 0,
        val totalMinutes: Int = 0,
        val sessionsLast30Days: Int = 0,
        val lastTrainedAt: String? = null,
        val lessonsCompleted: Int = 0,
    )

    @Serializable
    data class Session(val id: String, val date: String, val minutes: Int, val ruleset: Ruleset, val rounds: Int = 0)

    @Serializable
    data class Assignment(
        val id: String,
        val title: String,
        val status: AssignmentStatus,
        val dueAt: String? = null,
        val isOverdue: Boolean = false,
    )

    @Serializable
    data class ProgramProgress(val programId: String, val title: String, val lessonsCompleted: Int, val lessonTotal: Int)
}

@Serializable
data class AssignableAthlete(val userId: String, val displayName: String, val belt: Belt)

@Serializable
data class CoachAssignment(
    val id: String,
    val message: String? = null,
    val dueAt: String? = null,
    val createdAt: String,
    val isOverdue: Boolean = false,
    val target: Target,
    val content: Content,
    val completion: Completion,
) {
    /** `kind` is "athlete" (with displayName) or "academy" (with name). */
    @Serializable
    data class Target(val kind: String, val displayName: String? = null, val name: String? = null)

    @Serializable data class Content(val kind: String, val slug: String, val title: String)

    @Serializable data class Completion(val completed: Int, val total: Int)
}

enum class AssignmentFilter(val query: String) {
    OPEN("open"),
    COMPLETED("completed"),
    ALL("all"),
}

@Serializable
data class CreateAssignmentInput(
    val athleteId: String? = null,
    val academyId: String? = null,
    val programId: String? = null,
    val techniqueId: String? = null,
    val message: String? = null,
)

@Serializable data class Created(val id: String)

// ───────────────────────────── Attendance ───────────────────────────

@Serializable
data class CreateClassInput(val ruleset: Ruleset, val durationMinutes: Int = 60)

@Serializable
data class ClassSessionSummary(
    val id: String,
    val title: String,
    val startsAt: String,
    val durationMinutes: Int,
    val ruleset: Ruleset,
    val attended: Int = 0,
    val absent: Int = 0,
    val unmarked: Int = 0,
    val rosterSize: Int = 0,
)

@Serializable
data class AttendanceRow(
    val userId: String,
    val displayName: String,
    val belt: Belt,
    val stripes: Int = 0,
    val status: AttendanceStatus? = null,
    val recentAttended: Int = 0,
    val recentTotal: Int = 0,
)

@Serializable data class ClassAttendance(val session: ClassSessionSummary, val rows: List<AttendanceRow>)

@Serializable data class AttendanceEntry(val userId: String, val status: AttendanceStatus?)

@Serializable data class MarkAttendanceInput(val entries: List<AttendanceEntry>)

@Serializable
data class TimetableSlot(
    val id: String,
    val title: String,
    /** ISO weekday: 1 = Monday … 7 = Sunday. */
    val weekday: Int,
    /** Minutes past local midnight in the academy's zone. */
    val startMinute: Int,
    val durationMinutes: Int,
    val ruleset: Ruleset,
)

@Serializable data class Timetable(val timezone: String? = null, val slots: List<TimetableSlot>)

@Serializable
data class TimetableSlotInput(
    val weekday: Int,
    val startMinute: Int,
    val durationMinutes: Int,
    val ruleset: Ruleset,
    val title: String? = null,
)

@Serializable
data class TimetableOccurrence(
    val slot: TimetableSlot,
    val startsAt: String,
    val classId: String? = null,
    val attended: Int = 0,
)

@Serializable data class TimetableDay(val date: String, val timezone: String, val classes: List<TimetableOccurrence>)

@Serializable data class TimezoneInput(val timezone: String)

@Serializable data class OpenedClass(val id: String, val created: Boolean)

@Serializable class EmptyBody
