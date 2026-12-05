import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Clock,
  ExternalLink,
  Eye,
  Globe,
  History,
  Info,
  Languages,
  LayoutDashboard,
  Mail,
  Menu,
  MessageCircle,
  Mic,
  Phone,
  PhoneCall,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  EXAMPLES,
  SCAM_TAXONOMY_GUIDES,
  analyzeMessageLocally,
} from "./data/scamData";
import {
  LANGUAGE_OPTIONS,
  LOCALIZED_SAFETY_COPY,
  detectLanguagesAndScripts,
} from "./data/multilingualData";
import {
  ANALYSIS_DIMENSIONS,
  type DashboardSection,
  type ExampleScenario,
  type MessageChannel,
  type RiskLevel,
  type ScamAnalysisResult,
  type ScanKind,
  type SupportedLanguage,
  type UnifiedScanRecord,
  type UrlAnalysisResult,
  type VoiceAnalysisResult,
} from "./types/scam";
import {
  normalizePreferredLanguage,
  validateScamAnalysisResponse,
} from "./utils/validateAnalysis";
import {
  createMessageScanRecord,
  createUrlScanRecord,
  createVoiceScanRecord,
  parseStoredScanRecords,
} from "./utils/dashboardStats";
import { SafetyReport } from "./components/SafetyReport";
import { UrlAnalyzer } from "./components/UrlAnalyzer";
import { VoiceScamAssistant } from "./components/VoiceScamAssistant";
import { CyberHelplineSection } from "./components/CyberHelplineSection";
import { EmergencyResponseModule } from "./components/EmergencyResponseModule";
import { DashboardOverview } from "./components/DashboardOverview";
import { SettingsPanel } from "./components/SettingsPanel";
import { getRiskTheme } from "./components/RiskGauge";

const HISTORY_STORAGE_KEY = "scamshield_history_v2";
const PREF_LANG_STORAGE_KEY = "scamshield_pref_lang_v1";
const EASY_READ_STORAGE_KEY = "scamshield_easy_read_v1";
const CLIENT_TIMEOUT_MS = 22000;
const CHANNELS: MessageChannel[] = ["WhatsApp", "SMS", "Email", "Other"];

interface NavItemConfig {
  id: DashboardSection;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "core" | "response" | "workspace";
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    id: "overview",
    label: "Overview",
    shortDesc: "Real metrics & charts",
    icon: LayoutDashboard,
    group: "core",
  },
  {
    id: "messages",
    label: "Message Analyzer",
    shortDesc: "SMS, WhatsApp & email",
    icon: MessageCircle,
    group: "core",
  },
  {
    id: "url",
    label: "URL Analyzer",
    shortDesc: "Inspect website links",
    icon: Globe,
    group: "core",
  },
  {
    id: "voice",
    label: "Voice Scam Assistant",
    shortDesc: "Call audio & scripts",
    icon: Mic,
    group: "core",
  },
  {
    id: "emergency",
    label: "Emergency Response",
    shortDesc: "1930 & recovery steps",
    icon: Siren,
    group: "response",
  },
  {
    id: "awareness",
    label: "Scam Awareness Center",
    shortDesc: "Examples & scam types",
    icon: BookOpen,
    group: "response",
  },
  {
    id: "history",
    label: "Analysis History",
    shortDesc: "All saved reports",
    icon: History,
    group: "workspace",
  },
  {
    id: "settings",
    label: "Settings",
    shortDesc: "Language & readability",
    icon: Settings,
    group: "workspace",
  },
];

function ChannelIcon({ channel }: { channel: MessageChannel }) {
  if (channel === "WhatsApp") return <MessageCircle className="w-3.5 h-3.5" />;
  if (channel === "SMS") return <Smartphone className="w-3.5 h-3.5" />;
  if (channel === "Email") return <Mail className="w-3.5 h-3.5" />;
  return <Eye className="w-3.5 h-3.5" />;
}

function ScanKindBadge({ kind }: { kind: ScanKind }) {
  if (kind === "url") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-[#60a5fa] font-medium">
        <Globe className="w-3.5 h-3.5" />
        URL
      </span>
    );
  }
  if (kind === "voice") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-[#f5b83d] font-medium">
        <Mic className="w-3.5 h-3.5" />
        Voice
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-[#f5b83d] font-medium">
      <MessageCircle className="w-3.5 h-3.5" />
      Message
    </span>
  );
}

interface ToastNotification {
  id: number;
  kind: "error" | "info";
  text: string;
}

