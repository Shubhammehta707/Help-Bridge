import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  FileAudio,
  Info,
  LockKeyhole,
  Mic,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { analyzeMessageLocally } from "../data/scamData";
import type {
  ScamAnalysisResult,
  SupportedLanguage,
  VoiceAnalysisResult,
} from "../types/scam";
import { validateScamAnalysisResponse } from "../utils/validateAnalysis";
import {
  ALLOWED_AUDIO_MIME_TYPES,
  MAX_AUDIO_BYTES,
  SYNTHETIC_VOICE_LIMITATION,
  VOICE_SAMPLE_TRANSCRIPTS,
  buildVoiceResultFromAnalysis,
  formatBytes,
  normalizeAudioMimeType,
} from "../utils/voiceAnalyzer";
import { HighlightedMessage } from "./HighlightedMessage";
import { RiskGauge } from "./RiskGauge";

const VOICE_TIMEOUT_MS = 32000;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIndex = result.indexOf(",");
      if (commaIndex === -1) {
        reject(new Error("Could not encode audio file."));
        return;
      }
      resolve(result.slice(commaIndex + 1));
    };
    reader.onerror = () => reject(new Error("Failed to read audio file."));
    reader.readAsDataURL(file);
  });
}

interface VoiceScamAssistantProps {
  preferredLanguage?: SupportedLanguage;
  easyRead?: boolean;
  initialResult?: VoiceAnalysisResult | null;
  onAnalysisComplete?: (result: VoiceAnalysisResult) => void;
  onErrorNotify?: (message: string) => void;
}

