package app.bjjdrills.ui.screens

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
                EmptyBlock(
                    "No academy yet",
                    "Create an academy to invite your students, assign drills, and see who is actually training.",
                    "Create an academy",
                ) { app.navigator.push(Route.CreateAcademy) }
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
                    Pill("Admin", Palette.gold, Palette.text)
                    Muted(
                        if (mine.any { it.id == academyId }) {
                            "You coach here."
                        } else {
                            "You see this gym as its owner would. Changes you make are recorded."
                        },
                        size = 12,
                    )
                }
            }
        }
        if (academies.size > 1) {
            item { SecondaryButton("Switch academy (${academies.size})", { picking = true }, Modifier.fillMaxWidth()) }
        }
        item {
            LoadContent(detail) { a ->
                Column {
                    Title(a.name)
                    Muted("${a.memberCount} members · ${a.coachCount} ${if (a.coachCount == 1) "coach" else "coaches"}")
                }
            }
        }
        item {
            val athletes = roster.value?.filter { it.role.name == "ATHLETE" }.orEmpty()
            StatRow {
                StatTile("${athletes.count { it.isQuiet() }}", "Gone quiet (14 days)", Palette.danger)
                StatTile("${open.value?.size ?: 0}", "Open assignments")
            }
        }
        item { PrimaryButton("Take attendance", { app.navigator.push(Route.Classes(academyId)) }) }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                SecondaryButton("Assign", { app.navigator.push(Route.Assign(academyId)) }, Modifier.weight(1f))
                SecondaryButton("Roster", { app.navigator.push(Route.Roster(academyId)) }, Modifier.weight(1f))
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                SecondaryButton("Assignments", { app.navigator.push(Route.CoachAssignments(academyId)) }, Modifier.weight(1f))
                SecondaryButton("Timetable", { app.navigator.push(Route.TimetableRoute(academyId)) }, Modifier.weight(1f))
            }
        }
        detail.value?.let { a ->
            item {
                Panel {
                    Label("Invite code")
                    Text(a.inviteCode, fontWeight = FontWeight.ExtraBold, fontSize = 24.sp, letterSpacing = 2.sp)
                    Muted("Athletes join your academy with this code.", size = 12)
                }
            }
        }
        item { Label("Not training lately") }
        val quiet = roster.value?.filter { it.role.name == "ATHLETE" && it.isQuiet() }.orEmpty()
        if (roster.value != null && quiet.isEmpty()) item { Muted("Everyone has trained in the last two weeks.") }
        items(quiet.take(5), key = { it.userId }) { entry -> RosterRow(entry) { app.navigator.push(Route.Athlete(academyId, entry.userId)) } }
    }

    if (picking) {
        AlertDialog(
            onDismissRequest = { picking = false },
            containerColor = Palette.surface,
            title = { Text("Academy", color = Palette.text, fontWeight = FontWeight.Bold) },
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
            dismissButton = { TextButton(onClick = { picking = false }) { Text("Close", color = Palette.muted) } },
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
                    if (entry.role.name != "ATHLETE") Pill(entry.role.name, Palette.goldSoft, Palette.goldInk)
                }
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                    BeltChip(entry.belt, entry.stripes)
                    Text(
                        if (entry.lastTrainedAt == null) "never trained" else "trained ${relativeDay(entry.lastTrainedAt)}",
                        color = if (entry.isQuiet()) Palette.danger else Palette.muted,
                        fontSize = 12.sp,
                    )
                }
            }
            Column(horizontalAlignment = Alignment.End) {
                Text("${entry.sessionsLast30Days}", fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                Muted("30d", size = 11)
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
        item { Segmented(RosterSort.entries.map { it to it.label }, sort, { sort = it }) }
        item {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Only who has gone quiet", fontWeight = FontWeight.SemiBold)
                    Muted("No session in the last 14 days", size = 12)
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
                    Muted("${list.size} ${if (list.size == 1) "member" else "members"}", size = 12)
                    if (list.isEmpty()) Muted("Nobody here. Share the invite code from the Coach tab.")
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
                            Muted("joined ${relativeDay(a.joinedAt)}", size = 12)
                        }
                    }
                }
            }
            item {
                StatRow {
                    StatTile(relativeDay(a.stats.lastTrainedAt), "Last trained")
                    StatTile("${a.stats.sessionsLast30Days}", "Sessions, 30 days")
                    StatTile("${a.stats.totalMinutes / 60}", "Total hours")
                }
            }
            item {
                StatRow {
                    StatTile("${(a.attendance.rate * 100).toInt()}%", "Class attendance")
                    StatTile("${a.attendance.attended}/${a.attendance.classesHeld}", "Classes attended")
                    StatTile("${a.attendance.streak}", "Class streak")
                }
            }
            item { PrimaryButton("Assign to ${a.displayName.substringBefore(' ')}", { app.navigator.push(Route.Assign(academyId, athleteId)) }) }

            item { Label("Assignments") }
            if (a.assignments.isEmpty()) item { Muted("Nothing assigned yet.") }
            items(a.assignments, key = { it.id }) { assignment ->
                Panel {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                        Text(assignment.title, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                        when {
                            assignment.status == AssignmentStatus.COMPLETED -> Pill("Done", Palette.successSoft, Palette.success)
                            assignment.isOverdue -> Pill("Overdue", Palette.coralSoft, Palette.danger)
                        }
                    }
                }
            }

            item { Label("Programs") }
            if (a.programs.isEmpty()) item { Muted("Not enrolled in a program yet.") }
            items(a.programs, key = { it.programId }) { p ->
                Panel {
                    Text(p.title, fontWeight = FontWeight.SemiBold)
                    ProgressLine(if (p.lessonTotal == 0) 0f else p.lessonsCompleted.toFloat() / p.lessonTotal)
                    Muted("${p.lessonsCompleted} of ${p.lessonTotal} lessons", size = 12)
                }
            }

            item { Label("Recent sessions") }
            if (a.recentSessions.isEmpty()) item { Muted("No sessions logged yet.") }
            items(a.recentSessions, key = { it.id }) { s ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("${shortDate(s.date)} · ${s.ruleset.label()}")
                    Muted("${s.minutes} min · ${s.rounds} rounds")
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
        item { Segmented(AssignmentFilter.entries.map { it to it.label }, filter, { filter = it }) }
        item { PrimaryButton("New assignment", { app.navigator.push(Route.Assign(academyId)) }) }
        item {
            LoadContent(loader) { list ->
                Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                    if (list.isEmpty()) {
                        EmptyBlock("No assignments", "Set a technique or a program for one athlete or the whole gym.")
                    }
                    list.forEach { a ->
                        Panel {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                                Text(a.content.title, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                                if (a.isOverdue) Pill("Overdue", Palette.coralSoft, Palette.danger)
                            }
                            Muted(
                                (if (a.target.kind == "academy") "Whole gym" else a.target.displayName.orEmpty()) +
                                    " · ${a.content.kind} · set ${relativeDay(a.createdAt)}",
                                size = 12,
                            )
                            ProgressLine(if (a.completion.total == 0) 0f else a.completion.completed.toFloat() / a.completion.total)
                            Muted("${a.completion.completed} of ${a.completion.total} done", size = 12)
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
        item { Label("Who") }
        item { Segmented(listOf(true to "Whole gym", false to "One athlete"), whole, { whole = it }) }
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

        item { Label("What") }
        item { Segmented(listOf(AssignWhat.TECHNIQUE to "Technique", AssignWhat.PROGRAM to "Program"), what, { what = it }) }
        if (what == AssignWhat.TECHNIQUE) {
            item { Field(query, { query = it }, "Search techniques") }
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
                                Muted("${p.moduleCount} modules · ${p.level.label()}", size = 12)
                            }
                        }
                    }
                }
            }
        }

        item { Field(message, { message = it.take(1000) }, "Note for the athlete (optional)") }
        item {
            PrimaryButton("Assign", {
                app.act(onDone = {
                    app.toast("Assigned")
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
