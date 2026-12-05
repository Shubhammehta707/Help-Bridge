import {
  URL_CHECK_CATEGORIES,
  type RiskLevel,
  type UrlAnalysisResult,
  type UrlCheckCategory,
  type UrlCheckFinding,
  type UrlDomainInfo,
  type UrlExampleScenario,
  type UrlPhishingIndicator,
} from "../types/scam.ts";
import {
  deriveRiskLevelFromScore,
  findVerbatimInText,
  normalizeRiskLevel,
} from "./validateAnalysis.ts";

export const URL_EXAMPLES: UrlExampleScenario[] = [
  {
    id: "lookalike-sbi",
    label: "Fake bank KYC subdomain",
    expectedRisk: "HIGH",
    url: "http://onlinesbi.kyc-verify-portal.top/login/otp-update",
    note: "Impersonates a bank inside a subdomain on a suspicious .top domain over unencrypted HTTP.",
  },
  {
    id: "typosquat-paypal",
    label: "Lookalike brand spelling",
    expectedRisk: "HIGH",
    url: "https://paypa1-account-security.com/signin?redirect=verify",
    note: "Uses HTTPS yet substitutes '1' for 'l' in PayPal with a redirect query parameter.",
  },
  {
    id: "ip-login",
    label: "Raw IP address URL",
    expectedRisk: "HIGH",
    url: "http://198.51.100.24:8080/hdfc/kyc-submit.php",
    note: "Uses a numeric IP address and non-standard port instead of a verified bank domain.",
  },
  {
    id: "shortener-parcel",
    label: "URL shortener link",
    expectedRisk: "MEDIUM",
    url: "https://bit.ly/parcel-customs-fee-499",
    note: "Hides the true destination domain behind a link shortener.",
  },
  {
    id: "legitimate-example",
    label: "Official portal URL",
    expectedRisk: "LOW",
    url: "https://cybercrime.gov.in/",
    note: "Standard official government domain structure; still verify manually.",
  },
];

const URL_SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "buff.ly",
  "rb.gy",
  "cutt.ly",
  "shorturl.at",
  "tiny.cc",
  "rebrand.ly",
  "s.id",
  "cli.gs",
  "lnkd.in",
  "adf.ly",
  "v.gd",
]);

const KNOWN_BRANDS = [
  "paypal",
  "google",
  "gmail",
  "amazon",
  "flipkart",
  "apple",
  "icloud",
  "microsoft",
  "office",
  "netflix",
  "whatsapp",
  "instagram",
  "facebook",
  "onlinesbi",
  "sbi",
  "hdfcbank",
  "hdfc",
  "icicibank",
  "icici",
  "axisbank",
  "kotak",
  "paytm",
  "phonepe",
  "bhimupi",
  "fedex",
  "dhl",
  "bluedart",
  "delhivery",
  "indiapost",
  "uidai",
  "aadhaar",
  "incometax",
  "epfo",
  "binance",
  "coinbase",
];

const SUSPICIOUS_TLDS = new Set([
  "top",
  "xyz",
  "tk",
  "ml",
  "ga",
  "cf",
  "gq",
  "click",
  "work",
  "zip",
  "icu",
  "vip",
  "loan",
  "win",
  "bid",
  "buzz",
  "rest",
]);

const SENSITIVE_SUBDOMAIN_WORDS = [
  "login",
  "signin",
  "verify",
  "kyc",
  "secure",
  "update",
  "account",
  "support",
  "banking",
  "wallet",
  "claim",
  "refund",
];

const SECOND_LEVEL_TLDS = new Set([
  "co.in",
  "gov.in",
  "org.in",
  "net.in",
  "ac.in",
  "co.uk",
  "org.uk",
  "gov.uk",
  "com.au",
  "co.jp",
]);

function isIpv4(host: string): boolean {
  const parts = host.split(".");
  if (parts.length !== 4) return false;
  return parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255);
}

