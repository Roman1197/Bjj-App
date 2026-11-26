package app.bjjdrills.i18n

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.bjjdrills.data.Belt
import app.bjjdrills.data.Level
import app.bjjdrills.data.Ruleset
import app.bjjdrills.data.TechniqueType

/**
 * Every piece of text the app shows that is not content. Content (technique names, notes, drill
 * captions) comes from the server or the curriculum in English and is shown as it is.
 *
 * One implementation per language; [En] is the reference. Formatted text is a function, so each
 * language orders words and plurals its own way.
 */
abstract class Strings {
    abstract val tabLibrary: String
    abstract val tabTrain: String
    abstract val tabCoach: String
    abstract val tabMe: String
    abstract val routeTechnique: String
    abstract val routeProgram: String
    abstract val routePosition: String
    abstract val routeLesson: String
    abstract val routePlans: String
    abstract val routeNewAcademy: String
    abstract val routeRoster: String
    abstract val routeAthlete: String
    abstract val routeAssignments: String
    abstract val routeAssign: String
    abstract val routeClasses: String
    abstract val routeRegister: String
    abstract val routeTimetable: String
    abstract val tryAgain: String
    abstract val cancel: String
    abstract val close: String
    abstract val delete: String
    abstract val remove: String
    abstract val done: String
    abstract val overdue: String
    abstract val admin: String
    abstract val minutesShort: String
    abstract val gi: String
    abstract val noGi: String
    abstract val giAndNoGi: String
    abstract val openMat: String
    abstract fun level(level: Level): String
    abstract fun techniqueType(type: TechniqueType): String
    abstract fun belt(belt: Belt): String
    abstract val weekdays: List<String>
    abstract val weekdaysShort: List<String>
    abstract val monthsShort: List<String>
    abstract fun shortDate(day: Int, month: Int): String
    abstract val never: String
    abstract val today: String
    abstract val yesterday: String
    abstract val tomorrow: String
    abstract fun daysAgo(n: Int): String
    abstract fun inDays(n: Int): String
    abstract fun classTitle(partOfDay: Int, ruleset: Int): String
    abstract val somethingWrong: String
    abstract fun unreachable(server: String): String
    abstract val wrongLogin: String
    abstract val noAccess: String
    abstract val notFound: String
    abstract val tooManyAttempts: String
    abstract fun serverProblem(status: Int): String
    abstract val sessionEnded: String
    abstract val tagline: String
    abstract val exploreTitle: String
    abstract val exploreBody: String
    abstract val exploreDemo: String
    abstract val exploreAdmin: String
    abstract val orSignIn: String
    abstract val serverAddress: String
    abstract val serverHelp: String
    abstract val email: String
    abstract val password: String
    abstract val signIn: String
    abstract val signingIn: String
    abstract val createAccount: String
    abstract val passwordRule: String
    abstract val enterServer: String
    abstract val library: String
    abstract val techniques: String
    abstract val positions: String
    abstract val programs: String
    abstract val searchHint: String
    abstract val filterAll: String
    abstract val filterSubmissions: String
    abstract val filterSweeps: String
    abstract val filterPasses: String
    abstract val filterEscapes: String
    abstract val filterTakedowns: String
    abstract val filterGuards: String
    abstract val nothingMatches: String
    abstract val showMore: String
    abstract val positionsIntro: String
    abstract val fromHere: String
    abstract val nothingFromHere: String
    abstract fun modules(n: Int): String
    abstract val freeSampleInside: String
    abstract fun opensIn(days: Int): String
    abstract val drillIt: String
    abstract val videoPlaceholder: String
    abstract val earlyAccess: String
    abstract fun earlyAccessBody(days: Int): String
    abstract val getItWithElite: String
    abstract fun includedWith(tier: String): String
    abstract fun unlockBody(tier: String): String
    abstract fun unlockWith(tier: String): String
    abstract val keyDetails: String
    abstract val commonMistakes: String
    abstract val goesWith: String
    abstract fun lessonsDone(done: Int, total: Int): String
    abstract val startProgram: String
    abstract val enrolled: String
    abstract fun continueWith(title: String): String
    abstract fun tryFreeSample(title: String): String
    abstract val freeSample: String
    abstract fun reps(n: Int): String
    abstract fun drillMinutes(n: Int): String
    abstract val lessonVideoPlaceholder: String
    abstract fun lessonPartOf(tier: String): String
    abstract val seePlans: String
    abstract fun lessonOf(i: Int, n: Int): String
    abstract fun drillLabel(what: String): String
    abstract fun fullBreakdown(name: String): String
    abstract val doneCheck: String
    abstract val markAsDone: String
    abstract val lessonDone: String
    abstract val previous: String
    abstract val next: String
    abstract val paywallTitle: String
    abstract val perks: List<String>
    abstract val proBody: String
    abstract val eliteBody: String
    abstract val yourPlan: String
    abstract fun tryInDemo(plan: String): String
    abstract fun onPlan(plan: String): String
    abstract val backToFree: String
    abstract val demoPlansNote: String
    abstract val storeNote: String
    abstract fun stepOf(i: Int, n: Int): String
    abstract val play: String
    abstract val pause: String
    abstract val youInBlue: String
    abstract val train: String
    abstract val weekStreak: String
    abstract fun ofThisWeek(n: Int, goal: Int): String
    abstract val sessionsLogged: String
    abstract val totalHours: String
    abstract val logToday: String
    abstract val minutes: String
    abstract val roundsRolled: String
    abstract val logSession: String
    abstract val sessionLoggedToast: String
    abstract val fromYourCoach: String
    abstract val nothingAssigned: String
    abstract val wholeGym: String
    abstract val forYou: String
    abstract fun due(whenText: String): String
    abstract val doneUndo: String
    abstract val markDone: String
    abstract val membership: String
    abstract val adminBody: String
    abstract val academies: String
    abstract val notInAcademy: String
    abstract val createAnAcademy: String
    abstract fun roleAt(role: String): String
    abstract val connectedTo: String
    abstract val demoData: String
    abstract val demoDataAdmin: String
    abstract val demoNote: String
    abstract val leaveDemo: String
    abstract val signOut: String
    abstract val deleteAccount: String
    abstract val deleteAccountTitle: String
    abstract val deleteAccountBody: String
    abstract val language: String
    abstract val languageAuto: String
    abstract val createAcademyIntro: String
    abstract val academyName: String
    abstract val cityOptional: String
    abstract fun webAddress(slug: String): String
    abstract val creating: String
    abstract val createAcademy: String
    abstract fun academyReady(name: String): String
    abstract val noAcademyTitle: String
    abstract val noAcademyBody: String
    abstract val youCoachHere: String
    abstract val adminViewing: String
    abstract fun switchAcademy(n: Int): String
    abstract fun membersAndCoaches(memberCount: Int, coaches: Int): String
    abstract fun members(n: Int): String
    abstract val goneQuiet: String
    abstract val openAssignments: String
    abstract val takeAttendance: String
    abstract val assign: String
    abstract val roster: String
    abstract val assignments: String
    abstract val timetable: String
    abstract val inviteCode: String
    abstract val inviteHelp: String
    abstract val notTrainingLately: String
    abstract val everyoneTrained: String
    abstract val academy: String
    abstract val neverTrained: String
    abstract fun trained(whenText: String): String
    abstract val last30Short: String
    abstract val sortQuietest: String
    abstract val sortName: String
    abstract val sortBelt: String
    abstract val sortJoined: String
    abstract val onlyQuiet: String
    abstract val noSession14: String
    abstract val nobodyHere: String
    abstract fun joined(whenText: String): String
    abstract val lastTrained: String
    abstract val sessions30: String
    abstract val classAttendance: String
    abstract val classesAttended: String
    abstract val classStreak: String
    abstract fun assignTo(name: String): String
    abstract val nothingAssignedYet: String
    abstract val notEnrolled: String
    abstract fun lessonsOf(done: Int, total: Int): String
    abstract val recentSessions: String
    abstract val noSessions: String
    abstract fun minutesRounds(minutes: Int, rounds: Int): String
    abstract val filterOpen: String
    abstract val filterDone: String
    abstract val newAssignment: String
    abstract val noAssignments: String
    abstract val noAssignmentsBody: String
    abstract val wholeGymTitle: String
    abstract val kindTechnique: String
    abstract val kindProgram: String
    abstract fun setWhen(whenText: String): String
    abstract fun doneOf(done: Int, total: Int): String
    abstract val who: String
    abstract val oneAthlete: String
    abstract val what: String
    abstract val technique: String
    abstract val program: String
    abstract val searchTechniques: String
    abstract val noteOptional: String
    abstract val assigned: String
    abstract val todayHeading: String
    abstract val editTimetable: String
    abstract val setUpTimetable: String
    abstract val nothingToday: String
    abstract fun inCount(n: Int): String
    abstract val takeRegister: String
    abstract val startClassNow: String
    abstract val classesHeld: String
    abstract val noClasses: String
    abstract val noClassesBody: String
    abstract fun notMarked(n: Int): String
    abstract val longPressDeleteClass: String
    abstract val deleteClassTitle: String
    abstract fun deleteClassBody(title: String, date: String): String
    abstract val registerSaved: String
    abstract fun onTheMat(n: Int, total: Int): String
    abstract val noAthletes: String
    abstract val noAthletesBody: String
    abstract val markEveryone: String
    abstract fun recent(attended: Int, total: Int): String
    abstract val tapIfHere: String
    abstract val saved: String
    abstract fun saveChanges(n: Int): String
    abstract val registerHelp: String
    abstract val present: String
    abstract val late: String
    abstract val absent: String
    abstract val excused: String
    abstract val notMarkedStatus: String
    abstract val whereIsGym: String
    abstract val whereIsGymBody: String
    abstract fun useZone(zone: String): String
    abstract val addAClass: String
    abstract val start: String
    abstract val titleOptional: String
    abstract val min60: String
    abstract val min90: String
    abstract val hours2: String
    abstract fun addClasses(n: Int): String
    abstract val addToTimetable: String
    abstract val pickDay: String
    abstract val enterStart: String
    abstract fun timesIn(zone: String): String
    abstract fun switchZone(zone: String): String
    abstract val noSlots: String
    abstract val noSlotsBody: String
    abstract val longPressRemoveSlot: String
    abstract val removeSlotTitle: String
    abstract fun removeSlotBody(title: String, whenText: String): String


