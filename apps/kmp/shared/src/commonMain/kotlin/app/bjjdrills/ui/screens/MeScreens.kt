package app.bjjdrills.ui.screens

import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.RadioButton
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.clickable
import app.bjjdrills.i18n.Language
import app.bjjdrills.i18n.S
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
        item { Title(S.train) }
        item {
            LoadContent(stats) { s ->
                StatRow {
                    StreakTile(s.currentStreakWeeks, s.sessionsThisWeek)
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                        Row { StatTile("${s.totalSessions}", S.sessionsLogged) }
                        Row { StatTile("${s.totalMinutes / 60}", S.totalHours) }
                    }
                }
            }
        }

        item { BuildSessionCard() }

        item { Label(S.logToday) }
        item { Segmented(listOf(Ruleset.GI to S.gi, Ruleset.NOGI to S.noGi), ruleset, { ruleset = it }) }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                Field(minutes, { minutes = it.filter(Char::isDigit).take(3) }, S.minutes, Modifier.weight(1f), KeyboardType.Number)
                Field(rounds, { rounds = it.filter(Char::isDigit).take(2) }, S.roundsRolled, Modifier.weight(1f), KeyboardType.Number)
            }
        }
        item {
            val mins = minutes.toIntOrNull() ?: 0
            PrimaryButton(S.logSession, {
                app.act(onDone = { app.toast(S.sessionLoggedToast) }) {
                    it.logSession(CreateTrainingSessionInput(now().toString(), mins, ruleset, rounds.toIntOrNull() ?: 0))
                }
            }, enabled = mins in 1..600)
        }

        item { Label(S.fromYourCoach) }
        item {
            LoadContent(assignments) { list ->
                if (list.isEmpty()) Muted(S.nothingAssigned)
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
                        if (a.isOverdue) Pill(S.overdue, Palette.coralSoft, Palette.danger)
                    }
                    Muted(
                        "${a.coach.displayName} · ${if (a.scope == "academy") S.wholeGym else S.forYou}" +
                            (a.dueAt?.let { " · " + S.due(relativeDay(it)) } ?: ""),
                        size = 12,
                    )
                    a.message?.let { Text("“$it”", color = Palette.muted, fontSize = 13.sp) }
                    if (done) {
                        LinkButton(S.doneUndo, { app.act { it.setAssignmentStatus(a.id, AssignmentStatus.ASSIGNED) } }, color = Palette.success)
                    } else {
                        SecondaryButton(S.markDone, { app.act { it.setAssignmentStatus(a.id, AssignmentStatus.COMPLETED) } })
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
                if (me.isAdmin) Pill(S.admin, Palette.gold, Palette.text)
                BeltChip(me.profile.belt, me.profile.stripes)
                Muted(me.email, size = 13)
            }
        }
        item {
            Panel {
                Label(S.membership)
                Text(me.entitlement.tier.name, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                if (me.entitlement.tier != AccessTier.ELITE) {
                    PrimaryButton(S.seePlans, { app.navigator.push(Route.Paywall) }, color = Palette.gold, textColor = Palette.text)
                }
            }
        }
        if (me.isAdmin) {
            item {
                Panel(highlight = Palette.gold) {
                    Label(S.admin)
                    Muted(S.adminBody)
                }
            }
        }
        item {
            // Always shown: the Coach tab stays hidden until you coach somewhere, so this is the
            // way in for someone starting their first academy.
            Panel {
                Label(S.academies)
                if (me.academies.isEmpty()) Muted(S.notInAcademy)
                me.academies.forEach { Text("${it.name} · ${S.roleAt(it.role.name)}", fontWeight = FontWeight.SemiBold) }
                SecondaryButton(S.createAnAcademy, { app.navigator.push(Route.CreateAcademy) })
            }
        }
        item {
            Panel {
                Label(S.connectedTo)
                Text(
                    when {
                        app.backend?.isDemo != true -> app.backend?.label ?: "—"
                        me.isAdmin -> S.demoDataAdmin
                        else -> S.demoData
                    },
                )
                if (app.backend?.isDemo == true) Muted(S.demoNote, size = 12)
            }
        }
        item {
            Panel {
                Label(S.language)
                Column(verticalArrangement = Arrangement.spacedBy(Space.xs)) {
                    // Each language is written in itself, so whoever can read it finds it.
                    (listOf<Language?>(null) + Language.entries).forEach { language ->
                        val chosen = app.languageChoice == language
                        Row(
                            Modifier.fillMaxWidth().heightIn(min = Space.tap).clickable { app.chooseLanguage(language) },
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(Space.sm),
                        ) {
                            RadioButton(selected = chosen, onClick = { app.chooseLanguage(language) }, colors = RadioButtonDefaults.colors(selectedColor = Palette.accent))
                            Text(language?.nativeName ?: S.languageAuto, fontWeight = if (chosen) FontWeight.SemiBold else FontWeight.Normal)
                        }
                    }
                }
            }
        }
        item {
            Spacer(Modifier.height(Space.sm))
            LinkButton(if (app.backend?.isDemo == true) S.leaveDemo else S.signOut, { app.signOut() }, color = Palette.danger)
            if (app.backend?.isDemo == false) LinkButton(S.deleteAccount, { confirmDelete = true }, color = Palette.muted)
        }
    }

    if (confirmDelete) {
        ConfirmDialog(
            title = S.deleteAccountTitle,
            text = S.deleteAccountBody,
            confirmLabel = S.delete,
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
        item { Muted(S.createAcademyIntro) }
        item { Field(name, { name = it }, S.academyName, placeholder = "Gracie Barra Riga") }
        item { Field(city, { city = it }, S.cityOptional) }
        if (slug.isNotEmpty()) item { Muted(S.webAddress(slug), size = 12) }
        error?.let { item { Text(it, color = Palette.danger) } }
        item {
            PrimaryButton(if (busy) S.creating else S.createAcademy, {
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
                        app.toast(S.academyReady(name.trim()))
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