function isIpv6OrNumericIp(host: string): boolean {
  if (host.startsWith("[") && host.endsWith("]")) return true;
  if (/^\d+$/.test(host)) return true; // decimal integer IP
  if (/^0x[0-9a-f]+$/i.test(host)) return true; // hex IP
  if (/^(0x[0-9a-f]+|0[0-7]+|\d+)(\.(0x[0-9a-f]+|0[0-7]+|\d+)){3}$/i.test(host)) {
    return true;
  }
  return false;
}

function normalizeLeet(input: string): string {
  return input
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1/g, "l")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/rn/g, "m")
    .replace(/vv/g, "w");
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export const MAX_ANALYZABLE_URL_LENGTH = 4096;

export function parseSafeUrl(rawInput: string): UrlDomainInfo {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error("Please paste a URL to analyze.");
  }

  if (trimmed.length > MAX_ANALYZABLE_URL_LENGTH) {
    throw new Error(
      `URL is too long (${trimmed.length.toLocaleString()} characters). Please keep it under ${MAX_ANALYZABLE_URL_LENGTH.toLocaleString()} characters.`
    );
  }

  if (/\s/.test(trimmed)) {
    throw new Error(
      "URLs cannot contain spaces. Please paste a single website URL."
    );
  }

  const explicitNonWebScheme = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  const hasDoubleSlash = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  if (
    explicitNonWebScheme &&
    !hasDoubleSlash &&
    !["http", "https"].includes(explicitNonWebScheme[1].toLowerCase()) &&
    !/:\d+(?:\/|$)/.test(trimmed)
  ) {
    throw new Error(
      `Unsupported URL scheme (${explicitNonWebScheme[1].toLowerCase()}:). Only http:// and https:// web URLs are analyzed.`
    );
  }

  const hasExplicitScheme = hasDoubleSlash;
  const candidate = hasExplicitScheme ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(
      "That does not look like a valid web URL. Check the formatting and try again."
    );
  }

  const scheme = parsed.protocol.replace(":", "").toLowerCase();
  if (scheme !== "http" && scheme !== "https") {
    throw new Error(
      `Unsupported URL scheme (${scheme}:). Only http:// and https:// web URLs are analyzed.`
    );
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname) {
    throw new Error("Could not extract a domain or host from that URL.");
  }

  const isIp = isIpv4(hostname) || isIpv6OrNumericIp(hostname);
  let subdomains: string[] = [];
  let registeredDomain = hostname;
  let tld = "";

  if (!isIp) {
    const authorityPart = trimmed
      .replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, "")
      .split(/[/?#]/)[0];
    if (authorityPart.includes("..") || hostname.includes("..")) {
      throw new Error(
        "That URL contains consecutive dots in the domain name. Check the formatting and try again."
      );
    }

    const labels = hostname.split(".").filter(Boolean);
    const validLabelRegex = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
    const allLabelsValid =
      labels.length > 0 && labels.every((lbl) => validLabelRegex.test(lbl));

    if (!allLabelsValid) {
      throw new Error(
        "That does not appear to be a valid web domain. Check the formatting and try again."
      );
    }

    if (hostname !== "localhost") {
      if (labels.length < 2) {
        throw new Error(
          "Please enter a full web URL with a domain extension (for example, https://example.com)."
        );
      }
      const lastLabel = labels[labels.length - 1];
      if (!/^(?:[a-z]{2,24}|xn--[a-z0-9]{2,59})$/i.test(lastLabel)) {
        throw new Error(
          "The domain extension in that URL does not appear valid. Check the formatting and try again."
        );
      }
    }

    if (labels.length >= 2) {
      const lastTwo = `${labels[labels.length - 2]}.${labels[labels.length - 1]}`;
      if (labels.length >= 3 && SECOND_LEVEL_TLDS.has(lastTwo)) {
        registeredDomain = `${labels[labels.length - 3]}.${lastTwo}`;
        subdomains = labels.slice(0, labels.length - 3);
        tld = lastTwo;
      } else {
        registeredDomain = lastTwo;
        subdomains = labels.slice(0, labels.length - 2);
        tld = labels[labels.length - 1];
      }
    }
  }

  const hasUserinfoAt = Boolean(parsed.username || parsed.password) || trimmed.includes("@");

  return {
    normalized_url: parsed.toString(),
    scheme: hasExplicitScheme ? scheme : "unspecified",
    scheme_assumed: !hasExplicitScheme,
    hostname,
    subdomains,
    registered_domain: registeredDomain,
    tld,
    port: parsed.port || "",
    path_and_query: `${parsed.pathname}${parsed.search}${parsed.hash}`,
    is_ip_address: isIp,
    is_shortener: URL_SHORTENERS.has(hostname) || URL_SHORTENERS.has(registeredDomain),
    has_punycode: hostname.includes("xn--") || /[^\x00-\x7F]/.test(trimmed),
    has_userinfo_at: hasUserinfoAt,
    reputation_available: false,
    reputation_source: "Not queried",
    reputation_limitation:
      "External domain reputation and registration lookup was not performed. Assessment relies on URL structure and pattern analysis only.",
    dns_resolves: null,
  };
}

