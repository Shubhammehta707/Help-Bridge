import {
  ANALYSIS_DIMENSIONS,
  type AnalysisDimension,
  type DetectedSignal,
  type DimensionCheck,
  type ExampleScenario,
  type MessageChannel,
  type RiskLevel,
  type ScamAnalysisResult,
  type ScamCategory,
  type SupportedLanguage,
  type SuspiciousPhrase,
} from "../types/scam";
import {
  findVerbatimInText,
  validateScamAnalysisResponse,
} from "../utils/validateAnalysis";
import {
  LOCALIZED_SAFETY_COPY,
  MULTILINGUAL_INDIAN_RULES,
  detectLanguagesAndScripts,
} from "./multilingualData";

export const EXAMPLES: ExampleScenario[] = [
  {
    id: "fake-kyc",
    label: "Fake bank KYC",
    type: "WhatsApp",
    expectedCategory: "Fake KYC",
    expectedRisk: "HIGH",
    text: "Your bank account will be blocked within 30 minutes. Your KYC has expired. Click this link immediately and submit your Aadhaar, PAN and OTP to avoid account suspension.",
  },
  {
    id: "digital-arrest",
    label: "Digital arrest threat",
    type: "SMS",
    expectedCategory: "Digital Arrest",
    expectedRisk: "HIGH",
    text: "This is an urgent notice from the CBI. Your Aadhaar has been linked to illegal activity. Do not disconnect this call. Transfer funds to the verification account immediately or you will be arrested.",
  },
  {
    id: "fake-job",
    label: "Fake job offer",
    type: "Email",
    expectedCategory: "Fake Job",
    expectedRisk: "HIGH",
    text: "Congratulations! You have been selected for a work from home job. Earn ₹8,000 daily. Pay a refundable registration fee of ₹499 today to secure your position. Limited vacancies.",
  },
  {
    id: "family-impersonation",
    label: "Family emergency scam",
    type: "WhatsApp",
    expectedCategory: "Impersonation",
    expectedRisk: "HIGH",
    text: "Hi, I'm in trouble and using a friend's number. Please don't call me, just send ₹15,000 urgently to this UPI ID. I'll explain everything later. Keep this between us.",
  },
  {
    id: "likely-safe",
    label: "Likely safe message",
    type: "SMS",
    expectedCategory: "No Clear Scam Pattern",
    expectedRisk: "LOW",
    text: "Your electricity bill payment of ₹1,240 was received on 04 December. Transaction reference: 82XXXX. For help, open the official electricity board app.",
  },
  {
    id: "courier-scam",
    label: "Courier customs hold",
    type: "SMS",
    expectedCategory: "Courier Scam",
    expectedRisk: "HIGH",
    text: "FedEx Customs Alert: Your parcel IN-77492 contains restricted items and is held at Mumbai Airport. Pay ₹2,400 clearance duty within 2 hours at bit.ly/parcel-clear-now or legal action will follow.",
  },
  {
    id: "investment-fraud",
    label: "Guaranteed crypto returns",
    type: "WhatsApp",
    expectedCategory: "Investment Fraud",
    expectedRisk: "HIGH",
    text: "Exclusive VIP Trading Group: Turn ₹10,000 into ₹45,000 in 48 hours with 100% guaranteed returns and zero risk. Join our Telegram desk now and deposit today before slots close.",
  },
  {
    id: "phishing-bank",
    label: "Card reward expiry phishing",
    type: "Email",
    expectedCategory: "Phishing",
    expectedRisk: "MEDIUM",
    languageLabel: "English",
    text: "Dear Customer, your 14,820 debit card reward points expire tonight. Click here to redeem ₹3,700 cash back by verifying your card number and CVV on our rewards portal.",
  },
  {
    id: "hinglish-kyc",
    label: "Hinglish Fake Bank KYC",
    type: "WhatsApp",
    expectedCategory: "Fake KYC",
    expectedRisk: "HIGH",
    languageLabel: "Hinglish (Mixed)",
    text: "Urgent Alert: Aapka bank khata band ho jayega kyunki aapka KYC expire ho gaya hai. Turant is link par click karein aur apna Aadhaar, PAN aur OTP bhejo warna account band hoga.",
  },
  {
    id: "hindi-digital-arrest",
    label: "Hindi Digital Arrest Threat",
    type: "WhatsApp",
    expectedCategory: "Digital Arrest",
    expectedRisk: "HIGH",
    languageLabel: "Hindi",
    text: "सीबीआई से जरूरी सूचना: आपके आधार से अवैध पार्सल जुड़ा है। तुरंत डिजिटल अरेस्ट वारंट से बचने के लिए किसी को मत बताना और अभी सत्यापन खाते में पैसे भेजें।",
  },
  {
    id: "kannada-kyc",
    label: "Kannada Bank KYC Scam",
    type: "SMS",
    expectedCategory: "Fake KYC",
    expectedRisk: "HIGH",
    languageLabel: "Kannada + English",
    text: "ಪ್ರಿಯ ಗ್ರಾಹಕರೇ, ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಖಾತೆ ಬ್ಲಾಕ್ ಆಗಲಿದೆ. ತಕ್ಷಣ ಕೆವೈಸಿ ಅಪ್‌ಡೇಟ್ ಮಾಡಲು ಲಿಂಕ್ ಕ್ಲಿಕ್ ಮಾಡಿ ಮತ್ತು ನಿಮ್ಮ ಒಟಿಪಿ ಹಾಗೂ ಆಧಾರ್ ವಿವರ ಹಂಚಿಕೊಳ್ಳಿ.",
  },
  {
    id: "tamil-upi-scam",
    label: "Tamil Urgent UPI Demand",
    type: "WhatsApp",
    expectedCategory: "Banking Fraud",
    expectedRisk: "HIGH",
    languageLabel: "Tamil",
    text: "உங்கள் வங்கி கணக்கு இன்று முடக்கப்படும். உடனடியாக கேஒய்சி புதுப்பிக்க லிங்கை கிளிக் செய்து உங்கள் ஓடிபி மற்றும் யுபிஐ பின் எண் அனுப்பவும். யாரிடமும் சொல்லாதீர்கள்.",
  },
  {
    id: "telugu-kyc",
    label: "Telugu Bank Account Block",
    type: "SMS",
    expectedCategory: "Fake KYC",
    expectedRisk: "HIGH",
    languageLabel: "Telugu",
    text: "మీ బ్యాంక్ ఖాతా ఈరోజే నిలిపివేయబడుతుంది. వెంటనే కేవైసీ అప్‌డేట్ కోసం లింక్ క్లిక్ చేసి మీ ఓటీపీ మరియు ఆధార్ వివరాలు పంపండి.",
  },
  {
    id: "malayalam-authority",
    label: "Malayalam Police Arrest Threat",
    type: "WhatsApp",
    expectedCategory: "Digital Arrest",
    expectedRisk: "HIGH",
    languageLabel: "Malayalam",
    text: "സിബിഐ പോലീസ് മുന്നറിയിപ്പ്: നിങ്ങളുടെ ആധാർ നിയമവിരുദ്ധ ഇടപാടിൽ ഉൾപ്പെട്ടിട്ടുണ്ട്. അറസ്റ്റ് ഒഴിവാക്കാൻ ഉടൻ പണം അയക്കുക, ആരോടും പറയരുത്.",
  },
  {
    id: "bengali-kyc",
    label: "Bengali Bank KYC Alert",
    type: "SMS",
    expectedCategory: "Fake KYC",
    expectedRisk: "HIGH",
    languageLabel: "Bengali",
    text: "জরুরি বিজ্ঞপ্তি: আপনার ব্যাংক অ্যাকাউন্ট আজই বন্ধ হয়ে যাবে। এখুনি কেওয়াইসি আপডেট করতে লিঙ্কে ক্লিক করুন এবং ওটিপি পাঠান।",
  },
  {
    id: "marathi-fraud",
    label: "Marathi Bank & Arrest Scam",
    type: "WhatsApp",
    expectedCategory: "Fake KYC",
    expectedRisk: "HIGH",
    languageLabel: "Marathi",
    text: "तातडीची सूचना: तुमचे बँक खाते बंद होणार आहे. लगेच केवायसी अपडेट करण्यासाठी लिंकवर क्लिक करा आणि ओटीपी पाठवा, नाहीतर अटक होईल.",
  },
];

