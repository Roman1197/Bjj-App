package app.bjjdrills.data

import app.bjjdrills.i18n.localized
import app.bjjdrills.util.defaultClassTitle
import app.bjjdrills.util.deviceZone
import app.bjjdrills.util.iso
import app.bjjdrills.util.now
import kotlinx.coroutines.delay
import kotlinx.datetime.DatePeriod
import kotlinx.datetime.Instant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.LocalDateTime
import kotlinx.datetime.LocalTime
import kotlinx.datetime.TimeZone
import kotlinx.datetime.minus
import kotlinx.datetime.toInstant
import kotlinx.datetime.toLocalDateTime
import kotlin.time.Duration.Companion.days

/**
 * A complete, believable gym held in memory, so the app can be explored with no server. It
 * follows the API's rules (tier locks, early access, attendance counting, the timetable's
 * "today") so what you see here is what a real account sees. Resets when the app closes.
 */
class DemoBackend(
    /**
     * Explore as a platform admin: every plan unlocked, early access included, and no academy
     * of your own, so Demo Academy is reached the way an admin reaches any gym.
     */
    private val asAdmin: Boolean = false,
    private val zone: TimeZone = deviceZone(),
) : Backend {
    override val label: String = if (asAdmin) "Demo data, as admin" else "Demo data"
    override val isDemo: Boolean = true

    private val me = "me"
    private val academyId = "demo-academy"
    /** The demo user's plan. Named apart from Tech.tier so the lock checks cannot mix them up. */
    private var userTier = if (asAdmin) AccessTier.ELITE else AccessTier.FREE
    private var nextId = 1
    private fun id(prefix: String) = "$prefix-${nextId++}"

    /** A touch of latency, so loading states show as they would against a server. */
    private suspend fun pause() = delay(150)

    // ───────────────────────────── People ─────────────────────────────

    private data class Member(
        val id: String,
        val name: String,
        val belt: Belt,
        val stripes: Int,
        val role: AcademyRole,
        val joinedDaysAgo: Int,
        val trainedDaysAgo: List<Int>,
    )

    private val members = mutableListOf(
        Member(me, "Demo Coach", Belt.BROWN, 2, AcademyRole.OWNER, 400, listOf(1, 3, 6, 8, 10, 15)),
        Member("ana", "Ana Souza", Belt.BLACK, 1, AcademyRole.COACH, 380, listOf(0, 2, 4, 7)),
        Member("bruno", "Bruno Silva", Belt.WHITE, 2, AcademyRole.ATHLETE, 120, listOf(1, 2, 5, 7, 9, 12, 14, 16, 20)),
        Member("carla", "Carla Mendes", Belt.BLUE, 1, AcademyRole.ATHLETE, 300, listOf(3, 6, 10, 13, 17, 24, 27)),
        Member("diego", "Diego Ramos", Belt.WHITE, 0, AcademyRole.ATHLETE, 9, emptyList()),
        Member("erin", "Erin Walsh", Belt.PURPLE, 3, AcademyRole.ATHLETE, 700, listOf(18, 25, 33)),
        Member("felix", "Felix Okafor", Belt.WHITE, 4, AcademyRole.ATHLETE, 200, listOf(6, 9, 13, 19)),
        Member("grace", "Grace Liu", Belt.BLUE, 0, AcademyRole.ATHLETE, 150, listOf(2, 4, 5, 8, 11, 12, 15, 18)),
        Member("hiro", "Hiro Tanaka", Belt.BROWN, 1, AcademyRole.ATHLETE, 900, listOf(25, 29)),
    )

    private val athletes get() = members.filter { it.role == AcademyRole.ATHLETE }
    private fun member(id: String) = members.first { it.id == id }
    private fun daysAgo(days: Int) = (now() - days.days).toString()

    // ───────────────────────────── Catalog ────────────────────────────

    /** Text is written in English and shown in the current language (see i18n/Content.kt). */
    private class Tech(
        val slug: String,
        val nameEn: String,
        val type: TechniqueType,
        val level: Level,
        val ruleset: Ruleset,
        val positionEn: String,
        val tier: AccessTier,
        val summaryEn: String,
        val detailsEn: List<String>,
        val mistakesEn: List<String>,
        val related: List<String> = emptyList(),
        /** For early-access items: when everyone at [tier] can open it; ELITE gets it now. */
        val opensInDays: Int? = null,
        /** Position and numbered steps, as the API's `body`; from the curriculum. */
        val body: String? = null,
    ) {
        val id get() = "t-$slug"
        val name get() = nameEn.localized()
        val position get() = positionEn.localized()
        val positionId get() = positionEn.lowercase().replace(' ', '-')
        val summary get() = summaryEn.localized()
        val details get() = detailsEn.map { it.localized() }
        val mistakes get() = mistakesEn.map { it.localized() }

        /** Search finds a technique by its name in English or in the language shown. */
        val searchText get() = listOf(nameEn, positionEn, name, position).joinToString(" ").lowercase()
    }

    private val handWritten = listOf(
        Tech(
            "armbar-from-closed-guard", "Armbar from Closed Guard", TechniqueType.SUBMISSION, Level.FUNDAMENTAL, Ruleset.BOTH,
            "Closed Guard", AccessTier.FREE,
            "The first submission most people learn, and still one of the most reliable from guard.",
            listOf("Break posture before you climb: a tall opponent pulls the arm out", "Angle off by putting your foot on the hip", "Pinch your knees and lift your hips, thumb pointing up"),
            listOf("Crossing the feet too early and letting them stack you", "Pulling the arm across your chest instead of lifting the hips"),
            listOf("triangle-choke-from-closed-guard", "hip-bump-sweep"),
        ),
        Tech(
            "triangle-choke-from-closed-guard", "Triangle Choke from Closed Guard", TechniqueType.SUBMISSION, Level.FUNDAMENTAL, Ruleset.BOTH,
            "Closed Guard", AccessTier.FREE,
            "When they pull the arm out of your armbar, the triangle is waiting.",
            listOf("One arm in, one arm out", "Cut the angle so your leg crosses the back of the neck", "Pull the head down before you squeeze"),
            listOf("Locking it straight on, with no angle", "Leaving the trapped arm free to posture out"),
            listOf("armbar-from-closed-guard"),
        ),
        Tech(
            "scissor-sweep", "Scissor Sweep", TechniqueType.SWEEP, Level.FUNDAMENTAL, Ruleset.GI,
            "Closed Guard", AccessTier.FREE,
            "A gi sweep that teaches you to off-balance before you kick.",
            listOf("Grip the collar and the same-side sleeve", "Shin across the belly, knee at their chest", "Pull them onto the shin, then chop the far leg"),
            listOf("Kicking before they are off-balance", "Lying flat instead of on your side"),
        ),
        Tech(
            "hip-bump-sweep", "Hip Bump Sweep", TechniqueType.SWEEP, Level.FUNDAMENTAL, Ruleset.BOTH,
            "Closed Guard", AccessTier.FREE,
            "Sit up into them when they posture, and roll into mount.",
            listOf("Sit up as they post their hands", "Post on one hand and lift the hips into their shoulder", "Overhook the arm so they cannot base"),
            listOf("Sitting up halfway and getting flattened", "Bumping without trapping the arm"),
            listOf("armbar-from-closed-guard"),
        ),
        Tech(
            "knee-cut-pass", "Knee Cut Pass", TechniqueType.PASS, Level.INTERMEDIATE, Ruleset.BOTH,
            "Half Guard", AccessTier.PRO,
            "The highest-percentage pass in modern competition, gi or no-gi.",
            listOf("Kill the underhook battle first", "Shoulder pressure into the jaw line", "Slice slowly; do not jump to the far side"),
            listOf("Cutting without controlling the far arm", "Letting them get the underhook and come up"),
            listOf("toreando-pass"),
        ),
        Tech(
            "toreando-pass", "Toreando Pass", TechniqueType.PASS, Level.FUNDAMENTAL, Ruleset.GI,
            "Open Guard", AccessTier.FREE,
            "Push the legs to one side and run around them.",
            listOf("Grip the pants at the knees", "Throw the legs to the mat, then step wide", "Land chest to chest before they turn in"),
            listOf("Standing too upright and getting pulled into guard"),
            listOf("knee-cut-pass"),
        ),
        Tech(
            "back-escape-shoulder-walk", "Back Escape: Shoulder Walk", TechniqueType.ESCAPE, Level.INTERMEDIATE, Ruleset.BOTH,
            "Back Control", AccessTier.PRO,
            "Get your shoulders to the mat on the side of the bottom hook.",
            listOf("Two-on-one the choking hand first", "Walk your shoulders toward the bottom hook", "Clear the top leg and turn in"),
            listOf("Turning to the wrong side", "Defending the choke with one hand"),
            listOf("rear-naked-choke"),
        ),
        Tech(
            "elbow-knee-escape-from-mount", "Elbow-Knee Escape from Mount", TechniqueType.ESCAPE, Level.FUNDAMENTAL, Ruleset.BOTH,
            "Mount", AccessTier.FREE,
            "Make space with frames, then shrimp your knee back inside.",
            listOf("Frame on the hip, not the chest", "Turn on your side and shrimp", "Recover half guard, then full guard"),
            listOf("Pushing with straight arms", "Staying flat on your back"),
        ),
        Tech(
            "upa-trap-and-roll", "Upa: Trap and Roll", TechniqueType.ESCAPE, Level.FUNDAMENTAL, Ruleset.BOTH,
            "Mount", AccessTier.FREE,
            "The first escape from mount: trap one side, bridge, and roll them over it.",
            listOf("Trap the wrist and the foot on the same side", "Bridge over your shoulder, toward their head", "Land inside their closed guard"),
            listOf("Trapping the arm but not the foot, so they post and stay on top"),
            listOf("elbow-knee-escape-from-mount"),
        ),
        Tech(
            "americana-from-mount", "Americana from Mount", TechniqueType.SUBMISSION, Level.FUNDAMENTAL, Ruleset.BOTH,
            "Mount", AccessTier.FREE,
            "A shoulder lock for when they push on your chest from bottom mount.",
            listOf("Pin the wrist beside their head, palm up", "Figure-four under their upper arm", "Paint the hand down toward the hip, then lift the elbow"),
            listOf("Letting the back of their hand leave the mat"),
        ),
        Tech(
            "rear-naked-choke", "Rear Naked Choke", TechniqueType.SUBMISSION, Level.FUNDAMENTAL, Ruleset.BOTH,
            "Back Control", AccessTier.FREE,
            "The highest-percentage finish in grappling.",
            listOf("Choking arm deep, elbow under the chin", "Hand to bicep, other hand behind the head", "Expand the chest; do not just squeeze the arms"),
            listOf("Choking the jaw", "Losing the hooks while you set it up"),
            listOf("back-escape-shoulder-walk"),
        ),
        Tech(
            "heel-hook-from-ashi-garami", "Heel Hook from Ashi Garami", TechniqueType.SUBMISSION, Level.ADVANCED, Ruleset.NOGI,
            "Ashi Garami", AccessTier.ELITE,
            "Control the knee line first; the finish is the easy part.",
            listOf("Hide the heel in the crook of your elbow", "Pinch the knees to control the hip", "Rotate your torso, not your arms, and do it slowly"),
            listOf("Cranking before the knee line is controlled", "Finishing fast in training"),
            listOf("single-leg-x-entry"),
        ),
        Tech(
            "double-leg-takedown", "Double Leg Takedown", TechniqueType.TAKEDOWN, Level.FUNDAMENTAL, Ruleset.BOTH,
            "Standing", AccessTier.FREE,
            "Change levels, penetrate, and drive through.",
            listOf("Level change before the shot", "Head on the outside, ear to the ribs", "Drive at an angle, not straight back"),
            listOf("Reaching from too far away", "Head down and in, where the guillotine is"),
        ),
        Tech(
            "berimbolo", "Berimbolo", TechniqueType.SWEEP, Level.ADVANCED, Ruleset.GI,
            "De La Riva Guard", AccessTier.PRO,
            "Invert under them from De La Riva and come up on the back.",
            listOf("Belt grip before you invert", "Kick the DLR hook to off-balance", "Follow the hips, not the shoulders"),
            listOf("Inverting with no grip", "Letting them square up while you spin"),
            opensInDays = 5,
        ),
        Tech(
            "kimura-from-side-control", "Kimura from Side Control", TechniqueType.SUBMISSION, Level.FUNDAMENTAL, Ruleset.BOTH,
            "Side Control", AccessTier.PRO,
            "Isolate the far arm when they frame on your neck.",
            listOf("Figure-four grip with the wrist above the elbow", "Step over the head to trap the shoulder", "Rotate toward their head"),
            listOf("Bending the arm toward the feet", "Leaving their elbow off the mat"),
        ),
        Tech(
            "single-leg-x-entry", "Single Leg X Entry", TechniqueType.GUARD, Level.INTERMEDIATE, Ruleset.NOGI,
            "Open Guard", AccessTier.PRO,
            "Get under their base and enter the legs.",
            listOf("Elevate the leg before you enter", "Outside foot on the hip, inside foot behind the knee", "Hug the leg to your chest"),
            listOf("Entering from too far away", "Letting them step over"),
            listOf("heel-hook-from-ashi-garami"),
        ),
    )

    /**
     * The hand-written techniques above, with their steps from the curriculum, followed by every
     * other curriculum technique (docs/curriculum, exported into CurriculumData.kt). Curriculum
     * techniques sit behind tiers by belt, so the demo shows locks: white belt free, blue and
     * purple Pro, brown and black Elite. As admin (and in the all-access build) all of it opens.
     */
    private val techniques: List<Tech> = run {
        val curriculum = Curriculum.techniques
        val bySlug = curriculum.associateBy { it.slug }
        val known = handWritten.map { it.slug }.toSet()
        handWritten.map { t ->
            val c = bySlug[t.slug] ?: return@map t
            Tech(t.slug, t.nameEn, t.type, t.level, t.ruleset, t.positionEn, t.tier, t.summaryEn, t.detailsEn, t.mistakesEn, t.related, t.opensInDays, c.body)
        } + curriculum.filter { it.slug !in known }.map { c ->
            Tech(
                slug = c.slug,
                nameEn = c.name,
                type = c.type,
                level = c.level,
                ruleset = c.ruleset,
                positionEn = c.position?.let { Curriculum.POSITION_NAMES[it] } ?: "General",
                tier = when (c.belt) {
                    Belt.WHITE -> AccessTier.FREE
                    Belt.BLUE, Belt.PURPLE -> AccessTier.PRO
                    else -> AccessTier.ELITE
                },
                summaryEn = "",
                detailsEn = listOf(c.goldenRule),
                mistakesEn = emptyList(),
                body = c.body,
            )
        }
    }

    private fun tech(slug: String) = techniques.firstOrNull { it.slug == slug }
        ?: throw ApiException(404, "That technique could not be found.")

    private fun Tech.unlocksAt(): String? {
        val days = opensInDays ?: return null
        return if (userTier.atLeast(AccessTier.ELITE)) null else (now() + days.days).toString()
    }

    private fun Tech.playable(): Boolean = userTier.atLeast(this.tier) && unlocksAt() == null

    private fun Tech.toListItem() = TechniqueListItem(
        id = id, slug = slug, name = name, type = type, level = level, ruleset = ruleset,
        position = Named(positionId, position), durationSeconds = 240,
        accessTier = this.tier, isPlayable = playable(), unlocksAt = unlocksAt(),
    )

    // ─────────────────────────── Programs ───────────────────────────

    private class Lesson(
        val id: String,
        val titleEn: String,
        val technique: String?,
        val reps: Int? = null,
        val minutes: Int? = null,
        val preview: Boolean = false,
        val notesEn: String,
    ) {
        val title get() = titleEn.localized()
        val notes get() = notesEn.localized()
    }

    private class Module(val id: String, val titleEn: String, val summaryEn: String, val lessons: List<Lesson>) {
        val title get() = titleEn.localized()
        val summary get() = summaryEn.localized()
    }

    private class Program(
        val id: String,
        val slug: String,
        val titleEn: String,
        val subtitleEn: String,
        val descriptionEn: String,
        val level: Level,
        val ruleset: Ruleset,
        val tier: AccessTier,
        val coach: String,
        val modules: List<Module>,
    ) {
        val title get() = titleEn.localized()
        val subtitle get() = subtitleEn.localized()
        val description get() = descriptionEn.localized()
    }

    private val programs = listOf(
        Program(
            "p-first-month", "first-month-on-the-mat", "First Month on the Mat", "Survive, then score",
            "The four things a new white belt needs in their first month: how to get out from under someone, and two ways to get on top.",
            Level.FUNDAMENTAL, Ruleset.BOTH, AccessTier.FREE, "Ana Souza",
            listOf(
                Module(
                    "m-survive", "Survive", "Get out from bad spots without panicking.",
                    listOf(
                        Lesson("l-ekescape", "Elbow-knee escape", "elbow-knee-escape-from-mount", reps = 20, notesEn = "Frame, turn, shrimp. Twenty a side, slowly."),
                        Lesson("l-shrimp", "Shrimping drill", null, minutes = 5, notesEn = "Up and down the mat. Hips back, not up."),
                    ),
                ),
                Module(
                    "m-score", "Score", "Two ways to end up on top.",
                    listOf(
                        Lesson("l-double", "Double leg takedown", "double-leg-takedown", reps = 15, notesEn = "Level change first. Partner gives light resistance."),
                        Lesson("l-scissor", "Scissor sweep", "scissor-sweep", reps = 20, notesEn = "Off-balance, then chop. Alternate sides."),
                    ),
                ),
            ),
        ),
        Program(
            "p-closed-guard", "closed-guard-fundamentals", "Closed Guard Fundamentals", "The three attacks every white belt needs",
            "Posture control, then the armbar, triangle and sweep trio that shares one setup. Drill these until they are reflexes.",
            Level.FUNDAMENTAL, Ruleset.BOTH, AccessTier.PRO, "Ana Souza",
            listOf(
                Module(
                    "m-posture", "Controlling the posture", "Nothing works until they cannot sit up.",
                    listOf(
                        Lesson("l-break", "Breaking the posture", null, minutes = 5, preview = true, notesEn = "Heels down, knees pinched. Break the posture before you touch a grip."),
                        Lesson("l-grips", "Grip fighting from closed guard", null, reps = 30, notesEn = "Strip their grips, then take your own: collar and sleeve."),
                    ),
                ),
                Module(
                    "m-trio", "The attack trio", "One setup, three finishes.",
                    listOf(
                        Lesson("l-armbar", "Armbar", "armbar-from-closed-guard", reps = 20, notesEn = "Foot on the hip to angle off. Ten a side."),
                        Lesson("l-triangle", "Triangle", "triangle-choke-from-closed-guard", reps = 20, notesEn = "From the failed armbar: they pull the arm, you shoot the leg."),
                        Lesson("l-hipbump", "Hip bump sweep", "hip-bump-sweep", reps = 20, notesEn = "When they posture up, sit up into them."),
                    ),
                ),
            ),
        ),
        Program(
            "p-leglocks", "leg-lock-system", "Leg Lock System", "Entries, control, and safe finishes",
            "A no-gi leg lock game built around control of the knee line. For experienced grapplers.",
            Level.ADVANCED, Ruleset.NOGI, AccessTier.ELITE, "Ana Souza",
            listOf(
                Module(
                    "m-entries", "Entries", "Get to the legs.",
                    listOf(
                        Lesson("l-slx", "Single leg X entry", "single-leg-x-entry", reps = 15, preview = true, notesEn = "Elevate first."),
                        Lesson("l-ashi", "Ashi garami control", null, minutes = 6, notesEn = "Hold the position through their escapes."),
                    ),
                ),
                Module(
                    "m-finish", "Finishing", "Slowly, always.",
                    listOf(Lesson("l-heel", "Heel hook mechanics", "heel-hook-from-ashi-garami", reps = 10, notesEn = "Tap early, finish slowly.")),
                ),
            ),
        ),
    )

    /** Every piece of English the demo shows as content, for the test that each is translated. */
    /**
     * The demo's own hand-written text, which ships translated (i18n/Content.kt). The curriculum
     * techniques are English here and translated on the server, through the admin site.
     */
    internal fun englishContent(): List<String> =
        handWritten.flatMap { listOf(it.nameEn, it.positionEn, it.summaryEn) + it.detailsEn + it.mistakesEn } +
            programs.flatMap { p ->
                listOf(p.titleEn, p.subtitleEn, p.descriptionEn) +
                    p.modules.flatMap { m -> listOf(m.titleEn, m.summaryEn) + m.lessons.flatMap { listOf(it.titleEn, it.notesEn) } }
            } +
            slots.map { it.title } +
            assignments.mapNotNull { it.message }

    private val enrolled = mutableSetOf<String>()
    private val completedLessons = mutableSetOf<String>()

    private fun findProgram(slug: String) = programs.firstOrNull { it.slug == slug }
        ?: throw ApiException(404, "That program could not be found.")

    private fun Program.unlocked() = userTier.atLeast(this.tier)

    // ──────────────────────────── Training ───────────────────────────

    private data class LoggedSession(val at: Instant, val minutes: Int, val ruleset: Ruleset, val rounds: Int)

    private val mySessions = member(me).trainedDaysAgo.mapIndexed { i, days ->
        LoggedSession(now() - days.days, if (i % 2 == 0) 90 else 60, if (i % 3 == 0) Ruleset.NOGI else Ruleset.GI, 5)
    }.toMutableList()

    // ─────────────────────────── Assignments ──────────────────────────

    private class Assign(
        val id: String,
        val athleteId: String?,
        val techniqueSlug: String?,
        val programSlug: String?,
        val message: String?,
        val createdAt: Instant,
        val dueAt: Instant?,
        val coachName: String,
        val completedBy: MutableSet<String> = mutableSetOf(),
    )

    private val assignments = mutableListOf(
        Assign(
            "a-escape", null, "elbow-knee-escape-from-mount", null, "Twenty a side before every class this week.",
            now() - 2.days, now() + 3.days, "Ana Souza", mutableSetOf("bruno", "grace", "carla"),
        ),
        Assign("a-cgf", me, null, "first-month-on-the-mat", "Work through this before the beginners' class.", now() - 1.days, null, "Ana Souza"),
        Assign("a-rnc", "diego", "rear-naked-choke", null, null, now() - 4.days, now() - 1.days, "Demo Coach"),
    )

    private fun Assign.title() = techniqueSlug?.let { tech(it).name } ?: programSlug?.let { findProgram(it).title } ?: ""

    private fun Assign.isOpenFor(userId: String) = userId !in completedBy

    private fun Assign.audience(): List<String> = athleteId?.let { listOf(it) } ?: members.map { it.id }

    // ─────────────────────── Classes and timetable ──────────────────────

    private class ClassRecord(
        val id: String,
        val title: String,
        val startsAt: Instant,
        val durationMinutes: Int,
        val ruleset: Ruleset,
        val slotId: String?,
        val marks: MutableMap<String, AttendanceStatus> = mutableMapOf(),
    )

    private var timezone: String? = zone.id
    private val slots = mutableListOf<TimetableSlot>().apply {
        (1..5).forEach { day ->
            add(TimetableSlot("s-am-$day", "Dawn fundamentals", day, 6 * 60 + 30, 60, Ruleset.GI))
            val nogi = day == 2 || day == 4
            add(
                TimetableSlot(
                    "s-pm-$day", if (nogi) "Competition no-gi" else "Evening gi class", day,
                    if (nogi) 19 * 60 else 18 * 60 + 30, 60, if (nogi) Ruleset.NOGI else Ruleset.GI,
                ),
            )
        }
        add(TimetableSlot("s-sat", "Saturday open mat", 6, 11 * 60, 120, Ruleset.BOTH))
        add(TimetableSlot("s-sun", "Sunday open mat", 7, 10 * 60, 120, Ruleset.BOTH))
    }

    private fun today(): LocalDate = now().toLocalDateTime(zone).date

    private fun at(date: LocalDate, minute: Int): Instant =
        LocalDateTime(date, LocalTime(minute / 60, minute % 60)).toInstant(zone)

    private val classes = mutableListOf<ClassRecord>().apply {
        // The last three evenings' classes, already taken, so rates and streaks have history.
        (1..3).forEach { back ->
            val date = today().minus(DatePeriod(days = back))
            // That day's last class: the evening session on weekdays, the open mat at weekends.
            val slot = slots.filter { it.weekday == date.dayOfWeek.iso() }.maxBy { it.startMinute }
            val record = ClassRecord(id("c"), slot.title, at(date, slot.startMinute), slot.durationMinutes, slot.ruleset, slot.id)
            listOf("bruno", "grace", "carla", "felix").forEachIndexed { i, who ->
                if ((i + back) % 4 != 0) record.marks[who] = if (i == 2 && back == 2) AttendanceStatus.LATE else AttendanceStatus.PRESENT
            }
            if (back == 1) record.marks["erin"] = AttendanceStatus.EXCUSED
            add(record)
        }
    }

    private fun classRecord(classId: String) = classes.firstOrNull { it.id == classId }
        ?: throw ApiException(404, "That class could not be found.")

    /** Built-in class names in the current language; a coach's own names stay as typed. */
    private fun TimetableSlot.localized() = copy(title = title.localized())

    private fun ClassRecord.summary(): ClassSessionSummary {
        val roster = athletes.size
        val attended = marks.values.count { it.countsAsAttended() }
        val absent = marks.values.count { !it.countsAsAttended() }
        return ClassSessionSummary(
            id = id, title = title.localized(), startsAt = startsAt.toString(), durationMinutes = durationMinutes,
            ruleset = ruleset, attended = attended, absent = absent,
            unmarked = (roster - marks.keys.count { k -> athletes.any { it.id == k } }).coerceAtLeast(0),
            rosterSize = roster,
        )
    }

    private fun attendanceOf(userId: String): AttendanceSummary {
        val held = classes.sortedByDescending { it.startsAt }
        val excused = held.count { it.marks[userId] == AttendanceStatus.EXCUSED }
        val attended = held.count { it.marks[userId].countsAsAttended() }
        val countable = held.size - excused
        var streak = 0
        for (c in held) {
            val mark = c.marks[userId]
            if (mark == AttendanceStatus.EXCUSED) continue
            if (mark.countsAsAttended()) streak++ else break
        }
        return AttendanceSummary(
            classesHeld = held.size, attended = attended, excused = excused,
            rate = if (countable > 0) attended.toDouble() / countable else 0.0,
            lastAttendedAt = held.firstOrNull { it.marks[userId].countsAsAttended() }?.startsAt?.toString(),
            streak = streak,
        )
    }

    // ───────────────────────────── Account ────────────────────────────

    override suspend fun me(): MeResponse {
        pause()
        val myself = member(me)
        if (asAdmin) {
            return MeResponse(
                id = "admin", email = "admin@bjjdrills.app", role = "ADMIN",
                profile = MeResponse.Profile("Admin", null, Belt.BLACK, 0, zone.id),
                academies = extraAcademies.toList(),
                entitlement = MeResponse.Entitlement(userTier),
            )
        }
        return MeResponse(
            id = me, email = "demo@bjjdrills.app",
            profile = MeResponse.Profile(myself.name, null, myself.belt, myself.stripes, zone.id),
            academies = listOf(MeResponse.MyAcademy(academyId, academyName, "demo-academy", AcademyRole.OWNER)) +
                extraAcademies,
            entitlement = MeResponse.Entitlement(userTier),
        )
    }

    private var academyName = "Demo Academy"
    private val extraAcademies = mutableListOf<MeResponse.MyAcademy>()

    override suspend fun signOut() {}

    override suspend fun deleteAccount() {}

    override suspend fun demoUpgrade(tier: AccessTier) {
        pause()
        userTier = tier
    }

    // ───────────────────────────── Catalog ────────────────────────────

    override suspend fun techniques(query: String?, type: TechniqueType?, cursor: String?): Page<TechniqueListItem> {
        pause()
        val q = query?.trim()?.lowercase().orEmpty()
        val items = techniques
            .filter { type == null || it.type == type }
            .filter { q.isEmpty() || it.searchText.contains(q) }
            .map { it.toListItem() }
        return Page(items, null)
    }

    override suspend fun technique(slug: String): TechniqueDetail {
        pause()
        val t = tech(slug)
        return TechniqueDetail(
            id = t.id, slug = t.slug, name = t.name, type = t.type, level = t.level, ruleset = t.ruleset,
            position = Named(t.positionId, t.position), accessTier = t.tier, isPlayable = t.playable(),
            unlocksAt = t.unlocksAt(), summary = t.summary.ifBlank { null }, body = t.body, keyDetails = t.details, commonMistakes = t.mistakes,
            related = t.related.mapNotNull { slug -> techniques.firstOrNull { it.slug == slug } }.map {
                TechniqueDetail.Related(
                    "SETUP_FOR",
                    TechniqueDetail.RelatedTechnique(it.id, it.slug, it.name, it.type, it.playable()),
                )
            },
        )
    }

    override suspend fun programs(): List<ProgramListItem> {
        pause()
        return programs.map {
            ProgramListItem(
                id = it.id, slug = it.slug, title = it.title, subtitle = it.subtitle, level = it.level,
                ruleset = it.ruleset, accessTier = it.tier, moduleCount = it.modules.size, coach = it.coach,
                isUnlocked = it.unlocked(),
            )
        }
    }

    override suspend fun program(slug: String): ProgramDetail {
        pause()
        val p = findProgram(slug)
        val open = p.unlocked()
        return ProgramDetail(
            id = p.id, slug = p.slug, title = p.title, subtitle = p.subtitle, description = p.description,
            level = p.level, ruleset = p.ruleset, accessTier = p.tier, isUnlocked = open,
            coach = ProgramDetail.Person("ana", p.coach),
            enrollment = if (p.id in enrolled) ProgramDetail.Enrollment(daysAgo(2)) else null,
            modules = p.modules.map { m ->
                ProgramModule(
                    m.id, m.title, m.summary,
                    m.lessons.map { l ->
                        val playable = open || l.preview
                        ProgramLesson(
                            id = l.id, title = l.title, drillReps = l.reps, drillMinutes = l.minutes, durationSeconds = 300,
                            technique = l.technique?.let { tech(it) }?.let { ProgramLesson.LessonTechnique(it.slug, it.name, it.type) },
                            isUnlocked = playable, isPreview = l.preview,
                            // Locked lessons keep their title but not the coaching notes, as on the API.
                            notes = if (playable) l.notes else null,
                            isCompleted = l.id in completedLessons,
                        )
                    },
                )
            },
        )
    }

    override suspend fun enroll(programId: String) {
        pause()
        val p = programs.first { it.id == programId }
        if (!p.unlocked()) throw ApiException(403, "This program needs ${p.tier.name}.", "UPGRADE_REQUIRED")
        enrolled += programId
    }

    override suspend fun completeLesson(lessonId: String) {
        pause()
        completedLessons += lessonId
        programs.firstOrNull { p -> p.modules.any { m -> m.lessons.any { it.id == lessonId } } }?.let { enrolled += it.id }
    }

    // ──────────────────────────── Training ───────────────────────────

    override suspend fun trainingStats(): TrainingStats {
        pause()
        val today = today()
        val weekStart = today.minus(DatePeriod(days = today.dayOfWeek.iso() - 1))
        val weeksWithTraining = mySessions.map {
            val d = it.at.toLocalDateTime(zone).date
            (weekStart.toEpochDays() - d.minus(DatePeriod(days = d.dayOfWeek.iso() - 1)).toEpochDays()) / 7
        }.toSet()
        // A streak may run up to last week: this week is not over yet.
        var streak = 0
        var week = if (0 in weeksWithTraining) 0 else 1
        while (week in weeksWithTraining) {
            streak++
            week++
        }
        return TrainingStats(
            totalSessions = mySessions.size,
            totalMinutes = mySessions.sumOf { it.minutes },
            currentStreakWeeks = streak,
            sessionsThisWeek = mySessions.count { it.at.toLocalDateTime(zone).date >= weekStart },
        )
    }

    override suspend fun logSession(input: CreateTrainingSessionInput) {
        pause()
        mySessions += LoggedSession(Instant.parse(input.date), input.minutes, input.ruleset, input.rounds)
    }

    override suspend fun myAssignments(): List<AthleteAssignment> {
        pause()
        return assignments.filter { it.athleteId == null || it.athleteId == me }.map { a ->
            AthleteAssignment(
                id = a.id, message = a.message?.localized(), dueAt = a.dueAt?.toString(),
                isOverdue = a.dueAt != null && a.dueAt < now() && a.isOpenFor(me),
                myStatus = if (a.isOpenFor(me)) AssignmentStatus.ASSIGNED else AssignmentStatus.COMPLETED,
                scope = if (a.athleteId == null) "academy" else "personal",
                coach = AthleteAssignment.Coach(a.coachName),
                content = if (a.techniqueSlug != null) {
                    AthleteAssignment.Content("technique", a.techniqueSlug, a.title())
                } else {
                    AthleteAssignment.Content("program", a.programSlug.orEmpty(), a.title())
                },
            )
        }
    }

    override suspend fun setAssignmentStatus(assignmentId: String, status: AssignmentStatus) {
        pause()
        val a = assignments.first { it.id == assignmentId }
        if (status == AssignmentStatus.COMPLETED) a.completedBy += me else a.completedBy -= me
    }

    // ──────────────────────────── Coaching ───────────────────────────

    // ──────────────────────── Training engine ────────────────────────

    /** A slice of docs/curriculum/drills, enough for every kind of session. */
    private fun exercise(
        slug: String, name: String, category: DrillCategory, work: Int, rounds: Int, rest: Int = 0,
        perSide: Boolean = false, mode: DrillMode = DrillMode.SOLO, families: List<String> = emptyList(),
        positions: List<String> = emptyList(), tier: AccessTier = AccessTier.FREE, animation: String? = null,
        summary: String, cues: List<String>,
    ) = TrainingDrillItem(
        id = "x-$slug", slug = slug, name = name, category = category, mode = mode, summary = summary, cues = cues,
        workSeconds = work, restSeconds = rest, rounds = rounds, perSide = perSide,
        totalSeconds = drillSeconds(work, rest, rounds, perSide), animationSlug = animation,
        positions = positions, families = families, accessTier = tier,
    )

    private val exercises = listOf(
        exercise("joint-rotations", "Joint Rotations", DrillCategory.WARMUP, 90, 1,
            summary = "Neck, shoulders, wrists, hips, knees and ankles, each through its full range.",
            cues = listOf("Slow circles, ten each way, top to bottom.", "No bouncing. Move only as far as is comfortable.")),
        exercise("forward-shoulder-rolls", "Forward Shoulder Rolls", DrillCategory.WARMUP, 30, 2, 15, perSide = true,
            summary = "Diagonal rolls over the shoulder, never over the neck.",
            cues = listOf("Lead hand down and turned in, look under your far armpit.", "Roll across the back diagonally, shoulder to opposite hip.")),
        exercise("shrimp-up-the-mat", "Shrimping Up the Mat", DrillCategory.WARMUP, 40, 2, 20, families = listOf("guard"), positions = listOf("side-control", "mount"),
            summary = "Hip escapes along the mat: the movement behind every guard recovery.",
            cues = listOf("Turn onto your side, bottom foot planted.", "Push off the foot and drive your hips back.")),
        exercise("bridge-and-roll", "Bridge and Roll", DrillCategory.WARMUP, 40, 2, 20, positions = listOf("mount", "side-control"),
            summary = "Explosive bridges over one shoulder, the engine of the upa.",
            cues = listOf("Heels close to your hips.", "Drive the hips up and over one shoulder.")),
        exercise("sprawl-reps", "Sprawl Reps", DrillCategory.WARMUP, 30, 3, 20, families = listOf("standing"),
            summary = "Hips to the mat, legs back: the first defense to every leg attack.",
            cues = listOf("Shoot your legs back and drop your hips.", "Chest heavy, head up.")),
        exercise("hip-90-90-switches", "90/90 Hip Switches", DrillCategory.MOBILITY, 45, 2, 10, families = listOf("guard"),
            summary = "Internal and external hip rotation, the range every guard player needs.",
            cues = listOf("Both knees bent at 90 degrees.", "Rotate both knees to the other side without your hands.")),
        exercise("worlds-greatest-stretch", "World's Greatest Stretch", DrillCategory.MOBILITY, 30, 2, perSide = true,
            summary = "Lunge, elbow to instep, then rotate and reach to the ceiling.",
            cues = listOf("Long lunge, back knee off the mat.", "Open the chest and reach up, eyes on the hand.")),
        exercise("cossack-squats", "Cossack Squats", DrillCategory.MOBILITY, 30, 2, 15, perSide = true, tier = AccessTier.PRO,
            summary = "Deep side-to-side squats for leg-drag passing and wrestling stance.",
            cues = listOf("Wide stance, toes slightly out.", "Shift across low, without standing up between sides.")),
        exercise("childs-pose-breathing", "Child's Pose Breathing", DrillCategory.COOLDOWN, 60, 1,
            summary = "Bring the heart rate down with long exhales.",
            cues = listOf("Breathe in for four, out for six.", "Let the shoulders drop.")),
        exercise("butterfly-stretch", "Butterfly Stretch", DrillCategory.COOLDOWN, 60, 1,
            summary = "Soles together, knees down, chest forward.",
            cues = listOf("Feet together, heels close.", "Hinge forward from the hips with a long back.")),
        exercise("granby-rolls", "Granby Rolls", DrillCategory.SOLO_MOVEMENT, 30, 3, 20, families = listOf("guard"),
            summary = "Shoulder-to-shoulder rolls that recover guard and escape the turtle.",
            cues = listOf("Turn your head and put one shoulder to the mat.", "Roll across the upper back to the other shoulder.")),
        exercise("bridge-shrimp-combo", "Bridge and Shrimp Combination", DrillCategory.SOLO_MOVEMENT, 40, 3, 20, positions = listOf("mount", "side-control"),
            summary = "Bridge to make space, shrimp to take it: the escape rhythm.",
            cues = listOf("Bridge into an imaginary opponent.", "As you land, shrimp the hips away and frame.")),
        exercise("shadow-takedown-entries", "Shadow Takedown Entries", DrillCategory.SOLO_MOVEMENT, 30, 3, 30, families = listOf("standing"),
            summary = "Stance, motion, level change, shot, sprawl, back to stance.",
            cues = listOf("Move in your stance for a few steps.", "Level change and shoot, then sprawl.")),
        exercise("guard-retention-reps", "Guard Retention Reps", DrillCategory.PARTNER_DRILL, 60, 2, 20, mode = DrillMode.PARTNER, families = listOf("guard"),
            summary = "Partner walks around your guard at half speed; you keep your knees in front.",
            cues = listOf("Passer moves to the side at walking pace.", "Swap roles each round.")),
        exercise("closed-guard-rounds", "Closed Guard Rounds", DrillCategory.SITUATIONAL, 180, 1, 60, mode = DrillMode.PARTNER, positions = listOf("closed-guard"), animation = "closed-guard",
            summary = "Start in closed guard. Bottom wins with a sweep or submission, top by opening the guard.",
            cues = listOf("Reset when someone wins.", "Swap roles every round.")),
        exercise("mount-escape-rounds", "Mount Escape Rounds", DrillCategory.SITUATIONAL, 120, 1, 30, mode = DrillMode.PARTNER, positions = listOf("mount"), animation = "mount",
            summary = "Start mounted. Bottom wins by recovering guard or reversing, top by submitting.",
            cues = listOf("Reset on any escape.", "Swap roles every round.")),
        exercise("back-control-rounds", "Back Control Rounds", DrillCategory.SITUATIONAL, 120, 1, 30, mode = DrillMode.PARTNER, positions = listOf("back-control"), tier = AccessTier.PRO, animation = "back-control",
            summary = "Seatbelt and hooks in. Bottom escapes to guard or top; top finishes.",
            cues = listOf("Bottom: hands fight first, then hips.", "Swap roles every round.")),
    )

    private fun TrainingDrillItem.forMe() = copy(
        name = name.localized(), summary = summary?.localized(), cues = cues.map { it.localized() },
        isPlayable = userTier.atLeast(accessTier),
    )

    override suspend fun trainingDrills(category: DrillCategory?, positionSlug: String?): List<TrainingDrillItem> {
        pause()
        val family = demoPositions().firstOrNull { it.slug == positionSlug }?.family
        return exercises
            .filter { category == null || it.category == category }
            .filter { positionSlug == null || (it.positions.isEmpty() && it.families.isEmpty()) || positionSlug in it.positions || family in it.families }
            .map { it.forMe() }
    }

    private fun familyOf(position: String): String = when (position) {
        "Closed Guard", "Half Guard", "Open Guard", "De La Riva", "De La Riva Guard", "Butterfly Guard" -> "guard"
        "Mount", "Side Control", "Knee on Belly", "North-South" -> "top"
        "Back Control", "Turtle" -> "back"
        "Standing" -> "standing"
        "General" -> "general"
        else -> "guard"
    }

    private fun demoPositions() = techniques.map { it.positionEn }.distinct().map {
        SessionGenerator.Position(it.lowercase().replace(' ', '-'), it.localized(), familyOf(it))
    }

    private fun library(): SessionGenerator.Library {
        val belt = if (asAdmin) Belt.BLACK else member(me).belt
        return SessionGenerator.Library(
            belt = belt,
            positions = demoPositions(),
            drills = exercises.map { it.forMe() },
            techniques = techniques.filter { it.opensInDays == null || userTier.atLeast(AccessTier.ELITE) }.map { t ->
                SessionGenerator.Technique(
                    slug = t.slug, name = t.name, type = t.type, ruleset = t.ruleset,
                    belt = when (t.level) { Level.FUNDAMENTAL -> Belt.WHITE; Level.INTERMEDIATE -> Belt.BLUE; Level.ADVANCED -> Belt.BROWN },
                    positionSlug = t.positionId, family = familyOf(t.positionEn),
                    accessTier = t.tier, isPlayable = t.playable(),
                )
            },
        )
    }

    private fun upgradeRequired(): Nothing =
        throw ApiException(403, "Upgrade required", "UPGRADE_REQUIRED")

    override suspend fun generatePlan(input: GeneratePlanInput): Plan {
        pause()
        if (input.weeks != null && !userTier.atLeast(AccessTier.PRO)) upgradeRequired()
        return SessionGenerator.generate(library(), input, input.seed ?: kotlin.random.Random.nextInt(0, Int.MAX_VALUE))
    }

    private val savedPlans = mutableListOf<Plan>()

    override suspend fun savePlan(input: SavePlanInput): Plan {
        pause()
        if (!userTier.atLeast(AccessTier.PRO)) upgradeRequired()
        val planId = id("plan")
        val position = demoPositions().firstOrNull { it.slug == input.positionSlug }
        val plan = Plan(
            id = planId, title = input.title, kind = input.kind, goal = input.goal,
            position = position?.let { Named(it.slug, it.name) }, minutes = input.minutes,
            weeks = input.weeks, sessionsPerWeek = input.sessionsPerWeek, mode = input.mode,
            ruleset = input.ruleset, belt = member(me).belt, seed = input.seed, createdAt = now().toString(),
            sessions = input.sessions.map { s ->
                PlanSession(
                    id = id("ps"), week = s.week, day = s.day, title = s.title, minutes = s.minutes,
                    blocks = s.blocks.map { b ->
                        val drill = exercises.firstOrNull { it.slug == b.slug && b.kind == "drill" }
                        val tech = techniques.firstOrNull { it.slug == b.slug && b.kind == "technique" }
                        PlanBlock(
                            phase = b.phase, kind = b.kind, slug = b.slug, title = b.title, seconds = b.seconds,
                            rounds = b.rounds, workSeconds = drill?.workSeconds ?: (b.seconds / maxOf(1, b.rounds)),
                            restSeconds = drill?.restSeconds ?: 0, perSide = drill?.perSide ?: false,
                            reps = b.reps, note = b.note, techniqueType = tech?.type, animationSlug = drill?.animationSlug,
                            accessTier = drill?.accessTier ?: tech?.tier ?: AccessTier.FREE,
                            isPlayable = drill?.let { userTier.atLeast(it.accessTier) } ?: tech?.playable() ?: true,
                        )
                    },
                )
            },
        )
        savedPlans.add(0, plan.copy(lockedBlocks = plan.sessions.sumOf { s -> s.blocks.count { !it.isPlayable } }))
        return savedPlans.first()
    }

    override suspend fun plans(): List<PlanListItem> {
        pause()
        return savedPlans.map { p ->
            PlanListItem(
                id = p.id!!, title = p.title, kind = p.kind, goal = p.goal, minutes = p.minutes, weeks = p.weeks,
                sessionsTotal = p.sessions.size, sessionsDone = p.sessions.count { it.completedAt != null },
                createdAt = p.createdAt ?: now().toString(),
            )
        }
    }

    override suspend fun plan(id: String): Plan {
        pause()
        return savedPlans.firstOrNull { it.id == id } ?: throw ApiException(404, "That plan could not be found.")
    }

    override suspend fun deletePlan(id: String) {
        pause()
        savedPlans.removeAll { it.id == id }
    }

    override suspend fun completePlanSession(sessionId: String, input: CompletePlanSessionInput) {
        pause()
        val index = savedPlans.indexOfFirst { p -> p.sessions.any { it.id == sessionId } }
        if (index < 0) throw ApiException(404, "That session could not be found.")
        val plan = savedPlans[index]
        val session = plan.sessions.first { it.id == sessionId }
        if (session.completedAt != null) throw ApiException(409, "This session is already done.")
        val rounds = session.blocks.filter { it.phase == PlanPhase.SITUATIONAL }.sumOf { it.rounds }
        mySessions += LoggedSession(now(), session.minutes, if (plan.ruleset == Ruleset.NOGI) Ruleset.NOGI else Ruleset.GI, rounds)
        savedPlans[index] = plan.copy(
            sessions = plan.sessions.map { if (it.id == sessionId) it.copy(completedAt = now().toString()) else it },
        )
    }

    override suspend fun createAcademy(input: CreateAcademyInput): CreatedAcademy {
        pause()
        val created = MeResponse.MyAcademy(id("academy"), input.name, input.slug, AcademyRole.OWNER)
        extraAcademies += created
        return CreatedAcademy(created.id, created.name, created.slug)
    }

    override suspend fun allAcademies(): List<AdminAcademy> {
        pause()
        if (!asAdmin) throw ApiException(403, "Only admins can list every academy.")
        return listOf(AdminAcademy(academyId, academyName, "demo-academy", "Lisbon", members.size)) +
            extraAcademies.map { AdminAcademy(it.id, it.name, it.slug, null, 1) }
    }

    private fun requireDemoAcademy(id: String) {
        if (id != academyId) throw ApiException(404, "In the demo, only Demo Academy has members and classes.")
    }

    override suspend fun academy(academyId: String): AcademyDetail {
        pause()
        extraAcademies.firstOrNull { it.id == academyId }?.let {
            return AcademyDetail(it.id, it.name, it.slug, null, "NEW12345", AcademyRole.OWNER, 1, 1)
        }
        requireDemoAcademy(academyId)
        return AcademyDetail(
            this.academyId, academyName, "demo-academy", "Lisbon", "DEMO2026", AcademyRole.OWNER,
            members.size, members.count { it.role != AcademyRole.ATHLETE },
        )
    }

    private fun Member.lastTrained(): String? = trainedDaysAgo.minOrNull()?.let { daysAgo(it) }

    override suspend fun roster(academyId: String, sort: RosterSort, inactiveOnly: Boolean): List<RosterEntry> {
        pause()
        if (academyId != this.academyId) return emptyList()
        val entries = members.map { m ->
            RosterEntry(
                userId = m.id, displayName = m.name, belt = m.belt, stripes = m.stripes, role = m.role,
                joinedAt = daysAgo(m.joinedDaysAgo), totalSessions = m.trainedDaysAgo.size * 6,
                sessionsLast30Days = m.trainedDaysAgo.count { it <= 30 },
                minutesLast30Days = m.trainedDaysAgo.count { it <= 30 } * 75,
                openAssignments = assignments.count { a -> m.id in a.audience() && a.isOpenFor(m.id) },
                lastTrainedAt = m.lastTrained(),
            )
        }.filter { !inactiveOnly || (members.first { m -> m.id == it.userId }.trainedDaysAgo.minOrNull() ?: Int.MAX_VALUE) > 14 }
        return when (sort) {
            // Least active first: who has stopped coming is who the coach opens this to find.
            RosterSort.ACTIVITY -> entries.sortedBy { it.lastTrainedAt ?: "" }
            RosterSort.NAME -> entries.sortedBy { it.displayName }
            RosterSort.BELT -> entries.sortedWith(compareByDescending<RosterEntry> { it.belt.ordinal }.thenByDescending { it.stripes })
            RosterSort.JOINED -> entries.sortedByDescending { it.joinedAt }
        }
    }

    override suspend fun assignableAthletes(academyId: String): List<AssignableAthlete> {
        pause()
        if (academyId != this.academyId) return emptyList()
        return athletes.sortedBy { it.name }.map { AssignableAthlete(it.id, it.name, it.belt) }
    }

    override suspend fun athlete(academyId: String, athleteId: String): AthleteDetail {
        pause()
        requireDemoAcademy(academyId)
        val m = member(athleteId)
        val recent = m.trainedDaysAgo.take(5).mapIndexed { i, days ->
            AthleteDetail.Session("${m.id}-s$i", daysAgo(days), if (i % 2 == 0) 90 else 60, if (i % 3 == 0) Ruleset.NOGI else Ruleset.GI, 5)
        }
        return AthleteDetail(
            userId = m.id, displayName = m.name, belt = m.belt, stripes = m.stripes, role = m.role,
            joinedAt = daysAgo(m.joinedDaysAgo),
            stats = AthleteDetail.Stats(
                totalSessions = m.trainedDaysAgo.size * 6,
                totalMinutes = m.trainedDaysAgo.size * 6 * 75,
                sessionsLast30Days = m.trainedDaysAgo.count { it <= 30 },
                lastTrainedAt = m.lastTrained(),
                lessonsCompleted = m.trainedDaysAgo.size,
            ),
            attendance = attendanceOf(m.id),
            recentSessions = recent,
            assignments = assignments.filter { m.id in it.audience() }.sortedByDescending { it.createdAt }.map { a ->
                AthleteDetail.Assignment(
                    a.id, a.title(),
                    if (a.isOpenFor(m.id)) AssignmentStatus.ASSIGNED else AssignmentStatus.COMPLETED,
                    a.dueAt?.toString(), a.dueAt != null && a.dueAt < now() && a.isOpenFor(m.id),
                )
            },
            programs = if (m.trainedDaysAgo.size > 4) {
                listOf(AthleteDetail.ProgramProgress("p-first-month", "First Month on the Mat", 3, 4))
            } else {
                emptyList()
            },
        )
    }

    override suspend fun coachAssignments(academyId: String, filter: AssignmentFilter): List<CoachAssignment> {
        pause()
        if (academyId != this.academyId) return emptyList()
        return assignments.sortedByDescending { it.createdAt }.map { a ->
            val audience = a.athleteId?.let { listOf(it) } ?: athletes.map { it.id }
            val done = audience.count { it in a.completedBy }
            CoachAssignment(
                id = a.id, message = a.message?.localized(), dueAt = a.dueAt?.toString(), createdAt = a.createdAt.toString(),
                isOverdue = a.dueAt != null && a.dueAt < now() && done < audience.size,
                target = if (a.athleteId == null) {
                    CoachAssignment.Target("academy", name = academyName)
                } else {
                    CoachAssignment.Target("athlete", displayName = member(a.athleteId).name)
                },
                content = if (a.techniqueSlug != null) {
                    CoachAssignment.Content("technique", a.techniqueSlug, a.title())
                } else {
                    CoachAssignment.Content("program", a.programSlug.orEmpty(), a.title())
                },
                completion = CoachAssignment.Completion(done, audience.size),
            )
        }.filter { a ->
            when (filter) {
                AssignmentFilter.OPEN -> a.completion.completed < a.completion.total
                AssignmentFilter.COMPLETED -> a.completion.completed >= a.completion.total
                AssignmentFilter.ALL -> true
            }
        }
    }

    override suspend fun createAssignment(input: CreateAssignmentInput) {
        pause()
        assignments += Assign(
            id = id("a"), athleteId = input.athleteId,
            techniqueSlug = input.techniqueId?.let { tid -> techniques.first { it.id == tid }.slug },
            programSlug = input.programId?.let { pid -> programs.first { it.id == pid }.slug },
            message = input.message, createdAt = now(), dueAt = null, coachName = member(me).name,
        )
    }

    // ───────────────────────────── Classes ────────────────────────────

    override suspend fun classes(academyId: String): List<ClassSessionSummary> {
        pause()
        if (academyId != this.academyId) return emptyList()
        return classes.sortedByDescending { it.startsAt }.map { it.summary() }
    }

    override suspend fun createClass(academyId: String, input: CreateClassInput): String {
        pause()
        requireDemoAcademy(academyId)
        val start = now()
        val hour = start.toLocalDateTime(zone).hour
        val record = ClassRecord(id("c"), defaultClassTitle(hour, input.ruleset), start, input.durationMinutes, input.ruleset, null)
        classes += record
        return record.id
    }

    override suspend fun classAttendance(academyId: String, classId: String): ClassAttendance {
        pause()
        val record = classRecord(classId)
        val recentClasses = classes.sortedByDescending { it.startsAt }.take(10)
        return ClassAttendance(
            record.summary(),
            athletes.sortedBy { it.name }.map { m ->
                AttendanceRow(
                    userId = m.id, displayName = m.name, belt = m.belt, stripes = m.stripes,
                    status = record.marks[m.id],
                    recentAttended = recentClasses.count { it.marks[m.id].countsAsAttended() },
                    recentTotal = recentClasses.size,
                )
            },
        )
    }

    override suspend fun markAttendance(academyId: String, classId: String, entries: List<AttendanceEntry>) {
        pause()
        val record = classRecord(classId)
        entries.forEach { e -> if (e.status == null) record.marks.remove(e.userId) else record.marks[e.userId] = e.status }
    }

    override suspend fun deleteClass(academyId: String, classId: String) {
        pause()
        classes.removeAll { it.id == classId }
    }

    // ──────────────────────────── Timetable ───────────────────────────

    override suspend fun timetable(academyId: String): Timetable {
        pause()
        if (academyId != this.academyId) return Timetable(null, emptyList())
        return Timetable(timezone, slots.sortedWith(compareBy({ it.weekday }, { it.startMinute })).map { it.localized() })
    }

    override suspend fun setTimezone(academyId: String, timezone: String) {
        pause()
        this.timezone = timezone
    }

    override suspend fun addSlot(academyId: String, input: TimetableSlotInput) {
        pause()
        requireDemoAcademy(academyId)
        slots += TimetableSlot(
            id("s"), input.title ?: defaultClassTitle(input.startMinute / 60, input.ruleset),
            input.weekday, input.startMinute, input.durationMinutes, input.ruleset,
        )
    }

    override suspend fun removeSlot(academyId: String, slotId: String) {
        pause()
        slots.removeAll { it.id == slotId }
    }

    private fun openedOn(slotId: String, date: LocalDate): ClassRecord? =
        classes.firstOrNull { it.slotId == slotId && it.startsAt.toLocalDateTime(zone).date == date }

    override suspend fun timetableToday(academyId: String): TimetableDay {
        pause()
        val day = today()
        val todays = if (academyId == this.academyId) slots.filter { it.weekday == day.dayOfWeek.iso() } else emptyList()
        return TimetableDay(
            day.toString(), timezone ?: zone.id,
            todays.sortedBy { it.startMinute }.map { slot ->
                val opened = openedOn(slot.id, day)
                TimetableOccurrence(
                    slot.localized(), at(day, slot.startMinute).toString(), opened?.id,
                    opened?.marks?.values?.count { it.countsAsAttended() } ?: 0,
                )
            },
        )
    }

    override suspend fun openSlot(academyId: String, slotId: String): String {
        pause()
        val slot = slots.firstOrNull { it.id == slotId } ?: throw ApiException(404, "That timetable slot could not be found.")
        val day = today()
        openedOn(slot.id, day)?.let { return it.id }
        val record = ClassRecord(id("c"), slot.title, at(day, slot.startMinute), slot.durationMinutes, slot.ruleset, slot.id)
        classes += record
        return record.id
    }
}
