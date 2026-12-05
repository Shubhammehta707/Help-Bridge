import type { AnalysisDimension, RiskLevel, ScamCategory, SupportedLanguage } from "../types/scam.ts";

export interface LanguageOption {
  code: SupportedLanguage;
  nativeName: string;
  englishName: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: "English", nativeName: "English", englishName: "English" },
  { code: "Hindi", nativeName: "हिन्दी", englishName: "Hindi" },
  { code: "Kannada", nativeName: "ಕನ್ನಡ", englishName: "Kannada" },
  { code: "Tamil", nativeName: "தமிழ்", englishName: "Tamil" },
  { code: "Telugu", nativeName: "తెలుగు", englishName: "Telugu" },
  { code: "Malayalam", nativeName: "മലയാളം", englishName: "Malayalam" },
  { code: "Bengali", nativeName: "বাংলা", englishName: "Bengali" },
  { code: "Marathi", nativeName: "मराठी", englishName: "Marathi" },
];

export const VALID_LANGUAGES: SupportedLanguage[] = LANGUAGE_OPTIONS.map(
  (l) => l.code
);

export interface LocalizedGuidanceCopy {
  highSummary: string;
  mediumSummary: string;
  lowSummary: string;
  actionsHigh: string[];
  actionsMedium: string[];
  actionsLow: string[];
  uiHelperHint: string;
}

export const LOCALIZED_SAFETY_COPY: Record<
  SupportedLanguage,
  LocalizedGuidanceCopy
