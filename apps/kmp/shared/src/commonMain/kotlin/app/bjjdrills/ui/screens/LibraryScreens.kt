package app.bjjdrills.ui.screens

import app.bjjdrills.i18n.localized
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.platform.LocalLayoutDirection
import app.bjjdrills.i18n.S
import app.bjjdrills.i18n.T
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
import app.bjjdrills.data.parseTechniqueBody
import app.bjjdrills.data.Backend
import app.bjjdrills.data.Curriculum
import androidx.compose.foundation.lazy.itemsIndexed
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

fun Level.label() = S.level(this)

fun Ruleset.label() = S.ruleset(this)

fun TechniqueType.label() = S.techniqueType(this)

private val TYPE_FILTERS: List<Pair<TechniqueType?, String>>
    get() = listOf(
        null to S.filterAll,
        TechniqueType.SUBMISSION to S.filterSubmissions,
        TechniqueType.SWEEP to S.filterSweeps,
        TechniqueType.PASS to S.filterPasses,
        TechniqueType.ESCAPE to S.filterEscapes,
        TechniqueType.TAKEDOWN to S.filterTakedowns,
        TechniqueType.GUARD to S.filterGuards,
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
        item { Title(S.library) }
        item {
            Segmented(
                listOf(LibraryMode.TECHNIQUES to S.techniques, LibraryMode.POSITIONS to S.positions, LibraryMode.PROGRAMS to S.programs),
                mode, { app.navigator.libraryMode = it.ordinal },
            )
        }

        if (mode == LibraryMode.TECHNIQUES) {
            item { Field(query, { query = it }, S.searchHint) }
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
            // One lazy row per technique: hundreds of them in one item is slow to draw.
            val page = techniques.value
            if (page == null) {
                item { LoadContent(techniques) {} }
            } else {
                val all = (page.items + more).distinctBy { it.slug }
                val cursor = if (more.isEmpty()) page.nextCursor else moreCursor
                val total = page.total ?: all.size.takeIf { cursor == null }
                item { Muted(if (total != null) T.techniqueCount(total) else T.techniqueCount(all.size) + "+", size = 13) }
                if (all.isEmpty()) item { Muted(S.nothingMatches) }
                items(all, key = { it.slug }) { technique ->
                    TechniqueRow(technique) { app.navigator.push(Route.Technique(technique.slug)) }
                }
                if (cursor != null) item {
                    SecondaryButton(S.showMore, onClick = {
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
        } else if (mode == LibraryMode.POSITIONS) {
            item { Muted(S.positionsIntro) }
            // Every position in the curriculum, drawn when it has an animation.
            items(Curriculum.POSITION_NAMES.keys.toList(), key = { it }) { slug ->
                PositionRow(slug, DrillLibrary.forSlug(slug)) { app.navigator.push(Route.Position(slug)) }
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
                                    "${S.modules(program.moduleCount)} · ${program.level.label()} · ${program.ruleset.label()}" +
                                        (program.coach?.let { " · $it" } ?: ""),
                                    size = 12,
                                )
                                if (!program.isUnlocked) Text(S.freeSampleInside, color = Palette.goldInk, fontSize = 12.sp)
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
            if (days != null) Pill(S.opensIn(days), Palette.gold, Palette.text) else TierBadge(technique.accessTier)
        }
        Muted(
            listOfNotNull(technique.position?.name, technique.type.label(), technique.level.label()).joinToString(" · "),
            size = 13,
        )
    }
}

@Composable
private fun PositionRow(slug: String, drill: Drill?, onClick: () -> Unit) {
    Panel(onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.md)) {
            val first = drill?.steps?.firstOrNull()
            if (drill != null && first != null) {
                Canvas(Modifier.width(96.dp).aspectRatio(drill.frame.width / drill.frame.height).clip(RoundedCornerShape(8.dp))) {
                    drawPose(first.pose, emptyList(), drill.frame)
                }
            }
            Column(Modifier.weight(1f)) {
                Text(positionName(slug).localized(), fontWeight = FontWeight.Bold, fontSize = 16.sp)
                first?.let { Muted(it.caption.localized(), size = 13) }
            }
        }
    }
}

/** The display name of a position slug, in English (callers localize it). */
private fun positionName(slug: String): String =
    Curriculum.POSITION_NAMES[slug] ?: DrillLibrary.forSlug(slug)?.title ?: slug

/** Every technique that starts in [positionSlug], across all pages. */
private suspend fun Backend.allTechniquesFrom(positionSlug: String): List<TechniqueListItem> {
    val all = mutableListOf<TechniqueListItem>()
    var cursor: String? = null
    repeat(20) { // 20 pages of 30: far more than any position has (the largest has ~130)
        val page = techniques(null, null, cursor, positionSlug)
        all += page.items
        cursor = page.nextCursor ?: return all
    }
    return all
}

/** A position: the picture, what it is, and the techniques in the library that start there. */
@Composable
fun PositionScreen(id: String) {
    val app = LocalApp.current
    val drill = DrillLibrary.forSlug(id)
    // Filtered by the position itself: a name search misses techniques whose names don't say
    // the position, and the first page alone misses the rest.
    val from = rememberLoad(id) { backend -> backend.allTechniquesFrom(id) }
    ScreenList {
        item { Title(positionName(id).localized()) }
        drill?.let { d -> item { DrillPlayer(d) } }
        item { SecondaryButton(T.warmUpHere, { app.navigator.push(Route.SessionBuilder(id)) }, Modifier.fillMaxWidth()) }
        item { SecondaryButton(T.positionDrills, { app.navigator.push(Route.Warmups(id)) }, Modifier.fillMaxWidth()) }
        item { Label(S.fromHere) }
        item {
            LoadContent(from) { list ->
                Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                    if (list.isEmpty()) Muted(S.nothingFromHere)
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
        // No animation of its own: show where it starts, its position's animation.
        val positionDrill = if (drill == null) t.position?.slug?.let { DrillLibrary.forSlug(it) } else null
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
                        Label(S.drillIt)
                        DrillPlayer(drill)
                    }
                    t.isPlayable && positionDrill != null -> Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
                        Label(T.startingPosition)
                        DrillPlayer(positionDrill)
                    }
                    t.isPlayable -> VideoBox(S.videoPlaceholder)
                    days != null -> Panel(highlight = Palette.gold) {
                        Text(S.earlyAccess, color = Palette.goldInk, fontWeight = FontWeight.Bold)
                        Muted(S.earlyAccessBody(days))
                        PrimaryButton(S.getItWithElite, { app.navigator.push(Route.Paywall) }, color = Palette.gold, textColor = Palette.text)
                    }
                    else -> Panel {
                        Text(S.includedWith(t.accessTier.name), fontWeight = FontWeight.Bold)
                        Muted(S.unlockBody(t.accessTier.name))
                        PrimaryButton(S.unlockWith(t.accessTier.name), { app.navigator.push(Route.Paywall) }, color = Palette.gold, textColor = Palette.text)
                    }
                }
            }
            t.summary?.let { item { Text(it, fontSize = 16.sp) } }
            // Curriculum techniques carry their real position and numbered steps in `body`.
            t.body?.takeIf { t.isPlayable && it.isNotBlank() }?.let { body ->
                val (position, steps) = parseTechniqueBody(body)
                item { Label(T.viewTechnique) }
                position?.let { p -> item { Muted(p) } }
                itemsIndexed(steps) { i, step -> Text("${i + 1}.  $step") }
            }
            item(key = "drills-$slug") { TechniqueDrills(slug) }
            if (t.keyDetails.isNotEmpty()) {
                item { Label(S.keyDetails) }
                items(t.keyDetails) { Text("•  $it") }
            }
            if (t.commonMistakes.isNotEmpty()) {
                item { Label(S.commonMistakes) }
                items(t.commonMistakes) { Text("•  $it", color = Palette.muted) }
            }
            if (t.related.isNotEmpty()) {
                item { Label(S.goesWith) }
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
                    Muted(S.lessonsDone(p.completedCount, total), size = 12)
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
            PrimaryButton(S.unlockWith(p.accessTier.name), { app.navigator.push(Route.Paywall) }, color = Palette.gold, textColor = Palette.text)
            if (next != null) LinkButton(S.tryFreeSample(next.title), { app.navigator.push(Route.Lesson(p.slug, next.id)) })
        }
        p.enrollment == null -> PrimaryButton(S.startProgram, {
            app.act(onDone = { app.toast(S.enrolled) }) { it.enroll(p.id) }
        })
        next != null -> PrimaryButton(S.continueWith(next.title), { app.navigator.push(Route.Lesson(p.slug, next.id)) })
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
                Muted(listOfNotNull(drillLabel(lesson), if (lesson.isPreview) S.freeSample else null).joinToString(" · "), size = 12)
            }
        }
    }
}

