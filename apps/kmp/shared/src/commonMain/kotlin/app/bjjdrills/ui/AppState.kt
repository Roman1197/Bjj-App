package app.bjjdrills.ui

import app.bjjdrills.i18n.ServerContent
import app.bjjdrills.drills.DrillLibrary
import androidx.compose.material3.SnackbarHostState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import app.bjjdrills.data.ApiException
import app.bjjdrills.data.Backend
import app.bjjdrills.data.DemoBackend
import app.bjjdrills.data.HttpBackend
import app.bjjdrills.data.MeResponse
import app.bjjdrills.data.friendlyMessage
import app.bjjdrills.data.normalizeServerUrl
import app.bjjdrills.i18n.I18n
import app.bjjdrills.i18n.Language
import app.bjjdrills.i18n.S
import app.bjjdrills.i18n.T
import app.bjjdrills.data.Plan
import app.bjjdrills.platform.deviceLanguageCode
import app.bjjdrills.platform.KeyValueStore
import app.bjjdrills.platform.NoPlatformAuth
import app.bjjdrills.platform.PlatformAuth
import app.bjjdrills.data.Belt
import app.bjjdrills.util.deviceZone
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

enum class Tab(val glyph: String) {
    LIBRARY("▤"),
    TRAIN("◷"),
    COACH("◎"),
    ME("●"),
    ;

    val label: String
        get() = when (this) {
            LIBRARY -> S.tabLibrary
            TRAIN -> S.tabTrain
            COACH -> S.tabCoach
            ME -> S.tabMe
        }
}

/** Every screen beyond a tab's root. Data, so the back stack survives recomposition. */
sealed interface Route {
    /** The top bar's title, in the current language. */
    val title: String
        get() = when (this) {
            is Technique -> S.routeTechnique
            is Program -> S.routeProgram
            is Position -> S.routePosition
            is Lesson -> S.routeLesson
            Paywall -> S.routePlans
            CreateAcademy -> S.routeNewAcademy
            is Roster -> S.routeRoster
            is Athlete -> S.routeAthlete
            is CoachAssignments -> S.routeAssignments
            is Assign -> S.routeAssign
            is Classes -> S.routeClasses
            is Register -> S.routeRegister
            is TimetableRoute -> S.routeTimetable
            is SessionBuilder -> T.routeBuilder
            is PlanPreview -> T.routePreview
            is SessionRunner -> T.routeRunner
            Plans -> T.routePlans
            is SavedPlan -> T.routePlans
            is Warmups -> T.routeWarmups
        }

    data class Technique(val slug: String) : Route
    data class Program(val slug: String) : Route
    data class Position(val id: String) : Route
    data class Lesson(val programSlug: String, val lessonId: String) : Route
    data object Paywall : Route
    data object CreateAcademy : Route
    data class Roster(val academyId: String) : Route
    data class Athlete(val academyId: String, val athleteId: String) : Route
    data class CoachAssignments(val academyId: String) : Route
    data class Assign(val academyId: String, val athleteId: String? = null) : Route
    data class Classes(val academyId: String) : Route
    data class Register(val academyId: String, val classId: String) : Route
    data class TimetableRoute(val academyId: String) : Route

    /** The session builder, optionally started from a position. */
    data class SessionBuilder(val positionSlug: String? = null) : Route
    /** A generated (or saved) plan, before training it. */
    data class PlanPreview(val plan: Plan) : Route
    /** The timer, running one session of [plan]. */
    data class SessionRunner(val plan: Plan, val sessionIndex: Int = 0) : Route
    data object Plans : Route
    data class SavedPlan(val id: String) : Route
    /** The exercise library; from a position, only the exercises for that position. */
    data class Warmups(val positionSlug: String? = null) : Route
}

class Navigator {
    var tab by mutableStateOf(Tab.LIBRARY)

    /** The Library's Techniques / Positions / Programs choice, kept while you look at one. */
    var libraryMode by mutableStateOf(0)
    val stack = mutableStateListOf<Route>()

    fun push(route: Route) {
        stack.add(route)
    }

    /** Swap the top screen, for previous / next between siblings without growing the stack. */
    fun replace(route: Route) {
        if (stack.isEmpty()) stack.add(route) else stack[stack.lastIndex] = route
    }

    fun switchTab(next: Tab) {
        stack.clear()
        tab = next
    }

    /** True when the press was used; false at the root of the first tab, where the app closes. */
    fun back(): Boolean {
        if (stack.isNotEmpty()) {
            stack.removeAt(stack.lastIndex)
            return true
        }
        if (tab != Tab.LIBRARY) {
            tab = Tab.LIBRARY
            return true
        }
        return false
    }
}

/**
 * The app's one piece of global state: which backend it talks to, who is signed in, where the
 * user is. Screens read it through [LocalApp].
 */
/** The pages before signing in. RESET follows FORGOT, once a code has been sent. */
enum class AuthPage { SIGN_IN, SIGN_UP, FORGOT, RESET }

