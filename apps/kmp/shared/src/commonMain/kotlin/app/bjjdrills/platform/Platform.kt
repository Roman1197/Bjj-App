package app.bjjdrills.platform

import io.ktor.client.HttpClient
import io.ktor.client.HttpClientConfig

/** Small persistent key-value storage: the session tokens, the server address, demo state. */
interface KeyValueStore {
    fun get(key: String): String?
    fun set(key: String, value: String?)
}

/** An HTTP client on the platform's own engine: OkHttp on Android, NSURLSession on iOS. */
expect fun createHttpClient(config: HttpClientConfig<*>.() -> Unit): HttpClient