export function App() {
  const [activeSection, setActiveSection] =
    useState<DashboardSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastNotification | null>(null);

  // Message Analyzer state
  const [message, setMessage] = useState("");
  const [channel, setChannel] = useState<MessageChannel>("WhatsApp");
  const [result, setResult] = useState<ScamAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reopened results for URL & Voice tabs when opened from History / Overview
  const [reopenedUrl, setReopenedUrl] = useState<{
    result: UrlAnalysisResult;
    token: number;
  } | null>(null);
  const [reopenedVoice, setReopenedVoice] = useState<{
    result: VoiceAnalysisResult;
    token: number;
  } | null>(null);

  // Awareness & History filters
  const [librarySection, setLibrarySection] = useState<"examples" | "taxonomy">(
    "examples"
  );
  const [exampleFilter, setExampleFilter] = useState<"ALL" | RiskLevel>("ALL");
  const [historyFilter, setHistoryFilter] = useState<"ALL" | RiskLevel>("ALL");
  const [historyKindFilter, setHistoryKindFilter] = useState<"ALL" | ScanKind>(
    "ALL"
  );
  const [historySearch, setHistorySearch] = useState("");

  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>(
    () => {
      try {
        return normalizePreferredLanguage(
          localStorage.getItem(PREF_LANG_STORAGE_KEY)
        );
      } catch {
        return "English";
      }
    }
  );
  const [easyRead, setEasyRead] = useState<boolean>(() => {
    try {
      return localStorage.getItem(EASY_READ_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  const [records, setRecords] = useState<UnifiedScanRecord[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!saved) return [];
      return parseStoredScanRecords(JSON.parse(saved));
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors
    }
  }, [records]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_LANG_STORAGE_KEY, preferredLanguage);
    } catch {
      // Ignore storage errors
    }
  }, [preferredLanguage]);

  useEffect(() => {
    try {
      localStorage.setItem(EASY_READ_STORAGE_KEY, String(easyRead));
    } catch {
      // Ignore storage errors
    }
  }, [easyRead]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  function pushNotification(text: string, kind: "error" | "info" = "info") {
    setToast({ id: Date.now(), kind, text });
  }

  function navigateTo(section: DashboardSection) {
    setActiveSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function recordUnifiedScan(rec: UnifiedScanRecord) {
    setRecords((prev) => [rec, ...prev].slice(0, 40));
  }

  async function runAiAnalysis(
    overrideText?: string,
    overrideChannel?: MessageChannel
  ) {
    const textToAnalyze = (overrideText ?? message).trim();
    const targetChannel = overrideChannel ?? channel;
    if (!textToAnalyze) return;

    setActiveSection("messages");
    setLoading(true);
    setError(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      CLIENT_TIMEOUT_MS
    );

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToAnalyze,
          channel: targetChannel,
          preferredLanguage,
        }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => null)) as
        | (Record<string, unknown> & { error?: string })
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

      const validated = validateScamAnalysisResponse(
        payload,
        textToAnalyze,
        targetChannel,
        "gemini",
        preferredLanguage
      );

      setResult(validated);
      recordUnifiedScan(createMessageScanRecord(validated));
    } catch (err) {
      let messageText = "Unable to reach the AI analysis server.";
      if (err instanceof DOMException && err.name === "AbortError") {
        messageText =
          "AI analysis request timed out. Please retry or run the offline detection engine below.";
      } else if (err instanceof Error) {
        messageText = err.message;
      }
      setError(messageText);
      setResult(null);
      pushNotification(messageText, "error");
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  function runOfflineCheck(
    overrideText?: string,
    overrideChannel?: MessageChannel,
    overrideLang?: SupportedLanguage
  ) {
    const textToAnalyze = (overrideText ?? message).trim();
    const targetChannel = overrideChannel ?? channel;
    const targetLang = overrideLang ?? preferredLanguage;
    if (!textToAnalyze) return;

    setError(null);
    setActiveSection("messages");
    const localResult = analyzeMessageLocally(
      textToAnalyze,
      targetChannel,
      targetLang
    );
    if (localResult) {
      setResult(localResult);
      recordUnifiedScan(createMessageScanRecord(localResult));
    }
  }

  function handlePreferredLanguageChange(nextLang: SupportedLanguage) {
    setPreferredLanguage(nextLang);
    if (!result) return;
    if (result.source === "local") {
      const refreshed = analyzeMessageLocally(
        result.analyzed_text,
        result.channel,
        nextLang
      );
      if (refreshed) setResult(refreshed);
      return;
    }
    const copy = LOCALIZED_SAFETY_COPY[nextLang] ?? LOCALIZED_SAFETY_COPY.English;
    setResult({
      ...result,
      preferred_language: nextLang,
      localized_summary:
        nextLang === "English"
          ? result.summary
          : result.risk_level === "HIGH"
            ? copy.highSummary
            : result.risk_level === "MEDIUM"
              ? copy.mediumSummary
              : copy.lowSummary,
      localized_actions:
        nextLang === "English"
          ? result.recommended_actions
          : result.risk_level === "HIGH"
            ? copy.actionsHigh
            : result.risk_level === "MEDIUM"
              ? copy.actionsMedium
              : copy.actionsLow,
    });
  }

  function loadExample(example: ExampleScenario) {
    setMessage(example.text);
    setChannel(example.type);
    setActiveSection("messages");
    setMobileMenuOpen(false);
    void runAiAnalysis(example.text, example.type);
  }

  function handleResetMessage() {
    setMessage("");
    setResult(null);
    setError(null);
  }

  function inspectSavedRecord(record: UnifiedScanRecord) {
    if (record.kind === "message" && record.message_result) {
      setMessage(record.message_result.analyzed_text);
      setChannel(record.message_result.channel);
      setResult(record.message_result);
      setError(null);
      navigateTo("messages");
      return;
    }
    if (record.kind === "url" && record.url_result) {
      setReopenedUrl({ result: record.url_result, token: Date.now() });
      navigateTo("url");
      return;
    }
    if (record.kind === "voice" && record.voice_result) {
      setReopenedVoice({ result: record.voice_result, token: Date.now() });
      navigateTo("voice");
    }
  }

  const liveDetectedLanguage = useMemo(() => {
    if (message.trim().length < 4) return null;
    return detectLanguagesAndScripts(message).detected_language;
  }, [message]);

  const featuredExamples = useMemo(() => {
    const pickedIds = [
      "fake-kyc",
      "hinglish-kyc",
      "hindi-digital-arrest",
      "kannada-kyc",
    ];
    const picked = pickedIds
      .map((id) => EXAMPLES.find((e) => e.id === id))
      .filter((e): e is ExampleScenario => Boolean(e));
    return picked.length === 4 ? picked : EXAMPLES.slice(0, 4);
  }, []);

  const filteredExamples = useMemo(() => {
    if (exampleFilter === "ALL") return EXAMPLES;
    return EXAMPLES.filter((ex) => ex.expectedRisk === exampleFilter);
  }, [exampleFilter]);

  const filteredHistory = useMemo(() => {
    const query = historySearch.trim().toLowerCase();
    return records.filter((rec) => {
      if (historyFilter !== "ALL" && rec.risk_level !== historyFilter) {
        return false;
      }
      if (historyKindFilter !== "ALL" && rec.kind !== historyKindFilter) {
        return false;
      }
      if (query) {
        const haystack =
          `${rec.title} ${rec.snippet} ${rec.scam_category} ${rec.channel_or_source} ${rec.language_label}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [records, historyFilter, historyKindFilter, historySearch]);

  const currentNavMeta =
    NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  function renderSidebarContent(isMobileDrawer = false) {
    const groups: { id: "core" | "response" | "workspace"; label: string }[] = [
      { id: "core", label: "Scam Analysis" },
      { id: "response", label: "Help & Awareness" },
      { id: "workspace", label: "Workspace" },
    ];

    return (
      <div className="flex flex-col h-full justify-between">
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-2 px-2 pt-1">
            <button
              type="button"
              onClick={() => navigateTo("overview")}
              className="flex items-center gap-2.5 text-left min-w-0"
            >
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0d3e8a] to-[#1d63cc] border border-[#60a5fa]/50 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block font-bold text-base tracking-tight text-slate-50 truncate">
                  Help<span className="text-[#f5b83d]">Bridge</span>
                </span>
                <span className="block text-[10px] font-medium text-slate-400 truncate">
                  Your Support, Just One Step Away.
                </span>
              </span>
            </button>

            {isMobileDrawer && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-w-[44px] min-h-[44px] rounded-lg border border-[#223452] bg-[#0f1729] text-slate-300 hover:text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* 8 Dashboard Sections */}
          <nav aria-label="Dashboard sections" className="space-y-5">
            {groups.map((grp) => (
              <div key={grp.id} className="space-y-1">
                <div className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {grp.label}
                </div>
                {NAV_ITEMS.filter((item) => item.group === grp.id).map(
                  (item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateTo(item.id)}
                        className={`w-full text-left px-3 py-2.5 min-h-[44px] rounded-xl border transition-colors flex items-center justify-between gap-2.5 ${
                          active
                            ? "border-[#f5b83d]/60 bg-[#132038] text-slate-50"
                            : "border-transparent text-slate-300 hover:bg-[#0f1a2e] hover:text-white"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active
                                ? item.id === "emergency"
                                  ? "text-[#60a5fa]"
                                  : "text-[#f5b83d]"
                                : "text-slate-400"
                            }`}
                          />
                          <span className="text-xs sm:text-sm font-medium truncate">
                            {item.label}
                          </span>
                        </span>
                        {item.id === "history" && records.length > 0 && (
                          <span className="font-mono text-[11px] font-semibold text-[#f5b83d] bg-[#1a2944] px-2 py-0.5 rounded-md tabular-nums shrink-0">
                            {records.length}
                          </span>
                        )}
                      </button>
                    );
                  }
                )}
              </div>
            ))}
          </nav>
        </div>

        {/* Official Govt. 1930 Quick Block in Sidebar Footer */}
        <div className="mt-6 rounded-xl border border-[#1d3966] bg-[#0c1a33] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#60a5fa]">
              Govt. Cyber Helpline
            </span>
            <span className="font-mono text-sm font-extrabold text-white tabular-nums">
              1930
            </span>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            India&apos;s official National Cyber Crime Helpline (not a private
            HelpBridge number).
          </p>
          <div className="flex items-center gap-2">
            <a
              href="tel:1930"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg bg-[#0d3e8a] text-white text-xs font-bold hover:bg-[#1452b3] whitespace-nowrap"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              Call 1930
            </a>
            <button
              type="button"
              onClick={() => navigateTo("emergency")}
              className="px-2.5 py-2 min-h-[38px] rounded-lg border border-[#2a4a7f] bg-[#102445] text-[11px] font-semibold text-blue-100 hover:border-[#60a5fa] whitespace-nowrap"
            >
              Help
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1220] text-[#e9eef8] flex">
      {/* Desktop Fixed/Sticky Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#18253b] bg-[#080e1a] p-4 sticky top-0 h-screen overflow-y-auto">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-over Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#080e1a] border-r border-[#1b2b44] p-4 h-full overflow-y-auto">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Right Main Column: Top Header + Workspace + Footer */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Dashboard Bar (Compact <= 64px) */}
        <header className="sticky top-0 z-30 h-16 border-b border-[#18253b] bg-[#0b1220]/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-w-[44px] min-h-[44px] rounded-lg border border-[#223452] bg-[#0f1729] text-slate-200 hover:text-white flex items-center justify-center shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <span className="font-semibold text-slate-200 lg:hidden">
                  HelpBridge
                </span>
                <span className="hidden lg:inline">Dashboard</span>
                <span aria-hidden="true">/</span>
                <span className="text-[#f5b83d] font-medium truncate">
                  {currentNavMeta.label}
                </span>
              </div>
              <div className="text-sm font-semibold text-slate-100 truncate hidden sm:block">
                {currentNavMeta.shortDesc}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-pressed={easyRead}
              onClick={() => setEasyRead((v) => !v)}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                easyRead
                  ? "border-[#f5b83d] bg-[#1b2942] text-[#f5b83d]"
                  : "border-[#24344e] bg-[#0f1729] text-slate-300 hover:text-white"
              }`}
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              Large text: {easyRead ? "On" : "Off"}
            </button>

            <button
              type="button"
              onClick={() => navigateTo("emergency")}
              className="hidden md:inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-lg border border-[#2b4269] bg-[#11203a] text-xs font-medium text-blue-200 hover:border-[#60a5fa] whitespace-nowrap shrink-0"
            >
              <Siren className="w-3.5 h-3.5 text-[#60a5fa] shrink-0" />
              I was scammed
            </button>

            <a
              href="tel:1930"
              title="Government of India's National Cyber Crime Helpline (1930)"
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-lg bg-[#0d3e8a] border border-[#3b82f6]/60 text-xs font-semibold text-white hover:bg-[#1352b0] whitespace-nowrap shrink-0"
            >
              <PhoneCall className="w-3.5 h-3.5 text-white shrink-0" />
              Govt. 1930
            </a>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
          {/* Global Dismissible Notification Banner */}
          {toast && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm ${
                toast.kind === "error"
                  ? "border-red-800/70 bg-red-950/40 text-red-100"
                  : "border-[#2c4670] bg-[#112038] text-slate-100"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {toast.kind === "error" ? (
                  <ShieldAlert className="w-4 h-4 text-red-300 shrink-0" />
                ) : (
                  <Info className="w-4 h-4 text-[#f5b83d] shrink-0" />
                )}
                <span className="truncate sm:whitespace-normal">
                  {toast.text}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="text-slate-400 hover:text-white shrink-0 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 1. OVERVIEW */}
          {activeSection === "overview" && (
            <DashboardOverview
              records={records}
              easyRead={easyRead}
              onNavigate={navigateTo}
              onInspectRecord={inspectSavedRecord}
              onOpenHistoryFiltered={(riskLvl) => {
                setHistoryFilter(riskLvl);
                setHistoryKindFilter("ALL");
                navigateTo("history");
              }}
              onRunSampleMessage={() => {
                const sample = EXAMPLES[0];
                if (sample) loadExample(sample);
              }}
            />
          )}

          {/* 2. MESSAGE ANALYZER */}
          {activeSection === "messages" && (
            <div className="space-y-8">
              <section id="workspace" className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1c2940] pb-5">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-50">
                      AI Scam Message Analyzer
                    </h1>
                    <p
                      className={`text-slate-400 mt-1 ${
                        easyRead ? "text-base" : "text-sm"
                      }`}
                    >
                      {LOCALIZED_SAFETY_COPY[preferredLanguage].uiHelperHint}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <label
                      htmlFor="preferred-language-select"
                      className="sr-only"
                    >
                      Preferred guidance language
                    </label>
                    <div className="inline-flex items-center gap-2 px-3 min-h-[44px] rounded-lg border border-[#2a3b55] bg-[#0f1729]">
                      <Languages className="w-4 h-4 text-[#f5b83d] shrink-0" />
                      <select
                        id="preferred-language-select"
                        value={preferredLanguage}
                        onChange={(e) =>
                          handlePreferredLanguageChange(
                            normalizePreferredLanguage(e.target.value)
                          )
                        }
                        aria-label="Preferred guidance language"
                        className="bg-transparent text-xs sm:text-sm font-medium text-slate-100 focus:outline-none cursor-pointer pr-1"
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
                  </div>
                </div>

                {/* Compact 8-Dimension Preview */}
                <div className="rounded-xl border border-[#1e2d45] bg-[#0f1729] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-xs font-semibold text-slate-200">
                      8 Threat Dimensions Inspected Automatically
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
                      {ANALYSIS_DIMENSIONS.map((dim) => (
                        <span key={dim}>{dim}</span>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLibrarySection("taxonomy");
                      navigateTo("awareness");
                    }}
                    className="text-xs font-semibold text-[#f5b83d] hover:underline whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    View scam guide
                  </button>
                </div>

                <div className="grid lg:grid-cols-12 gap-5 items-stretch">
                  {/* Left Column: Message Input */}
                  <div className="lg:col-span-5 rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                          <MessageCircle className="w-4 h-4 text-[#f5b83d]" />
                          Message Input
                        </h2>
                        <span className="text-xs text-slate-400">
                          Any of 8 languages
                        </span>
                      </div>

                      <div
                        role="group"
                        aria-label="Message channel"
                        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-lg bg-[#0a111f] border border-[#1d2b42]"
                      >
                        {CHANNELS.map((c) => {
                          const active = channel === c;
                          return (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setChannel(c)}
                              className={`flex items-center justify-center gap-1.5 px-2.5 min-h-[40px] rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                                active
                                  ? "bg-[#192842] text-[#f5b83d] border border-[#b8872d]/60"
                                  : "text-slate-400 hover:text-slate-100 border border-transparent"
                              }`}
                            >
                              <ChannelIcon channel={c} />
                              {c}
                            </button>
                          );
                        })}
                      </div>

                      <div>
                        <label
                          htmlFor="scam-message-input"
                          className="sr-only"
                        >
                          Suspicious message text
                        </label>
                        <textarea
                          id="scam-message-input"
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          onKeyDown={(e) => {
                            if (
                              (e.metaKey || e.ctrlKey) &&
                              e.key === "Enter" &&
                              message.trim() &&
                              !loading
                            ) {
                              e.preventDefault();
                              void runAiAnalysis();
                            }
                          }}
                          maxLength={4000}
                          rows={8}
                          placeholder="Paste any English, Hindi, Hinglish, Kannada, Tamil, Telugu, Malayalam, Bengali, or Marathi message here..."
                          className={`w-full rounded-lg border border-[#2a3a50] bg-[#0a111f] p-3.5 text-slate-100 placeholder:text-slate-500 leading-relaxed resize-y focus:border-[#f5b83d] focus:outline-none ${
                            easyRead ? "text-base" : "text-sm"
                          }`}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 mt-2">
                          <span className="tabular-nums">
                            {message.length} / 4000 chars
                            {liveDetectedLanguage
                              ? ` · Detected: ${liveDetectedLanguage}`
                              : ""}
                          </span>
                          <button
                            type="button"
                            onClick={handleResetMessage}
                            disabled={!message && !result && !error}
                            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Clear
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => void runAiAnalysis()}
                        disabled={!message.trim() || loading}
                        className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#f5b83d] text-[#111827] text-sm font-semibold hover:bg-[#ffca5b] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                      >
                        {loading ? (
                          <>
                            <Sparkles className="w-4 h-4 animate-spin" />
                            Analyzing with Gemini AI...
                          </>
                        ) : (
                          <>
                            <Search className="w-4 h-4" />
                            Analyze with AI
                            <ArrowUpRight className="w-4 h-4" />
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => runOfflineCheck()}
                        disabled={!message.trim() || loading}
                        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#2c3d55] bg-[#142036] text-xs sm:text-sm font-medium text-slate-200 hover:text-slate-50 hover:border-[#60a5fa] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                      >
                        Run offline detection engine
                      </button>

                      <p className="text-[11px] text-slate-400 text-center leading-relaxed pt-1">
                        Do not paste your own real passwords, full card numbers,
                        or live OTPs.
                      </p>
                    </div>
                  </div>

                  {/* Right Column: Safety Report */}
                  <div className="lg:col-span-7 rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 sm:p-6">
                    <SafetyReport
                      result={result}
                      loading={loading}
                      error={error}
                      hasInput={Boolean(message.trim())}
                      easyRead={easyRead}
                      onRetryAi={() => void runAiAnalysis()}
                      onRunOfflineFallback={() => runOfflineCheck()}
                      onOpenEmergencyGuide={() => navigateTo("emergency")}
                    />
                  </div>
                </div>
              </section>

              {/* Sample Multilingual Scenarios */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="text-lg sm:text-xl font-semibold text-slate-50">
                      Test with real-world multilingual scam examples
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1">
                      Tap any sample in English, Hinglish, Hindi, or Kannada —
                      or browse all 8 languages in the Awareness Center.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLibrarySection("examples");
                      navigateTo("awareness");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#f5b83d] hover:underline whitespace-nowrap shrink-0"
                  >
                    All {EXAMPLES.length} scenarios
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {featuredExamples.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => loadExample(ex)}
                      className="text-left rounded-xl border border-[#1e2d45] bg-[#0f1729] p-4 hover:border-[#f5b83d]/70 hover:bg-[#142038] transition-colors flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs text-slate-400 flex flex-wrap items-center gap-1.5">
                          <Siren className="w-3.5 h-3.5 text-[#f5b83d] shrink-0" />
                          <span>{ex.type}</span>
                          <span aria-hidden="true">·</span>
                          <span>{ex.languageLabel ?? "English"}</span>
                        </div>
                        <div className="text-sm font-semibold text-slate-100 mt-1.5">
                          {ex.label}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#f5b83d]">
                        Run check
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* 3. URL ANALYZER */}
          {activeSection === "url" && (
            <UrlAnalyzer
              key={reopenedUrl?.token ?? "url-default"}
              easyRead={easyRead}
              initialResult={reopenedUrl?.result ?? null}
              onAnalysisComplete={(urlRes) =>
                recordUnifiedScan(createUrlScanRecord(urlRes))
              }
              onErrorNotify={(msg) => pushNotification(msg, "error")}
            />
          )}

          {/* 4. VOICE SCAM ASSISTANT */}
          {activeSection === "voice" && (
            <VoiceScamAssistant
              key={reopenedVoice?.token ?? "voice-default"}
              preferredLanguage={preferredLanguage}
              easyRead={easyRead}
              initialResult={reopenedVoice?.result ?? null}
              onAnalysisComplete={(voiceRes) =>
                recordUnifiedScan(createVoiceScanRecord(voiceRes))
              }
              onErrorNotify={(msg) => pushNotification(msg, "error")}
            />
          )}

          {/* 5. EMERGENCY RESPONSE (7 Interactive Scenarios + Official 1930 Help & Contact) */}
          {activeSection === "emergency" && (
            <div className="space-y-8">
              <div className="[&>section]:pt-0">
                <EmergencyResponseModule easyRead={easyRead} />
              </div>
              <div className="[&>section]:pt-2">
                <CyberHelplineSection
                  variant="contact"
                  onOpenAnalyzer={() => navigateTo("messages")}
                />
              </div>
            </div>
          )}

          {/* 6. SCAM AWARENESS CENTER */}
          {activeSection === "awareness" && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1c2940] pb-5">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-50">
                    Scam Awareness Center
                  </h1>
                  <p className="text-sm text-slate-400 mt-1">
                    {librarySection === "examples"
                      ? "Explore common fraud scripts across 8 languages and legitimate alerts. Select any message to test live."
                      : "Learn the warning signs and verification steps across the 8 fraud patterns HelpBridge detects."}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    role="group"
                    aria-label="Awareness view"
                    className="flex items-center gap-1 p-1 rounded-lg bg-[#0f1729] border border-[#1e2d45]"
                  >
                    <button
                      type="button"
                      onClick={() => setLibrarySection("examples")}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        librarySection === "examples"
                          ? "bg-[#1a2944] text-[#f5b83d]"
                          : "text-slate-400 hover:text-slate-100"
                      }`}
                    >
                      Demo Cases
                    </button>
                    <button
                      type="button"
                      onClick={() => setLibrarySection("taxonomy")}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        librarySection === "taxonomy"
                          ? "bg-[#1a2944] text-[#f5b83d]"
                          : "text-slate-400 hover:text-slate-100"
                      }`}
                    >
                      Scam Types
                    </button>
                  </div>

                  {librarySection === "examples" ? (
                    <div
                      role="group"
                      aria-label="Filter scenarios by risk"
                      className="flex items-center gap-1 p-1 rounded-lg bg-[#0f1729] border border-[#1e2d45]"
                    >
                      {(["ALL", "HIGH", "MEDIUM", "LOW"] as const).map(
                        (lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setExampleFilter(lvl)}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                              exampleFilter === lvl
                                ? "bg-[#1a2944] text-[#f5b83d]"
                                : "text-slate-400 hover:text-slate-100"
                            }`}
                          >
                            {lvl === "ALL" ? "All" : lvl}
                          </button>
                        )
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigateTo("messages")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#f5b83d] text-[#111827] text-xs font-semibold hover:bg-[#ffca5b] whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Open Message Analyzer
                    </button>
                  )}
                </div>
              </div>

              {librarySection === "examples" ? (
                <div className="grid md:grid-cols-2 gap-4">
                  {filteredExamples.map((ex) => {
                    const riskTheme = getRiskTheme(ex.expectedRisk);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => loadExample(ex)}
                        className="text-left rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 hover:border-[#f5b83d]/70 hover:bg-[#142038] transition-colors flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-slate-400">
                              {ex.type} · {ex.expectedCategory}
                              {ex.languageLabel
                                ? ` · ${ex.languageLabel}`
                                : ""}
                            </span>
                            <span
                              className={`font-semibold ${riskTheme.textClass}`}
                            >
                              {ex.expectedRisk} RISK
                            </span>
                          </div>
                          <h2 className="text-base font-semibold text-slate-100">
                            {ex.label}
                          </h2>
                          <p
                            className={`text-slate-300 leading-relaxed ${
                              easyRead ? "text-sm" : "text-xs sm:text-sm"
                            }`}
                          >
                            {ex.text}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f5b83d]">
                          Load &amp; analyze with AI
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {SCAM_TAXONOMY_GUIDES.map((guide) => {
                    const matchingExample = EXAMPLES.find(
                      (ex) => ex.expectedCategory === guide.category
                    );
                    return (
                      <div
                        key={guide.category}
                        className="rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <h2 className="text-base font-semibold text-slate-100">
                            {guide.category}
                          </h2>
                          <p
                            className={`text-slate-300 leading-relaxed ${
                              easyRead ? "text-sm" : "text-xs sm:text-sm"
                            }`}
                          >
                            {guide.summary}
                          </p>
                          <div className="space-y-1">
                            <div className="text-xs font-semibold text-[#f5b83d]">
                              Common red flags:
                            </div>
                            <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
                              {guide.redFlags.map((flag) => (
                                <li key={flag}>{flag}</li>
                              ))}
                            </ul>
                          </div>
                          <p className="text-xs text-emerald-300/90">
                            <span className="font-semibold">
                              How to verify:{" "}
                            </span>
                            {guide.verifyBy}
                          </p>
                        </div>

                        {matchingExample && (
                          <div className="pt-2 border-t border-[#1c2940]">
                            <button
                              type="button"
                              onClick={() => loadExample(matchingExample)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f5b83d] hover:underline"
                            >
                              Test &ldquo;{matchingExample.label}&rdquo; example
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* 7. ANALYSIS HISTORY (Unified across Messages, URLs, and Voice) */}
          {activeSection === "history" && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1c2940] pb-5">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-50">
                    Analysis History
                  </h1>
                  <p className="text-sm text-slate-400 mt-1">
                    All checks saved locally in your browser across messages,
                    website URLs, and voice recordings.
                  </p>
                </div>

                {records.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setRecords([]);
                      pushNotification("Session analysis history cleared.");
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg border border-[#32435c] bg-[#132036] text-xs font-medium text-slate-300 hover:text-red-300 whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear history ({records.length})
                  </button>
                )}
              </div>

              {/* Search + Risk + Scan Type Filter Controls */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Search history by keyword, URL, or scam type..."
                    aria-label="Search analysis history"
                    className="w-full min-h-[42px] rounded-lg border border-[#23344f] bg-[#0f1729] pl-10 pr-3.5 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#f5b83d] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div
                    role="group"
                    aria-label="Filter history by tool"
                    className="flex items-center gap-1 p-1 rounded-lg bg-[#0f1729] border border-[#1e2d45]"
                  >
                    {(
                      [
                        { id: "ALL", label: "All tools" },
                        { id: "message", label: "Messages" },
                        { id: "url", label: "URLs" },
                        { id: "voice", label: "Voice" },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setHistoryKindFilter(item.id)}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          historyKindFilter === item.id
                            ? "bg-[#1a2944] text-[#60a5fa]"
                            : "text-slate-400 hover:text-slate-100"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div
                    role="group"
                    aria-label="Filter history by risk"
                    className="flex items-center gap-1 p-1 rounded-lg bg-[#0f1729] border border-[#1e2d45]"
                  >
                    {(["ALL", "HIGH", "MEDIUM", "LOW"] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setHistoryFilter(lvl)}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          historyFilter === lvl
                            ? "bg-[#1a2944] text-[#f5b83d]"
                            : "text-slate-400 hover:text-slate-100"
                        }`}
                      >
                        {lvl === "ALL" ? "All risks" : lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredHistory.length === 0 ? (
                <div className="rounded-xl border border-[#1e2d45] bg-[#0f1729] p-10 text-center space-y-3">
                  <History className="w-8 h-8 text-slate-500 mx-auto" />
                  <h2 className="text-base font-semibold text-slate-200">
                    {records.length === 0
                      ? "No scans recorded yet"
                      : "No saved checks match your filters"}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
                    {records.length === 0
                      ? "Analyzed messages, website URLs, and voice transcripts appear here automatically and power your Overview charts."
                      : "Try clearing the search box or switching risk/tool filters above."}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    {records.length === 0 ? (
                      <>
                        <button
                          type="button"
                          onClick={() => navigateTo("messages")}
                          className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-lg bg-[#f5b83d] text-[#111827] text-xs font-semibold hover:bg-[#ffca5b]"
                        >
                          Analyze a message
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateTo("url")}
                          className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-lg border border-[#2b4269] bg-[#13223b] text-xs font-medium text-blue-100 hover:border-[#60a5fa]"
                        >
                          Check a URL
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setHistoryFilter("ALL");
                          setHistoryKindFilter("ALL");
                          setHistorySearch("");
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-lg border border-[#2b4269] bg-[#13223b] text-xs font-medium text-slate-100 hover:border-[#f5b83d]"
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredHistory.map((item) => {
                    const theme = getRiskTheme(item.risk_level);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => inspectSavedRecord(item)}
                        className="w-full text-left rounded-xl border border-[#1e2d45] bg-[#0f1729] p-4 hover:border-[#f5b83d]/70 hover:bg-[#142038] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <ScanKindBadge kind={item.kind} />
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-semibold tabular-nums ${theme.textClass}`}
                            >
                              {item.risk_level} ({item.risk_score}/100)
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.scam_category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.channel_or_source}</span>
                            {item.language_label &&
                              item.language_label !== "URL" && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{item.language_label}</span>
                                </>
                              )}
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3 h-3" />
                              {new Date(item.analyzed_at).toLocaleTimeString(
                                [],
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-slate-100">
                            {item.title}
                          </div>
                          <p className="text-xs text-slate-400 truncate">
                            {item.snippet}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#f5b83d] whitespace-nowrap shrink-0">
                          View report
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* 8. SETTINGS */}
          {activeSection === "settings" && (
            <SettingsPanel
              preferredLanguage={preferredLanguage}
              easyRead={easyRead}
              records={records}
              onChangeLanguage={handlePreferredLanguageChange}
              onToggleEasyRead={() => setEasyRead((v) => !v)}
              onClearHistory={() => setRecords([])}
              onNotify={(msg) => pushNotification(msg, "info")}
            />
          )}

          {/* Compact Emergency Helpline Strip on non-overview / non-emergency views */}
          {activeSection !== "overview" && activeSection !== "emergency" && (
            <section className="rounded-xl border border-[#bfd6f6] bg-white text-[#0b2347] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#0d3e8a] text-white flex items-center justify-center shrink-0">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#092b61]">
                    Government of India National Cyber Crime Helpline: 1930
                  </h2>
                  <p className="text-xs sm:text-sm text-[#35507a] mt-1 leading-relaxed">
                    If you become a victim of online financial fraud, report it
                    immediately by calling 1930. (Official Govt. helpline, not a
                    private HelpBridge number.)
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href="tel:1930"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg bg-[#0d3e8a] text-white text-xs font-bold hover:bg-[#092b61] whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call Now
                </a>
                <a
                  href="https://cybercrime.gov.in/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg border border-[#0d3e8a] text-[#0d3e8a] text-xs font-semibold hover:bg-[#eef4ff] whitespace-nowrap"
                >
                  cybercrime.gov.in
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </section>
          )}
        </main>

        {/* Dashboard Footer */}
        <footer className="border-t border-[#18253b] bg-[#080e1a] py-6 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1220px] mx-auto space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#142036]">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-semibold text-base text-slate-100">
                  <ShieldCheck className="w-5 h-5 text-[#60a5fa]" />
                  <span>HelpBridge</span>
                  <span className="text-xs font-normal text-slate-400">
                    · Your Support, Just One Step Away.
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Official National Cyber Crime Helpline (Government of India):{" "}
                  <strong className="text-slate-200 font-mono">1930</strong> —
                  not a private HelpBridge phone number.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href="tel:1930"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg bg-[#0d3e8a] text-white text-xs font-semibold hover:bg-[#1352b0] whitespace-nowrap shrink-0"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  Call Now · 1930
                </a>
                <a
                  href="https://cybercrime.gov.in/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg border border-[#2d4c7c] bg-[#0f1d33] text-xs font-semibold text-blue-200 hover:border-[#60a5fa] whitespace-nowrap shrink-0"
                >
                  cybercrime.gov.in
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => navigateTo("emergency")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg border border-[#253652] bg-[#0f1729] text-xs font-medium text-slate-200 hover:text-white hover:border-slate-500 whitespace-nowrap shrink-0"
                >
                  Emergency &amp; Contact
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#60a5fa]" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
              <span>
                If you become a victim of online financial fraud, report it
                immediately by calling 1930.
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Info className="w-3.5 h-3.5 shrink-0" />
                AI &amp; heuristic guidance tool. Not a certified fraud
                detection or legal service.
              </span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default App;
