package app.bjjdrills.data

import kotlinx.serialization.Serializable

/** One technique from docs/curriculum, as exported into [CurriculumData]. */
@Serializable
internal data class CurriculumTechnique(
    val slug: String,
    val name: String,
    val type: TechniqueType,
    /** WHITE … BLACK: the belt whose batch it is in */
    val belt: Belt,
    val ruleset: Ruleset,
    /** a position slug, or null for techniques that apply across positions */
    val position: String? = null,
    /** the real position, often more specific than the slug */
    val positionText: String,
    val steps: List<String>,
    val goldenRule: String,
) {
    /** The `body` the API stores for it: the real position, then the numbered steps. */
    val body: String
        get() = "**Position:** $positionText\n\n" + steps.mapIndexed { i, s -> "${i + 1}. $s" }.joinToString("\n")

    val level: Level
        get() = when (belt) {
            Belt.WHITE -> Level.FUNDAMENTAL
            Belt.BLUE, Belt.PURPLE -> Level.INTERMEDIATE
            else -> Level.ADVANCED
        }
}

internal object Curriculum {
    /** Display names for the API seed's position slugs. */
    val POSITION_NAMES = mapOf(
        "closed-guard" to "Closed Guard",
        "half-guard" to "Half Guard",
        "open-guard" to "Open Guard",
        "de-la-riva" to "De La Riva",
        "butterfly-guard" to "Butterfly Guard",
        "mount" to "Mount",
        "side-control" to "Side Control",
        "knee-on-belly" to "Knee on Belly",
        "north-south" to "North-South",
        "back-control" to "Back Control",
        "turtle" to "Turtle",
        "standing" to "Standing",
    )

    /** Every exercise (warm-ups, mobility, drills, sparring rounds), parsed once. */
    val exercises: List<TrainingDrillItem> by lazy {
        ApiJson.decodeFromString<List<TrainingDrillItem>>(CurriculumData.exercisesJson)
    }

    /** Parsed once, on first use: 600 records, a few hundred kilobytes. */
    val techniques: List<CurriculumTechnique> by lazy {
        ApiJson.decodeFromString<List<CurriculumTechnique>>(CurriculumData.json)
    }
}

/**
 * Renders a technique `body` ("**Position:** …" then "1. …" lines) as the position text and
 * the steps, for the technique screen. Anything else in the body is kept as plain lines.
 */
fun parseTechniqueBody(body: String): Pair<String?, List<String>> {
    val lines = body.lines().map { it.trim() }.filter { it.isNotEmpty() }
    val position = lines.firstOrNull { it.startsWith("**Position:**") }?.removePrefix("**Position:**")?.trim()
    val steps = lines.filterNot { it.startsWith("**Position:**") }.map { it.replace(Regex("^\\d+\\.\\s*"), "") }
    return position to steps
}
