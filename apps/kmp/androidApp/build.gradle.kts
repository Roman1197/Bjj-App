import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.androidApplication)
    alias(libs.plugins.kotlinAndroid)
    alias(libs.plugins.composeMultiplatform)
    alias(libs.plugins.composeCompiler)
}

android {
    namespace = "app.bjjdrills.android"
    compileSdk = libs.versions.android.compileSdk.get().toInt()

    // The all-access test build (-PallAccess=true): opens straight into the demo as admin, with
    // every technique, program and early-access item unlocked. It has its own application ID
    // and name, so it installs next to the normal app instead of over it.
    val allAccess = (findProperty("allAccess") as String?)?.toBoolean() ?: false

    defaultConfig {
        applicationId = if (allAccess) "app.bjjdrills.mobile.allaccess" else "app.bjjdrills.mobile"
        buildConfigField("boolean", "ALL_ACCESS", allAccess.toString())
        resValue("string", "app_name", if (allAccess) "BJJ All Access" else "BJJ Drills")
        minSdk = libs.versions.android.minSdk.get().toInt()
        targetSdk = libs.versions.android.targetSdk.get().toInt()
        // CI numbers each build, so a newer APK always installs over an older one.
        versionCode = System.getenv("GITHUB_RUN_NUMBER")?.toIntOrNull() ?: 1
        versionName = "0.2.${System.getenv("GITHUB_RUN_NUMBER") ?: "0"}"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"

        // Google sign-in needs the OAuth *web* client ID the API also trusts (GOOGLE_CLIENT_IDS).
        // Pass -PgoogleWebClientId=... or set GOOGLE_WEB_CLIENT_ID; without one the button explains.
        val googleWebClientId = (findProperty("googleWebClientId") as String?)
            ?: System.getenv("GOOGLE_WEB_CLIENT_ID")
            ?: ""
        buildConfigField("String", "GOOGLE_WEB_CLIENT_ID", "\"${googleWebClientId.trim()}\"")
    }

    buildFeatures { buildConfig = true }

    signingConfigs {
        // A fixed key for preview builds, committed on purpose. Every APK CI produces is signed
        // the same way, so a new one installs over the last without uninstalling first. It is
        // not a release key: store builds get their own, kept out of the repository.
        getByName("debug") {
            storeFile = file("debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }

    buildTypes {
        getByName("debug") {
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions { jvmTarget.set(JvmTarget.JVM_17) }
}

dependencies {
    implementation(project(":shared"))
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.credentials)
    implementation(libs.androidx.credentials.play)
    implementation(libs.googleid)

    androidTestImplementation(libs.compose.ui.test.junit4)
    androidTestImplementation(libs.androidx.test.ext.junit)
    androidTestImplementation(libs.androidx.test.runner)
    debugImplementation(libs.compose.ui.test.manifest)
}
