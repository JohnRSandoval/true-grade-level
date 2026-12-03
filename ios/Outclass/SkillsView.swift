import SwiftUI

private struct Skill: Decodable, Identifiable, Hashable {
    let id, title, subject_id, status: String
    struct Foundation: Decodable, Hashable { let id, title: String }
    let foundation: [Foundation]?
    let missedPrompts: [String]?
    let prerequisite_ids: [String]?
    let grade_equivalent: Double
    var appearance: (label: String, symbol: String, color: Color) {
        switch status {
        case "mastered": ("Mastered", "checkmark", Color(red: 0.06, green: 0.43, blue: 0.34))
        case "gap": ("Gap", "flag.fill", Color(red: 0.65, green: 0.28, blue: 0.06))
        case "in_progress": ("In progress", "bolt.fill", .cobalt)
        default: ("Unmapped", "circle.dotted", .secondaryInk)
        }
    }
}
private struct SkillCatalog: Decodable { let skills: [Skill] }
private struct SkillCheck: Decodable {
    struct Question: Decodable { let prompt: String; let options: [String]; let mentalMathOnly: Bool?; let exhibit: StudyExhibit? }
    struct Example: Decodable { let skill, prompt, answer, explanation: String }
    struct Result: Decodable {
        struct Miss: Decodable { let prompt, chosen, answer: String }
        let correctCount: Int
        let totalCount, xpAwarded: Int?
        let misses: [Miss]?
        var total: Int { totalCount ?? 2 }
        var mastered: Bool { correctCount == total }
    }
    let savedAnswers: [Int]?
    let day: String
    let questions: [Question]
    let example: Example?
    let result: Result?
    let selection: String?
}

struct SkillsView: View {
    @EnvironmentObject var app: Journey
    @State private var catalog: [Skill] = []
    @State private var subject = "math"
    @State private var loading = true
    @State private var problem: String?
    @State private var path: [Skill] = []
    private var visibleSkills: [Skill] { catalog.filter { $0.subject_id == subject } }

    var body: some View {
        NavigationStack(path: $path) {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    Picker("Subject", selection: $subject) {
                        ForEach(app.subjects) { Text($0.title).tag($0.id) }
                    }.pickerStyle(.menu).font(.headline).tint(.cobalt)
                    if loading && catalog.isEmpty { ProgressView("Loading skills…") }
                    else if let problem { Text(problem); Button("Try again") { Task { await load() } } }
                    else if visibleSkills.isEmpty { Text("No skills are available for this subject yet.").foregroundStyle(.secondary) }
                    else {
                        let skills = visibleSkills
                        let mastered = skills.filter { $0.status == "mastered" }.count
                        Text("\(mastered) of \(skills.count) skills mastered").font(.subheadline.bold()).foregroundStyle(.secondary)
                        LazyVStack(spacing: 0) {
                            ForEach(Array(skills.enumerated()), id: \.element.id) { index, skill in
                                NavigationLink(value: skill) {
                                    SkillStep(skill: skill, index: index, last: index == skills.count - 1)
                                }.buttonStyle(.plain)
                            }
                        }
                    }
                }.padding(20).frame(maxWidth: .infinity, alignment: .leading)
            }.background(Color.paper).navigationTitle("Skill path")
                .navigationDestination(for: Skill.self) { skill in
                    let next = nextSkill(after: skill)
                    CheckScreen(skill: skill, next: next, advance: {
                        if let next { subject = next.subject_id; path = [next] }
                        else { path = [] }
                    }, completed: {
                        await load()
                        try? await app.refresh()
                    }).id(skill.id)
                }.task { await load() }.refreshable { await load() }
        }
    }
    private func nextSkill(after skill: Skill) -> Skill? {
        let candidates = catalog.filter { $0.id != skill.id && $0.status != "mastered" }
        if let id = catalog.first(where: { $0.id == skill.id })?.foundation?.first?.id,
           let gap = candidates.first(where: { $0.id == id }) { return gap }
        if let successor = candidates.first(where: { $0.prerequisite_ids?.contains(skill.id) == true }) { return successor }
        if let i = catalog.firstIndex(where: { $0.id == skill.id }),
           let later = catalog.dropFirst(i + 1).first(where: { $0.subject_id == skill.subject_id && $0.status != "mastered" }) { return later }
        return candidates.first(where: { $0.subject_id == skill.subject_id }) ?? candidates.first
    }
    private func load() async {
        loading = true; problem = nil
        defer { loading = false }
        do {
            let reply = try await app.api.request("mobile/skills")
            guard reply.1.statusCode != 404 else {
                problem = "This server doesn’t offer the skill path in the app yet."
                return
            }
            catalog = try app.api.decode(SkillCatalog.self, reply).skills
        }
        catch is AccountExpired { app.perform { throw AccountExpired() } }
        catch { if !Task.isCancelled { problem = error.localizedDescription } }
    }
}

