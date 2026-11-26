package app.bjjdrills

import androidx.compose.runtime.remember
import androidx.compose.ui.window.ComposeUIViewController
import app.bjjdrills.platform.IosKeyValueStore
import app.bjjdrills.ui.AppState

/** The iOS app's root view controller; an Xcode project embeds this from the Shared framework. */
fun MainViewController() = ComposeUIViewController {
    val state = remember { AppState(IosKeyValueStore()).also { it.restore() } }
    App(state)
}
