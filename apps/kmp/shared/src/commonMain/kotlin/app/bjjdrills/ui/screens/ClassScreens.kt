package app.bjjdrills.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.bjjdrills.data.AttendanceEntry
import app.bjjdrills.data.AttendanceRow
import app.bjjdrills.data.AttendanceStatus
import app.bjjdrills.data.ClassSessionSummary
import app.bjjdrills.data.CreateClassInput
import app.bjjdrills.data.Ruleset
import app.bjjdrills.data.TimetableSlot
import app.bjjdrills.data.TimetableSlotInput
import app.bjjdrills.data.countsAsAttended
import app.bjjdrills.ui.BeltChip
import app.bjjdrills.ui.ConfirmDialog
import app.bjjdrills.ui.EmptyBlock
import app.bjjdrills.ui.Field
import app.bjjdrills.ui.Label
import app.bjjdrills.ui.LinkButton
import app.bjjdrills.ui.LoadContent
import app.bjjdrills.ui.LocalApp
import app.bjjdrills.ui.Muted
import app.bjjdrills.ui.Palette
import app.bjjdrills.ui.Panel
import app.bjjdrills.ui.PrimaryButton
import app.bjjdrills.ui.ProgressLine
import app.bjjdrills.ui.Route
import app.bjjdrills.ui.ScreenList
import app.bjjdrills.ui.Segmented
import app.bjjdrills.ui.Space
import app.bjjdrills.ui.Title
import app.bjjdrills.ui.rememberLoad
import app.bjjdrills.util.WEEKDAYS
import app.bjjdrills.util.deviceZone
import app.bjjdrills.util.formatMinute
import app.bjjdrills.util.parseTime
import app.bjjdrills.util.relativeDay
import app.bjjdrills.util.shortDate
import app.bjjdrills.util.weekdayShort
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

/**
 * Today's timetable first, then classes held. Both reach the register in one tap, because a
 * coach opens this standing on the mat with the room in front of them.
 */
@Composable
fun ClassesScreen(academyId: String) {
    val app = LocalApp.current
    val scope = rememberCoroutineScope()
    val timetable = rememberLoad(academyId) { it.timetable(academyId) }
    val hasZone = timetable.value?.timezone != null
    val today = rememberLoad(academyId, hasZone) { if (hasZone) it.timetableToday(academyId) else null }
    val classes = rememberLoad(academyId) { it.classes(academyId) }
    var busy by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf<ClassSessionSummary?>(null) }

    fun openRegister(open: suspend () -> String) {
        if (busy) return
        busy = true
        scope.launch {
            try {
                val classId = open()
                app.changed()
                app.navigator.push(Route.Register(academyId, classId))
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                app.showError(e)
            } finally {
                busy = false
            }
        }
    }

    ScreenList {
        item {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Label("Today", Modifier.weight(1f))
                LinkButton(
                    if (timetable.value?.slots?.isNotEmpty() == true) "Edit timetable" else "Set up a timetable",
                    { app.navigator.push(Route.TimetableRoute(academyId)) },
                )
            }
        }
        today.value?.let { day ->
            if (day.classes.isEmpty()) item { Muted("Nothing on the timetable today.") }
            items(day.classes, key = { it.slot.id }) { occurrence ->
                Panel(onClick = {
                    val existing = occurrence.classId
                    if (existing != null) {
                        app.navigator.push(Route.Register(academyId, existing))
                    } else {
                        openRegister { app.backend!!.openSlot(academyId, occurrence.slot.id) }
                    }
                }) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.md)) {
                        Text(formatMinute(occurrence.slot.startMinute), fontWeight = FontWeight.Bold)
                        Text(occurrence.slot.title, modifier = Modifier.weight(1f), maxLines = 1)
                        if (occurrence.classId != null) {
                            Text("${occurrence.attended} in", color = Palette.success, fontWeight = FontWeight.Bold)
                        } else {
                            Text("Take register", color = Palette.accent, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        item { Label("Start a class now") }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                listOf(Ruleset.GI to "Gi", Ruleset.NOGI to "No-gi", Ruleset.BOTH to "Open mat").forEach { (ruleset, label) ->
                    PrimaryButton(label, {
                        openRegister { app.backend!!.createClass(academyId, CreateClassInput(ruleset)) }
                    }, Modifier.weight(1f), enabled = !busy)
                }
            }
        }

        item { Label("Classes held") }
        item {
            LoadContent(classes) { list ->
                Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                    if (list.isEmpty()) {
                        EmptyBlock("No classes yet", "Open today's class above, or start one, to take your first register.")
                    }
                    list.forEach { c ->
                        Panel(
                            onClick = { app.navigator.push(Route.Register(academyId, c.id)) },
                            onLongClick = { deleting = c },
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(c.title, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f), maxLines = 1)
                                Muted("${shortDate(c.startsAt)} · ${relativeDay(c.startsAt)}", size = 12)
                            }
                            ProgressLine(if (c.rosterSize == 0) 0f else c.attended.toFloat() / c.rosterSize)
                            Row {
                                Muted("${c.attended} in", size = 12, modifier = Modifier.weight(1f))
                                if (c.unmarked > 0) {
                                    Text("${c.unmarked} not marked", color = Palette.goldInk, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                                }
                            }
                        }
                    }
                    if (list.isNotEmpty()) Muted("Long-press a class to delete it.", size = 12)
                }
            }
        }
    }

    deleting?.let { c ->
        ConfirmDialog(
            title = "Delete this class?",
            text = "${c.title} · ${shortDate(c.startsAt)}. Its register goes with it.",
            confirmLabel = "Delete",
            onConfirm = { app.act { it.deleteClass(academyId, c.id) } },
            onDismiss = { deleting = null },
        )
    }
}

