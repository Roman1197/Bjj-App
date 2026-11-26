package app.bjjdrills.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.items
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
import app.bjjdrills.data.AccessTier
import app.bjjdrills.data.AssignmentStatus
import app.bjjdrills.data.CreateAcademyInput
import app.bjjdrills.data.CreateTrainingSessionInput
import app.bjjdrills.data.Ruleset
import app.bjjdrills.data.friendlyMessage
import app.bjjdrills.ui.BeltChip
import app.bjjdrills.ui.ConfirmDialog
import app.bjjdrills.ui.Field
import app.bjjdrills.ui.Label
import app.bjjdrills.ui.LinkButton
import app.bjjdrills.ui.LoadContent
import app.bjjdrills.ui.LocalApp
import app.bjjdrills.ui.Muted
import app.bjjdrills.ui.Palette
import app.bjjdrills.ui.Panel
import app.bjjdrills.ui.Pill
import app.bjjdrills.ui.PrimaryButton
import app.bjjdrills.ui.Route
import app.bjjdrills.ui.ScreenList
import app.bjjdrills.ui.SecondaryButton
import app.bjjdrills.ui.Segmented
import app.bjjdrills.ui.Space
import app.bjjdrills.ui.StatRow
import app.bjjdrills.ui.StatTile
import app.bjjdrills.ui.StreakTile
import app.bjjdrills.ui.Tab
import app.bjjdrills.ui.Title
import app.bjjdrills.ui.rememberLoad
import app.bjjdrills.util.deviceZone
import app.bjjdrills.util.now
import app.bjjdrills.util.relativeDay
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable
fun TrainScreen() {
    val app = LocalApp.current
    val stats = rememberLoad { it.trainingStats() }
    val assignments = rememberLoad { it.myAssignments() }
    var ruleset by remember { mutableStateOf(Ruleset.GI) }
    var minutes by remember { mutableStateOf("60") }
    var rounds by remember { mutableStateOf("5") }

    ScreenList {
        item { Title("Train") }
        item {
            LoadContent(stats) { s ->
                StatRow {
                    StreakTile(s.currentStreakWeeks, s.sessionsThisWeek)
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                        Row { StatTile("${s.totalSessions}", "Sessions logged") }
                        Row { StatTile("${s.totalMinutes / 60}", "Total hours") }
                    }
                }
            }
        }

        item { Label("Log today's session", Modifier) }
        item { Segmented(listOf(Ruleset.GI to "Gi", Ruleset.NOGI to "No-gi"), ruleset, { ruleset = it }) }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                Field(minutes, { minutes = it.filter(Char::isDigit).take(3) }, "Minutes", Modifier.weight(1f), KeyboardType.Number)
                Field(rounds, { rounds = it.filter(Char::isDigit).take(2) }, "Rounds rolled", Modifier.weight(1f), KeyboardType.Number)
            }
        }
        item {
            val mins = minutes.toIntOrNull() ?: 0
            PrimaryButton("Log session", {
                app.act(onDone = { app.toast("Session logged. See you on the mat.") }) {
                    it.logSession(CreateTrainingSessionInput(now().toString(), mins, ruleset, rounds.toIntOrNull() ?: 0))
                }
            }, enabled = mins in 1..600)
        }

        item { Label("From your coach", Modifier) }
        item {
            LoadContent(assignments) { list ->
                if (list.isEmpty()) Muted("Nothing assigned. When a coach sets you a drill or a program, it shows up here.")
            }
        }
        assignments.value?.let { list ->
            items(list, key = { it.id }) { a ->
                val done = a.myStatus == AssignmentStatus.COMPLETED
                Panel(onClick = {
                    if (a.content.kind == "technique") app.navigator.push(Route.Technique(a.content.slug)) else app.navigator.push(Route.Program(a.content.slug))
                }) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                        Text(a.content.title, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                        if (a.isOverdue) Pill("Overdue", Palette.coralSoft, Palette.danger)
                    }
                    Muted(
                        "${a.coach.displayName} · ${if (a.scope == "academy") "whole gym" else "for you"}" +
                            (a.dueAt?.let { " · due ${relativeDay(it)}" } ?: ""),
                        size = 12,
                    )
                    a.message?.let { Text("“$it”", color = Palette.muted, fontSize = 13.sp) }
                    if (done) {
                        LinkButton("✓ Done (undo)", { app.act { it.setAssignmentStatus(a.id, AssignmentStatus.ASSIGNED) } }, color = Palette.success)
                    } else {
                        SecondaryButton("Mark done", { app.act { it.setAssignmentStatus(a.id, AssignmentStatus.COMPLETED) } })
                    }
                }
            }
        }
    }
}

