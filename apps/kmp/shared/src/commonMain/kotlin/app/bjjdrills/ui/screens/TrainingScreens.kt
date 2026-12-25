package app.bjjdrills.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.bjjdrills.data.AccessTier
import app.bjjdrills.data.ApiException
import app.bjjdrills.data.CompletePlanSessionInput
import app.bjjdrills.data.CreateTrainingSessionInput
import app.bjjdrills.data.DrillCategory
import app.bjjdrills.data.DrillMode
import app.bjjdrills.data.GeneratePlanInput
import app.bjjdrills.data.Plan
import app.bjjdrills.data.PlanBlock
import app.bjjdrills.data.PlanGoal
import app.bjjdrills.data.PlanKind
import app.bjjdrills.data.PlanPhase
import app.bjjdrills.data.Ruleset
import app.bjjdrills.data.SESSION_MINUTES
import app.bjjdrills.data.SavePlanInput
import app.bjjdrills.data.TrainingDrillItem
import app.bjjdrills.data.atLeast
import app.bjjdrills.data.asPlan
import app.bjjdrills.drills.DrillLibrary
import app.bjjdrills.drills.DrillPlayer
import app.bjjdrills.i18n.S
import app.bjjdrills.i18n.T
import app.bjjdrills.i18n.localized
import app.bjjdrills.ui.AppState
import app.bjjdrills.ui.ConfirmDialog
import app.bjjdrills.ui.EmptyBlock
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
import app.bjjdrills.util.now
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.random.Random

/** The positions the builder offers, as the API's seed names them (slug, English name). */
private val BUILDER_POSITIONS = listOf(
    "closed-guard" to "Closed Guard",
    "half-guard" to "Half Guard",
    "open-guard" to "Open Guard",
    "butterfly-guard" to "Butterfly Guard",
    "de-la-riva" to "De La Riva",
    "mount" to "Mount",
    "side-control" to "Side Control",
    "knee-on-belly" to "Knee on Belly",
    "north-south" to "North-South",
    "back-control" to "Back Control",
    "turtle" to "Turtle",
    "standing" to "Standing",
)

private val chipShape = RoundedCornerShape(50)

/** A scrolling row of choices, for lists too long for [Segmented]. */
@Composable
private fun <T> ChipRow(options: List<Pair<T, String>>, selected: T?, onSelect: (T) -> Unit, locked: (T) -> Boolean = { false }) {
    Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
        options.forEach { (value, label) ->
            val active = value == selected
            Row(
                Modifier
                    .heightIn(min = 40.dp)
                    .clip(chipShape)
                    .background(if (active) Palette.accent else Palette.surface)
                    .border(1.dp, if (active) Palette.accent else Palette.border, chipShape)
                    .clickable { onSelect(value) }
                    .padding(horizontal = 14.dp, vertical = 9.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text(label, color = if (active) Color.White else Palette.text, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, maxLines = 1)
                if (locked(value)) Pill("Pro", Palette.gold, Palette.text)
            }
        }
    }
}

private fun AppState.isPro(): Boolean = me?.entitlement?.tier?.atLeast(AccessTier.PRO) == true


/** "Half Guard · 60 min" or "Competition prep · 4 weeks, 3 a week", in the app's language. */
private fun headline(plan: Plan): String {
    val focus = if (plan.goal == PlanGoal.POSITION) plan.position?.name ?: T.goal(plan.goal) else T.goal(plan.goal)
    val length = if (plan.kind == PlanKind.CYCLE) T.cycleOption(plan.weeks, plan.sessionsPerWeek) else T.minutesLong(plan.minutes)
    return "$focus · $length"
}

private fun Plan.regenerateInput() = GeneratePlanInput(
    goal = goal,
    positionSlug = position?.slug,
    minutes = minutes,
    mode = mode,
    ruleset = ruleset,
    seed = Random.nextInt(0, Int.MAX_VALUE),
    weeks = if (kind == PlanKind.CYCLE) weeks else null,
    sessionsPerWeek = if (kind == PlanKind.CYCLE) sessionsPerWeek else null,
)