export function normalizeUrlCategory(value: unknown): UrlCheckCategory {
  if (typeof value === "string") {
    const lower = value.trim().toLowerCase();
    const exact = URL_CHECK_CATEGORIES.find((c) => c.toLowerCase() === lower);
    if (exact) return exact;
    if (lower.includes("spell") || lower.includes("typo") || lower.includes("homoglyph")) {
      return "Domain spelling anomalies";
    }
    if (lower.includes("lookalike") || lower.includes("brand")) {
      return "Lookalike brand names";
    }
    if (lower.includes("short")) return "URL shorteners";
    if (lower.includes("subdomain")) return "Suspicious subdomains";
    if (lower.includes("http")) return "HTTP versus HTTPS";
    if (lower.includes("ip")) return "IP addresses used as domains";
  }
  return "Unusual URL patterns";
}

function enforceNonAbsoluteUrlLanguage(text: string): string {
  return text
    .replace(/\b100%\s*(safe|legitimate|genuine|malicious|phishing)\b/gi, "indicative")
    .replace(/\bguaranteed\s+(safe|legitimate)\b/gi, "no obvious lexical anomalies detected")
    .replace(/\bconfirmed\s+(malicious|phishing|scam)\b/gi, "potential phishing indicators")
    .replace(/\bhttps\s+(proves|means|guarantees)\b/gi, "HTTPS encrypts traffic, though it never proves")
    .replace(/\bpadlock\s+(proves|means|guarantees)\b/gi, "a padlock encrypts traffic, though it never proves");
}

export function buildHttpsCaveat(domainInfo: UrlDomainInfo): string {
  if (domainInfo.scheme === "http") {
    return "This URL uses unencrypted HTTP, meaning traffic can be intercepted or tampered with. Even if it used HTTPS, encryption alone never proves a site is legitimate.";
  }
  if (domainInfo.scheme_assumed) {
    return "No protocol (http:// or https://) was included. Note that even when a website uses HTTPS, a padlock only encrypts transit and does NOT prove the website is legitimate.";
  }
  return "This URL uses HTTPS, which encrypts data in transit — however, phishing and scam websites routinely use free HTTPS certificates. HTTPS never proves a website is legitimate.";
}

