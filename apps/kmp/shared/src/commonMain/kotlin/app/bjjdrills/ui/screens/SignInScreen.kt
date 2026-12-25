package app.bjjdrills.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.sp
import app.bjjdrills.data.AuthRules
import app.bjjdrills.data.Belt
import app.bjjdrills.data.friendlyMessage
import app.bjjdrills.i18n.I18n
import app.bjjdrills.i18n.Language
import app.bjjdrills.i18n.S
import app.bjjdrills.ui.AuthPage
import app.bjjdrills.ui.Field
import app.bjjdrills.ui.Label
import app.bjjdrills.ui.LinkButton
import app.bjjdrills.ui.LocalApp
import app.bjjdrills.ui.Muted
import app.bjjdrills.ui.Palette
import app.bjjdrills.ui.Panel
import app.bjjdrills.ui.PrimaryButton
import app.bjjdrills.ui.ScreenList
import app.bjjdrills.ui.SecondaryButton
import app.bjjdrills.ui.Space
import app.bjjdrills.ui.Title
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/**
 * The way in, in four pages: sign in (with the demo first, since it needs nothing), create an
 * account, ask for a reset code, and set a new password with it. The server address and the
 * email carry from page to page, so nothing is typed twice.
 */
@Composable
fun SignInScreen() {
    val app = LocalApp.current
    val scope = rememberCoroutineScope()
    var server by remember { mutableStateOf(app.savedServer) }
    var error by remember(app.authPage) { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }

    /** Runs [action] with the page locked; any refusal shows under the form. */
    fun go(problem: String? = null, action: suspend () -> Unit) {
        if (problem != null) {
            error = problem
            return
        }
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

    val form = AuthForm(server, { server = it }, error, busy, ::go)
    when (app.authPage) {
        AuthPage.SIGN_IN -> SignInPage(form)
        AuthPage.SIGN_UP -> SignUpPage(form)
        AuthPage.FORGOT -> ForgotPage(form)
        AuthPage.RESET -> ResetPage(form)
    }
}

/** What every page shares: the server, the current error, and the way to send. */
private class AuthForm(
    val server: String,
    val setServer: (String) -> Unit,
    val error: String?,
    val busy: Boolean,
    val go: (problem: String?, action: suspend () -> Unit) -> Unit,
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun SignInPage(form: AuthForm) {
    val app = LocalApp.current
    var password by remember { mutableStateOf("") }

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
                PrimaryButton(S.exploreDemo, onClick = { form.go(null) { app.startDemo() } }, enabled = !form.busy)
                LinkButton(
                    S.exploreAdmin,
                    { form.go(null) { app.startDemo(asAdmin = true) } },
                    color = Palette.accent,
                )
            }
        }

        item {
            Spacer(Modifier.height(Space.md))
            Label(S.orSignIn)
        }
        serverField(form)
        item { Field(app.authEmail, { app.authEmail = it }, S.email, keyboard = KeyboardType.Email) }
        item { Field(password, { password = it }, S.password, keyboard = KeyboardType.Password, password = true) }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                LinkButton(S.forgotPassword, { app.authPage = AuthPage.FORGOT }, color = Palette.accent)
            }
        }

        errorLine(form)

        item {
            PrimaryButton(
                if (form.busy) S.signingIn else S.signIn,
                onClick = {
                    form.go(AuthRules.email(app.authEmail)) { app.signIn(form.server, app.authEmail, password) }
                },
                enabled = !form.busy && app.authEmail.isNotBlank() && password.isNotBlank(),
            )
        }
        googleButton(form)
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
                LinkButton(S.newHere, { app.authPage = AuthPage.SIGN_UP }, color = Palette.accent)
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

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun SignUpPage(form: AuthForm) {
    val app = LocalApp.current
    var name by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var again by remember { mutableStateOf("") }
    var belt by remember { mutableStateOf(Belt.WHITE) }

    ScreenList {
        backRow { app.authPage = AuthPage.SIGN_IN }
        item { Title(S.signUpTitle) }
        googleButton(form)
        item { Divider() }
        serverField(form)
        item { Field(name, { name = it }, S.displayName) }
        item { Field(app.authEmail, { app.authEmail = it }, S.email, keyboard = KeyboardType.Email) }
        item { Field(password, { password = it }, S.password, keyboard = KeyboardType.Password, password = true) }
        item { Muted(S.passwordRule, size = 12) }
        item { Field(again, { again = it }, S.confirmPassword, keyboard = KeyboardType.Password, password = true) }
        item {
            Label(S.beltLabel)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                // Coral and red are worn after decades at black: nobody signs up with them.
                listOf(Belt.WHITE, Belt.BLUE, Belt.PURPLE, Belt.BROWN, Belt.BLACK).forEach { option ->
                    FilterChip(
                        selected = belt == option,
                        onClick = { belt = option },
                        label = { Text(S.belt(option)) },
                        colors = FilterChipDefaults.filterChipColors(
                            containerColor = Palette.surface,
                            labelColor = Palette.muted,
                            selectedContainerColor = Palette.text,
                            selectedLabelColor = Palette.surface,
                        ),
                        border = FilterChipDefaults.filterChipBorder(
                            enabled = true, selected = belt == option,
                            borderColor = Palette.border, selectedBorderColor = Palette.text,
                        ),
                        shape = RoundedCornerShape(50),
                    )
                }
            }
        }

        errorLine(form)

        item {
            PrimaryButton(
                if (form.busy) S.creatingAccount else S.signUpButton,
                onClick = {
                    val problem = AuthRules.first(
                        AuthRules.name(name),
                        AuthRules.email(app.authEmail),
                        AuthRules.password(password),
                        AuthRules.confirm(password, again),
                    )
                    form.go(problem) { app.register(form.server, name, app.authEmail, password, belt) }
                },
                enabled = !form.busy && name.isNotBlank() && app.authEmail.isNotBlank() && password.isNotBlank(),
            )
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
                LinkButton(S.haveAccount, { app.authPage = AuthPage.SIGN_IN }, color = Palette.accent)
            }
        }
    }
}