> = {
  English: {
    highSummary:
      "Strong scam warning signs detected. Do not share codes or send money.",
    mediumSummary:
      "Some suspicious signs found. Pause and verify through an official app or number.",
    lowSummary:
      "No obvious scam pattern matched, though you should still verify the sender.",
    actionsHigh: [
      "Do not tap links, scan QR codes, or reply to this message.",
      "Never share OTP, UPI PIN, ATM PIN, CVV, or Aadhaar/PAN photos.",
      "Open your official bank or service app yourself to check.",
    ],
    actionsMedium: [
      "Stop and check with a trusted family member or official helpline.",
      "Do not send money or fees before verifying independently.",
    ],
    actionsLow: [
      "Confirm the sender before trusting any request.",
      "Never share OTPs or passwords with anyone.",
    ],
    uiHelperHint:
      "Simple English explanations are shown alongside your chosen language.",
  },
  Hindi: {
    highSummary:
      "इस संदेश में धोखाधड़ी के गंभीर संकेत मिले हैं। पैसे न भेजें और OTP साझा न करें।",
    mediumSummary:
      "इस संदेश में कुछ संदिग्ध संकेत हैं। कोई भी कदम उठाने से पहले जांच करें।",
    lowSummary:
      "सीधा धोखाधड़ी संकेत नहीं मिला, लेकिन बिना जांचे भरोसा न करें।",
    actionsHigh: [
      "इस संदेश के किसी भी लिंक पर क्लिक न करें और जवाब न दें।",
      "अपना OTP, UPI PIN, पासवर्ड या आधार/पैन जानकारी किसी को न बताएं।",
      "सही जानकारी के लिए सीधे अपने बैंक के आधिकारिक ऐप या नंबर पर जांच करें।",
    ],
    actionsMedium: [
      "पैसे भेजने से पहले परिवार के किसी सदस्य या आधिकारिक हेल्पलाइन से सलाह लें।",
      "संदेश में दिए नंबर पर कॉल करने के बजाय बैंक का असली नंबर खुद डायल करें।",
    ],
    actionsLow: [
      "भेजने वाले की पहचान पक्की किए बिना कोई जानकारी साझा न करें।",
      "OTP और पिन हमेशा गोपनीय रखें।",
    ],
    uiHelperHint:
      "सरल अंग्रेज़ी विवरण के साथ हिन्दी में सुरक्षा सलाह दिखाई जाएगी।",
  },
  Kannada: {
    highSummary:
      "ಈ ಸಂದೇಶದಲ್ಲಿ ವಂಚನೆಯ ಗಂಭೀರ ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದಿವೆ. ಹಣ ಕಳುಹಿಸಬೇಡಿ ಮತ್ತು OTP ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.",
    mediumSummary:
      "ಈ ಸಂದೇಶದಲ್ಲಿ ಅನುಮಾನಾಸ್ಪದ ಅಂಶಗಳಿವೆ. ಮುಂದುವರಿಯುವ ಮೊದಲು ಪರಿಶೀಲಿಸಿ.",
    lowSummary:
      "ಸ್ಪಷ್ಟ ವಂಚನೆ ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದಿಲ್ಲ, ಆದರೂ ಕಳುಹಿಸಿದವರನ್ನು ದೃಢಪಡಿಸಿ.",
    actionsHigh: [
      "ಈ ಸಂದೇಶದಲ್ಲಿರುವ ಲಿಂಕ್‌ಗಳನ್ನು ಕ್ಲಿಕ್ ಮಾಡಬೇಡಿ ಮತ್ತು ಉತ್ತರಿಸಬೇಡಿ.",
      "OTP, UPI PIN, ಪಾಸ್‌ವರ್ಡ್ ಅಥವಾ ಆಧಾರ್/ಪ್ಯಾನ್ ವಿವರಗಳನ್ನು ಯಾರಿಗೂ ನೀಡಬೇಡಿ.",
      "ನಿಮ್ಮ ಅಧಿಕೃತ ಬ್ಯಾಂಕ್ ಆ್ಯಪ್ ಅಥವಾ ಅಧಿಕೃತ ಸಂಖ್ಯೆಯ ಮೂಲಕ ನೇರವಾಗಿ ಪರಿಶೀಲಿಸಿ.",
    ],
    actionsMedium: [
      "ಹಣ ಪಾವತಿಸುವ ಮೊದಲು ಕುಟುಂಬದವರು ಅಥವಾ ಅಧಿಕೃತ ಸಹಾಯವಾಣಿಯೊಂದಿಗೆ ದೃಢಪಡಿಸಿ.",
      "ಸಂದೇಶದಲ್ಲಿರುವ ಫೋನ್ ಸಂಖ್ಯೆಯನ್ನು ನಂಬಬೇಡಿ.",
    ],
    actionsLow: [
      "ಯಾವುದೇ ಮಾಹಿತಿ ಹಂಚಿಕೊಳ್ಳುವ ಮೊದಲು ಕಳುಹಿಸಿದವರನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.",
      "OTP ಮತ್ತು PIN ಅನ್ನು ಯಾರಿಗೂ ಹೇಳಬೇಡಿ.",
    ],
    uiHelperHint:
      "ಸರಳ ಇಂಗ್ಲಿಷ್ ವಿವರಣೆಯೊಂದಿಗೆ ಕನ್ನಡದಲ್ಲಿ ಸುರಕ್ಷತಾ ಸಲಹೆ ತೋರಿಸಲಾಗುತ್ತದೆ.",
  },
  Tamil: {
    highSummary:
      "இந்தச் செய்தியில் மோசடிக்கான தீவிர அறிகுறிகள் உள்ளன. பணம் அனுப்பாதீர்கள், OTP பகிராதீர்கள்.",
    mediumSummary:
      "சந்தேகத்திற்குரிய அறிகுறிகள் உள்ளன. செயல்படும் முன் அதிகாரப்பூர்வமாக சரிபார்க்கவும்.",
    lowSummary:
      "வெளிப்படையான மோசடி அறிகுறிகள் இல்லை, ஆனாலும் கவனமாக சரிபார்க்கவும்.",
    actionsHigh: [
      "இந்தச் செய்தியில் உள்ள எந்த லிங்கையும் கிளிக் செய்யாதீர்கள்.",
      "OTP, UPI PIN, கடவுச்சொல் அல்லது ஆதார்/பான் விவரங்களை யாரிடமும் பகிராதீர்கள்.",
      "உங்கள் அதிகாரப்பூர்வ வங்கி செயலி அல்லது உதவி எண்ணில் நேரடியாக சரிபார்க்கவும்.",
    ],
    actionsMedium: [
      "பணம் அனுப்புவதற்கு முன் நம்பகமான குடும்ப உறுப்பினர் அல்லது வங்கியுடன் பேசுங்கள்.",
      "செய்தியில் உள்ள தொலைபேசி எண்ணை பயன்படுத்தாதீர்கள்.",
    ],
    actionsLow: [
      "அனுப்புநரின் அடையாளத்தை உறுதி செய்த பின்னரே நம்பவும்.",
      "OTP மற்றும் PIN தகவல்களை எப்போதும் ரகசியமாக வைத்திருங்கள்.",
    ],
    uiHelperHint:
      "எளிய ஆங்கில விளக்கத்துடன் தமிழில் பாதுகாப்பு வழிகாட்டுதல் காட்டப்படும்.",
  },
  Telugu: {
    highSummary:
      "ఈ సందేశంలో మోసానికి సంబంధించిన తీవ్రమైన సంకేతాలు ఉన్నాయి. డబ్బు పంపకండి, OTP చెప్పకండి.",
    mediumSummary:
      "సందేహాస్పద సంకేతాలు కనిపించాయి. ఏ నిర్ణయం తీసుకునే ముందు జాగ్రత్తగా తనిఖీ చేయండి.",
    lowSummary:
      "స్పష్టమైన మోసం సంకేతాలు కనిపించలేదు, అయినా పంపినవారిని నిర్ధారించుకోండి.",
    actionsHigh: [
      "ఈ సందేశంలోని లింక్‌లను క్లిక్ చేయకండి మరియు ప్రత్యుత్తరం ఇవ్వకండి.",
      "OTP, UPI PIN, పాస్‌వర్డ్ లేదా ఆధార్/పాన్ వివరాలను ఎవరికీ చెప్పకండి.",
      "మీ అధికారిక బ్యాంక్ యాప్ లేదా అధికారిక నంబర్ ద్వారా మాత్రమే తనిఖీ చేయండి.",
    ],
    actionsMedium: [
      "డబ్బు పంపే ముందు కుటుంబ సభ్యులతో లేదా అధికారిక హెల్ప్‌లైన్‌తో మాట్లాడండి.",
      "సందేశంలోని నంబర్‌కు కాల్ చేయకండి.",
    ],
    actionsLow: [
      "అనుమానాస్పద లింక్‌లను తెరవకండి మరియు OTPలను ఎప్పుడూ పంచుకోకండి.",
      "అధికారిక యాప్ ద్వారా వివరాలు సరిచూసుకోండి.",
    ],
    uiHelperHint:
      "సులభమైన ఆంగ్ల వివరణతో పాటు తెలుగులో భద్రతా సూచనలు కనిపిస్తాయి.",
  },
  Malayalam: {
    highSummary:
      "ഈ സന്ദേശത്തിൽ തട്ടിപ്പിന്റെ ശക്തമായ സൂചനകളുണ്ട്. പണം അയക്കരുത്, OTP പങ്കുവെക്കരുത്.",
    mediumSummary:
      "സംശയാസ്പദമായ സൂചനകൾ കണ്ടെത്തി. പ്രതികരിക്കുന്നതിന് മുൻപ് ഔദ്യോഗികമായി പരിശോധിക്കുക.",
    lowSummary:
      "വ്യക്തമായ തട്ടിപ്പ് സൂചനകളില്ല, എങ്കിലും അയച്ചയാളെ ഉറപ്പുവരുത്തുക.",
    actionsHigh: [
      "ഈ സന്ദേശത്തിലെ ലിങ്കുകളിൽ ക്ലിക്ക് ചെയ്യുകയോ മറുപടി നൽകുകയോ ചെയ്യരുത്.",
      "OTP, UPI PIN, പാസ്‌വേഡ്, ആധാർ/പാൻ വിവരങ്ങൾ ആരുമായും പങ്കുവെക്കരുത്.",
      "നിങ്ങളുടെ ഔദ്യോഗിക ബാങ്ക് ആപ്പ് വഴി മാത്രം വിവരങ്ങൾ പരിശോധിക്കുക.",
    ],
    actionsMedium: [
      "പണം അയക്കുന്നതിന് മുൻപ് കുടുംബാംഗങ്ങളോടോ ബാങ്ക് ഹെൽപ്പ്‌ലൈനുമായോ സംസാരിക്കുക.",
      "സന്ദേശത്തിലുള്ള നമ്പറിലേക്ക് തിരികെ വിളിക്കരുത്.",
    ],
    actionsLow: [
      "അയച്ചയാൾ യഥാർത്ഥമാണെന്ന് ഉറപ്പാക്കിയ ശേഷം മാത്രം വിശ്വസിക്കുക.",
      "OTPയും PINനും ഒരിക്കലും മറ്റുള്ളവരുമായി പങ്കുവെക്കരുത്.",
    ],
    uiHelperHint:
      "ലളിതമായ ഇംഗ്ലീഷ് വിശദീകരണത്തോടൊപ്പം മലയാളത്തിൽ സുരക്ഷാ നിർദ്ദേശങ്ങൾ കാണാം.",
  },
  Bengali: {
    highSummary:
      "এই বার্তায় প্রতারণার স্পষ্ট লক্ষণ রয়েছে। টাকা পাঠাবেন না এবং OTP শেয়ার করবেন না।",
    mediumSummary:
      "কিছু সন্দেহজনক লক্ষণ পাওয়া গেছে। কোনো পদক্ষেপ নেওয়ার আগে যাচাই করুন।",
    lowSummary:
      "সরাসরি প্রতারণার লক্ষণ মেলেনি, তবে প্রেরককে যাচাই করে নিন।",
    actionsHigh: [
      "এই বার্তার কোনো লিঙ্কে ক্লিক করবেন না বা উত্তর দেবেন না।",
      "OTP, UPI PIN, পাসওয়ার্ড বা আধার/প্যান তথ্য কাউকে দেবেন না।",
      "সঠিক তথ্যের জন্য সরাসরি আপনার ব্যাংকের অফিসিয়াল অ্যাপ ব্যবহার করুন।",
    ],
    actionsMedium: [
      "টাকা পাঠানোর আগে পরিবারের কারও সাথে বা ব্যাংকের হেল্পলাইনে কথা বলুন।",
      "বার্তায় দেওয়া নম্বরে কল করবেন না।",
    ],
    actionsLow: [
      "প্রেরকের পরিচয় নিশ্চিত না হয়ে কোনো ব্যক্তিগত তথ্য দেবেন না।",
      "OTP ও পিন সবসময় গোপন রাখুন।",
    ],
    uiHelperHint:
      "সহজ ইংরেজি ব্যাখ্যার পাশাপাশি বাংলায় নিরাপত্তা পরামর্শ দেখানো হবে।",
  },
  Marathi: {
    highSummary:
      "या संदेशात फसवणुकीची गंभीर लक्षणे आढळली आहेत. पैसे पाठवू नका आणि OTP शेअर करू नका.",
    mediumSummary:
      "या संदेशात संशयास्पद बाबी आहेत. कोणतीही कृती करण्यापूर्वी अधिकृतपणे तपासा.",
    lowSummary:
      "थेट फसवणुकीची लक्षणे दिसली नाहीत, तरीही पाठवणाऱ्याची खात्री करून घ्या.",
    actionsHigh: [
      "या संदेशातील कोणत्याही लिंकवर क्लिक करू नका आणि उत्तर देऊ नका.",
      "तुमचा OTP, UPI PIN, पासवर्ड किंवा आधार/पॅन तपशील कोणालाही देऊ नका.",
      "तुमच्या अधिकृत बँक अ‍ॅपद्वारे किंवा अधिकृत क्रमांकावरूनच खात्री करा.",
    ],
    actionsMedium: [
      "पैसे पाठवण्यापूर्वी कुटुंबातील सदस्यांशी किंवा अधिकृत हेल्पलाइनशी बोला.",
      "संदेशातील फोन नंबरवर विश्वास ठेवू नका.",
    ],
    actionsLow: [
      "पाठवणाऱ्याची ओळख पटल्याशिवाय कोणतीही माहिती देऊ नका.",
      "OTP आणि पिन नेहमी गुप्त ठेवा.",
    ],
    uiHelperHint:
      "सोप्या इंग्रजी स्पष्टीकरणासोबत मराठीत सुरक्षा सल्ला दाखवला जाईल.",
  },
};

