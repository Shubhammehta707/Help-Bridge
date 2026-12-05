import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Info,
  Link2,
  Lock,
  LockOpen,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  URL_EXAMPLES,
  analyzeUrlLocally,
  parseSafeUrl,
  validateUrlAnalysisResponse,
} from "../utils/urlAnalyzer";
import type {
  UrlAnalysisResult,
  UrlDomainInfo,
  UrlExampleScenario,
} from "../types/scam";
import { RiskGauge } from "./RiskGauge";

const CLIENT_TIMEOUT_MS = 22000;

interface UrlAnalyzerProps {
  easyRead?: boolean;
  initialResult?: UrlAnalysisResult | null;
  onAnalysisComplete?: (result: UrlAnalysisResult) => void;
  onErrorNotify?: (message: string) => void;
}

interface ParsedUrlApiResponse {
  ok: boolean;
  status: number;
  contentType: string;
  payload: Record<string, unknown> & {
    error?: string;
    code?: string;
    domain_info?: UrlDomainInfo;
  };
}

async function parseUrlApiResponse(
  response: Response
): Promise<ParsedUrlApiResponse> {
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  const rawText = await response.text();
  const trimmed = rawText.trim();

  if (!trimmed) {
    console.error("[HelpBridge URL Analyzer] Empty HTTP response from /api/analyze-url", {
      status: response.status,
      contentType,
    });
    throw new Error(
      `URL analysis server returned an empty response (HTTP ${response.status}).`
    );
  }

  const looksLikeHtml =
    contentType.includes("text/html") ||
    /^<(?:!doctype|html|head|body)\b/i.test(trimmed);

  if (looksLikeHtml) {
    console.error(
      "[HelpBridge URL Analyzer] Received HTML instead of JSON from /api/analyze-url",
      {
        status: response.status,
        contentType,
        bodyPreview: trimmed.slice(0, 200),
      }
    );
    throw new Error(
      `The API endpoint returned an HTML page instead of JSON (HTTP ${response.status}). This indicates a routing or proxy fallback issue.`
    );
  }

  if (!contentType.includes("application/json") && !contentType.includes("+json")) {
    console.error(
      "[HelpBridge URL Analyzer] Expected JSON from /api/analyze-url",
      {
        status: response.status,
        contentType,
        bodyPreview: trimmed.slice(0, 200),
      }
    );
    throw new Error(
      `The URL analysis API returned an unexpected content type (HTTP ${response.status}).`
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (parseErr) {
    console.error(
      "[HelpBridge URL Analyzer] Failed to parse response text as JSON",
      {
        status: response.status,
        contentType,
        bodyPreview: trimmed.slice(0, 200),
        parseError: parseErr instanceof Error ? parseErr.message : String(parseErr),
      }
    );
    throw new Error(
      `Server returned invalid JSON (HTTP ${response.status}). Check developer console logs for the response preview.`
    );
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    console.error(
      "[HelpBridge URL Analyzer] Parsed JSON was not an object",
      { status: response.status, parsedType: typeof parsed }
    );
    throw new Error(
      `Server returned an unexpected JSON structure (HTTP ${response.status}).`
    );
  }

  return {
    ok: response.ok,
    status: response.status,
    contentType,
    payload: parsed as Record<string, unknown> & {
      error?: string;
      code?: string;
      domain_info?: UrlDomainInfo;
    },
  };
}

export const UrlAnalyzer: React.FC<UrlAnalyzerProps> = ({
  easyRead = false,
  initialResult = null,
  onAnalysisComplete,
  onErrorNotify,
}) => {
  const [urlInput, setUrlInput] = useState(initialResult?.submitted_url ?? "");
  const [result, setResult] = useState<UrlAnalysisResult | null>(initialResult);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiFallbackError, setAiFallbackError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const requestIdRef = useRef(0);
  const inFlightRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (initialResult) {
      setUrlInput(initialResult.submitted_url);
      setResult(initialResult);
      setError(null);
      setAiFallbackError(null);
    }
  }, [initialResult]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  async function runAiUrlAnalysis(overrideUrl?: string) {
    if (inFlightRef.current) {
      return;
    }

    const targetUrl = (overrideUrl ?? urlInput).trim();
    if (!targetUrl) {
      const msg = "Please paste a website URL to analyze.";
      setError(msg);
      setAiFallbackError(null);
      setResult(null);
      return;
    }

    // Validate URL structure first so invalid inputs (e.g. javascript:, spaces, non-domains, >4096 chars)
    // produce a clean validation error instead of triggering offline fallback scoring.
    let parsedLocalInfo: UrlDomainInfo;
    try {
      parsedLocalInfo = parseSafeUrl(targetUrl);
    } catch (validationErr) {
      const validationMsg =
        validationErr instanceof Error
          ? validationErr.message
          : "That does not appear to be a valid web URL.";
      console.warn("[HelpBridge URL Analyzer] Invalid URL input rejected:", {
        reason: validationMsg,
      });
      setError(validationMsg);
      setAiFallbackError(null);
      setResult(null);
      onErrorNotify?.(validationMsg);
      return;
    }

    inFlightRef.current = true;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const currentRequestId = ++requestIdRef.current;
    let timedOut = false;

    setLoading(true);
    setError(null);
    setAiFallbackError(null);

    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CLIENT_TIMEOUT_MS);

    let capturedDomainInfo: UrlDomainInfo | null = null;

    try {
      console.info("[HelpBridge URL Analyzer] Starting AI URL inspection:", {
        hostname: parsedLocalInfo.hostname,
        scheme: parsedLocalInfo.scheme,
      });

      const response = await fetch("/api/analyze-url", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ url: targetUrl }),
        signal: controller.signal,
      });

      const parsedResponse = await parseUrlApiResponse(response);
      const { payload } = parsedResponse;

      if (payload.domain_info && typeof payload.domain_info === "object") {
        capturedDomainInfo = payload.domain_info;
      }

      if (!parsedResponse.ok) {
        const serverErrMsg =
          typeof payload.error === "string" && payload.error.trim()
            ? payload.error.trim()
            : `URL AI analysis failed with HTTP ${parsedResponse.status}.`;
        console.error("[HelpBridge URL Analyzer] Server returned error status:", {
          status: parsedResponse.status,
          code: payload.code,
          error: serverErrMsg,
        });
        throw new Error(serverErrMsg);
      }

      if (typeof payload.error === "string" && payload.error.trim()) {
        throw new Error(payload.error.trim());
      }
      if (payload.error && typeof payload.error === "object") {
        const apiError = payload.error as Record<string, unknown>;
        const apiErrorMessage =
          typeof apiError.message === "string" && apiError.message.trim()
            ? apiError.message.trim()
            : "The URL analysis API returned an error payload despite a successful HTTP status.";
        throw new Error(apiErrorMessage);
      }

      if (
        payload.ok === false ||
        payload.success === false ||
        payload.status === "error"
      ) {
        throw new Error(
          typeof payload.message === "string" && payload.message.trim()
            ? payload.message.trim()
            : "The URL analysis API reported a failure despite a successful HTTP status."
        );
      }

      const rawPromptFeedback = payload.promptFeedback as
        | { blockReason?: unknown }
        | undefined;
      if (typeof rawPromptFeedback?.blockReason === "string" && rawPromptFeedback.blockReason) {
        throw new Error(
          `AI prompt was blocked (${rawPromptFeedback.blockReason}).`
        );
      }

      if (Array.isArray(payload.candidates)) {
        const firstCand = payload.candidates[0] as
          | { finishReason?: unknown }
          | undefined;
        if (payload.candidates.length === 0) {
          throw new Error("AI response contained no candidate output.");
        }
        if (
          typeof firstCand?.finishReason === "string" &&
          ["SAFETY", "RECITATION", "BLOCKLIST", "PROHIBITED_CONTENT"].includes(
            firstCand.finishReason
          )
        ) {
          throw new Error(
            `AI candidate was blocked (${firstCand.finishReason}).`
          );
        }
      }

      const domainInfo = capturedDomainInfo ?? parsedLocalInfo;
      const validated = validateUrlAnalysisResponse(
        payload,
        targetUrl,
        domainInfo,
        "gemini"
      );

      if (requestIdRef.current !== currentRequestId) return;

      console.info("[HelpBridge URL Analyzer] Gemini AI URL analysis complete:", {
        hostname: validated.domain_info.hostname,
        riskScore: validated.risk_score,
        riskLevel: validated.risk_level,
      });

      setResult(validated);
      setAiFallbackError(null);
      setError(null);
      onAnalysisComplete?.(validated);
    } catch (err) {
      if (requestIdRef.current !== currentRequestId) {
        return;
      }

      // If aborted intentionally by a newer user action (not timeout), stop silently
      if (
        err instanceof DOMException &&
        err.name === "AbortError" &&
        !timedOut
      ) {
        return;
      }

      let messageText = "Unable to complete URL AI analysis.";
      if (timedOut || (err instanceof DOMException && err.name === "AbortError")) {
        messageText =
          "URL AI analysis timed out while waiting for the server.";
      } else if (err instanceof TypeError) {
        messageText =
          "Network error reaching the URL analysis server. Check your connection and retry.";
      } else if (err instanceof Error && err.message.trim()) {
        messageText = err.message.trim();
      }

      console.warn(
        "[HelpBridge URL Analyzer] AI URL analysis failed; switching automatically to Offline URL Analyzer.",
        {
          hostname: parsedLocalInfo.hostname,
          reason: messageText,
        }
      );

      try {
        const fallbackResult = analyzeUrlLocally(
          targetUrl,
          capturedDomainInfo ?? parsedLocalInfo
        );
        setAiFallbackError(messageText);
        setError(null);
        setResult(fallbackResult);
        onAnalysisComplete?.(fallbackResult);
        onErrorNotify?.(
          `AI analysis unavailable (${messageText}) — switched automatically to Offline URL Analyzer.`
        );
      } catch (offlineErr) {
        const offlineMsg =
          offlineErr instanceof Error ? offlineErr.message : messageText;
        setError(offlineMsg);
        setAiFallbackError(null);
        setResult(null);
        onErrorNotify?.(offlineMsg);
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (requestIdRef.current === currentRequestId) {
        inFlightRef.current = false;
        setLoading(false);
      }
    }
  }

  function runOfflineUrlAnalysis(
    overrideUrl?: string,
    existingDomainInfo?: UrlDomainInfo | null
  ) {
    const targetUrl = (overrideUrl ?? urlInput).trim();
    if (!targetUrl) {
      setError("Please paste a website URL to analyze.");
      setAiFallbackError(null);
      setResult(null);
      return;
    }

    abortControllerRef.current?.abort();
    inFlightRef.current = false;
    requestIdRef.current++;
    setLoading(false);

    try {
      const localResult = analyzeUrlLocally(
        targetUrl,
        existingDomainInfo ?? undefined
      );
      setError(null);
      setAiFallbackError(null);
      setResult(localResult);
      onAnalysisComplete?.(localResult);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "That does not look like a valid web URL.";
      setResult(null);
      setAiFallbackError(null);
      setError(msg);
      onErrorNotify?.(msg);
    }
  }

  function loadUrlExample(example: UrlExampleScenario) {
    if (inFlightRef.current) return;
    setUrlInput(example.url);
    void runAiUrlAnalysis(example.url);
  }

  function handleClear() {
    abortControllerRef.current?.abort();
    inFlightRef.current = false;
    requestIdRef.current++;
    setLoading(false);
    setUrlInput("");
    setResult(null);
    setError(null);
    setAiFallbackError(null);
  }

  async function handleCopyReport() {
    if (!result) return;
    const lines = [
      `HelpBridge URL Analysis (${result.risk_level} RISK · ${result.risk_score}/100)`,
      `Engine: ${result.source === "gemini" ? "Gemini AI URL Inspection" : "Offline URL Analyzer"}`,
      `Domain: ${result.domain_info.hostname}`,
      `Summary: ${result.summary}`,
      "",
      "Safety Recommendations:",
      ...result.recommended_actions.map((step, i) => `${i + 1}. ${step}`),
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
            URL Scam Analyzer
          </h1>
          <p
            className={`text-slate-400 mt-1 ${
              easyRead ? "text-base" : "text-sm"
            }`}
          >
            Inspect suspicious website links for typosquatting, lookalike
            brands, shorteners, raw IP hosts, and deceptive subdomains without
            opening the page.
          </p>
        </div>
        <div className="text-xs text-slate-400 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Static inspection only — suspicious URLs are never visited</span>
        </div>
      </div>

      {/* URL Input Card */}
      <div className="rounded-xl border border-[#24344b] bg-[#111c2d] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="url-scam-input"
            className="text-sm font-semibold text-slate-100 flex items-center gap-2"
          >
            <Link2 className="w-4 h-4 text-[#f5b83d]" />
            Paste suspicious website URL
          </label>
          <span className="text-xs text-slate-400">
            Never opens or redirects automatically
          </span>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <input
            id="url-scam-input"
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && urlInput.trim() && !loading) {
                e.preventDefault();
                void runAiUrlAnalysis();
              }
            }}
            maxLength={8192}
            placeholder="https://onlinesbi.kyc-verify-portal.top/login"
            className="flex-1 rounded-lg border border-[#2a3a50] bg-[#0b1322] px-3.5 py-2.5 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:border-[#f5b83d] focus:outline-none"
          />

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void runAiUrlAnalysis()}
              disabled={!urlInput.trim() || loading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#f5b83d] text-[#111827] text-xs sm:text-sm font-semibold hover:bg-[#ffca5b] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              {loading ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  Inspecting...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  Analyze URL with AI
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => runOfflineUrlAnalysis()}
              disabled={!urlInput.trim() || loading}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#2c3d55] bg-[#152236] text-xs font-medium text-slate-200 hover:border-[#3d5373] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              Offline URL check
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={!urlInput && !result && !error && !aiFallbackError}
              aria-label="Clear URL input"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#26364d] bg-[#0e1727] text-xs text-slate-300 hover:text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </div>

        {/* Sample URLs */}
        <div className="pt-1">
          <div className="text-xs text-slate-400 mb-2">
            Try a sample URL:
          </div>
          <div className="flex flex-wrap gap-2">
            {URL_EXAMPLES.map((ex) => (
              <button
                key={ex.id}
                type="button"
                disabled={loading}
                onClick={() => loadUrlExample(ex)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#26364c] bg-[#152236] text-xs text-slate-200 hover:border-[#f5b83d]/60 hover:text-[#f5b83d] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                <span>{ex.label}</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[#24344b] bg-[#111c2d] p-6 space-y-4 animate-pulse"
        >
          <div className="h-24 rounded-xl bg-[#152236] border border-[#25344a]" />
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="h-24 rounded-lg bg-[#152236] border border-[#25344a]" />
            <div className="h-24 rounded-lg bg-[#152236] border border-[#25344a]" />
          </div>
          <p className="text-xs text-slate-400">
            Parsing domain structure, querying read-only domain metadata, and
            evaluating phishing indicators...
          </p>
        </div>
      )}

      {/* Blocking Error State (Invalid URL or fatal input error) */}
      {error && !loading && (
        <div
          role="alert"
          className="rounded-xl border border-red-800/70 bg-red-950/30 p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-red-300 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-red-100">
                URL could not be analyzed
              </h2>
              <p className="text-sm text-red-200/90 leading-relaxed mt-1">
                {error}
              </p>
            </div>
          </div>
          {urlInput.trim() && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void runAiUrlAnalysis()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#f5b83d] text-[#111827] text-xs font-semibold hover:bg-[#ffca5b] whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry AI Analysis
              </button>
            </div>
          )}
        </div>
      )}

      {/* Visible AI Error + Automatic Offline Fallback Banner */}
      {aiFallbackError && result && !loading && (
        <div
          role="status"
          className="rounded-xl border border-amber-700/70 bg-amber-950/30 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertTriangle className="w-5 h-5 text-[#f5b83d] shrink-0 mt-0.5" />
            <div className="space-y-1 min-w-0">
              <div className="text-sm font-semibold text-amber-100">
                AI analysis is temporarily unavailable. Showing offline security analysis.
              </div>
              <p className="text-xs text-amber-200/90 leading-relaxed break-words">
                Details: {aiFallbackError}
              </p>
              <p className="text-[11px] text-amber-200/75">
                Offline checks inspect URL structure without visiting the page and
                cannot guarantee a website is safe.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void runAiUrlAnalysis()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#f5b83d] text-[#111827] text-xs font-semibold hover:bg-[#ffca5b] whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry AI Analysis
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!result && !loading && !error && (
        <div className="rounded-xl border border-[#24344b] bg-[#111c2d] p-8 text-center space-y-3">
          <Globe className="w-8 h-8 text-[#f5b83d] mx-auto" />
          <h2 className="text-base font-semibold text-slate-100">
            Paste a link above to inspect it safely
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
            HelpBridge breaks down the true registered domain, subdomains,
            typosquatting tricks, shorteners, IP hosts, and HTTP/HTTPS details
            without ever loading the website in your browser.
          </p>
        </div>
      )}

      {/* Populated Result */}
      {result && !loading && (
        <div className="rounded-xl border border-[#24344b] bg-[#111c2d] p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#233248] pb-3.5">
            <div>
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[#f5b83d] font-medium">
                  <Sparkles className="w-3.5 h-3.5" />
                  {result.source === "gemini"
                    ? "Gemini AI URL Inspection"
                    : "Offline URL Analyzer"}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{result.domain_info.hostname}</span>
              </div>
              <h2 className="text-lg font-semibold text-slate-50 mt-1">
                URL Phishing Risk Report
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {result.indicator_notice}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyReport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#30425c] bg-[#162338] text-xs font-medium text-slate-200 hover:border-[#f5b83d]/60 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Copied report
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  Copy URL safety steps
                </>
              )}
            </button>
          </div>

          <RiskGauge
            score={result.risk_score}
            riskLevel={result.risk_level}
            confidence={result.confidence}
            headlineVerdict={result.summary}
            scoreExplanation={result.explanation}
          />

          {/* Explicit HTTPS / HTTP Caveat */}
          <div className="rounded-lg border border-amber-800/50 bg-[#182132] p-3.5 flex items-start gap-2.5 text-xs text-slate-200 leading-relaxed">
            {result.domain_info.scheme === "http" ? (
              <LockOpen className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
            ) : (
              <Lock className="w-4 h-4 text-[#f5b83d] shrink-0 mt-0.5" />
            )}
            <div>
              <span className="font-semibold text-slate-100">
                Connection protocol note:{" "}
              </span>
              {result.https_caveat}
            </div>
          </div>

          {/* Inert URL Anatomy & Domain Metadata */}
          <div className="grid lg:grid-cols-2 gap-4">
            <div className="rounded-lg border border-[#233248] bg-[#0e1727] p-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-100">
                Inert URL Breakdown (Non-clickable)
              </h3>
              <div className="space-y-1.5">
                <div className="text-[11px] text-slate-400">Submitted URL</div>
                <div className="rounded-md border border-[#1f2e43] bg-[#090f1b] px-3 py-2 text-xs font-mono text-slate-200 break-all select-all">
                  {result.submitted_url}
                </div>
                {result.domain_info.normalized_url !== result.submitted_url && (
                  <>
                    <div className="text-[11px] text-slate-400 pt-1">
                      Normalized URL
                    </div>
                    <div className="rounded-md border border-[#1f2e43] bg-[#090f1b] px-3 py-1.5 text-[11px] font-mono text-slate-300 break-all select-all">
                      {result.domain_info.normalized_url}
                    </div>
                  </>
                )}
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <div>
                  <dt className="text-slate-400">Protocol</dt>
                  <dd className="font-mono text-slate-100 mt-0.5">
                    {result.domain_info.scheme_assumed
                      ? "Not specified"
                      : result.domain_info.scheme.toUpperCase()}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Registered Domain</dt>
                  <dd className="font-mono text-[#f5b83d] mt-0.5 break-all">
                    {result.domain_info.registered_domain}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Subdomain(s)</dt>
                  <dd className="font-mono text-slate-100 mt-0.5 break-all">
                    {result.domain_info.subdomains.length > 0
                      ? result.domain_info.subdomains.join(".")
                      : "None"}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">IP / Shortener</dt>
                  <dd className="text-slate-100 mt-0.5">
                    {result.domain_info.is_ip_address
                      ? "Raw IP host"
                      : result.domain_info.is_shortener
                        ? "Known URL shortener"
                        : "Standard hostname"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg border border-[#233248] bg-[#0e1727] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-100">
                  Domain Information & Reputation
                </h3>
                <span className="text-[11px] text-slate-400">
                  {result.domain_info.reputation_available
                    ? "Metadata found"
                    : "Limited / unavailable"}
                </span>
              </div>

              {result.domain_info.reputation_available ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-400">Registrar</dt>
                    <dd className="text-slate-100 mt-0.5">
                      {result.domain_info.registrar || "Not disclosed"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">DNS A Record</dt>
                    <dd className="text-slate-100 mt-0.5">
                      {result.domain_info.dns_resolves === true
                        ? "Resolves in DNS"
                        : result.domain_info.dns_resolves === false
                          ? "No A record found"
                          : "Unknown"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Registered Date</dt>
                    <dd className="font-mono text-slate-100 mt-0.5 tabular-nums">
                      {result.domain_info.registration_date || "Unavailable"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Expiration Date</dt>
                    <dd className="font-mono text-slate-100 mt-0.5 tabular-nums">
                      {result.domain_info.expiration_date || "Unavailable"}
                    </dd>
                  </div>
                </dl>
              ) : null}

              <p className="text-xs text-slate-300 leading-relaxed">
                {result.domain_info.reputation_limitation}
              </p>
            </div>
          </div>

          {/* 7-Point URL Check Matrix */}
          <div className="border-t border-[#233248] pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100">
                7-Point URL Security Checks
              </h3>
              <span className="text-xs text-slate-400 tabular-nums">
                {result.checks.filter((c) => c.detected).length} of 7 flagged
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              {result.checks.map((check) => (
                <div
                  key={check.category}
                  className={`rounded-lg border p-3 ${
                    check.detected
                      ? "border-amber-700/50 bg-[#172336]"
                      : "border-[#213046] bg-[#0e1727]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">
                      {check.category}
                    </span>
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-wide shrink-0 ${
                        !check.detected
                          ? "text-slate-400"
                          : check.severity === "HIGH"
                            ? "text-red-300"
                            : check.severity === "MEDIUM"
                              ? "text-amber-300"
                              : "text-sky-300"
                      }`}
                    >
                      {check.detected
                        ? `Flagged (${check.severity})`
                        : "Not detected"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed mt-1">
                    {check.finding}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Potential Phishing Indicators */}
          <div className="border-t border-[#233248] pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#f5b83d]" />
                Potential Phishing Indicators
              </h3>
              <span className="text-xs text-slate-400 tabular-nums">
                {result.phishing_indicators.length} indicator
                {result.phishing_indicators.length === 1 ? "" : "s"}
              </span>
            </div>

            {result.phishing_indicators.length > 0 ? (
              <div className="divide-y divide-[#202e44]">
                {result.phishing_indicators.map((item, idx) => (
                  <div
                    key={`${item.title}-${idx}`}
                    className="py-3 first:pt-1 last:pb-1 flex items-start gap-3"
                  >
                    <span
                      className={`mt-1 text-[11px] font-semibold uppercase tracking-wide shrink-0 ${
                        item.severity === "HIGH"
                          ? "text-red-300"
                          : item.severity === "MEDIUM"
                            ? "text-amber-300"
                            : "text-emerald-300"
                      }`}
                    >
                      {item.severity}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-100">
                        {item.title}{" "}
                        <span className="text-xs font-normal text-slate-400">
                          · {item.category}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed mt-1">
                        {item.explanation}
                      </p>
                      {item.evidence && (
                        <p className="text-[11px] font-mono text-slate-400 mt-1 break-all">
                          Matched segment: {item.evidence}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-emerald-300 py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                No obvious lexical phishing indicators matched this URL, though
                you should still confirm the source independently.
              </div>
            )}
          </div>

          {/* Safety Recommendations */}
          <div className="border-t border-[#233248] pt-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Safety Recommendations
            </h3>
            <ol className="space-y-2.5">
              {result.recommended_actions.map((step, idx) => (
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

          {/* Uncertainty Notice */}
          <div className="flex items-start gap-2 text-[11px] text-slate-400 leading-relaxed border-t border-[#202e44] pt-3">
            <Info className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
            <span>{result.uncertainty_note}</span>
          </div>
        </div>
      )}
    </section>
  );
};