    // Account screens
    abstract val signInTitle: String
    abstract val signUpTitle: String
    abstract val displayName: String
    abstract val confirmPassword: String
    abstract val passwordsDontMatch: String
    abstract val beltLabel: String
    abstract val signUpButton: String
    abstract val creatingAccount: String
    abstract val haveAccount: String
    abstract val newHere: String
    abstract val forgotPassword: String
    abstract val forgotTitle: String
    abstract val forgotBody: String
    abstract val sendCode: String
    abstract val sending: String
    abstract fun codeSentTo(email: String): String
    abstract val resetTitle: String
    abstract val codeLabel: String
    abstract val newPassword: String
    abstract val setPassword: String
    abstract val resendCode: String
    abstract val codeWrong: String
    abstract val continueWithGoogle: String
    abstract val googleNotSetUp: String
    abstract val orDivider: String
    abstract val back: String
    abstract val emailInvalid: String
    abstract val nameTooShort: String
    abstract val accountExists: String
    abstract val passwordChanged: String
    abstract fun serverChange(server: String): String
    abstract val codeExpiry: String
    abstract val googleRefused: String

    fun ruleset(r: Ruleset): String = when (r) {
        Ruleset.GI -> gi
        Ruleset.NOGI -> noGi
        Ruleset.BOTH -> giAndNoGi
    }