export interface ScamTaxonomyGuide {
  category: ScamCategory;
  summary: string;
  redFlags: string[];
  verifyBy: string;
}

export const SCAM_TAXONOMY_GUIDES: ScamTaxonomyGuide[] = [
  {
    category: "Banking Fraud",
    summary:
      "Messages claiming unauthorized debits, dormant accounts, or urgent card blocks to steal credentials or force quick transfers.",
    redFlags: [
      "Asks for OTP, CVV, ATM PIN, or UPI PIN",
      "Claims your account will be frozen today",
    ],
    verifyBy: "Check transactions only inside your official banking app.",
  },
  {
    category: "Fake KYC",
    summary:
      "Fraudsters impersonating banks or payment wallets claiming your KYC expired and pushing a fake update link.",
    redFlags: [
      "Short countdowns like 'within 30 minutes'",
      "Asks to submit Aadhaar, PAN, or OTP via a link",
    ],
    verifyBy: "Check KYC status directly in your bank app or branch.",
  },
  {
    category: "Digital Arrest",
    summary:
      "Intimidation scams impersonating CBI, police, or customs officers accusing you of crimes and demanding 'verification' transfers.",
    redFlags: [
      "Orders you not to disconnect or tell anyone",
      "Demands money to clear a warrant or investigation",
    ],
    verifyBy:
      "Law enforcement never conducts arrests or collects bail over video calls or UPI.",
  },
  {
    category: "Phishing",
    summary:
      "Deceptive links mimicking trusted portals, rewards programs, or delivery trackers to capture logins or card data.",
    redFlags: [
      "Shortened links (bit.ly, tinyurl) or lookalike domains",
      "Unexpected login or reward-claim prompts",
    ],
    verifyBy: "Navigate manually by typing the official domain yourself.",
  },
  {
    category: "Courier Scam",
    summary:
      "Fake delivery or customs notices alleging illegal parcels or unpaid duties to extract fees or escalate into intimidation.",
    redFlags: [
      "Unknown tracking numbers claiming seized parcels",
      "Urgent clearance fee or police escalation threat",
    ],
    verifyBy: "Track shipments only on the official courier website you trust.",
  },
  {
    category: "Fake Job",
    summary:
      "High-pay remote task offers that require upfront registration fees, security deposits, or task prepayments.",
    redFlags: [
      "Unrealistic daily income for minimal work",
      "Asks for a 'refundable' registration or training fee",
    ],
    verifyBy: "Legitimate employers never charge candidates to get hired.",
  },
  {
    category: "Investment Fraud",
    summary:
      "VIP trading groups and crypto schemes promising guaranteed high returns in days with zero risk.",
    redFlags: [
      "Promises like 'guaranteed returns' or 'double your money'",
      "Pressure to deposit immediately into private wallets",
    ],
    verifyBy: "Check SEBI or regulated exchange registration before investing.",
  },
  {
    category: "Impersonation",
    summary:
      "Attackers posing as friends, relatives, or bosses from an 'alternate number' asking for urgent cash without a voice call.",
    redFlags: [
      "Refuses phone calls ('don't call me')",
      "Requests secrecy and instant UPI or bank transfer",
    ],
    verifyBy:
      "Call the person's known saved phone number before sending money.",
  },
];

