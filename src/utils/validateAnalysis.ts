import {
  ANALYSIS_DIMENSIONS,
  type AnalysisDimension,
  type DetectedSignal,
  type DimensionCheck,
  type MessageChannel,
  type RiskLevel,
  type ScamAnalysisResult,
  type ScamCategory,
  type SupportedLanguage,
  type SuspiciousPhrase,
} from "../types/scam.ts";
import {
  LOCALIZED_SAFETY_COPY,
  VALID_LANGUAGES,
  detectLanguagesAndScripts,
} from "../data/multilingualData.ts";

const VALID_CATEGORIES: ScamCategory[] = [
  "Banking Fraud",
  "Fake KYC",
  "Digital Arrest",
  "Phishing",
  "Courier Scam",
  "Fake Job",
  "Investment Fraud",
  "Impersonation",
  "Other Scam Pattern",
  "No Clear Scam Pattern",
];

const VALID_CHANNELS: MessageChannel[] = ["WhatsApp", "SMS", "Email", "Other"];

export function normalizePreferredLanguage(value: unknown): SupportedLanguage {
  if (typeof value === "string") {
    const trimmed = value.trim().toLowerCase();
    const matched = VALID_LANGUAGES.find((lang) => lang.toLowerCase() === trimmed);
    if (matched) return matched;
  }
  return "English";
}

export function deriveRiskLevelFromScore(score: number): RiskLevel {
  if (score >= 65) return "HIGH";
  if (score >= 30) return "MEDIUM";
  return "LOW";
}

export function normalizeRiskLevel(value: unknown, scoreFallback: number): RiskLevel {
  const upper = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (upper === "LOW" || upper === "MEDIUM" || upper === "HIGH") {
    return upper;
  }
  return deriveRiskLevelFromScore(scoreFallback);
}

export function normalizeScamCategory(value: unknown): ScamCategory {
  if (typeof value === "string") {
    const trimmed = value.trim();
    const matched = VALID_CATEGORIES.find(
      (c) => c.toLowerCase() === trimmed.toLowerCase()
    );
    if (matched) return matched;
  }
  return "Other Scam Pattern";
}

export function normalizeDimension(value: unknown): AnalysisDimension {
  if (typeof value === "string") {
    const trimmed = value.trim().toLowerCase();
    const exact = ANALYSIS_DIMENSIONS.find((d) => d.toLowerCase() === trimmed);
    if (exact) return exact;

    if (trimmed.includes("impersonat")) return "Sender impersonation";
    if (trimmed.includes("psycholog") || trimmed.includes("fear")) {
      return "Psychological manipulation";
    }
    if (trimmed.includes("urgen")) return "Artificial urgency";
    if (
      trimmed.includes("financ") ||
      trimmed.includes("money") ||
      trimmed.includes("payment")
    ) {
      return "Financial requests";
    }
    if (
      trimmed.includes("otp") ||
      trimmed.includes("pin") ||
      trimmed.includes("password") ||
      trimmed.includes("credential")
    ) {
      return "OTP, PIN and password harvesting";
    }
    if (trimmed.includes("link") || trimmed.includes("url")) {
      return "Suspicious links";
    }
    if (trimmed.includes("authority") || trimmed.includes("police") || trimmed.includes("cbi")) {
      return "Fake authority claims";
    }
  }
  return "Social engineering techniques";
}

/**
 * Finds exact verbatim casing in the source text to prevent fabricated quotes.
 * Returns null if the phrase does not actually exist in sourceText.
 */
export function findVerbatimInText(
  sourceText: string,
  candidate: string
): string | null {
  const clean = candidate.trim();
  if (clean.length < 2) return null;
  const idx = sourceText.toLowerCase().indexOf(clean.toLowerCase());
  if (idx === -1) return null;
  return sourceText.slice(idx, idx + clean.length);
}

function sanitizeAbsoluteSafetyClaims(text: string): string {
  return text
    .replace(/\b100%\s*(safe|legitimate|genuine|scam|fraud)\b/gi, "indicative")
    .replace(/\bguaranteed\s+safe\b/gi, "no obvious scam indicators detected")
    .replace(/\bconfirmed\s+fraud\b/gi, "strong scam indicators")
    .replace(/\bdefinitely\s+safe\b/gi, "appears low risk based on current text")
    .replace(/\bcompletely\s+safe\b/gi, "no clear warning signs matched");
}

