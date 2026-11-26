package app.bjjdrills.android

import android.app.Activity
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import app.bjjdrills.i18n.S
import app.bjjdrills.platform.PlatformAuth
import app.bjjdrills.platform.ProviderAccount
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential

/**
 * Sign in with Google through Android's Credential Manager: the system's account sheet, then an
 * ID token for [webClientId]. The server checks the token against Google's keys, so nothing
 * here is trusted on its own.
 */
class GoogleAuth(private val activity: Activity, private val webClientId: String) : PlatformAuth {
    override val googleAvailable: Boolean = webClientId.isNotBlank()

    override suspend fun google(): ProviderAccount? {
        val request = GetCredentialRequest.Builder()
            .addCredentialOption(GetSignInWithGoogleOption.Builder(webClientId).build())
            .build()
        val credential = try {
            CredentialManager.create(activity).getCredential(activity, request).credential
        } catch (e: GetCredentialCancellationException) {
            return null
        } catch (e: GetCredentialException) {
            throw IllegalStateException(e.errorMessage?.toString()?.takeIf { it.isNotBlank() } ?: S.somethingWrong, e)
        }
        if (credential !is CustomCredential || credential.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
            throw IllegalStateException(S.somethingWrong)
        }
        val google = GoogleIdTokenCredential.createFrom(credential.data)
        return ProviderAccount(google.idToken, google.displayName)
    }
}