    fun weekday(isoDay: Int): String = weekdays.getOrElse(isoDay - 1) { "" }

    fun weekdayShort(isoDay: Int): String = weekdaysShort.getOrElse(isoDay - 1) { "" }
}

/** The languages the app speaks. [code] is the ISO 639-1 code a phone reports. */
enum class Language(val code: String, val nativeName: String, val strings: Strings, val rightToLeft: Boolean = false) {
    ENGLISH("en", "English", En),
    PORTUGUESE("pt", "Português (Brasil)", Pt),
    SPANISH("es", "Español", Es),
    RUSSIAN("ru", "Русский", Ru),
    HEBREW("he", "עברית", He, rightToLeft = true),
    ;

    companion object {
        /** A phone's language code to ours. Older Android reports Hebrew as "iw". Unknown: English. */
        fun forCode(code: String?): Language {
            val c = code?.lowercase()?.substringBefore('-')?.substringBefore('_')?.let { if (it == "iw") "he" else it }
            return entries.firstOrNull { it.code == c } ?: ENGLISH
        }
    }
}

/**
 * The language in use. State, so anything that reads [S] while drawing redraws when it changes,
 * whether it is a screen, a toast or a date.
 */
object I18n {
    var language by mutableStateOf(Language.ENGLISH)
}

/** The current language's text: `S.library`, `S.stepOf(2, 3)`. */
val S: Strings get() = I18n.language.strings
