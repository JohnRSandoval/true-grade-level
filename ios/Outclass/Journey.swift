import SwiftUI
import AuthenticationServices

enum Screen: Equatable {
    case restoring, welcome, setup, account, invite, waiting, parentSetup, family, home, diagnostic
}
enum School: String, CaseIterable, Codable {
    case elementary, middle_school, high_school, college, out_of_school
    var title: String {
        switch self {
        case .elementary: "Elementary school"
        case .middle_school: "Middle school"
        case .high_school: "High school"
        case .college: "College"
        case .out_of_school: "Independent learner"
        }
    }
    var grades: [Int] {
        switch self {
        case .elementary: Array(0...5)
        case .middle_school: Array(6...8)
        case .high_school: Array(9...12)
        case .college: Array(13...18)
        case .out_of_school: []
        }
    }
    var symbol: String {
        switch self {
        case .elementary: "pencil.and.ruler"
        case .middle_school: "backpack.fill"
        case .high_school: "books.vertical.fill"
        case .college: "graduationcap.fill"
        case .out_of_school: "safari.fill"
        }
    }
}
func gradeLabel(_ grade: Int) -> String {
    if grade == 0 { return "Kindergarten" }
    return grade > 12 ? "College year \(grade - 12)" : "Grade \(grade)"
}
let goals = [Option(id: "accelerate", title: "Move ahead of my grade"),
             Option(id: "fill_gaps", title: "Fill gaps in my learning"),
             Option(id: "career_skills", title: "Prepare for college or work"),
             Option(id: "curiosity", title: "Follow my curiosity")]
let starterSubjects = ["math", "science", "reading", "writing", "engineering", "arts"].map { Option(id: $0, title: $0.capitalized) }
let durations = [10, 15, 30, 60]
struct Draft: Codable {
    var step = 0
    var school: School?
    var grade: Int?
    var age: String?
    var goal: String?
    var subjects: [String] = []
    var minutes = 15
    var updated = Date()
    var needsGuardian: Bool { school == .elementary || school == .middle_school || age == "under_13" }
    var canContinue: Bool {
        switch step {
        case 0: return school != nil
        case 1: return school != nil && (school?.grades.isEmpty == true || school?.grades.contains(grade ?? -1) == true)
            && (school == .elementary || school == .middle_school || age != nil)
        case 2: return goal != nil
        case 3: return (1...3).contains(subjects.count)
        default: return true
        }
    }
    var fields: [(String, String)] {
        [("schoolStatus", school?.rawValue ?? ""), ("currentGrade", grade.map(String.init) ?? ""),
         ("age", age ?? ""), ("primaryGoal", goal ?? ""), ("duration", String(minutes))]
        + subjects.map { ("focusSubjects", $0) }
    }
}

@MainActor
final class Journey: ObservableObject {
    let api = OutclassService()
    @Published var screen = Screen.welcome
    @Published var draft = Draft() { didSet {
        guard keepDraft else { return }
        var saved = draft
        saved.updated = Date()
        UserDefaults.standard.set(try? JSONEncoder().encode(saved), forKey: draftKey)
    } }
    @Published var settings: Bootstrap?
    @Published var diagnostic: Diagnostic?
    @Published var records: [History.Record] = []
    @Published var cursor: History.Cursor?
    @Published var busy = false
    @Published var error: String?
    @Published var info: String?
    @Published var signup = false
    @Published var emailSignupClosed = false
    var canEnrollByEmail: Bool { !emailSignupClosed && settings?.enrollment.publicEmail != false }
    @Published var signedIn = false
    @Published var parentIntent = false
    @Published var desiredMinutes = 15
    @Published var diagnosisReceived = Date()
    private var keepDraft = true
    private var providerSession: ASWebAuthenticationSession?
    private let presenter = AuthPresenter()
    private var draftKey: String { "outclass.draft." + api.base.absoluteString }
    var subjects: [Option] { settings?.subjects ?? starterSubjects }

    var mapGrades: [String: Double?] { settings?.grades ?? records.first?.grades ?? [:] }
    var mapSubjects: [Option] { settings?.mapSubjects ?? subjects }

    func finishAccountDeletion() throws {
        defer { resetAccount(); clearDraft(); info = nil; error = nil; screen = .welcome }
        try api.clearCookies()
    }

    init() {
        screen = api.hasSession ? .restoring : .welcome
        if let data = UserDefaults.standard.data(forKey: draftKey),
           let saved = try? JSONDecoder().decode(Draft.self, from: data),
           Date().timeIntervalSince(saved.updated) < 3600, (0...4).contains(saved.step) {
            draft = saved
        }
    }