private fun drillLabel(lesson: ProgramLesson): String? = when {
    lesson.drillReps != null -> S.reps(lesson.drillReps)
    lesson.drillMinutes != null -> S.drillMinutes(lesson.drillMinutes)
    else -> null
}

@Composable
fun LessonScreen(programSlug: String, lessonId: String) {
    val app = LocalApp.current
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val loader = rememberLoad(programSlug) { it.program(programSlug) }
    LoadContent(loader) { p ->
        val lessons = p.lessons
        val index = lessons.indexOfFirst { it.id == lessonId }
        val lesson = lessons.getOrNull(index) ?: return@LoadContent
        ScreenList {
            item {
                if (lesson.isUnlocked) {
                    VideoBox(S.lessonVideoPlaceholder)
                } else {
                    Panel {
                        Text(S.lessonPartOf(p.accessTier.name), fontWeight = FontWeight.Bold)
                        PrimaryButton(S.seePlans, { app.navigator.push(Route.Paywall) }, color = Palette.gold, textColor = Palette.text)
                    }
                }
            }
            item {
                Label(S.lessonOf(index + 1, lessons.size))
                Title(lesson.title)
                drillLabel(lesson)?.let { Text(S.drillLabel(it), color = Palette.coral, fontWeight = FontWeight.SemiBold) }
            }
            lesson.technique?.let { technique ->
                item { LinkButton(S.fullBreakdown(technique.name) + (if (rtl) " ←" else " →"), { app.navigator.push(Route.Technique(technique.slug)) }, color = Palette.accent) }
            }
            lesson.notes?.let { item { Text(it, fontSize = 16.sp) } }
            if (lesson.isUnlocked) {
                item {
                    if (lesson.isCompleted) {
                        Text(S.doneCheck, color = Palette.success, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    } else {
                        PrimaryButton(S.markAsDone, { app.act(onDone = { app.toast(S.lessonDone) }) { it.completeLesson(lesson.id) } })
                    }
                }
            }
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                    val previous = lessons.getOrNull(index - 1)
                    val next = lessons.getOrNull(index + 1)
                    SecondaryButton((if (rtl) "→ " else "← ") + S.previous, { previous?.let { app.navigator.replace(Route.Lesson(programSlug, it.id)) } }, Modifier.weight(1f), enabled = previous != null)
                    SecondaryButton(S.next + (if (rtl) " ←" else " →"), { next?.let { app.navigator.replace(Route.Lesson(programSlug, it.id)) } }, Modifier.weight(1f), enabled = next != null)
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
        item { Title(S.paywallTitle) }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(Space.xs)) {
                S.perks.forEach { Text("✓  $it", color = Palette.muted) }
            }
        }
        listOf(
            Triple(AccessTier.PRO, "PRO", S.proBody),
            Triple(AccessTier.ELITE, "ELITE", S.eliteBody),
        ).forEach { (tier, name, body) ->
            item {
                Panel(highlight = if (current == tier) Palette.success else Palette.border) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                        Text(name, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp, modifier = Modifier.weight(1f))
                        if (current == tier) Pill(S.yourPlan, Palette.successSoft, Palette.success)
                    }
                    Muted(body)
                    if (isDemo && !current.atLeast(tier)) {
                        PrimaryButton(S.tryInDemo(name), {
                            app.act(onDone = {
                                app.toast(S.onPlan(name))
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
                    LinkButton(S.backToFree, {
                        app.act { backend ->
                            backend.demoUpgrade(AccessTier.FREE)
                            app.refreshMe()
                        }
                    }, color = Palette.muted)
                }
                Muted(S.demoPlansNote, size = 12)
            } else {
                Muted(S.storeNote, size = 12)
            }
        }
    }
}

private fun tierColorFor(tier: AccessTier) = if (tier == AccessTier.ELITE) Palette.gold else Palette.accent
