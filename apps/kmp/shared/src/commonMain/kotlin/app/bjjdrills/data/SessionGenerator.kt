package app.bjjdrills.data

import kotlin.math.roundToInt

/**
 * The session generator, for the demo: the same rules as the API's
 * (apps/api/src/training/plan-generator.ts), so a demo session looks like a real one.
 * Warm-up → technique → situational sparring → cooldown, filled to the minute, with techniques
 * at the athlete's belt or below (plus one from the next belt) and at most one locked.
 */
object SessionGenerator {
    class Technique(
        val slug: String,
        val name: String,
        val type: TechniqueType,
        val ruleset: Ruleset,
        val belt: Belt,
        val positionSlug: String?,
        val family: String?,
        val accessTier: AccessTier,
        val isPlayable: Boolean,
    )

    class Position(val slug: String, val name: String, val family: String)

    class Library(
        val belt: Belt,
        val positions: List<Position>,
        val drills: List<TrainingDrillItem>,
        val techniques: List<Technique>,
    )

    const val MAX_LOCKED = 1
    private const val MINUTES_PER_TECHNIQUE = 6
    private const val SPARRING_WORK = 180
    private const val SPARRING_REST = 60
    private val SHADOWABLE = setOf(TechniqueType.ESCAPE, TechniqueType.GUARD, TechniqueType.TRANSITION, TechniqueType.DRILL)
    private val ATTACK = setOf(TechniqueType.SUBMISSION, TechniqueType.SWEEP, TechniqueType.PASS, TechniqueType.TAKEDOWN, TechniqueType.CONTROL)
    private val DEFENSE = setOf(TechniqueType.ESCAPE, TechniqueType.GUARD, TechniqueType.TRANSITION)

    /** The API's fixed English titles for blocks it writes itself. */
    const val GENERAL_WARMUP = "General warm-up"
    const val POSITIONAL_SPARRING = "Positional sparring"
    const val EASY_STRETCHING = "Easy stretching"
    const val SOLO_FLOW = "Solo movement flow"

    /** mulberry32, the same sequence as the API's. */
    class Random(seed: Int) {
        private var a = seed
        fun next(): Double {
            a += 0x6d2b79f5
            var t = a
            t = (t xor (t ushr 15)) * (t or 1)
            t = t xor (t + (t xor (t ushr 7)) * (t or 61))
            return ((t xor (t ushr 14)).toUInt().toDouble()) / 4_294_967_296.0
        }
    }

    private fun <T> List<T>.shuffled(random: Random): List<T> {
        val out = toMutableList()
        for (i in out.indices.reversed()) {
            if (i == 0) break
            val j = (random.next() * (i + 1)).toInt()
            val tmp = out[i]; out[i] = out[j]; out[j] = tmp
        }
        return out
    }

    private fun fits(item: Ruleset, session: Ruleset) = session == Ruleset.BOTH || item == Ruleset.BOTH || item == session

    private fun budget(minutes: Int, mode: DrillMode, goal: PlanGoal, progress: Double): Triple<Int, Int, Int> {
        val warmup = (minutes * 0.18).roundToInt().coerceIn(3, 15)
        if (mode == DrillMode.SOLO) return Triple(warmup, 0, (minutes * 0.12).roundToInt().coerceIn(2, 10))
        val share = if (goal == PlanGoal.COMPETITION_PREP) 0.35 + 0.15 * progress else 0.3
        return Triple(warmup, maxOf(4, (minutes * share).roundToInt()), if (minutes >= 45) 5 else 0)
    }

    private fun TrainingDrillItem.block(phase: PlanPhase) = PlanBlock(
        phase = phase, kind = "drill", slug = slug, title = name,
        seconds = drillSeconds(workSeconds, restSeconds, rounds, perSide), rounds = rounds,
        workSeconds = workSeconds, restSeconds = restSeconds, perSide = perSide,
        animationSlug = animationSlug, accessTier = accessTier, isPlayable = isPlayable,
    )

