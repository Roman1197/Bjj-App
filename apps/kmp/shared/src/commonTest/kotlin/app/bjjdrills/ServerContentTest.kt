package app.bjjdrills

import app.bjjdrills.data.HttpBackend
import app.bjjdrills.drills.DrillLibrary
import app.bjjdrills.i18n.I18n
import app.bjjdrills.i18n.Language
import app.bjjdrills.i18n.ServerContent
import app.bjjdrills.i18n.localized
import app.bjjdrills.platform.KeyValueStore
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlinx.coroutines.test.runTest
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull

internal class MemoryStore : KeyValueStore {
    private val map = mutableMapOf<String, String>()
    override fun get(key: String) = map[key]
    override fun set(key: String, value: String?) {
        if (value == null) map.remove(key) else map[key] = value
    }
}

/** What the admin site manages reaches the app: drills, and translations of server content. */
class ServerContentTest {
    private val json = headersOf(HttpHeaders.ContentType, "application/json")

    private val engine = MockEngine { request ->
        when (request.url.encodedPath) {
            "/v1/drills" -> respond(
                """{"poses":{"p":{"a":{"hip":[100,100],"torso":180,"head":184,"armN":[0,0],"armF":[0,0],"legN":[0,0],"legF":[0,0]},
                   "b":{"hip":[120,100],"torso":0,"head":4,"armN":[0,0],"armF":[0,0],"legN":[0,0],"legF":[0,0]}}},
                   "drills":[{"id":"new-sweep","kind":"technique","title":"New Sweep","steps":[{"from":"p","caption":"Do it."}]}]}""",
                HttpStatusCode.OK,
                json,
            )
            "/v1/translations/es" -> respond("""{"New Sweep":"Barrida nueva","Do it.":"Hazlo."}""", HttpStatusCode.OK, json)
            "/v1/techniques/new-sweep" -> respond(
                """{"id":"t1","slug":"new-sweep","name":"New Sweep","type":"SWEEP","level":"FUNDAMENTAL","ruleset":"BOTH",
                   "accessTier":"FREE","isPlayable":true,"keyDetails":["Do it.","Untranslated detail"]}""",
                HttpStatusCode.OK,
                json,
            )
            else -> respond("""{"message":"not found"}""", HttpStatusCode.NotFound, json)
        }
    }

    private val backend = HttpBackend("http://test/v1", MemoryStore(), {}, engine)

    @AfterTest
    fun reset() {
        I18n.language = Language.ENGLISH
        ServerContent.tables = emptyMap()
        DrillLibrary.use(null)
    }

    @Test
    fun drillsFromTheServerReplaceTheBuiltInOnes() = runTest {
        DrillLibrary.use(backend.drillLibrary())
        assertNotNull(DrillLibrary.forSlug("new-sweep"))
        assertNull(DrillLibrary.forSlug("armbar-from-closed-guard"))
        DrillLibrary.use(null)
        assertNotNull(DrillLibrary.forSlug("armbar-from-closed-guard"))
    }

    @Test
    fun aLibraryThatDoesNotParseKeepsTheBuiltInDrills() {
        DrillLibrary.use("""{"drills":[{"id":"x"}]}""")
        assertEquals(15, DrillLibrary.all.size)
    }

    @Test
    fun serverContentIsShownInTheAppsLanguage() = runTest {
        I18n.language = Language.SPANISH
        ServerContent.tables = mapOf(Language.SPANISH to backend.contentTranslations(Language.SPANISH))
        val t = backend.technique("new-sweep")
        assertEquals("Barrida nueva", t.name)
        assertEquals(listOf("Hazlo.", "Untranslated detail"), t.keyDetails)
        // The server's translation wins over the built-in one for the same text.
        ServerContent.tables = mapOf(Language.SPANISH to mapOf("Rear Naked Choke" to "Mata león (servidor)"))
        assertEquals("Mata león (servidor)", "Rear Naked Choke".localized())
    }

    @Test
    fun englishNeedsNoDownload() = runTest {
        assertEquals(emptyMap(), backend.contentTranslations(Language.ENGLISH))
    }
}
