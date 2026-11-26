package app.bjjdrills.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.bjjdrills.data.AccessTier
import app.bjjdrills.data.Level
import app.bjjdrills.data.ProgramDetail
import app.bjjdrills.data.ProgramLesson
import app.bjjdrills.data.Ruleset
import app.bjjdrills.data.TechniqueListItem
import app.bjjdrills.data.TechniqueType
import app.bjjdrills.data.atLeast
import app.bjjdrills.drills.Drill
import app.bjjdrills.drills.DrillLibrary
import app.bjjdrills.drills.DrillPlayer
import app.bjjdrills.drills.drawPose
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
import app.bjjdrills.ui.ProgressLine
import app.bjjdrills.ui.Route
import app.bjjdrills.ui.ScreenList
import app.bjjdrills.ui.SecondaryButton
import app.bjjdrills.ui.Segmented
import app.bjjdrills.ui.Space
import app.bjjdrills.ui.TierBadge
import app.bjjdrills.ui.Title
import app.bjjdrills.ui.rememberLoad
import app.bjjdrills.util.daysUntil
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

fun Level.label() = name.lowercase().replaceFirstChar { it.uppercase() }

fun Ruleset.label() = when (this) {
    Ruleset.GI -> "Gi"
    Ruleset.NOGI -> "No-gi"
    Ruleset.BOTH -> "Gi & no-gi"
}

fun TechniqueType.label() = name.lowercase().replaceFirstChar { it.uppercase() }

private val TYPE_FILTERS = listOf(
    null to "All",
    TechniqueType.SUBMISSION to "Submissions",
    TechniqueType.SWEEP to "Sweeps",
    TechniqueType.PASS to "Passes",
    TechniqueType.ESCAPE to "Escapes",
    TechniqueType.TAKEDOWN to "Takedowns",
    TechniqueType.GUARD to "Guards",
)

private enum class LibraryMode { TECHNIQUES, POSITIONS, PROGRAMS }

/**
 * The catalog. Locked techniques are listed with their badge, never hidden: the listing is
 * what shows people what an upgrade gets them.
 */
@Composable
fun LibraryScreen() {
    val app = LocalApp.current
    val scope = rememberCoroutineScope()
    val mode = LibraryMode.entries[app.navigator.libraryMode]
    var query by remember { mutableStateOf("") }
    var type by remember { mutableStateOf<TechniqueType?>(null) }
    var more by remember(query, type) { mutableStateOf(listOf<TechniqueListItem>()) }
    var moreCursor by remember(query, type) { mutableStateOf<String?>(null) }

    val techniques = rememberLoad(query, type) { backend ->
        if (query.isNotBlank()) delay(250) // typing: wait for a pause before asking
        backend.techniques(query, type, null)
    }
    val programs = rememberLoad { it.programs() }

    ScreenList {
        item { Title("Library") }
        item {
            Segmented(
                listOf(LibraryMode.TECHNIQUES to "Techniques", LibraryMode.POSITIONS to "Positions", LibraryMode.PROGRAMS to "Programs"),
                mode, { app.navigator.libraryMode = it.ordinal },
            )
        }

        if (mode == LibraryMode.TECHNIQUES) {
            item { Field(query, { query = it }, "Search techniques or positions") }
            item {
                Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                    TYPE_FILTERS.forEach { (value, label) ->
                        FilterChip(
                            selected = type == value,
                            onClick = { type = value },
                            label = { Text(label) },
                            colors = FilterChipDefaults.filterChipColors(
                                containerColor = Palette.surface,
                                labelColor = Palette.muted,
                                selectedContainerColor = Palette.text,
                                selectedLabelColor = Palette.surface,
                            ),
                            border = FilterChipDefaults.filterChipBorder(
                                enabled = true, selected = type == value,
                                borderColor = Palette.border, selectedBorderColor = Palette.text,
                            ),
                            shape = RoundedCornerShape(50),
                        )
                    }
                }
            }
            item {
                LoadContent(techniques) { page ->
                    Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                        val all = page.items + more
                        if (all.isEmpty()) Muted("Nothing matches that. Try another word or filter.")
                        all.forEach { technique ->
                            TechniqueRow(technique) { app.navigator.push(Route.Technique(technique.slug)) }
                        }
                        val cursor = if (more.isEmpty()) page.nextCursor else moreCursor
                        if (cursor != null) {
                            SecondaryButton("Show more", onClick = {
                                scope.launch {
                                    runCatching { app.backend?.techniques(query, type, cursor) }
                                        .onSuccess { next ->
                                            if (next != null) {
                                                more = more + next.items
                                                moreCursor = next.nextCursor
                                            }
                                        }
                                        .onFailure(app::showError)
                                }
                            }, modifier = Modifier.fillMaxWidth())
                        }
                    }
                }
            }
        } else if (mode == LibraryMode.POSITIONS) {
            item { Muted("The places a roll goes through. Know where you are, then what to do from there.") }
            items(DrillLibrary.positions, key = { it.id }) { drill ->
                PositionRow(drill) { app.navigator.push(Route.Position(drill.id)) }
            }
        } else {
            item {
                LoadContent(programs) { list ->
                    Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                        list.forEach { program ->
                            Panel(onClick = { app.navigator.push(Route.Program(program.slug)) }) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                                    Text(program.title, fontWeight = FontWeight.Bold, fontSize = 17.sp, modifier = Modifier.weight(1f))
                                    TierBadge(program.accessTier)
                                }
                                program.subtitle?.let { Muted(it) }
                                Muted(
                                    "${program.moduleCount} modules · ${program.level.label()} · ${program.ruleset.label()}" +
                                        (program.coach?.let { " · $it" } ?: ""),
                                    size = 12,
                                )
                                if (!program.isUnlocked) Text("🔒 Free sample inside", color = Palette.goldInk, fontSize = 12.sp)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun TechniqueRow(technique: TechniqueListItem, onClick: () -> Unit) {
    Panel(onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
            Text(
                (if (technique.isPlayable) "" else "🔒 ") + technique.name,
                fontWeight = FontWeight.Bold, fontSize = 16.sp,
                maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f),
            )
            val days = daysUntil(technique.unlocksAt)
            if (days != null) Pill("Opens in ${days}d", Palette.gold, Palette.text) else TierBadge(technique.accessTier)
        }
        Muted(
            listOfNotNull(technique.position?.name, technique.type.label(), technique.level.label()).joinToString(" · "),
            size = 13,
        )
    }
}

@Composable
private fun PositionRow(drill: Drill, onClick: () -> Unit) {
    Panel(onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.md)) {
            val first = drill.steps.first()
            Canvas(Modifier.width(96.dp).aspectRatio(drill.frame.width / drill.frame.height).clip(RoundedCornerShape(8.dp))) {
                drawPose(first.pose, emptyList(), drill.frame)
            }
            Column(Modifier.weight(1f)) {
                Text(drill.title, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                Muted(first.caption, size = 13)
            }
        }
    }
}

