import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Code2,
  Copy,
  ExternalLink,
  Info,
  Languages,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { ScamAnalysisResult } from "../types/scam";
import { LANGUAGE_OPTIONS } from "../data/multilingualData";
import { RiskGauge } from "./RiskGauge";
import { HighlightedMessage } from "./HighlightedMessage";

interface SafetyReportProps {
  result: ScamAnalysisResult | null;
  loading: boolean;
  error: string | null;
  hasInput: boolean;
  easyRead?: boolean;
  onRetryAi: () => void;
  onRunOfflineFallback: () => void;
  onOpenEmergencyGuide?: () => void;
}

export const SafetyReport: React.FC<SafetyReportProps> = ({
  result,
  loading,
  error,
  hasInput,
  easyRead = false,
  onRetryAi,
  onRunOfflineFallback,
  onOpenEmergencyGuide,
}) => {
  const [copied, setCopied] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const [showJson, setShowJson] = useState(false);

  async function handleCopySteps() {
    if (!result) return;
    const lines = [
      `HelpBridge Assessment (${result.risk_level} RISK · ${result.risk_score}/100 · Confidence: ${result.confidence})`,
      `Detected Language: ${result.detected_language}`,
      `Category: ${result.scam_category}`,
      `Summary (Simple English): ${result.summary}`,
      "",
      "Recommended Actions (Simple English):",
      ...result.recommended_actions.map((step, idx) => `${idx + 1}. ${step}`),
    ];

    if (result.preferred_language && result.preferred_language !== "English") {
      lines.push(
        "",
        `Guidance in ${result.preferred_language}: ${result.localized_summary}`,
        ...result.localized_actions.map((step, idx) => `${idx + 1}. ${step}`)
      );
    }

    lines.push("", `Verification Tip: ${result.verification_tip}`);
    try {
      await navigator.clipboard?.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore restricted clipboard permissions
    }
  }

  if (loading) {
    return (
      <div className="h-full flex flex-col justify-between gap-5 animate-pulse">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-5 w-44 rounded bg-[#1d2d45]" />
            <div className="h-5 w-28 rounded bg-[#1d2d45]" />
          </div>
          <div className="h-28 rounded-xl bg-[#152236] border border-[#25344a]" />
          <div className="h-24 rounded-lg bg-[#152236] border border-[#25344a]" />
          <div className="grid grid-cols-2 gap-2.5">
            <div className="h-12 rounded-lg bg-[#152236] border border-[#25344a]" />
            <div className="h-12 rounded-lg bg-[#152236] border border-[#25344a]" />
            <div className="h-12 rounded-lg bg-[#152236] border border-[#25344a]" />
            <div className="h-12 rounded-lg bg-[#152236] border border-[#25344a]" />
          </div>
        </div>
        <p className="text-xs text-slate-400">
          Evaluating all 8 scam dimensions and validating structured AI output...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full min-h-[360px] flex flex-col justify-center">
        <div className="rounded-xl border border-red-800/70 bg-red-950/30 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-red-300 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-semibold text-red-100">
                AI analysis could not be completed
              </h3>
              <p className="text-sm text-red-200/90 leading-relaxed mt-1">
                {error}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {hasInput && (
              <button
                type="button"
                onClick={onRetryAi}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#f5b83d] text-[#111827] text-xs font-semibold hover:bg-[#ffca5b] whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry AI analysis
              </button>
            )}
            {hasInput && (
              <button
                type="button"
                onClick={onRunOfflineFallback}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#35465d] bg-[#17253a] text-slate-200 text-xs font-medium hover:bg-[#1e304b] whitespace-nowrap shrink-0"
              >
                Run offline detection engine
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="h-full min-h-[360px] flex flex-col items-center justify-center text-center px-4 py-8 max-w-md mx-auto">
        <div className="w-14 h-14 rounded-2xl bg-[#19283f] border border-[#2e415d] flex items-center justify-center text-[#f5b83d]">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-semibold text-slate-100 mt-5">
          Your safety report will appear here
        </h3>
        <p className="text-sm text-slate-400 leading-relaxed mt-2">
          Paste any suspicious SMS, WhatsApp message, or email and select{" "}
          <span className="text-slate-200 font-medium">Analyze with AI</span> to
          evaluate 8 fraud dimensions, inspect flagged phrases, and review
          immediate safety actions.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 mt-6 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-full bg-[#22334b] text-[#f5b83d] inline-flex items-center justify-center font-semibold">
              1
            </span>
            Paste message
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-full bg-[#22334b] text-[#f5b83d] inline-flex items-center justify-center font-semibold">
              2
            </span>
            Inspect 8 checks
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-full bg-[#22334b] text-[#f5b83d] inline-flex items-center justify-center font-semibold">
              3
            </span>
            Verify safely
          </span>
        </div>
      </div>
    );
  }

  const preferredOption = LANGUAGE_OPTIONS.find(
    (l) => l.code === result.preferred_language
  );

  const coreJsonPreview = {
    risk_score: result.risk_score,
    risk_level: result.risk_level,
    scam_category: result.scam_category,
    detected_language: result.detected_language,
    detected_languages: result.detected_languages,
    is_mixed_language: result.is_mixed_language,
    preferred_language: result.preferred_language,
    summary: result.summary,
    localized_summary: result.localized_summary,
    detected_signals: result.detected_signals,
    suspicious_phrases: result.suspicious_phrases,
    explanation: result.explanation,
    recommended_actions: result.recommended_actions,
    localized_actions: result.localized_actions,
    confidence: result.confidence,
  };

  return (
    <div className="space-y-5">
      {/* Header Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#233248] pb-3.5">
        <div>
          <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[#f5b83d] font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              {result.source === "gemini"
                ? "Gemini AI Assessment"
                : "Offline Detection Engine"}
            </span>
            <span aria-hidden="true">·</span>
            <span>{result.channel}</span>
            <span aria-hidden="true">·</span>
            <span>Language: {result.detected_language}</span>
            <span aria-hidden="true">·</span>
            <span>Category: {result.scam_category}</span>
          </div>
          <h3
            className={`font-semibold text-slate-50 mt-1 ${
              easyRead ? "text-xl" : "text-lg"
            }`}
          >
            Safety Assessment Report
          </h3>
        </div>
        <button
          type="button"
          onClick={handleCopySteps}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg border border-[#30425c] bg-[#162338] text-xs sm:text-sm font-medium text-slate-200 hover:border-[#f5b83d]/60 whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              Copied steps
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-400" />
              Copy safety steps
            </>
          )}
        </button>
      </div>

      {/* Risk Gauge & Simple English Explanation */}
      <RiskGauge
        score={result.risk_score}
        riskLevel={result.risk_level}
        confidence={result.confidence}
        headlineVerdict={result.summary}
        scoreExplanation={result.explanation}
      />

      {/* Localized Guidance in Preferred Language */}
      {result.preferred_language !== "English" && (
        <div className="rounded-xl border border-[#324765] bg-[#142238] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4
              className={`font-semibold text-slate-50 flex items-center gap-2 ${
                easyRead ? "text-base" : "text-sm"
              }`}
            >
              <Languages className="w-4 h-4 text-[#f5b83d] shrink-0" />
              Guidance in{" "}
              {preferredOption
                ? `${preferredOption.nativeName} (${preferredOption.englishName})`
                : result.preferred_language}
            </h4>
            <span className="text-xs text-slate-400">
              Simple English appears below
            </span>
          </div>
          <p
            className={`font-medium text-slate-100 leading-relaxed ${
              easyRead ? "text-base" : "text-sm"
            }`}
          >
            {result.localized_summary}
          </p>
          <ol className="space-y-2 pt-1">
            {result.localized_actions.map((step, idx) => (
              <li
                key={idx}
                className={`flex items-start gap-3 text-slate-200 leading-relaxed ${
                  easyRead ? "text-base" : "text-xs sm:text-sm"
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-[#223450] text-[#f5b83d] font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  {idx + 1}
                </span>
                <span className="flex-1">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Language Detection & Indicators vs Certainty Notice */}
      <div className="rounded-lg border border-[#24344b] bg-[#0d1728] px-3.5 py-2.5 text-xs sm:text-sm text-slate-300 space-y-1.5">
        <div className="flex items-start gap-2">
          <Languages className="w-4 h-4 text-[#f5b83d] shrink-0 mt-0.5" />
          <span>
            <strong className="text-slate-100">
              Detected language: {result.detected_language}.
            </strong>{" "}
            {result.is_mixed_language
              ? "Mixed-language phrasing was analyzed directly in its original wording without relying on translation, with original suspicious phrases preserved below."
              : "Analyzed directly in its original language without relying on translation, with original suspicious phrases preserved below."}
          </span>
        </div>
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-[#f5b83d] shrink-0 mt-0.5" />
          <span>{result.indicator_notice}</span>
        </div>
      </div>

      {/* Interactive Phrase Highlighting (Original Script / Wording Preserved) */}
      <HighlightedMessage
        text={result.analyzed_text}
        phrases={result.suspicious_phrases}
        easyRead={easyRead}
      />

      {/* 8-Point Detection Matrix */}
      <div className="border-t border-[#233248] pt-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-slate-100">
            8-Dimension Threat Evaluation
          </h4>
          <span className="text-xs text-slate-400 tabular-nums">
            {result.dimension_checks.filter((d) => d.detected).length} of 8
            flagged
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          {result.dimension_checks.map((dim) => (
            <div
              key={dim.dimension}
              className={`rounded-lg border p-3 ${
                dim.detected
                  ? "border-amber-700/50 bg-[#172336]"
                  : "border-[#213046] bg-[#0e1727]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100">
                  {dim.dimension}
                </span>
                <span
                  className={`text-[11px] font-semibold uppercase tracking-wide shrink-0 ${
                    !dim.detected
                      ? "text-slate-400"
                      : dim.severity === "HIGH"
                        ? "text-red-300"
                        : dim.severity === "MEDIUM"
                          ? "text-amber-300"
                          : "text-sky-300"
                  }`}
                >
                  {dim.detected ? `Flagged (${dim.severity})` : "Not detected"}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed mt-1">
                {dim.finding}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Detected Signals Breakdown */}
      <div className="border-t border-[#233248] pt-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#f5b83d]" />
            Detected Warning Signals
          </h4>
          <span className="text-xs text-slate-400 tabular-nums">
            {result.detected_signals.length} signal
            {result.detected_signals.length === 1 ? "" : "s"}
          </span>
        </div>

        {result.detected_signals.length > 0 ? (
          <div className="divide-y divide-[#202e44]">
            {result.detected_signals.map((signal, idx) => (
              <div
                key={`${signal.title}-${idx}`}
                className="py-3 first:pt-1 last:pb-1 flex items-start gap-3"
              >
                <span
                  className={`mt-1 text-[11px] font-semibold uppercase tracking-wide shrink-0 ${
                    signal.severity === "HIGH"
                      ? "text-red-300"
                      : signal.severity === "MEDIUM"
                        ? "text-amber-300"
                        : "text-emerald-300"
                  }`}
                >
                  {signal.severity}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-100">
                    {signal.title}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      · {signal.dimension}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed mt-1">
                    {signal.explanation}
                  </p>
                  {signal.evidence && (
                    <p className="text-[11px] text-slate-400 mt-1">
                      Quoted from message: “{signal.evidence}”
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-emerald-300 py-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            No obvious warning signals detected in this text, though
            independent verification is still recommended.
          </div>
        )}
      </div>

      {/* Immediate Recommended Actions (Simple English) */}
      <div className="border-t border-[#233248] pt-4 space-y-3">
        <h4
          className={`font-semibold text-slate-100 flex items-center gap-2 ${
            easyRead ? "text-base" : "text-sm"
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Recommended Actions (Simple English)
        </h4>

        <ol className="space-y-2.5">
          {result.recommended_actions.map((step, idx) => (
            <li
              key={idx}
              className={`flex items-start gap-3 text-slate-200 leading-relaxed ${
                easyRead ? "text-base" : "text-xs sm:text-sm"
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-[#21314a] text-[#f5b83d] font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                {idx + 1}
              </span>
              <span className="flex-1">{step}</span>
            </li>
          ))}
        </ol>

        <div
          className={`rounded-lg border border-[#263852] bg-[#142034] p-3.5 text-slate-300 leading-relaxed ${
            easyRead ? "text-sm" : "text-xs"
          }`}
        >
          <span className="font-semibold text-slate-100">
            How to verify safely:{" "}
          </span>
          {result.verification_tip}
        </div>
      </div>

      {/* Emergency Containment + Structured JSON Inspector */}
      <div className="border-t border-[#233248] pt-3.5 space-y-2">
        <button
          type="button"
          onClick={() => setShowRecovery((prev) => !prev)}
          className="w-full flex items-center justify-between text-left text-xs font-semibold text-amber-200 hover:text-amber-100 py-1"
        >
          <span>Already clicked a link, shared an OTP, or sent money?</span>
          {showRecovery ? (
            <ChevronUp className="w-4 h-4 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" />
          )}
        </button>
        {showRecovery && (
          <div className="space-y-2 rounded-lg border border-amber-800/50 bg-amber-950/20 p-3.5">
            <ul className="space-y-2 text-xs text-slate-200 leading-relaxed list-disc pl-4">
              {result.if_already_responded.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <a
                href="https://cybercrime.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f5b83d] hover:underline"
              >
                Open National Cybercrime Reporting Portal
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {onOpenEmergencyGuide && (
                <button
                  type="button"
                  onClick={onOpenEmergencyGuide}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#93c5fd] hover:underline"
                >
                  Open step-by-step Emergency Fraud Response guide
                </button>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowJson((prev) => !prev)}
          className="w-full flex items-center justify-between text-left text-xs font-medium text-slate-400 hover:text-slate-200 py-1"
        >
          <span className="inline-flex items-center gap-1.5">
            <Code2 className="w-3.5 h-3.5" />
            Inspect validated JSON output
          </span>
          {showJson ? (
            <ChevronUp className="w-4 h-4 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" />
          )}
        </button>
        {showJson && (
          <pre className="rounded-lg border border-[#233248] bg-[#090f1b] p-3 text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed">
            {JSON.stringify(coreJsonPreview, null, 2)}
          </pre>
        )}
      </div>

      {/* Honest Uncertainty Notice */}
      <div className="flex items-start gap-2 text-[11px] text-slate-400 leading-relaxed border-t border-[#202e44] pt-3">
        <Info className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
        <span>{result.uncertainty_note}</span>
      </div>
    </div>
  );
};