class AppState(
    private val store: KeyValueStore,
    /** The phone's own sign-in (Google on Android). Tests and iOS go without. */
    val platformAuth: PlatformAuth = NoPlatformAuth,
) {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    val navigator = Navigator()
    val snackbar = SnackbarHostState()

    private var backendState by mutableStateOf<Backend?>(null)

    /** Setting it also fetches what the admin site manages: the drills and the translations. */
    var backend: Backend?
        get() = backendState
        private set(value) {
            backendState = value
            loadAppData(value)
        }
    var me by mutableStateOf<MeResponse?>(null)
        private set
    var booting by mutableStateOf(true)
        private set
    var signInNotice by mutableStateOf<String?>(null)

    /** Which sign-in page shows, and the email carried from one to the next. */
    var authPage by mutableStateOf(AuthPage.SIGN_IN)
    var authEmail by mutableStateOf("")

    /** Bumped after every change, so whatever is on screen reloads with it. */
    var dataVersion by mutableIntStateOf(0)
        private set

    val savedServer: String get() = store.get(SERVER_KEY).orEmpty()

    /** The language picked in Me, or null to follow the phone. */
    var languageChoice by mutableStateOf(store.get(LANGUAGE_KEY)?.let { code -> Language.entries.firstOrNull { it.code == code } })
        private set

    init {
        I18n.language = languageChoice ?: Language.forCode(deviceLanguageCode())
    }

    fun chooseLanguage(language: Language?) {
        languageChoice = language
        store.set(LANGUAGE_KEY, language?.code)
        I18n.language = language ?: Language.forCode(deviceLanguageCode())
        // Loaded content (technique notes, programs) is translated as it loads: load it again,
        // once this language's translations are in from the server.
        backend?.let { loadTranslations(it) }
        changed()
    }

    /**
     * The server's drill animations and content translations, edited on the admin site. Any
     * failure keeps what the app has built in: a missing extra never stops the app working.
     */
    private fun loadAppData(current: Backend?) {
        if (current == null) {
            DrillLibrary.use(null)
            ServerContent.tables = emptyMap()
            return
        }
        scope.launch {
            DrillLibrary.use(attemptOrNull { current.drillLibrary() })
            changed()
        }
        loadTranslations(current)
    }

    private fun loadTranslations(current: Backend) {
        val language = I18n.language
        scope.launch {
            val table = attemptOrNull { current.contentTranslations(language) } ?: return@launch
            ServerContent.tables = ServerContent.tables + (language to table)
            changed()
        }
    }

    private suspend fun <T> attemptOrNull(block: suspend () -> T): T? = try {
        block()
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        null
    }

    /**
     * Picks up where the app left off. [allAccess] is the all-access test build: with nothing
     * saved yet it opens straight into the demo as admin, where every technique, program and
     * early-access item is unlocked. Signing out still leads to the normal sign-in screen.
     */
    fun restore(allAccess: Boolean = false) {
        scope.launch {
            try {
                when (store.get(MODE_KEY)) {
                    null -> if (allAccess) startDemo(asAdmin = true)
                    MODE_DEMO -> startDemo()
                    MODE_DEMO_ADMIN -> startDemo(asAdmin = true)
                    MODE_SERVER -> {
                        val server = savedServer
                        val http = HttpBackend(server, store, ::sessionEnded)
                        if (server.isNotEmpty() && http.hasSession) {
                            try {
                                me = http.me()
                                backend = http
                            } catch (e: CancellationException) {
                                throw e
                            } catch (e: Exception) {
                                // Unreachable is worth saying; an expired session just asks to sign in.
                                signInNotice = (e as? ApiException)?.takeIf { it.isUnreachable }?.message
                            }
                        }
                    }
                }
            } finally {
                booting = false
            }
        }
    }

    suspend fun startDemo(asAdmin: Boolean = false) {
        val demo = DemoBackend(asAdmin = asAdmin)
        me = demo.me()
        backend = demo
        store.set(MODE_KEY, if (asAdmin) MODE_DEMO_ADMIN else MODE_DEMO)
        navigator.switchTab(Tab.LIBRARY)
    }

    /** Throws [ApiException] with a message to show when the server says no. */
    suspend fun signIn(serverInput: String, email: String, password: String) =
        enter(serverInput) { it.login(email.trim().lowercase(), password) }

    suspend fun register(serverInput: String, name: String, email: String, password: String, belt: Belt) =
        enter(serverInput) {
            try {
                it.register(email.trim().lowercase(), password, name.trim(), belt, deviceZone().id)
            } catch (e: ApiException) {
                // The server will not say whether the address is taken; ours points to the ways in.
                throw if (e.status == 409) ApiException(409, S.accountExists) else e
            }
        }

    /** Emails a code, in the app's language, and moves on to the page that takes it. */
    suspend fun forgotPassword(serverInput: String, email: String) {
        val server = rememberServer(serverInput)
        HttpBackend(server, store, ::sessionEnded).forgotPassword(email.trim().lowercase(), I18n.language.code)
        authEmail = email.trim()
        authPage = AuthPage.RESET
    }

    /** The code and a new password: sets it and signs in, signing every other device out. */
    suspend fun resetPassword(serverInput: String, email: String, code: String, password: String) {
        enter(serverInput) {
            try {
                it.resetPassword(email.trim().lowercase(), code.trim(), password)
            } catch (e: ApiException) {
                throw if (e.status == 400) ApiException(400, S.codeWrong) else e
            }
        }
        toast(S.passwordChanged)
    }

    /** Google's account picker, then the server: the account is made on the first visit. */
    suspend fun signInWithGoogle(serverInput: String) {
        if (!platformAuth.googleAvailable) throw ApiException(-1, S.googleNotSetUp)
        val server = rememberServer(serverInput)
        val account = platformAuth.google() ?: return // closed the picker
        enter(server) {
            try {
                it.socialLogin("google", account.idToken, account.displayName?.takeIf { name -> name.trim().length >= 2 })
            } catch (e: ApiException) {
                throw if (e.status == 401) ApiException(401, S.googleRefused) else e
            }
        }
    }

    private fun rememberServer(serverInput: String): String {
        val server = normalizeServerUrl(serverInput)
        require(server.isNotEmpty()) { S.enterServer }
        store.set(SERVER_KEY, server)
        return server
    }

    /** Signs in through [action], then loads the account and opens the app. */
    private suspend fun enter(serverInput: String, action: suspend (HttpBackend) -> Unit) {
        val http = HttpBackend(rememberServer(serverInput), store, ::sessionEnded)
        action(http)
        me = http.me()
        backend = http
        store.set(MODE_KEY, MODE_SERVER)
        signInNotice = null
        authPage = AuthPage.SIGN_IN
        navigator.switchTab(Tab.LIBRARY)
    }

    /** The phone's back: the sign-in pages first, then the app's screens. False leaves the app. */
    fun back(): Boolean = when {
        backend != null -> navigator.back()
        authPage == AuthPage.RESET -> { authPage = AuthPage.FORGOT; true }
        authPage != AuthPage.SIGN_IN -> { authPage = AuthPage.SIGN_IN; true }
        else -> false
    }

    suspend fun refreshMe() {
        backend?.let { me = it.me() }
    }

    fun changed() {
        dataVersion++
    }

    fun signOut(deleteAccount: Boolean = false) {
        val current = backend ?: return
        scope.launch {
            try {
                if (deleteAccount) current.deleteAccount() else current.signOut()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                if (deleteAccount) {
                    showError(e)
                    return@launch
                }
            }
            store.set(MODE_KEY, null)
            backend = null
            me = null
            navigator.switchTab(Tab.LIBRARY)
        }
    }

    private fun sessionEnded() {
        scope.launch {
            store.set(MODE_KEY, null)
            backend = null
            me = null
            signInNotice = S.sessionEnded
        }
    }

    fun showError(error: Throwable) {
        scope.launch { snackbar.showSnackbar(error.friendlyMessage()) }
    }

    fun toast(message: String) {
        scope.launch { snackbar.showSnackbar(message) }
    }

    /** Run a change against the backend, report failure, and refresh what is on screen. */
    fun act(onDone: () -> Unit = {}, block: suspend (Backend) -> Unit) {
        val current = backend ?: return
        scope.launch {
            try {
                block(current)
                changed()
                onDone()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                showError(e)
            }
        }
    }

    companion object {
        private const val MODE_KEY = "app.mode"
        private const val LANGUAGE_KEY = "app.language"
        private const val SERVER_KEY = "app.server"
        private const val MODE_DEMO = "demo"
        private const val MODE_DEMO_ADMIN = "demo-admin"
        private const val MODE_SERVER = "server"
    }
}

