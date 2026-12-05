import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  Languages,
  LockKeyhole,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { LANGUAGE_OPTIONS } from "../data/multilingualData";
import type { SupportedLanguage, UnifiedScanRecord } from "../types/scam";
import { normalizePreferredLanguage } from "../utils/validateAnalysis";

interface SettingsPanelProps {
  preferredLanguage: SupportedLanguage;
  easyRead: boolean;
  records: UnifiedScanRecord[];
  onChangeLanguage: (lang: SupportedLanguage) => void;
  onToggleEasyRead: () => void;
  onClearHistory: () => void;
  onNotify: (message: string) => void;
}

interface HealthStatus {
  ok: boolean;
  aiConfigured: boolean;
  geminiClientInitialized?: boolean;
  geminiModel?: string;
  envFileLoaded?: boolean;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  preferredLanguage,
  easyRead,
  records,
  onChangeLanguage,
  onToggleEasyRead,
  onClearHistory,
  onNotify,
}) => {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  async function checkServerHealth() {
    setCheckingHealth(true);
    setHealthError(null);
    try {
      const response = await fetch("/api/health");
      const data = (await response.json().catch(() => null)) as
        | HealthStatus
        | null;
      if (!response.ok || !data) {
        throw new Error(`Health endpoint returned status ${response.status}.`);
      }
      setHealth({
        ok: Boolean(data.ok),
        aiConfigured: Boolean(data.aiConfigured),
        geminiClientInitialized:
          typeof data.geminiClientInitialized === "boolean"
            ? data.geminiClientInitialized
            : undefined,
        geminiModel:
          typeof data.geminiModel === "string" ? data.geminiModel : undefined,
        envFileLoaded:
          typeof data.envFileLoaded === "boolean" ? data.envFileLoaded : undefined,
      });
    } catch (err) {
      setHealth(null);
      setHealthError(
        err instanceof Error
          ? err.message
          : "Unable to check server AI status right now."
      );
    } finally {
      setCheckingHealth(false);
    }
  }

  useEffect(() => {
    void checkServerHealth();
  }, []);

  function handleExportHistory() {
    if (records.length === 0) return;
    const blob = new Blob([JSON.stringify(records, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `helpbridge-session-history-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onNotify("Session history exported as JSON.");
  }

  return (
    <section className="space-y-6">
      <div className="border-b border-[#1c2940] pb-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50">
          Settings &amp; Accessibility
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Personalize your guidance language, text readability, and browser
          session data controls.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Language & Reading Comfort */}
        <div className="rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <Languages className="w-4 h-4 text-[#f5b83d]" />
              Preferred Guidance Language
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              HelpBridge automatically detects the message&apos;s language,
              provides a Simple English explanation, and can also display
              safety actions in your preferred language.
            </p>
          </div>

          <div>
            <label
              htmlFor="settings-language-select"
              className="block text-xs font-medium text-slate-300 mb-2"
            >
              Guidance display language (8 supported languages)
            </label>
            <select
              id="settings-language-select"
              value={preferredLanguage}
              onChange={(e) => {
                const next = normalizePreferredLanguage(e.target.value);
                onChangeLanguage(next);
                onNotify(`Preferred guidance language set to ${next}.`);
              }}
              className="w-full min-h-[44px] rounded-lg border border-[#2a3b55] bg-[#0b1322] px-3.5 py-2 text-sm text-slate-100 focus:border-[#f5b83d] focus:outline-none"
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <option
                  key={lang.code}
                  value={lang.code}
                  className="bg-[#0f1729] text-slate-100"
                >
                  {lang.nativeName === lang.englishName
                    ? lang.englishName
                    : `${lang.nativeName} (${lang.englishName})`}
                </option>
              ))}
            </select>
          </div>

          <div className="border-t border-[#1c2940] pt-4 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#60a5fa]" />
                Large Text / Easy Read Mode
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Enlarges analyzer text, safety instructions, and emergency steps
                for comfortable reading.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={easyRead}
              onClick={() => {
                onToggleEasyRead();
                onNotify(
                  easyRead
                    ? "Large text mode turned off."
                    : "Large text mode turned on."
                );
              }}
              className={`min-h-[44px] px-4 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                easyRead
                  ? "border-[#f5b83d] bg-[#1e2d48] text-[#f5b83d]"
                  : "border-[#2b3c56] bg-[#0b1322] text-slate-300 hover:text-white"
              }`}
            >
              {easyRead ? "Enabled" : "Disabled"}
            </button>
          </div>
        </div>

        {/* AI Engine & Server Status */}
        <div className="rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#60a5fa]" />
                Detection Engines Status
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Live check of the HelpBridge server AI route and built-in
                offline protection.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void checkServerHealth()}
              disabled={checkingHealth}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#2a3b55] bg-[#132036] text-xs font-medium text-slate-200 hover:border-[#60a5fa] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${checkingHealth ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>

          {checkingHealth && (
            <div className="rounded-lg border border-[#1d2c44] bg-[#0b1322] p-4 space-y-2 animate-pulse">
              <div className="h-4 w-48 rounded bg-[#18263e]" />
              <div className="h-3 w-64 rounded bg-[#152238]" />
            </div>
          )}

          {!checkingHealth && healthError && (
            <div className="rounded-lg border border-red-800/70 bg-red-950/30 p-4 flex items-start gap-2.5 text-xs text-red-200">
              <ShieldAlert className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-red-100">
                  Server check failed
                </div>
                <p className="mt-0.5">{healthError}</p>
              </div>
            </div>
          )}

          {!checkingHealth && !healthError && health && (
            <div className="space-y-3">
              <div className="rounded-lg border border-[#1e2e47] bg-[#0b1322] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-100">
                    Google Gemini Cloud AI (Server-Side)
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {health.aiConfigured
                      ? health.geminiClientInitialized === false
                        ? "Key is present, but the Gemini client failed to initialize"
                        : `Server client initialized${health.geminiModel ? ` (${health.geminiModel})` : ""}`
                      : health.envFileLoaded === false
                        ? "Project .env was not loaded and GEMINI_API_KEY is missing from the backend environment"
                        : "GEMINI_API_KEY is missing or empty in the backend environment"}
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold shrink-0 ${
                    health.aiConfigured && health.geminiClientInitialized !== false
                      ? "text-emerald-300"
                      : "text-[#f5b83d]"
                  }`}
                >
                  {health.aiConfigured && health.geminiClientInitialized !== false
                    ? "Ready"
                    : "Unavailable"}
                </span>
              </div>

              <div className="rounded-lg border border-[#1e2e47] bg-[#0b1322] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-100">
                    Offline Heuristic Engine (In-Browser)
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Covers English, Hindi, Hinglish, and 6 regional languages +
                    URL structural checks
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Active
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Session Data & Privacy */}
      <div className="rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Session Storage &amp; Privacy
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Your scan history ({records.length} item
              {records.length === 1 ? "" : "s"}) is stored only in this
              browser&apos;s local storage so Overview charts and History work
              without requiring an account.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={records.length === 0}
              onClick={handleExportHistory}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg border border-[#2a3b55] bg-[#132036] text-xs font-medium text-slate-200 hover:border-[#60a5fa] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>

            {!confirmClear ? (
              <button
                type="button"
                disabled={records.length === 0}
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg border border-[#3a2835] bg-[#1a1423] text-xs font-medium text-red-200 hover:border-red-400/60 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear history
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                    onNotify("Browser session scan history cleared.");
                  }}
                  className="px-3.5 py-2 min-h-[42px] rounded-lg bg-red-500 text-white text-xs font-semibold hover:bg-red-400 whitespace-nowrap"
                >
                  Confirm clear ({records.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-2 min-h-[42px] rounded-lg border border-[#2a3b55] text-xs text-slate-300 hover:text-white whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-[#1d2c44] bg-[#0b1322] p-3.5 flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
          <LockKeyhole className="w-4 h-4 text-[#60a5fa] shrink-0 mt-0.5" />
          <span>
            HelpBridge never collects bank account numbers, real OTPs, UPI PINs,
            or Aadhaar numbers. Audio recordings and submitted text are analyzed
            on demand and not retained in a central database.
          </span>
        </div>
      </div>
    </section>
  );
};
