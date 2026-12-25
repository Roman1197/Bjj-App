package app.bjjdrills.platform

/** What a provider's sign-in hands back: the ID token the server checks, and the name shown there. */
data class ProviderAccount(val idToken: String, val displayName: String?)

/**
 * Sign-in through the phone's own accounts. Android asks Google through Credential Manager;
 * a build without a Google client ID, and iOS for now, have none.
 */
interface PlatformAuth {
    /** False when this build cannot offer Google at all (no client ID was set when it was built). */
    val googleAvailable: Boolean

    /** The signed-in Google account, or null when the person closed the picker. Throws on failure. */
    suspend fun google(): ProviderAccount?
}

object NoPlatformAuth : PlatformAuth {
    override val googleAvailable: Boolean = false
    override suspend fun google(): ProviderAccount? = null
}
