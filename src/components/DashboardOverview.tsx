import React, { useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Clock,
  ExternalLink,
  Globe,
  History,
  LockKeyhole,
  MessageCircle,
  Mic,
  Phone,
  PhoneCall,
  PieChart,
  ShieldAlert,
  ShieldCheck,
  Siren,
} from "lucide-react";
import type {
  DashboardSection,
  RiskLevel,
  ScanKind,
  UnifiedScanRecord,
} from "../types/scam";
import { computeDashboardMetrics } from "../utils/dashboardStats";
import { getRiskTheme } from "./RiskGauge";

interface DashboardOverviewProps {
  records: UnifiedScanRecord[];
  easyRead?: boolean;
  isLoading?: boolean;
  onNavigate: (section: DashboardSection) => void;
  onInspectRecord: (record: UnifiedScanRecord) => void;
  onOpenHistoryFiltered: (riskFilter: "ALL" | RiskLevel) => void;
  onRunSampleMessage: () => void;
}

function getKindIcon(kind: ScanKind) {
  if (kind === "url") return <Globe className="w-3.5 h-3.5 text-[#60a5fa]" />;
  if (kind === "voice") return <Mic className="w-3.5 h-3.5 text-[#f5b83d]" />;
  return <MessageCircle className="w-3.5 h-3.5 text-[#f5b83d]" />;
}

function getKindLabel(kind: ScanKind): string {
  if (kind === "url") return "URL Check";
  if (kind === "voice") return "Voice Call";
  return "Message";
}

