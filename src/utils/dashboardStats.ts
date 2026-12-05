import type {
  RiskLevel,
  ScamAnalysisResult,
  ScanHistoryItem,
  ScanKind,
  UnifiedScanRecord,
  UrlAnalysisResult,
  VoiceAnalysisResult,
} from "../types/scam";
import { detectLanguagesAndScripts } from "../data/multilingualData";

export interface RiskDistributionItem {
  level: RiskLevel;
  label: string;
  count: number;
  percentage: number;
}

export interface CategoryDistributionItem {
  category: string;
  count: number;
  percentage: number;
  averageScore: number;
  highRiskCount: number;
}

export interface ScanKindBreakdownItem {
  kind: ScanKind;
  label: string;
  count: number;
  percentage: number;
}

export interface RecentScorePoint {
  id: string;
  index: number;
  kind: ScanKind;
  title: string;
  category: string;
  score: number;
  riskLevel: RiskLevel;
  analyzedAt: string;
}

export interface DashboardMetrics {
  totalScans: number;
  highRiskCount: number;
  mediumRiskCount: number;
  lowRiskCount: number;
  averageRiskScore: number | null;
  highestRiskScore: number | null;
  aiScanCount: number;
  localScanCount: number;
  riskDistribution: RiskDistributionItem[];
  categoryDistribution: CategoryDistributionItem[];
  kindBreakdown: ScanKindBreakdownItem[];
  recentTrend: RecentScorePoint[];
  latestScanAt: string | null;
}

export function createMessageScanRecord(
  analysis: ScamAnalysisResult
): UnifiedScanRecord {
  const cleanText = analysis.analyzed_text.trim();
  const snippet =
    cleanText.length > 110 ? `${cleanText.slice(0, 110)}...` : cleanText;
  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "message",
    title: analysis.summary || `${analysis.channel} message check`,
    snippet,
    risk_score: analysis.risk_score,
    risk_level: analysis.risk_level,
    scam_category: analysis.scam_category,
    channel_or_source: analysis.channel,
    language_label: analysis.detected_language || "English",
    analyzed_at: analysis.analyzed_at || new Date().toISOString(),
    engine: analysis.source,
    message_result: analysis,
  };
}

export function createUrlScanRecord(
  urlResult: UrlAnalysisResult
): UnifiedScanRecord {
  const hasPhishingSignals = urlResult.phishing_indicators.length > 0;
  const category =
    urlResult.risk_level === "HIGH" || hasPhishingSignals
      ? "Phishing"
      : "URL Safety Check";
  return {
    id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "url",
    title: urlResult.domain_info.hostname || urlResult.submitted_url,
    snippet: urlResult.submitted_url,
    risk_score: urlResult.risk_score,
    risk_level: urlResult.risk_level,
    scam_category: category,
    channel_or_source: "Website URL",
    language_label: "URL",
    analyzed_at: urlResult.analyzed_at || new Date().toISOString(),
    engine: urlResult.source,
    url_result: urlResult,
  };
}

