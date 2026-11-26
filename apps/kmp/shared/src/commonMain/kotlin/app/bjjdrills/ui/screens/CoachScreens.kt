package app.bjjdrills.ui.screens

import app.bjjdrills.i18n.S
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.TextButton
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.bjjdrills.data.AssignmentFilter
import app.bjjdrills.data.AssignmentStatus
import app.bjjdrills.data.CreateAssignmentInput
import app.bjjdrills.data.RosterEntry
import app.bjjdrills.data.RosterSort
import app.bjjdrills.ui.Avatar
import app.bjjdrills.ui.BeltChip
import app.bjjdrills.ui.EmptyBlock
import app.bjjdrills.ui.Field
import app.bjjdrills.ui.Label
import app.bjjdrills.ui.LoadContent
import app.bjjdrills.ui.LocalApp
import app.bjjdrills.ui.Muted
import app.bjjdrills.ui.Palette
import app.bjjdrills.ui.Panel
import app.bjjdrills.ui.Pill
import app.bjjdrills.ui.PrimaryButton
import app.bjjdrills.ui.ProgressLine
import app.bjjdrills.ui.Route
import app.bjjdrills.ui.ScreenList
import app.bjjdrills.ui.SecondaryButton
import app.bjjdrills.ui.Segmented
import app.bjjdrills.ui.Space
import app.bjjdrills.ui.StatRow
import app.bjjdrills.ui.StatTile
import app.bjjdrills.ui.Title
import app.bjjdrills.ui.rememberLoad
import app.bjjdrills.util.now
import app.bjjdrills.util.relativeDay
import app.bjjdrills.util.shortDate
import kotlinx.datetime.Instant
import kotlin.time.Duration.Companion.days

fun RosterSort.label(): String = when (this) {
    RosterSort.ACTIVITY -> S.sortQuietest
    RosterSort.NAME -> S.sortName
    RosterSort.BELT -> S.sortBelt
    RosterSort.JOINED -> S.sortJoined
}

fun AssignmentFilter.label(): String = when (this) {
    AssignmentFilter.OPEN -> S.filterOpen
    AssignmentFilter.COMPLETED -> S.filterDone
    AssignmentFilter.ALL -> S.filterAll
}

/** No session in two weeks, or never: the people a coach opens this app to find. */
fun RosterEntry.isQuiet(): Boolean {
    val last = lastTrainedAt?.let { runCatching { Instant.parse(it) }.getOrNull() } ?: return true
    return now() - last > 14.days
}