    private fun custom(phase: PlanPhase, title: String, seconds: Int, note: String? = null, work: Int = seconds, rest: Int = 0, rounds: Int = 1) =
        PlanBlock(phase = phase, kind = "custom", title = title, seconds = seconds, rounds = rounds, workSeconds = work, restSeconds = rest, note = note)

    private fun rankDrills(
        lib: Library,
        categories: Set<DrillCategory>,
        input: GeneratePlanInput,
        random: Random,
        strict: Boolean = false,
        picked: Set<String> = emptySet(),
    ): List<TrainingDrillItem> {
        val family = lib.positions.firstOrNull { it.slug == input.positionSlug }?.family
        val families = if (input.goal == PlanGoal.TAKEDOWN_DEFENSE) listOf("standing") else listOfNotNull(family)
        fun rank(d: TrainingDrillItem) = when {
            d.techniques.any { it in picked } -> -1
            input.positionSlug != null && input.positionSlug in d.positions -> 0
            d.families.any { it in families } -> 1
            d.positions.isEmpty() && d.families.isEmpty() -> 2
            else -> 3
        }
        return lib.drills
            .filter {
                it.category in categories && it.isPlayable && fits(it.ruleset, input.ruleset) &&
                    it.minBelt.ordinal <= lib.belt.ordinal && (input.mode == DrillMode.PARTNER || it.mode == DrillMode.SOLO)
            }
            .shuffled(random)
            .map { it to rank(it) }
            .filter { !strict || it.second < 3 }
            .sortedBy { it.second }
            .map { it.first }
    }

    private fun fill(phase: PlanPhase, ranked: List<TrainingDrillItem>, seconds: Int, fallback: String): List<PlanBlock> {
        val blocks = mutableListOf<PlanBlock>()
        var left = seconds
        for (d in ranked) {
            if (left < 60) break
            val length = drillSeconds(d.workSeconds, d.restSeconds, d.rounds, d.perSide)
            if (length > left + 30) continue
            blocks += d.block(phase)
            left -= length
        }
        if (left >= 60) blocks += custom(phase, fallback, left)
        return blocks
    }

    fun pickTechniques(lib: Library, input: GeneratePlanInput, count: Int, used: Set<String>, random: Random, bias: Set<TechniqueType>?): List<Technique> {
        val family = lib.positions.firstOrNull { it.slug == input.positionSlug }?.family
        val rank = lib.belt.ordinal
        val eligible = lib.techniques.filter { t ->
            fits(t.ruleset, input.ruleset) && t.belt.ordinal <= rank + 1 &&
                (input.mode == DrillMode.PARTNER || t.type in SHADOWABLE) &&
                when (input.goal) {
                    PlanGoal.ESCAPES -> t.type == TechniqueType.ESCAPE
                    PlanGoal.SUBMISSIONS -> t.type == TechniqueType.SUBMISSION
                    PlanGoal.TAKEDOWN_DEFENSE -> t.family == "standing"
                    else -> true
                }
        }
        fun score(t: Technique): Double {
            var s = random.next() * 2
            if (input.goal == PlanGoal.POSITION) {
                s += when {
                    t.positionSlug == input.positionSlug -> 10.0
                    family != null && t.family == family -> 4.0
                    else -> -20.0
                }
            }
            if (bias != null && t.type in bias) s += 3
            if (t.slug in used) s -= 8
            if (t.belt.ordinal > rank) s -= 3
            return s
        }
        val ranked = eligible.map { it to score(it) }.sortedByDescending { it.second }.map { it.first }
        val byType = LinkedHashMap<TechniqueType, ArrayDeque<Technique>>()
        ranked.forEach { byType.getOrPut(it.type) { ArrayDeque() }.addLast(it) }

        val picked = mutableListOf<Technique>()
        var locked = 0
        var stretch = 0
        while (picked.size < count && byType.values.any { it.isNotEmpty() }) {
            for (queue in byType.values) {
                if (picked.size >= count) break
                while (queue.isNotEmpty()) {
                    val t = queue.removeFirst()
                    val isStretch = t.belt.ordinal > rank
                    if (!t.isPlayable && locked >= MAX_LOCKED) continue
                    if (isStretch && stretch >= 1) continue
                    picked += t
                    if (!t.isPlayable) locked++
                    if (isStretch) stretch++
                    break
                }
            }
        }
        return picked
    }