export const VoiceScamAssistant: React.FC<VoiceScamAssistantProps> = ({
  preferredLanguage = "English",
  easyRead = false,
  initialResult = null,
  onAnalysisComplete,
  onErrorNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [transcriptDraft, setTranscriptDraft] = useState(
    initialResult?.transcript ?? ""
  );
  const [showTranscriptBox, setShowTranscriptBox] = useState(false);

  const [result, setResult] = useState<VoiceAnalysisResult | null>(
    initialResult
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialResult) {
      setResult(initialResult);
      setTranscriptDraft(initialResult.transcript);
      setError(null);
    }
  }, [initialResult]);

  useEffect(() => {
    if (!selectedFile) {
      setAudioPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(selectedFile);
    setAudioPreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  function handleFileSelection(file: File | null) {
    if (!file) return;
    setError(null);

    const normalizedMime = normalizeAudioMimeType(file.type, file.name);
    if (!ALLOWED_AUDIO_MIME_TYPES.has(normalizedMime)) {
      setSelectedFile(null);
      setError(
        "Unsupported file type. Please choose an MP3, WAV, M4A, WEBM, OGG, AAC, or FLAC audio recording."
      );
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setError("The selected audio file is empty.");
      return;
    }

    if (file.size > MAX_AUDIO_BYTES) {
      setSelectedFile(null);
      setError(
        `File size (${formatBytes(file.size)}) exceeds the 10 MB limit. Please upload a shorter or compressed audio clip.`
      );
      return;
    }

    setSelectedFile(file);
    setResult(null);
  }

  async function runAudioAnalysis() {
    if (!selectedFile) return;

    setLoading(true);
    setError(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      VOICE_TIMEOUT_MS
    );

    try {
      const audioBase64 = await fileToBase64(selectedFile);
      const mimeType = normalizeAudioMimeType(
        selectedFile.type,
        selectedFile.name
      );

      const response = await fetch("/api/analyze-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64,
          mimeType,
          fileName: selectedFile.name,
          preferredLanguage,
        }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => null)) as
        | (VoiceAnalysisResult & { error?: string })
        | null;

      if (!response.ok || !payload) {
        throw new Error(
          payload?.error ||
            `Server returned status ${response.status}. Please try again.`
        );
      }

      if (typeof payload.error === "string" && payload.error) {
        throw new Error(payload.error);
      }

      if (typeof payload.transcript !== "string" || !payload.transcript.trim()) {
        throw new Error("Server returned an empty audio transcript.");
      }

      const validatedAnalysis = validateScamAnalysisResponse(
        payload.analysis,
        payload.transcript,
        "Other",
        "gemini",
        preferredLanguage
      );

      const voiceRes = buildVoiceResultFromAnalysis(
        payload.transcript,
        validatedAnalysis,
        {
          fileName: selectedFile.name,
          fileSizeBytes: selectedFile.size,
          mimeType,
        }
      );
      setResult(voiceRes);
      onAnalysisComplete?.(voiceRes);
    } catch (err) {
      let msg = "Unable to transcribe and analyze the audio recording.";
      if (err instanceof DOMException && err.name === "AbortError") {
        msg =
          "Voice transcription and analysis timed out. Try a shorter audio clip or retry.";
      } else if (err instanceof Error) {
        msg = err.message;
      }
      setError(msg);
      setResult(null);
      onErrorNotify?.(msg);
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  async function analyzeSampleOrTranscript(
    text: string,
    label: string,
    useOfflineOnly = false
  ) {
    const trimmed = text.trim();
    if (!trimmed) return;

    setTranscriptDraft(trimmed);
    setShowTranscriptBox(true);
    setLoading(true);
    setError(null);

    if (useOfflineOnly) {
      const local = analyzeMessageLocally(trimmed, "Other", preferredLanguage);
      if (local) {
        const voiceRes = buildVoiceResultFromAnalysis(trimmed, local, {
          fileName: `${label} (offline transcript check)`,
          fileSizeBytes: new Blob([trimmed]).size,
          mimeType: "text/plain",
        });
        setResult(voiceRes);
        onAnalysisComplete?.(voiceRes);
      }
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 22000);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          channel: "Other",
          preferredLanguage,
        }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => null)) as
        | (Record<string, unknown> & { error?: string })
        | null;

      if (!response.ok || !payload) {
        throw new Error(
          payload?.error || `Server returned status ${response.status}.`
        );
      }

      const validated: ScamAnalysisResult = validateScamAnalysisResponse(
        payload,
        trimmed,
        "Other",
        "gemini",
        preferredLanguage
      );

      const voiceRes = buildVoiceResultFromAnalysis(trimmed, validated, {
        fileName: `${label} (transcript input)`,
        fileSizeBytes: new Blob([trimmed]).size,
        mimeType: "text/plain",
      });
      setResult(voiceRes);
      onAnalysisComplete?.(voiceRes);
    } catch (err) {
      let msg = "Could not analyze transcript with AI.";
      if (err instanceof DOMException && err.name === "AbortError") {
        msg = "Transcript analysis timed out.";
      } else if (err instanceof Error) {
        msg = err.message;
      }
      setError(msg);
      setResult(null);
      onErrorNotify?.(msg);
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  function handleReset() {
    setSelectedFile(null);
    setTranscriptDraft("");
    setResult(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleCopyVoiceReport() {
    if (!result) return;
    const lines = [
      `HelpBridge Voice Transcript Assessment (${result.analysis.risk_level} RISK · ${result.analysis.risk_score}/100)`,
      `Category: ${result.analysis.scam_category}`,
      `Limitation: Transcript-based analysis only (no deepfake voice-cloning detection).`,
      "",
      "Recommended Actions:",
      ...result.analysis.recommended_actions.map((s, i) => `${i + 1}. ${s}`),
    ];
    try {
      await navigator.clipboard?.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onErrorNotify?.("Clipboard access was blocked by the browser.");
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1c2940] pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-50">
            AI Voice Scam Assistant
          </h1>
          <p
            className={`text-slate-400 mt-1 ${
              easyRead ? "text-base" : "text-sm"
            }`}
          >
            Upload a suspicious call recording or voicemail to transcribe speech
            and detect urgent money requests, impersonation, secrecy, and
            manipulation.
          </p>
        </div>
        <span className="text-xs text-slate-400 tabular-nums">
          Max upload: 10 MB · Audio not stored
        </span>
      </div>

      {/* Explicit Deepfake vs Transcript Limitation Banner */}
      <div className="rounded-xl border border-[#2d3e57] bg-[#111c2d] p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-[#f5b83d] shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 leading-relaxed space-y-1">
          <div className="font-semibold text-slate-100">
            Scope notice: Transcript-based scam analysis (not acoustic deepfake
            detection)
          </div>
          <p>{SYNTHETIC_VOICE_LIMITATION}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Column: Audio Upload + Transcript Demo */}
        <div className="lg:col-span-5 rounded-xl border border-[#24344b] bg-[#111c2d] p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Mic className="w-4 h-4 text-[#f5b83d]" />
                Upload Call Recording
              </h2>
              <span className="text-xs text-slate-400 tabular-nums">
                Limit: 10 MB
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const dropped = e.dataTransfer.files?.[0] ?? null;
                handleFileSelection(dropped);
              }}
              className={`rounded-xl border border-dashed p-6 text-center transition-colors ${
                dragActive
                  ? "border-[#f5b83d] bg-[#1a2940]"
                  : "border-[#2f425e] bg-[#0b1322] hover:border-[#445e85]"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.webm,.ogg,.aac,.flac"
                onChange={(e) =>
                  handleFileSelection(e.target.files?.[0] ?? null)
                }
                className="sr-only"
                id="voice-audio-upload"
              />
              <Upload className="w-7 h-7 text-[#f5b83d] mx-auto" />
              <p className="text-sm font-medium text-slate-100 mt-3">
                Drop an audio file here, or browse
              </p>
              <p className="text-xs text-slate-400 mt-1">
                MP3, WAV, M4A, WEBM, OGG, AAC, FLAC · up to 10 MB
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 min-h-[42px] rounded-lg border border-[#324561] bg-[#162338] text-xs font-semibold text-slate-100 hover:border-[#f5b83d]/70 cursor-pointer"
              >
                Choose audio file
              </button>
            </div>

            {selectedFile && (
              <div className="rounded-lg border border-[#283a54] bg-[#0e1727] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileAudio className="w-4 h-4 text-[#f5b83d] shrink-0" />
                    <span className="text-xs font-medium text-slate-100 truncate">
                      {selectedFile.name}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400 tabular-nums shrink-0">
                    {formatBytes(selectedFile.size)}
                  </span>
                </div>
                {audioPreviewUrl && (
                  <audio
                    controls
                    src={audioPreviewUrl}
                    className="w-full h-9"
                  />
                )}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void runAudioAnalysis()}
                disabled={!selectedFile || loading}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#f5b83d] text-[#111827] text-sm font-semibold hover:bg-[#ffca5b] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {loading ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin" />
                    Transcribing & analyzing...
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" />
                    Transcribe & Analyze Audio
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={!selectedFile && !result && !error && !transcriptDraft}
                aria-label="Clear voice analysis"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#2a3b55] bg-[#152236] text-xs text-slate-300 hover:text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>

            {/* Privacy Notice */}
            <div className="rounded-lg border border-[#223249] bg-[#0d1626] p-3 flex items-start gap-2 text-[11px] text-slate-400 leading-relaxed">
              <LockKeyhole className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong className="text-slate-200">Privacy notice:</strong>{" "}
                Uploaded recordings are sent over HTTPS solely for speech
                transcription and scam-pattern evaluation, processed in memory,
                and never stored on our servers.
              </span>
            </div>
          </div>

          {/* Secondary Sample Transcripts / Direct Transcript Option */}
          <div className="border-t border-[#202f45] pt-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">
                Test with sample call transcripts
              </span>
              <button
                type="button"
                onClick={() => setShowTranscriptBox((v) => !v)}
                className="text-xs text-[#f5b83d] hover:underline whitespace-nowrap shrink-0"
              >
                {showTranscriptBox ? "Hide text input" : "Paste transcript"}
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {VOICE_SAMPLE_TRANSCRIPTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    void analyzeSampleOrTranscript(
                      sample.transcript,
                      sample.label,
                      false
                    )
                  }
                  className="text-left rounded-lg border border-[#26364c] bg-[#152236] px-3 py-2 text-xs text-slate-200 hover:border-[#f5b83d]/60 flex items-center justify-between gap-2"
                >
                  <span className="truncate">{sample.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#f5b83d] shrink-0" />
                </button>
              ))}
            </div>

            {showTranscriptBox && (
              <div className="space-y-2 pt-1">
                <textarea
                  rows={4}
                  value={transcriptDraft}
                  onChange={(e) => setTranscriptDraft(e.target.value)}
                  maxLength={4000}
                  placeholder="Paste a spoken call transcript if you already transcribed it..."
                  className="w-full rounded-lg border border-[#2a3a50] bg-[#0b1322] p-2.5 text-xs text-slate-100 placeholder:text-slate-500 leading-relaxed focus:border-[#f5b83d] focus:outline-none"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!transcriptDraft.trim() || loading}
                    onClick={() =>
                      void analyzeSampleOrTranscript(
                        transcriptDraft,
                        "Pasted transcript",
                        false
                      )
                    }
                    className="px-3 py-1.5 rounded-md bg-[#1f314d] text-xs font-medium text-slate-100 hover:bg-[#273d60] disabled:opacity-40"
                  >
                    Analyze transcript with AI
                  </button>
                  <button
                    type="button"
                    disabled={!transcriptDraft.trim() || loading}
                    onClick={() =>
                      void analyzeSampleOrTranscript(
                        transcriptDraft,
                        "Pasted transcript",
                        true
                      )
                    }
                    className="px-3 py-1.5 rounded-md border border-[#2c3d55] text-xs text-slate-300 hover:text-slate-100 disabled:opacity-40"
                  >
                    Offline transcript check
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Transcription & Voice Risk Assessment */}
        <div className="lg:col-span-7 rounded-xl border border-[#24344b] bg-[#111c2d] p-5 sm:p-6">
          {loading && (
            <div className="h-full flex flex-col justify-between gap-5 animate-pulse">
              <div className="space-y-4">
                <div className="h-28 rounded-xl bg-[#152236] border border-[#25344a]" />
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="h-16 rounded-lg bg-[#152236] border border-[#25344a]" />
                  <div className="h-16 rounded-lg bg-[#152236] border border-[#25344a]" />
                </div>
                <div className="h-28 rounded-lg bg-[#152236] border border-[#25344a]" />
              </div>
              <p className="text-xs text-slate-400">
                Transcribing speech and inspecting transcript for urgent money
                requests, impersonation, secrecy, and threats...
              </p>
            </div>
          )}

          {error && !loading && (
            <div className="h-full min-h-[340px] flex flex-col justify-center">
              <div className="rounded-xl border border-red-800/70 bg-red-950/30 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-red-300 shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base font-semibold text-red-100">
                      Voice analysis could not be completed
                    </h2>
                    <p className="text-sm text-red-200/90 leading-relaxed mt-1">
                      {error}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {selectedFile && (
                    <button
                      type="button"
                      onClick={() => void runAudioAnalysis()}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#f5b83d] text-[#111827] text-xs font-semibold hover:bg-[#ffca5b]"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry audio analysis
                    </button>
                  )}
                  {transcriptDraft.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        void analyzeSampleOrTranscript(
                          transcriptDraft,
                          "Sample transcript",
                          true
                        )
                      }
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#35465d] bg-[#17253a] text-slate-200 text-xs font-medium hover:bg-[#1e304b]"
                    >
                      Run offline transcript check instead
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {!result && !loading && !error && (
            <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center px-4 py-8 max-w-md mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-[#19283f] border border-[#2e415d] flex items-center justify-center text-[#f5b83d]">
                <Mic className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-semibold text-slate-100 mt-5">
                Voice transcript & scam report will appear here
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed mt-2">
                Upload a voicemail or recorded call on the left to transcribe it
                and check for urgent payment demands, impersonation, secrecy
                pressure, and threats.
              </p>
            </div>
          )}

          {result && !loading && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#233248] pb-3.5">
                <div>
                  <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[#f5b83d] font-medium">
                      <Sparkles className="w-3.5 h-3.5" />
                      {result.analysis.source === "gemini"
                        ? "Speech-to-Text + Gemini AI"
                        : "Offline Transcript Check"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{result.analysis.scam_category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate max-w-[200px]">
                      {result.file_name}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-slate-50 mt-1">
                    Voice Call Scam Assessment
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleCopyVoiceReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#30425c] bg-[#162338] text-xs font-medium text-slate-200 hover:border-[#f5b83d]/60 whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                      Copy safety steps
                    </>
                  )}
                </button>
              </div>

              <RiskGauge
                score={result.analysis.risk_score}
                riskLevel={result.analysis.risk_level}
                confidence={result.analysis.confidence}
                headlineVerdict={result.analysis.summary}
                scoreExplanation={result.analysis.explanation}
              />

              {/* Key Voice Scam Indicators (Money, Impersonation, Secrecy, Threats) */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-100">
                  Voice Call Manipulation Checks
                </h3>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {result.voice_pillars.map((pillar) => (
                    <div
                      key={pillar.label}
                      className={`rounded-lg border p-3 ${
                        pillar.detected
                          ? "border-amber-700/50 bg-[#172336]"
                          : "border-[#213046] bg-[#0e1727]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-100">
                          {pillar.label}
                        </span>
                        <span
                          className={`text-[11px] font-semibold uppercase tracking-wide shrink-0 ${
                            !pillar.detected
                              ? "text-slate-400"
                              : pillar.severity === "HIGH"
                                ? "text-red-300"
                                : "text-amber-300"
                          }`}
                        >
                          {pillar.detected
                            ? `Flagged (${pillar.severity})`
                            : "Not detected"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed mt-1">
                        {pillar.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Highlighted Transcript */}
              <HighlightedMessage
                text={result.transcript}
                phrases={result.analysis.suspicious_phrases}
              />

              {/* Synthetic Voice / Cloned Voice Limitation Notice */}
              <div className="rounded-lg border border-[#30415b] bg-[#0e1727] p-3.5 flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-[#f5b83d] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-100">
                    Deepfake / Cloned Voice Notice:{" "}
                  </span>
                  {result.synthetic_voice_limitation} Even if a caller sounds
                  familiar, hang up and call their saved official or family
                  number directly.
                </div>
              </div>

              {/* Safety Recommendations */}
              <div className="border-t border-[#233248] pt-4 space-y-3">
                <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Recommended Actions
                </h3>
                <ol className="space-y-2">
                  {result.analysis.recommended_actions.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 text-xs sm:text-sm text-slate-200 leading-relaxed"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#21314a] text-[#f5b83d] font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="flex-1">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