export function analyzeUrlLocally(
  rawInput: string,
  overrideDomainInfo?: UrlDomainInfo
): UrlAnalysisResult {
  const domainInfo = overrideDomainInfo ?? parseSafeUrl(rawInput);
  const indicators: UrlPhishingIndicator[] = [];
  let score = 0;

  // 1. IP address as domain
  if (domainInfo.is_ip_address) {
    score += 42;
    indicators.push({
      category: "IP addresses used as domains",
      title: "Numeric IP address used instead of domain name",
      severity: "HIGH",
      evidence: domainInfo.hostname,
      explanation:
        "Legitimate banks, couriers, and public services almost never ask users to sign in on a raw IP address.",
    });
  }

  // 2. HTTP vs HTTPS
  if (domainInfo.scheme === "http") {
    score += 20;
    indicators.push({
      category: "HTTP versus HTTPS",
      title: "Unencrypted HTTP connection",
      severity: "MEDIUM",
      evidence: "http://",
      explanation:
        "Data sent over HTTP is unencrypted. Never enter passwords, OTPs, or payment details on an HTTP site.",
    });
  }

  // 3. URL Shortener
  if (domainInfo.is_shortener) {
    score += 35;
    indicators.push({
      category: "URL shorteners",
      title: "Shortened link hides destination domain",
      severity: "MEDIUM",
      evidence: domainInfo.hostname,
      explanation:
        "URL shorteners mask the real website address until clicked, making it harder to spot lookalike domains beforehand.",
    });
  }

  // 4. Domain spelling anomalies (punycode, leet digits, excessive hyphens)
  const sld = domainInfo.is_ip_address
    ? ""
    : domainInfo.registered_domain.split(".")[0] || "";
  const hasDigitsInDomain = !domainInfo.is_ip_address && /\d/.test(sld);
  const hyphenCount = (sld.match(/-/g) || []).length;

  if (domainInfo.has_punycode) {
    score += 34;
    indicators.push({
      category: "Domain spelling anomalies",
      title: "Internationalized / punycode characters in domain",
      severity: "HIGH",
      evidence: domainInfo.hostname,
      explanation:
        "Domains containing 'xn--' or non-ASCII characters can visually imitate familiar letters (homoglyph attacks).",
    });
  }

  // 5. Lookalike brand detection (on registered domain & subdomains)
  if (!domainInfo.is_ip_address && !domainInfo.is_shortener) {
    const normalizedSld = normalizeLeet(sld);
    const sldTokens = sld.split("-").filter(Boolean);
    const normalizedTokens = sldTokens.map(normalizeLeet);

    let brandMatched = false;
    for (const brand of KNOWN_BRANDS) {
      if (brand.length < 3) continue;

      // Exact leet-speak spoofing e.g. paypa1 -> paypal, sb1 -> sbi
      if (
        (normalizedSld.includes(brand) && !sld.includes(brand)) ||
        normalizedTokens.some((t, idx) => t === brand && sldTokens[idx] !== brand)
      ) {
        brandMatched = true;
        score += 36;
        indicators.push({
          category: "Domain spelling anomalies",
          title: `Lookalike character substitution near "${brand}"`,
          severity: "HIGH",
          evidence: domainInfo.registered_domain,
          explanation: `The domain uses number or letter substitutions that resemble "${brand}", a common typosquatting tactic.`,
        });
        break;
      }

      // Close edit-distance typosquatting on main domain label (e.g. paypall, amaz0n, hdfcbnk)
      if (
        brand.length >= 5 &&
        sld !== brand &&
        (levenshtein(sld, brand) === 1 ||
          sldTokens.some((tok) => tok !== brand && levenshtein(tok, brand) === 1))
      ) {
        brandMatched = true;
        score += 34;
        indicators.push({
          category: "Domain spelling anomalies",
          title: `Possible misspelled brand name near "${brand}"`,
          severity: "HIGH",
          evidence: domainInfo.registered_domain,
          explanation: `The domain spelling is one character away from "${brand}", which may indicate a typosquatting domain.`,
        });
        break;
      }

      // Brand name embedded alongside extra keywords (e.g., paypal-account-security.com)
      if (sld.includes(brand) && sld !== brand && (hyphenCount >= 1 || sld.length > brand.length + 2)) {
        brandMatched = true;
        score += 28;
        indicators.push({
          category: "Lookalike brand names",
          title: `Brand keyword "${brand}" combined with extra domain words`,
          severity: "HIGH",
          evidence: domainInfo.registered_domain,
          explanation: `Combining a well-known name like "${brand}" with extra words or hyphens is frequently used in phishing domains.`,
        });
        break;
      }
    }

    if (!brandMatched && hasDigitsInDomain && hyphenCount >= 1) {
      score += 16;
      indicators.push({
        category: "Domain spelling anomalies",
        title: "Mixed digits and hyphens in primary domain",
        severity: "MEDIUM",
        evidence: domainInfo.registered_domain,
        explanation:
          "Domains mixing numbers and hyphens can be generated to look similar to official portals.",
      });
    }
  }

  // 6. Suspicious subdomains
  if (domainInfo.subdomains.length > 0) {
    const joinedSubs = domainInfo.subdomains.join(".");
    const brandInSubdomain = KNOWN_BRANDS.find(
      (b) =>
        b.length >= 3 &&
        joinedSubs.includes(b) &&
        !domainInfo.registered_domain.includes(b)
    );
    const sensitiveSubWords = SENSITIVE_SUBDOMAIN_WORDS.filter((w) =>
      joinedSubs.includes(w)
    );

    if (brandInSubdomain) {
      score += 35;
      indicators.push({
        category: "Suspicious subdomains",
        title: `Brand name "${brandInSubdomain}" placed in subdomain`,
        severity: "HIGH",
        evidence: joinedSubs,
        explanation: `The URL puts "${brandInSubdomain}" before the real registered domain (${domainInfo.registered_domain}), a classic trick to fool quick readers.`,
      });
    } else if (domainInfo.subdomains.length >= 3 || sensitiveSubWords.length > 0) {
      score += 20;
      indicators.push({
        category: "Suspicious subdomains",
        title:
          domainInfo.subdomains.length >= 3
            ? "Deeply nested subdomain chain"
            : "Sensitive action keyword in subdomain",
        severity: "MEDIUM",
        evidence: joinedSubs,
        explanation:
          "Attackers often use deceptive subdomains like 'kyc-verify' or 'secure-login' on unrelated domains.",
      });
    }
  }

  // 7. Unusual URL patterns
  if (domainInfo.has_userinfo_at) {
    score += 38;
    indicators.push({
      category: "Unusual URL patterns",
      title: "Contains '@' symbol before host",
      severity: "HIGH",
      evidence: "@",
      explanation:
        "An '@' symbol in a web URL can trick users into thinking the text before '@' is the destination, while the browser actually visits what follows '@'.",
    });
  }

  if (domainInfo.tld && SUSPICIOUS_TLDS.has(domainInfo.tld)) {
    score += 18;
    indicators.push({
      category: "Unusual URL patterns",
      title: `Low-trust or frequently abused top-level domain (.${domainInfo.tld})`,
      severity: "MEDIUM",
      evidence: `.${domainInfo.tld}`,
      explanation: `The .${domainInfo.tld} domain extension is frequently seen in disposable phishing campaigns.`,
    });
  }

  if (domainInfo.port && domainInfo.port !== "80" && domainInfo.port !== "443") {
    score += 20;
    indicators.push({
      category: "Unusual URL patterns",
      title: `Non-standard network port (:${domainInfo.port})`,
      severity: "MEDIUM",
      evidence: `:${domainInfo.port}`,
      explanation:
        "Standard consumer websites rarely require unusual port numbers in links sent by message.",
    });
  }

  const lowerPath = domainInfo.path_and_query.toLowerCase();
  const trimmedLength = rawInput.trim().length;
  const hasExecutableDownload = /(\.apk|\.exe|\.scr|\.bat|\.msi|\.zip)(\?|$)/.test(lowerPath);
  const hasExternalRedirect = /(redirect=|next=|url=|return=|goto=)(https?:|%2f%2f|\/\/)/i.test(lowerPath);
  const hasRedirectParam = /(redirect=|next=|url=|return=|token=)/.test(lowerPath);

  if (hasExecutableDownload) {
    score += 32;
    indicators.push({
      category: "Unusual URL patterns",
      title: "Direct executable or archive download path",
      severity: "HIGH",
      evidence: domainInfo.path_and_query.slice(0, 60) || domainInfo.hostname,
      explanation:
        "Links ending in .apk, .exe, .bat, .msi, or .zip from unfamiliar messages can install malware or malicious apps.",
    });
  } else if (hasExternalRedirect || hasRedirectParam) {
    score += hasExternalRedirect ? 24 : 15;
    indicators.push({
      category: "Unusual URL patterns",
      title: hasExternalRedirect
        ? "Open-redirect parameter pointing to another URL"
        : "Redirect or token parameter in URL",
      severity: "MEDIUM",
      evidence: domainInfo.path_and_query.slice(0, 60) || domainInfo.hostname,
      explanation:
        "Redirect parameters can bounce visitors from a familiar-looking site onto an unrelated phishing page.",
    });
  }

  if (trimmedLength > 110) {
    const isExtreme = trimmedLength > 500;
    score += isExtreme ? 30 : 15;
    indicators.push({
      category: "Unusual URL patterns",
      title: isExtreme
        ? `Extremely long URL (${trimmedLength.toLocaleString()} characters)`
        : "Unusually long URL path or query string",
      severity: "MEDIUM",
      evidence: domainInfo.path_and_query.slice(0, 60) || domainInfo.hostname,
      explanation: isExtreme
        ? "Extremely long URLs can be used to hide deceptive parameters, tracking tokens, or redirect targets past the visible portion of an address bar."
        : "Overly long URLs are often used to obscure the true destination or bury suspicious parameters.",
    });
  }

  const encodedMatches = rawInput.match(/%[0-9a-fA-F]{2}/g) ?? [];
  const hasSuspiciousChars =
    /[<>`"'\\]|%00|%3c|%3e/i.test(rawInput) || encodedMatches.length >= 5;
  if (hasSuspiciousChars) {
    score += 18;
    indicators.push({
      category: "Unusual URL patterns",
      title: "Suspicious special or heavily encoded characters",
      severity: "MEDIUM",
      evidence:
        rawInput.match(/[<>`"'\\]|%00|%3c|%3e|%[0-9a-fA-F]{2}/i)?.[0] ||
        domainInfo.path_and_query.slice(0, 40),
      explanation:
        "This URL contains unusual special characters or heavy percent-encoding, which attackers sometimes use to obfuscate destinations or inject parameters.",
    });
  }

  if (domainInfo.reputation_available && domainInfo.dns_resolves === false) {
    score += 14;
    indicators.push({
      category: "Unusual URL patterns",
      title: "Domain does not resolve in DNS",
      severity: "MEDIUM",
      evidence: domainInfo.hostname,
      explanation:
        "Read-only DNS lookup found no active A record for this host. The site may be unreachable, expired, taken down, or mistyped.",
    });
  }

  const clampedScore =
    indicators.length === 0 ? 8 : Math.max(0, Math.min(99, score));
  const risk_level: RiskLevel =
    clampedScore >= 65 ? "HIGH" : clampedScore >= 30 ? "MEDIUM" : "LOW";

  const checks: UrlCheckFinding[] = URL_CHECK_CATEGORIES.map((category) => {
    const matching = indicators.filter((ind) => ind.category === category);
    if (matching.length > 0) {
      const highestSeverity: RiskLevel = matching.some(
        (m) => m.severity === "HIGH"
      )
        ? "HIGH"
        : matching.some((m) => m.severity === "MEDIUM")
          ? "MEDIUM"
          : "LOW";
      return {
        category,
        detected: true,
        severity: highestSeverity,
        finding: matching[0].explanation,
      };
    }

    if (category === "HTTP versus HTTPS") {
      return {
        category,
        detected: false,
        severity: "LOW",
        finding:
          domainInfo.scheme === "https"
            ? "Uses HTTPS encryption (note: HTTPS does not verify legitimacy)."
            : "No HTTP scheme explicitly present.",
      };
    }

    return {
      category,
      detected: false,
      severity: "LOW",
      finding: "No obvious lexical anomalies detected for this check.",
    };
  });

  const summary =
    risk_level === "HIGH"
      ? `Multiple potential phishing indicators found in ${domainInfo.hostname}.`
      : risk_level === "MEDIUM"
        ? `Suspicious URL patterns detected in ${domainInfo.hostname} — do not open blindly.`
        : `No obvious lexical phishing patterns detected in ${domainInfo.hostname}, though safety is not guaranteed.`;

  const explanation =
    indicators.length > 0
      ? `URL inspection flagged ${indicators.length} potential phishing indicator${
          indicators.length === 1 ? "" : "s"
        } (${indicators.map((i) => i.category.toLowerCase()).join(", ")}), resulting in an indicative score of ${clampedScore}/100.`
      : "No obvious typosquatting, IP host, shortener, or suspicious subdomain patterns were detected in the URL text itself. Always verify unfamiliar links independently.";

  return {
    risk_score: clampedScore,
    risk_level,
    confidence: indicators.length >= 2 ? "MEDIUM" : "LOW",
    summary,
    explanation,
    https_caveat: buildHttpsCaveat(domainInfo),
    indicator_notice:
      risk_level === "LOW"
        ? "Heuristic check: no strong lexical phishing patterns found — this is not verified proof that the site is safe."
        : "Heuristic warning: potential phishing indicators were found in the URL structure — this is a risk signal, not verified malicious-site confirmation.",
    uncertainty_note:
      "Heuristic offline URL inspection examines domain structure without visiting the webpage or checking a live malware blocklist. It cannot guarantee a site is safe or confirm malicious intent.",
    phishing_indicators: indicators,
    checks,
    domain_info: domainInfo,
    recommended_actions:
      risk_level === "HIGH"
        ? [
            "Do not open or tap this URL in your browser.",
            "If this claims to be your bank, courier, or service provider, open their official app or type their known official web address manually.",
            "If you already visited the link and entered passwords or OTPs, change passwords immediately and contact your bank.",
          ]
        : risk_level === "MEDIUM"
          ? [
              "Do not enter login credentials, OTPs, or payment details on this URL.",
              "Verify the official website address through a trusted bookmark or search before proceeding.",
              "Avoid downloading any files or apps prompted by shortened or unfamiliar links.",
            ]
          : [
              "Confirm the registered domain matches the organization you expect before entering any sensitive information.",
              "Remember that an HTTPS padlock never proves a website is trustworthy.",
            ],
    source: "local",
    analyzed_at: new Date().toISOString(),
    submitted_url: rawInput.trim(),
  };
}

