import SwiftUI

struct LearnDashboard: View {
    @EnvironmentObject private var app: Journey
    let openSkills: () -> Void
    let recalibrate: () -> Void

    private var plan: DailyPlan? { app.settings?.dailyPlan }
    private var mapped: Bool { plan != nil || !app.records.isEmpty }
    private var baseline: SprintBaseline? { app.settings?.sprintBaseline }
    private var dailyBridges: [DailyPlan.Bridge] {
        (plan?.bridges ?? []).filter { $0.id != baseline?.bridge?.id }
    }
    private var hero: DailyPlan.Bridge? { baseline?.bridge ?? dailyBridges.first }
    private var nudge: String {
        guard mapped else { return "Let’s find out where you’re already ahead." }
        guard let hero else { return MapPlacement.nudge(app.mapGrades) }
        return "Let’s use \(hero.strength) to practice \(hero.title)."
    }
    private var ongoing: OngoingAssessment? {
        if let session = app.settings?.ongoingAssessment { return session }
        guard app.settings == nil, let view = app.diagnostic, !view.completed else { return nil }
        return OngoingAssessment(id: view.id, revision: view.revision, minutes: view.duration)
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                if let ongoing {
                    Button {
                        app.perform { try await app.resumeAssessment(ongoing) }
                    } label: {
                        HStack {
                            Image(systemName: "play.circle.fill")
                            Text("Resume paused assessment").font(.subheadline.bold())
                            Spacer()
                            Image(systemName: "arrow.right")
                        }.padding(12).background(Color.lilac, in: RoundedRectangle(cornerRadius: 14))
                    }.disabled(app.busy)
                }
                MascotSpeechBubble(mood: .idle, message: nudge)
                if mapped {
                    Button(action: openSkills) {
                        MasteryRadar(grades: app.mapGrades, subjects: app.mapSubjects, compact: true)
                    }.buttonStyle(.plain).accessibilityHint("Opens the Skills tab")
                    if let baseline { baselineCard(baseline) }
                    if baseline?.bridge == nil, let hero {
                        bridgeCard(hero)
                    } else if hero == nil {
                        VStack(alignment: .leading, spacing: 10) {
                            Text(plan?.bridges == nil ? "Your daily bridges couldn’t load." : "No bridges are ready yet.")
                                .font(.headline)
                            if plan?.bridges == nil {
                                Button("Try again") { app.perform { try await app.refresh() } }
                            }
                            Button("Explore your skill path", action: openSkills)
                        }.frame(maxWidth: .infinity, alignment: .leading).fieldSurface()
                    }
                    momentum
                    let alternatives = baseline?.bridge == nil ? Array(dailyBridges.dropFirst()) : dailyBridges
                    if !alternatives.isEmpty {
                        Text(baseline?.bridge == nil ? "Pick another subject" : "Other bridges")
                            .font(.title3.bold()).accessibilityAddTraits(.isHeader)
                        ForEach(alternatives) { bridge in
                            NavigationLink(value: bridge) {
                                HStack(spacing: 12) {
                                    subjectIcon(bridge.subject)
                                    VStack(alignment: .leading, spacing: 3) {
                                        Text(bridge.subject.capitalized).font(.caption.bold()).foregroundStyle(Color.cobalt)
                                        Text(bridge.title).font(.headline)
                                        Text("Builds on \(bridge.strength)").font(.caption).foregroundStyle(Color.secondaryInk)
                                    }
                                    Spacer(minLength: 4)
                                    Image(systemName: "chevron.right").font(.caption.bold())
                                }.fieldSurface()
                            }.buttonStyle(.plain)
                        }
                    }
                    Button(action: recalibrate) {
                        HStack {
                            Label("Recalibrate your skill map", systemImage: "scope")
                            Spacer()
                            Image(systemName: "arrow.right")
                        }.font(.subheadline.weight(.semibold)).foregroundStyle(Color.secondaryInk)
                            .padding(.vertical, 14).contentShape(Rectangle())
                    }
                } else {
                    AssessmentLauncher(first: true) {}
                    MasteryRadar(grades: app.mapGrades, subjects: app.mapSubjects)
                }
            }.padding(.horizontal, 18).padding(.vertical, 14).frame(maxWidth: 580)
                .frame(maxWidth: .infinity)
        }.background(Color.paper)
            .navigationTitle(app.settings?.name?.split(whereSeparator: { $0.isWhitespace }).first.map { "Welcome, \($0)." } ?? "Your learning map")
            .navigationBarTitleDisplayMode(.inline)
            .toolbarBackground(Color.paper, for: .navigationBar).toolbarBackground(.visible, for: .navigationBar)
            .toolbar { ToolbarItem(placement: .topBarTrailing) {
                AskMascotButton(context: StudyContext(skillID: hero?.targetId, title: hero?.title ?? "Your learning map"))
            } }
            .navigationDestination(for: DailyPlan.Bridge.self) { BridgeLesson(bridge: $0) }
            .navigationDestination(for: DailyPlan.Review.self) { RetentionCheck(review: $0) }
            .refreshable {
                do { try await app.refresh() } catch { if !Task.isCancelled { app.error = error.localizedDescription } }
            }
    }

    private func subjectIcon(_ subject: String) -> some View {
        Image(systemName: subjectIcons[subject] ?? "book.fill").font(.title3.bold())
            .foregroundStyle(Color.cobalt).frame(width: 42, height: 42)
            .background(Color.lilac, in: RoundedRectangle(cornerRadius: 13))
    }

    private func baselineCard(_ baseline: SprintBaseline) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Label("3-minute baseline saved", systemImage: "checkmark.circle")
                .font(.headline).accessibilityAddTraits(.isHeader)
            Text("Your sprint results are on your map.").font(.subheadline)
            if let bridge = baseline.bridge {
                Text("Use \(bridge.strength) to practice \(bridge.title).").font(.subheadline)
                NavigationLink(value: bridge) { Label("Start your bridge", systemImage: "arrow.right") }
                    .buttonStyle(PrimaryStyle())
            }
            if !baseline.missed.isEmpty {
                DisclosureGroup("Review \(baseline.missed.count) missed \(baseline.missed.count == 1 ? "question" : "questions")") {
                    ForEach(baseline.missed) { question in
                        VStack(alignment: .leading, spacing: 5) {
                            Text(question.prompt).font(.subheadline.bold())
                            if let answer = question.chosenAnswer { Text("Your answer: \(answer)") }
                            else { Text("Skipped this question.") }
                            Text("Correct answer: \(question.correctAnswer)")
                            Text(question.explanation)
                        }.font(.subheadline).frame(maxWidth: .infinity, alignment: .leading).padding(.vertical, 6)
                    }
                }
            }
        }.frame(maxWidth: .infinity, alignment: .leading).fieldSurface()
    }

    private func bridgeCard(_ bridge: DailyPlan.Bridge) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 10) {
                subjectIcon(bridge.subject)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Up next").font(.caption.bold()).textCase(.uppercase).tracking(1).foregroundStyle(Color.cobalt)
                    Text(bridge.subject.capitalized).font(.subheadline.weight(.semibold))
                }
            }
            Text(bridge.title).font(.system(.title2, design: .rounded, weight: .bold)).accessibilityAddTraits(.isHeader)
            Text("Builds on \(bridge.strength)").font(.subheadline).foregroundStyle(Color.secondaryInk)
            Text("~\(bridge.minutes) min · +20 XP with mastery").font(.caption.bold()).foregroundStyle(Color.secondaryInk)
            NavigationLink(value: bridge) { HStack { Text("Start bridge lesson"); Image(systemName: "arrow.right") } }
                .buttonStyle(PrimaryStyle())
        }.padding(16).frame(maxWidth: .infinity, alignment: .leading)
            .background(.white, in: RoundedRectangle(cornerRadius: 20))
            .overlay { RoundedRectangle(cornerRadius: 20).strokeBorder(Color.cobalt.opacity(0.25)) }
    }

    private var momentum: some View {
        VStack(alignment: .leading, spacing: 9) {
            if let count = plan?.completed, let goal = app.settings?.goal {
                Label("\(count) of \(goal) \(goal == 1 ? "bridge" : "bridges") today", systemImage: "target").font(.subheadline.bold())
                ProgressView(value: Double(min(count, goal)), total: Double(max(1, goal))).tint(.cobalt)
            }
            HStack {
                if let streak = app.settings?.streak {
                    if [3, 7].contains(streak) { MascotView(mood: .victory, size: 38) }
                    Label("\(streak)-day streak", systemImage: "flame.fill").foregroundStyle(Color(red: 0.58, green: 0.25, blue: 0.12))
                        .padding(.horizontal, 9).padding(.vertical, 5).background(.orange.opacity(0.11), in: Capsule())
                }
                if let xp = app.settings?.xp {
                    Label("\(xp) XP", systemImage: "bolt.fill").foregroundStyle(Color.cobalt)
                        .padding(.horizontal, 9).padding(.vertical, 5).background(Color.lilac, in: Capsule())
                }
            }.font(.caption.bold()).monospacedDigit()
            if let review = plan?.review {
                NavigationLink(value: review) { Label("2-min retention check", systemImage: "clock.arrow.circlepath").font(.subheadline.bold()).padding(.vertical, 7) }
            }
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct AssessmentLauncher: View {
    @EnvironmentObject private var app: Journey
    let first: Bool
    let close: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("Assessment length").font(.headline)
            Picker("Assessment length", selection: $app.desiredMinutes) {
                ForEach(durations, id: \.self) { Text("\($0) min").tag($0) }
            }.pickerStyle(.segmented)
            NextButton(title: first ? "Start first assessment" : "Start assessment", busy: app.busy) {
                close()
                app.perform { try await app.startDiagnostic() }
            }
        }
    }
}