@Composable
fun CoachScreen() {
    val app = LocalApp.current
    val isAdmin = app.me?.isAdmin == true
    // Admins reach every academy; everyone else, the ones they own or coach at.
    val everyAcademy = rememberLoad(isAdmin) { if (isAdmin) it.allAcademies() else emptyList() }
    val mine = app.me?.coachAcademies.orEmpty()
    val academies = (mine.map { it.id to it.name } + everyAcademy.value.orEmpty().map { it.id to it.name })
        .distinctBy { it.first }
    var selected by remember { mutableStateOf<String?>(null) }
    var picking by remember { mutableStateOf(false) }
    val academyId = academies.firstOrNull { it.first == selected }?.first ?: academies.firstOrNull()?.first

    if (academyId == null && isAdmin && everyAcademy.value == null) {
        LoadContent(everyAcademy) {}
        return
    }
    if (academyId == null) {
        ScreenList {
            item {
                EmptyBlock(S.noAcademyTitle, S.noAcademyBody, S.createAnAcademy) { app.navigator.push(Route.CreateAcademy) }
            }
        }
        return
    }

    val detail = rememberLoad(academyId) { it.academy(academyId) }
    val roster = rememberLoad(academyId) { it.roster(academyId, RosterSort.ACTIVITY, false) }
    val open = rememberLoad(academyId) { it.coachAssignments(academyId, AssignmentFilter.OPEN) }

    ScreenList {
        if (isAdmin) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                    Pill(S.admin, Palette.gold, Palette.text)
                    Muted(
                        if (mine.any { it.id == academyId }) S.youCoachHere else S.adminViewing,
                        size = 12,
                    )
                }
            }
        }
        if (academies.size > 1) {
            item { SecondaryButton(S.switchAcademy(academies.size), { picking = true }, Modifier.fillMaxWidth()) }
        }
        item {
            LoadContent(detail) { a ->
                Column {
                    Title(a.name)
                    Muted(S.membersAndCoaches(a.memberCount, a.coachCount))
                }
            }
        }
        item {
            val athletes = roster.value?.filter { it.role.name == "ATHLETE" }.orEmpty()
            StatRow {
                StatTile("${athletes.count { it.isQuiet() }}", S.goneQuiet, Palette.danger)
                StatTile("${open.value?.size ?: 0}", S.openAssignments)
            }
        }
        item { PrimaryButton(S.takeAttendance, { app.navigator.push(Route.Classes(academyId)) }) }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                SecondaryButton(S.assign, { app.navigator.push(Route.Assign(academyId)) }, Modifier.weight(1f))
                SecondaryButton(S.roster, { app.navigator.push(Route.Roster(academyId)) }, Modifier.weight(1f))
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                SecondaryButton(S.assignments, { app.navigator.push(Route.CoachAssignments(academyId)) }, Modifier.weight(1f))
                SecondaryButton(S.timetable, { app.navigator.push(Route.TimetableRoute(academyId)) }, Modifier.weight(1f))
            }
        }
        detail.value?.let { a ->
            item {
                Panel {
                    Label(S.inviteCode)
                    Text(a.inviteCode, fontWeight = FontWeight.ExtraBold, fontSize = 24.sp, letterSpacing = 2.sp)
                    Muted(S.inviteHelp, size = 12)
                }
            }
        }
        item { Label(S.notTrainingLately) }
        val quiet = roster.value?.filter { it.role.name == "ATHLETE" && it.isQuiet() }.orEmpty()
        if (roster.value != null && quiet.isEmpty()) item { Muted(S.everyoneTrained) }
        items(quiet.take(5), key = { it.userId }) { entry -> RosterRow(entry) { app.navigator.push(Route.Athlete(academyId, entry.userId)) } }
    }

    if (picking) {
        AlertDialog(
            onDismissRequest = { picking = false },
            containerColor = Palette.surface,
            title = { Text(S.academy, color = Palette.text, fontWeight = FontWeight.Bold) },
            text = {
                LazyColumn {
                    items(academies, key = { it.first }) { (id, name) ->
                        TextButton(
                            onClick = {
                                selected = id
                                picking = false
                            },
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text(
                                name,
                                color = if (id == academyId) Palette.accent else Palette.text,
                                fontWeight = if (id == academyId) FontWeight.Bold else FontWeight.Normal,
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                    }
                }
            },
            confirmButton = {},
            dismissButton = { TextButton(onClick = { picking = false }) { Text(S.close, color = Palette.muted) } },
        )
    }
}

@Composable
private fun RosterRow(entry: RosterEntry, onClick: () -> Unit) {
    Panel(onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.md)) {
            Avatar(entry.displayName)
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                    Text(entry.displayName, fontWeight = FontWeight.Bold)
                    if (entry.role.name != "ATHLETE") Pill(S.roleAt(entry.role.name), Palette.goldSoft, Palette.goldInk)
                }
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                    BeltChip(entry.belt, entry.stripes)
                    Text(
                        if (entry.lastTrainedAt == null) S.neverTrained else S.trained(relativeDay(entry.lastTrainedAt)),
                        color = if (entry.isQuiet()) Palette.danger else Palette.muted,
                        fontSize = 12.sp,
                    )
                }
            }
            Column(horizontalAlignment = Alignment.End) {
                Text("${entry.sessionsLast30Days}", fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                Muted(S.last30Short, size = 11)
            }
        }
    }
}

