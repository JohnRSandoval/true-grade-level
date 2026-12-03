import SwiftUI
import AuthenticationServices

struct DeleteAccountButton: View {
    @EnvironmentObject private var app: Journey
    @State private var confirming = false
    @State private var needsApple = false
    @State private var working = false
    @State private var problem: String?

    var body: some View {
        Button("Delete account", role: .destructive) { confirming = true }
            .disabled(working)
            .confirmationDialog("Permanently delete your account?", isPresented: $confirming, titleVisibility: .visible) {
                Button("Permanently delete account", role: .destructive) { remove() }
                Button("Cancel", role: .cancel) {}
            } message: {
                Text("This deletes your Outclass account on iOS and the web, including learning progress and any learner profiles you manage. This action is permanent.")
            }
            .sheet(isPresented: $needsApple) {
                NavigationStack {
                    VStack(alignment: .leading, spacing: 20) {
                        Text("Confirm with the Apple account linked to Outclass to revoke its access and finish deleting your account.")
                        SignInWithAppleButton(.continue) { _ in } onCompletion: { result in
                            switch result {
                            case .success(let auth):
                                guard let credential = auth.credential as? ASAuthorizationAppleIDCredential,
                                      let data = credential.authorizationCode, let code = String(data: data, encoding: .utf8) else {
                                    needsApple = false; problem = "Apple did not return an authorization code."; return
                                }
                                remove(code)
                            case .failure(let error):
                                needsApple = false
                                if (error as? ASAuthorizationError)?.code != .canceled { problem = error.localizedDescription }
                            }
                        }.frame(height: 50).disabled(working)
                        if working { ProgressView("Deleting account…") }
                        Spacer()
                    }.padding().navigationTitle("Delete account").navigationBarTitleDisplayMode(.inline)
                        .toolbar { Button("Cancel") { needsApple = false }.disabled(working) }
                }.interactiveDismissDisabled(working).presentationDetents([.medium, .large])
            }
            .alert("Account deletion", isPresented: Binding(get: { problem != nil }, set: { if !$0 { problem = nil } })) {
                Button("OK") {}
            } message: { Text(problem ?? "") }
    }

    private func remove(_ code: String? = nil) {
        guard !working else { return }
        working = true
        Task { @MainActor in
            defer { working = false }
            do {
                var body: [String: Any] = ["confirm": true]
                body["apple_code"] = code
                let reply = try await app.api.request("mobile/account/delete", json: body)
                if reply.1.statusCode == 404 { throw ServiceError("Account deletion is not available on this server yet.") }
                struct Challenge: Decodable { let apple_authorization_required: Bool }
                if reply.1.statusCode == 409,
                   (try? JSONDecoder().decode(Challenge.self, from: reply.0))?.apple_authorization_required == true {
                    needsApple = true; return
                }
                struct Receipt: Decodable { let deleted: Bool }
                guard try app.api.decode(Receipt.self, reply).deleted else { throw ServiceError("Deletion was not confirmed. Please try again.") }
                needsApple = false
                try app.finishAccountDeletion()
            } catch is AccountExpired { needsApple = false; app.perform { throw AccountExpired() } }
            catch { needsApple = false; problem = error.localizedDescription }
        }
    }
}
