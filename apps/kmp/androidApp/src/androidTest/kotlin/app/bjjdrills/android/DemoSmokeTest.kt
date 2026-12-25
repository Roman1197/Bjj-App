package app.bjjdrills.android

import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.hasScrollAction
import android.content.Context
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.performClick
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.After
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Starts the real app on an emulator and walks through it in demo mode: the screens open,
 * data loads, and nothing crashes. It runs in CI before an APK is published.
 */
@OptIn(ExperimentalTestApi::class)
@RunWith(AndroidJUnit4::class)
class DemoSmokeTest {
    @get:Rule
    val compose = createEmptyComposeRule()

    private lateinit var scenario: ActivityScenario<MainActivity>

    @Before
    fun start() {
        // A fresh start every time: no saved demo or server session to skip the sign-in screen.
        InstrumentationRegistry.getInstrumentation().targetContext
            .getSharedPreferences("bjj-drills", Context.MODE_PRIVATE).edit().clear().commit()
        scenario = ActivityScenario.launch(MainActivity::class.java)
    }

    @After
    fun stop() {
        scenario.close()
    }

    /** Section labels are drawn in capitals ("KEY DETAILS"), so checks ignore case. */
    private fun waitFor(text: String) {
        compose.waitUntilAtLeastOneExists(hasText(text, substring = true, ignoreCase = true), timeoutMillis = 10_000)
    }

    /** An animation is found by what it tells a screen reader: the drill's name. */
    private fun waitForPicture(description: String) {
        compose.waitUntilAtLeastOneExists(hasContentDescription(description), timeoutMillis = 10_000)
    }

    /** Exact by default: "Gi" must not hit "Evening gi class", nor "Coach" hit "Demo Coach". */
    private fun tap(text: String, substring: Boolean = false) {
        compose.waitUntilAtLeastOneExists(hasText(text, substring = substring), timeoutMillis = 10_000)
        compose.onAllNodesWithText(text, substring = substring).onFirst().performClick()
    }

    /**
     * The system back gesture, through the same dispatcher a phone's back press goes to.
     * Espresso's pressBack waits for window focus, which the CI emulator does not always report.
     */
    private fun back() {
        scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        compose.waitForIdle()
    }

    @Test
    fun exploresTheDemoAsAthleteAndCoach() {
        tap("Explore with demo data")

        // The whole curriculum is in the list, counted at the top.
        waitFor("675 techniques")
        // Library → a technique, with its notes.
        waitFor("Armbar from Closed Guard")
        tap("Armbar from Closed Guard")
        // The animated drill, with a picture per step.
        waitFor("Drill it")
        tap("2")
        waitFor("Step 2 of 3")
        back()

        // Positions: the picture of each one and what starts there.
        // All 12 are listed, so this uses the first; the rest are below the fold.
        tap("Positions")
        tap("Closed Guard")
        waitFor("legs locked around their waist")
        waitFor("Triangle Choke from Closed Guard")
        back()
        waitFor("Break their posture before you attack") // still on Positions after coming back
        tap("Techniques")

        // A locked technique offers the upgrade instead of the video.
        tap("Knee Cut Pass", substring = true)
        waitFor("Unlock with PRO")
        back()

        // Programs.
        tap("Programs")
        tap("Closed Guard Fundamentals")
        waitFor("Breaking the posture")
        back()

        // Train: stats load and a session can be logged.
        tap("Train")
        waitFor("Week streak")
        tap("Log session")
        waitFor("Session logged")

        // The exercise library: an exercise opens with its animation, and the timer shows it too.
        tap("Warm-ups and drills")
        tap("Joint Rotations")
        waitForPicture("Joint Rotations")
        tap("Start timer")
        waitFor("keep the screen on")
        waitForPicture("Joint Rotations")
        back()
        back()

        // Coach: dashboard, attendance with today's timetable, the register, the timetable.
        tap("Coach")
        waitFor("Demo Academy")
        tap("Take attendance")
        waitFor("Start a class now")
        tap("Gi")
        // Only the register has this. "on the mat" also matched the "See you on the mat" message
        // still showing from logging a session, and the test raced ahead of the navigation.
        waitFor("Mark everyone present")
        back()
        tap("Edit timetable")
        waitFor("Add a class")
        back()
        back()

        tap("Roster")
        waitFor("Quietest")
        back()

        // Me.
        tap("Me")
        waitFor("Membership")
    }

    /** Scrolls the screen's list until [text] is composed, then taps it. */
    private fun scrollToAndTap(text: String) {
        compose.onAllNodes(hasScrollAction()).onFirst().performScrollToNode(hasText(text))
        tap(text)
    }

    @Test
    fun switchesLanguageIncludingRightToLeft() {
        scrollToAndTap("עברית")
        waitFor("לגלות עם נתוני הדגמה")
        scrollToAndTap("Português (Brasil)")
        waitFor("Explorar com dados de demonstração")
        tap("Explorar com dados de demonstração")
        waitFor("Biblioteca")
        // Content is translated too: the technique's name and its drill.
        tap("Chave de braço da guarda fechada")
        waitFor("Passo ")
        waitFor("Controle um braço pelo punho")
    }

    @Test
    fun opensTheAccountPagesAndBackOut() {
        // Create an account: Google first, then the form, with a belt to pick.
        scrollToAndTap("New here? Create an account")
        waitFor("Create your account")
        waitFor("Continue with Google")
        waitFor("Purple")
        // Checked before anything is sent: no server needed.
        tap("Purple")
        back()
        waitFor("Explore with demo data")

        // A forgotten password asks for the email, then takes the code.
        scrollToAndTap("Forgot password?")
        waitFor("Reset your password")
        waitFor("Send code")
        back()
        waitFor("Explore with demo data")
    }

    @Test
    fun theAdminSeesEverythingUnlocked() {
        tap("Explore as admin: everything unlocked")
        // A PRO technique plays for the admin: no upgrade offer, the drill instead.
        tap("Knee Cut Pass", substring = true)
        waitFor("Drill it")
        back()
        tap("Coach")
        waitFor("You see this gym as its owner would")
        tap("Me")
        waitFor("Every technique and program is open")
    }
}
