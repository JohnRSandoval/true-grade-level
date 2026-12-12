import SwiftUI

struct MasteryRadar: View {
    let grades: [String: Double?]
    let subjects: [Option]
    var compact = false
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    private let sky = Color(red: 0.10, green: 0.12, blue: 0.27)
    private let star = Color(red: 0.55, green: 0.94, blue: 0.85)

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            HStack {
                Label("Mastery constellation", systemImage: "sparkles").font(.headline)
                if compact {
                    Spacer()
                    Image(systemName: "chevron.right").font(.caption.bold()).foregroundStyle(star)
                }
            }
            Canvas { context, size in
                let center = CGPoint(x: size.width / 2, y: size.height / 2)
                let radius = min(size.width * 0.30, size.height * 0.34)
                let count = subjects.count
                guard count >= 3 else { return }
                func point(_ index: Int, _ distance: CGFloat) -> CGPoint {
                    let angle = CGFloat(index) * 2 * CGFloat.pi / CGFloat(count) - CGFloat.pi / 2
                    return CGPoint(x: center.x + cos(angle) * distance, y: center.y + sin(angle) * distance)
                }
                func polygon(_ points: [CGPoint]) -> Path {
                    var path = Path()
                    path.addLines(points)
                    path.closeSubpath()
                    return path
                }
                for grade in [5, 8, 12, 18] {
                    let ring = subjects.indices.map { point($0, radius * CGFloat(grade) / 18) }
                    context.stroke(polygon(ring), with: .color(.white.opacity(0.22)), lineWidth: 1)
                }
                let levels = subjects.map { grades[$0.id] ?? nil }
                let points = levels.enumerated().map { index, grade in
                    point(index, radius * (grade.map { max(0.06, min(1, $0 / 18)) } ?? 0))
                }
                for (index, subject) in subjects.enumerated() {
                    var spoke = Path()
                    spoke.move(to: center); spoke.addLine(to: point(index, radius))
                    context.stroke(spoke, with: .color(.white.opacity(0.2)), lineWidth: 1)
                    let label = Text(subject.title).font(.caption2.weight(.semibold)).foregroundColor(.white)
                    context.draw(label, at: point(index, radius + 20))
                }
                context.fill(polygon(points), with: .color(star.opacity(0.22)))
                context.drawLayer { glow in
                    glow.addFilter(.shadow(color: star.opacity(0.7), radius: 4))
                    glow.stroke(polygon(points), with: .color(star), lineWidth: 2)
                }
                for (index, p) in points.enumerated() where levels[index] != nil {
                    context.fill(Path(ellipseIn: CGRect(x: p.x-3.5, y: p.y-3.5, width: 7, height: 7)), with: .color(star))
                }
            }.frame(height: compact ? 154 : 216).overlay {
                if !grades.values.contains(where: { $0 != nil }) {
                    Image(systemName: "sparkle").foregroundStyle(star)
                        .symbolEffect(.pulse, options: .repeating, isActive: !reduceMotion)
                }
            }.accessibilityHidden(true)
            if !grades.values.contains(where: { $0 != nil }) {
                Text("Subject placements appear after an assessment.").font(.footnote)
            }
        }.padding(18).foregroundStyle(.white)
            .background(LinearGradient(colors: [sky, Color(red: 0.19, green: 0.20, blue: 0.43)], startPoint: .topLeading, endPoint: .bottomTrailing),
                        in: RoundedRectangle(cornerRadius: 22))
            .accessibilityElement(children: .ignore).accessibilityLabel("Mastery constellation")
            .accessibilityValue(subjects.map { subject in
                let level = (grades[subject.id] ?? nil).map { gradeLabel(Int($0)) } ?? "Unmapped"
                return "\(subject.title), \(level)"
            }.joined(separator: ". "))
    }
}

enum PINEntry { case new, confirmation }

struct PINField: View {
    let title: String
    @Binding var digits: String
    let entry: PINEntry
    var focus: FocusState<PINEntry?>.Binding
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.headline)
            ZStack {
                HStack(spacing: 10) {
                    ForEach(0..<4) { i in
                        RoundedRectangle(cornerRadius: 12).fill(.white)
                            .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(focus.wrappedValue == entry && i == min(digits.count, 3) ? Color.cobalt : .rule) }
                            .overlay { if i < digits.count { Circle().fill(Color.ink).frame(width: 11, height: 11) } }
                    }
                }.accessibilityHidden(true)
                SecureField("", text: Binding(get: { digits }, set: { value in
                    digits = String(value.filter { $0.isASCII && $0.isNumber }.prefix(4))
                })).keyboardType(.numberPad).textContentType(.none).focused(focus, equals: entry)
                    .foregroundStyle(.clear).tint(.clear).labelsHidden()
                    .accessibilityLabel(title).accessibilityValue("\(digits.count) of 4 digits entered")
            }.frame(height: 54).contentShape(Rectangle()).onTapGesture { focus.wrappedValue = entry }
        }
    }
}

struct HistoryRows: View {
    let records: [History.Record]
    var body: some View {
        if records.isEmpty {
            Text("Completed assessments will appear here.").foregroundStyle(.secondary)
        }
        ForEach(records) { record in
            DisclosureGroup {
                GradeList(grades: record.grades)
                if let accuracy = record.accuracy {
                    Text("\(accuracy.correct) of \(accuracy.answered) answered correctly").font(.footnote)
                }
            } label: {
                VStack(alignment: .leading) {
                    Text("Skill map · ~\(record.durationMinutes) min estimate").font(.headline)
                    Text(record.completedAt.prefix(10)).font(.subheadline).foregroundStyle(.secondary)
                }
            }
        }
    }
}