@Composable
fun RosterScreen(academyId: String) {
    val app = LocalApp.current
    var sort by remember { mutableStateOf(RosterSort.ACTIVITY) }
    var quietOnly by remember { mutableStateOf(false) }
    val roster = rememberLoad(academyId, sort, quietOnly) { it.roster(academyId, sort, quietOnly) }

    ScreenList {
        item { Segmented(RosterSort.entries.map { it to it.label() }, sort, { sort = it }) }
        item {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(S.onlyQuiet, fontWeight = FontWeight.SemiBold)
                    Muted(S.noSession14, size = 12)
                }
                Switch(
                    checked = quietOnly,
                    onCheckedChange = { quietOnly = it },
                    colors = SwitchDefaults.colors(checkedTrackColor = Palette.accent),
                )
            }
        }
        item {
            LoadContent(roster) { list ->
                Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                    Muted(S.members(list.size), size = 12)
                    if (list.isEmpty()) Muted(S.nobodyHere)
                    list.forEach { entry -> RosterRow(entry) { app.navigator.push(Route.Athlete(academyId, entry.userId)) } }
                }
            }
        }
    }
}

@Composable
fun AthleteScreen(academyId: String, athleteId: String) {
    val app = LocalApp.current
    val loader = rememberLoad(academyId, athleteId) { it.athlete(academyId, athleteId) }
    LoadContent(loader) { a ->
        ScreenList {
            item {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.md)) {
                    Avatar(a.displayName, 56)
                    Column {
                        Title(a.displayName)
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                            BeltChip(a.belt, a.stripes)
                            Muted(S.joined(relativeDay(a.joinedAt)), size = 12)
                        }
                    }
                }
            }
            item {
                StatRow {
                    StatTile(relativeDay(a.stats.lastTrainedAt), S.lastTrained)
                    StatTile("${a.stats.sessionsLast30Days}", S.sessions30)
                    StatTile("${a.stats.totalMinutes / 60}", S.totalHours)
                }
            }
            item {
                StatRow {
                    StatTile("${(a.attendance.rate * 100).toInt()}%", S.classAttendance)
                    StatTile("${a.attendance.attended}/${a.attendance.classesHeld}", S.classesAttended)
                    StatTile("${a.attendance.streak}", S.classStreak)
                }
            }
            item { PrimaryButton(S.assignTo(a.displayName.substringBefore(' ')), { app.navigator.push(Route.Assign(academyId, athleteId)) }) }

            item { Label(S.assignments) }
            if (a.assignments.isEmpty()) item { Muted(S.nothingAssignedYet) }
            items(a.assignments, key = { it.id }) { assignment ->
                Panel {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                        Text(assignment.title, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                        when {
                            assignment.status == AssignmentStatus.COMPLETED -> Pill(S.done, Palette.successSoft, Palette.success)
                            assignment.isOverdue -> Pill(S.overdue, Palette.coralSoft, Palette.danger)
                        }
                    }
                }
            }

            item { Label(S.programs) }
            if (a.programs.isEmpty()) item { Muted(S.notEnrolled) }
            items(a.programs, key = { it.programId }) { p ->
                Panel {
                    Text(p.title, fontWeight = FontWeight.SemiBold)
                    ProgressLine(if (p.lessonTotal == 0) 0f else p.lessonsCompleted.toFloat() / p.lessonTotal)
                    Muted(S.lessonsOf(p.lessonsCompleted, p.lessonTotal), size = 12)
                }
            }

            item { Label(S.recentSessions) }
            if (a.recentSessions.isEmpty()) item { Muted(S.noSessions) }
            items(a.recentSessions, key = { it.id }) { s ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("${shortDate(s.date)} · ${s.ruleset.label()}")
                    Muted(S.minutesRounds(s.minutes, s.rounds))
                }
            }
        }
    }
}

@Composable
fun CoachAssignmentsScreen(academyId: String) {
    val app = LocalApp.current
    var filter by remember { mutableStateOf(AssignmentFilter.OPEN) }
    val loader = rememberLoad(academyId, filter) { it.coachAssignments(academyId, filter) }

    ScreenList {
        item { Segmented(AssignmentFilter.entries.map { it to it.label() }, filter, { filter = it }) }
        item { PrimaryButton(S.newAssignment, { app.navigator.push(Route.Assign(academyId)) }) }
        item {
            LoadContent(loader) { list ->
                Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                    if (list.isEmpty()) {
                        EmptyBlock(S.noAssignments, S.noAssignmentsBody)
                    }
                    list.forEach { a ->
                        Panel {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                                Text(a.content.title, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                                if (a.isOverdue) Pill(S.overdue, Palette.coralSoft, Palette.danger)
                            }
                            Muted(
                                (if (a.target.kind == "academy") S.wholeGymTitle else a.target.displayName.orEmpty()) +
                                    " · ${if (a.content.kind == "program") S.kindProgram else S.kindTechnique} · ${S.setWhen(relativeDay(a.createdAt))}",
                                size = 12,
                            )
                            ProgressLine(if (a.completion.total == 0) 0f else a.completion.completed.toFloat() / a.completion.total)
                            Muted(S.doneOf(a.completion.completed, a.completion.total), size = 12)
                        }
                    }
                }
            }
        }
    }
}