private fun blockLine(b: PlanBlock): String {
    val rest = if (b.restSeconds > 0) T.duration(b.restSeconds) else null
    val work = T.duration(b.workSeconds) + if (b.perSide) " " + T.perSide else ""
    return if (b.rounds > 1 || b.restSeconds > 0) "${T.duration(b.seconds)} · ${T.roundsOf(b.rounds, work, rest)}" else T.duration(b.seconds)
}

// ─────────────────────────────── Builder ───────────────────────────────

@Composable
fun SessionBuilderScreen(startPosition: String?) {
    val app = LocalApp.current
    val scope = rememberCoroutineScope()
    var goal by remember { mutableStateOf(if (startPosition != null) PlanGoal.POSITION else PlanGoal.GENERAL) }
    var position by remember { mutableStateOf(startPosition) }
    var minutes by remember { mutableIntStateOf(60) }
    var mode by remember { mutableStateOf(DrillMode.PARTNER) }
    var ruleset by remember { mutableStateOf(Ruleset.BOTH) }
    /** 0: one session; otherwise weeks of a cycle (three sessions a week). */
    var weeks by remember { mutableIntStateOf(0) }
    var busy by remember { mutableStateOf(false) }
    val pro = app.isPro()

    fun build() {
        if (goal == PlanGoal.POSITION && position == null) {
            app.toast(T.pickPosition)
            return
        }
        if (weeks > 0 && !pro) {
            app.toast(T.proForCycles)
            app.navigator.push(Route.Paywall)
            return
        }
        val backend = app.backend ?: return
        busy = true
        scope.launch {
            try {
                val plan = backend.generatePlan(
                    GeneratePlanInput(
                        goal = goal,
                        positionSlug = if (goal == PlanGoal.POSITION) position else null,
                        minutes = minutes,
                        mode = mode,
                        ruleset = ruleset,
                        seed = Random.nextInt(0, Int.MAX_VALUE),
                        weeks = weeks.takeIf { it > 0 },
                        sessionsPerWeek = if (weeks > 0) 3 else null,
                    ),
                )
                app.navigator.push(Route.PlanPreview(plan))
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                if ((e as? ApiException)?.needsUpgrade == true) {
                    app.toast(T.proForCycles)
                    app.navigator.push(Route.Paywall)
                } else {
                    app.showError(e)
                }
            } finally {
                busy = false
            }
        }
    }

    ScreenList {
        item { Title(T.buildTitle) }
        item { Muted(T.buildBody) }
        item { Label(T.goalLabel) }
        item { ChipRow(PlanGoal.entries.map { it to T.goal(it) }, goal, { goal = it }) }
        if (goal == PlanGoal.POSITION) {
            item { Label(T.positionLabel) }
            item { ChipRow(BUILDER_POSITIONS.map { (slug, name) -> slug to name.localized() }, position, { position = it }) }
        }
        item { Label(T.lengthLabel) }
        item { ChipRow(SESSION_MINUTES.map { it to T.minutesLong(it) }, minutes, { minutes = it }) }
        item { Label(T.withLabel) }
        item { Segmented(listOf(DrillMode.PARTNER to T.partner, DrillMode.SOLO to T.solo), mode, { mode = it }) }
        item { Label(T.rulesetLabel) }
        item { Segmented(listOf(Ruleset.BOTH to S.giAndNoGi, Ruleset.GI to S.gi, Ruleset.NOGI to S.noGi), ruleset, { ruleset = it }) }
        item { Label(T.cycleLabel) }
        item {
            ChipRow(
                listOf(0 to T.singleSession, 4 to T.cycleOption(4, 3), 8 to T.cycleOption(8, 3)),
                weeks,
                { weeks = it },
                locked = { it > 0 && !pro },
            )
        }
        item {
            PrimaryButton(if (busy) T.generating else T.generate, ::build, Modifier.padding(top = Space.md), enabled = !busy)
        }
    }
}

// ─────────────────────────────── Preview ───────────────────────────────

@Composable
fun PlanPreviewScreen(plan: Plan) {
    ScreenList { planContent(plan) }
}

@Composable
fun SavedPlanScreen(id: String) {
    val loaded = rememberLoad(id) { it.plan(id) }
    LoadContent(loaded) { plan -> ScreenList { planContent(plan) } }
}