private val STATUS_LABEL = mapOf(
    AttendanceStatus.PRESENT to "Present",
    AttendanceStatus.LATE to "Late",
    AttendanceStatus.ABSENT to "Absent",
    AttendanceStatus.EXCUSED to "Excused",
)

/**
 * The register. Tap a name to mark them in, tap again to clear; long-press for late, absent
 * or excused. Taps are batched and saved together, and saved anyway if the coach backs out
 * mid-class, because losing the room is the one thing this screen must never do.
 */
@Composable
fun RegisterScreen(academyId: String, classId: String) {
    val app = LocalApp.current
    val loader = rememberLoad(academyId, classId) { it.classAttendance(academyId, classId) }
    val edits = remember { mutableStateMapOf<String, AttendanceStatus?>() }
    var choosing by remember { mutableStateOf<AttendanceRow?>(null) }

    fun statusOf(row: AttendanceRow): AttendanceStatus? = if (row.userId in edits) edits[row.userId] else row.status

    // Only what differs from the server: re-tapping a name back to where it was is not a change.
    val pending = loader.value?.rows.orEmpty()
        .filter { it.userId in edits && edits[it.userId] != it.status }
        .map { AttendanceEntry(it.userId, edits[it.userId]) }

    val latestPending by rememberUpdatedState(pending)
    DisposableEffect(classId) {
        onDispose {
            val unsaved = latestPending
            val backend = app.backend
            if (unsaved.isNotEmpty() && backend != null) {
                app.scope.launch {
                    try {
                        backend.markAttendance(academyId, classId, unsaved)
                        app.changed()
                        app.toast("Register saved")
                    } catch (e: CancellationException) {
                        throw e
                    } catch (e: Exception) {
                        app.showError(e)
                    }
                }
            }
        }
    }

    LoadContent(loader) { data ->
        val inCount = data.rows.count { statusOf(it).countsAsAttended() }
        ScreenList {
            item {
                Title(data.session.title)
                Muted("${shortDate(data.session.startsAt)} · ${data.session.ruleset.label()} · ${data.session.durationMinutes} min")
                Text("$inCount of ${data.rows.size} on the mat", color = Palette.success, fontWeight = FontWeight.Bold)
            }
            if (data.rows.isEmpty()) {
                item { EmptyBlock("No athletes yet", "Athletes appear here once they join with your invite code.") }
            } else {
                item {
                    LinkButton("Mark everyone present", {
                        data.rows.filter { statusOf(it) == null }.forEach { edits[it.userId] = AttendanceStatus.PRESENT }
                    })
                }
            }
            items(data.rows, key = { it.userId }) { row ->
                val status = statusOf(row)
                Panel(
                    onClick = { edits[row.userId] = if (status.countsAsAttended()) null else AttendanceStatus.PRESENT },
                    onLongClick = { choosing = row },
                    highlight = when {
                        status.countsAsAttended() -> Palette.success
                        status != null -> Palette.muted
                        else -> Palette.border
                    },
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.md)) {
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Text(row.displayName, fontWeight = FontWeight.Bold)
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                                BeltChip(row.belt, row.stripes)
                                Muted("${row.recentAttended}/${row.recentTotal} recent", size = 12)
                            }
                        }
                        Text(
                            status?.let { STATUS_LABEL[it] } ?: "Tap if here",
                            color = when {
                                status.countsAsAttended() -> Palette.success
                                status != null -> Palette.text
                                else -> Palette.muted
                            },
                            fontWeight = if (status != null) FontWeight.Bold else FontWeight.Normal,
                            fontSize = 13.sp,
                        )
                    }
                }
            }
            item {
                PrimaryButton(
                    if (pending.isEmpty()) "Saved" else "Save ${pending.size} ${if (pending.size == 1) "change" else "changes"}",
                    {
                        val toSave = pending
                        app.act(onDone = { edits.clear() }) { it.markAttendance(academyId, classId, toSave) }
                    },
                    enabled = pending.isNotEmpty(),
                )
            }
            item { Muted("Tap a name to mark them in. Long-press for late, absent or excused.", size = 12) }
        }
    }

    choosing?.let { row ->
        AlertDialog(
            onDismissRequest = { choosing = null },
            containerColor = Palette.surface,
            title = { Text(row.displayName, color = Palette.text, fontWeight = FontWeight.Bold) },
            text = {
                Column {
                    (STATUS_LABEL.entries.map { it.key to it.value } + (null to "Not marked")).forEach { (status, label) ->
                        TextButton(
                            onClick = {
                                edits[row.userId] = status
                                choosing = null
                            },
                            modifier = Modifier.fillMaxWidth().heightIn(min = Space.tap),
                        ) { Text(label, color = Palette.text, modifier = Modifier.fillMaxWidth()) }
                    }
                }
            },
            confirmButton = {},
            dismissButton = { TextButton(onClick = { choosing = null }) { Text("Cancel", color = Palette.muted) } },
        )
    }
}

