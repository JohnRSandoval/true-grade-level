import Foundation

struct CalculationError: LocalizedError {
    let message: String
    var errorDescription: String? { message }
    init(_ message: String) { self.message = message }
}

struct Calculator {
    static let inputLimit = 192

    static func evaluate(_ source: String, answer: Double?) throws -> Double {
        guard !source.isEmpty, source.utf16.count <= inputLimit else {
            throw CalculationError("Enter an expression of up to 192 characters.")
        }
        let text = source.lowercased().replacingOccurrences(of: "×", with: "*")
            .replacingOccurrences(of: "÷", with: "/").replacingOccurrences(of: "−", with: "-")
            .replacingOccurrences(of: "π", with: "pi").replacingOccurrences(of: "√", with: "sqrt")
        var tokens: [String] = []
        let lexer = try NSRegularExpression(pattern: #"\s+|(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:e[+-]?[0-9]+)?|[a-z]+|[-+*/^()]"#)
        let string = text as NSString
        var cursor = 0
        while cursor < string.length {
            let remaining = NSRange(location: cursor, length: string.length - cursor)
            guard let token = lexer.firstMatch(in: text, options: .anchored, range: remaining) else {
                throw CalculationError("Use numbers, functions, and arithmetic symbols.")
            }
            let value = string.substring(with: token.range)
            if !value.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { tokens.append(value) }
            cursor = NSMaxRange(token.range)
        }
        var parser = Calculator(tokens: tokens, answer: answer)
        let value = try parser.expression()
        guard parser.index == tokens.count else { throw CalculationError("Check the operators and parentheses.") }
        return value
    }

    private let tokens: [String]
    private let answer: Double?
    private var index = 0

    private func finite(_ value: Double) throws -> Double {
        guard value.isFinite else { throw CalculationError("This operation has no finite result.") }
        return value
    }

    private mutating func expression(_ minimum: Int = 1) throws -> Double {
        var left = try term()
        while index < tokens.count {
            let symbol = tokens[index]
            let precedence: Int
            switch symbol {
            case "+", "-": precedence = 1
            case "*", "/": precedence = 2
            case "^": precedence = 4
            default: return left
            }
            if precedence < minimum { break }
            index += 1
            let right = try expression(precedence + (symbol == "^" ? 0 : 1))
            switch symbol {
            case "+": left += right
            case "-": left -= right
            case "*": left *= right
            case "/": left /= right
            default: left = pow(left, right)
            }
            left = try finite(left)
        }
        return left
    }

    private mutating func term() throws -> Double {
        guard index < tokens.count else { throw CalculationError("Enter a number or close the expression.") }
        let token = tokens[index]
        index += 1
        switch token {
        case "-", "+": return try expression(3) * (token == "-" ? -1 : 1)
        case "pi": return .pi
        case "ans":
            guard let answer else { throw CalculationError("Calculate a result before using ANS.") }
            return try finite(answer)
        case "(", "sqrt", "log", "ln":
            if token != "(" { try expect("(") }
            let value = try expression()
            try expect(")")
            switch token {
            case "sqrt": return try finite(sqrt(value))
            case "log": return try finite(log10(value))
            case "ln": return try finite(log(value))
            default: return value
            }
        default:
            guard let value = Double(token) else { throw CalculationError("Expected a number or function.") }
            return try finite(value)
        }
    }

    private mutating func expect(_ symbol: String) throws {
        guard index < tokens.count, tokens[index] == symbol else { throw CalculationError("Expected “\(symbol)”.") }
        index += 1
    }
}
