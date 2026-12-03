import SwiftUI

struct RetentionCheck: View {
    let review: DailyPlan.Review
    @EnvironmentObject private var app: Journey
    @Environment(\.dismiss) private var dismiss
    private struct Question: Decodable { let item, scheduled, selection, prompt: String; let options: [String] }
    @State private var question: Question?
    @State private var choice: Int?
    @State private var finished = false
    @State private var unavailable = false
    @State private var problem: String?

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text(review.title).font(.title2.bold())
                if finished || unavailable {
                    Text(finished ? "Review saved." : "This review is no longer due.").font(.headline)
                    NextButton(title: "Back to Learn") { dismiss() }
                } else if let question {
                    Text(question.prompt).font(.headline)
                    ForEach(question.options.indices, id: \.self) { i in
                        ChoiceCard(title: question.options[i], icon: "\(i + 1).circle", selected: choice == i) { choice = i }
                    }
                    NextButton(title: "Check my answer", busy: app.busy) {
                        guard let choice else { return }
                        app.perform {
                            let url = try await app.api.postForm("review/\(review.id)/complete", [("answer", String(choice)), ("item", question.item),
                                ("scheduled", question.scheduled), ("selection", question.selection)])
                            if url.lastPathComponent == "login" { throw AccountExpired() }
                            if url.notice == "review-unavailable" { unavailable = true }
                            else {
                                try app.check(url)
                                guard url.lastPathComponent == "dashboard", URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.contains(where: { $0.name == "progress" }) == true
                                else { throw ServiceError("Couldn’t confirm the review. Please retry.") }
                                finished = true
                            }
                            try await app.refresh()
                        }
                    }.disabled(choice == nil)
                } else if let problem {
                    Text(problem); Button("Try again") { Task { await load() } }
                } else { ProgressView("Loading review…") }
            }.frame(maxWidth: .infinity, alignment: .leading).padding(20)
        }.background(Color.paper).navigationTitle("2-min retention check").navigationBarTitleDisplayMode(.inline)
            .task { if question == nil { await load() } }
    }

    private func load() async {
        problem = nil
        do {
            let reply = try await app.api.request("mobile/review", query: [.init(name: "id", value: review.id)])
            if reply.1.statusCode == 410 { unavailable = true; try await app.refresh(); return }
            question = try app.api.decode(Question.self, reply)
        } catch is AccountExpired { app.perform { throw AccountExpired() } }
        catch { if !Task.isCancelled { problem = error.localizedDescription } }
    }
}