/** A position: the picture, what it is, and the techniques in the library that start there. */
@Composable
fun PositionScreen(id: String) {
    val app = LocalApp.current
    val drill = DrillLibrary.forSlug(id) ?: return
    val from = rememberLoad(id) { backend ->
        backend.techniques(drill.title, null, null).items.filter { it.position?.name.equals(drill.title, ignoreCase = true) }
    }
    ScreenList {
        item { Title(drill.title) }
        item { DrillPlayer(drill) }
        item { Label("From here", Modifier.padding(top = Space.sm)) }
        item {
            LoadContent(from) { list ->
                Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                    if (list.isEmpty()) Muted("No techniques from here in the library yet.")
                    list.forEach { technique ->
                        TechniqueRow(technique) { app.navigator.push(Route.Technique(technique.slug)) }
                    }
                }
            }
        }
    }
}

/** What stands in for the video until a Cloudflare Stream account is connected. */
@Composable
private fun VideoBox(caption: String) {
    Box(
        Modifier.fillMaxWidth().aspectRatio(16f / 9f).clip(RoundedCornerShape(12.dp)).background(Palette.surfaceAlt),
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("▶", fontSize = 36.sp, color = Palette.text)
            Muted(caption, size = 12, modifier = Modifier.padding(horizontal = Space.md))
        }
    }
}

