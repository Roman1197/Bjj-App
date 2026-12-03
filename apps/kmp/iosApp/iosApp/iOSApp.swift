import SwiftUI

/// The whole iOS app is the shared Kotlin code (apps/kmp/shared). This file and ContentView.swift
/// are the only Swift there is: they open one window and put the Compose UI in it.
@main
struct iOSApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}
