import SwiftUI
import AVFoundation

struct StudyContext {
    enum Stage: String { case map, example, practice, result }
    var stage: Stage = .map
    var skillID: String?
    var title = "Your learning map"
    var material: String?
    var score: Int?
    var total: Int?

    func starters(_ subject: String?) -> [String] {
        let bridge = subject.map { "Explain it using \($0.capitalized)" } ?? "Connect this to something I know"
        switch stage {
        case .map: return ["Where should I start?", "How do my strengths connect?", "Give me a practice idea"]
        case .example: return [bridge, "Walk me through this example", "Give me a real-world example"]
        case .practice: return [bridge, "Give me a small hint", "Show me a similar problem"]
        case .result: return [score == (total ?? 2) ? "What can I try next?" : "Why did I miss this?", bridge, "Give me a real-world example"]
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
    @StateObject private var voice = CompanionVoice()
    @AppStorage("outclass.voiceReplies") private var voiceReplies = false
    @Environment(\.scenePhase) private var scene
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
                HStack(spacing: 10) {
                    MascotView(mood: voice.listening ? .listening : voice.speaking ? .explaining : isResponding ? .thinking : .welcome, size: 62)
                    VStack(alignment: .leading, spacing: 4) {
                        Text(context.title).font(.system(.title3, design: .rounded, weight: .bold))
                        Text("AI study companion").font(.subheadline).foregroundStyle(Color.secondaryInk)
                    }
                }.frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 20)
                ScrollViewReader { proxy in
                    ScrollView {
                        VStack(alignment: .leading, spacing: 16) {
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
                            if isResponding { TypingBubble() }
                            if let error {
                                VStack(alignment: .leading, spacing: 8) {
                                    Text(error).font(.callout)
                                    Button("Try again") { respond() }.font(.subheadline.bold())
                                }.padding(14).background(Color.lilac, in: RoundedRectangle(cornerRadius: 17))
                            }
                            Color.clear.frame(height: 1).id("end")
                        }.padding(20)
                    }.scrollDismissesKeyboard(.interactively)
                        .onChange(of: turns.count) { _, _ in proxy.scrollTo("end", anchor: .bottom) }
                        .onChange(of: error) { _, _ in proxy.scrollTo("end", anchor: .bottom) }
                }
                Divider()
                if let notice = voice.notice {
                    Text(notice).font(.footnote).foregroundStyle(Color.secondaryInk)
                        .frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 16).padding(.top, 6)
                }
                HStack(alignment: .bottom, spacing: 4) {
                    TextField("Ask a study question…", text: Binding(get: { draft }, set: { value in
                        voice.stop()
                        draft = value
                    }), axis: .vertical)
                        .focused($typing).lineLimit(1...4).padding(12)
                        .background(.white, in: RoundedRectangle(cornerRadius: 14))
                    Button {
                        if voice.listening || voice.requesting {
                            voice.stop()
                        } else {
                            let prefix = draft.trimmingCharacters(in: .whitespacesAndNewlines)
                            Task { await voice.start { words in
                                draft = [prefix, words].filter { !$0.isEmpty }.joined(separator: " ")
                            } }
                        }
                    } label: {
                        Image(systemName: voice.listening || voice.requesting ? "stop.circle.fill" : "mic.fill")
                            .foregroundStyle(voice.listening ? Color.green : Color.cobalt).frame(width: 44, height: 44)
                    }.accessibilityLabel(voice.listening || voice.requesting ? "Stop dictation" : "Dictate question")
                        .disabled(isResponding)
                    Button { send(draft) } label: {
                        Image(systemName: "arrow.up.circle.fill").font(.system(size: 35))
                            .frame(width: 44, height: 44)
                    }.accessibilityLabel("Send question")
                        .disabled(isResponding || draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || draft.utf16.count > 2000)
                }.padding(.horizontal, 16).padding(.vertical, 10)
            }.background(Color.paper).navigationTitle("Ask \(Mascot.name)").navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .topBarLeading) {
                        Button {
                            if voice.speaking { voice.stop() } else { voiceReplies.toggle() }
                        } label: {
                            Image(systemName: voice.speaking ? "stop.circle.fill" : voiceReplies ? "speaker.wave.2.fill" : "speaker.slash")
                        }.accessibilityLabel(voice.speaking ? "Stop voice reply" : "Voice replies")
                            .accessibilityValue(voiceReplies ? "On" : "Off")
                    }
                    ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } }
                }
        }.presentationDragIndicator(.visible).onDisappear { task?.cancel(); voice.stop() }
            .onChange(of: scene) { _, phase in if phase == .background { voice.stop() } }
            .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification)) { event in
                if event.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt == AVAudioSession.InterruptionType.began.rawValue {
                    voice.stop()
                }
            }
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
        voice.stop()
        voice.notice = nil
        task = Task { @MainActor in
            defer { task = nil }
            var activity: [String: Any] = ["stage": context.stage.rawValue]
            activity["material"] = context.material.map { String($0.prefix(1400)) }
            activity["correct_count"] = context.score
            activity["total_count"] = context.total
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
                if voiceReplies && scene == .active && draft.isEmpty { voice.speak(answer.reply) }
            } catch is AccountExpired {
                dismiss(); app.perform { throw AccountExpired() }
            } catch { if !Task.isCancelled { self.error = error.localizedDescription } }
        }
    }
}


private struct TypingBubble: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var body: some View {
        HStack(spacing: 6) {
            MascotView(mood: .thinking, size: 24)
            TimelineView(.animation(minimumInterval: 1 / 24.0, paused: reduceMotion)) { time in
                HStack(spacing: 4) {
                    ForEach(0..<3) { index in
                        let beat = reduceMotion ? 0.6 : (1 + sin(time.date.timeIntervalSinceReferenceDate * 5 - Double(index))) / 2
                        Circle().fill(Color.cobalt.opacity(0.4 + 0.5 * beat))
                            .frame(width: 6, height: 6).offset(y: -3 * beat)
                    }
                }
            }
        }.padding(.horizontal, 12).padding(.vertical, 8)
            .background(Color.lilac, in: RoundedRectangle(cornerRadius: 17))
            .accessibilityElement(children: .ignore).accessibilityLabel("\(Mascot.name) is replying")
    }
}