    private fun techniqueBlock(t: Technique, seconds: Int, solo: Boolean): PlanBlock {
        val rounds = if (solo) 1 else 2
        return PlanBlock(
            phase = PlanPhase.TECHNIQUE, kind = "technique", slug = t.slug, title = t.name,
            seconds = seconds, rounds = rounds, workSeconds = seconds / rounds,
            note = if (solo) "Shadow-drill it: walk through every step alone, slowly." else "Swap roles each round.",
            techniqueType = t.type, accessTier = t.accessTier, isPlayable = t.isPlayable,
        )
    }

    private fun split(total: Int, n: Int): List<Int> {
        if (n <= 0) return emptyList()
        val base = total / n / 60 * 60
        return List(n) { i -> if (i == n - 1) total - base * (n - 1) else base }
    }

    private fun focusName(lib: Library, input: GeneratePlanInput): String = when (input.goal) {
        PlanGoal.POSITION -> lib.positions.firstOrNull { it.slug == input.positionSlug }?.name ?: "Position"
        PlanGoal.GENERAL -> "All-round"
        PlanGoal.ESCAPES -> "Escapes"
        PlanGoal.SUBMISSIONS -> "Submissions"
        PlanGoal.TAKEDOWN_DEFENSE -> "Takedown defense"
        PlanGoal.COMPETITION_PREP -> "Competition prep"
    }