export interface LanguageDetectionSummary {
  detected_language: string;
  detected_languages: string[];
  is_mixed_language: boolean;
}

const MARATHI_DISTINCT_MARKERS = [
  "आहे",
  "आहेत",
  "होणार",
  "करू नका",
  "करा",
  "पाठवा",
  "अटक",
  "तातडीने",
  "लगेच",
  "नाहीतर",
  "तुमचे",
  "तुमचा",
  "माहिती",
  "कळवा",
  "बँक",
  "केवायसी",
];

const HINDI_DISTINCT_MARKERS = [
  " है",
  " हैं",
  "करें",
  "भेजें",
  "भेजो",
  "आपके",
  "आपका",
  "बताना",
  "के लिए",
  "केवाईसी",
  "में ",
  "नहीं",
];

const HINDI_ROMANIZED_MARKERS = [
  "aapka",
  "aapke",
  "khata",
  "band",
  "turant",
  "bhejo",
  "bheje",
  "paise",
  "paisa",
  "jankari",
  "karein",
  "karo",
  "jaldi",
  "warna",
  "varana",
  "abhi",
  "kisi ko",
  "batana",
  "ghar baithe",
  "inaam",
  "giraftar",
];

const KANNADA_ROMANIZED_MARKERS = [
  "nimma",
  "takshena",
  "hana",
  "kaluhisi",
  "maadi",
  "aagide",
  "aagutte",
  "bandh",
  "beda",
  "matthu",
  "illandre",
];

