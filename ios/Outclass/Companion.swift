import SwiftUI

struct StudyContext {
    enum Stage: String { case map, example, practice, result }
    var stage: Stage = .map
    var skillID: String?
    var title = "Your learning map"
    var material: String?
    var score: Int?

    func starters(_ subject: String?) -> [String] {
        let bridge = subject.map { "Explain it using \($0.capitalized)" } ?? "Connect this to something I know"
        switch stage {
        case .map: return ["Where should I start?", "How do my strengths connect?", "Give me a practice idea"]
        case .example: return [bridge, "Walk me through this example", "Give me a real-world example"]
        case .practice: return [bridge, "Give me a small hint", "Show me a similar problem"]
        case .result: return [score == 2 ? "What can I try next?" : "Why did I miss this?", bridge, "Give me a real-world example"]
        }
    }
}

struct AskMascotButton: View {
    let context: StudyContext
    @State private var open = false
    var body: some View {
        Button { open = true } label: {
            HStack(spacing: 3) {
                MascotView(mood: .welcome, size: 26, animated: false)
                Text("Ask \(Mascot.name)").font(.subheadline.bold())
            }.padding(.trailing, 10).padding(.leading, 4).padding(.vertical, 2)
                .background(Color.lilac, in: Capsule())
        }.accessibilityLabel("Ask \(Mascot.name)")
            .sheet(isPresented: $open) { MascotCompanionSheet(context: context) }
    }
}

struct MascotCompanionSheet: View {
    let context: StudyContext
    @EnvironmentObject private var app: Journey
    @Environment(\.dismiss) private var dismiss
    @FocusState private var typing: Bool
    private struct Turn: Identifiable {
        let id = UUID()
        let role: String
        let content: String
    }
    @State private var turns: [Turn] = []
    @State private var draft = ""
    @State private var task: Task<Void, Never>?
    @State private var error: String?
    private var strengths: [MapPlacement] { MapPlacement.ranked(app.mapGrades) }
    private var isResponding: Bool { task != nil }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                ScrollViewReader { proxy in
                    ScrollView {
                        VStack(alignment: .leading, spacing: 16) {
                            HStack(spacing: 10) {
                                MascotView(mood: isResponding ? .thinking : .welcome, size: 72)
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(context.title).font(.system(.title3, design: .rounded, weight: .bold))
                                    Text("AI study companion").font(.subheadline).foregroundStyle(Color.secondaryInk)
                                }
                            }
                            if turns.isEmpty {
                                ForEach(context.starters(strengths.first?.subject), id: \.self) { prompt in
                                    Button { send(prompt) } label: {
                                        HStack { Text(prompt).multilineTextAlignment(.leading); Spacer(); Image(systemName: "arrow.up.right") }
                                            .font(.subheadline.weight(.semibold)).padding(14)
                                            .background(.white, in: RoundedRectangle(cornerRadius: 16))
                                            .overlay { RoundedRectangle(cornerRadius: 16).strokeBorder(Color.rule) }
                                    }
                                }
                            }
                            ForEach(turns) { turn in
                                let own = turn.role == "user"
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(own ? "You" : Mascot.name).font(.caption.bold())
                                    Text(turn.content).textSelection(.enabled)
                                }.padding(14).foregroundStyle(own ? .white : Color.ink)
                                    .background(own ? Color.cobalt : .white, in: RoundedRectangle(cornerRadius: 17))
                                    .padding(own ? .leading : .trailing, 25)
                                    .frame(maxWidth: .infinity, alignment: own ? .trailing : .leading)
                            }
                            if isResponding { ProgressView("\(Mascot.name) is thinking…").font(.subheadline) }
                            if let error {
                                VStack(alignment: .leading, spacing: 8) {
                                    Text(error).font(.callout)
                                    Button("Try again") { respond() }
                                }
                            }
                            Color.clear.frame(height: 1).id("end")
                        }.padding(20)
                    }.scrollDismissesKeyboard(.interactively)
                        .onChange(of: turns.count) { _, _ in proxy.scrollTo("end", anchor: .bottom) }
                        .onChange(of: error) { _, _ in proxy.scrollTo("end", anchor: .bottom) }
                }
                Divider()
                HStack(alignment: .bottom, spacing: 10) {
                    TextField("Ask a study question…", text: $draft, axis: .vertical)
                        .focused($typing).lineLimit(1...4).padding(12)
                        .background(.white, in: RoundedRectangle(cornerRadius: 14))
                    Button { send(draft) } label: {
                        Image(systemName: "arrow.up.circle.fill").font(.system(size: 35))
                            .frame(width: 44, height: 44)
                    }.accessibilityLabel("Send question")
                        .disabled(isResponding || draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || draft.utf16.count > 2000)
                }.padding(.horizontal, 16).padding(.vertical, 10)
            }.background(Color.paper).navigationTitle("Ask \(Mascot.name)").navigationBarTitleDisplayMode(.inline)
                .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }.presentationDragIndicator(.visible).onDisappear { task?.cancel() }
    }

    private func send(_ text: String) {
        let prompt = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !prompt.isEmpty, prompt.utf16.count <= 2000, !isResponding else { return }
        if turns.last?.role == "user" { turns.removeLast() } // Replace an unanswered turn after a failed send.
        turns.append(Turn(role: "user", content: prompt))
        draft = ""; typing = false
        respond()
    }

    private func respond() {
        guard task == nil, turns.last?.role == "user" else { return }
        error = nil
        task = Task { @MainActor in
            defer { task = nil }
            var activity: [String: Any] = ["stage": context.stage.rawValue]
            activity["material"] = context.material.map { String($0.prefix(1400)) }
            activity["correct_count"] = context.score
            let body: [String: Any] = [
                "companion_name": Mascot.name,
                "skill_node_id": context.skillID.map { $0 as Any } ?? NSNull(), "context": activity,
                "strengths": strengths.prefix(3).map { ["subject": $0.subject, "grade": $0.grade] as [String: Any] },
                "turns": turns.suffix(13).map { ["role": $0.role, "content": $0.content] }
            ]
            do {
                let path = app.api.base.pathComponents.contains("outclass") ? "api/companion" : "api/outclass/companion"
                let response = try await app.api.request(path, json: body)
                struct Answer: Decodable { let reply: String }
                if response.1.statusCode == 404 && response.1.mimeType != "application/json" {
                    throw ServiceError("The study companion is not available on this server yet.")
                }
                let answer = try app.api.decode(Answer.self, response)
                try Task.checkCancellation()
                turns.append(Turn(role: "assistant", content: answer.reply))
            } catch is AccountExpired {
                dismiss(); app.perform { throw AccountExpired() }
            } catch { if !Task.isCancelled { self.error = error.localizedDescription } }
        }
    }
}
