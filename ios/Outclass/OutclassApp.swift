import SwiftUI

@main
struct OutclassApp: App {
    @StateObject private var app = Journey()
    var body: some Scene {
        WindowGroup {
            RootView().environmentObject(app)
        }
    }
}

struct RootView: View {
    @EnvironmentObject var app: Journey
    var body: some View {
        ZStack {
            Color.paper.ignoresSafeArea()
            Group {
                switch app.screen {
                case .welcome: WelcomeView()
                case .setup: SetupView()
                case .account: AccountView()
                case .family, .invite, .waiting, .parentSetup: GuardianView()
                case .home: LearnerHome()
                case .diagnostic: DiagnosticView()
                case .restoring:
                    VStack(spacing: 24) {
                        Brand()
                        if app.busy { ProgressView("Opening your account…") }
                        else { Button("Retry connection") { app.perform { try await app.refresh() } } }
                    }
                }
            }.frame(maxWidth: 620).disabled(app.busy)
        }
        .foregroundStyle(Color.ink).tint(.cobalt).preferredColorScheme(.light)
        .task {
            if app.screen == .restoring { app.perform { try await app.refresh() } }
            else {
                // The welcome and setup screens work while the first catalog request is in flight.
                do {
                    let response = try await app.api.request("onboarding/mobile")
                    if response.1.statusCode == 200 {
                        let state = try app.api.decode(Bootstrap.self, response)
                        app.settings = state
                        if app.screen == .welcome && state.guardianState == "pending" { app.screen = .waiting }
                    }
                } catch { /* The account service revalidates all choices at submission. */ }
            }
        }
        .alert("Outclass", isPresented: Binding(get: { app.error != nil }, set: { if !$0 { app.error = nil } })) {
            Button("OK") { app.error = nil }
        } message: { Text(app.error ?? "") }
    }
}