interface HeuristicRule {
  id: string;
  points: number;
  title: string;
  dimension: AnalysisDimension;
  scamCategory: ScamCategory;
  severity: RiskLevel;
  terms: string[];
  why: string;
}

const RULES: HeuristicRule[] = [
  {
    id: "otp",
    points: 28,
    title: "OTP, PIN, or credential request",
    dimension: "OTP, PIN and password harvesting",
    scamCategory: "Banking Fraud",
    severity: "HIGH",
    terms: [
      "share otp",
      "send otp",
      "submit your aadhaar, pan and otp",
      "read back",
      "6 digit otp",
      "one time password",
      "upi pin",
      "pin number",
      "cvv",
      "password",
      "verification code",
      "card number",
    ],
    why: "Requests for OTPs, PINs, CVVs, or passwords are a major red flag. Legitimate institutions never ask you to share them.",
  },
  {
    id: "money",
    points: 26,
    title: "Urgent payment or transfer demand",
    dimension: "Financial requests",
    scamCategory: "Banking Fraud",
    severity: "HIGH",
    terms: [
      "transfer funds",
      "send money",
      "pay now",
      "upi id",
      "payment immediately",
      "deposit",
      "minimum deposit",
      "registration fee",
      "processing fee",
      "clearance duty",
      "redelivery charge",
      "pay rs",
      "pay ₹",
      "send ₹",
      "transfer ₹",
      "pay a refundable",
      "mistakenly sent",
    ],
    why: "The message pushes you to transfer funds, pay an upfront fee, or send money to an unverified recipient.",
  },
  {
    id: "authority",
    points: 24,
    title: "Fake law enforcement or official claim",
    dimension: "Fake authority claims",
    scamCategory: "Digital Arrest",
    severity: "HIGH",
    terms: [
      "cbi",
      "police",
      "customs alert",
      "illegal activity",
      "arrested",
      "digital arrest",
      "legal action",
      "income tax",
      "verification account",
    ],
    why: "Scammers frequently impersonate police, CBI, or customs officials and fabricate legal threats to intimidate victims.",
  },
  {
    id: "impersonation",
    points: 18,
    title: "Institution or personal identity claim",
    dimension: "Sender impersonation",
    scamCategory: "Impersonation",
    severity: "MEDIUM",
    terms: [
      "your bank account",
      "bank account",
      "using a friend's number",
      "stranger's number",
      "it's me",
      "fedex",
      "dhl",
      "india post",
      "aadhaar",
      "pan",
      "kyc has expired",
      "dear customer",
      "message hr",
    ],
    why: "The sender claims to be a trusted institution or acquaintance. Always verify identity through an independent official contact.",
  },
  {
    id: "urgency",
    points: 18,
    title: "Artificial countdown or time pressure",
    dimension: "Artificial urgency",
    scamCategory: "Other Scam Pattern",
    severity: "MEDIUM",
    terms: [
      "immediately",
      "within 30 minutes",
      "within 2 hours",
      "within 12 hours",
      "urgent",
      "urgently",
      "today only",
      "today",
      "last chance",
      "expires today",
      "expire tonight",
      "limited vacancies",
      "before slots close",
      "just received",
    ],
    why: "Short deadlines are engineered to trigger panic so you act before verifying.",
  },
  {
    id: "psych",
    points: 18,
    title: "Fear, secrecy, or isolation pressure",
    dimension: "Psychological manipulation",
    scamCategory: "Impersonation",
    severity: "HIGH",
    terms: [
      "will be blocked",
      "account suspension",
      "do not disconnect",
      "don't call me",
      "do not call",
      "keep this between us",
      "keep this secret",
      "keep this confidential",
      "don't tell",
      "don't tell anyone",
      "in trouble",
      "delivery failed",
      "incomplete address",
    ],
    why: "Using fear of account loss, arrest, or secrecy instructions isolates victims from checking with family or official support.",
  },
  {
    id: "links",
    points: 16,
    title: "Action link or phishing redirection cue",
    dimension: "Suspicious links",
    scamCategory: "Phishing",
    severity: "MEDIUM",
    terms: [
      "click this link",
      "click here",
      "verify your account",
      "update your kyc",
      "update address",
      "link below",
      "open this link",
      "redeem",
      "rewards portal",
      "on telegram",
      "telegram desk",
    ],
    why: "Messages directing you to external links or private Telegram chats to verify details or pay fees are common phishing vectors.",
  },
  {
    id: "social_eng",
    points: 22,
    title: "Too-good-to-be-true or social engineering lure",
    dimension: "Social engineering techniques",
    scamCategory: "Fake Job",
    severity: "HIGH",
    terms: [
      "selected for a work from home job",
      "part time job",
      "like youtube",
      "earn ₹",
      "earn rs",
      "per day",
      "guaranteed returns",
      "guaranteed profit",
      "stock market tips",
      "profit monthly",
      "zero risk",
      "risk free",
      "vip trading group",
      "double your money",
      "restricted items",
      "held at",
      "reverse it",
    ],
    why: "Lures offering effortless daily income, guaranteed profits, fake reversed-payment stories, or alarming parcel holds rely on social engineering.",
  },
];

