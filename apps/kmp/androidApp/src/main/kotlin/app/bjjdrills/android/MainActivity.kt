package app.bjjdrills.android

import android.os.Bundle
import android.graphics.Color
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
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
        // The app is light in both system themes, so the bar icons stay dark even in dark mode.
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.light(Color.WHITE, Color.WHITE),
        )

        state = AppState(AndroidKeyValueStore(applicationContext), GoogleAuth(this, BuildConfig.GOOGLE_WEB_CLIENT_ID))
        state.restore(allAccess = BuildConfig.ALL_ACCESS)

        // Back walks the sign-in pages and the app's own screens first; at the root it leaves.
        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (!state.back()) finish()
                }
            },
        )

        setContent { App(state) }
    }
}
