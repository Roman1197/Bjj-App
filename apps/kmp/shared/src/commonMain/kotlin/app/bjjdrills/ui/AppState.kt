package app.bjjdrills.ui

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
import app.bjjdrills.platform.KeyValueStore
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

enum class Tab(val label: String, val glyph: String) {
    LIBRARY("Library", "▤"),
    TRAIN("Train", "◷"),
    COACH("Coach", "◎"),
    ME("Me", "●"),
}

/** Every screen beyond a tab's root. Data, so the back stack survives recomposition. */
sealed interface Route {
    val title: String

    data class Technique(val slug: String) : Route { override val title = "Technique" }
    data class Program(val slug: String) : Route { override val title = "Program" }
    data class Position(val id: String) : Route { override val title = "Position" }
    data class Lesson(val programSlug: String, val lessonId: String) : Route { override val title = "Lesson" }
    data object Paywall : Route { override val title = "Plans" }
    data object CreateAcademy : Route { override val title = "New academy" }
    data class Roster(val academyId: String) : Route { override val title = "Roster" }
    data class Athlete(val academyId: String, val athleteId: String) : Route { override val title = "Athlete" }
    data class CoachAssignments(val academyId: String) : Route { override val title = "Assignments" }
    data class Assign(val academyId: String, val athleteId: String? = null) : Route { override val title = "Assign" }
    data class Classes(val academyId: String) : Route { override val title = "Classes" }
    data class Register(val academyId: String, val classId: String) : Route { override val title = "Register" }
    data class TimetableRoute(val academyId: String) : Route { override val title = "Timetable" }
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
class AppState(private val store: KeyValueStore) {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    val navigator = Navigator()
    val snackbar = SnackbarHostState()

    var backend by mutableStateOf<Backend?>(null)
        private set
    var me by mutableStateOf<MeResponse?>(null)
        private set
    var booting by mutableStateOf(true)
        private set
    var signInNotice by mutableStateOf<String?>(null)

    /** Bumped after every change, so whatever is on screen reloads with it. */
    var dataVersion by mutableIntStateOf(0)
        private set

    val savedServer: String get() = store.get(SERVER_KEY).orEmpty()

    fun restore() {
        scope.launch {
            try {
                when (store.get(MODE_KEY)) {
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
    suspend fun signIn(serverInput: String, email: String, password: String, register: Boolean) {
        val server = normalizeServerUrl(serverInput)
        require(server.isNotEmpty()) { "Enter your server's address, or explore the demo." }
        store.set(SERVER_KEY, server)
        val http = HttpBackend(server, store, ::sessionEnded)
        if (register) {
            http.register(email.trim().lowercase(), password, email.substringBefore('@').ifBlank { "Grappler" })
        } else {
            http.login(email.trim().lowercase(), password)
        }
        me = http.me()
        backend = http
        store.set(MODE_KEY, MODE_SERVER)
        signInNotice = null
        navigator.switchTab(Tab.LIBRARY)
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
            signInNotice = "Your session ended. Sign in again."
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
