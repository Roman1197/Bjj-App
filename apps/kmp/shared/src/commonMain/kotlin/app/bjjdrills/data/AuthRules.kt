package app.bjjdrills.data

import app.bjjdrills.i18n.S

/**
 * The account rules the server enforces, checked before sending so a mistake is explained on
 * the spot, in the app's language. Each returns the message to show, or null when it is fine.
 */
object AuthRules {
    private val EMAIL = Regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")
    private val CODE = Regex("^\\d{6}$")

    fun email(value: String): String? = if (EMAIL.matches(value.trim())) null else S.emailInvalid

    fun name(value: String): String? = if (value.trim().length in 2..60) null else S.nameTooShort

    /** At least 10 characters, with a letter and a number: the server's password policy. */
    fun password(value: String): String? =
        if (value.length in 10..200 && value.any { it.isLetter() } && value.any { it.isDigit() }) null else S.passwordRule

    fun confirm(password: String, again: String): String? = if (password == again) null else S.passwordsDontMatch

    fun code(value: String): String? = if (CODE.matches(value.trim())) null else S.codeWrong

    /** The first problem among several checks, in the order they appear on screen. */
    fun first(vararg problems: String?): String? = problems.firstOrNull { it != null }
}
