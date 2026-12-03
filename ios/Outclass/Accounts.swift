import SwiftUI
import AuthenticationServices
import CryptoKit

struct AccountView: View {
    @EnvironmentObject var app: Journey
    @State private var email = ""
    @State private var password = ""
    @State private var passwordVisible = false
    @State private var providerAge = false
    @State private var appleNonce: String?
    @State private var adult = false
    @FocusState private var focus: Field?
    enum Field { case email, password }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                HStack {
                    Brand(); Spacer()
                    Button("Back") {
                        app.info = nil
                        app.screen = !app.parentIntent && (app.draft.step == 4 || app.signedIn) ? .setup : .welcome
                    }.frame(minHeight: 44)
                }
                if app.signedIn {
                    PageTitle(title: "You’re signed in.", description: "Finish your profile to start mapping your skills.")
                    NextButton(title: "Finish setup") { app.screen = .setup }
                    DeleteAccountButton()
                    Button("Sign out") { app.perform { try await app.logout() } }
                } else {
                    PageTitle(title: app.signup ? (app.parentIntent ? "Create a guardian account." : "Create your account.") : (app.parentIntent ? "Guardian login" : "Log in to Outclass."),
                              description: app.signup ? "Create an Outclass account to keep your map and progress across devices."
                              : (app.parentIntent ? "Log in to set up a learner profile for your child." : "Use the same account you use on the Outclass website."))
                    if app.signup && app.parentIntent {
                        Toggle("I’m at least 18 and setting up Outclass for learners in my care.", isOn: $adult)
                    }
                    if !app.signup || app.canEnrollByEmail {
                        VStack(alignment: .leading, spacing: 7) {
                            Text("Email").font(.subheadline.bold())
                            TextField("you@example.com", text: $email).textContentType(.username)
                                .textInputAutocapitalization(.never).keyboardType(.emailAddress).autocorrectionDisabled()
                                .focused($focus, equals: .email).submitLabel(.next).onSubmit { focus = .password }.fieldSurface()
                        }
                        VStack(alignment: .leading, spacing: 7) {
                            Text("Password").font(.subheadline.bold())
                            HStack {
                                Group {
                                    if passwordVisible {
                                        TextField(passwordHint, text: $password)
                                            .textContentType(.none).autocorrectionDisabled().textInputAutocapitalization(.never)
                                    } else {
                                        SecureField(passwordHint, text: $password)
                                            .textContentType(app.signup ? .newPassword : .password)
                                    }
                                }.focused($focus, equals: .password).submitLabel(.go)
                                    .onSubmit { if valid { submit() } }
                                Button {
                                    passwordVisible.toggle()
                                } label: {
                                    Image(systemName: passwordVisible ? "eye.slash" : "eye")
                                        .frame(minWidth: 32, minHeight: 24)
                                }.accessibilityLabel(passwordVisible ? "Hide password" : "Show password")
                            }.fieldSurface()
                        }
                        if app.signup {
                            LegalLinks(base: app.api.base)
                        }
                        NextButton(title: app.signup ? "Sign up" : "Log in", busy: app.busy) { submit() }
                            .disabled(!valid || app.settings?.configured == false)
                    } else {
                        Text("Email signup is currently closed. Your setup choices are saved on this device for one hour.")
                            .font(.callout).fieldSurface()
                    }
                    if let info = app.info { Text(info).font(.callout).foregroundStyle(Color.cobalt) }
                    if app.signup {
                        Button("Already have an account? Log in") { app.signup = false; password = "" }
                    } else {
                        if app.canEnrollByEmail {
                            Button("New to Outclass? Create an account") {
                                password = ""; app.info = nil
                                if app.parentIntent || (app.draft.step == 4 && !app.draft.needsGuardian) { app.signup = true }
                                else { app.screen = .setup }
                            }
                            Button("Forgot password?") {
                                focus = nil
                                app.perform {
                                    let url = try await app.api.postForm("auth", [("mode", "recover"), ("email", email)])
                                    if url.notice == "recovery_sent" {
                                        app.info = "Check your inbox for a link to reset your password."
                                    } else { try app.check(url) }
                                }
                            }.disabled(!email.contains("@"))
                        } else {
                            Text("Email sign-up is closed on this server. Existing learners can sign in.").font(.footnote)
                        }
                    }
                    if app.settings?.enrollment.apple == true && (!app.signup || app.parentIntent || !app.draft.needsGuardian) {
                        Divider()
                        if app.signup && !app.parentIntent && app.draft.age != "13_plus" {
                            Toggle("I’m 13 or older", isOn: $providerAge).tint(.cobalt)
                        }
                        VStack(spacing: 12) {
                            SignInWithAppleButton(app.signup ? .signUp : .signIn) { request in
                                let nonce = UUID().uuidString + UUID().uuidString
                                appleNonce = nonce
                                request.nonce = SHA256.hash(data: Data(nonce.utf8)).map { String(format: "%02x", $0) }.joined()
                                request.requestedScopes = [.email]
                            } onCompletion: { result in
                                let nonce = appleNonce
                                appleNonce = nil
                                switch result {
                                case .success(let authorization):
                                    guard let nonce, let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
                                          let data = credential.identityToken, let token = String(data: data, encoding: .utf8)
                                    else { app.error = "Apple did not return sign-in credentials."; return }
                                    app.perform { try await app.apple(token: token, nonce: nonce, eligible: providerEligible) }
                                case .failure(let error):
                                    if (error as? ASAuthorizationError)?.code != .canceled { app.error = error.localizedDescription }
                                }
                            }.signInWithAppleButtonStyle(.black).frame(height: 50).cornerRadius(10)
                            if app.settings?.enrollment.google == true {
                                Button { app.perform { try await app.google(eligible: providerEligible) } } label: {
                                    HStack(spacing: 12) {
                                        Image("GoogleMark").resizable().frame(width: 20, height: 20)
                                        Text("Continue with Google").font(.body.weight(.medium))
                                    }.frame(maxWidth: .infinity, minHeight: 50).background(.white, in: RoundedRectangle(cornerRadius: 10))
                                        .overlay { RoundedRectangle(cornerRadius: 10).strokeBorder(Color.secondaryInk) }
                                }.buttonStyle(.plain)
                            }
                        }.disabled(!providerEligible)
                    }
                }
            }.padding(24)
        }.scrollDismissesKeyboard(.interactively)
    }
    private var providerEligible: Bool {
        !app.signup || (app.parentIntent ? adult : (app.draft.age == "13_plus" || providerAge) && !app.draft.needsGuardian)
    }
    private var passwordHint: String { app.signup ? "8 or more characters" : "Your password" }
    var valid: Bool { email.contains("@") && !password.isEmpty && (!app.signup || password.count >= 8) && password.count <= 128 && (!app.signup || !app.parentIntent || adult) }
    func submit() {
        focus = nil
        app.perform { try await app.authenticate(email: email.trimmingCharacters(in: .whitespacesAndNewlines), password: password, adult: adult) }
    }
}

