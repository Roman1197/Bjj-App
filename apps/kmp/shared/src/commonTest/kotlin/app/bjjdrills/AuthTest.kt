package app.bjjdrills

import app.bjjdrills.data.ApiException
import app.bjjdrills.data.AuthRules
import app.bjjdrills.data.Belt
import app.bjjdrills.data.HttpBackend
import app.bjjdrills.i18n.I18n
import app.bjjdrills.i18n.Language
import app.bjjdrills.i18n.S
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.client.request.HttpRequestData
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.content.TextContent
import io.ktor.http.headersOf
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** The account rules match the server's, and each account call sends what the API expects. */
class AuthTest {
    @AfterTest
    fun english() {
        I18n.language = Language.ENGLISH
    }

    @Test
    fun rulesMatchTheServer() {
        assertNull(AuthRules.email("ana@example.com"))
        assertNotNull(AuthRules.email("ana@example"))
        assertNotNull(AuthRules.email("not an email"))
        assertNull(AuthRules.password("longenough1"))
        assertNotNull(AuthRules.password("short1"))
        assertNotNull(AuthRules.password("onlyletters"))
        assertNotNull(AuthRules.password("1234567890"))
        assertNull(AuthRules.name("Ana"))
        assertNotNull(AuthRules.name(" A "))
        assertNull(AuthRules.code("012345"))
        assertNotNull(AuthRules.code("12345"))
        assertNotNull(AuthRules.code("12a456"))
        assertEquals(S.passwordsDontMatch, AuthRules.confirm("a", "b"))
        assertEquals(S.nameTooShort, AuthRules.first(null, S.nameTooShort, S.emailInvalid))
    }

    @Test
    fun rulesSpeakTheAppsLanguage() {
        I18n.language = Language.RUSSIAN
        assertEquals("Пароли не совпадают.", AuthRules.confirm("a", "b"))
    }

    private val sent = mutableListOf<Pair<String, Map<String, String>>>()

    private fun bodyOf(request: HttpRequestData): Map<String, String> {
        val text = (request.body as? TextContent)?.text ?: return emptyMap()
        return Json.parseToJsonElement(text).jsonObject.mapValues { it.value.jsonPrimitive.content }
    }

    private fun backend(status: HttpStatusCode = HttpStatusCode.OK): Pair<HttpBackend, MemoryStore> {
        val store = MemoryStore()
        val engine = MockEngine { request ->
            sent += request.url.encodedPath to bodyOf(request)
            val tokens = """{"accessToken":"access-token-123","refreshToken":"refresh-token-12345678901","expiresIn":900}"""
            when {
                !status.value.let { it in 200..299 } -> respond(
                    """{"message":"Could not create that account"}""", status,
                    headersOf(HttpHeaders.ContentType, "application/json"),
                )
                request.url.encodedPath.endsWith("/forgot") -> respond("", HttpStatusCode.NoContent)
                else -> respond(tokens, HttpStatusCode.OK, headersOf(HttpHeaders.ContentType, "application/json"))
            }
        }
        return HttpBackend("http://test/v1", store, {}, engine) to store
    }

    @Test
    fun registerSendsTheBeltAndKeepsTheSession() = runTest {
        val (http, _) = backend()
        http.register("ana@example.com", "longenough1", "Ana", Belt.BLUE, "America/Sao_Paulo")
        val (path, body) = sent.single()
        assertEquals("/v1/auth/register", path)
        assertEquals("BLUE", body["belt"])
        assertEquals("America/Sao_Paulo", body["timezone"])
        assertTrue(http.hasSession)
    }

    @Test
    fun forgotAsksInTheAppsLanguageAndStartsNoSession() = runTest {
        val (http, _) = backend()
        http.forgotPassword("ana@example.com", "pt")
        val (path, body) = sent.single()
        assertEquals("/v1/auth/password/forgot", path)
        assertEquals("pt", body["locale"])
        assertFalse(http.hasSession)
    }

    @Test
    fun resetAndGoogleSignIn() = runTest {
        val (http, _) = backend()
        http.resetPassword("ana@example.com", "123456", "longenough1")
        http.socialLogin("google", "google-id-token-0123456789", null)
        assertEquals(listOf("/v1/auth/password/reset", "/v1/auth/social"), sent.map { it.first })
        assertEquals("123456", sent[0].second["code"])
        assertEquals("google", sent[1].second["provider"])
        // A missing name is left out, not sent as null: the API refuses an explicit null.
        assertFalse("displayName" in sent[1].second)
        assertTrue(http.hasSession)
    }

    @Test
    fun aRefusalCarriesItsStatus() = runTest {
        val (http, _) = backend(HttpStatusCode.Conflict)
        val error = assertFailsWith<ApiException> { http.register("ana@example.com", "longenough1", "Ana", Belt.WHITE, "UTC") }
        assertEquals(409, error.status)
        assertFalse(http.hasSession)
    }
}