export function validateUrlAnalysisResponse(
  rawPayload: unknown,
  submittedUrl: string,
  domainInfo: UrlDomainInfo,
  source: "gemini" | "local"
): UrlAnalysisResult {
  if (!rawPayload || typeof rawPayload !== "object") {
    throw new Error("URL analysis response was not a valid JSON object.");
  }

  const data = rawPayload as Record<string, unknown>;
  const numericScore = Number(data.risk_score);
  if (!Number.isFinite(numericScore)) {
    throw new Error("URL analysis response contained an invalid risk_score.");
  }

  const risk_score = Math.max(0, Math.min(100, Math.round(numericScore)));
  // Keep risk_level strictly synchronized with risk_score thresholds (0-29 LOW, 30-64 MEDIUM, 65-100 HIGH)
  const risk_level = deriveRiskLevelFromScore(risk_score);
  const confidence = normalizeRiskLevel(data.confidence, 50);

  const rawIndicators = Array.isArray(data.phishing_indicators)
    ? data.phishing_indicators
    : [];
  const phishing_indicators: UrlPhishingIndicator[] = [];

  for (const item of rawIndicators) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const title = typeof rec.title === "string" ? rec.title.trim() : "";
    const explanation =
      typeof rec.explanation === "string"
        ? enforceNonAbsoluteUrlLanguage(rec.explanation.trim())
        : "";
    if (!title && !explanation) continue;

    const rawEvidence = typeof rec.evidence === "string" ? rec.evidence.trim() : "";
    const verifiedEvidence =
      rawEvidence &&
      (findVerbatimInText(submittedUrl, rawEvidence) ||
        findVerbatimInText(domainInfo.normalized_url, rawEvidence))
        ? rawEvidence
        : "";

    phishing_indicators.push({
      category: normalizeUrlCategory(rec.category),
      title: title || "Potential phishing indicator",
      severity: normalizeRiskLevel(rec.severity, risk_score),
      evidence: verifiedEvidence,
      explanation:
        explanation || "Inspect this URL segment carefully before trusting it.",
    });
  }

  const rawChecks = Array.isArray(data.checks) ? data.checks : [];
  const checkMap = new Map<UrlCheckCategory, UrlCheckFinding>();

  for (const item of rawChecks) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const cat = normalizeUrlCategory(rec.category);
    const detected = Boolean(rec.detected);
    checkMap.set(cat, {
      category: cat,
      detected,
      severity: detected ? normalizeRiskLevel(rec.severity, risk_score) : "LOW",
      finding:
        typeof rec.finding === "string" && rec.finding.trim()
          ? enforceNonAbsoluteUrlLanguage(rec.finding.trim())
          : detected
            ? "Potential indicator noticed during URL inspection."
            : "No anomaly observed for this check.",
    });
  }

  const checks: UrlCheckFinding[] = URL_CHECK_CATEGORIES.map((cat) => {
    const existing = checkMap.get(cat);
    if (existing) return existing;
    const matching = phishing_indicators.find((p) => p.category === cat);
    if (matching) {
      return {
        category: cat,
        detected: true,
        severity: matching.severity,
        finding: matching.explanation,
      };
    }
    return {
      category: cat,
      detected: false,
      severity: "LOW",
      finding:
        cat === "HTTP versus HTTPS" && domainInfo.scheme === "https"
          ? "Uses HTTPS encryption (note: HTTPS does not prove legitimacy)."
          : "No anomaly observed for this check.",
    };
  });

  const recommended_actions = Array.isArray(data.recommended_actions)
    ? data.recommended_actions
        .filter((s): s is string => typeof s === "string" && Boolean(s.trim()))
        .map((s) => enforceNonAbsoluteUrlLanguage(s.trim()))
        .slice(0, 5)
    : [];

  if (recommended_actions.length === 0) {
    recommended_actions.push(
      "Do not open unfamiliar links directly; open the official app or type the verified domain manually."
    );
  }

  return {
    risk_score,
    risk_level,
    confidence,
    summary:
      typeof data.summary === "string" && data.summary.trim()
        ? enforceNonAbsoluteUrlLanguage(data.summary.trim())
        : risk_level === "HIGH"
          ? `Strong potential phishing indicators detected in ${domainInfo.hostname}.`
          : risk_level === "MEDIUM"
            ? `Suspicious URL indicators detected in ${domainInfo.hostname}.`
            : `No obvious lexical phishing indicators detected in ${domainInfo.hostname}.`,
    explanation:
      typeof data.explanation === "string" && data.explanation.trim()
        ? enforceNonAbsoluteUrlLanguage(data.explanation.trim())
        : `Indicative URL risk score of ${risk_score}/100 based on structural and brand-similarity analysis.`,
    https_caveat: buildHttpsCaveat(domainInfo),
    indicator_notice:
      risk_level === "LOW"
        ? "Heuristic check: no strong lexical phishing patterns found — this is not verified proof that the site is safe."
        : "Heuristic warning: potential phishing indicators detected — this is a risk signal, not verified malicious-site confirmation.",
    uncertainty_note:
      typeof data.uncertainty_note === "string" && data.uncertainty_note.trim()
        ? enforceNonAbsoluteUrlLanguage(data.uncertainty_note.trim())
        : "URL analysis evaluates domain structure and known patterns without opening the website. HTTPS never proves legitimacy, and absence of indicators never guarantees safety.",
    phishing_indicators,
    checks,
    domain_info: domainInfo,
    recommended_actions,
    source,
    analyzed_at: new Date().toISOString(),
    submitted_url: submittedUrl.trim(),
  };
}