    func perform(_ action: @escaping @MainActor () async throws -> Void) {
        guard !busy else { return }
        busy = true; info = nil; error = nil
        Task {
            defer { busy = false }
            do { try await action() }
            catch is AccountExpired {
                try? api.clearCookies()
                resetAccount()
                screen = .account
                error = AccountExpired().localizedDescription
            }
            catch let failure as ASWebAuthenticationSessionError where failure.code == .canceledLogin { }
            catch { self.error = error.localizedDescription }
        }
    }

    func clearDraft() {
        keepDraft = false; draft = Draft(); keepDraft = true
        UserDefaults.standard.removeObject(forKey: draftKey)
    }
    private func resetAccount() {
        settings = nil; records = []; cursor = nil; diagnostic = nil; signedIn = false; signup = false
        desiredMinutes = 15; parentIntent = false
    }

    func refresh(destination hint: String? = nil) async throws {
        let reply = try await api.request("onboarding/mobile")
        if reply.1.statusCode == 404 {
            // Older web deployments already serve auth, profile saves, history and diagnostics.
            settings = nil
            signedIn = api.hasSession
            if !signedIn { screen = .welcome; return }
            if hint == "guardian" { screen = .family; return }
            if hint == "onboarding" { screen = .setup; return }
            let history = try await api.request("dashboard/profile/history")
            if history.1.statusCode == 403 {
                let probe = try await api.request("dashboard")
                let page = try? api.location(probe.1).lastPathComponent
                screen = page == "guardian" ? .family : .setup
                return
            }
            let page = try api.decode(History.self, history)
            records = page.sessions; cursor = page.next; screen = .home
            return
        }
        let state = try api.decode(Bootstrap.self, reply)
        settings = state
        signedIn = state.destination != "welcome"
        switch state.destination {
        case "home":
            try await loadHistory()
            screen = .home
        case "guardian": screen = .family
        case "setup":
            if state.guardianState == "pending" { screen = .waiting }
            else { screen = state.guardianAttested == true ? .parentSetup : .setup }
        default: screen = ["pending", "approved"].contains(state.guardianState) ? .waiting : .welcome
        }
    }

    func loadHistory(more: Bool = false) async throws {
        var query: [URLQueryItem] = []
        if more, let cursor {
            query = [.init(name: "id", value: cursor.id), .init(name: "completedAt", value: cursor.completedAt)]
        }
        let page = try api.decode(History.self, await api.request("dashboard/profile/history", query: query))
        records = more ? records + page.sessions : page.sessions
        cursor = page.next
    }

    func next() {
        guard draft.canContinue else { return }
        if draft.step < 4 { draft.step += 1; return }
        if draft.needsGuardian && !(signedIn && (settings == nil || settings?.guardianState == "approved")) { screen = .invite }
        else if signedIn { perform { try await self.saveProfile() } }
        else { signup = true; screen = .account }
    }

    func saveProfile() async throws {
        let url = try await api.postForm("onboarding/save", draft.fields)
        if url.lastPathComponent == "login" { throw AccountExpired() }
        if url.notice == "guardian_required" { screen = .invite; return }
        try check(url)
        guard url.lastPathComponent == "diagnostic" else { try await refresh(); return }
        desiredMinutes = draft.minutes
        clearDraft()
        screen = .home
        try await startDiagnostic()
    }

    func authenticate(email: String, password: String, adult: Bool) async throws {
        let url = try await api.postForm("auth", [("mode", signup ? "signup" : "login"), ("email", email),
            ("password", password), ("age", signup && (draft.age == "13_plus" || (parentIntent && adult)) ? "13_plus" : ""),
            ("adult", parentIntent && adult ? "on" : ""), ("next", parentIntent ? "/onboarding?role=guardian" : "/dashboard")])
        if signup && url.notice == "email_unavailable" {
            emailSignupClosed = true
            return
        }
        if url.notice == "confirm" {
            signup = false
            info = "Check your inbox to confirm your email, then sign in here to continue."
            return
        }
        try check(url)
        try await authenticated(url.lastPathComponent)
    }

    private func authenticated(_ hint: String? = nil) async throws {
        guard api.hasSession else { throw ServiceError("Your session could not be saved. Please sign in again.") }
        screen = .restoring
        try await refresh(destination: hint)
        if screen == .setup && parentIntent { screen = .parentSetup }
        else if screen == .setup && draft.step == 4 && !draft.subjects.isEmpty {
            info = "Signed in. Your starting plan is ready to save."
        }
        if screen == .home { clearDraft() }
    }

