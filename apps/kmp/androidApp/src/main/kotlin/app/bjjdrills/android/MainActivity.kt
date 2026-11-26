package app.bjjdrills.android

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import app.bjjdrills.App
import app.bjjdrills.platform.AndroidKeyValueStore
import app.bjjdrills.ui.AppState

class MainActivity : ComponentActivity() {
    private lateinit var state: AppState

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        state = AppState(AndroidKeyValueStore(applicationContext))
        state.restore()

        // Back walks the app's own screens first; at the root of the first tab it leaves.
        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (!state.navigator.back()) finish()
                }
            },
        )

        setContent { App(state) }
    }
}