/**
 * The gym's week. Slots are templates: a class exists only once a coach opens its register,
 * so attendance rates count the classes that happened.
 */
@Composable
fun TimetableScreen(academyId: String) {
    val app = LocalApp.current
    val loader = rememberLoad(academyId) { it.timetable(academyId) }
    val phoneZone = remember { deviceZone().id }
    val days = remember { mutableStateMapOf<Int, Boolean>() }
    var time by remember { mutableStateOf("") }
    var title by remember { mutableStateOf("") }
    var ruleset by remember { mutableStateOf(Ruleset.GI) }
    var duration by remember { mutableStateOf(60) }
    var error by remember { mutableStateOf<String?>(null) }
    var removing by remember { mutableStateOf<TimetableSlot?>(null) }

    LoadContent(loader) { timetable ->
        val zone = timetable.timezone
        ScreenList {
            if (zone == null) {
                item {
                    Panel(highlight = Palette.gold) {
                        Text("Where is the gym?", fontWeight = FontWeight.Bold, fontSize = 18.sp)
                        Muted("Class times are kept on your gym's clock, so they stay right when daylight saving starts or ends.")
                        PrimaryButton("Use $phoneZone", { app.act { it.setTimezone(academyId, phoneZone) } })
                    }
                }
                return@ScreenList
            }

            item { Label("Add a class") }
            item {
                // Two rows, so every day stays a full-size tap target on a narrow phone.
                Column(verticalArrangement = Arrangement.spacedBy(Space.xs)) {
                    listOf(WEEKDAYS.take(4), WEEKDAYS.drop(4)).forEach { row ->
                        Row(horizontalArrangement = Arrangement.spacedBy(Space.xs)) {
                            row.forEach { (day, _) ->
                                val on = days[day] == true
                                Panel(
                                    modifier = Modifier.weight(1f),
                                    onClick = { days[day] = !on },
                                    highlight = if (on) Palette.accent else Palette.border,
                                ) {
                                    Text(
                                        weekdayShort(day),
                                        color = if (on) Palette.accent else Palette.muted,
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.fillMaxWidth(),
                                    )
                                }
                            }
                            if (row.size < 4) Column(Modifier.weight(1f)) {}
                        }
                    }
                }
            }
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                    Field(time, { time = it }, "Start", Modifier.width(110.dp), placeholder = "18:30")
                    Field(title, { title = it.take(100) }, "Title (optional)", Modifier.weight(1f))
                }
            }
            item { Segmented(listOf(Ruleset.GI to "Gi", Ruleset.NOGI to "No-gi", Ruleset.BOTH to "Open mat"), ruleset, { ruleset = it }) }
            item { Segmented(listOf(60 to "60 min", 90 to "90 min", 120 to "2 hours"), duration, { duration = it }) }
            error?.let { item { Text(it, color = Palette.danger) } }
            item {
                val chosen = days.filterValues { it }.keys.sorted()
                PrimaryButton(if (chosen.size > 1) "Add ${chosen.size} classes" else "Add to timetable", {
                    val start = parseTime(time)
                    when {
                        chosen.isEmpty() -> error = "Pick at least one day."
                        start == null -> error = "Enter a start time, like 18:30."
                        else -> {
                            error = null
                            app.act(onDone = {
                                days.clear()
                                time = ""
                                title = ""
                            }) { backend ->
                                // One slot per day: "Mon, Wed, Fri at 18:30" is three classes.
                                chosen.forEach { day ->
                                    backend.addSlot(
                                        academyId,
                                        TimetableSlotInput(day, start, duration, ruleset, title.trim().takeIf { it.length >= 2 }),
                                    )
                                }
                            }
                        }
                    }
                })
            }
            item {
                Muted("Times are in $zone.", size = 12)
                if (zone != phoneZone) LinkButton("Switch to this phone's zone, $phoneZone", { app.act { it.setTimezone(academyId, phoneZone) } })
            }

            if (timetable.slots.isEmpty()) {
                item { EmptyBlock("No classes on the timetable", "Add your gym's regular classes above. Each day's appear on the class list, ready for the register.") }
            }
            WEEKDAYS.forEach { (day, name) ->
                val slots = timetable.slots.filter { it.weekday == day }.sortedBy { it.startMinute }
                if (slots.isNotEmpty()) {
                    item { Label(name, Modifier) }
                    items(slots, key = { it.id }) { slot ->
                        Panel(onLongClick = { removing = slot }) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.md)) {
                                Text(
                                    "${formatMinute(slot.startMinute)}–${formatMinute(slot.startMinute + slot.durationMinutes)}",
                                    fontWeight = FontWeight.Bold,
                                )
                                Column(Modifier.weight(1f)) {
                                    Text(slot.title, fontWeight = FontWeight.SemiBold, maxLines = 1)
                                    Muted(slot.ruleset.label(), size = 12)
                                }
                            }
                        }
                    }
                }
            }
            if (timetable.slots.isNotEmpty()) item { Muted("Long-press a class to remove it.", size = 12) }
        }
    }

    removing?.let { slot ->
        ConfirmDialog(
            title = "Remove from the timetable?",
            text = "${slot.title} · ${weekdayShort(slot.weekday)} ${formatMinute(slot.startMinute)}. Registers already taken for it are kept.",
            confirmLabel = "Remove",
            onConfirm = { app.act { it.removeSlot(academyId, slot.id) } },
            onDismiss = { removing = null },
        )
    }
}
