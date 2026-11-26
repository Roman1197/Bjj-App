package app.bjjdrills.ui.screens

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
            Muted("Techniques, programs and your training log. Coach tools for your gym.")
        }

        app.signInNotice?.let { notice ->
            item { Text(notice, color = Palette.goldInk) }
        }

        item {
            Panel(highlight = Palette.accent) {
                Text("Explore the app", fontWeight = FontWeight.Bold, fontSize = 17.sp)
                Muted(
                    "A full demo gym: techniques, programs, a roster, classes and a timetable. " +
                        "No server needed. Changes reset when the app closes.",
                )
                PrimaryButton("Explore with demo data", onClick = { go { app.startDemo() } }, enabled = !busy)
                LinkButton(
                    "Explore as admin: everything unlocked",
                    { go { app.startDemo(asAdmin = true) } },
                    color = Palette.accent,
                )
            }
        }

        item {
            Spacer(Modifier.height(Space.md))
            Label("Or sign in to your server")
        }
        item {
            Field(
                server, { server = it }, "Server address",
                keyboard = KeyboardType.Uri, placeholder = "192.168.1.10:3000",
            )
        }
        item {
            Muted(
                "The computer running `pnpm stack:up`, on the same wifi as this phone. " +
                    "Its address and port, like 192.168.1.10:3000.",
                size = 12,
            )
        }
        item { Field(email, { email = it }, "Email", keyboard = KeyboardType.Email) }
        item { Field(password, { password = it }, "Password", keyboard = KeyboardType.Password, password = true) }

        error?.let { message -> item { Text(message, color = Palette.danger) } }

        item {
            PrimaryButton(
                if (busy) "Signing in…" else "Sign in",
                onClick = { go { app.signIn(server, email, password, register = false) } },
                enabled = !busy && email.isNotBlank() && password.isNotBlank(),
            )
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
                LinkButton("Create an account", onClick = {
                    if (password.length < 10) {
                        error = "Use a password of at least 10 characters, with a letter and a number."
                    } else {
                        go { app.signIn(server, email, password, register = true) }
                    }
                }, color = Palette.muted)
            }
        }
    }
}