export function createVoiceScanRecord(
  voiceResult: VoiceAnalysisResult
): UnifiedScanRecord {
  const cleanTranscript = voiceResult.transcript.trim();
  const snippet =
    cleanTranscript.length > 110
      ? `${cleanTranscript.slice(0, 110)}...`
      : cleanTranscript;
  return {
    id: `voice-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "voice",
    title: voiceResult.file_name || "Voice call recording",
    snippet: snippet || voiceResult.analysis.summary,
    risk_score: voiceResult.analysis.risk_score,
    risk_level: voiceResult.analysis.risk_level,
    scam_category: voiceResult.analysis.scam_category,
    channel_or_source: "Voice Audio",
    language_label: voiceResult.analysis.detected_language || "English",
    analyzed_at: voiceResult.analysis.analyzed_at || new Date().toISOString(),
    engine: voiceResult.analysis.source,
    voice_result: voiceResult,
  };
}

function hydrateMessageResult(
  result: ScamAnalysisResult
): ScamAnalysisResult {
  if (result.detected_language && result.preferred_language) {
    return result;
  }
  const langInfo = detectLanguagesAndScripts(result.analyzed_text || "");
  return {
    ...result,
    detected_language: result.detected_language ?? langInfo.detected_language,
    detected_languages: result.detected_languages ?? langInfo.detected_languages,
    is_mixed_language: result.is_mixed_language ?? langInfo.is_mixed_language,
    preferred_language: result.preferred_language ?? "English",
    localized_summary: result.localized_summary ?? result.summary,
    localized_actions:
      result.localized_actions ?? result.recommended_actions,
  };
}

export function parseStoredScanRecords(raw: unknown): UnifiedScanRecord[] {
  if (!Array.isArray(raw)) return [];

  const records: UnifiedScanRecord[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;

    // Modern UnifiedScanRecord format
    if (
      (obj.kind === "message" || obj.kind === "url" || obj.kind === "voice") &&
      typeof obj.risk_score === "number" &&
      (obj.risk_level === "LOW" ||
        obj.risk_level === "MEDIUM" ||
        obj.risk_level === "HIGH")
    ) {
      const msgRes =
        obj.message_result && typeof obj.message_result === "object"
          ? hydrateMessageResult(obj.message_result as ScamAnalysisResult)
          : undefined;
      records.push({
        id:
          typeof obj.id === "string" && obj.id
            ? obj.id
            : `rec-${Date.now()}-${records.length}`,
        kind: obj.kind,
        title: typeof obj.title === "string" ? obj.title : "Saved check",
        snippet: typeof obj.snippet === "string" ? obj.snippet : "",
        risk_score: Math.max(0, Math.min(100, Math.round(obj.risk_score))),
        risk_level: obj.risk_level,
        scam_category:
          typeof obj.scam_category === "string" && obj.scam_category
            ? obj.scam_category
            : "Other Scam Pattern",
        channel_or_source:
          typeof obj.channel_or_source === "string"
            ? obj.channel_or_source
            : "Message",
        language_label:
          typeof obj.language_label === "string"
            ? obj.language_label
            : "English",
        analyzed_at:
          typeof obj.analyzed_at === "string"
            ? obj.analyzed_at
            : new Date().toISOString(),
        engine: obj.engine === "gemini" ? "gemini" : "local",
        message_result: msgRes,
        url_result:
          obj.url_result && typeof obj.url_result === "object"
            ? (obj.url_result as UrlAnalysisResult)
            : undefined,
        voice_result:
          obj.voice_result && typeof obj.voice_result === "object"
            ? (obj.voice_result as VoiceAnalysisResult)
            : undefined,
      });
      continue;
    }

    // Legacy ScanHistoryItem migration (scamshield_history_v2)
    const legacy = entry as Partial<ScanHistoryItem>;
    if (
      legacy.result &&
      typeof legacy.result === "object" &&
      typeof legacy.result.risk_score === "number" &&
      typeof legacy.result.analyzed_text === "string"
    ) {
      const hydrated = hydrateMessageResult(legacy.result);
      records.push({
        id:
          typeof legacy.id === "string" && legacy.id
            ? legacy.id
            : `legacy-${Date.now()}-${records.length}`,
        kind: "message",
        title: hydrated.summary || `${hydrated.channel} message check`,
        snippet:
          typeof legacy.snippet === "string"
            ? legacy.snippet
            : hydrated.analyzed_text.slice(0, 110),
        risk_score: Math.max(0, Math.min(100, Math.round(hydrated.risk_score))),
        risk_level: hydrated.risk_level,
        scam_category: hydrated.scam_category,
        channel_or_source: legacy.channel || hydrated.channel || "Message",
        language_label: hydrated.detected_language || "English",
        analyzed_at: hydrated.analyzed_at || new Date().toISOString(),
        engine: hydrated.source,
        message_result: hydrated,
      });
    }
  }

  return records;
}

export function computeDashboardMetrics(
  records: UnifiedScanRecord[]
): DashboardMetrics {
  const totalScans = records.length;

  if (totalScans === 0) {
    return {
      totalScans: 0,
      highRiskCount: 0,
      mediumRiskCount: 0,
      lowRiskCount: 0,
      averageRiskScore: null,
      highestRiskScore: null,
      aiScanCount: 0,
      localScanCount: 0,
      riskDistribution: [
        { level: "HIGH", label: "High Risk", count: 0, percentage: 0 },
        { level: "MEDIUM", label: "Medium Risk", count: 0, percentage: 0 },
        { level: "LOW", label: "Low Risk", count: 0, percentage: 0 },
      ],
      categoryDistribution: [],
      kindBreakdown: [
        { kind: "message", label: "Messages", count: 0, percentage: 0 },
        { kind: "url", label: "Website URLs", count: 0, percentage: 0 },
        { kind: "voice", label: "Voice Calls", count: 0, percentage: 0 },
      ],
      recentTrend: [],
      latestScanAt: null,
    };
  }

  let highRiskCount = 0;
  let mediumRiskCount = 0;
  let lowRiskCount = 0;
  let scoreSum = 0;
  let highestRiskScore = 0;
  let aiScanCount = 0;
  let localScanCount = 0;

  const categoryMap = new Map<
    string,
    { count: number; scoreSum: number; highRiskCount: number }
  >();
  const kindCounts: Record<ScanKind, number> = {
    message: 0,
    url: 0,
    voice: 0,
  };

  for (const rec of records) {
    if (rec.risk_level === "HIGH") highRiskCount += 1;
    else if (rec.risk_level === "MEDIUM") mediumRiskCount += 1;
    else lowRiskCount += 1;

    scoreSum += rec.risk_score;
    if (rec.risk_score > highestRiskScore) highestRiskScore = rec.risk_score;

    if (rec.engine === "gemini") aiScanCount += 1;
    else localScanCount += 1;

    kindCounts[rec.kind] += 1;

    const cat = rec.scam_category || "Other Scam Pattern";
    const existing = categoryMap.get(cat) ?? {
      count: 0,
      scoreSum: 0,
      highRiskCount: 0,
    };
    existing.count += 1;
    existing.scoreSum += rec.risk_score;
    if (rec.risk_level === "HIGH") existing.highRiskCount += 1;
    categoryMap.set(cat, existing);
  }

  const pct = (count: number) => Math.round((count / totalScans) * 100);

  const riskDistribution: RiskDistributionItem[] = [
    {
      level: "HIGH",
      label: "High Risk",
      count: highRiskCount,
      percentage: pct(highRiskCount),
    },
    {
      level: "MEDIUM",
      label: "Medium Risk",
      count: mediumRiskCount,
      percentage: pct(mediumRiskCount),
    },
    {
      level: "LOW",
      label: "Low Risk",
      count: lowRiskCount,
      percentage: pct(lowRiskCount),
    },
  ];

  const categoryDistribution: CategoryDistributionItem[] = Array.from(
    categoryMap.entries()
  )
    .map(([category, stats]) => ({
      category,
      count: stats.count,
      percentage: pct(stats.count),
      averageScore: Math.round(stats.scoreSum / stats.count),
      highRiskCount: stats.highRiskCount,
    }))
    .sort((a, b) => b.count - a.count || b.averageScore - a.averageScore);

  const kindBreakdown: ScanKindBreakdownItem[] = [
    {
      kind: "message",
      label: "Messages",
      count: kindCounts.message,
      percentage: pct(kindCounts.message),
    },
    {
      kind: "url",
      label: "Website URLs",
      count: kindCounts.url,
      percentage: pct(kindCounts.url),
    },
    {
      kind: "voice",
      label: "Voice Calls",
      count: kindCounts.voice,
      percentage: pct(kindCounts.voice),
    },
  ];

  // Oldest -> newest for left-to-right trend display across last 12 real scans
  const recentTrend: RecentScorePoint[] = records
    .slice(0, 12)
    .reverse()
    .map((rec, idx) => ({
      id: rec.id,
      index: idx + 1,
      kind: rec.kind,
      title: rec.title,
      category: rec.scam_category,
      score: rec.risk_score,
      riskLevel: rec.risk_level,
      analyzedAt: rec.analyzed_at,
    }));

  return {
    totalScans,
    highRiskCount,
    mediumRiskCount,
    lowRiskCount,
    averageRiskScore: Math.round(scoreSum / totalScans),
    highestRiskScore,
    aiScanCount,
    localScanCount,
    riskDistribution,
    categoryDistribution,
    kindBreakdown,
    recentTrend,
    latestScanAt: records[0]?.analyzed_at ?? null,
  };
}
