package app.bjjdrills.data

import kotlinx.serialization.Serializable

// The training engine: mirrors packages/shared/src/plans.ts. Exercises (warm-ups, mobility,
// drills) and the sessions and cycles the API generates from them and the technique library.

@Serializable enum class DrillCategory { WARMUP, MOBILITY, SOLO_MOVEMENT, PARTNER_DRILL, SITUATIONAL, COOLDOWN }
@Serializable enum class DrillMode { SOLO, PARTNER }
@Serializable enum class PlanPhase { WARMUP, TECHNIQUE, SITUATIONAL, COOLDOWN }
@Serializable enum class PlanKind { SESSION, CYCLE }
@Serializable enum class PlanGoal { POSITION, GENERAL, ESCAPES, SUBMISSIONS, TAKEDOWN_DEFENSE, COMPETITION_PREP }

/** The session lengths the builder offers. */
val SESSION_MINUTES = listOf(15, 30, 45, 60, 90)

@Serializable
data class TrainingDrillItem(
    val id: String,
    val slug: String,
    val name: String,
    val category: DrillCategory,
    val mode: DrillMode,
    val ruleset: Ruleset = Ruleset.BOTH,
    val minBelt: Belt = Belt.WHITE,
    val intensity: Int = 2,
    val summary: String? = null,
    val cues: List<String> = emptyList(),
    val workSeconds: Int,
    val restSeconds: Int = 0,
    val rounds: Int = 1,
    val perSide: Boolean = false,
    val totalSeconds: Int = 0,
    val animationSlug: String? = null,
    val positions: List<String> = emptyList(),
    val families: List<String> = emptyList(),
    /** slugs of the techniques it was written for */
    val techniques: List<String> = emptyList(),
    val accessTier: AccessTier = AccessTier.FREE,
    val isPlayable: Boolean = true,
    val unlocksAt: String? = null,
)

@Serializable
data class PlanBlock(
    val phase: PlanPhase,
    /** "drill", "technique" or "custom" */
    val kind: String,
    val slug: String? = null,
    val title: String,
    val seconds: Int,
    val rounds: Int = 1,
    val workSeconds: Int,
    val restSeconds: Int = 0,
    val perSide: Boolean = false,
    val reps: Int? = null,
    val note: String? = null,
    val techniqueType: TechniqueType? = null,
    val animationSlug: String? = null,
    val accessTier: AccessTier = AccessTier.FREE,
    val isPlayable: Boolean = true,
)

@Serializable
data class PlanSession(
    val id: String? = null,
    val week: Int = 1,
    val day: Int = 1,
    val title: String,
    val minutes: Int,
    val completedAt: String? = null,
    val blocks: List<PlanBlock>,
)

@Serializable
data class Plan(
    /** null: a generated preview, not saved */
    val id: String? = null,
    val title: String,
    val kind: PlanKind,
    val goal: PlanGoal,
    val position: Named? = null,
    val minutes: Int,
    val weeks: Int = 1,
    val sessionsPerWeek: Int = 1,
    val mode: DrillMode,
    val ruleset: Ruleset,
    val belt: Belt = Belt.WHITE,
    val seed: Int = 0,
    val createdAt: String? = null,
    val sessions: List<PlanSession>,
    val lockedBlocks: Int = 0,
)

@Serializable
data class PlanListItem(
    val id: String,
    val title: String,
    val kind: PlanKind,
    val goal: PlanGoal,
    val minutes: Int,
    val weeks: Int = 1,
    val sessionsTotal: Int,
    val sessionsDone: Int,
    val createdAt: String,
)

/** What the builder asks for. [weeks] set means a multi-week cycle (Pro). */
@Serializable
data class GeneratePlanInput(
    val goal: PlanGoal,
    val positionSlug: String? = null,
    val minutes: Int,
    val mode: DrillMode,
    val ruleset: Ruleset,
    val seed: Int? = null,
    val weeks: Int? = null,
    val sessionsPerWeek: Int? = null,
)

@Serializable
data class SavePlanInput(
    val title: String,
    val kind: PlanKind,
    val goal: PlanGoal,
    val positionSlug: String? = null,
    val minutes: Int,
    val weeks: Int,
    val sessionsPerWeek: Int,
    val mode: DrillMode,
    val ruleset: Ruleset,
    val seed: Int,
    val sessions: List<Session>,
) {
    @Serializable
    data class Session(val week: Int, val day: Int, val title: String, val minutes: Int, val blocks: List<Block>)

    @Serializable
    data class Block(
        val phase: PlanPhase,
        val kind: String,
        val slug: String? = null,
        val title: String,
        val seconds: Int,
        val rounds: Int,
        val reps: Int? = null,
        val note: String? = null,
    )

    companion object {
        fun of(plan: Plan) = SavePlanInput(
            title = plan.title,
            kind = plan.kind,
            goal = plan.goal,
            positionSlug = plan.position?.slug,
            minutes = plan.minutes,
            weeks = plan.weeks,
            sessionsPerWeek = plan.sessionsPerWeek,
            mode = plan.mode,
            ruleset = plan.ruleset,
            seed = plan.seed,
            sessions = plan.sessions.map { s ->
                Session(s.week, s.day, s.title, s.minutes, s.blocks.map { b ->
                    Block(b.phase, b.kind, b.slug, b.title, b.seconds, b.rounds, b.reps, b.note)
                })
            },
        )
    }
}

@Serializable
data class CompletePlanSessionInput(val date: String? = null, val intensity: Int? = null, val notes: String? = null)

/** An exercise from the library as a one-block session, so the session runner can time it. */
fun TrainingDrillItem.asPlan(): Plan {
    val block = PlanBlock(
        phase = when (category) {
            DrillCategory.WARMUP -> PlanPhase.WARMUP
            DrillCategory.MOBILITY, DrillCategory.COOLDOWN -> PlanPhase.COOLDOWN
            DrillCategory.SITUATIONAL -> PlanPhase.SITUATIONAL
            else -> PlanPhase.TECHNIQUE
        },
        kind = "drill",
        slug = slug,
        title = name,
        seconds = drillSeconds(workSeconds, restSeconds, rounds, perSide),
        rounds = rounds,
        workSeconds = workSeconds,
        restSeconds = restSeconds,
        perSide = perSide,
        note = summary,
        animationSlug = animationSlug,
        accessTier = accessTier,
        isPlayable = isPlayable,
    )
    return Plan(
        title = name,
        kind = PlanKind.SESSION,
        goal = PlanGoal.GENERAL,
        minutes = (block.seconds + 59) / 60,
        mode = mode,
        ruleset = ruleset,
        sessions = listOf(PlanSession(title = name, minutes = (block.seconds + 59) / 60, blocks = listOf(block))),
    )
}

/** Seconds an exercise takes: every round's work (both sides if per side) and rest. */
fun drillSeconds(work: Int, rest: Int, rounds: Int, perSide: Boolean): Int =
    rounds * (work * (if (perSide) 2 else 1) + rest)