private struct SkillStep: View {
    let skill: Skill
    let index: Int
    let last: Bool
    var body: some View {
        HStack(spacing: 10) {
            GeometryReader { proxy in
                let h = proxy.size.height
                let x: CGFloat = index.isMultiple(of: 2) ? 24 : 45
                let y = h / 2
                Path { p in
                    if index > 0 { p.move(to: CGPoint(x: 34.5, y: 0)); p.addQuadCurve(to: CGPoint(x: x, y: y), control: CGPoint(x: x, y: y/2)) }
                    if !last { p.move(to: CGPoint(x: x, y: y)); p.addQuadCurve(to: CGPoint(x: 34.5, y: h), control: CGPoint(x: x, y: y*1.5)) }
                }.stroke(Color.cobalt.opacity(0.34), style: StrokeStyle(lineWidth: 4, lineCap: .round))
                Image(systemName: skill.appearance.symbol).font(.headline.bold()).foregroundStyle(.white)
                    .frame(width: 40, height: 40).background(skill.appearance.color.gradient, in: Circle())
                    .overlay { Circle().strokeBorder(.white.opacity(0.6), lineWidth: 2) }.position(x: x, y: y)
            }.frame(width: 66).accessibilityHidden(true)
            HStack {
                VStack(alignment: .leading, spacing: 5) {
                    Text(skill.title).font(.headline)
                    Text(gradeLabel(Int(skill.grade_equivalent))).font(.caption).foregroundStyle(Color.secondaryInk)
                    Text(skill.appearance.label).font(.caption.bold()).foregroundStyle(skill.appearance.color)
                }.fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 6)
                Image(systemName: "chevron.right").font(.caption.bold()).foregroundStyle(Color.secondaryInk)
            }.padding(14).background(.white, in: RoundedRectangle(cornerRadius: 16))
                .overlay { RoundedRectangle(cornerRadius: 16).strokeBorder(Color.rule) }.padding(.vertical, 5)
        }.accessibilityElement(children: .combine)
    }
}

private struct CheckScreen: View {
    let skill: Skill
    let next: Skill?
    let advance: () -> Void
    let completed: () async -> Void
    @EnvironmentObject var app: Journey
    @State private var check: SkillCheck?
    @State private var answers = [Int: Int]()
    @State private var result: SkillCheck.Result?
    @Environment(\.dynamicTypeSize) private var typeSize
    @State private var feedback: AnswerFeedback?
    @State private var justFinished = false
    @State private var index = 0
    @State private var practice = true
    @State private var problem: String?
    private var studyContext: StudyContext {
        var context = StudyContext(stage: .practice, skillID: skill.id, title: skill.title)
        if let result {
            context.stage = .result
            context.score = result.correctCount
            context.total = result.total
            context.material = check?.questions.enumerated().compactMap { i, q in
                guard let answer = answers[i], q.options.indices.contains(answer) else { return nil }
                return "\(q.prompt) — Learner chose: \(q.options[answer])"
            }.joined(separator: "\n")
        } else if practice, let example = check?.example {
            context.stage = .example
            context.material = [example.prompt, example.answer, example.explanation].joined(separator: "\n")
        } else if let check, check.questions.indices.contains(index) {
            context.material = check.questions[index].prompt
        }
        return context
    }

