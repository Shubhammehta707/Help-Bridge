export interface EmergencyScenarioGuide {
  id: string;
  number: number;
  title: string;
  reassurance: string;
  immediateAction: string;
  steps: string[];
  bankContactGuidance: {
    relevant: boolean;
    heading: string;
    detail: string;
  };
  evidenceChecklist: string[];
  extraOfficialResource?: {
    label: string;
    url: string;
    note: string;
  };
}

export const EMERGENCY_SCENARIOS: EmergencyScenarioGuide[] = [
  {
    id: "shared-otp",
    number: 1,
    title: "I shared my OTP.",
    reassurance:
      "Take a slow breath—this happens to careful people every day because scammers create artificial panic. Acting quickly right now can limit or stop unauthorized access.",
    immediateAction:
      "Freeze or lock your bank account, cards, and mobile banking right away using your official banking app or the official customer care number on the back of your card.",
    steps: [
      "Open your official bank app immediately (or call the number printed on the back of your debit/credit card) and report that an OTP was compromised.",
      "Ask the bank to temporarily freeze outgoing transactions, block affected cards, and disable net-banking/UPI if needed.",
      "Check your recent SMS alerts and mini-statement for any unauthorized debits or new beneficiary additions.",
      "Change your internet banking password and email password from a safe, clean device.",
      "If any money was debited—or even attempted—call 1930 (Government of India's Official National Cyber Crime Helpline) immediately and submit a complaint at https://cybercrime.gov.in/.",
    ],
    bankContactGuidance: {
      relevant: true,
      heading: "Contact your bank through verified official channels",
      detail:
        "Use only the official customer care number printed on the back of your debit/credit card, your passbook, your official banking app, or the bank's verified website. Never call any phone number provided inside the suspicious SMS, WhatsApp message, or search-engine ad.",
    },
    evidenceChecklist: [
      "Screenshot of the scam message, caller phone number, or fake website.",
      "Exact time you received and shared the OTP.",
      "Bank SMS alerts showing any login attempts, beneficiary changes, or debits.",
      "12-digit UTR or transaction reference number if any amount moved.",
    ],
  },
  {
    id: "shared-upi-pin",
    number: 2,
    title: "I shared my UPI PIN.",
    reassurance:
      "You are not at fault—fraudsters trick people with fake refund links, QR codes, and urgent requests. Let us lock down your UPI access calmly step by step.",
    immediateAction:
      "Immediately change your UPI PIN inside your official UPI/bank app or temporarily disable UPI on your linked bank account.",
    steps: [
      "Open your official UPI app (BHIM, Google Pay, PhonePe, Paytm, or your bank app) and change your UPI PIN right away to a new number you have never used before.",
      "If you cannot change the PIN immediately or see unexpected debits, call your bank using the official number on your card/passbook and ask them to disable UPI / freeze the linked account temporarily.",
      "Verify that no unknown bank accounts, autopay mandates, or UPI Lite wallets were activated without your consent.",
      "Uninstall any screen-sharing or remote-access app (such as AnyDesk, TeamViewer, or QuickSupport) if the caller asked you to install one.",
      "If any money left your account, call 1930 immediately and file a report at https://cybercrime.gov.in/.",
    ],
    bankContactGuidance: {
      relevant: true,
      heading: "Contact your bank and official UPI support",
      detail:
        "Reach your bank via the phone number on your debit card or inside your official banking app to freeze UPI transactions if needed. You can also raise a transaction dispute directly inside your official UPI app's Help section.",
    },
    evidenceChecklist: [
      "UPI transaction ID / 12-digit UTR number from your payment history.",
      "The scammer's UPI ID (VPA), QR code screenshot, or phone number.",
      "Screenshots of chat messages or fake refund screens.",
      "Bank debit SMS alerts with exact date, time, and rupee amount.",
    ],
  },
  {
    id: "transferred-money",
    number: 3,
    title: "I transferred money.",
    reassurance:
      "Stay calm and act right away—the first hour after an online transfer is the most effective window for banks and cybercrime teams to hold or trace funds.",
    immediateAction:
      "Call 1930 immediately with your transaction details ready, then notify your bank through its official fraud helpline.",
    steps: [
      "Do not send any further money—scammers often ask for an extra 'tax', 'unlock fee', or 'refund fee'.",
      "Call 1930 (Government of India's Official National Cyber Crime Helpline) immediately so an emergency financial-fraud alert can be logged with banks.",
      "Call your bank's official 24×7 fraud helpline (printed on your debit/credit card or inside your official bank app) to register a formal dispute and freeze the transaction trail if possible.",
      "Submit your complete complaint online at https://cybercrime.gov.in/ and save your acknowledgment number.",
      "Visit your local police station or cyber cell with your printed complaint acknowledgment and bank statement if requested for follow-up.",
    ],
    bankContactGuidance: {
      relevant: true,
      heading: "Notify your bank's fraud desk immediately",
      detail:
        "Use the official 24×7 toll-free number on your card or official bank website to report unauthorized/fraudulent transfer. Request a complaint/SR number for your records and ask whether any outgoing limits or account freezes are recommended.",
    },
    evidenceChecklist: [
      "12-digit UTR / IMPS / NEFT / UPI transaction reference number.",
      "Exact amount transferred, date, time, and your bank account / UPI handle.",
      "Beneficiary bank account number, IFSC, or UPI ID where the money was sent.",
      "Screenshots of the conversation, fake invoice, call log, and payment receipt.",
    ],
  },
  {
    id: "clicked-link",
    number: 4,
    title: "I clicked a suspicious link.",
    reassurance:
      "Simply tapping a link does not always mean your money or data is gone—taking a few calm checks right now helps confirm your device and accounts are safe.",
    immediateAction:
      "Close the webpage immediately without entering any details, downloading files, or approving any pop-ups or app permissions.",
    steps: [
      "Close the browser tab immediately. Do not enter any username, password, card number, or OTP on that page.",
      "Check your phone's Downloads folder and installed apps: if an unknown '.apk' file or unfamiliar app was downloaded or installed, delete/uninstall it right away (turn on Airplane Mode while removing suspicious apps if needed).",
      "If you entered any password on the webpage, change that password immediately from a safe browser—and turn on two-factor authentication (2FA).",
      "If you entered bank, card, or UPI details on that link, contact your bank immediately using the official number on your card to block the card or freeze net banking.",
      "Report the phishing link and any resulting financial loss by calling 1930 or submitting a report at https://cybercrime.gov.in/.",
    ],
    bankContactGuidance: {
      relevant: true,
      heading: "When to contact your bank",
      detail:
        "If you only opened the page and left immediately without entering data or installing an app, monitor your SMS alerts closely. If you entered card, login, or UPI details—or installed an unknown APK—contact your bank immediately through the official number on your card or inside your banking app.",
    },
    evidenceChecklist: [
      "Copy or screenshot the exact URL (do not open it again) and the SMS/WhatsApp/email that contained it.",
      "Sender's phone number, SMS header, or email address.",
      "Note whether any file downloaded or any form fields were submitted.",
      "Screenshots of any suspicious permissions or bank alerts that followed.",
    ],
  },
  {
    id: "shared-aadhaar-pan",
    number: 5,
    title: "I shared Aadhaar or PAN details.",
    reassurance:
      "Sharing an ID number or photo can feel stressful, but you can add strong locks and monitor your credit and accounts calmly from official government portals.",
    immediateAction:
      "Lock your Aadhaar biometrics via the official UIDAI portal/mAadhaar app, check your bank accounts, and document where the details were shared.",
    steps: [
      "Open the official UIDAI portal (https://myaadhaar.uidai.gov.in/) or the official mAadhaar app to lock your Aadhaar biometrics so they cannot be misused for unauthorized authentication.",
      "Use Masked Aadhaar (which hides the first 8 digits) whenever you share Aadhaar copies in the future.",
      "Alert your bank through verified official channels to watch for unauthorized SIM swaps, KYC updates, or new account requests.",
      "Check your credit report (CIBIL, Experian, Equifax, or CRIF) over the coming weeks to confirm no unknown loans or credit cards were opened using your PAN.",
      "Report identity theft or impersonation risk at https://cybercrime.gov.in/ (and call 1930 immediately if any financial fraud occurs).",
    ],
    bankContactGuidance: {
      relevant: true,
      heading: "Inform your bank through official channels",
      detail:
        "Contact your primary bank via its verified helpline or home branch to confirm your mobile number, email, and KYC profile have not been altered. Never pay anyone claiming they can 'erase' leaked Aadhaar/PAN data.",
    },
    evidenceChecklist: [
      "Screenshots of the message, fake KYC form, or job/loan portal where you uploaded or typed your ID.",
      "Phone number, email address, or website URL of the recipient.",
      "Exact date and which documents or photos were shared.",
      "Any follow-up OTP SMS messages you did not request (do not share them).",
    ],
    extraOfficialResource: {
      label: "Official UIDAI myAadhaar Portal (Lock Biometrics)",
      url: "https://myaadhaar.uidai.gov.in/",
      note: "Official Government of India UIDAI portal to lock/unlock Aadhaar biometrics or call UIDAI helpline 1947.",
    },
  },
  {
    id: "threatening-call",
    number: 6,
    title: "Someone is threatening me through a phone call.",
    reassurance:
      "Please know this clearly: real Indian police, CBI, Customs, RBI, and courts NEVER conduct 'digital arrests', demand secrecy, or ask you to transfer money on a call or video call to prove innocence.",
    immediateAction:
      "Hang up the call immediately, stay connected with a trusted family member, and do NOT transfer money or stay on video.",
    steps: [
      "Disconnect the phone or video call right away—you are safe to hang up even if the caller shouts or claims you will be arrested.",
      "Tell a trusted family member, friend, or neighbor immediately. Scammers demand secrecy specifically so nobody can reassure you.",
      "Do NOT transfer money to any 'RBI verification account', 'safe custody account', or 'court deposit account'—no government agency ever asks for money to clear a case.",
      "Block the caller's number and do not answer follow-up video calls or fake warrant PDFs on WhatsApp/Skype.",
      "Report the threatening call and caller number at https://cybercrime.gov.in/ (and call 1930 immediately if any money was transferred).",
    ],
    bankContactGuidance: {
      relevant: true,
      heading: "Only if you already transferred money or shared account details",
      detail:
        "If you did not share banking details or send money, your bank account is unaffected by the call alone. If you did transfer funds or share credentials under pressure, call 1930 immediately and contact your bank via the official number on your card or official app.",
    },
    evidenceChecklist: [
      "Caller's phone numbers (screenshot your call log showing date, time, and duration).",
      "Screenshots of any fake police IDs, arrest warrants, or CBI/Customs notices sent on WhatsApp or email.",
      "Skype/WhatsApp profile name and screenshots of chat messages.",
      "Transaction UTR/receipt if any money was sent under intimidation.",
    ],
  },
  {
    id: "family-impersonation",
    number: 7,
    title: "Someone is impersonating a family member.",
    reassurance:
      "Scammers often pretend to be a relative in an emergency using a 'new number' or cloned social-media profile. Taking one minute to double-check directly protects both you and your family.",
    immediateAction:
      "Stop replying to the unknown number and call your family member directly on their original saved phone number right now.",
    steps: [
      "Do not send money, gift cards, or UPI payments—even if the message says 'don't call me' or 'keep it between us'.",
      "Call your family member on the phone number you already have saved in your contacts (or contact another relative who is with them) to confirm they are safe.",
      "Warn your family group chat calmly so other relatives do not fall for the same impersonation message or cloned WhatsApp/Facebook account.",
      "Block and report the impersonator's number or fake social profile inside WhatsApp, Instagram, or Facebook.",
      "If money was already sent, call 1930 right away, contact your bank via verified official channels, and submit a report at https://cybercrime.gov.in/.",
    ],
    bankContactGuidance: {
      relevant: true,
      heading: "If you already sent money to the impersonator",
      detail:
        "Call 1930 immediately and contact your bank through the official helpline on your card or inside your banking app with the UPI/bank transfer reference number.",
    },
    evidenceChecklist: [
      "Impersonator's phone number, profile photo, or fake social-media account link.",
      "Screenshots of the full WhatsApp/SMS conversation and UPI ID or QR code requested.",
      "12-digit UTR / transaction receipt if any transfer happened.",
      "Date and time of the contact.",
    ],
  },
];