/**
 * Validates and normalizes an AI or local analysis payload before display.
 * Throws if the payload is structurally invalid.
 */
export function validateScamAnalysisResponse(
  rawPayload: unknown,
  originalMessage: string,
  channel: MessageChannel,
  source: "gemini" | "local",
  preferredLanguage: SupportedLanguage = "English"
): ScamAnalysisResult {
  if (!rawPayload || typeof rawPayload !== "object") {
    throw new Error("Analysis response was not a valid JSON object.");
  }

  const data = rawPayload as Record<string, unknown>;
  const trimmedMessage = originalMessage.trim();
  if (!trimmedMessage) {
    throw new Error("Cannot validate analysis against an empty message.");
  }

  const numericScore = Number(data.risk_score);
  if (!Number.isFinite(numericScore)) {
    throw new Error("Analysis response contained an invalid risk_score.");
  }

  const risk_score = Math.max(0, Math.min(100, Math.round(numericScore)));
  // Always derive risk_level deterministically from risk_score (0-29 LOW, 30-64 MEDIUM, 65-100 HIGH)
  // so contradictory AI labels never mismatch the displayed numeric risk gauge.
  const risk_level = deriveRiskLevelFromScore(risk_score);
  const confidence = normalizeRiskLevel(data.confidence, 50);
  const scam_category = normalizeScamCategory(data.scam_category);

  const safeChannel: MessageChannel = VALID_CHANNELS.includes(channel)
    ? channel
    : "Other";

  // Validate suspicious_phrases strictly against originalMessage (never invent evidence)
  const rawPhrases = Array.isArray(data.suspicious_phrases)
    ? data.suspicious_phrases
    : [];
  const seenPhrases = new Set<string>();
  const suspicious_phrases: SuspiciousPhrase[] = [];

  for (const item of rawPhrases) {
    if (typeof item === "string") {
      const exact = findVerbatimInText(trimmedMessage, item);
      if (exact && !seenPhrases.has(exact.toLowerCase())) {
        seenPhrases.add(exact.toLowerCase());
        suspicious_phrases.push({
          phrase: exact,
          dimension: "Social engineering techniques",
          severity: risk_level,
          reason: "Flagged in message text as a potential manipulation or risk cue.",
        });
      }
      continue;
    }

    if (item && typeof item === "object") {
      const rec = item as Record<string, unknown>;
      const rawPhrase = typeof rec.phrase === "string" ? rec.phrase : "";
      const exact = findVerbatimInText(trimmedMessage, rawPhrase);
      if (exact && !seenPhrases.has(exact.toLowerCase())) {
        seenPhrases.add(exact.toLowerCase());
        suspicious_phrases.push({
          phrase: exact,
          dimension: normalizeDimension(rec.dimension),
          severity: normalizeRiskLevel(rec.severity, risk_score),
          reason:
            typeof rec.reason === "string" && rec.reason.trim()
              ? sanitizeAbsoluteSafetyClaims(rec.reason.trim())
              : "Flagged as a suspicious indicator in this message.",
        });
      }
    }
  }

  // Validate detected_signals and strip any fabricated evidence quotes
  const rawSignals = Array.isArray(data.detected_signals)
    ? data.detected_signals
    : [];
  const detected_signals: DetectedSignal[] = [];

  for (const item of rawSignals) {
    if (typeof item === "string" && item.trim()) {
      detected_signals.push({
        dimension: normalizeDimension(item),
        title: item.trim(),
        severity: risk_level,
        evidence: "",
        explanation: "Detected as a suspicious indicator in the submitted message.",
      });
      continue;
    }

    if (item && typeof item === "object") {
      const rec = item as Record<string, unknown>;
      const title =
        typeof rec.title === "string" && rec.title.trim()
          ? rec.title.trim()
          : "";
      const explanation =
        typeof rec.explanation === "string" && rec.explanation.trim()
          ? sanitizeAbsoluteSafetyClaims(rec.explanation.trim())
          : "";

      if (!title && !explanation) continue;

      const rawEvidence =
        typeof rec.evidence === "string" ? rec.evidence : "";
      const verifiedEvidence = rawEvidence
        ? findVerbatimInText(trimmedMessage, rawEvidence) ?? ""
        : "";

      detected_signals.push({
        dimension: normalizeDimension(rec.dimension ?? title),
        title: title || "Suspicious indicator",
        severity: normalizeRiskLevel(rec.severity, risk_score),
        evidence: verifiedEvidence,
        explanation:
          explanation ||
          "Review this indicator carefully before replying or taking action.",
      });
    }
  }

  // Validate all 8 dimensions so the breakdown is always complete & honest
  const rawDimensions = Array.isArray(data.dimension_checks)
    ? data.dimension_checks
    : [];
  const dimMap = new Map<AnalysisDimension, DimensionCheck>();

  for (const item of rawDimensions) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const dim = normalizeDimension(rec.dimension);
    const detected = Boolean(rec.detected);
    const severity = detected
      ? normalizeRiskLevel(rec.severity, risk_score)
      : "LOW";
    const finding =
      typeof rec.finding === "string" && rec.finding.trim()
        ? sanitizeAbsoluteSafetyClaims(rec.finding.trim())
        : detected
          ? "Indicators present in the submitted message."
          : "No clear indicator observed in this text.";
    dimMap.set(dim, { dimension: dim, detected, severity, finding });
  }

  const dimension_checks: DimensionCheck[] = ANALYSIS_DIMENSIONS.map((dim) => {
    const existing = dimMap.get(dim);
    if (existing) return existing;

    const matchingSignal = detected_signals.find((s) => s.dimension === dim);
    if (matchingSignal) {
      return {
        dimension: dim,
        detected: true,
        severity: matchingSignal.severity,
        finding: matchingSignal.explanation,
      };
    }

    return {
      dimension: dim,
      detected: false,
      severity: "LOW",
      finding: "No clear indicator observed in this text.",
    };
  });

  const rawActions = Array.isArray(data.recommended_actions)
    ? data.recommended_actions
    : [];
  const recommended_actions = rawActions
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        return typeof rec.step === "string" ? rec.step.trim() : "";
      }
      return "";
    })
    .filter((s) => s.length > 0)
    .slice(0, 6);

  if (recommended_actions.length === 0) {
    recommended_actions.push(
      "Do not click links, reply, or transfer money until you verify the request through an official, independent channel."
    );
  }

  const rawSummary =
    typeof data.summary === "string" && data.summary.trim()
      ? sanitizeAbsoluteSafetyClaims(data.summary.trim())
      : risk_level === "HIGH"
        ? `Strong ${scam_category.toLowerCase()} indicators detected`
        : risk_level === "MEDIUM"
          ? "Suspicious indicators found — verify before acting"
          : "No obvious scam indicators found, stay cautious";

  const rawExplanation =
    typeof data.explanation === "string" && data.explanation.trim()
      ? sanitizeAbsoluteSafetyClaims(data.explanation.trim())
      : `Assigned an indicative risk score of ${risk_score}/100 (${risk_level}) based on the detected message signals and manipulation cues.`;

  const indicator_notice =
    risk_level === "HIGH"
      ? "Suspicious indicators detected — do not treat as safe until independently verified."
      : risk_level === "MEDIUM"
        ? "Mixed or moderate warning indicators detected — pause and verify independently."
        : "No strong indicators detected, which does not guarantee the message is safe.";

  const uncertainty_note =
    typeof data.uncertainty_note === "string" && data.uncertainty_note.trim()
      ? sanitizeAbsoluteSafetyClaims(data.uncertainty_note.trim())
      : "Automated risk analysis identifies suspicious patterns and indicators—not confirmed fraud or guaranteed safety. Scammers regularly disguise wording, so always verify via official apps or known phone numbers.";

  const if_already_responded = Array.isArray(data.if_already_responded)
    ? data.if_already_responded
        .filter((s): s is string => typeof s === "string" && Boolean(s.trim()))
        .slice(0, 5)
    : [
        "Contact your bank immediately using the official number on your card or inside your banking app to block cards or UPI.",
        "Change compromised passwords and enable two-factor authentication from a clean device.",
        "Report the incident promptly at cybercrime.gov.in or helpline 1930 (India) / your local cybercrime authority.",
      ];

  const verification_tip =
    typeof data.verification_tip === "string" && data.verification_tip.trim()
      ? sanitizeAbsoluteSafetyClaims(data.verification_tip.trim())
      : "Never use links, QR codes, or phone numbers inside the message to verify it. Open the official app or dial the official number independently.";

  const safePreferred = normalizePreferredLanguage(
    preferredLanguage ?? data.preferred_language
  );
  const scriptDetection = detectLanguagesAndScripts(trimmedMessage);

  const aiLanguages = Array.isArray(data.detected_languages)
    ? data.detected_languages
        .filter((item): item is string => typeof item === "string")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const mergedLanguages: string[] = [];
  const seenLangs = new Set<string>();
  for (const lang of [...scriptDetection.detected_languages, ...aiLanguages]) {
    const clean = lang.replace(/\s*\(mixed\)\s*/i, "").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seenLangs.has(key)) {
      seenLangs.add(key);
      mergedLanguages.push(clean);
    }
  }
  if (mergedLanguages.length === 0) {
    mergedLanguages.push("English");
  }

  const is_mixed_language =
    Boolean(data.is_mixed_language) ||
    scriptDetection.is_mixed_language ||
    mergedLanguages.length > 1;

  const detected_language =
    typeof data.detected_language === "string" && data.detected_language.trim()
      ? is_mixed_language &&
        !data.detected_language.toLowerCase().includes("mixed") &&
        mergedLanguages.length > 1
        ? `${mergedLanguages.join(" + ")} (Mixed)`
        : data.detected_language.trim()
      : is_mixed_language
        ? `${mergedLanguages.join(" + ")} (Mixed)`
        : mergedLanguages[0];

  const localizedFallback = LOCALIZED_SAFETY_COPY[safePreferred];
  const fallbackLocalizedSummary =
    safePreferred === "English"
      ? rawSummary
      : risk_level === "HIGH"
        ? localizedFallback.highSummary
        : risk_level === "MEDIUM"
          ? localizedFallback.mediumSummary
          : localizedFallback.lowSummary;

  const localized_summary =
    typeof data.localized_summary === "string" && data.localized_summary.trim()
      ? sanitizeAbsoluteSafetyClaims(data.localized_summary.trim())
      : fallbackLocalizedSummary;

  const rawLocalizedActions = Array.isArray(data.localized_actions)
    ? data.localized_actions
        .filter((s): s is string => typeof s === "string" && Boolean(s.trim()))
        .map((s) => sanitizeAbsoluteSafetyClaims(s.trim()))
        .slice(0, 6)
    : [];

  const fallbackLocalizedActions =
    safePreferred === "English"
      ? recommended_actions
      : risk_level === "HIGH"
        ? localizedFallback.actionsHigh
        : risk_level === "MEDIUM"
          ? localizedFallback.actionsMedium
          : localizedFallback.actionsLow;

  const localized_actions =
    rawLocalizedActions.length > 0
      ? rawLocalizedActions
      : fallbackLocalizedActions;

  return {
    risk_score,
    risk_level,
    scam_category,
    summary: rawSummary,
    detected_signals,
    suspicious_phrases,
    explanation: rawExplanation,
    recommended_actions,
    confidence,
    dimension_checks,
    indicator_notice,
    uncertainty_note,
    if_already_responded,
    verification_tip,
    detected_language,
    detected_languages: mergedLanguages,
    is_mixed_language,
    preferred_language: safePreferred,
    localized_summary,
    localized_actions,
    source,
    analyzed_at:
      typeof data.analyzed_at === "string" && data.analyzed_at
        ? data.analyzed_at
        : new Date().toISOString(),
    channel: safeChannel,
    analyzed_text: trimmedMessage,
  };
}