const ALL_OFFLINE_RULES: HeuristicRule[] = [
  ...RULES,
  ...MULTILINGUAL_INDIAN_RULES,
];

export function analyzeMessageLocally(
  raw: string,
  channel: MessageChannel = "Other",
  preferredLanguage: SupportedLanguage = "English"
): ScamAnalysisResult | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const langInfo = detectLanguagesAndScripts(trimmed);

  // Detect standard bank/portal defensive OTP notices ("do not share this OTP with anyone")
  const hasDefensiveOtpWarning =
    /\b(do not|don't|never)\s+share\b[^.!?\n]{0,40}\botp\b/i.test(lower);

  const matched = ALL_OFFLINE_RULES.filter((rule) =>
    rule.terms.some((term) => {
      if (
        rule.id === "otp" &&
        hasDefensiveOtpWarning &&
        (term === "otp" || term === "one time password")
      ) {
        return false;
      }
      return lower.includes(term.toLowerCase());
    })
  );

  // Deduplicate by dimension so English + regional rules on the same threat don't double-score
  const byDimension = new Map<AnalysisDimension, HeuristicRule>();
  for (const rule of matched) {
    const existing = byDimension.get(rule.dimension);
    if (!existing || rule.points > existing.points) {
      byDimension.set(rule.dimension, rule);
    }
  }

  let score = Math.min(
    99,
    Array.from(byDimension.values()).reduce((sum, r) => sum + r.points, 0)
  );

  const suspicious_phrases: SuspiciousPhrase[] = [];
  const seenPhraseSet = new Set<string>();
  const evidenceByDimension = new Map<AnalysisDimension, string>();

  for (const rule of matched) {
    for (const term of rule.terms) {
      const exact = findVerbatimInText(trimmed, term);
      if (exact) {
        if (!evidenceByDimension.has(rule.dimension)) {
          evidenceByDimension.set(rule.dimension, exact);
        }
        const key = exact.toLowerCase();
        if (!seenPhraseSet.has(key)) {
          seenPhraseSet.add(key);
          suspicious_phrases.push({
            phrase: exact,
            dimension: rule.dimension,
            severity: rule.severity,
            reason: rule.why,
          });
        }
      }
    }
  }

  const detected_signals: DetectedSignal[] = Array.from(
    byDimension.values()
  ).map((rule) => ({
    dimension: rule.dimension,
    title: rule.title,
    severity: rule.severity,
    evidence: evidenceByDimension.get(rule.dimension) ?? "",
    explanation: rule.why,
  }));

  const urlMatch = trimmed.match(
    /(https?:\/\/\S+|www\.\S+|bit\.ly\/\S+|tinyurl\.com\/\S+)/i
  );
  if (urlMatch) {
    const exactUrl = urlMatch[0];
    if (!seenPhraseSet.has(exactUrl.toLowerCase())) {
      suspicious_phrases.push({
        phrase: exactUrl,
        dimension: "Suspicious links",
        severity: "MEDIUM",
        reason:
          "Contains a web link or shortened URL. Inspect domains carefully and avoid tapping unexpected links.",
      });
    }

    if (!byDimension.has("Suspicious links")) {
      score = Math.min(99, score + 14);
      detected_signals.push({
        dimension: "Suspicious links",
        title: "External or shortened URL present",
        severity: "MEDIUM",
        evidence: exactUrl,
        explanation:
          "A link is included in the message. Open official apps or websites manually rather than clicking message links.",
      });
    }
  }

  // Catch generic OTP solicitation when NOT accompanied by a "do not share OTP" bank warning
  if (
    !hasDefensiveOtpWarning &&
    /\botp\b/i.test(lower) &&
    !byDimension.has("OTP, PIN and password harvesting") &&
    (byDimension.size > 0 || Boolean(urlMatch))
  ) {
    score = Math.min(99, score + 24);
    const exactOtp = findVerbatimInText(trimmed, "otp") ?? "OTP";
    if (!seenPhraseSet.has(exactOtp.toLowerCase())) {
      seenPhraseSet.add(exactOtp.toLowerCase());
      suspicious_phrases.push({
        phrase: exactOtp,
        dimension: "OTP, PIN and password harvesting",
        severity: "HIGH",
        reason:
          "Mentions an OTP alongside urgency or action cues. Never share OTPs with callers or websites from messages.",
      });
    }
    detected_signals.push({
      dimension: "OTP, PIN and password harvesting",
      title: "OTP requested alongside suspicious cues",
      severity: "HIGH",
      evidence: exactOtp,
      explanation:
        "Legitimate services never ask you to send or submit OTPs through message links or callers.",
    });
    byDimension.set("OTP, PIN and password harvesting", RULES[0]);
  }

  if (detected_signals.length === 0) {
    score = 8;
  }

  const risk_level: RiskLevel =
    score >= 65 ? "HIGH" : score >= 30 ? "MEDIUM" : "LOW";

  let scam_category: ScamCategory = "No Clear Scam Pattern";
  if (
    lower.includes("cbi") ||
    lower.includes("digital arrest") ||
    lower.includes("do not disconnect") ||
    trimmed.includes("डिजिटल अरेस्ट") ||
    trimmed.includes("सीबीआई") ||
    trimmed.includes("सिबीआय") ||
    trimmed.includes("ಗಿರಫ್ತಾರ್") ||
    trimmed.includes("ಬಂಧನ") ||
    trimmed.includes("கைது") ||
    trimmed.includes("అరెస్ట్") ||
    trimmed.includes("അറസ്റ്റ്") ||
    trimmed.includes("গ্রেফতার") ||
    lower.includes("giraftar") ||
    lower.includes("greftar") ||
    (lower.includes("arrested") && byDimension.has("Fake authority claims"))
  ) {
    scam_category = "Digital Arrest";
  } else if (
    lower.includes("upi pin") ||
    trimmed.includes("யுபிஐ பின்") ||
    trimmed.includes("यूपीआई पिन")
  ) {
    scam_category = "Banking Fraud";
  } else if (
    lower.includes("kyc") ||
    trimmed.includes("केवाईसी") ||
    trimmed.includes("केवायसी") ||
    trimmed.includes("ಕೆವೈಸಿ") ||
    trimmed.includes("கேஒய்சி") ||
    trimmed.includes("కేవైసీ") ||
    trimmed.includes("കെവൈസി") ||
    trimmed.includes("কেওয়াইসি") ||
    lower.includes("khata band") ||
    lower.includes("khate band")
  ) {
    scam_category = "Fake KYC";
  } else if (
    lower.includes("parcel") ||
    lower.includes("package delivery") ||
    lower.includes("redelivery") ||
    lower.includes("customs") ||
    lower.includes("fedex") ||
    lower.includes("dhl") ||
    lower.includes("india post") ||
    trimmed.includes("पार्सल") ||
    trimmed.includes("कस्टम")
  ) {
    scam_category = "Courier Scam";
  } else if (
    lower.includes("trading") ||
    lower.includes("guaranteed returns") ||
    lower.includes("guaranteed profit") ||
    lower.includes("stock market tips") ||
    lower.includes("profit monthly") ||
    lower.includes("double your money") ||
    lower.includes("crypto")
  ) {
    scam_category = "Investment Fraud";
  } else if (
    lower.includes("work from home") ||
    lower.includes("part time job") ||
    lower.includes("registration fee") ||
    lower.includes("like youtube") ||
    lower.includes("job")
  ) {
    scam_category = "Fake Job";
  } else if (
    lower.includes("friend's number") ||
    lower.includes("keep this between us") ||
    lower.includes("don't call me")
  ) {
    scam_category = "Impersonation";
  } else if (
    (byDimension.has("OTP, PIN and password harvesting") ||
      byDimension.has("Financial requests")) &&
    !lower.includes("rewards portal")
  ) {
    scam_category = "Banking Fraud";
  } else if (urlMatch || byDimension.has("Suspicious links")) {
    scam_category = "Phishing";
  } else if (detected_signals.length > 0) {
    scam_category = "Other Scam Pattern";
  }

  const dimension_checks: DimensionCheck[] = ANALYSIS_DIMENSIONS.map((dim) => {
    const signal = detected_signals.find((s) => s.dimension === dim);
    if (signal) {
      return {
        dimension: dim,
        detected: true,
        severity: signal.severity,
        finding: signal.explanation,
      };
    }
    return {
      dimension: dim,
      detected: false,
      severity: "LOW",
      finding: "No keyword pattern observed for this dimension.",
    };
  });

  const summary =
    risk_level === "HIGH"
      ? `Strong ${scam_category.toLowerCase()} warning signs detected in ${langInfo.detected_language}.`
      : risk_level === "MEDIUM"
        ? `Suspicious signs linked to ${scam_category.toLowerCase()} were found in ${langInfo.detected_language} — pause and check.`
        : `No obvious scam keywords matched in ${langInfo.detected_language}, though this does not guarantee safety.`;

  const explanation =
    detected_signals.length > 0
      ? `Analyzed directly in ${langInfo.detected_language} without relying on translation. The offline detector flagged ${detected_signals.length} warning signal${
          detected_signals.length === 1 ? "" : "s"
        } (${detected_signals
          .map((s) => s.dimension.toLowerCase())
          .join(", ")}), giving a ${risk_level} risk score of ${score}/100.`
      : `Analyzed in ${langInfo.detected_language}. No known scam words, payment demands, or shortened links matched the offline list, leaving a baseline score of 8/100. Always check the sender independently.`;

  const recommended_actions =
    risk_level === "HIGH"
      ? [
          "Do not tap any links, scan QR codes, or reply to this message.",
          "Never share OTPs, UPI PINs, CVVs, passwords, or Aadhaar/PAN details.",
          "Open your official bank, courier, or government app yourself to check.",
        ]
      : risk_level === "MEDIUM"
        ? [
            "Pause before replying, tapping links, or sending any money.",
            "Check with a trusted family member or call an official helpline yourself.",
            "Keep OTPs, PINs, card numbers, and identity documents private.",
          ]
        : [
            "Even when no warning words match, confirm who sent the message.",
            "Open official apps yourself instead of tapping links in messages.",
            "Never share OTPs, PINs, or passwords with anyone.",
          ];

  const localizedCopy = LOCALIZED_SAFETY_COPY[preferredLanguage] ?? LOCALIZED_SAFETY_COPY.English;
  const localized_summary =
    preferredLanguage === "English"
      ? summary
      : risk_level === "HIGH"
        ? localizedCopy.highSummary
        : risk_level === "MEDIUM"
          ? localizedCopy.mediumSummary
          : localizedCopy.lowSummary;

  const localized_actions =
    preferredLanguage === "English"
      ? recommended_actions
      : risk_level === "HIGH"
        ? localizedCopy.actionsHigh
        : risk_level === "MEDIUM"
          ? localizedCopy.actionsMedium
          : localizedCopy.actionsLow;

  return validateScamAnalysisResponse(
    {
      risk_score: score,
      risk_level,
      scam_category,
      summary,
      detected_signals,
      suspicious_phrases,
      explanation,
      recommended_actions,
      confidence: detected_signals.length >= 2 ? "MEDIUM" : "LOW",
      dimension_checks,
      detected_language: langInfo.detected_language,
      detected_languages: langInfo.detected_languages,
      is_mixed_language: langInfo.is_mixed_language,
      preferred_language: preferredLanguage,
      localized_summary,
      localized_actions,
      uncertainty_note:
        "Offline pattern checks look for known warning terms across English, regional Indian scripts, and mixed-language text. Absence of matched words never proves a message is safe.",
      if_already_responded: [
        "Call your bank immediately using the official number on your card or inside your banking app to block cards or UPI.",
        "Change passwords and remove unknown screen-sharing apps from a safe device.",
        "Report fraud right away at cybercrime.gov.in or by calling helpline 1930 (India).",
      ],
      verification_tip:
        "Never use phone numbers or links inside a suspicious message to check it — open your official app or dial the official number yourself.",
    },
    trimmed,
    channel,
    "local",
    preferredLanguage
  );
}
