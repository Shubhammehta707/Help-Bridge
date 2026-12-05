import type {
  RiskLevel,
  ScamAnalysisResult,
  VoiceAnalysisResult,
  VoicePillarCheck,
} from "../types/scam.ts";

export const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/aac",
  "audio/flac",
]);

export const SYNTHETIC_VOICE_LIMITATION =
  "Transcript-Based Scam Analysis Only — No Deepfake Detection: HelpBridge transcribes spoken words and analyzes the transcript for threats, urgent payment demands, impersonation, and secrecy tactics. An audio deepfake detection model is not active, so this tool cannot reliably detect AI-cloned or synthetic voices.";

export const VOICE_SAMPLE_TRANSCRIPTS = [
  {
    id: "voice-family-emergency",
    label: "Family emergency call (sample transcript)",
    transcript:
      "Hello, it's me, I had an accident on the highway and my phone broke so I'm calling from a stranger's number. Please don't tell Mom or call my old phone. Transfer ₹25,000 urgently to this UPI ID right now so the hospital can admit me.",
  },
  {
    id: "voice-digital-arrest",
    label: "Fake CBI officer call (sample transcript)",
    transcript:
      "This is Inspector Sharma from the CBI Cyber Cell. Your Aadhaar number is linked to a money-laundering parcel seized at customs. Stay on this call, do not disconnect, and keep this confidential while you transfer ₹50,000 to our RBI verification account or an arrest warrant will be issued.",
  },
];

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function normalizeAudioMimeType(rawMime: string, fileName: string): string {
  const clean = rawMime.split(";")[0].trim().toLowerCase();
  if (ALLOWED_AUDIO_MIME_TYPES.has(clean)) {
    return clean === "audio/mp3" ? "audio/mpeg" : clean;
  }
  const lowerName = fileName.toLowerCase();
  if (lowerName.endsWith(".mp3")) return "audio/mpeg";
  if (lowerName.endsWith(".wav")) return "audio/wav";
  if (lowerName.endsWith(".webm")) return "audio/webm";
  if (lowerName.endsWith(".ogg")) return "audio/ogg";
  if (lowerName.endsWith(".m4a") || lowerName.endsWith(".mp4")) return "audio/mp4";
  if (lowerName.endsWith(".aac")) return "audio/aac";
  if (lowerName.endsWith(".flac")) return "audio/flac";
  return clean;
}

export function buildVoicePillars(
  analysis: ScamAnalysisResult
): VoicePillarCheck[] {
  const lowerText = analysis.analyzed_text.toLowerCase();
  const findDim = (name: string) =>
    analysis.dimension_checks.find((d) => d.dimension === name);

  const moneyDim = findDim("Financial requests");
  const impersonationDim = findDim("Sender impersonation");
  const authorityDim = findDim("Fake authority claims");
  const psychDim = findDim("Psychological manipulation");
  const urgencyDim = findDim("Artificial urgency");
  const socialDim = findDim("Social engineering techniques");

  const urgencyMatched = Boolean(urgencyDim?.detected);
  const moneyDetected = Boolean(moneyDim?.detected);
  const urgentMoneySeverity: RiskLevel =
    moneyDetected && urgencyMatched
      ? "HIGH"
      : moneyDim?.severity ?? "LOW";

  const impersonationDetected = Boolean(
    impersonationDim?.detected || authorityDim?.detected
  );
  const impersonationSeverity: RiskLevel =
    authorityDim?.severity === "HIGH" || impersonationDim?.severity === "HIGH"
      ? "HIGH"
      : impersonationDetected
        ? "MEDIUM"
        : "LOW";

  const secrecyCueInText =
    /(don't tell|do not tell|keep this (secret|confidential|between us)|don't call|do not call|do not disconnect|stay on this call)/i.test(
      lowerText
    );
  const secrecySignalInList = analysis.detected_signals.some((s) =>
    /(secret|secrecy|confidential|isolat|disconnect|don't tell|do not tell)/i.test(
      `${s.title} ${s.explanation}`
    )
  );
  const secrecyDetected = secrecyCueInText || secrecySignalInList;

  const manipulationDetected = Boolean(
    psychDim?.detected || socialDim?.detected || urgencyDim?.detected
  );
  const manipulationSeverity: RiskLevel =
    psychDim?.severity === "HIGH" || socialDim?.severity === "HIGH"
      ? "HIGH"
      : manipulationDetected
        ? "MEDIUM"
        : "LOW";

  return [
    {
      label: "Urgent money requests",
      detected: moneyDetected,
      severity: urgentMoneySeverity,
      detail: moneyDetected
        ? moneyDim?.finding ||
          "The transcript requests money, transfers, or urgent fees."
        : "No direct urgent money or payment request identified in the transcript.",
    },
    {
      label: "Impersonation claims",
      detected: impersonationDetected,
      severity: impersonationSeverity,
      detail: impersonationDetected
        ? authorityDim?.detected
          ? authorityDim.finding
          : impersonationDim?.finding ||
            "The speaker claims an official role, institution, or personal identity."
        : "No clear authority or personal impersonation claim identified in the transcript.",
    },
    {
      label: "Requests for secrecy",
      detected: secrecyDetected,
      severity: secrecyDetected ? "HIGH" : "LOW",
      detail: secrecyDetected
        ? "Detected instructions to stay silent, not hang up, or avoid verifying with family or known numbers."
        : "No explicit secrecy or isolation demand detected in the transcript.",
    },
    {
      label: "Threats & manipulation",
      detected: manipulationDetected,
      severity: manipulationSeverity,
      detail: manipulationDetected
        ? psychDim?.finding ||
          socialDim?.finding ||
          urgencyDim?.finding ||
          "Detected emotional pressure, threats, or artificial urgency."
        : "No strong intimidation or manipulation cues identified in the transcript.",
    },
  ];
}

export function buildVoiceResultFromAnalysis(
  transcript: string,
  analysis: ScamAnalysisResult,
  fileMeta: { fileName: string; fileSizeBytes: number; mimeType: string }
): VoiceAnalysisResult {
  return {
    transcript,
    analysis,
    voice_pillars: buildVoicePillars(analysis),
    deepfake_detection_available: false,
    synthetic_voice_limitation: SYNTHETIC_VOICE_LIMITATION,
    file_name: fileMeta.fileName,
    file_size_bytes: fileMeta.fileSizeBytes,
    mime_type: fileMeta.mimeType,
  };
}