@Composable
fun MeScreen() {
    val app = LocalApp.current
    val me = app.me ?: return
    var confirmDelete by remember { mutableStateOf(false) }

    ScreenList {
        item {
            Title(me.profile.displayName)
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                if (me.isAdmin) Pill("Admin", Palette.gold, Palette.text)
                BeltChip(me.profile.belt, me.profile.stripes)
                Muted(me.email, size = 13)
            }
        }
        item {
            Panel {
                Label("Membership")
                Text(me.entitlement.tier.name, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                if (me.entitlement.tier != AccessTier.ELITE) {
                    PrimaryButton("See plans", { app.navigator.push(Route.Paywall) }, color = Palette.gold, textColor = Palette.text)
                }
            }
        }
        if (me.isAdmin) {
            item {
                Panel(highlight = Palette.gold) {
                    Label("Admin")
                    Muted(
                        "Every technique and program is open, early access included, and the Coach tab " +
                            "reaches every academy. Changes you make at a gym you don't belong to are recorded.",
                    )
                }
            }
        }
        item {
            // Always shown: the Coach tab stays hidden until you coach somewhere, so this is the
            // way in for someone starting their first academy.
            Panel {
                Label("Academies")
                if (me.academies.isEmpty()) Muted("You're not in an academy yet.")
                me.academies.forEach { Text("${it.name} · ${it.role.name.lowercase()}", fontWeight = FontWeight.SemiBold) }
                SecondaryButton("Create an academy", { app.navigator.push(Route.CreateAcademy) })
            }
        }
        item {
            Panel {
                Label("Connected to")
                Text(app.backend?.label ?: "—")
                if (app.backend?.isDemo == true) Muted("Demo data lives on this phone and resets when the app closes.", size = 12)
            }
        }
        item {
            Spacer(Modifier.height(Space.sm))
            LinkButton(if (app.backend?.isDemo == true) "Leave the demo" else "Sign out", { app.signOut() }, color = Palette.danger)
            if (app.backend?.isDemo == false) LinkButton("Delete account", { confirmDelete = true }, color = Palette.muted)
        }
    }

    if (confirmDelete) {
        ConfirmDialog(
            title = "Delete your account?",
            text = "This permanently deletes your training history, notes and progress. It cannot be undone.",
            confirmLabel = "Delete",
            onConfirm = { app.signOut(deleteAccount = true) },
            onDismiss = { confirmDelete = false },
        )
    }
}

/** Creating an academy makes you its owner, which is what turns on the coach tools. */
@Composable
fun CreateAcademyScreen() {
    val app = LocalApp.current
    val scope = rememberCoroutineScope()
    var name by remember { mutableStateOf("") }
    var city by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val slug = slugify(name)

    ScreenList {
        item { Muted("Your academy gets an invite code, a roster, a timetable and the tools to assign drills to your students.") }
        item { Field(name, { name = it }, "Academy name", placeholder = "Gracie Barra Riga") }
        item { Field(city, { city = it }, "City (optional)") }
        if (slug.isNotEmpty()) item { Muted("Web address: $slug", size = 12) }
        error?.let { item { Text(it, color = Palette.danger) } }
        item {
            PrimaryButton(if (busy) "Creating…" else "Create academy", {
                busy = true
                error = null
                scope.launch {
                    try {
                        app.backend?.createAcademy(
                            CreateAcademyInput(name.trim(), slug, city.trim().ifBlank { null }, deviceZone().id),
                        )
                        app.refreshMe()
                        app.changed()
                        app.navigator.switchTab(Tab.COACH)
                        app.toast("${name.trim()} is ready. Share the invite code from the Coach tab.")
                    } catch (e: CancellationException) {
                        throw e
                    } catch (e: Exception) {
                        error = e.friendlyMessage()
                    } finally {
                        busy = false
                    }
                }
            }, enabled = !busy && name.trim().length >= 2 && slug.length >= 2)
        }
    }
}

/** "Gracie Barra Riga!" → "gracie-barra-riga", the API's lowercase-kebab-case slug. */
fun slugify(text: String): String =
    text.lowercase()
        .map { if (it.isLetterOrDigit() && it.code < 128) it else '-' }
        .joinToString("")
        .split('-')
        .filter { it.isNotEmpty() }
        .joinToString("-")
        .take(60)
        .trimEnd('-')
