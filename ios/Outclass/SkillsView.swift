import SwiftUI

private struct Skill: Decodable, Identifiable, Hashable {
    let id, title, subject_id, status: String
    let grade_equivalent: Double
}
private struct SkillCatalog: Decodable { let skills: [Skill] }
private struct SkillCheck: Decodable {
    struct Question: Decodable { let prompt: String; let options: [String]; let mentalMathOnly: Bool? }
    struct Example: Decodable { let skill, prompt, answer, explanation: String }
    struct Result: Decodable { let correctCount: Int }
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
    var body: some View {
        NavigationStack {
            List {
                Picker("Subject", selection: $subject) {
                    ForEach(app.subjects) { Text($0.title).tag($0.id) }
                }
                if loading { ProgressView("Loading skills…") }
                else if let problem {
                    Text(problem); Button("Try again") { Task { await load() } }
                } else {
                    ForEach(catalog.filter { $0.subject_id == subject }) { skill in
                        NavigationLink(value: skill) {
                            VStack(alignment: .leading, spacing: 4) {
                                Text(skill.title).font(.headline)
                                Text(gradeLabel(Int(skill.grade_equivalent)) + " · " + skill.status.replacingOccurrences(of: "_", with: " ").capitalized)
                                    .font(.subheadline).foregroundStyle(.secondary)
                            }.padding(.vertical, 4)
                        }
                    }
                }
            }.navigationTitle("Skill map").navigationDestination(for: Skill.self) { skill in CheckScreen(skill: skill) }
                .task { await load() }.refreshable { await load() }
        }
    }
    private func load() async {
        loading = true; problem = nil
        defer { loading = false }
        do { catalog = try app.api.decode(SkillCatalog.self, await app.api.request("mobile/skills")).skills }
        catch is AccountExpired { app.perform { throw AccountExpired() } }
        catch { problem = error.localizedDescription }
    }
}

private struct CheckScreen: View {
    let skill: Skill
    @EnvironmentObject var app: Journey
    @State private var check: SkillCheck?
    @State private var answers = [Int: Int]()
    @State private var count: Int?
    @State private var index = 0
    @State private var practice = true
    @State private var problem: String?
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                if let count {
                    PageTitle(title: "\(count) of 2 correct", description: "Your skill check has been saved to your Outclass map.")
                } else if let problem {
                    Text(problem); Button("Reload check") { Task { await load() } }
                } else if let check {
                    if practice, let example = check.example {
                        PageTitle(title: "Practice first", description: example.skill)
                        Text(example.prompt).font(.headline)
                        Text(example.answer).bold()
                        Text(example.explanation)
                        NextButton(title: "Try the skill check") { practice = false }
                    } else if check.questions.indices.contains(index) {
                        let q = check.questions[index]
                        PageTitle(title: "Check \(index + 1) of \(check.questions.count)", description: q.prompt)
                        if q.mentalMathOnly == true { Text("Mental math only").font(.subheadline.bold()) }
                        ForEach(q.options.indices, id: \.self) { i in
                            ChoiceCard(title: q.options[i], icon: "\(i + 1).circle", selected: answers[index] == i) { answers[index] = i }
                        }
                        NextButton(title: index == check.questions.count - 1 ? "Check answers" : "Continue", busy: app.busy) {
                            if index < check.questions.count - 1 { index += 1 }
                            else { submit(check) }
                        }.disabled(answers[index] == nil)
                    }
                } else { ProgressView("Opening skill…") }
            }.padding(22).frame(maxWidth: .infinity, alignment: .leading)
        }.background(Color.paper).navigationTitle(skill.title).navigationBarTitleDisplayMode(.inline).task { await load() }
    }

    private func load() async {
        problem = nil
        do {
            let response = try await app.api.request("mobile/skills", query: [.init(name: "id", value: skill.id)])
            let value = try app.api.decode(SkillCheck.self, response)
            check = value; count = value.result?.correctCount; answers = [:]; index = 0; practice = true
        } catch is AccountExpired { app.perform { throw AccountExpired() } }
        catch { problem = error.localizedDescription }
    }

    private func submit(_ check: SkillCheck) {
        guard let selection = check.selection else { return }
        app.perform {
            struct Receipt: Decodable { let result: SkillCheck.Result }
            let response = try await app.api.request("learn/check/" + skill.id + "/complete", json: [
                "day": check.day, "selection": selection, "answers": check.questions.indices.compactMap { answers[$0] }
            ])
            if response.1.statusCode == 409 { problem = "This check has expired. Reload for today’s questions."; return }
            count = try app.api.decode(Receipt.self, response).result.correctCount
        }
    }
}