private enum class AssignWhat { TECHNIQUE, PROGRAM }

@Composable
fun AssignScreen(academyId: String, athleteId: String?) {
    val app = LocalApp.current
    var who by remember { mutableStateOf(athleteId) } // null = the whole gym
    var whole by remember { mutableStateOf(athleteId == null) }
    var what by remember { mutableStateOf(AssignWhat.TECHNIQUE) }
    var query by remember { mutableStateOf("") }
    var techniqueId by remember { mutableStateOf<String?>(null) }
    var programId by remember { mutableStateOf<String?>(null) }
    var message by remember { mutableStateOf("") }

    val athletes = rememberLoad(academyId) { it.assignableAthletes(academyId) }
    val techniques = rememberLoad(query) { it.techniques(query, null, null) }
    val programs = rememberLoad { it.programs() }
    val ready = (whole || who != null) && (if (what == AssignWhat.TECHNIQUE) techniqueId != null else programId != null)

    ScreenList {
        item { Label(S.who) }
        item { Segmented(listOf(true to S.wholeGymTitle, false to S.oneAthlete), whole, { whole = it }) }
        if (!whole) {
            item {
                LoadContent(athletes) { list ->
                    Column(verticalArrangement = Arrangement.spacedBy(Space.xs)) {
                        list.forEach { athlete ->
                            Panel(onClick = { who = athlete.userId }, highlight = if (who == athlete.userId) Palette.accent else Palette.border) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                                    Text(athlete.displayName, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                                    BeltChip(athlete.belt)
                                }
                            }
                        }
                    }
                }
            }
        }

        item { Label(S.what) }
        item { Segmented(listOf(AssignWhat.TECHNIQUE to S.technique, AssignWhat.PROGRAM to S.program), what, { what = it }) }
        if (what == AssignWhat.TECHNIQUE) {
            item { Field(query, { query = it }, S.searchTechniques) }
            item {
                LoadContent(techniques) { page ->
                    Column(verticalArrangement = Arrangement.spacedBy(Space.xs)) {
                        page.items.take(12).forEach { t ->
                            Panel(onClick = { techniqueId = t.id }, highlight = if (techniqueId == t.id) Palette.accent else Palette.border) {
                                Text(t.name, fontWeight = FontWeight.SemiBold)
                                Muted(listOfNotNull(t.position?.name, t.level.label()).joinToString(" · "), size = 12)
                            }
                        }
                    }
                }
            }
        } else {
            item {
                LoadContent(programs) { list ->
                    Column(verticalArrangement = Arrangement.spacedBy(Space.xs)) {
                        list.forEach { p ->
                            Panel(onClick = { programId = p.id }, highlight = if (programId == p.id) Palette.accent else Palette.border) {
                                Text(p.title, fontWeight = FontWeight.SemiBold)
                                Muted("${S.modules(p.moduleCount)} · ${p.level.label()}", size = 12)
                            }
                        }
                    }
                }
            }
        }

        item { Field(message, { message = it.take(1000) }, S.noteOptional) }
        item {
            PrimaryButton(S.assign, {
                app.act(onDone = {
                    app.toast(S.assigned)
                    app.navigator.back()
                }) {
                    it.createAssignment(
                        CreateAssignmentInput(
                            athleteId = if (whole) null else who,
                            academyId = if (whole) academyId else null,
                            techniqueId = if (what == AssignWhat.TECHNIQUE) techniqueId else null,
                            programId = if (what == AssignWhat.PROGRAM) programId else null,
                            message = message.trim().ifBlank { null },
                        ),
                    )
                }
            }, enabled = ready)
        }
    }
}
