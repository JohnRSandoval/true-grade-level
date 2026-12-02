import SwiftUI

struct ManagedLearner: View {
    @EnvironmentObject var app: Journey
    @Environment(\.dismiss) private var dismiss
    @State private var draftID = UUID()
    @State private var name = ""
    @State private var grade = 0
    @State private var age = ""
    @State private var goal = goals[0].id
    @State private var focus: [String] = []
    @State private var consent = false
    @State private var daily = 3
    @State private var saving = false
    @State private var problem: String?
    var body: some View {
        NavigationStack {
            Form {
                Section("Learner") {
                    TextField("First name or nickname", text: $name)
                    Picker("Grade", selection: $grade) {
                        ForEach(0...18, id: \.self) { Text(gradeLabel($0)).tag($0) }
                    }
                    Picker("Age", selection: $age) {
                        Text("Select").tag(""); Text("Under 13").tag("under_13"); Text("13 or older").tag("13_plus")
                    }
                }
                Section("Learning plan") {
                    Picker("Goal", selection: $goal) { ForEach(goals) { Text($0.title).tag($0.id) } }
                    Picker("Daily bridges", selection: $daily) { ForEach([1, 3, 5], id: \.self) { Text("\($0)").tag($0) } }
                }
                Section("Focus subjects · Choose up to three") {
                    ForEach(app.subjects) { subject in
                        Toggle(subject.title, isOn: Binding(get: { focus.contains(subject.id) }, set: { on in
                            if on { if focus.count < 3 { focus.append(subject.id) } }
                            else { focus.removeAll { $0 == subject.id } }
                        })).disabled(!focus.contains(subject.id) && focus.count == 3)
                    }
                }
                Section {
                    Toggle("I’m this learner’s parent or guardian and approve creating their Outclass profile and saving learning progress.", isOn: $consent)
                    LegalLinks(base: app.api.base)
                }
                if let problem { Text(problem).foregroundStyle(.red) }
                Button(saving ? "Saving…" : "Create learner profile") {
                    saving = true
                    Task { await save() }
                }.disabled(!consent || age.isEmpty || focus.isEmpty || name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || name.count > 48)
            }.safeAreaPadding(.bottom, 20).disabled(saving).navigationTitle("Add a learner").navigationBarTitleDisplayMode(.inline)
                .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() }.disabled(saving) } }
                .interactiveDismissDisabled(saving)
        }
    }
    private func save() async {
        defer { saving = false }
        let fields = [("action", "save"), ("draftId", draftID.uuidString), ("name", name), ("grade", String(grade)),
                      ("age", age), ("goal", goal), ("dailyTarget", String(daily)), ("avatar", "mint"), ("consent", "on")]
        do {
            let url = try await app.api.postForm("guardian/manage", fields + focus.map { ("subjects", $0) })
            if url.lastPathComponent == "login" { throw AccountExpired() }
            guard url.notice == "saved" else { try app.check(url); throw ServiceError("The learner profile could not be created.") }
            try await app.refresh()
            dismiss()
        } catch is AccountExpired {
            dismiss(); app.perform { throw AccountExpired() }
        } catch { problem = error.localizedDescription }
    }
}