    var body: some View {
        ScrollViewReader { reader in
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                if let result {
                    SkillReward(result: result, fresh: justFinished)
                    if let misses = result.misses, !misses.isEmpty {
                        Text("What to revisit").font(.headline)
                        ForEach(misses.indices, id: \.self) { i in
                            VStack(alignment: .leading, spacing: 5) {
                                Text(misses[i].prompt)
                                Text(misses[i].answer).font(.subheadline.bold()).foregroundStyle(Color.cobalt)
                            }.fieldSurface()
                        }
                    }
                    if let next { Text(next.title).font(.headline).foregroundStyle(.secondary) }
                    NextButton(title: next == nil ? "Back to skill path" : "Next skill", action: advance)
                } else if let problem {
                    Text(problem); Button("Reload check") { Task { await load() } }
                } else if let check {
                    if practice, let example = check.example {
                        PageTitle(title: "Practice first", description: example.skill)
                        if let chain = skill.foundation, !chain.isEmpty {
                            Label("Connected foundation", systemImage: "point.3.connected.trianglepath.dotted").font(.subheadline.bold())
                            Text(chain.map(\.title).joined(separator: " → ")).font(.callout)
                        }
                        if let missed = skill.missedPrompts, !missed.isEmpty {
                            Text("What to revisit").font(.headline)
                            ForEach(missed, id: \.self) { Text($0).font(.callout) }
                        }
                        Text(example.prompt).font(.headline)
                        Text(example.answer).bold()
                        Text(example.explanation)
                        NextButton(title: "Try the skill check") { practice = false }
                    } else if check.questions.indices.contains(index) {
                        let q = check.questions[index]
                        PageTitle(title: "Check \(index + 1) of \(check.questions.count)", description: q.prompt).id("check-top")
                        if let exhibit = q.exhibit { StudyFigure(exhibit: exhibit).id(index) }
                        if q.mentalMathOnly == true { Text("Mental math only").font(.subheadline.bold()) }
                        ForEach(q.options.indices, id: \.self) { i in
                            ChoiceCard(title: q.options[i], icon: "\(i + 1).circle", selected: answers[index] == i) { answers[index] = i }.disabled(feedback != nil || app.busy)
                        }
                        if let feedback {
                            if typeSize.isAccessibilitySize { feedbackPanel(feedback) }
                        } else {
                            NextButton(title: index == check.questions.count - 1 ? "Finish check" : "Check my answer", busy: app.busy) {
                                if check.savedAnswers == nil && index < check.questions.count - 1 { index += 1 }
                                else { submit(check) }
                            }.disabled(answers[index] == nil)
                        }
                    }
                } else { MascotSpeechBubble(mood: .studying, message: "Opening your skill…") }
            }.padding(22).frame(maxWidth: .infinity, alignment: .leading)
        }.onChange(of: index) { _, _ in reader.scrollTo("check-top", anchor: .top) }
        }.safeAreaInset(edge: .bottom, spacing: 0) {
            if let feedback, !typeSize.isAccessibilitySize {
                feedbackPanel(feedback).padding(.horizontal, 16).padding(.vertical, 8)
                    .background(.regularMaterial)
            }
        }.background(Color.paper).navigationTitle(skill.title).navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItemGroup(placement: .topBarTrailing) {
                    if let check, result == nil, problem == nil, (!practice || check.example == nil),
                       check.questions.indices.contains(index),
                       QuestionToolsButton.available(subject: skill.subject_id, mentalMathOnly: check.questions[index].mentalMathOnly) {
                        QuestionToolsButton().id("\(skill.id)-\(check.day)-\(index)")
                    }
                    AskMascotButton(context: studyContext)
                }
            }
            .task { await load() }
    }

    private func feedbackPanel(_ feedback: AnswerFeedback) -> some View {
        VStack(spacing: 8) {
            AnswerReaction(feedback: feedback).id(index)
            NextButton(title: "Continue") { self.feedback = nil; index += 1 }
        }
    }
    private func load() async {
        problem = nil
        do {
            let response = try await app.api.request("mobile/skills", query: [.init(name: "id", value: skill.id), .init(name: "format", value: "2")])
            let value = try app.api.decode(SkillCheck.self, response)
            check = value; result = value.result; justFinished = false; feedback = nil
            let saved = value.savedAnswers ?? []
            answers = Dictionary(uniqueKeysWithValues: saved.enumerated().map { ($0.offset, $0.element) })
            index = min(saved.count, max(0, value.questions.count - 1)); practice = saved.isEmpty
        } catch is AccountExpired { app.perform { throw AccountExpired() } }
        catch { problem = error.localizedDescription }
    }

    private func submit(_ check: SkillCheck) {
        guard let selection = check.selection else { return }
        app.perform {
            struct Receipt: Decodable { let result: SkillCheck.Result?; let feedback: AnswerFeedback?; let alreadySaved: Bool? }
            let response = try await app.api.request("learn/check/" + skill.id + "/complete", json: [
                "day": check.day, "selection": selection, "checkpoint": check.savedAnswers != nil, "answers": (0...index).compactMap { answers[$0] }
            ])
            if response.1.statusCode == 409 { problem = "This check has expired. Reload for today’s questions."; return }
            let receipt = try app.api.decode(Receipt.self, response)
            if let reply = receipt.feedback {
                answers[index] = reply.choice ?? answers[index]
                feedback = reply
                return
            }
            justFinished = receipt.alreadySaved != true
            result = receipt.result
            await completed()
        }
    }
}
private struct SkillReward: View {
    let result: SkillCheck.Result
    let fresh: Bool
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var revealed = false
    var body: some View {
        VStack(spacing: 16) {
            ZStack {
                Circle().fill(.white.opacity(0.11)).frame(width: 120, height: 120)
                MascotView(mood: result.mastered ? .victory : .encouraging, size: 132)
            }.accessibilityHidden(true)
            Text("\(result.correctCount) of \(result.total) correct").font(.system(.largeTitle, design: .rounded, weight: .heavy))
            Text(result.mastered ? "You mastered this skill." : "I added what you missed to your skill map.")
                .multilineTextAlignment(.center)
            if let xp = result.xpAwarded, xp > 0 {
                Label(fresh && xp > 0 ? "+\(revealed || reduceMotion ? xp : 0) XP" : "\(xp) XP earned", systemImage: "sparkles")
                    .font(.title3.bold().monospacedDigit()).contentTransition(.numericText())
                    .padding(.vertical, 8).padding(.horizontal, 16).background(.white.opacity(0.16), in: Capsule())
            }
        }.foregroundStyle(.white).padding(26).frame(maxWidth: .infinity)
            .background(LinearGradient(colors: [Color(red: 0.12, green: 0.14, blue: 0.35), .cobalt],
                                       startPoint: .topLeading, endPoint: .bottomTrailing), in: RoundedRectangle(cornerRadius: 24))
            .onAppear {
                withAnimation(fresh && !reduceMotion ? .spring(duration: 0.65) : nil) { revealed = true }
            }.sensoryFeedback(.success, trigger: revealed) { _, current in current && fresh && result.mastered }
    }
}
