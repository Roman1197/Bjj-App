package app.bjjdrills.util

import kotlinx.datetime.Clock
import kotlinx.datetime.DayOfWeek
import kotlinx.datetime.Instant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone
import kotlinx.datetime.isoDayNumber
import kotlinx.datetime.toLocalDateTime
import kotlin.time.Duration.Companion.days

/** The phone's zone. The timetable and "today" are always read on the gym's clock. */
fun deviceZone(): TimeZone = TimeZone.currentSystemDefault()

fun now(): Instant = Clock.System.now()

/** ISO weekday order, Monday first, as the API numbers them (1 = Monday … 7 = Sunday). */
val WEEKDAYS: List<Pair<Int, String>> = listOf(
    1 to "Monday", 2 to "Tuesday", 3 to "Wednesday", 4 to "Thursday",
    5 to "Friday", 6 to "Saturday", 7 to "Sunday",
)

fun weekdayName(isoDay: Int): String = WEEKDAYS.firstOrNull { it.first == isoDay }?.second ?: ""

fun weekdayShort(isoDay: Int): String = weekdayName(isoDay).take(3)

fun DayOfWeek.iso(): Int = isoDayNumber

/** 1110 → "18:30". */
fun formatMinute(minute: Int): String {
    val m = ((minute % 1440) + 1440) % 1440
    return "${(m / 60).toString().padStart(2, '0')}:${(m % 60).toString().padStart(2, '0')}"
}

/**
 * What a coach types for a start time, to minutes past midnight: "18:30", "1830", "6:30", "18h30",
 * "7". Null when it is not a time, so the form can say so instead of saving midnight.
 */
fun parseTime(text: String): Int? {
    val match = Regex("""^\s*(\d{1,2})(?:[:.hH]?(\d{2}))?\s*$""").find(text) ?: return null
    val hours = match.groupValues[1].toInt()
    val minutes = match.groupValues[2].takeIf { it.isNotEmpty() }?.toInt() ?: 0
    if (hours > 23 || minutes > 59) return null
    return hours * 60 + minutes
}

private val MONTHS = listOf("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")

/** "Oct 30" in the phone's zone. */
fun shortDate(iso: String?, zone: TimeZone = deviceZone()): String {
    val instant = iso?.let { runCatching { Instant.parse(it) }.getOrNull() } ?: return "—"
    val date = instant.toLocalDateTime(zone).date
    return "${MONTHS[date.monthNumber - 1]} ${date.dayOfMonth}"
}

fun shortDate(date: LocalDate): String = "${MONTHS[date.monthNumber - 1]} ${date.dayOfMonth}"

/** "today", "yesterday", "3 days ago", "in 2 days"; null input reads "never". */
fun relativeDay(iso: String?, zone: TimeZone = deviceZone(), at: Instant = now()): String {
    val instant = iso?.let { runCatching { Instant.parse(it) }.getOrNull() } ?: return "never"
    val day = instant.toLocalDateTime(zone).date
    val today = at.toLocalDateTime(zone).date
    val diff = today.toEpochDays() - day.toEpochDays()
    return when {
        diff == 0 -> "today"
        diff == 1 -> "yesterday"
        diff == -1 -> "tomorrow"
        diff > 1 -> "$diff days ago"
        else -> "in ${-diff} days"
    }
}

/** Days from now until [iso], at least 0; for early-access countdowns. */
fun daysUntil(iso: String?, at: Instant = now()): Int? {
    val instant = iso?.let { runCatching { Instant.parse(it) }.getOrNull() } ?: return null
    val ms = instant.toEpochMilliseconds() - at.toEpochMilliseconds()
    return if (ms <= 0) 0 else ((ms + 1.days.inWholeMilliseconds - 1) / 1.days.inWholeMilliseconds).toInt()
}

/** "Evening no-gi class": the name a timetable slot or class gets when none is given. */
fun defaultClassTitle(hour: Int, ruleset: app.bjjdrills.data.Ruleset): String {
    val partOfDay = when {
        hour < 11 -> "Morning"
        hour < 15 -> "Midday"
        hour < 18 -> "Afternoon"
        else -> "Evening"
    }
    val style = when (ruleset) {
        app.bjjdrills.data.Ruleset.NOGI -> "no-gi"
        app.bjjdrills.data.Ruleset.GI -> "gi"
        app.bjjdrills.data.Ruleset.BOTH -> "open mat"
    }
    return "$partOfDay $style class"
}