@Composable
fun TechniqueScreen(slug: String) {
    val app = LocalApp.current
    val loader = rememberLoad(slug) { it.technique(slug) }
    val drill = remember(slug) { DrillLibrary.forSlug(slug) }
    LoadContent(loader) { t ->
        ScreenList {
            item {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                    Title(t.name, Modifier.weight(1f))
                    TierBadge(t.accessTier)
                }
                Muted(listOfNotNull(t.position?.name, t.type.label(), t.level.label(), t.ruleset.label()).joinToString(" · "))
            }
            item {
                val days = daysUntil(t.unlocksAt)
                when {
                    t.isPlayable && drill != null -> Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                        Label("Drill it")
                        DrillPlayer(drill)
                    }
                    t.isPlayable -> VideoBox("The video plays here once video hosting is connected.")
                    days != null -> Panel(highlight = Palette.gold) {
                        Text("Early access", color = Palette.goldInk, fontWeight = FontWeight.Bold)
                        Muted("ELITE members have this now. It opens for your plan in $days ${if (days == 1) "day" else "days"}.")
                        PrimaryButton("Get it now with ELITE", { app.navigator.push(Route.Paywall) }, color = Palette.gold, textColor = Palette.text)
                    }
                    else -> Panel {
                        Text("🔒 Included with ${t.accessTier.name}", fontWeight = FontWeight.Bold)
                        Muted("The video and drills unlock with a ${t.accessTier.name} plan. The notes below are free.")
                        PrimaryButton("Unlock with ${t.accessTier.name}", { app.navigator.push(Route.Paywall) }, color = Palette.gold, textColor = Palette.text)
                    }
                }
            }
            t.summary?.let { item { Text(it, fontSize = 16.sp) } }
            if (t.keyDetails.isNotEmpty()) {
                item { Label("Key details", Modifier.padding(top = Space.sm)) }
                items(t.keyDetails) { Text("•  $it") }
            }
            if (t.commonMistakes.isNotEmpty()) {
                item { Label("Common mistakes", Modifier.padding(top = Space.sm)) }
                items(t.commonMistakes) { Text("•  $it", color = Palette.muted) }
            }
            if (t.related.isNotEmpty()) {
                item { Label("Goes with", Modifier.padding(top = Space.sm)) }
                items(t.related) { r ->
                    Panel(onClick = { app.navigator.push(Route.Technique(r.technique.slug)) }) {
                        Text((if (r.technique.isPlayable) "" else "🔒 ") + r.technique.name, fontWeight = FontWeight.SemiBold)
                        Muted(r.technique.type.label(), size = 12)
                    }
                }
            }
        }
    }
}

@Composable
fun ProgramScreen(slug: String) {
    val app = LocalApp.current
    val loader = rememberLoad(slug) { it.program(slug) }
    LoadContent(loader) { p ->
        ScreenList {
            item {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                    Title(p.title, Modifier.weight(1f))
                    TierBadge(p.accessTier)
                }
                p.subtitle?.let { Muted(it) }
            }
            p.description?.let { item { Text(it) } }
            item {
                val total = p.lessons.size
                Column(verticalArrangement = Arrangement.spacedBy(Space.xs)) {
                    ProgressLine(if (total == 0) 0f else p.completedCount.toFloat() / total)
                    Muted("${p.completedCount} of $total lessons done", size = 12)
                }
            }
            item { ProgramAction(p) }
            p.modules.forEach { module ->
                item {
                    Column(Modifier.padding(top = Space.md)) {
                        Text(module.title, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                        module.summary?.let { Muted(it, size = 13) }
                    }
                }
                items(module.lessons, key = { it.id }) { lesson ->
                    LessonRow(lesson) {
                        if (lesson.isUnlocked) app.navigator.push(Route.Lesson(p.slug, lesson.id)) else app.navigator.push(Route.Paywall)
                    }
                }
            }
        }
    }
}

@Composable
private fun ProgramAction(p: ProgramDetail) {
    val app = LocalApp.current
    val next = p.nextLesson
    when {
        !p.isUnlocked -> {
            PrimaryButton("Unlock with ${p.accessTier.name}", { app.navigator.push(Route.Paywall) }, color = Palette.gold, textColor = Palette.text)
            if (next != null) LinkButton("Try the free sample: ${next.title}", { app.navigator.push(Route.Lesson(p.slug, next.id)) })
        }
        p.enrollment == null -> PrimaryButton("Start program", {
            app.act(onDone = { app.toast("You're enrolled. Lessons you finish are tracked here.") }) { it.enroll(p.id) }
        })
        next != null -> PrimaryButton("Continue: ${next.title}", { app.navigator.push(Route.Lesson(p.slug, next.id)) })
    }
}

@Composable
private fun LessonRow(lesson: ProgramLesson, onClick: () -> Unit) {
    Panel(onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.md)) {
            Text(
                when {
                    lesson.isCompleted -> "✓"
                    !lesson.isUnlocked -> "🔒"
                    else -> "○"
                },
                color = if (lesson.isCompleted) Palette.success else Palette.muted,
                fontSize = 18.sp,
            )
            Column(Modifier.weight(1f)) {
                Text(lesson.title, fontWeight = FontWeight.SemiBold)
                Muted(listOfNotNull(drillLabel(lesson), if (lesson.isPreview) "Free sample" else null).joinToString(" · "), size = 12)
            }
        }
    }
}

private fun drillLabel(lesson: ProgramLesson): String? = when {
    lesson.drillReps != null -> "${lesson.drillReps} reps"
    lesson.drillMinutes != null -> "${lesson.drillMinutes} min drill"
    else -> null
}

