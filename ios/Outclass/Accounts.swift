import SwiftUI

struct AccountView: View {
    @EnvironmentObject var app: Journey
    @State private var email = ""
    @State private var password = ""
    @State private var passwordVisible = false
    @State private var googleAge = false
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
                    Button("Sign out") { app.perform { try await app.logout() } }
                } else {
                    PageTitle(title: app.signup ? (app.parentIntent ? "Create a guardian account." : "Create your account.") : (app.parentIntent ? "Guardian login" : "Log in to Outclass."),
                              description: app.signup ? "Create an Outclass account to keep your map and progress across devices."
                              : (app.parentIntent ? "Log in to set up a learner profile for your child." : "Use the same account you use on the Outclass website."))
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
                            if app.parentIntent { Toggle("I’m at least 18 and setting up Outclass for learners in my care.", isOn: $adult) }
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
                    if app.settings?.enrollment.google == true && !(app.draft.needsGuardian && app.signup) {
                        Divider()
                        if app.draft.age != "13_plus" {
                            Toggle("I’m 13 or older", isOn: $googleAge).tint(.cobalt)
                        }
                        Button("Continue with Google") { app.perform { try await app.google() } }
                            .buttonStyle(.bordered).disabled(app.draft.age != "13_plus" && !googleAge)
                    }
                }
            }.padding(24)
        }.scrollDismissesKeyboard(.interactively)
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
    @State private var adult = false
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                Brand()
                if app.screen == .parentSetup {
                    PageTitle(title: "Set your guardian PIN.", description: "Use this four-digit PIN to leave a learner’s profile and return to your guardian account.")
                    SecureField("Four-digit PIN", text: $pin).keyboardType(.numberPad).fieldSurface()
                    SecureField("Confirm PIN", text: $confirmPin).keyboardType(.numberPad).fieldSurface()
                    Toggle("I’m at least 18 and setting up Outclass for learners in my care.", isOn: $adult)
                    LegalLinks(base: app.api.base)
                    NextButton(title: "Open guardian dashboard", busy: app.busy) {
                        app.perform {
                            let url = try await app.api.postForm("onboarding/family", [("pin", pin), ("confirmPin", confirmPin), ("adult", adult ? "on" : "")])
                            try app.check(url); try await app.refresh(destination: url.lastPathComponent)
                        }
                    }.disabled(!adult || pin.count != 4 || !pin.allSatisfy { $0.isNumber } || pin != confirmPin)
                    Button("Sign out") { app.perform { try await app.logout() } }
                } else if app.screen == .family {
                    PageTitle(title: "Your learners", description: "Choose a learner to open their skill map on this device.")
                    ForEach(app.settings?.children ?? []) { child in
                        Button {
                            app.perform {
                                let url = try await app.api.postForm("guardian/manage", [("action", "switch"), ("childId", child.id)])
                                try app.check(url); try await app.refresh(destination: url.lastPathComponent)
                            }
                        } label: {
                            Label("\(child.display_name)  ·  \(gradeLabel(child.current_grade))", systemImage: "person.crop.circle").fieldSurface()
                        }
                    }
                    if let children = app.settings?.children, children.count < 3 {
                        NextButton(title: "Add a learner") { addingLearner = true }
                    }
                    Link("Manage learner profiles on the website", destination: app.api.base.appendingPathComponent("guardian"))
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
    }
}