    private fun session(lib: Library, input: GeneratePlanInput, seed: Int, index: Int, progress: Double, minutes: Int, used: MutableSet<String>): PlanSession {
        val random = Random(seed + index * 7919)
        val (warmMin, sparMin, coolMin) = budget(minutes, input.mode, input.goal, progress)
        val solo = input.mode == DrillMode.SOLO
        val bias = if (input.weeks != null && input.goal == PlanGoal.POSITION) listOf(ATTACK, DEFENSE, null)[index % 3] else null

        // Techniques first, so the warm-up and drills can be the ones written for them.
        val nominal = maxOf(120, minutes * 60 - (warmMin + sparMin + coolMin) * 60)
        val picks = if (solo) {
            pickTechniques(lib, input, minOf(2, nominal / 60 / MINUTES_PER_TECHNIQUE), used, random, bias)
        } else {
            pickTechniques(lib, input, (nominal / 60 / MINUTES_PER_TECHNIQUE).coerceIn(1, 6), used, random, bias)
        }
        picks.forEach { used += it.slug }
        val picked = picks.map { it.slug }.toSet()

        val warmup = fill(PlanPhase.WARMUP, rankDrills(lib, setOf(DrillCategory.WARMUP), input, random, picked = picked), warmMin * 60, GENERAL_WARMUP)
        val situational = if (!solo && sparMin > 0) {
            val seconds = sparMin * 60
            val drill = rankDrills(lib, setOf(DrillCategory.SITUATIONAL), input, random, strict = true, picked = picked).firstOrNull()
            val work = drill?.workSeconds ?: SPARRING_WORK
            val rest = drill?.restSeconds ?: SPARRING_REST
            val rounds = maxOf(1, (seconds.toDouble() / (work + rest)).roundToInt())
            val position = lib.positions.firstOrNull { it.slug == input.positionSlug }?.name
            listOf(
                drill?.block(PlanPhase.SITUATIONAL)?.copy(rounds = rounds, seconds = rounds * (work + rest))
                    ?: custom(PlanPhase.SITUATIONAL, POSITIONAL_SPARRING, rounds * (work + rest), position, work, rest, rounds),
            )
        } else {
            emptyList()
        }
        val cooldown = if (coolMin > 0) {
            fill(PlanPhase.COOLDOWN, rankDrills(lib, setOf(DrillCategory.COOLDOWN, DrillCategory.MOBILITY), input, random), coolMin * 60, EASY_STRETCHING)
        } else {
            emptyList()
        }
        val techniqueSeconds = maxOf(120, minutes * 60 - (warmup + situational + cooldown).sumOf { it.seconds })

        val technique = mutableListOf<PlanBlock>()
        if (solo) {
            var left = techniqueSeconds
            picks.forEach {
                technique += techniqueBlock(it, 240, solo = true)
                left -= 240
            }
            technique += fill(PlanPhase.TECHNIQUE, rankDrills(lib, setOf(DrillCategory.SOLO_MOVEMENT), input, random, picked = picked), left, SOLO_FLOW)
        } else {
            // A partner drill written for one of the techniques, when there is time for it.
            val drill = rankDrills(lib, setOf(DrillCategory.PARTNER_DRILL), input, random, strict = true, picked = picked)
                .firstOrNull { d -> d.techniques.any { it in picked } }
                ?.takeIf { techniqueSeconds - drillSeconds(it.workSeconds, it.restSeconds, it.rounds, it.perSide) >= picks.size * 240 }
            val drillBlock = drill?.block(PlanPhase.TECHNIQUE)
            val lengths = split(techniqueSeconds - (drillBlock?.seconds ?: 0), picks.size)
            picks.forEachIndexed { i, t -> technique += techniqueBlock(t, lengths[i], solo = false) }
            drillBlock?.let { technique += it }
            if (picks.isEmpty()) technique += custom(PlanPhase.TECHNIQUE, POSITIONAL_SPARRING, techniqueSeconds)
        }
        val blocks = warmup + technique + situational + cooldown
        return PlanSession(title = "${focusName(lib, input)} · $minutes min", minutes = (blocks.sumOf { it.seconds } + 30) / 60, blocks = blocks)
    }

    fun generate(lib: Library, input: GeneratePlanInput, seed: Int): Plan {
        val cycle = input.weeks != null
        val weeks = input.weeks ?: 1
        val perWeek = if (cycle) input.sessionsPerWeek ?: 3 else 1
        val used = mutableSetOf<String>()
        val sessions = mutableListOf<PlanSession>()
        for (w in 1..weeks) {
            val progress = if (weeks > 1) (w - 1).toDouble() / (weeks - 1) else 0.0
            val taper = input.goal == PlanGoal.COMPETITION_PREP && weeks > 1 && w == weeks
            val minutes = if (taper) maxOf(15, (input.minutes * 0.7 / 15).roundToInt() * 15) else input.minutes
            for (d in 1..perWeek) {
                val s = session(lib, input, seed, sessions.size, progress, minutes, used)
                sessions += s.copy(week = w, day = d, title = if (cycle) "Week $w · Day $d" else s.title)
            }
        }
        val position = lib.positions.firstOrNull { it.slug == input.positionSlug }
        return Plan(
            title = if (cycle) "${focusName(lib, input)} · $weeks weeks" else sessions.first().title,
            kind = if (cycle) PlanKind.CYCLE else PlanKind.SESSION,
            goal = input.goal,
            position = position?.let { Named(it.slug, it.name) },
            minutes = input.minutes,
            weeks = weeks,
            sessionsPerWeek = perWeek,
            mode = input.mode,
            ruleset = input.ruleset,
            belt = lib.belt,
            seed = seed,
            sessions = sessions,
            lockedBlocks = sessions.sumOf { s -> s.blocks.count { !it.isPlayable } },
        )
    }
}
