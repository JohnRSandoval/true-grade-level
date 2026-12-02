import SwiftUI

struct LearnerHome: View {
    @EnvironmentObject var app: Journey
    @State private var pin = ""
    @State private var dailyTarget = 3
    var body: some View {
        TabView {
            NavigationStack {
                ScrollView {
                    VStack(alignment: .leading, spacing: 20) {
                        Brand()
                        PageTitle(title: app.settings?.name.map { "Welcome, \($0)." } ?? "Your learning map",
                                  description: app.records.isEmpty ? "Take a first assessment to see your strengths across subjects." : "Pick up your assessment or measure your progress with a new one.")
                        SummitArt().frame(height: 180).clipShape(RoundedRectangle(cornerRadius: 20))
                        Text("Assessment length").font(.headline)
                        Picker("Assessment length", selection: $app.desiredMinutes) {
                            ForEach(durations, id: \.self) { Text("\($0) min").tag($0) }
                        }.pickerStyle(.segmented)
                        NextButton(title: "Start or resume assessment", busy: app.busy) { app.perform { try await app.startDiagnostic() } }
                        if let latest = app.records.first {
                            Text("Latest assessment").font(.title2.bold())
                            GradeList(grades: latest.grades)
                        }
                    }.padding(22)
                }.background(Color.paper).refreshable { do { try await app.refresh() } catch { app.error = error.localizedDescription } }
            }.tabItem { Label("Learn", systemImage: "mountain.2.fill") }

            if app.settings != nil {
                SkillsView().tabItem { Label("Skills", systemImage: "point.3.connected.trianglepath.dotted") }
            }

            NavigationStack {
                List {
                    if app.records.isEmpty { Text("Your completed assessments will appear here.").foregroundStyle(.secondary) }
                    ForEach(app.records) { record in
                        DisclosureGroup {
                            GradeList(grades: record.grades)
                            if let a = record.accuracy { Text("\(a.correct) of \(a.answered) answered correctly").font(.footnote) }
                        } label: {
                            VStack(alignment: .leading) {
                                Text("\(record.durationMinutes)-minute skill map").font(.headline)
                                Text(record.completedAt.prefix(10)).font(.subheadline)
                            }
                        }
                    }
                    if app.cursor != nil {
                        Button("Earlier assessments") { app.perform { try await app.loadHistory(more: true) } }
                    }
                }.navigationTitle("History")
            }.tabItem { Label("History", systemImage: "clock.fill") }
            NavigationStack {
                Form {
                    if let state = app.settings {
                        Section("Learning progress") {
                            LabeledContent("Experience", value: "\(state.xp ?? 0) XP")
                            LabeledContent("Current streak", value: "\(state.streak ?? 0) days")
                        }
                        Section("Daily bridge goal") {
                            Picker("Bridges per day", selection: $dailyTarget) {
                                ForEach([1, 3, 5], id: \.self) { Text("\($0)").tag($0) }
                            }.pickerStyle(.segmented)
                            Button("Save goal") { app.perform {
                                struct Goal: Decodable { let target: Int }
                                _ = try app.api.decode(Goal.self, await app.api.request("dashboard/daily-goal", form: [("target", String(dailyTarget))]))
                                try await app.refresh()
                            } }.disabled(dailyTarget == state.goal)
                        }
                    }
                    Section {
                        if app.settings?.childMode == true {
                            SecureField("Guardian PIN", text: $pin).keyboardType(.numberPad)
                            Button("Return to guardian account") { app.perform {
                                let url = try await app.api.postForm("guardian/manage", [("action", "unlock"), ("pin", pin)])
                                pin = ""; try app.check(url); try await app.refresh()
                            } }.disabled(pin.count != 4)
                        } else {
                            Button("Sign out", role: .destructive) { app.perform { try await app.logout() } }
                        }
                    }
                    LegalLinks(base: app.api.base)
                }.navigationTitle("Profile").onAppear { dailyTarget = app.settings?.goal ?? 3 }
            }.tabItem { Label("Profile", systemImage: "person.crop.circle.fill") }
        }
    }
}

struct GradeList: View {
    let grades: [String: Double?]
    var body: some View {
        VStack(spacing: 0) {
            ForEach(grades.keys.sorted(), id: \.self) { subject in
                HStack {
                    Label(subject.capitalized, systemImage: subjectIcons[subject] ?? "book")
                    Spacer()
                    Text((grades[subject] ?? nil).map { gradeLabel(Int($0)) } ?? "Unmapped")
                        .font(.subheadline).foregroundStyle(Color.secondaryInk)
                }.padding(.vertical, 11)
                Divider()
            }
        }
    }
}