struct LegalLinks: View {
    let base: URL
    var body: some View {
        HStack {
            Link("Terms of use", destination: base.appendingPathComponent("terms"))
            Text("·")
            Link("Privacy policy", destination: base.appendingPathComponent("privacy"))
        }.font(.footnote)
    }
}

struct GuardianView: View {
    @EnvironmentObject var app: Journey
    @State private var email = ""
    @State private var pin = ""
    @State private var confirmPin = ""
    @State private var addingLearner = false
    @State private var selectedChild: Bootstrap.Child?
    @FocusState private var pinFocus: PINEntry?
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                Brand()
                if app.screen == .parentSetup {
                    PageTitle(title: "Set your guardian PIN.", description: "Use this four-digit PIN to leave a learner’s profile and return to your guardian account.")
                    PINField(title: "New PIN", digits: $pin, entry: .new, focus: $pinFocus)
                        .onChange(of: pin) { _, value in if value.count == 4 { pinFocus = .confirmation } }
                    PINField(title: "Confirm PIN", digits: $confirmPin, entry: .confirmation, focus: $pinFocus)
                        .onChange(of: confirmPin) { _, value in if value.count == 4 { pinFocus = nil } }
                    if confirmPin.count == 4 && pin != confirmPin {
                        Text("The PINs don’t match. Enter the same four digits.").foregroundStyle(.red).font(.callout)
                    }
                    if app.settings?.guardianAttested != true {
                        Text("By opening the guardian dashboard, you confirm you’re at least 18 and setting up Outclass for learners in your care.")
                            .font(.footnote).foregroundStyle(Color.secondaryInk)
                    }
                    LegalLinks(base: app.api.base)
                    NextButton(title: "Open guardian dashboard", busy: app.busy) {
                        app.perform {
                            let url = try await app.api.postForm("onboarding/family", [("pin", pin), ("confirmPin", confirmPin), ("adult", "on")])
                            try app.check(url); try await app.refresh(destination: url.lastPathComponent)
                        }
                    }.disabled(pin.count != 4 || pin != confirmPin)
                    DeleteAccountButton()
                    Button("Sign out") { app.perform { try await app.logout() } }
                } else if app.screen == .family {
                    PageTitle(title: "Your learners", description: "Choose a learner to see their mastery map and assessment history.")
                    ForEach(app.settings?.children ?? []) { child in
                        Button { selectedChild = child } label: {
                            HStack {
                                Image(systemName: "person.crop.circle.fill").font(.title2).foregroundStyle(Color.cobalt)
                                VStack(alignment: .leading) {
                                    Text(child.display_name).font(.headline)
                                    Text(gradeLabel(child.current_grade)).font(.subheadline).foregroundStyle(Color.secondaryInk)
                                }
                                Spacer()
                                Image(systemName: "chevron.right").foregroundStyle(Color.secondaryInk)
                            }.fieldSurface()
                        }.buttonStyle(.plain)
                    }
                    if app.settings == nil { Text("Learner profiles are unavailable on this server.").foregroundStyle(Color.secondaryInk) }
                    if let children = app.settings?.children, children.count < 3 {
                        NextButton(title: "Add a learner") { addingLearner = true }
                    }
                    DeleteAccountButton()
                    Button("Sign out") { app.perform { try await app.logout() } }
                } else if app.screen == .waiting {
                    PageTitle(title: "Check with your guardian.", description: "Ask your guardian to open the approval email and finish setup. Then come back here to sign in.")
                    NextButton(title: "Check approval") {
                        app.perform {
                            try await app.refresh()
                            if app.screen == .welcome { app.screen = .account }
                        }
                    }
                    Button("Log in to an approved account") { app.signup = false; app.screen = .account }
                } else {
                    PageTitle(title: "Invite your guardian.", description: "We’ll send a private link to your parent or guardian so they can approve your account.")
                    Text("Parent or guardian email").font(.headline)
                    TextField("guardian@example.com", text: $email).textContentType(.emailAddress).keyboardType(.emailAddress)
                        .textInputAutocapitalization(.never).autocorrectionDisabled().fieldSurface()
                    LegalLinks(base: app.api.base)
                    if app.settings?.enrollment.guardian == false {
                        Text("Guardian invitations are currently closed on this server.").font(.callout)
                    } else {
                        NextButton(title: "Send invitation", busy: app.busy) {
                            app.perform {
                                let url = try await app.api.postForm("onboarding/guardian", [("email", email)])
                                if url.notice == "guardian_sent" { app.screen = .waiting }
                                else { try app.check(url); try await app.refresh() }
                            }
                        }.disabled(!email.contains("@"))
                    }
                    Button("Back to my plan") { app.screen = .setup }
                }
            }.padding(24)
        }.sheet(isPresented: $addingLearner) { ManagedLearner().environmentObject(app) }
        .sheet(item: $selectedChild) { child in ChildInsights(child: child).environmentObject(app) }
    }
}