@Composable
private fun ForgotPage(form: AuthForm) {
    val app = LocalApp.current
    ScreenList {
        backRow { app.authPage = AuthPage.SIGN_IN }
        item { Title(S.forgotTitle) }
        item { Muted(S.forgotBody) }
        serverField(form)
        item { Field(app.authEmail, { app.authEmail = it }, S.email, keyboard = KeyboardType.Email) }
        errorLine(form)
        item {
            PrimaryButton(
                if (form.busy) S.sending else S.sendCode,
                onClick = { form.go(AuthRules.email(app.authEmail)) { app.forgotPassword(form.server, app.authEmail) } },
                enabled = !form.busy && app.authEmail.isNotBlank(),
            )
        }
    }
}

@Composable
private fun ResetPage(form: AuthForm) {
    val app = LocalApp.current
    var code by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var again by remember { mutableStateOf("") }

    ScreenList {
        backRow { app.authPage = AuthPage.FORGOT }
        item { Title(S.resetTitle) }
        item { Muted(S.codeSentTo(app.authEmail)) }
        item { Muted(S.codeExpiry, size = 12) }
        item {
            Field(
                code,
                { typed -> code = typed.filter { it.isDigit() }.take(6) },
                S.codeLabel,
                keyboard = KeyboardType.NumberPassword,
                placeholder = "123456",
            )
        }
        item { Field(password, { password = it }, S.newPassword, keyboard = KeyboardType.Password, password = true) }
        item { Muted(S.passwordRule, size = 12) }
        item { Field(again, { again = it }, S.confirmPassword, keyboard = KeyboardType.Password, password = true) }
        errorLine(form)
        item {
            PrimaryButton(
                S.setPassword,
                onClick = {
                    val problem = AuthRules.first(
                        AuthRules.code(code),
                        AuthRules.password(password),
                        AuthRules.confirm(password, again),
                    )
                    form.go(problem) { app.resetPassword(form.server, app.authEmail, code, password) }
                },
                enabled = !form.busy && code.length == 6 && password.isNotBlank(),
            )
        }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
                LinkButton(
                    S.resendCode,
                    { form.go(null) { app.forgotPassword(form.server, app.authEmail) } },
                    color = Palette.accent,
                )
            }
        }
    }
}

// ─────────────────────────────── Shared pieces ───────────────────────────────

private fun androidx.compose.foundation.lazy.LazyListScope.serverField(form: AuthForm) {
    item {
        Field(
            form.server, form.setServer, S.serverAddress,
            keyboard = KeyboardType.Uri, placeholder = "192.168.1.10:3000",
        )
    }
    item { Muted(S.serverHelp, size = 12) }
}

private fun androidx.compose.foundation.lazy.LazyListScope.errorLine(form: AuthForm) {
    form.error?.let { message -> item { Text(message, color = Palette.danger) } }
}

private fun androidx.compose.foundation.lazy.LazyListScope.backRow(onBack: () -> Unit) {
    item {
        Spacer(Modifier.height(Space.sm))
        LinkButton("‹ " + S.back, onBack, color = Palette.muted)
    }
}

/** Google, on every build: one without a client ID explains what it is missing. */
private fun androidx.compose.foundation.lazy.LazyListScope.googleButton(form: AuthForm) {
    item {
        val app = LocalApp.current
        SecondaryButton(
            "G  " + S.continueWithGoogle,
            onClick = { form.go(null) { app.signInWithGoogle(form.server) } },
            modifier = Modifier.fillMaxWidth(),
            enabled = !form.busy,
        )
    }
}

@Composable
private fun Divider() {
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
        HorizontalDivider(Modifier.weight(1f), color = Palette.border)
        Text("  " + S.orDivider + "  ", color = Palette.muted)
        HorizontalDivider(Modifier.weight(1f), color = Palette.border)
    }
}
