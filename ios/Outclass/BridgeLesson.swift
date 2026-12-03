import SwiftUI

private struct BridgeRun: Decodable {
    struct Feedback: Decodable { let message: String }
    struct Choice: Decodable { let prompt: String; let options, hints: [String]; let mentalMathOnly: Bool? }
    struct Pair: Decodable, Identifiable { let id: Int; let cue, observation: String }
    struct Widget: Decodable { let title, instructions: String }
    struct Exercise: Decodable {
        struct Domain: Decodable { let scenario, resultName: String; let variables, hints: [String] }
        struct Example: Decodable {
            let input, expected: Scalar
            let inputs: [String: Scalar]?
        }
        struct Scalar: Decodable {
            let text: String
            init(from decoder: Decoder) throws {
                let value = try decoder.singleValueContainer()
                if let string = try? value.decode(String.self) { text = string }
                else if let number = try? value.decode(Double.self) { text = number.formatted(.number.locale(Locale(identifier: "en_US_POSIX")).grouping(.never)) }
                else { text = try String(value.decode(Bool.self)) }
            }
        }
        let instructions, sourceCode: String
        let domain: Domain?
        let cases: [Example]
    }
    struct Criterion: Decodable { let criterion, guidance: String }
    struct Step: Decodable {
        let kind: String
        let choice: Choice?
        let widget: Widget?
        let pairs: [Pair]?
        let exercise: Exercise?
        let title, concept, prompt, sample, strengthHint: String?
        let rubric: [Criterion]?
        let mastered: Bool?
        let transferResults: [Bool]?
    }
    let runId: String
    let version, stage, xp: Int
    let step: Step
    let feedback: Feedback?
}

struct BridgeLesson: View {
    let bridge: DailyPlan.Bridge
    @EnvironmentObject private var app: Journey
    @Environment(\.dismiss) private var dismiss
    @State private var run: BridgeRun?
    @State private var busy = false
    @State private var message: String?
    @State private var failure: String?

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                if let run {
                    if run.step.kind == "complete" {
                        MascotSpeechBubble(mood: run.step.mastered == true ? .victory : .encouraging,
                                          message: run.step.mastered == true ? "You mastered \(bridge.title)!" : "You’ve practiced a new connection.")
                        Text("Bridge complete").font(.largeTitle.bold())
                        Text("\(run.step.transferResults?.filter { $0 }.count ?? 0) of 2 transfer checks passed.")
                        Label("\(run.xp) total XP", systemImage: "bolt.fill").font(.headline)
                        NextButton(title: "Back to Learn") { dismiss() }
                        if run.step.mastered == false {
                            Button("Practice again") { Task { await send(["action": "start", "restart": true]) } }
                        }
                    } else {
                        Text(bridge.title).font(.system(.title, design: .rounded, weight: .bold))
                        Label("Builds on \(bridge.strength)", systemImage: "link").font(.subheadline).foregroundStyle(Color.secondaryInk)
                        ProgressView(value: Double(run.stage - 1), total: 4).accessibilityLabel("Step \(run.stage) of 4")
                        if let message { Text(message).font(.callout).fieldSurface() }
                        BridgeActivity(run: run, busy: busy) { submission in
                            await send(["action": "submit", "runId": run.runId, "version": run.version, "submission": submission])
                        }.id("\(run.runId)-\(run.version)")
                    }
                } else if failure == nil {
                    MascotSpeechBubble(mood: .studying, message: "Opening your bridge…")
                }
                if let failure {
                    Text(failure).foregroundStyle(Color.secondaryInk)
                    Button("Reload lesson") { Task { await send(["action": "start"]) } }
                }
            }.frame(maxWidth: .infinity, alignment: .leading).padding(20)
        }.background(Color.paper).navigationTitle("Bridge lesson").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .topBarTrailing) {
                AskMascotButton(context: StudyContext(stage: .practice, skillID: bridge.targetId, title: bridge.title, material: run?.step.concept))
            } }
            .task { if run == nil { await send(["action": "start"]) } }
    }

    @MainActor private func send(_ action: [String: Any]) async {
        guard !busy else { return }
        busy = true; failure = nil
        defer { busy = false }
        struct Reply: Decodable { let view: BridgeRun; let feedback: BridgeRun.Feedback? }
        do {
            let response = try await app.api.request("learn/\(bridge.id)/attempt", json: action)
            let stale = response.1.statusCode == 409
            let receipt = stale ? try JSONDecoder().decode(Reply.self, from: response.0) : try app.api.decode(Reply.self, response)
            run = receipt.view
            message = stale ? "This lesson changed. Continue from the current step." : receipt.feedback?.message ?? receipt.view.feedback?.message
            if receipt.view.stage == 5 { try await app.refresh() }
        } catch is AccountExpired { app.perform { throw AccountExpired() } }
        catch { if !Task.isCancelled { failure = error.localizedDescription } }
    }
}

