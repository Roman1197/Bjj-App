import SwiftUI
import UIKit
import Shared

/// Hosts the shared Compose UI. `MainViewController()` is defined in
/// shared/src/iosMain/kotlin/app/bjjdrills/MainViewController.kt.
struct ComposeView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> UIViewController {
        MainViewControllerKt.MainViewController()
    }

    func updateUIViewController(_ uiViewController: UIViewController, context: Context) {}
}

struct ContentView: View {
    var body: some View {
        // Edge to edge: Compose's Scaffold places the bars inside the safe area itself, and the
        // screens pad for the keyboard (imePadding), so SwiftUI must not do either.
        ComposeView()
            .ignoresSafeArea()
            .background(Color(red: 0.902, green: 0.929, blue: 0.965)) // Palette.mat
    }
}