private fun androidx.compose.foundation.lazy.LazyListScope.planContent(plan: Plan) {
    item { PlanHeader(plan) }
    if (plan.kind == PlanKind.CYCLE) {
        itemsIndexed(plan.sessions, key = { i, _ -> "s$i" }) { i, s ->
            val app = LocalApp.current
            Panel(onClick = { app.navigator.push(Route.SessionRunner(plan, i)) }) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                    Text(T.weekDay(s.week, s.day), fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                    if (s.completedAt != null) Pill(T.sessionDone, Palette.successSoft, Palette.success)
                    Muted(T.minutesLong(s.minutes), size = 13)
                }
                Muted(s.blocks.filter { it.phase == PlanPhase.TECHNIQUE }.joinToString(" · ") { it.title }, size = 13)
            }
        }
    } else {
        val session = plan.sessions.first()
        PlanPhase.entries.forEach { phase ->
            val blocks = session.blocks.filter { it.phase == phase }
            if (blocks.isEmpty()) return@forEach
            item(key = "label-$phase") { Label(T.phase(phase)) }
            items(blocks.size, key = { "b-$phase-$it" }) { i -> BlockRow(blocks[i]) }
        }
    }
    item { PlanActions(plan) }
}

@Composable
private fun PlanHeader(plan: Plan) {
    val app = LocalApp.current
    Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
        Title(headline(plan))
        Muted(listOf(if (plan.mode == DrillMode.SOLO) T.solo else T.partner, S.ruleset(plan.ruleset)).joinToString(" · "))
        if (plan.lockedBlocks > 0 && !app.isPro()) {
            Panel(highlight = Palette.gold) {
                Text(T.lockedInPlan(plan.lockedBlocks), fontWeight = FontWeight.SemiBold)
                PrimaryButton(T.unlockAll, { app.navigator.push(Route.Paywall) }, color = Palette.gold, textColor = Palette.text)
            }
        }
    }
}

@Composable
private fun BlockRow(b: PlanBlock) {
    val app = LocalApp.current
    val open: (() -> Unit)? = when {
        !b.isPlayable -> { { app.navigator.push(Route.Paywall) } }
        b.kind == "technique" && b.slug != null -> { { app.navigator.push(Route.Technique(b.slug)) } }
        else -> null
    }
    Panel(onClick = open) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
            Text(b.title, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f), color = if (b.isPlayable) Palette.text else Palette.muted)
            if (!b.isPlayable) TierBadge(b.accessTier)
            b.techniqueType?.let { Pill(S.techniqueType(it), Palette.accentSoft, Palette.accent) }
        }
        Muted(blockLine(b), size = 13)
        b.note?.let { Muted(it, size = 13) }
    }
}

@Composable
private fun PlanActions(plan: Plan) {
    val app = LocalApp.current
    val scope = rememberCoroutineScope()
    var confirmDelete by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }

    Column(Modifier.padding(top = Space.md), verticalArrangement = Arrangement.spacedBy(Space.sm)) {
        if (plan.kind == PlanKind.SESSION) {
            PrimaryButton(T.start, { app.navigator.push(Route.SessionRunner(plan, 0)) })
        }
        if (plan.id == null) {
            Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                SecondaryButton(T.regenerate, {
                    val backend = app.backend ?: return@SecondaryButton
                    busy = true
                    scope.launch {
                        try {
                            app.navigator.replace(Route.PlanPreview(backend.generatePlan(plan.regenerateInput())))
                        } catch (e: CancellationException) {
                            throw e
                        } catch (e: Exception) {
                            app.showError(e)
                        } finally {
                            busy = false
                        }
                    }
                }, Modifier.weight(1f), enabled = !busy)
                SecondaryButton(T.save, {
                    if (!app.isPro()) {
                        app.toast(T.proToSave)
                        app.navigator.push(Route.Paywall)
                        return@SecondaryButton
                    }
                    app.act(onDone = { app.toast(T.saved) }) { backend ->
                        val saved = backend.savePlan(SavePlanInput.of(plan))
                        app.navigator.replace(Route.SavedPlan(saved.id ?: return@act))
                    }
                }, Modifier.weight(1f), enabled = !busy)
            }
        } else {
            LinkButton(S.delete, { confirmDelete = true }, color = Palette.danger)
        }
    }
    if (confirmDelete) {
        ConfirmDialog(T.deletePlanTitle, T.deletePlanBody, S.delete, onConfirm = {
            app.act(onDone = { app.navigator.back() }) { it.deletePlan(plan.id ?: return@act) }
        }, onDismiss = { confirmDelete = false })
    }
}

