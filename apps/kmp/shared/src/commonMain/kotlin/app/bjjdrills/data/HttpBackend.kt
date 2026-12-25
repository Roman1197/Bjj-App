package app.bjjdrills.data

import io.ktor.client.engine.HttpClientEngine
import io.ktor.client.HttpClientConfig
import io.ktor.client.HttpClient
import app.bjjdrills.i18n.I18n
import app.bjjdrills.i18n.Language
import app.bjjdrills.i18n.S
import app.bjjdrills.platform.KeyValueStore
import app.bjjdrills.platform.createHttpClient
import io.ktor.client.call.body
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.header
import io.ktor.client.request.parameter
import io.ktor.client.request.request
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.HttpStatusCode
import io.ktor.http.contentType
import io.ktor.http.isSuccess
import io.ktor.serialization.kotlinx.json.json
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.addJsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray

/** One JSON setup for the whole app: tolerant reading, and optional fields left out on writing. */
internal val ApiJson = Json {
    ignoreUnknownKeys = true
    coerceInputValues = true
    encodeDefaults = true
    // The API's optional fields reject an explicit null, so absent values are left out.
    explicitNulls = false
}

/**
 * The real API. Tokens are kept in [store], so a session survives restarts.
 *
 * One refresh at a time: when several requests find the access token expired together, the
 * first refreshes and the rest reuse its result. Each refresh token is single-use, and the
 * server treats a second use as theft and ends the session.
 */