const TAMIL_ROMANIZED_MARKERS = [
  "ungal",
  "panam",
  "udane",
  "anuppungal",
  "kaidhu",
  "vangi",
  "kanakku",
];

const TELUGU_ROMANIZED_MARKERS = [
  "mee",
  "dabbu",
  "ventane",
  "pampandi",
  "aagipotundi",
  "pampinchandi",
];

const MALAYALAM_ROMANIZED_MARKERS = [
  "ningalude",
  "udan",
  "ayakkuka",
  "koodathe",
  "parayaru",
];

const BENGALI_ROMANIZED_MARKERS = [
  "apnar",
  "taka",
  "pathan",
  "ekhuni",
  "bondho",
  "hobe",
  "greftar",
];

const MARATHI_ROMANIZED_MARKERS = [
  "tumche",
  "lagech",
  "paise pathva",
  "atak",
  "band hoil",
  "pathva",
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasWholeWordMarker(lowerText: string, marker: string): boolean {
  const pattern = new RegExp(`\\b${escapeRegex(marker.toLowerCase())}\\b`, "i");
  return pattern.test(lowerText);
}

export function detectLanguagesAndScripts(text: string): LanguageDetectionSummary {
  const detected: string[] = [];
  const lower = text.toLowerCase();

  // Exclude shared Indic punctuation U+0964 (।) and U+0965 (॥) used by Bengali/Odia too
  const hasDevanagari = /[\u0901-\u0963\u0966-\u097F]/.test(text);
  const hasBengali = /[\u0980-\u09FF]/.test(text);
  const hasTamil = /[\u0B80-\u0BFF]/.test(text);
  const hasTelugu = /[\u0C00-\u0C7F]/.test(text);
  const hasKannada = /[\u0C80-\u0CFF]/.test(text);
  const hasMalayalam = /[\u0D00-\u0D7F]/.test(text);

  if (hasDevanagari) {
    const marathiHits = MARATHI_DISTINCT_MARKERS.filter((w) =>
      text.includes(w)
    ).length;
    const hindiHits = HINDI_DISTINCT_MARKERS.filter((w) =>
      text.includes(w)
    ).length;
    const hasMarathiOnlyChars = /[\u0933\u0972]/.test(text); // ळ, ॲ
    if (hasMarathiOnlyChars || (marathiHits >= 2 && marathiHits > hindiHits)) {
      detected.push("Marathi");
    } else {
      detected.push("Hindi");
    }
  }
  if (hasKannada) detected.push("Kannada");
  if (hasTamil) detected.push("Tamil");
  if (hasTelugu) detected.push("Telugu");
  if (hasMalayalam) detected.push("Malayalam");
  if (hasBengali) detected.push("Bengali");

  // Check romanized regional words with whole-word boundaries when Latin characters appear
  const latinWords = (lower.match(/[a-z]{2,}/g) || []).filter(
    (w) => !["http", "https", "www", "otp", "kyc", "upi", "cbi", "pan"].includes(w)
  );

  const hasRomanHindi = HINDI_ROMANIZED_MARKERS.some((m) =>
    hasWholeWordMarker(lower, m)
  );
  const hasRomanKannada = KANNADA_ROMANIZED_MARKERS.some((m) =>
    hasWholeWordMarker(lower, m)
  );
  const hasRomanTamil = TAMIL_ROMANIZED_MARKERS.some((m) =>
    hasWholeWordMarker(lower, m)
  );
  const hasRomanTelugu = TELUGU_ROMANIZED_MARKERS.some((m) =>
    hasWholeWordMarker(lower, m)
  );
  const hasRomanMalayalam = MALAYALAM_ROMANIZED_MARKERS.some((m) =>
    hasWholeWordMarker(lower, m)
  );
  const hasRomanBengali = BENGALI_ROMANIZED_MARKERS.some((m) =>
    hasWholeWordMarker(lower, m)
  );
  const hasRomanMarathi = MARATHI_ROMANIZED_MARKERS.some((m) =>
    hasWholeWordMarker(lower, m)
  );

  if (hasRomanHindi && !detected.includes("Hindi")) detected.push("Hindi");
  if (hasRomanKannada && !detected.includes("Kannada")) detected.push("Kannada");
  if (hasRomanTamil && !detected.includes("Tamil")) detected.push("Tamil");
  if (hasRomanTelugu && !detected.includes("Telugu")) detected.push("Telugu");
  if (hasRomanMalayalam && !detected.includes("Malayalam")) detected.push("Malayalam");
  if (hasRomanBengali && !detected.includes("Bengali")) detected.push("Bengali");
  if (hasRomanMarathi && !detected.includes("Marathi")) detected.push("Marathi");

  const englishStopwords = /\b(the|your|will|within|click|link|send|urgent|account|bank|blocked|pay|verify|please|call|now|today|this|from|with|immediately|share|block)\b/i;
  if (englishStopwords.test(text) || (detected.length === 0 && latinWords.length > 0)) {
    detected.push("English");
  }

  if (detected.length === 0) {
    detected.push("English");
  }

  const isMixed = detected.length > 1;
  const label = isMixed ? `${detected.join(" + ")} (Mixed)` : detected[0];

  return {
    detected_language: label,
    detected_languages: detected,
    is_mixed_language: isMixed,
  };
}

export interface MultilingualHeuristicRule {
  id: string;
  points: number;
  title: string;
  dimension: AnalysisDimension;
  scamCategory: ScamCategory;
  severity: RiskLevel;
  terms: string[];
  why: string;
}

export const MULTILINGUAL_INDIAN_RULES: MultilingualHeuristicRule[] = [
  {
    id: "ml_otp",
    points: 28,
    title: "OTP, PIN, or Aadhaar/PAN request (Regional / Multilingual)",
    dimension: "OTP, PIN and password harvesting",
    scamCategory: "Banking Fraud",
    severity: "HIGH",
    terms: [
      // Hindi & Marathi Devanagari
      "ओटीपी", "यूपीआई पिन", "पिन नंबर", "पासवर्ड", "आधार", "पैन कार्ड", "पैन",
      // Kannada
      "ಒಟಿಪಿ", "ಪಿನ್", "ಪಾಸ್‌ವರ್ಡ್", "ಆಧಾರ್", "ಪ್ಯಾನ್",
      // Tamil
      "ஓடிபி", "பின்", "கடவுச்சொல்", "ஆதார்", "பான்",
      // Telugu
      "ఓటీపీ", "పిన్", "పాస్‌వర్డ్", "ఆధార్", "పాన్",
      // Malayalam
      "ഒടിപി", "പിൻ", "പാസ്‌വേഡ്", "ആധാർ", "പാൻ",
      // Bengali
      "ওটিপি", "পিন", "পাসওয়ার্ড", "আধার", "প্যান",
      // Romanized
      "otp share", "otp bhejo", "otp batao", "pin batao", "upi pin",
    ],
    why: "Asks for sensitive verification codes (OTP/PIN) or identity documents in a regional or mixed language.",
  },
  {
    id: "ml_kyc",
    points: 24,
    title: "Fake KYC / account-block warning (Regional / Multilingual)",
    dimension: "Sender impersonation",
    scamCategory: "Fake KYC",
    severity: "HIGH",
    terms: [
      "केवाईसी", "केवायसी", "खाता बंद", "खाते बंद", "खाता ब्लॉक", "अपडेट करें",
      "ಕೆವೈಸಿ", "ಖಾತೆ ಬ್ಲಾಕ್", "ಖಾತೆ ಸ್ಥಗಿತ",
      "கேஒய்சி", "வங்கி கணக்கு", "முடக்கப்படும்",
      "కేవైసీ", "బ్యాంక్ ఖాతా", "నిలిపివేయబడుతుంది", "బ్లాక్",
      "കെവൈസി", "ബാങ്ക് അക്കൗണ്ട്", "ബ്ലോക്ക്",
      "কেওয়াইসি", "ব্যাংক অ্যাকাউন্ট", "বন্ধ হয়ে যাবে",
      "khata band", "kyc update", "kyc expire", "khate band", "account band",
    ],
    why: "Impersonates a bank or payment provider threatening account closure unless KYC is updated.",
  },
  {
    id: "ml_money",
    points: 26,
    title: "Urgent payment or transfer demand (Regional / Multilingual)",
    dimension: "Financial requests",
    scamCategory: "Banking Fraud",
    severity: "HIGH",
    terms: [
      "पैसे भेजें", "पैसे पाठवा", "पैसे भेजो", "रुपये भेजें", "फीस जमा", "इनाम", "लॉटरी",
      "ಹಣ ಕಳುಹಿಸಿ", "ಪಾವತಿಸಿ",
      "பணம் அனுப்பவும்", "கட்டணம் செலுத்தவும்",
      "డబ్బు పంపండి", "చెల్లించండి",
      "പണം അയക്കുക", "ഫീസ് അടയ്ക്കുക",
      "টাকা পাঠান", "ফি জমা",
      "paise bhejo", "paise bheje", "paise pathva", "taka pathan", "dabbu pampandi", "panam anuppungal", "hana kaluhisi",
    ],
    why: "Pressures the recipient to transfer money, pay fees, or send funds via UPI.",
  },
  {
    id: "ml_authority",
    points: 26,
    title: "Police, CBI, or arrest intimidation (Regional / Multilingual)",
    dimension: "Fake authority claims",
    scamCategory: "Digital Arrest",
    severity: "HIGH",
    terms: [
      "डिजिटल अरेस्ट", "सीबीआई", "पुलिस", "गिरफ्तार", "अटक", "वारंट", "कस्टम", "पार्सल",
      "ಪೊಲೀಸ್", "ಬಂಧನ", "ಸಿಬಿಐ",
      "காவல்துறை", "கைது", "சிபிஐ",
      "పోలీసు", "అరెస్ట్", "సిబిఐ",
      "പോലീസ്", "അറസ്റ്റ്", "സിബിഐ",
      "পুলিশ", "গ্রেফতার", "সিবিআই",
      "giraftar", "digital arrest", "cbi officer", "police case", "greftar", "atak",
    ],
    why: "Uses fake law-enforcement, CBI, or arrest threats to scare the victim into complying.",
  },
  {
    id: "ml_urgency_secrecy",
    points: 18,
    title: "Urgency or secrecy pressure (Regional / Multilingual)",
    dimension: "Artificial urgency",
    scamCategory: "Impersonation",
    severity: "MEDIUM",
    terms: [
      "तुरंत", "अभी", "तातडीने", "लगेच", "किसी को मत बताना", "फोन मत काटना",
      "ತಕ್ಷಣ", "ಯಾರಿಗೂ ಹೇಳಬೇಡಿ",
      "உடனடியாக", "யாரிடமும் சொல்லாதீர்கள்",
      "వెంటనే", "ఎవరికీ చెప్పకండి",
      "ഉടൻ", "ആരോടും പറയരുത്",
      "তাত্ক্ষণিক", "এখুনি", "কাউকে বলবেন না",
      "turant", "abhi", "jaldi", "kisi ko mat batana", "takshena", "udane", "ventane", "ekhuni", "lagech",
    ],
    why: "Pushes immediate action or secrecy to prevent you from consulting family or official support.",
  },
  {
    id: "ml_links",
    points: 15,
    title: "Suspicious click / link prompt (Regional / Multilingual)",
    dimension: "Suspicious links",
    scamCategory: "Phishing",
    severity: "MEDIUM",
    terms: [
      "लिंक पर क्लिक", "लिंकवर क्लिक", "लिंक दबाएं",
      "ಲಿಂಕ್ ಕ್ಲಿಕ್", "லிங்கை கிளிக்", "లింక్ క్లిక్", "ലിങ്കിൽ ക്ലിക്ക്", "লিঙ্কে ক্লিক",
      "link par click", "link click",
    ],
    why: "Urges clicking an unverified link inside the message.",
  },
];