// ─────────────────────────────── Runner ───────────────────────────────

/** One stretch of the timer: a side of a round, or the rest after it. */
private data class Segment(val block: Int, val round: Int, val side: Int, val rest: Boolean, val seconds: Int)

/** Flattens a session into timer segments. A locked block is one zero-length stop. */
private fun segments(blocks: List<PlanBlock>): List<Segment> = blocks.flatMapIndexed { i, b ->
    if (!b.isPlayable) return@flatMapIndexed listOf(Segment(i, 1, 0, false, 0))
    val sides = if (b.perSide) listOf(1, 2) else listOf(0)
    val rounds = b.rounds.coerceAtLeast(1)
    val work = b.workSeconds.coerceAtLeast(5)
    (1..rounds).flatMap { r ->
        sides.map { side -> Segment(i, r, side, false, work) } +
            if (b.restSeconds > 0 && r < rounds) listOf(Segment(i, r, 0, true, b.restSeconds)) else emptyList()
    }
}

private fun clock(seconds: Int): String = "${seconds / 60}:${(seconds % 60).toString().padStart(2, '0')}"

@Composable
fun SessionRunnerScreen(plan: Plan, sessionIndex: Int) {
    val app = LocalApp.current
    val session = plan.sessions.getOrNull(sessionIndex) ?: return
    val blocks = session.blocks
    val timeline = remember(plan, sessionIndex) { segments(blocks) }
    val total = remember(timeline) { timeline.sumOf { it.seconds }.coerceAtLeast(1) }

    var index by remember(plan, sessionIndex) { mutableIntStateOf(0) }
    var remaining by remember(plan, sessionIndex) { mutableIntStateOf(timeline.firstOrNull()?.seconds ?: 0) }
    var running by remember(plan, sessionIndex) { mutableStateOf(false) }
    var finished by remember(plan, sessionIndex) { mutableStateOf(timeline.isEmpty()) }

    fun goTo(next: Int) {
        if (next >= timeline.size) {
            finished = true
            running = false
            return
        }
        index = next.coerceAtLeast(0)
        remaining = timeline[index].seconds
        // A locked block holds the timer until skipped.
        if (timeline[index].seconds == 0) running = false
    }

    LaunchedEffect(running, index) {
        while (running && !finished) {
            delay(1000)
            if (remaining > 1) remaining -= 1 else goTo(index + 1)
        }
    }

    if (finished) {
        FinishPanel(plan, sessionIndex)
        return
    }

    val segment = timeline[index]
    val block = blocks[segment.block]
    val elapsed = timeline.take(index).sumOf { it.seconds } + (segment.seconds - remaining)
    val firstOfBlock = timeline.indexOfFirst { it.block == segment.block }
    val nextBlock = blocks.getOrNull(segment.block + 1)
    val animation = (block.animationSlug ?: block.slug)?.let { DrillLibrary.forSlug(it) }

    ScreenList {
        item { ProgressLine(elapsed.toFloat() / total) }
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Label(T.phase(block.phase), Modifier.weight(1f))
                Muted(T.blockOf(segment.block + 1, blocks.size), size = 13)
            }
        }
        item { Title(block.title) }
        if (!block.isPlayable) {
            item {
                Panel(highlight = Palette.gold) {
                    Text(T.lockedSkipped, fontWeight = FontWeight.SemiBold)
                    PrimaryButton(T.unlockAll, { app.navigator.push(Route.Paywall) }, color = Palette.gold, textColor = Palette.text)
                    SecondaryButton(T.skip, { goTo(index + 1) }, Modifier.fillMaxWidth())
                }
            }
        } else {
            animation?.let { drill -> item(key = "anim-${drill.id}") { DrillPlayer(drill, compact = true) } }
            item {
                val color = if (segment.rest) Palette.accent else Palette.coral
                Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        when {
                            segment.rest -> T.rest
                            segment.side == 1 -> T.left
                            segment.side == 2 -> T.right
                            else -> T.work
                        },
                        color = color, fontWeight = FontWeight.Bold, fontSize = 16.sp,
                    )
                    Text(clock(remaining), color = color, fontSize = 72.sp, fontWeight = FontWeight.ExtraBold, textAlign = TextAlign.Center)
                    if (block.rounds > 1) Muted(T.roundOf(segment.round, block.rounds))
                }
            }
            block.note?.let { note -> item { Muted(note) } }
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
                    SecondaryButton(T.previous, {
                        goTo(if (index == firstOfBlock) timeline.indexOfFirst { it.block == (segment.block - 1).coerceAtLeast(0) } else firstOfBlock)
                    }, Modifier.weight(1f))
                    PrimaryButton(if (running) T.pause else if (elapsed == 0) T.start else T.resume, { running = !running }, Modifier.weight(1.4f))
                    SecondaryButton(T.skip, {
                        val next = timeline.indexOfFirst { it.block > segment.block }
                        goTo(if (next < 0) timeline.size else next)
                    }, Modifier.weight(1f))
                }
            }
            if (block.kind == "technique" && block.slug != null) {
                item { LinkButton(T.viewTechnique, { app.navigator.push(Route.Technique(block.slug)) }, color = Palette.accent) }
            }
        }
        nextBlock?.let { next ->
            item {
                Panel {
                    Label(T.upNext)
                    Text(next.title, fontWeight = FontWeight.SemiBold)
                    Muted(blockLine(next), size = 13)
                }
            }
        }
        item { Muted(T.keepPhoneAwake, size = 12) }
    }
}

