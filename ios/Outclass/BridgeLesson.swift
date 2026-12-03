import SwiftUI
import Charts

private struct BridgeRun: Decodable {
    struct Activity: Decodable { let number, total: Int; let title: String }
    struct Choice: Decodable { let prompt: String; let options, hints: [String]; let mentalMathOnly: Bool?; let exhibit: StudyExhibit? }
    struct Pair: Decodable, Identifiable { let id: Int; let cue, observation: String; let value: Double? }
    struct Widget: Decodable {
        struct Control: Decodable { let label: String; let min, max, step, initial: Double }
        struct Pigment: Decodable { let label, hex: String }
        let title, instructions: String
        let visualType, model: String?
        let slider: Control?
        let fixed, target: Double?
        let pigments: [Pigment]?
    }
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
    let activity: Activity?
    let feedback: AnswerFeedback?
}

struct BridgeLesson: View {
    let bridge: DailyPlan.Bridge
    @EnvironmentObject private var app: Journey
    @Environment(\.dismiss) private var dismiss
    @State private var run: BridgeRun?
    @State private var busy = false
    @State private var message: String?
    @State private var reaction: AnswerFeedback?
    @State private var failure: String?

    var body: some View {
        ScrollViewReader { reader in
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
                        Text(bridge.title).font(.system(.title, design: .rounded, weight: .bold)).id("bridge-top")
                        Label("Builds on \(bridge.strength)", systemImage: "link").font(.subheadline).foregroundStyle(Color.secondaryInk)
                        let number = run.activity?.number ?? run.stage, total = run.activity?.total ?? 4
                        Text("Step \(number) of \(total)").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                        ProgressView(value: Double(number - 1), total: Double(total)).accessibilityLabel("Step \(number) of \(total)")
                        if let reaction { AnswerReaction(feedback: reaction).id(run.version) }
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
        }.onChange(of: run?.version) { _, _ in reader.scrollTo("bridge-top", anchor: .top) }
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
        struct Reply: Decodable { let view: BridgeRun; let feedback: AnswerFeedback? }
        do {
            let response = try await app.api.request("learn/\(bridge.id)/attempt", json: action)
            let stale = response.1.statusCode == 409
            let receipt = stale ? try JSONDecoder().decode(Reply.self, from: response.0) : try app.api.decode(Reply.self, response)
            run = receipt.view
            reaction = !stale && action["action"] as? String == "submit" ? receipt.feedback ?? receipt.view.feedback : nil
            message = stale ? "This lesson changed. Continue from the current step." : nil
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
    @State private var exploredValue: Double?
    @State private var visited = Set<Int>()
    @State private var matches: [Int: Int] = [:]
    @State private var draft = ""
    @State private var grading = false
    @State private var studioMessage: String?
    @State private var studioReceipt: String?

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            if let question = run.step.choice {
                Text(run.activity?.title ?? (run.stage == 1 ? "Start with your strength" : "Transfer check \(run.stage - 2) of 2")).font(.subheadline.bold()).foregroundStyle(Color.cobalt)
                Text(question.prompt).font(.title3.bold())
                if let exhibit = question.exhibit { StudyFigure(exhibit: exhibit) }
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
                if let slider = widget.slider, slider.max > slider.min, slider.step > 0 {
                    let value = exploredValue ?? slider.initial
                    BridgeSimulation(widget: widget, pairs: pairs, value: value)
                    Text("\(slider.label) · \(value.formatted())").font(.subheadline.bold())
                    Slider(value: Binding(get: { value }, set: { new in
                        exploredValue = new
                        if let pair = pairs.first(where: { abs(($0.value ?? .infinity) - new) < 0.0001 }) {
                            checkpoint = pair.id; visited.insert(pair.id)
                        }
                    }), in: slider.min...slider.max, step: slider.step).accessibilityLabel(slider.label)
                }
                Text("Explore each checkpoint, then match it to an observation.").font(.subheadline)
                ForEach(pairs) { pair in
                    DisclosureGroup(isExpanded: Binding(get: { checkpoint == pair.id }, set: { open in
                        checkpoint = open ? pair.id : nil
                        if open { visited.insert(pair.id); exploredValue = pair.value }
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

private struct BridgeSimulation: View {
    let widget: BridgeRun.Widget
    let pairs: [BridgeRun.Pair]
    let value: Double
    private var fixed: Double { widget.fixed ?? 1 }
    private var coordinate: Bool { widget.visualType == "coordinate_plot" }
    private var wave: Bool { widget.model == "wave" }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            if widget.visualType == "pigment_mixer", let pigments = widget.pigments, pigments.count == 2 {
                let share = min(1, max(0, value / 100))
                RoundedRectangle(cornerRadius: 12)
                    .fill(mixture(pigments[0].hex, pigments[1].hex, share)).frame(height: 76)
                Text("\(Int((1 - share) * 100))% \(pigments[0].label) · \(Int(share * 100))% \(pigments[1].label)")
            } else if coordinate || wave {
                if widget.model == "area" {
                    Chart {
                        RectangleMark(xStart: .value("Left", 0), xEnd: .value("Width", value), yStart: .value("Base", 0), yEnd: .value("Height", fixed))
                            .foregroundStyle(Color.cobalt.opacity(0.4))
                    }.chartXScale(domain: 0...max(1, widget.slider?.max ?? 6)).chartYScale(domain: 0...max(1, fixed+1)).frame(height: 120)
                    Text("Area · \((value * fixed).formatted()) square units")
                } else {
                    Chart {
                        ForEach(0...100, id: \.self) { i in
                            let x = wave ? Double(i) / 100 : Double(i) * 0.12 - 6
                            LineMark(x: .value("x", x), y: .value("y", height(x, value)), series: .value("Curve", "Current"))
                                .foregroundStyle(Color.cobalt)
                            if coordinate, let target = widget.target {
                                LineMark(x: .value("x", x), y: .value("y", height(x, target)), series: .value("Curve", "Target"))
                                    .lineStyle(StrokeStyle(lineWidth: 1.5, dash: [4, 3])).foregroundStyle(Color.teal)
                            }
                        }
                    }.chartYScale(domain: wave ? (-fixed-1)...(fixed+1) : -5...5).chartPlotStyle { $0.clipped() }.frame(height: 135)
                    if wave { Text("\(value.formatted()) cycles in one second") }
                    else if let target = widget.target { Text("Dashed target · \(widget.slider?.label ?? "Value") \(target.formatted())") }
                }
            } else if widget.model == "force" {
                Label("Acceleration · \((value / fixed).formatted()) m/s²", systemImage: "arrow.right.circle.fill")
                ProgressView(value: value, total: max(value, widget.slider?.max ?? 1))
                Text("\(value.formatted()) N acting on \(fixed.formatted()) kg")
            } else if widget.model == "throughput" {
                Chart {
                    BarMark(x: .value("Work", "Arriving"), y: .value("Per second", value)).foregroundStyle(Color.cobalt)
                    BarMark(x: .value("Work", "Completed"), y: .value("Per second", min(value, fixed))).foregroundStyle(Color.teal)
                    BarMark(x: .value("Work", "Queued"), y: .value("Per second", max(0, value - fixed))).foregroundStyle(Color.orange)
                }.chartYScale(domain: 0...max(fixed, widget.slider?.max ?? fixed)).frame(height: 105)
                Text("Capacity · \(fixed.formatted()) per second")
            } else if let pair = pairs.min(by: { abs(($0.value ?? 0) - value) < abs(($1.value ?? 0) - value) }) {
                Label(pair.cue, systemImage: "rectangle.stack").font(.headline)
                Text(pair.observation)
            }
        }.font(.subheadline).padding(14).frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.lilac.opacity(0.65), in: RoundedRectangle(cornerRadius: 16))
    }

    private func height(_ x: Double, _ parameter: Double) -> Double {
        if wave { return sin(x * parameter * 2 * .pi) * fixed }
        if widget.model == "vertex" { return 0.22 * pow(x - parameter, 2) + fixed }
        return x * parameter + fixed
    }
    private func mixture(_ first: String, _ second: String, _ share: Double) -> Color {
        let a = Int(first.dropFirst(), radix: 16) ?? 0, b = Int(second.dropFirst(), radix: 16) ?? 0
        func channel(_ shift: Int) -> Double {
            let x = Double((a >> shift) & 255) / 255, y = Double((b >> shift) & 255) / 255
            return max(0, pow(x + 0.0001, 1 - share) * pow(y + 0.0001, share) - 0.0001)
        }
        return Color(red: channel(16), green: channel(8), blue: channel(0))
    }
}
