package app.bjjdrills.android

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import app.bjjdrills.App
import app.bjjdrills.platform.AndroidKeyValueStore

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val store = AndroidKeyValueStore(applicationContext)
        setContent { App(store) }
    }
}