@Composable
private fun FinishPanel(plan: Plan, sessionIndex: Int) {
    val app = LocalApp.current
    val session = plan.sessions[sessionIndex]
    // A single warm-up from the library is not a training session worth logging.
    val worthLogging = session.minutes >= 10 && session.completedAt == null
    ScreenList {
        item { EmptyBlock(T.finishTitle, if (worthLogging) T.finishBody else "") }
        item {
            if (worthLogging) {
                PrimaryButton(T.finishAndLog, {
                    app.act(onDone = {
                        app.toast(T.sessionLogged)
                        app.navigator.back()
                    }) { backend ->
                        val id = session.id
                        if (plan.id != null && id != null) {
                            backend.completePlanSession(id, CompletePlanSessionInput(date = now().toString()))
                        } else {
                            backend.logSession(
                                CreateTrainingSessionInput(
                                    date = now().toString(),
                                    minutes = session.minutes,
                                    ruleset = if (plan.ruleset == Ruleset.NOGI) Ruleset.NOGI else Ruleset.GI,
                                    rounds = session.blocks.filter { it.phase == PlanPhase.SITUATIONAL }.sumOf { it.rounds },
                                ),
                            )
                        }
                    }
                })
            } else {
                PrimaryButton(S.done, { app.navigator.back() })
            }
        }
    }
}

// ─────────────────────────────── Saved plans ───────────────────────────────

@Composable
fun PlansScreen() {
    val app = LocalApp.current
    val plans = rememberLoad { it.plans() }
    ScreenList {
        item { Title(T.myPlans) }
        item {
            LoadContent(plans) { list ->
                if (list.isEmpty()) EmptyBlock(T.noPlansTitle, T.noPlansBody, T.buildButton) { app.navigator.push(Route.SessionBuilder()) }
            }
        }
        plans.value?.let { list ->
            items(list, key = { it.id }) { p ->
                Panel(onClick = { app.navigator.push(Route.SavedPlan(p.id)) }) {
                    Text(p.title.localized(), fontWeight = FontWeight.Bold)
                    Muted(
                        listOf(
                            T.goal(p.goal),
                            if (p.kind == PlanKind.CYCLE) T.cycleOption(p.weeks, (p.sessionsTotal / p.weeks.coerceAtLeast(1)).coerceAtLeast(1)) else T.minutesLong(p.minutes),
                            T.sessionsDone(p.sessionsDone, p.sessionsTotal),
                        ).joinToString(" · "),
                        size = 13,
                    )
                    if (p.sessionsTotal > 1) ProgressLine(p.sessionsDone.toFloat() / p.sessionsTotal)
                }
            }
        }
    }
}

