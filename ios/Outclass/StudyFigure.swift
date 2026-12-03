import SwiftUI
import Charts

struct StudyExhibit: Decodable {
    struct Sample: Decodable {
        let label: String
        let value: Double
        let color, shape: String?
    }
    let kind, title, axis: String
    let points: [Sample]
}

func studyColor(_ hex: String?) -> Color {
    guard let hex, let rgb = Int(hex.trimmingCharacters(in: CharacterSet(charactersIn: "#")), radix: 16) else { return .cobalt }
    return Color(red: Double(rgb >> 16 & 255) / 255, green: Double(rgb >> 8 & 255) / 255, blue: Double(rgb & 255) / 255)
}

struct StudyFigure: View {
    let exhibit: StudyExhibit
    @State private var selected = 0
    private var chart: Bool { exhibit.kind == "bars" || exhibit.kind == "line" }
    var body: some View {
        VStack(alignment: .leading, spacing: 9) {
            Text(exhibit.title).font(.subheadline.bold())
            if chart {
                Chart {
                    ForEach(Array(exhibit.points.enumerated()), id: \.offset) { i, p in
                        if exhibit.kind == "line" {
                            LineMark(x: .value("Sample", p.label), y: .value(exhibit.axis, p.value))
                                .foregroundStyle(Color.cobalt)
                            PointMark(x: .value("Sample", p.label), y: .value(exhibit.axis, p.value))
                                .foregroundStyle(i == selected ? Color.teal : .cobalt)
                                .symbolSize(i == selected ? 65 : 30)
                        } else {
                            BarMark(x: .value("Sample", p.label), y: .value(exhibit.axis, p.value))
                                .foregroundStyle(i == selected ? Color.teal : .cobalt.opacity(0.65)).cornerRadius(3)
                        }
                    }
                }.chartYAxisLabel(exhibit.axis).frame(height: 122)
                 .chartXSelection(value: Binding<String?>(get: { exhibit.points.indices.contains(selected) ? exhibit.points[selected].label : nil },
                       set: { value in if let i = exhibit.points.firstIndex(where: { $0.label == value }) { selected = i } }))
            } else {
                HStack(spacing: 5) {
                    ForEach(Array(exhibit.points.enumerated()), id: \.offset) { i, p in
                        Button { selected = i } label: {
                            let size = CGFloat(exhibit.kind == "palette" ? 44 : 10 + 9 * p.value)
                            Group {
                                if p.shape == "triangle" { Image(systemName: "triangle.fill").resizable().aspectRatio(contentMode: .fit) }
                                else if p.shape == "square" || exhibit.kind == "palette" { RoundedRectangle(cornerRadius: 4) }
                                else { Circle() }
                            }.foregroundStyle(studyColor(p.color)).frame(width: size, height: size)
                                .offset(y: exhibit.kind == "composition" ? [0.0, -10.0, 12.0, 0.0][i % 4] : 0)
                                .frame(maxWidth: .infinity, minHeight: 65)
                        }.buttonStyle(.plain).accessibilityLabel(p.label)
                    }
                }
            }
            ScrollView(.horizontal) {
                HStack(spacing: 5) {
                    ForEach(Array(exhibit.points.enumerated()), id: \.offset) { i, p in
                        Button(p.label) { selected = i }
                            .font(.caption.bold()).padding(.horizontal, 10).frame(minHeight: 40)
                            .background(i == selected ? Color.cobalt : .white, in: Capsule())
                            .foregroundStyle(i == selected ? Color.white : .primary)
                            .accessibilityAddTraits(i == selected ? .isSelected : [])
                    }
                }
            }.scrollIndicators(.hidden)
            if exhibit.points.indices.contains(selected) {
                let p = exhibit.points[selected]
                Text("\(p.label) · \(p.shape.map { $0 + " · " } ?? "")\(p.value.formatted()) \(exhibit.axis)")
                    .font(.caption).foregroundStyle(Color.secondaryInk)
            }
        }.padding(14).background(Color.lilac.opacity(0.6), in: RoundedRectangle(cornerRadius: 18))
    }
}

struct AnswerFeedback: Decodable {
    let correct: Bool
    let message: String
    let choice: Int?
}

struct AnswerReaction: View {
    let feedback: AnswerFeedback
    @State private var appeared = false
    var body: some View {
        HStack(alignment: .center, spacing: 10) {
            MascotView(mood: feedback.correct ? .victory : .encouraging, size: 58)
            VStack(alignment: .leading, spacing: 3) {
                Text(feedback.correct ? "You got it!" : "Let’s work through this.").font(.headline)
                Text(feedback.message).font(.callout)
            }
        }.padding(12).frame(maxWidth: .infinity, alignment: .leading)
            .background(feedback.correct ? Color.mint.opacity(0.16) : Color.lilac, in: RoundedRectangle(cornerRadius: 16))
            .accessibilityElement(children: .combine)
            .onAppear { appeared = true }
            .sensoryFeedback(.success, trigger: appeared) { _, now in feedback.correct && now }
    }
}
