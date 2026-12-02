import SwiftUI

extension Color {
    static let paper = Color(red: 0.981, green: 0.977, blue: 0.967)
    static let ink = Color(red: 0.082, green: 0.106, blue: 0.19)
    static let secondaryInk = Color(red: 0.31, green: 0.33, blue: 0.40)
    static let cobalt = Color(red: 0.236, green: 0.268, blue: 0.79)
    static let lilac = Color(red: 0.90, green: 0.90, blue: 1)
    static let rule = Color(red: 0.847, green: 0.849, blue: 0.86)
}

struct Brand: View {
    var body: some View {
        HStack(spacing: 8) {
            ZStack {
                RoundedRectangle(cornerRadius: 9).fill(Color.cobalt)
                Image(systemName: "circle.circle").font(.system(size: 22, weight: .bold)).foregroundStyle(.white)
            }.frame(width: 34, height: 34).accessibilityHidden(true)
            Text("Outclass.").font(.title2.weight(.heavy)).tracking(-1.3)
        }
    }
}
struct PrimaryStyle: ButtonStyle {
    @Environment(\.isEnabled) private var enabled
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.font(.headline.weight(.bold)).frame(maxWidth: .infinity).padding(.vertical, 17)
            .foregroundStyle(enabled ? Color.white : Color.secondaryInk)
            .background(enabled ? Color.cobalt : Color.rule, in: RoundedRectangle(cornerRadius: 16))
            .shadow(color: enabled ? Color(red: 0.13, green: 0.15, blue: 0.49) : .clear,
                    radius: 0, y: configuration.isPressed ? 0 : 3)
            .offset(y: configuration.isPressed ? 3 : 0)
    }
}
struct NextButton: View {
    let title: String
    var busy = false
    var action: () -> Void
    var body: some View {
        Button(action: action) {
            HStack(spacing: 9) {
                if busy { ProgressView().tint(.white) }
                Text(title)
                if !busy { Image(systemName: "arrow.right").imageScale(.small) }
            }
        }.buttonStyle(PrimaryStyle()).disabled(busy)
    }
}
struct ChoiceCard: View {
    let title: String
    var detail: String? = nil
    var icon: String
    var tint = Color.cobalt
    var selected: Bool
    var multiple = false
    let select: () -> Void
    @ScaledMetric private var iconSize: CGFloat = 44
    var body: some View {
        Button(action: select) {
            HStack(spacing: 14) {
                Image(systemName: icon).font(.title3.weight(.semibold)).foregroundStyle(tint)
                    .frame(width: iconSize, height: iconSize).background(tint.opacity(0.10), in: RoundedRectangle(cornerRadius: 12))
                VStack(alignment: .leading, spacing: 3) {
                    Text(title).font(.headline).foregroundStyle(Color.ink)
                    if let detail { Text(detail).font(.subheadline).foregroundStyle(Color.secondaryInk) }
                }
                Spacer(minLength: 4)
                Image(systemName: selected ? "checkmark.circle.fill" : multiple ? "plus.circle" : "circle")
                    .font(.title3).foregroundStyle(selected ? Color.cobalt : Color.rule)
            }
            .padding(12).background(selected ? Color.lilac : .white, in: RoundedRectangle(cornerRadius: 16))
            .overlay { RoundedRectangle(cornerRadius: 16).strokeBorder(selected ? Color.cobalt : Color.rule, lineWidth: selected ? 2 : 1) }
            .contentShape(Rectangle())
        }.buttonStyle(.plain).accessibilityAddTraits(selected ? [.isSelected] : [])
    }
}

struct PageTitle: View {
    var title: String
    var description: String
    var body: some View {
        VStack(alignment: .leading, spacing: 9) {
            Text(title).font(.system(.largeTitle, design: .rounded, weight: .bold)).tracking(-1.3)
                .fixedSize(horizontal: false, vertical: true).accessibilityAddTraits(.isHeader)
            Text(description).font(.body).foregroundStyle(Color.secondaryInk).fixedSize(horizontal: false, vertical: true)
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
}
struct ProgressTrail: View {
    var step: Int
    var back: () -> Void
    var body: some View {
        HStack(spacing: 12) {
            Button(action: back) {
                Image(systemName: "arrow.left").frame(width: 44, height: 44).background(.white, in: Circle())
                    .overlay { Circle().strokeBorder(Color.rule) }
            }.accessibilityLabel("Back")
            HStack(spacing: 4) {
                ForEach(0..<5) { i in
                    Capsule().fill(i <= step ? Color.cobalt : Color.rule).frame(height: 6)
                }
            }.accessibilityHidden(true)
            Text("\(step + 1) / 5").font(.footnote.monospacedDigit().bold()).foregroundStyle(Color.secondaryInk)
                .accessibilityLabel("Step \(step + 1) of 5")
        }
    }
}
struct SummitArt: View {
    var body: some View {
        Color.clear
            .overlay { Image("Summit").resizable().scaledToFit() }
            .clipped()
            .accessibilityHidden(true)
    }
}

let subjectIcons = ["math": "function", "science": "atom", "reading": "book.fill", "writing": "pencil",
                    "engineering": "gearshape.2.fill", "arts": "paintpalette.fill"]
let accentPalette: [Color] = [.cobalt, Color(red: 0.12, green: 0.43, blue: 0.38),
    Color(red: 0.70, green: 0.31, blue: 0.10), Color(red: 0.53, green: 0.29, blue: 0.60)]

extension View {
    func fieldSurface() -> some View {
        padding(15).background(.white, in: RoundedRectangle(cornerRadius: 12))
            .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.rule) }
    }
}
