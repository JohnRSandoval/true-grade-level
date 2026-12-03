import SwiftUI

enum MascotMood {
    case idle, waving, welcome, thinking, celebrating, encouraging
}

enum Mascot {
    static let name = "Otto"
}

struct MascotView: View {
    let mood: MascotMood
    let size: CGFloat
    var animated = true
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var start = Date()
    @State private var revealed = false

    var body: some View {
        Group {
            if mood == .waving || mood == .idle {
                let moving = animated && !reduceMotion
                TimelineView(.animation(minimumInterval: 1 / 24.0, paused: !moving)) { time in
                    let elapsed = moving ? max(0, time.date.timeIntervalSince(start)) : 0
                    let phase = (elapsed + (mood == .idle ? 1.24 : 0)).truncatingRemainder(dividingBy: 4)
                    let frame: Int
                    switch phase {
                    case 0..<0.34: frame = 2
                    case 0.34..<0.78: frame = 3
                    case 0.78..<1.24: frame = 4
                    default: frame = 1
                    }
                    let bob = (1 - cos(elapsed * 2 * .pi / 2.2)) / 2
                    let wave = phase < 1.24 ? pow(sin(.pi * phase / 1.24), 2) : 0
                    let lift = moving ? 0.46 * bob + 0.54 * wave : 0
                    return pose("mascot_idle_\(frame)", lift: lift)
                }
            } else {
                pose(asset, lift: mood == .celebrating ? 0.65 : 0,
                     scale: animated && !reduceMotion && !revealed ? 0.82 : 1)
                    .task(id: mood) {
                        revealed = false
                        await Task.yield()
                        if !Task.isCancelled {
                            withAnimation(animated && !reduceMotion ? .spring(response: 0.35, dampingFraction: 0.72) : nil) { revealed = true }
                        }
                    }
            }
        }.frame(width: size, height: size).accessibilityHidden(true)
    }

    private var asset: String {
        switch mood {
        case .thinking: "mascot_thinking"
        case .celebrating: "mascot_celebrating"
        case .encouraging: "mascot_encouraging"
        default: "mascot_welcome"
        }
    }

    // All poses have their feet on the same baseline. Lift runs from rest (0) to peak float (1).
    private func pose(_ name: String, lift: CGFloat, scale: CGFloat = 1) -> some View {
        ZStack {
            Image("mascot_ground_shadow")
                .resizable().interpolation(.high)
                .frame(width: size * 0.65, height: size * 0.11)
                .scaleEffect(x: 1 - 0.28 * lift, y: 1 - 0.35 * lift)
                .opacity(1 - 0.30 * Double(lift))
                .position(x: size / 2, y: size * 0.918)

            Image(name).resizable().interpolation(.high).scaledToFit()
                .scaleEffect(scale, anchor: UnitPoint(x: 0.5, y: 0.925))
                .offset(y: -size * 0.103 * lift)
        }
        .frame(width: size, height: size)
    }
}

private struct BubbleOutline: Shape {
    let above: Bool
    func path(in rect: CGRect) -> Path {
        let box = above ? CGRect(x: 0, y: 0, width: rect.width, height: rect.height - 8) :
            CGRect(x: 8, y: 0, width: rect.width - 8, height: rect.height)
        var p = Path(roundedRect: box, cornerRadius: 17)
        if above {
            p.move(to: CGPoint(x: box.midX-8, y: box.maxY-1))
            p.addLine(to: CGPoint(x: box.midX, y: rect.maxY))
            p.addLine(to: CGPoint(x: box.midX+8, y: box.maxY-1))
        } else {
            p.move(to: CGPoint(x: box.minX+1, y: box.midY-7))
            p.addLine(to: CGPoint(x: 0, y: box.midY))
            p.addLine(to: CGPoint(x: box.minX+1, y: box.midY+7))
        }
        p.closeSubpath()
        return p
    }
}

struct MascotSpeechBubble: View {
    let mood: MascotMood
    let message: String
    var above = false

    var body: some View {
        if above {
            VStack(spacing: 0) {
                bubble.frame(maxWidth: 290)
                MascotView(mood: mood, size: 168)
            }.frame(maxWidth: .infinity)
        } else {
            HStack(spacing: 4) {
                MascotView(mood: mood, size: 56)
                bubble
            }.frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private var bubble: some View {
        let outline = BubbleOutline(above: above)
        return Text(message).font(.system(above ? .headline : .subheadline, design: .rounded, weight: .semibold))
            .multilineTextAlignment(above ? .center : .leading).fixedSize(horizontal: false, vertical: true)
            .padding(.vertical, 12).padding(.horizontal, 16)
            .padding(.leading, above ? 0 : 8).padding(.bottom, above ? 8 : 0)
            .background { outline.fill(Color.rule).offset(y: 2); outline.fill(.white).padding(1) }
            .accessibilityLabel("\(Mascot.name) says: \(message)")
    }
}

struct MapPlacement: Encodable {
    let subject: String
    let grade: Double

    static func ranked(_ grades: [String: Double?]) -> [Self] {
        grades.compactMap { key, value in value.map { Self(subject: key, grade: $0) } }
            .sorted { $0.grade == $1.grade ? $0.subject < $1.subject : $0.grade > $1.grade }
    }

    static func nudge(_ grades: [String: Double?]) -> String {
        let levels = ranked(grades)
        guard let first = levels.first else { return "Let’s find your first constellation." }
        guard let last = levels.last, last.grade < first.grade else {
            return "Ready to build on your \(first.subject.capitalized) skills?"
        }
        return "Let’s use your \(gradeLabel(Int(first.grade))) \(first.subject.capitalized) to explore \(gradeLabel(Int(last.grade))) \(last.subject.capitalized)."
    }
}