class HttpBackend(
    baseUrl: String,
    private val store: KeyValueStore,
    private val onSessionEnded: () -> Unit,
    /** Tests pass a mock engine; the app uses the platform's own. */
    engine: HttpClientEngine? = null,
) : Backend {
    private val base = baseUrl.trimEnd('/')
    override val label: String = base
    override val isDemo: Boolean = false

    private val setup: HttpClientConfig<*>.() -> Unit = {
        expectSuccess = false
        install(ContentNegotiation) { json(ApiJson) }
        install(HttpTimeout) {
            connectTimeoutMillis = 8_000
            requestTimeoutMillis = 20_000
        }
    }
    private val client = if (engine != null) HttpClient(engine, setup) else createHttpClient(setup)
    private val refreshLock = Mutex()

    val hasSession: Boolean get() = store.get(REFRESH_KEY) != null

    suspend fun login(email: String, password: String) =
        authenticate("/auth/login", encode(LoginInput(email, password)))

    suspend fun register(email: String, password: String, displayName: String, belt: Belt, timezone: String) =
        authenticate("/auth/register", encode(RegisterInput(email, password, displayName, belt, timezone)))

    /** Sends a reset code by email. The server answers the same whether or not the account exists. */
    suspend fun forgotPassword(email: String, locale: String) {
        val response = attempt(HttpMethod.Post, "/auth/password/forgot", encode(ForgotPasswordInput(email, locale)), emptyMap(), null)
        if (!response.status.isSuccess()) throw toApiException(response)
    }

    suspend fun resetPassword(email: String, code: String, password: String) =
        authenticate("/auth/password/reset", encode(ResetPasswordInput(email, code, password)))

    suspend fun socialLogin(provider: String, idToken: String, displayName: String?) =
        authenticate("/auth/social", encode(SocialLoginInput(provider, idToken, displayName)))

    /** Any call that answers with tokens: keeps them, so the session starts. */
    private suspend fun authenticate(path: String, body: JsonElement) {
        val response = attempt(HttpMethod.Post, path, body, emptyMap(), null)
        if (!response.status.isSuccess()) throw toApiException(response)
        saveTokens(response.body())
    }

    override suspend fun me(): MeResponse = get("/me")

    override suspend fun signOut() {
        runCatching { send(HttpMethod.Post, "/auth/logout") }
        clearTokens()
    }

    override suspend fun deleteAccount() {
        send(HttpMethod.Delete, "/me")
        clearTokens()
    }

    // Content arrives in English and is shown in the app's language (see Localize.kt).

    override suspend fun techniques(query: String?, type: TechniqueType?, cursor: String?, positionSlug: String?): Page<TechniqueListItem> =
        get<Page<TechniqueListItem>>(
            "/techniques",
            mapOf(
                "limit" to "30",
                "q" to query?.takeIf { it.isNotBlank() },
                "type" to type?.name,
                "cursor" to cursor,
                "positionSlug" to positionSlug,
            ),
        ).let { page -> page.copy(items = page.items.map { it.translated() }) }

    override suspend fun technique(slug: String): TechniqueDetail = get<TechniqueDetail>("/techniques/$slug").translated()

    override suspend fun programs(): List<ProgramListItem> =
        get<Page<ProgramListItem>>("/programs", mapOf("limit" to "50")).items.map { it.translated() }

    override suspend fun program(slug: String): ProgramDetail = get<ProgramDetail>("/programs/$slug").translated()

    /** The drill animations the admin site manages, as drills.json text. */
    override suspend fun drillLibrary(): String? = get<JsonElement>("/drills").toString()

    override suspend fun trainingDrills(category: DrillCategory?, positionSlug: String?, techniqueSlug: String?): List<TrainingDrillItem> =
        get<List<TrainingDrillItem>>(
            "/training-drills",
            mapOf("category" to category?.name, "positionSlug" to positionSlug, "techniqueSlug" to techniqueSlug),
        )
            .map { it.translated() }

    override suspend fun generatePlan(input: GeneratePlanInput): Plan {
        val path = if (input.weeks != null) "/plans/cycle/generate" else "/plans/session/generate"
        return send(HttpMethod.Post, path, encode(input)).body<Plan>().translated()
    }

    override suspend fun savePlan(input: SavePlanInput): Plan =
        send(HttpMethod.Post, "/plans", encode(input)).body<Plan>().translated()

    override suspend fun plans(): List<PlanListItem> = get("/plans")

    override suspend fun plan(id: String): Plan = get<Plan>("/plans/$id").translated()

    override suspend fun deletePlan(id: String) {
        send(HttpMethod.Delete, "/plans/$id")
    }

    override suspend fun completePlanSession(sessionId: String, input: CompletePlanSessionInput) {
        send(HttpMethod.Post, "/plans/sessions/$sessionId/complete", encode(input))
    }

    override suspend fun contentTranslations(language: Language): Map<String, String> =
        if (language == Language.ENGLISH) emptyMap() else get("/translations/${language.code}")

    override suspend fun enroll(programId: String) {
        send(HttpMethod.Post, "/programs/$programId/enroll")
    }

    override suspend fun completeLesson(lessonId: String) {
        send(HttpMethod.Post, "/lessons/$lessonId/progress", encode(LessonProgressInput(0, completed = true)))
    }

    override suspend fun trainingStats(): TrainingStats = get("/training/stats")

    override suspend fun logSession(input: CreateTrainingSessionInput) {
        send(HttpMethod.Post, "/training/sessions", encode(input))
    }

    override suspend fun myAssignments(): List<AthleteAssignment> = get("/assignments")

    override suspend fun setAssignmentStatus(assignmentId: String, status: AssignmentStatus) {
        send(HttpMethod.Patch, "/assignments/$assignmentId", encode(UpdateAssignmentInput(status)))
    }

    override suspend fun createAcademy(input: CreateAcademyInput): CreatedAcademy =
        send(HttpMethod.Post, "/academies", encode(input)).body()

    override suspend fun allAcademies(): List<AdminAcademy> = get("/academies")

    override suspend fun academy(academyId: String): AcademyDetail = get("/academies/$academyId")

    override suspend fun roster(academyId: String, sort: RosterSort, inactiveOnly: Boolean): List<RosterEntry> =
        get("/academies/$academyId/roster", mapOf("sort" to sort.query, "inactiveOnly" to inactiveOnly.toString()))

    override suspend fun assignableAthletes(academyId: String): List<AssignableAthlete> =
        get("/academies/$academyId/athletes")

    override suspend fun athlete(academyId: String, athleteId: String): AthleteDetail =
        get("/academies/$academyId/athletes/$athleteId")

    override suspend fun coachAssignments(academyId: String, filter: AssignmentFilter): List<CoachAssignment> =
        get("/academies/$academyId/assignments", mapOf("status" to filter.query))

    override suspend fun createAssignment(input: CreateAssignmentInput) {
        send(HttpMethod.Post, "/assignments", encode(input))
    }

    override suspend fun classes(academyId: String): List<ClassSessionSummary> = get("/academies/$academyId/classes")

    override suspend fun createClass(academyId: String, input: CreateClassInput): String =
        send(HttpMethod.Post, "/academies/$academyId/classes", encode(input)).body<Created>().id

    override suspend fun classAttendance(academyId: String, classId: String): ClassAttendance =
        get("/academies/$academyId/classes/$classId")

    override suspend fun markAttendance(academyId: String, classId: String, entries: List<AttendanceEntry>) {
        // Built by hand: a null status must be sent as an explicit null, which clears the mark.
        val body = buildJsonObject {
            putJsonArray("entries") {
                entries.forEach { entry ->
                    addJsonObject {
                        put("userId", entry.userId)
                        put("status", entry.status?.name)
                    }
                }
            }
        }
        send(HttpMethod.Put, "/academies/$academyId/classes/$classId/attendance", body)
    }

    override suspend fun deleteClass(academyId: String, classId: String) {
        send(HttpMethod.Delete, "/academies/$academyId/classes/$classId")
    }

    override suspend fun timetable(academyId: String): Timetable = get("/academies/$academyId/timetable")

    override suspend fun setTimezone(academyId: String, timezone: String) {
        send(HttpMethod.Put, "/academies/$academyId/timetable/timezone", encode(TimezoneInput(timezone)))
    }

    override suspend fun addSlot(academyId: String, input: TimetableSlotInput) {
        send(HttpMethod.Post, "/academies/$academyId/timetable", encode(input))
    }

    override suspend fun removeSlot(academyId: String, slotId: String) {
        send(HttpMethod.Delete, "/academies/$academyId/timetable/$slotId")
    }

    override suspend fun timetableToday(academyId: String): TimetableDay = get("/academies/$academyId/timetable/day")

    override suspend fun openSlot(academyId: String, slotId: String): String =
        send(HttpMethod.Post, "/academies/$academyId/timetable/$slotId/open", JsonObject(emptyMap())).body<OpenedClass>().id

    // ─────────────────────────── plumbing ───────────────────────────

    private inline fun <reified T> encode(value: T): JsonElement = ApiJson.encodeToJsonElement(value)

    private suspend inline fun <reified T> get(path: String, query: Map<String, String?> = emptyMap()): T =
        send(HttpMethod.Get, path, null, query).body()

    private suspend fun send(
        method: HttpMethod,
        path: String,
        body: JsonElement? = null,
        query: Map<String, String?> = emptyMap(),
    ): HttpResponse {
        val token = store.get(ACCESS_KEY)
        var response = attempt(method, path, body, query, token)
        if (response.status == HttpStatusCode.Unauthorized && store.get(REFRESH_KEY) != null) {
            val fresh = refresh(staleAccess = token)
            if (fresh != null) response = attempt(method, path, body, query, fresh)
        }
        if (!response.status.isSuccess()) throw toApiException(response)
        return response
    }

    private suspend fun attempt(
        method: HttpMethod,
        path: String,
        body: JsonElement?,
        query: Map<String, String?>,
        token: String?,
    ): HttpResponse = try {
        client.request(base + path) {
            this.method = method
            query.forEach { (key, value) -> if (value != null) parameter(key, value) }
            if (token != null) header(HttpHeaders.Authorization, "Bearer $token")
            if (body != null) {
                contentType(ContentType.Application.Json)
                setBody(body)
            }
        }
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        throw ApiException(0, S.unreachable(base))
    }

    /** Returns a usable access token, or null when the session is over. */
    private suspend fun refresh(staleAccess: String?): String? = refreshLock.withLock {
        val current = store.get(ACCESS_KEY)
        // Another request refreshed while this one waited: use its token, do not refresh twice.
        if (current != null && current != staleAccess) return current
        val refreshToken = store.get(REFRESH_KEY) ?: return null

        val response = attempt(HttpMethod.Post, "/auth/refresh", encode(RefreshInput(refreshToken)), emptyMap(), null)
        if (!response.status.isSuccess()) {
            clearTokens()
            onSessionEnded()
            return null
        }
        val tokens: AuthTokens = response.body()
        saveTokens(tokens)
        tokens.accessToken
    }

    private fun saveTokens(tokens: AuthTokens) {
        store.set(ACCESS_KEY, tokens.accessToken)
        store.set(REFRESH_KEY, tokens.refreshToken)
    }

    private fun clearTokens() {
        store.set(ACCESS_KEY, null)
        store.set(REFRESH_KEY, null)
    }

    private suspend fun toApiException(response: HttpResponse): ApiException {
        val status = response.status.value
        val json = runCatching { ApiJson.parseToJsonElement(response.bodyAsText()).jsonObject }.getOrNull()
        val code = (json?.get("code") as? JsonPrimitive)?.contentOrNull
        val local = when (status) {
            401 -> S.wrongLogin
            403 -> S.noAccess
            404 -> S.notFound
            429 -> S.tooManyAttempts
            in 500..599 -> S.serverProblem(status)
            else -> null
        }
        // The server writes in English. Its words are more specific, so English keeps them; other
        // languages get ours for the common cases, and the server's only for the rest (validation).
        val fromServer = json?.let(::messageOf)
        val message = (if (I18n.language == Language.ENGLISH) fromServer ?: local else local ?: fromServer)
            ?: S.serverProblem(status)
        return ApiException(status, message, code)
    }

    /** Nest sends `message` as a string or a list; the validation pipe adds `errors`. */
    private fun messageOf(json: JsonObject): String? {
        val firstError = (json["errors"] as? JsonArray)?.firstOrNull() as? JsonObject
        if (firstError != null) {
            val field = (firstError["path"] as? JsonPrimitive)?.contentOrNull
            val text = (firstError["message"] as? JsonPrimitive)?.contentOrNull
            if (text != null) return if (field.isNullOrBlank()) text else "$field: $text"
        }
        return when (val message = json["message"]) {
            is JsonPrimitive -> message.contentOrNull
            is JsonArray -> message.firstOrNull()?.jsonPrimitive?.contentOrNull
            else -> null
        }
    }

    companion object {
        private const val ACCESS_KEY = "http.accessToken"
        private const val REFRESH_KEY = "http.refreshToken"
    }
}

/**
 * What people type for a server, made into the API's base URL: "192.168.1.10:3000" becomes
 * "http://192.168.1.10:3000/v1". A full URL with its own path is left alone.
 */
fun normalizeServerUrl(input: String): String {
    var url = input.trim().trimEnd('/')
    if (url.isEmpty()) return url
    if (!url.startsWith("http://") && !url.startsWith("https://")) url = "http://$url"
    val afterScheme = url.substringAfter("://")
    if (!afterScheme.contains('/')) url = "$url/v1"
    return url
}
