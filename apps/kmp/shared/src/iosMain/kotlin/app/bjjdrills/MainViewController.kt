package app.bjjdrills

import androidx.compose.ui.window.ComposeUIViewController
import app.bjjdrills.platform.IosKeyValueStore

/** The iOS app's root view controller; an Xcode project embeds this from the Shared framework. */
fun MainViewController() = ComposeUIViewController { App(IosKeyValueStore()) }
