import SwiftUI

struct WelcomeView: View {
    @EnvironmentObject var app: Journey
    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Brand()
                Spacer()
                Button("Log in") {
                    app.parentIntent = false; app.signup = false; app.screen = .account
                }.font(.subheadline.bold()).padding(.horizontal, 15).frame(minHeight: 44)
                    .background(.white, in: Capsule()).overlay { Capsule().strokeBorder(Color.rule) }
            }.padding(.horizontal, 24).padding(.top, 6)
            GeometryReader { space in
                ScrollView {
                    VStack(spacing: 24) {
                        MascotSpeechBubble(mood: .waving,
                            message: "Hi! I’m \(Mascot.name). Let’s map where you’re already ahead.", above: true)
                        VStack(spacing: 10) {
                            Text("Find your starting point.").font(.system(.largeTitle, design: .rounded, weight: .heavy))
                                .tracking(-1.2).accessibilityAddTraits(.isHeader)
                            Text("See where you’re strong, find the gaps, and choose what to learn next.")
                                .foregroundStyle(Color.secondaryInk).lineSpacing(3)
                        }.multilineTextAlignment(.center)
                    }.padding(24).frame(maxWidth: .infinity, minHeight: space.size.height)
                }.scrollBounceBehavior(.basedOnSize)
            }
            NextButton(title: "Build my skill map") { app.parentIntent = false; app.screen = .setup }
                .padding(.horizontal, 24).padding(.top, 10)
            Button("I’m setting up for a child") {
                app.parentIntent = true; app.signup = false; app.screen = .account
            }.font(.subheadline.bold()).foregroundStyle(Color.cobalt).frame(minHeight: 48)
        }
    }
}

struct SetupView: View {
    @EnvironmentObject var app: Journey
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    private let titles = ["Where are you learning?", "Let’s place your starting point.", "What brings you here?",
                          "Pick your focus subjects.", "How much would you like to cover?"]
    private let prompts = ["Let’s start with your school.", "Where should we begin?", "What would you like to work on?",
                           "Pick a few favorites.", "We’ll go at your pace."]
    private let descriptions = ["Your school setting helps us choose the first questions.",
        "Your answers can take your map above or below your current grade.",
        "Choose the goal you’d like your map to support.", "Choose one to three subjects for your first skill map.",
        "Times are estimates. Take as long as you need and pause anytime."]
    var body: some View {
        VStack(spacing: 0) {
            ProgressTrail(step: app.draft.step) {
                app.info = nil
                if app.draft.step > 0 { app.draft.step -= 1 }
                else { app.screen = app.signedIn ? .account : .welcome }
            }.padding(.horizontal, 20).padding(.vertical, 8)
            ScrollView {
                VStack(alignment: .leading, spacing: 22) {
                    MascotSpeechBubble(mood: .idle, message: prompts[app.draft.step])
                    PageTitle(title: titles[app.draft.step], description: descriptions[app.draft.step])
                    VStack(alignment: .leading, spacing: 9) { choices }
                    if let info = app.info { Text(info).font(.callout).foregroundStyle(Color.secondaryInk) }
                }.padding(22).frame(maxWidth: .infinity, alignment: .leading)
            }.id(app.draft.step).scrollBounceBehavior(.basedOnSize)
            VStack(spacing: 0) {
                Divider()
                NextButton(title: app.draft.step == 4 && app.signedIn ? "Save my plan" : "Continue", busy: app.busy) {
                    withAnimation(reduceMotion ? nil : .easeOut(duration: 0.2)) { app.next() }
                }.disabled(!app.draft.canContinue).padding(.horizontal, 20).padding(.vertical, 14)
            }
        }.sensoryFeedback(.selection, trigger: app.draft.step)
    }

    @ViewBuilder private var choices: some View {
        switch app.draft.step {
        case 0:
            ForEach(Array(School.allCases.enumerated()), id: \.offset) { i, school in
                ChoiceCard(title: school.title, detail: ["Grades K–5", "Grades 6–8", "Grades 9–12", "Years 1–6", "Outside of school"][i],
                           icon: school.symbol, tint: accentPalette[i % 4], selected: app.draft.school == school) {
                    if app.draft.school != school { app.draft.school = school; app.draft.grade = nil; app.draft.age = nil }
                }
            }
        case 1:
            if let school = app.draft.school, !school.grades.isEmpty {
                Text("Current grade").font(.headline)
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 125))], spacing: 8) {
                    ForEach(school.grades, id: \.self) { grade in
                        Button(gradeLabel(grade)) { app.draft.grade = grade }
                            .font(.headline).padding(10).frame(maxWidth: .infinity, minHeight: 48)
                            .foregroundStyle(app.draft.grade == grade ? Color.white : Color.ink)
                            .background(app.draft.grade == grade ? Color.cobalt : .white, in: RoundedRectangle(cornerRadius: 12))
                            .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.rule) }
                            .accessibilityAddTraits(app.draft.grade == grade ? [.isSelected] : [])
                    }
                }.padding(.bottom, 12)
            }
            if app.draft.school == .elementary || app.draft.school == .middle_school {
                Label("A parent or guardian will help finish your setup.", systemImage: "person.2.fill")
                    .font(.callout).foregroundStyle(Color.secondaryInk).padding(.vertical)
            } else {
                Text("How old are you?").font(.headline)
                ChoiceCard(title: "13 or older", icon: "person.fill", selected: app.draft.age == "13_plus") { app.draft.age = "13_plus" }
                ChoiceCard(title: "Under 13", icon: "person.2.fill", selected: app.draft.age == "under_13") { app.draft.age = "under_13" }
            }
        case 2:
            ForEach(Array(goals.enumerated()), id: \.offset) { i, goal in
                ChoiceCard(title: goal.title, icon: ["arrow.up.forward.circle.fill", "puzzlepiece.extension.fill", "briefcase.fill", "safari.fill"][i],
                           tint: accentPalette[i], selected: app.draft.goal == goal.id) { app.draft.goal = goal.id }
            }
        case 3:
            ForEach(Array(app.subjects.enumerated()), id: \.element.id) { index, subject in
                let on = app.draft.subjects.contains(subject.id)
                ChoiceCard(title: subject.title, icon: subjectIcons[subject.id] ?? "book", tint: accentPalette[index % 4],
                           selected: on, multiple: true) {
                    if on { app.draft.subjects.removeAll { $0 == subject.id } }
                    else if app.draft.subjects.count < 3 { app.draft.subjects.append(subject.id) }
                }.disabled(!on && app.draft.subjects.count == 3).opacity(!on && app.draft.subjects.count == 3 ? 0.55 : 1)
            }
        default:
            ForEach(Array(durations.enumerated()), id: \.offset) { index, minutes in
                ChoiceCard(title: "About \(minutes) minutes", detail: ["Quick look", "Standard skill map", "Deep map", "Full spectrum"][index],
                           icon: ["bolt.fill", "map.fill", "binoculars.fill", "globe.americas.fill"][index],
                           tint: accentPalette[index], selected: app.draft.minutes == minutes) { app.draft.minutes = minutes }
            }
        }
    }
}