struct DiagnosticView: View {
    @EnvironmentObject var app: Journey
    @Environment(\.scenePhase) private var scene
    @State private var choice: Int?
    @State private var confirmingExit = false
    var body: some View {
        if let v = app.diagnostic {
            VStack(spacing: 10) {
                HStack {
                    Button { confirmingExit = true } label: { Image(systemName: "xmark").frame(width: 44, height: 44) }.accessibilityLabel("Leave assessment")
                    Spacer()
                    Text("Skill assessment").font(.headline)
                    Spacer()
                    TimelineView(.periodic(from: .now, by: 1)) { context in
                        let elapsed = v.running ? context.date.timeIntervalSince(app.diagnosisReceived) : 0
                        let seconds = max(0, Int(ceil(Double(v.remainingMs) / 1000 - elapsed)))
                        Text(String(format: "%d:%02d", seconds / 60, seconds % 60)).font(.footnote.monospacedDigit())
                    }
                }
                ProgressView(value: Double(v.counts.values.reduce(0,+)), total: Double(max(1, v.budget.values.reduce(0,+))))
                    .accessibilityLabel("Assessment progress")
                ScrollView {
                    VStack(alignment: .leading, spacing: 16) {
                        if v.completed {
                            PageTitle(title: "Your map is ready.", description: "Here’s where this assessment placed your skills.")
                            GradeList(grades: v.result?.scores.mapValues(\.grade_equivalent) ?? [:])
                            NextButton(title: "Back to learning") { leave() }
                        } else if !v.running || v.breakRemainingMs != nil {
                            PageTitle(title: v.breakRemainingMs != nil ? "Time for a breather." : "Assessment paused.",
                                      description: "Your answers are saved. Continue when you’re ready.")
                            TimelineView(.periodic(from: .now, by: 1)) { context in
                                let left = max(0, Int(ceil(Double(v.breakRemainingMs ?? 0) / 1000 - context.date.timeIntervalSince(app.diagnosisReceived))))
                                NextButton(title: left > 0 ? "Break · \(left)s" : "Resume assessment") {
                                    app.perform { try await app.diagnosticAction("resume") }
                                }.disabled(left > 0)
                            }
                        } else if let q = v.question {
                            Label(q.subject.capitalized, systemImage: subjectIcons[q.subject] ?? "book")
                                .font(.subheadline.bold()).foregroundStyle(Color.cobalt)
                            Text(q.prompt).font(.title2.weight(.bold)).accessibilityAddTraits(.isHeader)
                            if q.mentalMathOnly == true { Label("Mental math only", systemImage: "brain").font(.footnote) }
                            ForEach(q.options.indices, id: \.self) { index in
                                ChoiceCard(title: q.options[index], icon: "\(index + 1).circle", selected: choice == index) { choice = index }
                            }
                            NextButton(title: "Submit answer", busy: app.busy) {
                                app.perform { try await app.diagnosticAction("answer", choice: choice); choice = nil }
                            }.disabled(choice == nil)
                            HStack {
                                Button("Previous") { app.perform { try await app.diagnosticAction("back"); choice = nil } }
                                    .disabled(v.counts.values.reduce(0,+) == 0)
                                Spacer()
                                Button("I’m not sure") { app.perform { try await app.diagnosticAction("answer"); choice = nil } }
                            }.font(.subheadline).padding(.vertical, 8)
                        }
                    }.padding(.vertical, 12)
                }.scrollBounceBehavior(.basedOnSize)
            }.padding(.horizontal, 20)
            .confirmationDialog("Leave this assessment?", isPresented: $confirmingExit) {
                Button(v.completed ? "Return to learning" : "Save and leave") { leave() }
                Button("Stay", role: .cancel) { }
            }
            .task(id: scene) {
                guard scene == .active else { return }
                while !Task.isCancelled {
                    do { try await Task.sleep(for: .seconds(12)) } catch { return }
                    if app.diagnostic?.running == true && !app.busy && app.error == nil {
                        app.perform { try await app.diagnosticAction("tick") }
                    }
                }
            }
            .onChange(of: scene) { _, phase in
                if phase == .background && v.running && !app.busy { app.perform { try await app.diagnosticAction("pause") } }
            }
            .onChange(of: v.question?.id) { _, _ in choice = nil }
        }
    }
    private func leave() {
        app.perform {
            if app.diagnostic?.running == true { try await app.diagnosticAction("pause") }
            try await app.refresh()
        }
    }
}
