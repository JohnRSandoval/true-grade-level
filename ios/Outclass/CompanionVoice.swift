import AVFoundation
import Speech
import SwiftUI

@MainActor
final class CompanionVoice: NSObject, ObservableObject, AVSpeechSynthesizerDelegate {
    @Published private(set) var listening = false
    @Published private(set) var requesting = false
    @Published private(set) var speaking = false
    @Published var notice: String?

    private let engine = AVAudioEngine()
    private let speaker = AVSpeechSynthesizer()
    private let recognizer = SFSpeechRecognizer(locale: .current)
    private var recognition: SFSpeechRecognitionTask?
    private var capture: SFSpeechAudioBufferRecognitionRequest?
    private var tapInstalled = false
    private var generation = UUID()
    private var utterance: AVSpeechUtterance?
    private var ownsSession = false

    override init() {
        super.init()
        speaker.delegate = self
    }

    func start(transcript: @escaping (String) -> Void) async {
        stop()
        let id = generation
        requesting = true
        notice = nil
        defer { if generation == id { requesting = false } }
        let mic = await AVAudioApplication.requestRecordPermission()
        guard generation == id, !Task.isCancelled else { return }
        guard mic else { notice = "Enable Microphone in Settings to dictate a question."; return }
        let permission = await withCheckedContinuation { continuation in
            SFSpeechRecognizer.requestAuthorization { continuation.resume(returning: $0) }
        }
        guard generation == id, !Task.isCancelled else { return }
        guard permission == .authorized else { notice = "Allow Speech Recognition in Settings to use dictation."; return }
        guard let recognizer, recognizer.isAvailable else { notice = "Dictation is unavailable right now. You can still type."; return }
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.record, mode: .measurement)
            try session.setActive(true)
            ownsSession = true
            let input = engine.inputNode
            let format = input.outputFormat(forBus: 0)
            guard format.sampleRate > 0, format.channelCount > 0 else { throw ServiceError("No microphone is available.") }
            let buffer = SFSpeechAudioBufferRecognitionRequest()
            buffer.shouldReportPartialResults = true
            buffer.requiresOnDeviceRecognition = recognizer.supportsOnDeviceRecognition
            capture = buffer
            input.installTap(onBus: 0, bufferSize: 1024, format: format) { samples, _ in buffer.append(samples) }
            tapInstalled = true
            engine.prepare()
            try engine.start()
            listening = true
            recognition = recognizer.recognitionTask(with: buffer) { [weak self] result, error in
                Task { @MainActor in
                    guard let self, self.generation == id else { return }
                    if let result { transcript(result.bestTranscription.formattedString) }
                    if error != nil || result?.isFinal == true {
                        self.stop()
                        if error != nil { self.notice = "Dictation ended. You can edit or send your question." }
                    }
                }
            }
        } catch {
            stop()
            notice = "The microphone couldn’t start. Try again or type your question."
        }
    }

    func speak(_ text: String) {
        stop()
        notice = nil
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .spokenAudio, options: .duckOthers)
            try session.setActive(true)
            ownsSession = true
            let phrase = AVSpeechUtterance(string: text)
            let language = AVSpeechSynthesisVoice.currentLanguageCode()
            phrase.voice = AVSpeechSynthesisVoice.speechVoices()
                .filter { $0.language == language && $0.quality != .default }
                .max { $0.quality.rawValue < $1.quality.rawValue } ?? AVSpeechSynthesisVoice(language: language)
            utterance = phrase
            speaking = true
            speaker.speak(phrase)
        } catch {
            stop()
            notice = "Audio playback is unavailable. Your reply is in the chat."
        }
    }

    func stop() {
        generation = UUID()
        requesting = false
        listening = false
        if engine.isRunning { engine.stop() }
        if tapInstalled { engine.inputNode.removeTap(onBus: 0); tapInstalled = false }
        capture?.endAudio()
        recognition?.cancel()
        recognition = nil
        capture = nil
        utterance = nil
        if speaking { speaker.stopSpeaking(at: .immediate) }
        speaking = false
        releaseAudio()
    }

    private func releaseAudio() {
        if ownsSession {
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
            ownsSession = false
        }
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish phrase: AVSpeechUtterance) {
        Task { @MainActor in
            guard self.utterance === phrase else { return }
            self.utterance = nil
            self.speaking = false
            self.releaseAudio()
        }
    }
}
