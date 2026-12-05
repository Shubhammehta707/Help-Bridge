export type MessageChannel = "WhatsApp" | "SMS" | "Email" | "Other";

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export type ScamCategory =
  | "Banking Fraud"
  | "Fake KYC"
  | "Digital Arrest"
  | "Phishing"
  | "Courier Scam"
  | "Fake Job"
  | "Investment Fraud"
  | "Impersonation"
  | "Other Scam Pattern"
  | "No Clear Scam Pattern";

export type AnalysisDimension =
  | "Sender impersonation"
  | "Psychological manipulation"
  | "Artificial urgency"
  | "Financial requests"
  | "OTP, PIN and password harvesting"
  | "Suspicious links"
  | "Fake authority claims"
  | "Social engineering techniques";

export const ANALYSIS_DIMENSIONS: AnalysisDimension[] = [
  "Sender impersonation",
  "Psychological manipulation",
  "Artificial urgency",
  "Financial requests",
  "OTP, PIN and password harvesting",
  "Suspicious links",
  "Fake authority claims",
  "Social engineering techniques",
];

export interface DetectedSignal {
  dimension: AnalysisDimension;
  title: string;
  severity: RiskLevel;
  evidence: string;
  explanation: string;
}

export interface SuspiciousPhrase {
  phrase: string;
  dimension: AnalysisDimension;
  severity: RiskLevel;
  reason: string;
}

export interface DimensionCheck {
  dimension: AnalysisDimension;
  detected: boolean;
  severity: RiskLevel;
  finding: string;
}

export type SupportedLanguage =
  | "English"
  | "Hindi"
  | "Kannada"
  | "Tamil"
  | "Telugu"
  | "Malayalam"
  | "Bengali"
  | "Marathi";

export interface ScamAnalysisResult {
  risk_score: number;
  risk_level: RiskLevel;
  scam_category: ScamCategory;
  summary: string;
  detected_signals: DetectedSignal[];
  suspicious_phrases: SuspiciousPhrase[];
  explanation: string;
  recommended_actions: string[];
  confidence: RiskLevel;
  dimension_checks: DimensionCheck[];
  indicator_notice: string;
  uncertainty_note: string;
  if_already_responded: string[];
  verification_tip: string;
  detected_language: string;
  detected_languages: string[];
  is_mixed_language: boolean;
  preferred_language: SupportedLanguage;
  localized_summary: string;
  localized_actions: string[];
  source: "gemini" | "local";
  analyzed_at: string;
  channel: MessageChannel;
  analyzed_text: string;
}

export interface ExampleScenario {
  id: string;
  label: string;
  type: MessageChannel;
  expectedCategory: ScamCategory;
  expectedRisk: RiskLevel;
  languageLabel?: string;
  text: string;
}

export interface ScanHistoryItem {
  id: string;
  channel: MessageChannel;
  snippet: string;
  result: ScamAnalysisResult;
}

/* ---------------- URL Scam Analyzer Types ---------------- */

export type UrlCheckCategory =
  | "Domain spelling anomalies"
  | "Lookalike brand names"
  | "URL shorteners"
  | "Suspicious subdomains"
  | "HTTP versus HTTPS"
  | "IP addresses used as domains"
  | "Unusual URL patterns";

export const URL_CHECK_CATEGORIES: UrlCheckCategory[] = [
  "Domain spelling anomalies",
  "Lookalike brand names",
  "URL shorteners",
  "Suspicious subdomains",
  "HTTP versus HTTPS",
  "IP addresses used as domains",
  "Unusual URL patterns",
];

export interface UrlCheckFinding {
  category: UrlCheckCategory;
  detected: boolean;
  severity: RiskLevel;
  finding: string;
}

export interface UrlPhishingIndicator {
  category: UrlCheckCategory;
  title: string;
  severity: RiskLevel;
  evidence: string;
  explanation: string;
}

export interface UrlDomainInfo {
  normalized_url: string;
  scheme: string;
  scheme_assumed: boolean;
  hostname: string;
  subdomains: string[];
  registered_domain: string;
  tld: string;
  port: string;
  path_and_query: string;
  is_ip_address: boolean;
  is_shortener: boolean;
  has_punycode: boolean;
  has_userinfo_at: boolean;
  reputation_available: boolean;
  reputation_source: string;
  reputation_limitation: string;
  registrar?: string;
  registration_date?: string;
  expiration_date?: string;
  dns_resolves?: boolean | null;
}

export interface UrlAnalysisResult {
  risk_score: number;
  risk_level: RiskLevel;
  confidence: RiskLevel;
  summary: string;
  explanation: string;
  https_caveat: string;
  indicator_notice: string;
  uncertainty_note: string;
  phishing_indicators: UrlPhishingIndicator[];
  checks: UrlCheckFinding[];
  domain_info: UrlDomainInfo;
  recommended_actions: string[];
  source: "gemini" | "local";
  analyzed_at: string;
  submitted_url: string;
}

export interface UrlExampleScenario {
  id: string;
  label: string;
  expectedRisk: RiskLevel;
  url: string;
  note: string;
}

/* ---------------- AI Voice Scam Assistant Types ---------------- */

export interface VoicePillarCheck {
  label:
    | "Urgent money requests"
    | "Impersonation claims"
    | "Requests for secrecy"
    | "Threats & manipulation";
  detected: boolean;
  severity: RiskLevel;
  detail: string;
}

export interface VoiceAnalysisResult {
  transcript: string;
  analysis: ScamAnalysisResult;
  voice_pillars: VoicePillarCheck[];
  deepfake_detection_available: boolean;
  synthetic_voice_limitation: string;
  file_name: string;
  file_size_bytes: number;
  mime_type: string;
}

/* ---------------- SaaS Dashboard & Unified History Types ---------------- */

export type DashboardSection =
  | "overview"
  | "messages"
  | "url"
  | "voice"
  | "emergency"
  | "awareness"
  | "history"
  | "settings";

export type ScanKind = "message" | "url" | "voice";

export interface UnifiedScanRecord {
  id: string;
  kind: ScanKind;
  title: string;
  snippet: string;
  risk_score: number;
  risk_level: RiskLevel;
  scam_category: string;
  channel_or_source: string;
  language_label: string;
  analyzed_at: string;
  engine: "gemini" | "local";
  message_result?: ScamAnalysisResult;
  url_result?: UrlAnalysisResult;
  voice_result?: VoiceAnalysisResult;
}
