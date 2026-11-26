package app.bjjdrills

import app.bjjdrills.i18n.I18n
import app.bjjdrills.i18n.Language
import app.bjjdrills.i18n.Ru
import app.bjjdrills.i18n.S
import app.bjjdrills.util.relativeDay
import app.bjjdrills.util.shortDate
import kotlinx.datetime.LocalDate
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class I18nTest {
    @AfterTest
    fun backToEnglish() {
        I18n.language = Language.ENGLISH
    }

    @Test
    fun readsThePhonesLanguage() {
        assertEquals(Language.PORTUGUESE, Language.forCode("pt-BR"))
        assertEquals(Language.SPANISH, Language.forCode("es_MX"))
        assertEquals(Language.HEBREW, Language.forCode("iw")) // older Android
        assertEquals(Language.HEBREW, Language.forCode("he"))
        assertEquals(Language.ENGLISH, Language.forCode("lv"))
        assertEquals(Language.ENGLISH, Language.forCode(null))
    }

    @Test
    fun onlyHebrewIsRightToLeft() {
        assertEquals(listOf(Language.HEBREW), Language.entries.filter { it.rightToLeft })
    }

    @Test
    fun everyLanguageHasEveryWeekdayAndMonth() {
        for (language in Language.entries) {
            val s = language.strings
            assertEquals(7, s.weekdays.size, language.name)
            assertEquals(7, s.weekdaysShort.size, language.name)
            assertEquals(12, s.monthsShort.size, language.name)
            assertTrue(s.weekdays.all { it.isNotBlank() } && s.monthsShort.all { it.isNotBlank() }, language.name)
            assertEquals(4, s.perks.size, language.name)
        }
    }

    @Test
    fun noLanguageLeavesTextBlank() {
        for (language in Language.entries) {
            val s = language.strings
            listOf(s.library, s.drillIt, s.weekStreak, s.markEveryone, s.signIn, s.stepOf(2, 3), s.saveChanges(5), s.members(21))
                .forEach { assertTrue(it.isNotBlank(), "${language.name}: blank text") }
        }
    }

    @Test
    fun russianUsesItsThreePluralForms() {
        assertEquals("1 участник", Ru.members(1))
        assertEquals("3 участника", Ru.members(3))
        assertEquals("5 участников", Ru.members(5))
        assertEquals("11 участников", Ru.members(11))
        assertEquals("22 участника", Ru.members(22))
    }

    @Test
    fun datesFollowTheLanguage() {
        val date = LocalDate(2026, 10, 30)
        assertEquals("Oct 30", shortDate(date))
        I18n.language = Language.PORTUGUESE
        assertEquals("30 de out", shortDate(date))
        assertEquals("nunca", relativeDay(null))
        assertEquals("Biblioteca", S.library)
    }
}