val LocalApp = staticCompositionLocalOf<AppState> { error("AppState not provided") }

// ─────────────────────────────── Loading ───────────────────────────────

sealed interface Load<out T> {
    data object Loading : Load<Nothing>
    data class Ready<T>(val value: T) : Load<T>
    data class Failed(val error: Throwable) : Load<Nothing>
}

class Loader<T>(val state: Load<T>, val reload: () -> Unit) {
    val value: T? get() = (state as? Load.Ready<T>)?.value
}

/**
 * Loads [block] for the current backend, again whenever [keys] change or anything is changed
 * through [AppState.act]. While reloading it keeps showing what it had, so lists do not flash.
 */
@Composable
fun <T> rememberLoad(vararg keys: Any?, block: suspend (Backend) -> T): Loader<T> {
    val app = LocalApp.current
    val backend = app.backend
    var attempt by remember { mutableIntStateOf(0) }
    var state by remember(backend, *keys) { mutableStateOf<Load<T>>(Load.Loading) }
    LaunchedEffect(backend, app.dataVersion, attempt, *keys) {
        if (backend == null) return@LaunchedEffect
        if (state is Load.Failed) state = Load.Loading
        state = try {
            Load.Ready(block(backend))
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Load.Failed(e)
        }
    }
    return Loader(state) { attempt++ }
}