    private func providerFields(eligible: Bool) throws -> [(String, String)] {
        if signup && !eligible { throw ServiceError("Complete account setup before continuing.") }
        return [("mode", signup ? "signup" : "login")] + (signup ? [("age", "13_plus")] : [])
    }

    func apple(token: String, nonce: String, eligible: Bool) async throws {
        struct Finish: Decodable { let verified: Bool }
        let fields = try providerFields(eligible: eligible) + [("token", token), ("nonce", nonce)]
        let finish = try api.decode(Finish.self, await api.request("mobile/apple", form: fields))
        guard finish.verified else { throw ServiceError("Apple could not verify this sign-in.") }
        try await authenticated()
    }

    func google(eligible: Bool) async throws {
        struct Start: Decodable { let url: URL }
        struct Finish: Decodable { let verified: Bool }
        let fields = try providerFields(eligible: eligible)
        let start = try api.decode(Start.self, await api.request("mobile/google", form: fields))
        defer { providerSession = nil }
        let callback: URL = try await withCheckedThrowingContinuation { continuation in
            let session = ASWebAuthenticationSession(url: start.url, callbackURLScheme: "outclass-native") { url, error in
                if let url { continuation.resume(returning: url) }
                else { continuation.resume(throwing: error ?? ServiceError("Please try signing in again.")) }
            }
            providerSession = session
            session.presentationContextProvider = presenter
            if !session.start() { continuation.resume(throwing: ServiceError("Unable to open Google sign-in.")) }
        }
        guard callback.host == "auth", callback.path == "/complete",
              let code = URLComponents(url: callback, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "code" })?.value
        else { throw ServiceError("Google sign-in was not completed.") }
        let finish = try api.decode(Finish.self, await api.request("mobile/google", form: [("code", code)]))
        if finish.verified { try await authenticated() }
    }

    func logout() async throws {
        let url = try await api.postForm("auth", [("mode", "logout")])
        try check(url)
        try api.clearCookies()
        resetAccount(); clearDraft(); screen = .welcome
        try await refresh()
    }

    func check(_ url: URL) throws {
        guard let notice = url.notice else { return }
        let messages = [
            "credentials": "Check your email and password, then try again.",
            "email_unavailable": "Email enrollment is closed on this Outclass server. Existing accounts can still sign in.",
            "guardian_unavailable": "Guardian invitations are currently closed. Please check back later.",
            "guardian_different_email": "Enter your parent or guardian’s own email address.",
            "guardian_rate_limited": "An invitation was sent recently. Ask your guardian to check their inbox.",
            "password": "Choose a password between 8 and 128 characters.",
            "signup": "Account creation could not be completed. Try signing in if you already have an account.",
            "invalid_profile": "Please review your school, grade and subject choices.",
            "limit": "This guardian account already has three learner profiles.",
            "consent_unavailable": "Verified enrollment for younger learners is currently unavailable.",
            "guardian_account_failed": "Confirm your email and use an account that has not completed learner setup.",
            "guardian_failed": "The invitation could not be sent. Check the guardian’s address and try again.",
            "config": "Account access is unavailable on this Outclass server.",
            "pin_wrong": "That PIN didn’t match. Please try again.",
            "rate_limited": "Too many PIN attempts. Please try again later."
        ]
        throw ServiceError(messages[notice] ?? "Outclass could not complete that step. Please try again.")
    }

    func startDiagnostic(subject: String? = nil) async throws {
        var body: [String: Any] = ["action": "start", "duration": desiredMinutes]
        if let subject, !subject.isEmpty { body["subject"] = subject }
        let next = try api.decode(ResponseView.self, await api.request("diagnostic/session", json: body))
        diagnostic = next.view; diagnosisReceived = Date(); screen = .diagnostic
    }

    func resumeAssessment(_ session: OngoingAssessment) async throws {
        let body: [String: Any] = ["action": "resume", "sessionId": session.id, "revision": session.revision]
        let next = try api.decode(ResponseView.self, await api.request("diagnostic/session", json: body))
        diagnostic = next.view; diagnosisReceived = Date(); screen = .diagnostic
    }

    func diagnosticAction(_ name: String, choice: Int? = nil) async throws {
        guard let view = diagnostic else { return }
        var body: [String: Any] = ["action": name, "sessionId": view.id, "revision": view.revision]
        if name == "answer", let question = view.question {
            body["itemId"] = question.id; body["choice"] = choice as Any? ?? NSNull()
        }
        let next = try api.decode(ResponseView.self, await api.request("diagnostic/session", json: body))
        diagnostic = next.view; diagnosisReceived = Date()
    }
}

private final class AuthPresenter: NSObject, ASWebAuthenticationPresentationContextProviding {
    @MainActor func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first ?? UIWindow()
    }
}
