import Foundation
import Security

struct ServiceError: LocalizedError {
    let message: String
    var errorDescription: String? { message }
    init(_ message: String) { self.message = message }
}

struct Option: Identifiable, Codable, Hashable {
    let id: String
    let title: String
}

struct Bootstrap: Decodable {
    struct Enrollment: Decodable { let publicEmail, google, guardian: Bool; let apple: Bool? }
    struct Child: Decodable, Identifiable { let id, display_name: String; let current_grade: Int }
    let destination: String
    let configured: Bool
    let enrollment: Enrollment
    let subjects: [Option]
    let grades: [String: Double?]?
    let mapSubjects: [Option]?
    let guardianState, name: String?
    let childMode, guardianAttested: Bool?
    let children: [Child]?
    let xp, streak, goal: Int?
    let dailyPlan: DailyPlan?
    let sprintBaseline: SprintBaseline?
    let ongoingAssessment: OngoingAssessment?
}

struct SprintBaseline: Decodable {
    struct MissedQuestion: Decodable, Identifiable {
        let id, prompt, correctAnswer, explanation: String
        let chosenAnswer: String?
    }
    let bridge: DailyPlan.Bridge?
    let missed: [MissedQuestion]
}

struct OngoingAssessment: Decodable {
    let id: String
    let revision, minutes: Int
}

struct DailyPlan: Decodable {
    struct Bridge: Decodable, Identifiable, Hashable {
        let id, targetId, title, subject, strength: String
        let minutes: Int
    }
    struct Review: Decodable, Identifiable, Hashable { let id, title: String }
    let bridges: [Bridge]?
    let completed: Int?
    let review: Review?
}

struct History: Decodable {
    struct Cursor: Decodable { let completedAt, id: String }
    struct Record: Decodable, Identifiable {
        struct Accuracy: Decodable { let correct, answered: Int }
        let id, completedAt: String
        let durationMinutes: Int
        let grades: [String: Double?]
        let accuracy: Accuracy?
    }
    let sessions: [Record]
    let next: Cursor?
}

struct Diagnostic: Decodable, Identifiable {
    struct Question: Decodable { let id, subject, prompt: String; let options: [String]; let mentalMathOnly: Bool?; var exhibit: StudyExhibit? }
    struct Result: Decodable {
        struct Score: Decodable { let grade_equivalent: Double? }
        let scores: [String: Score]
    }
    let id: String
    let revision, duration, remainingMs: Int
    let running, completed: Bool
    let breakRemainingMs: Int?
    let counts, budget: [String: Int]
    let question: Question?
    let result: Result?
}

struct ResponseView: Decodable { let view: Diagnostic }

private final class StopRedirects: NSObject, URLSessionTaskDelegate, @unchecked Sendable {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) { completionHandler(nil) }
}

// Persist only this host's Outclass cookies, using the same path and expiration rules as Safari.
protocol SessionCookieStore {
    func restore(into storage: HTTPCookieStorage)
    func save(_ cookies: [HTTPCookie]) throws
}

private struct CookieVault: SessionCookieStore {
    let base: URL
    var key: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "OutclassSession",
         kSecAttrAccount as String: base.absoluteString]
    }

    func restore(into storage: HTTPCookieStorage) {
        var query = key
        query[kSecReturnData as String] = true
        var result: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
              let data = result as? Data,
              let records = try? PropertyListSerialization.propertyList(from: data, format: nil) as? [[String: Any]]
        else { return }
        for record in records {
            let properties = Dictionary(uniqueKeysWithValues: record.map { (HTTPCookiePropertyKey($0.key), $0.value) })
            if let cookie = HTTPCookie(properties: properties), cookie.expiresDate ?? .distantFuture > Date() {
                storage.setCookie(cookie)
            }
        }
    }

    func save(_ cookies: [HTTPCookie]) throws {
        let records: [[String: Any]] = cookies.filter { $0.name.hasPrefix("outclass-") }.map { cookie in
            var record: [String: Any] = ["Name": cookie.name, "Value": cookie.value,
                                        "Domain": cookie.domain, "Path": cookie.path]
            if cookie.isSecure { record["Secure"] = "TRUE" }
            if cookie.isHTTPOnly { record["HttpOnly"] = "TRUE" }
            if let expiry = cookie.expiresDate { record["Expires"] = expiry }
            return record
        }
        if records.isEmpty { SecItemDelete(key as CFDictionary); return }
        let data = try PropertyListSerialization.data(fromPropertyList: records, format: .binary, options: 0)
        let values: [String: Any] = [kSecValueData as String: data,
                                    kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly]
        var status = SecItemUpdate(key as CFDictionary, values as CFDictionary)
        if status == errSecItemNotFound { status = SecItemAdd(key.merging(values) { _, new in new } as CFDictionary, nil) }
        guard status == errSecSuccess else { throw ServiceError("Unlock your iPhone and try again to save this session.") }
    }
}

