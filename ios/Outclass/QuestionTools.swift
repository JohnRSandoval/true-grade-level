import PencilKit
import SwiftUI

// Identity is supplied by the question view. Dismissing the sheet keeps the current work.
struct QuestionToolsButton: View {
    static func available(subject: String, mentalMathOnly: Bool?) -> Bool {
        ["math", "science"].contains(subject) && mentalMathOnly != true
    }

    @State private var open = false
    @StateObject private var work = QuestionWork()
    var body: some View {
        Button { open = true } label: {
            Image(systemName: "pencil.and.list.clipboard").frame(minWidth: 40, minHeight: 44)
        }.accessibilityLabel("Calculator & Notes")
            .sheet(isPresented: $open) { QuestionTools(work: work) }
    }
}

@MainActor
private final class QuestionWork: ObservableObject {
    @Published var scratchpad = false
    @Published var typing = false
    @Published var notes = ""
    @Published var expression = ""
    @Published var result = ""
    @Published var answer: Double?
    let canvas = PKCanvasView()

    init() {
        canvas.drawingPolicy = .anyInput
        canvas.tool = PKInkingTool(.pen, color: .black, width: 3)
        canvas.backgroundColor = .white
        canvas.overrideUserInterfaceStyle = .light
    }

    func press(_ key: String) {
        switch key {
        case "AC": expression = ""; result = ""
        case "⌫": if !expression.isEmpty { expression.removeLast() }; result = ""
        case "=":
            do {
                let value = try Calculator.evaluate(expression, answer: answer)
                answer = value
                result = "= " + String(format: "%.12g", value)
            } catch { result = error.localizedDescription }
        default:
            let appended = ["√", "log", "ln"].contains(key) ? key + "(" : key
            if expression.utf16.count + appended.utf16.count <= Calculator.inputLimit {
                expression += appended
                result = ""
            }
        }
    }
}

private struct DrawingPad: UIViewRepresentable {
    let canvas: PKCanvasView
    func makeUIView(context: Context) -> PKCanvasView { canvas }
    func updateUIView(_ uiView: PKCanvasView, context: Context) {}
}

private struct QuestionTools: View {
    @ObservedObject var work: QuestionWork
    @Environment(\.dismiss) private var dismiss
    private let keys = ["(", ")", "^", "√", "⌫",
                        "7", "8", "9", "÷", "log",
                        "4", "5", "6", "×", "ln",
                        "1", "2", "3", "−", "π",
                        "0", ".", "ANS", "+", "="]
    var body: some View {
        NavigationStack {
            VStack(spacing: 10) {
                Picker("Tool", selection: $work.scratchpad) {
                    Text("Calculator").tag(false)
                    Text("Scratchpad").tag(true)
                }.pickerStyle(.segmented)
                if work.scratchpad {
                    HStack {
                        Button(work.typing ? "Draw" : "Type notes") { work.typing.toggle() }
                        Spacer()
                        if !work.typing {
                            Button("Undo") { work.canvas.undoManager?.undo() }
                        }
                        Button("Clear") {
                            if work.typing { work.notes = "" } else { work.canvas.drawing = PKDrawing() }
                        }
                    }.font(.subheadline.bold())
                    if work.typing {
                        TextEditor(text: $work.notes).accessibilityLabel("Question notes")
                    } else {
                        DrawingPad(canvas: work.canvas).accessibilityLabel("Drawing canvas")
                    }
                } else {
                    ScrollView {
                        VStack(spacing: 8) {
                            HStack {
                                Text(work.expression.isEmpty ? "0" : work.expression)
                                    .font(.title3.monospacedDigit()).frame(maxWidth: .infinity, alignment: .leading)
                                    .accessibilityIdentifier("expression")
                                Button("AC") { work.press("AC") }
                            }
                            Text(work.result).font(.headline.monospacedDigit()).foregroundStyle(Color.cobalt)
                                .frame(maxWidth: .infinity, alignment: .leading)
                            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 6), count: 5), spacing: 6) {
                                ForEach(keys, id: \.self) { key in
                                    Button { work.press(key) } label: {
                                        Text(key).font(.body.weight(.semibold)).frame(maxWidth: .infinity, minHeight: 44)
                                            .foregroundStyle(key == "=" ? .white : Color.ink)
                                            .background(key == "=" ? Color.cobalt : .white, in: RoundedRectangle(cornerRadius: 11))
                                    }.buttonStyle(.plain)
                                }
                            }
                        }.padding(.vertical, 4)
                    }
                }
            }.padding(.horizontal, 16).padding(.bottom, 8).background(Color.paper)
                .navigationTitle("Calculator & Notes").navigationBarTitleDisplayMode(.inline)
                .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }.presentationDetents([.medium, .large]).presentationDragIndicator(.visible)
    }
}