// ─────────────────────────────── Exercise library ───────────────────────────────

@Composable
fun WarmupsScreen(positionSlug: String? = null) {
    val app = LocalApp.current
    // From a position, open on everything written for it; the library opens on warm-ups.
    var category by remember { mutableStateOf(if (positionSlug == null) DrillCategory.WARMUP else null) }
    var open by remember { mutableStateOf<String?>(null) }
    val drills = rememberLoad(category, positionSlug) { backend ->
        backend.trainingDrills(category, positionSlug).let { list ->
            // The position's own exercises first, then the general ones that also suit it.
            if (positionSlug == null) list else list.sortedByDescending { positionSlug in it.positions || positionSlug in it.families }
        }
    }

    ScreenList {
        item { Title(if (positionSlug == null) T.exerciseLibrary else T.positionDrills) }
        item {
            ChipRow(
                listOf<Pair<DrillCategory?, String>>(null to T.allCategories) + DrillCategory.entries.map { it to T.category(it) },
                category,
                { category = it },
            )
        }
        item { LoadContent(drills) { list -> if (list.isEmpty()) Muted("—") } }
        drills.value?.let { list ->
            items(list, key = { it.slug }) { d -> ExerciseRow(d, open == d.slug) { open = if (open == d.slug) null else d.slug } }
        }
    }
}

@Composable
private fun ExerciseRow(d: TrainingDrillItem, expanded: Boolean, onToggle: () -> Unit) {
    val app = LocalApp.current
    Panel(onClick = onToggle) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
            Text(d.name, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
            if (!d.isPlayable) TierBadge(d.accessTier)
            if (d.mode == DrillMode.PARTNER) Pill(T.partner, Palette.accentSoft, Palette.accent)
        }
        val work = T.duration(d.workSeconds) + if (d.perSide) " " + T.perSide else ""
        Muted(T.roundsOf(d.rounds, work, if (d.restSeconds > 0) T.duration(d.restSeconds) else null), size = 13)
        if (expanded) {
            d.animationSlug?.let { DrillLibrary.forSlug(it) }?.let { DrillPlayer(it, compact = true) }
            d.summary?.let { Text(it, color = Palette.text) }
            d.cues.forEachIndexed { i, cue -> Muted("${i + 1}. $cue") }
            if (d.isPlayable) {
                PrimaryButton(T.startTimer, { app.navigator.push(Route.SessionRunner(d.asPlan())) })
            } else {
                PrimaryButton(T.unlockAll, { app.navigator.push(Route.Paywall) }, color = Palette.gold, textColor = Palette.text)
            }
        }
    }
}

// ─────────────────────────────── Train tab entry ───────────────────────────────

/** The session builder's card on the Train tab. */
@Composable
fun BuildSessionCard() {
    val app = LocalApp.current
    Panel(highlight = Palette.accent) {
        Text(T.buildTitle, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
        Muted(T.buildBody, size = 13)
        PrimaryButton(T.buildButton, { app.navigator.push(Route.SessionBuilder()) })
        Row(horizontalArrangement = Arrangement.spacedBy(Space.sm)) {
            SecondaryButton(T.myPlans, { app.navigator.push(Route.Plans) }, Modifier.weight(1f))
            SecondaryButton(T.exerciseLibrary, { app.navigator.push(Route.Warmups()) }, Modifier.weight(1f))
        }
    }
}

/**
 * The warm-ups and drills written for one technique, on its screen. Nothing shows when there
 * are none; tapping one runs it in the timer, or opens the paywall if it is locked.
 */
@Composable
fun TechniqueDrills(slug: String) {
    val drills = rememberLoad(slug) { it.trainingDrills(techniqueSlug = slug) }
    var open by remember(slug) { mutableStateOf<String?>(null) }
    val list = drills.value ?: return
    if (list.isEmpty()) return
    Column(verticalArrangement = Arrangement.spacedBy(Space.sm)) {
        Label(T.drillsForTechnique)
        list.sortedBy { it.category.ordinal }.forEach { d ->
            ExerciseRow(d, open == d.slug) { open = if (open == d.slug) null else d.slug }
        }
    }
}