function getRiskColorHex(level: RiskLevel): string {
  if (level === "HIGH") return "#f87171";
  if (level === "MEDIUM") return "#f5b83d";
  return "#34d399";
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  records,
  easyRead = false,
  isLoading = false,
  onNavigate,
  onInspectRecord,
  onOpenHistoryFiltered,
  onRunSampleMessage,
}) => {
  const metrics = useMemo(() => computeDashboardMetrics(records), [records]);
  const [hoveredRisk, setHoveredRisk] = useState<RiskLevel | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [hoveredTrendId, setHoveredTrendId] = useState<string | null>(null);

  const recentRecords = records.slice(0, 5);
  const maxCategoryCount =
    metrics.categoryDistribution.length > 0
      ? Math.max(...metrics.categoryDistribution.map((c) => c.count))
      : 1;

  // Compute SVG donut arc dash arrays cleanly from real counts
  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const donutSegments = useMemo(() => {
    if (metrics.totalScans === 0) return [];
    let accumulatedRatio = 0;
    return metrics.riskDistribution
      .filter((item) => item.count > 0)
      .map((item) => {
        const ratio = item.count / metrics.totalScans;
        const arcLength = ratio * ringCircumference;
        const dashOffset = -accumulatedRatio * ringCircumference;
        accumulatedRatio += ratio;
        return {
          ...item,
          arcLength,
          dashOffset,
          color: getRiskColorHex(item.level),
        };
      });
  }, [metrics.riskDistribution, metrics.totalScans, ringCircumference]);

  const activeRiskMeta = hoveredRisk
    ? metrics.riskDistribution.find((r) => r.level === hoveredRisk) ?? null
    : null;

  const activeCategoryMeta = selectedCategory
    ? metrics.categoryDistribution.find((c) => c.category === selectedCategory) ??
      metrics.categoryDistribution[0] ??
      null
    : metrics.categoryDistribution[0] ?? null;

  const activeTrendPoint = hoveredTrendId
    ? metrics.recentTrend.find((pt) => pt.id === hoveredTrendId) ??
      metrics.recentTrend[metrics.recentTrend.length - 1] ??
      null
    : metrics.recentTrend[metrics.recentTrend.length - 1] ?? null;

  if (isLoading) {
    return (
      <section className="space-y-6 animate-pulse">
        <div className="h-32 rounded-2xl border border-[#1d2d47] bg-[#0f1729]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="h-28 rounded-xl border border-[#1d2d47] bg-[#0f1729]" />
          <div className="h-28 rounded-xl border border-[#1d2d47] bg-[#0f1729]" />
          <div className="h-28 rounded-xl border border-[#1d2d47] bg-[#0f1729]" />
          <div className="h-28 rounded-xl border border-[#1d2d47] bg-[#0f1729]" />
        </div>
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 h-72 rounded-xl border border-[#1d2d47] bg-[#0f1729]" />
          <div className="lg:col-span-7 h-72 rounded-xl border border-[#1d2d47] bg-[#0f1729]" />
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {/* Top Action & Welcome Banner */}
      <div className="rounded-2xl border border-[#1e2e49] bg-gradient-to-br from-[#0f1a2e] via-[#0d1628] to-[#0a1324] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#60a5fa] uppercase">
              HelpBridge · Your Support, Just One Step Away.
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight text-balance">
              Fraud Prevention Command Center
            </h1>
            <p
              className={`text-slate-300 leading-relaxed ${
                easyRead ? "text-base" : "text-sm"
              }`}
            >
              Check suspicious SMS, WhatsApp texts, website links, or call
              recordings in 8 languages. Every metric below comes strictly from
              your real session scans — never simulated numbers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("messages")}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#f5b83d] text-[#0b1220] text-xs sm:text-sm font-semibold hover:bg-[#ffca5b] transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              Check a Message
            </button>
            <button
              type="button"
              onClick={() => onNavigate("url")}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#2b446e] bg-[#13223b] text-xs sm:text-sm font-semibold text-blue-100 hover:border-[#60a5fa] hover:bg-[#182c4d] transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="w-4 h-4 text-[#60a5fa] shrink-0" />
              Check Website URL
            </button>
            <button
              type="button"
              onClick={() => onNavigate("voice")}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#273854] bg-[#111c2f] text-xs sm:text-sm font-medium text-slate-200 hover:border-[#f5b83d]/70 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Mic className="w-4 h-4 text-[#f5b83d] shrink-0" />
              Voice Scam Check
            </button>
          </div>
        </div>
      </div>

      {/* Real KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">
              Total Scans Analyzed
            </span>
            <Activity className="w-4 h-4 text-[#60a5fa] shrink-0" />
          </div>
          <div className="font-mono text-3xl font-bold text-slate-50 tabular-nums">
            {metrics.totalScans}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {metrics.totalScans === 0
              ? "No scans recorded in this session yet"
              : `${metrics.kindBreakdown[0].count} msg · ${metrics.kindBreakdown[1].count} URL · ${metrics.kindBreakdown[2].count} voice`}
          </div>
        </div>

        <div className="rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">
              High Risk Alerts
            </span>
            <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
          </div>
          <div
            className={`font-mono text-3xl font-bold tabular-nums ${
              metrics.highRiskCount > 0 ? "text-red-300" : "text-slate-50"
            }`}
          >
            {metrics.highRiskCount}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {metrics.totalScans === 0
              ? "0 high-risk warnings flagged"
              : `${metrics.riskDistribution[0].percentage}% of your analyzed items`}
          </div>
        </div>

        <div className="rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">
              Medium / Low Breakdown
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>
          <div className="font-mono text-3xl font-bold text-slate-50 tabular-nums">
            {metrics.mediumRiskCount}{" "}
            <span className="text-base font-normal text-slate-400">
              / {metrics.lowRiskCount}
            </span>
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {metrics.totalScans === 0
              ? "Medium caution vs. low-indicator checks"
              : `${metrics.mediumRiskCount} caution · ${metrics.lowRiskCount} low indicator`}
          </div>
        </div>

        <div className="rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">
              Average Risk Score
            </span>
            <BarChart3 className="w-4 h-4 text-[#f5b83d] shrink-0" />
          </div>
          <div className="font-mono text-3xl font-bold text-[#f5b83d] tabular-nums">
            {metrics.averageRiskScore !== null
              ? `${metrics.averageRiskScore}`
              : "—"}
            {metrics.averageRiskScore !== null && (
              <span className="text-base font-normal text-slate-400">
                /100
              </span>
            )}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {metrics.highestRiskScore !== null
              ? `Peak recorded score: ${metrics.highestRiskScore}/100`
              : "Calculated from your actual scans"}
          </div>
        </div>
      </div>

      {/* Interactive Analytics Row: Risk-Level Statistics + Scam Category Distribution */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Interactive Donut Chart: Risk-Level Statistics */}
        <div className="lg:col-span-5 rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#1c2940] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <PieChart className="w-4 h-4 text-[#f5b83d]" />
                Risk-Level Statistics
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Hover or tap a segment to filter saved reports
              </p>
            </div>
            {metrics.totalScans > 0 && (
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {metrics.totalScans} total
              </span>
            )}
          </div>

          {metrics.totalScans === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 px-3 space-y-3">
              <svg
                width="136"
                height="136"
                viewBox="0 0 140 140"
                role="img"
                aria-label="Empty risk level chart with 0 scans"
              >
                <circle
                  cx="70"
                  cy="70"
                  r={ringRadius}
                  fill="none"
                  stroke="#1c2a42"
                  strokeWidth="14"
                />
                <text
                  x="70"
                  y="68"
                  textAnchor="middle"
                  className="fill-slate-300 text-xl font-bold font-mono"
                >
                  0
                </text>
                <text
                  x="70"
                  y="85"
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px]"
                >
                  SCANS
                </text>
              </svg>
              <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                No risk distribution yet. Run your first message, URL, or voice
                check to populate live risk statistics.
              </p>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5 py-2">
              <div className="relative shrink-0">
                <svg
                  width="152"
                  height="152"
                  viewBox="0 0 152 152"
                  role="img"
                  aria-label={`Risk level chart: ${metrics.highRiskCount} high, ${metrics.mediumRiskCount} medium, ${metrics.lowRiskCount} low`}
                >
                  <circle
                    cx="76"
                    cy="76"
                    r={ringRadius}
                    fill="none"
                    stroke="#18243a"
                    strokeWidth="16"
                  />
                  <g transform="rotate(-90 76 76)">
                    {donutSegments.map((seg) => {
                      const dimmed =
                        hoveredRisk !== null && hoveredRisk !== seg.level;
                      return (
                        <circle
                          key={seg.level}
                          cx="76"
                          cy="76"
                          r={ringRadius}
                          fill="none"
                          stroke={seg.color}
                          strokeWidth={hoveredRisk === seg.level ? 19 : 16}
                          strokeDasharray={`${seg.arcLength} ${ringCircumference}`}
                          strokeDashoffset={seg.dashOffset}
                          opacity={dimmed ? 0.35 : 1}
                          tabIndex={0}
                          role="button"
                          aria-label={`${seg.label}: ${seg.count} scans (${seg.percentage}%). Press Enter to view in history.`}
                          className="cursor-pointer transition-all duration-150 focus:outline-none"
                          onMouseEnter={() => setHoveredRisk(seg.level)}
                          onMouseLeave={() => setHoveredRisk(null)}
                          onFocus={() => setHoveredRisk(seg.level)}
                          onBlur={() => setHoveredRisk(null)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onOpenHistoryFiltered(seg.level);
                            }
                          }}
                          onClick={() => onOpenHistoryFiltered(seg.level)}
                        />
                      );
                    })}
                  </g>
                  <text
                    x="76"
                    y="72"
                    textAnchor="middle"
                    className="fill-slate-50 text-2xl font-bold font-mono tabular-nums"
                  >
                    {activeRiskMeta ? activeRiskMeta.count : metrics.totalScans}
                  </text>
                  <text
                    x="76"
                    y="90"
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px] uppercase tracking-wider"
                  >
                    {activeRiskMeta
                      ? `${activeRiskMeta.level} (${activeRiskMeta.percentage}%)`
                      : "TOTAL SCANS"}
                  </text>
                </svg>
              </div>

              <div className="flex-1 w-full space-y-2">
                {metrics.riskDistribution.map((item) => {
                  const theme = getRiskTheme(item.level);
                  const active = hoveredRisk === item.level;
                  return (
                    <button
                      key={item.level}
                      type="button"
                      onMouseEnter={() => setHoveredRisk(item.level)}
                      onMouseLeave={() => setHoveredRisk(null)}
                      onClick={() => onOpenHistoryFiltered(item.level)}
                      className={`w-full text-left rounded-lg border px-3 py-2.5 transition-colors flex items-center justify-between gap-2 ${
                        active
                          ? "border-[#3b82f6] bg-[#15243d]"
                          : "border-[#1d2b42] bg-[#0b1322] hover:border-[#2e4366]"
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: getRiskColorHex(item.level) }}
                        />
                        <span className={`text-xs font-semibold ${theme.textClass}`}>
                          {item.label}
                        </span>
                      </span>
                      <span className="text-xs font-mono text-slate-200 tabular-nums shrink-0">
                        {item.count} ({item.percentage}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Interactive Chart: Scam Category Distribution */}
        <div className="lg:col-span-7 rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1c2940] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#60a5fa]" />
                Scam Category Distribution
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Categories identified across your analyzed messages, URLs, and
                calls
              </p>
            </div>
            {activeCategoryMeta && (
              <div className="text-xs text-slate-300 bg-[#0b1322] border border-[#223452] rounded-lg px-2.5 py-1 tabular-nums">
                <strong className="text-[#f5b83d]">
                  {activeCategoryMeta.category}
                </strong>
                : {activeCategoryMeta.count} scan
                {activeCategoryMeta.count === 1 ? "" : "s"} · Avg{" "}
                {activeCategoryMeta.averageScore}/100
              </div>
            )}
          </div>

          {metrics.categoryDistribution.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 space-y-3">
              <BarChart3 className="w-8 h-8 text-slate-500" />
              <div className="text-sm font-semibold text-slate-200">
                No category data yet
              </div>
              <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                HelpBridge tracks real categories like Fake KYC, Banking Fraud,
                Digital Arrest, Phishing, and Impersonation as you scan items.
              </p>
              <button
                type="button"
                onClick={onRunSampleMessage}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#2b4269] bg-[#13223b] text-xs font-semibold text-[#f5b83d] hover:border-[#f5b83d]"
              >
                <Siren className="w-3.5 h-3.5" />
                Try a sample scam check
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 py-1">
              {metrics.categoryDistribution.slice(0, 6).map((cat) => {
                const widthPct = Math.max(
                  10,
                  Math.round((cat.count / maxCategoryCount) * 100)
                );
                const isSelected = selectedCategory === cat.category;
                return (
                  <button
                    key={cat.category}
                    type="button"
                    onMouseEnter={() => setSelectedCategory(cat.category)}
                    onFocus={() => setSelectedCategory(cat.category)}
                    onClick={() => setSelectedCategory(cat.category)}
                    className={`w-full text-left rounded-lg border p-2.5 transition-colors ${
                      isSelected
                        ? "border-[#f5b83d]/70 bg-[#142038]"
                        : "border-[#1b2940] bg-[#0b1322] hover:border-[#2d4366]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <span className="font-medium text-slate-100 truncate">
                        {cat.category}
                      </span>
                      <span className="font-mono text-slate-300 tabular-nums shrink-0">
                        {cat.count} ({cat.percentage}%) · Avg {cat.averageScore}
                        /100
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded bg-[#16233a] overflow-hidden">
                      <div
                        className="h-full rounded transition-all duration-200"
                        style={{
                          width: `${widthPct}%`,
                          background:
                            cat.averageScore >= 70
                              ? "linear-gradient(90deg, #f5b83d, #f87171)"
                              : cat.averageScore >= 35
                                ? "linear-gradient(90deg, #3b82f6, #f5b83d)"
                                : "linear-gradient(90deg, #3b82f6, #34d399)",
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Recent Score Trend SVG Chart (only renders full chart when scans exist, clear empty state otherwise) */}
      <div className="rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1c2940] pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#f5b83d]" />
              Recent Risk Score Timeline
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Hover or tap any bar to inspect that scan&apos;s risk score and
              category
            </p>
          </div>
          {activeTrendPoint && (
            <div className="text-xs text-slate-200 bg-[#0b1322] border border-[#223452] rounded-lg px-3 py-1.5 flex items-center gap-2 max-w-full">
              {getKindIcon(activeTrendPoint.kind)}
              <span className="truncate max-w-[200px] sm:max-w-[280px]">
                {activeTrendPoint.title}
              </span>
              <span className="font-mono font-semibold text-[#f5b83d] tabular-nums shrink-0">
                {activeTrendPoint.score}/100 ({activeTrendPoint.riskLevel})
              </span>
            </div>
          )}
        </div>

        {metrics.recentTrend.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400">
            Your last 12 scan scores will plot here chronologically once you run
            a check.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 600 138"
              className="w-full min-w-[360px] h-36"
              role="img"
              aria-label="Recent risk score timeline chart"
            >
              {/* Reference threshold lines: 35 (Medium) and 70 (High) */}
              <line
                x1="28"
                y1="20"
                x2="588"
                y2="20"
                stroke="#1c2940"
                strokeDasharray="3 3"
              />
              <line
                x1="28"
                y1="50"
                x2="588"
                y2="50"
                stroke="#29384f"
                strokeDasharray="3 3"
              />
              <line
                x1="28"
                y1="85"
                x2="588"
                y2="85"
                stroke="#29384f"
                strokeDasharray="3 3"
              />
              <line x1="28" y1="112" x2="588" y2="112" stroke="#24344e" />
              <text
                x="4"
                y="24"
                className="fill-slate-500 text-[9px] font-mono tabular-nums"
              >
                100
              </text>
              <text
                x="8"
                y="53"
                className="fill-slate-500 text-[9px] font-mono tabular-nums"
              >
                70
              </text>
              <text
                x="8"
                y="88"
                className="fill-slate-500 text-[9px] font-mono tabular-nums"
              >
                35
              </text>
              <text
                x="12"
                y="114"
                className="fill-slate-500 text-[9px] font-mono tabular-nums"
              >
                0
              </text>

              {metrics.recentTrend.map((pt, i) => {
                const slotWidth = 548 / Math.max(metrics.recentTrend.length, 1);
                const barWidth = Math.min(34, Math.max(14, slotWidth * 0.56));
                const x = 36 + i * slotWidth + (slotWidth - barWidth) / 2;
                const barHeight = Math.max(4, (pt.score / 100) * 92);
                const y = 112 - barHeight;
                const isActive = activeTrendPoint?.id === pt.id;
                return (
                  <g
                    key={pt.id}
                    tabIndex={0}
                    role="button"
                    aria-label={`Scan #${pt.index}: ${pt.title}, ${pt.score} out of 100 (${pt.riskLevel}). Press Enter to inspect.`}
                    className="cursor-pointer focus:outline-none"
                    onMouseEnter={() => setHoveredTrendId(pt.id)}
                    onFocus={() => setHoveredTrendId(pt.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        const rec = records.find((r) => r.id === pt.id);
                        if (rec) onInspectRecord(rec);
                      }
                    }}
                    onClick={() => {
                      const rec = records.find((r) => r.id === pt.id);
                      if (rec) onInspectRecord(rec);
                    }}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      rx="4"
                      fill={getRiskColorHex(pt.riskLevel)}
                      opacity={isActive ? 1 : 0.78}
                    />
                    <text
                      x={x + barWidth / 2}
                      y={128}
                      textAnchor="middle"
                      className="fill-slate-400 text-[9px] font-mono tabular-nums"
                    >
                      #{pt.index}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* Bottom Row: Recent Analysis History + Official 1930 Emergency Card */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Recent Analysis History */}
        <div className="lg:col-span-7 rounded-xl border border-[#1e2d45] bg-[#0f1729] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-[#1c2940] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <History className="w-4 h-4 text-[#f5b83d]" />
                Recent Analysis History
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Latest checks across messages, website URLs, and voice calls
              </p>
            </div>
            {records.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate("history")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#f5b83d] hover:underline whitespace-nowrap shrink-0"
              >
                View all ({records.length})
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {recentRecords.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <ShieldCheck className="w-8 h-8 text-[#60a5fa] mx-auto" />
              <div className="text-sm font-semibold text-slate-100">
                No analysis history yet
              </div>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                Paste a suspicious message or website link to generate your
                first explainable safety report.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate("messages")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-lg bg-[#f5b83d] text-[#0b1220] text-xs font-semibold hover:bg-[#ffca5b]"
                >
                  Analyze First Message
                </button>
                <button
                  type="button"
                  onClick={onRunSampleMessage}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-lg border border-[#2b4269] bg-[#13223b] text-xs font-medium text-slate-100 hover:border-[#60a5fa]"
                >
                  Test Sample Scam
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#1b2940]">
              {recentRecords.map((rec) => {
                const theme = getRiskTheme(rec.risk_level);
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => onInspectRecord(rec)}
                    className="w-full text-left py-3 first:pt-1 last:pb-1 hover:bg-[#131f36] px-2 -mx-2 rounded-lg transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1 text-slate-300 font-medium">
                          {getKindIcon(rec.kind)}
                          {getKindLabel(rec.kind)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${theme.textClass}`}>
                          {rec.risk_level} ({rec.risk_score}/100)
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{rec.scam_category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" />
                          {new Date(rec.analyzed_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm font-medium text-slate-100 truncate">
                        {rec.title}
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#f5b83d] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Official 1930 Emergency Helpline & Emergency Response Quick Card */}
        <div className="lg:col-span-5 rounded-xl border border-[#bfd6f6] bg-white text-[#0b2347] overflow-hidden shadow-lg">
          <div className="bg-gradient-to-r from-[#092b61] to-[#1352b0] px-5 py-3.5 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-white shrink-0" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Govt. of India · National Helpline
              </span>
            </div>
            <span className="text-[11px] font-semibold text-blue-100">
              24×7 Support
            </span>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-xl bg-[#0d3e8a] text-white flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </span>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#3b5d91]">
                    Cyber Crime Helpline
                  </div>
                  <div className="font-mono text-4xl font-extrabold text-[#092b61] tabular-nums leading-none mt-0.5">
                    1930
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("emergency")}
                className="text-xs font-bold text-[#0d3e8a] bg-[#eef4ff] border border-[#c7dcfa] rounded-lg px-3 py-2 hover:bg-[#dfebff] transition-colors whitespace-nowrap shrink-0"
              >
                Emergency Guide
              </button>
            </div>

            <p className="text-xs sm:text-sm font-semibold text-[#0b2347] leading-relaxed">
              If you become a victim of online financial fraud, report it
              immediately by calling 1930.
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <a
                href="tel:1930"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#0d3e8a] text-white text-sm font-bold hover:bg-[#092b61] transition-colors whitespace-nowrap"
              >
                <PhoneCall className="w-4 h-4 shrink-0" />
                Call Now
              </a>
              <a
                href="https://cybercrime.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl border-2 border-[#0d3e8a] bg-white text-[#0d3e8a] text-xs sm:text-sm font-semibold hover:bg-[#eef4ff] transition-colors whitespace-nowrap"
              >
                cybercrime.gov.in
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>

            <div className="flex items-start gap-2 text-[11px] text-[#35507a] leading-relaxed border-t border-[#e1ecfc] pt-2.5">
              <LockKeyhole className="w-3.5 h-3.5 text-[#0d3e8a] shrink-0 mt-0.5" />
              <span>
                1930 is the Government of India&apos;s official National Cyber
                Crime Helpline — not a private HelpBridge phone number.
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