struct ChildInsights: View {
    let child: Bootstrap.Child
    @EnvironmentObject private var app: Journey
    @Environment(\.dismiss) private var dismiss
    @State private var grades: [String: Double?]?
    @State private var history: History?
    @State private var problem: String?
    @State private var loading = false
    struct MapResponse: Decodable { let grades: [String: Double?] }

    var body: some View {
        NavigationStack {
            List {
                if let grades {
                    Section { MasteryRadar(grades: grades, subjects: app.subjects).listRowInsets(EdgeInsets()) }
                    Section("Subject placements") { GradeList(grades: grades) }
                }
                if let history {
                    Section("Assessment history") {
                        HistoryRows(records: history.sessions)
                        if history.next != nil { Button("Earlier assessments") { Task { await load(more: true) } }.disabled(loading) }
                    }
                }
                if let problem {
                    Text(problem).foregroundStyle(.secondary)
                    Button("Try again") { Task { await load(more: history != nil) } }
                } else if loading { ProgressView("Loading progress…") }
                Section {
                    Button("Open learner mode") {
                        app.perform {
                            let url = try await app.api.postForm("guardian/manage", [("action", "switch"), ("childId", child.id)])
                            try app.check(url)
                            try await app.refresh(destination: url.lastPathComponent)
                            dismiss()
                        }
                    }
                }
            }.padding(.bottom, 8).navigationTitle(child.display_name)
                .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Done") { dismiss() } } }
                .task(id: child.id) { await load() }
        }
    }

    private func load(more: Bool = false) async {
        guard !loading else { return }
        loading = true; problem = nil
        defer { loading = false }
        let childQuery = [URLQueryItem(name: "child", value: child.id)]
        do {
            if !more {
                grades = try app.api.decode(MapResponse.self, await app.api.request("mobile/guardian", query: childQuery)).grades
            }
            var query = childQuery
            if more, let cursor = history?.next {
                query += [URLQueryItem(name: "completedAt", value: cursor.completedAt), URLQueryItem(name: "id", value: cursor.id)]
            }
            let page = try app.api.decode(History.self, await app.api.request("guardian/history", query: query))
            history = History(sessions: (more ? history?.sessions ?? [] : []) + page.sessions, next: page.next)
        } catch is AccountExpired { dismiss(); app.perform { throw AccountExpired() } }
        catch { if !Task.isCancelled { problem = error.localizedDescription } }
    }
}

struct BadgeShelf: View {
    struct Badge: Decodable, Identifiable {
        let id, title, description, rarity: String
        let unlockedAt: String?
        var earned: Bool { unlockedAt != nil }
        var medalColor: Color {
            guard earned else { return .secondaryInk }
            switch rarity {
            case "bronze": return Color(red: 0.56, green: 0.30, blue: 0.15)
            case "silver": return Color(red: 0.30, green: 0.39, blue: 0.54)
            case "gold": return Color(red: 0.65, green: 0.43, blue: 0.05)
            default: return .cobalt
            }
        }
    }
    struct Shelf: Decodable { let xp: Int; let badges: [Badge] }
    @EnvironmentObject var app: Journey
    @State private var shelf: Shelf?
    @State private var problem: String?
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    if let shelf {
                        let earned = shelf.badges.filter(\.earned)
                        HStack {
                            VStack(alignment: .leading, spacing: 5) {
                                Text("\(earned.count) of \(shelf.badges.count) earned").font(.title2.bold())
                                Text("\(shelf.xp) XP").font(.headline).monospacedDigit()
                            }
                            Spacer()
                            Image(systemName: "rosette").font(.system(size: 38))
                        }.padding(20).foregroundStyle(.white).background(Color.cobalt.gradient, in: RoundedRectangle(cornerRadius: 18))
                        if shelf.badges.isEmpty { Text("No badges are available yet.").foregroundStyle(.secondary) }
                        ForEach(earned + shelf.badges.filter { !$0.earned }) { badge in
                            HStack(spacing: 14) {
                                Image(systemName: badge.earned ? "medal.fill" : "lock.fill")
                                    .font(.title2).foregroundStyle(badge.medalColor)
                                    .frame(width: 48, height: 54).background(badge.earned ? badge.medalColor.opacity(0.13) : Color.paper, in: Capsule())
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(badge.title).font(.headline)
                                    Text(badge.description).font(.subheadline)
                                    Text("\(badge.rarity.capitalized) · \(badge.earned ? "Earned" : "Locked")")
                                        .font(.caption.bold()).foregroundStyle(.secondary)
                                }
                                Spacer()
                            }.padding(14).background(.white, in: RoundedRectangle(cornerRadius: 16))
                                .accessibilityElement(children: .combine)
                        }
                    }
                    if let problem { Text(problem); Button("Try again") { Task { await load() } } }
                    else if shelf == nil { ProgressView("Loading badges…") }
                }.padding(20).frame(maxWidth: .infinity, alignment: .leading)
            }.background(Color.paper).navigationTitle("Badges").task { await load() }.refreshable { await load() }
        }
    }
    private func load() async {
        problem = nil
        do {
            let reply = try await app.api.request("mobile/badges")
            guard reply.1.statusCode != 404 else {
                problem = "This server doesn’t offer badges in the app yet."
                return
            }
            shelf = try app.api.decode(Shelf.self, reply)
        }
        catch is AccountExpired { app.perform { throw AccountExpired() } }
        catch { if !Task.isCancelled { problem = error.localizedDescription } }
    }
}