@Composable
fun LessonScreen(programSlug: String, lessonId: String) {
    val app = LocalApp.current
    val loader = rememberLoad(programSlug) { it.program(programSlug) }
    LoadContent(loader) { p ->
        val lessons = p.lessons
        val index = lessons.indexOfFirst { it.id == lessonId }
        val lesson = lessons.getOrNull(index) ?: return@LoadContent
        ScreenList {
            item {
                if (lesson.isUnlocked) {
                    VideoBox("The lesson video plays here once video hosting is connected.")
                } else {
                    Panel {
                        Text("🔒 This lesson is part of ${p.accessTier.name}", fontWeight = FontWeight.Bold)
                        PrimaryButton("See plans", { app.navigator.push(Route.Paywall) }, color = Palette.gold, textColor = Palette.text)
                    }
                }
            }
            item {
                Label("Lesson ${index + 1} of ${lessons.size}")
                Title(lesson.title)
                drillLabel(lesson)?.let { Text("Drill: $it", color = Palette.coral, fontWeight = FontWeight.SemiBold) }
            }
            lesson.technique?.let { technique ->
                item { LinkButton("Full breakdown: ${technique.name} →", { app.navigator.push(Route.Technique(technique.slug)) }, color = Palette.accent) }
            }
            lesson.notes?.let { item { Text(it, fontSize = 16.sp) } }
            if (lesson.isUnlocked) {
                item {
                    if (lesson.isCompleted) {
                        Text("✓ Done", color = Palette.success, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    } else {
                        PrimaryButton("Mark as done", { app.act(onDone = { app.toast("Lesson done") }) { it.completeLesson(lesson.id) } })
                    }
                }
            }
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                    val previous = lessons.getOrNull(index - 1)
                    val next = lessons.getOrNull(index + 1)
                    SecondaryButton("← Previous", { previous?.let { app.navigator.replace(Route.Lesson(programSlug, it.id)) } }, Modifier.weight(1f), enabled = previous != null)
                    SecondaryButton("Next →", { next?.let { app.navigator.replace(Route.Lesson(programSlug, it.id)) } }, Modifier.weight(1f), enabled = next != null)
                }
            }
        }
    }
}

/**
 * Plans. The real app buys through the App Store and Google Play; a preview build cannot, so the
 * demo lets you switch plans to see what each one opens.
 */
@Composable
fun PaywallScreen() {
    val app = LocalApp.current
    val current = app.me?.entitlement?.tier ?: AccessTier.FREE
    val isDemo = app.backend?.isDemo == true

    ScreenList {
        item { Title("Train like you have a private coach") }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(Space.xs)) {
                listOf(
                    "Every technique, sweep, pass and escape, tagged and searchable",
                    "Structured programs from black belt coaches",
                    "Drill plans you can follow on the mat",
                    "ELITE: early access to every new release",
                ).forEach { Text("✓  $it", color = Palette.muted) }
            }
        }
        listOf(
            Triple(AccessTier.PRO, "PRO", "The full library and every PRO program."),
            Triple(AccessTier.ELITE, "ELITE", "Everything in PRO, the advanced programs, and new releases before anyone else."),
        ).forEach { (tier, name, body) ->
            item {
                Panel(highlight = if (current == tier) Palette.success else Palette.border) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                        Text(name, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp, modifier = Modifier.weight(1f))
                        if (current == tier) Pill("Your plan", Palette.successSoft, Palette.success)
                    }
                    Muted(body)
                    if (isDemo && !current.atLeast(tier)) {
                        PrimaryButton("Try $name in the demo", {
                            app.act(onDone = {
                                app.toast("You're on $name in the demo")
                                app.navigator.back()
                            }) { backend ->
                                backend.demoUpgrade(tier)
                                app.refreshMe()
                            }
                        }, color = tierColorFor(tier), textColor = if (tier == AccessTier.ELITE) Palette.text else androidx.compose.ui.graphics.Color.White)
                    }
                }
            }
        }
        item {
            if (isDemo) {
                if (current != AccessTier.FREE) {
                    LinkButton("Back to FREE", {
                        app.act { backend ->
                            backend.demoUpgrade(AccessTier.FREE)
                            app.refreshMe()
                        }
                    }, color = Palette.muted)
                }
                Muted("In the demo, switching plans is free and instant, to show what each one opens.", size = 12)
            } else {
                Muted(
                    "Plans are bought through the App Store and Google Play. This preview build is not connected to " +
                        "the stores, so purchases are not available here yet.",
                    size = 12,
                )
            }
        }
    }
}

private fun tierColorFor(tier: AccessTier) = if (tier == AccessTier.ELITE) Palette.gold else Palette.accent