private struct BridgeActivity: View {
    let run: BridgeRun
    let busy: Bool
    let submit: ([String: Any]) async -> Void
    @EnvironmentObject private var app: Journey
    @State private var choice: Int?
    @State private var checkpoint: Int?
    @State private var visited = Set<Int>()
    @State private var matches: [Int: Int] = [:]
    @State private var draft = ""
    @State private var grading = false
    @State private var studioMessage: String?
    @State private var studioReceipt: String?

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            if let question = run.step.choice {
                Text(run.stage == 1 ? "Start with your strength" : "Transfer check \(run.stage - 2) of 2").font(.subheadline.bold()).foregroundStyle(Color.cobalt)
                Text(question.prompt).font(.title3.bold())
                if question.mentalMathOnly == true { Label("Mental math only", systemImage: "brain").font(.caption) }
                ForEach(question.options.indices, id: \.self) { i in
                    ChoiceCard(title: question.options[i], icon: "\(i + 1).circle", selected: choice == i) { choice = i }
                }
                if !question.hints.isEmpty { DisclosureGroup("Show hint") { MascotSpeechBubble(mood: .studying, message: question.hints.joined(separator: "\n")) } }
                NextButton(title: "Check my answer", busy: busy) {
                    if let choice { Task { await submit(["kind": "choice", "index": choice]) } }
                }.disabled(choice == nil)
            } else if let pairs = run.step.pairs, let widget = run.step.widget {
                Text(widget.title).font(.title3.bold())
                if let concept = run.step.concept { Text(concept) }
                Text("Explore each checkpoint, then match it to an observation.").font(.subheadline)
                ForEach(pairs) { pair in
                    DisclosureGroup(isExpanded: Binding(get: { checkpoint == pair.id }, set: { open in
                        checkpoint = open ? pair.id : nil
                        if open { visited.insert(pair.id) }
                    })) {
                        Text(pair.observation).font(.subheadline).padding(.vertical, 5)
                    } label: { Label(pair.cue, systemImage: visited.contains(pair.id) ? "checkmark.circle.fill" : "circle") }
                }
                if visited.count == pairs.count {
                    Text("Match the observations").font(.headline)
                    ForEach(pairs) { pair in
                        VStack(alignment: .leading) {
                            Text(pair.cue).font(.subheadline.bold())
                            Picker(pair.cue, selection: Binding(get: { matches[pair.id] ?? -1 }, set: { matches[pair.id] = $0 })) {
                                Text("Choose an observation").tag(-1)
                                ForEach(Array(pairs.dropFirst()) + pairs.prefix(1)) { Text($0.observation).tag($0.id) }
                            }.pickerStyle(.menu)
                        }
                    }
                }
                NextButton(title: "Check matches", busy: busy) {
                    Task { await submit(["kind": "visual", "mapping": pairs.compactMap { matches[$0.id] }, "visited": visited.sorted()]) }
                }.disabled(matches.count != pairs.count)
            } else if let exercise = run.step.exercise {
                Text(run.step.title ?? "Code practice").font(.title3.bold())
                if let concept = run.step.concept { Text(concept) }
                if let domain = exercise.domain { Text(domain.scenario) }
                Text(exercise.instructions)
                ForEach(exercise.cases.indices, id: \.self) { i in
                    let row = exercise.cases[i]
                    let inputs = row.inputs?.sorted { $0.key < $1.key }.map { "\($0.key) = \($0.value.text)" }.joined(separator: ", ")
                    Text("\(inputs ?? row.input.text) → \(row.expected.text)").font(.footnote.monospaced())
                }
                if !exercise.sourceCode.isEmpty { Text(exercise.sourceCode).font(.footnote.monospaced()) }
                TextField("Enter your expression", text: $draft, axis: .vertical).autocorrectionDisabled().textInputAutocapitalization(.never).fieldSurface()
                if let hints = exercise.domain?.hints { DisclosureGroup("Show hint") { MascotSpeechBubble(mood: .studying, message: hints.joined(separator: "\n")) } }
                NextButton(title: "Run checks", busy: busy) {
                    Task { await submit(["kind": "sandbox", "evidence": ["mode": "fill", "expression": draft]]) }
                }.disabled(draft.isEmpty || draft.count > 240)
            } else if run.step.kind == "studio_critique" {
                Text(run.step.prompt ?? "Studio critique").font(.title3.bold())
                if let sample = run.step.sample { Text(sample).fieldSurface() }
                if let hint = run.step.strengthHint { DisclosureGroup("Show strength hint") { MascotSpeechBubble(mood: .studying, message: hint) } }
                if let rubric = run.step.rubric {
                    DisclosureGroup("Scoring criteria") {
                        ForEach(rubric.indices, id: \.self) { i in Text("\(rubric[i].criterion) · \(rubric[i].guidance)") }
                    }
                }
                TextField("Your response", text: $draft, axis: .vertical).lineLimit(3...8).fieldSurface()
                    .onChange(of: draft) { _, _ in studioReceipt = nil; studioMessage = nil }
                if let studioMessage { Text(studioMessage).font(.callout) }
                NextButton(title: studioReceipt == nil ? "Check my response" : "Continue", busy: grading || busy) {
                    Task {
                        if let studioReceipt { await submit(["kind": "studio", "receiptId": studioReceipt]) }
                        else { await grade() }
                    }
                }.disabled(!(8...1600).contains(draft.trimmingCharacters(in: .whitespacesAndNewlines).count))
            }
        }.disabled(busy || grading)
    }

    @MainActor private func grade() async {
        guard !grading else { return }
        grading = true
        defer { grading = false }
        struct Grade: Decodable { let passed: Bool; let receiptId: String?; let oneFix: String }
        do {
            let path = app.api.base.pathComponents.contains("outclass") ? "api/grade-response" : "api/outclass/grade-response"
            let data = try await app.api.request(path, json: ["lesson_id": run.runId, "stage": run.stage, "response": draft])
            let grade = try app.api.decode(Grade.self, data)
            studioReceipt = grade.passed ? grade.receiptId : nil
            studioMessage = grade.passed ? "Your response passed the rubric." : grade.oneFix
        } catch is AccountExpired { app.perform { throw AccountExpired() } }
        catch { studioMessage = error.localizedDescription }
    }
}
