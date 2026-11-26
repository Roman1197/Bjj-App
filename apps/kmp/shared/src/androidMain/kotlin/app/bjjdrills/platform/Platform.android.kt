package app.bjjdrills.platform

import android.content.Context
import io.ktor.client.HttpClient
import io.ktor.client.HttpClientConfig
import io.ktor.client.engine.okhttp.OkHttp

actual fun deviceLanguageCode(): String = java.util.Locale.getDefault().language

actual fun createHttpClient(config: HttpClientConfig<*>.() -> Unit): HttpClient = HttpClient(OkHttp, config)

/**
 * SharedPreferences, private to the app. Unlike the Keychain-backed store of a release build
 * this is not encrypted at rest; it holds a preview build's session, not payment data.
 */
class AndroidKeyValueStore(context: Context) : KeyValueStore {
    private val prefs = context.getSharedPreferences("bjj-drills", Context.MODE_PRIVATE)

    override fun get(key: String): String? = prefs.getString(key, null)

    override fun set(key: String, value: String?) {
        prefs.edit().apply { if (value == null) remove(key) else putString(key, value) }.apply()
    }
}
