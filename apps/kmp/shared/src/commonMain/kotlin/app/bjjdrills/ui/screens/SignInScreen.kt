package app.bjjdrills.ui.screens

import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.ui.Alignment
import androidx.compose.foundation.layout.padding
import app.bjjdrills.i18n.Language
import app.bjjdrills.i18n.I18n
import app.bjjdrills.i18n.S
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.sp
import app.bjjdrills.data.friendlyMessage
import app.bjjdrills.ui.Field
import app.bjjdrills.ui.Label
import app.bjjdrills.ui.LinkButton
import app.bjjdrills.ui.LocalApp
import app.bjjdrills.ui.Muted
import app.bjjdrills.ui.Palette
import app.bjjdrills.ui.Panel
import app.bjjdrills.ui.PrimaryButton
import app.bjjdrills.ui.ScreenList
import app.bjjdrills.ui.Space
import app.bjjdrills.ui.Title
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/**
 * Two ways in. The demo needs nothing at all, so it comes first: it is how most people will
 * open a preview build. A server sign-in is for when the backend is running somewhere.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SignInScreen() {
    val app = LocalApp.current
    val scope = rememberCoroutineScope()
    var server by remember { mutableStateOf(app.savedServer) }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }

    fun go(action: suspend () -> Unit) {
        busy = true
        error = null
        scope.launch {
            try {
                action()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                error = e.friendlyMessage()
            } finally {
                busy = false
            }
        }
    }

    ScreenList {
        item {
            Spacer(Modifier.height(Space.lg))
            Title("BJJ Drills")
            Muted(S.tagline)
        }

        app.signInNotice?.let { notice ->
            item { Text(notice, color = Palette.goldInk) }
        }

        item {
            Panel(highlight = Palette.accent) {
                Text(S.exploreTitle, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                Muted(S.exploreBody)
                PrimaryButton(S.exploreDemo, onClick = { go { app.startDemo() } }, enabled = !busy)
                LinkButton(
                    S.exploreAdmin,
                    { go { app.startDemo(asAdmin = true) } },
                    color = Palette.accent,
                )
            }
        }

        item {
            Spacer(Modifier.height(Space.md))
            Label(S.orSignIn)
        }
        item {
            Field(
                server, { server = it }, S.serverAddress,
                keyboard = KeyboardType.Uri, placeholder = "192.168.1.10:3000",
            )
        }
        item {
            Muted(S.serverHelp, size = 12)
        }
        item { Field(email, { email = it }, S.email, keyboard = KeyboardType.Email) }
        item { Field(password, { password = it }, S.password, keyboard = KeyboardType.Password, password = true) }

        error?.let { message -> item { Text(message, color = Palette.danger) } }

        item {
            PrimaryButton(
                if (busy) S.signingIn else S.signIn,
                onClick = { go { app.signIn(server, email, password, register = false) } },
                enabled = !busy && email.isNotBlank() && password.isNotBlank(),
            )
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
                LinkButton(S.createAccount, onClick = {
                    if (password.length < 10) {
                        error = S.passwordRule
                    } else {
                        go { app.signIn(server, email, password, register = true) }
                    }
                }, color = Palette.muted)
            }
        }
        item {
            // The language, before anything else depends on reading it. Each name in itself.
            FlowRow(
                Modifier.fillMaxWidth().padding(top = Space.md),
                horizontalArrangement = Arrangement.spacedBy(Space.xs, Alignment.CenterHorizontally),
            ) {
                Language.entries.forEach { language ->
                    val current = I18n.language == language
                    LinkButton(language.nativeName, { app.chooseLanguage(language) }, color = if (current) Palette.accent else Palette.muted)
                }
            }
        }
    }
}