@MainActor
final class OutclassService {
    let base: URL
    private let client: URLSession
    private let interactive: URLSession
    private let jar: HTTPCookieStorage
    private let vault: SessionCookieStore
    init(baseURL: URL? = nil, cookieStore: SessionCookieStore? = nil) {
        let address = Bundle.main.object(forInfoDictionaryKey: "OutclassBaseURL") as? String
        base = baseURL ?? URL(string: address ?? "https://true-grade-level.vercel.app/outclass")!
        let config = URLSessionConfiguration.ephemeral
        jar = config.httpCookieStorage!
        config.urlCache = nil
        config.timeoutIntervalForRequest = 60
        vault = cookieStore ?? CookieVault(base: base)
        vault.restore(into: jar)
        client = URLSession(configuration: config, delegate: StopRedirects(), delegateQueue: nil)
        config.httpCookieStorage = jar
        config.timeoutIntervalForRequest = 15
        config.timeoutIntervalForResource = 15
        interactive = URLSession(configuration: config, delegate: StopRedirects(), delegateQueue: nil)
    }

    var hasSession: Bool { (jar.cookies(for: base.appendingPathComponent("dashboard")) ?? []).contains {
        $0.name == "outclass-auth" || $0.name.hasPrefix("outclass-auth.")
    } }

    func clearCookies() throws {
        for cookie in jar.cookies ?? [] { jar.deleteCookie(cookie) }
        try vault.save([])
    }

    static func encode(_ fields: [(String, String)]) -> Data {
        var allowed = CharacterSet.alphanumerics
        allowed.insert(charactersIn: "-._~")
        let pairs = fields.map { key, value in
            [key, value].map { $0.addingPercentEncoding(withAllowedCharacters: allowed) ?? "" }.joined(separator: "=")
        }
        return Data(pairs.joined(separator: "&").utf8)
    }

    func request(_ path: String, form: [(String, String)]? = nil, json: [String: Any]? = nil,
                 query: [URLQueryItem] = []) async throws -> (Data, HTTPURLResponse) {
        var parts = URLComponents(url: base.appendingPathComponent(path), resolvingAgainstBaseURL: false)!
        if !query.isEmpty { parts.queryItems = query }
        var request = URLRequest(url: parts.url!)
        if form != nil || json != nil {
            request.httpMethod = "POST"
            var origin = URLComponents(url: base, resolvingAgainstBaseURL: false)!
            origin.path = ""; origin.query = nil; origin.fragment = nil
            request.setValue(origin.string, forHTTPHeaderField: "Origin")
            if let form {
                request.httpBody = Self.encode(form)
                request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
            } else if let json {
                request.httpBody = try JSONSerialization.data(withJSONObject: json)
                request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            }
        }
        let bounded = ["onboarding/mobile", "dashboard/profile/history", "api/companion", "api/outclass/companion"].contains(path)
        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await (bounded ? interactive : client).data(for: request)
        } catch let failure as URLError where failure.code == .timedOut {
            throw ServiceError("That took longer than expected. Please try again.")
        }
        guard let http = response as? HTTPURLResponse else { throw ServiceError("Outclass did not respond. Please retry.") }
        try vault.save(jar.cookies ?? [])
        return (data, http)
    }

    func location(_ http: HTTPURLResponse) throws -> URL {
        guard (300..<400).contains(http.statusCode), let raw = http.value(forHTTPHeaderField: "Location"),
              let url = URL(string: raw, relativeTo: http.url)?.absoluteURL,
              url.host == base.host, url.scheme == base.scheme, url.port == base.port
        else { throw ServiceError("Outclass could not complete that request. Please try again.") }
        return url
    }

    func postForm(_ path: String, _ fields: [(String, String)]) async throws -> URL {
        let (_, http) = try await request(path, form: fields)
        return try location(http)
    }

    func decode<T: Decodable>(_ type: T.Type, _ reply: (Data, HTTPURLResponse)) throws -> T {
        let (data, http) = reply
        if http.statusCode == 401 || (try? location(http).lastPathComponent) == "login" {
            throw AccountExpired()
        }
        guard (200..<300).contains(http.statusCode) else {
            if let error = (try? JSONSerialization.jsonObject(with: data) as? [String: String])?["error"] {
                throw ServiceError(error)
            }
            throw ServiceError("Outclass is temporarily unavailable. Please try again.")
        }
        do { return try JSONDecoder().decode(type, from: data) }
        catch { throw ServiceError("The response from Outclass could not be read. Please try again.") }
    }
}
struct AccountExpired: LocalizedError {
    var errorDescription: String? { "Your session expired. Sign in again to continue." }
}

extension URL {
    var notice: String? { URLComponents(url: self, resolvingAgainstBaseURL: false)?.queryItems?.first { $0.name == "notice" }?.value }
}
