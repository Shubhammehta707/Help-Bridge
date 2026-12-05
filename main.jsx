import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ShieldCheck, ShieldAlert, Search, Copy, RotateCcw, CheckCircle2,
  AlertTriangle, LockKeyhole, Smartphone, Mail, MessageCircle,
  ArrowUpRight, Zap, Eye, ChevronRight, Info, BadgeCheck, Siren
} from "lucide-react";
import "./styles.css";

const EXAMPLES = [
  {
    label: "Fake bank KYC",
    type: "WhatsApp",
    text: "Your bank account will be blocked within 30 minutes. Your KYC has expired. Click this link immediately and submit your Aadhaar, PAN and OTP to avoid account suspension."
  },
  {
    label: "Digital arrest threat",
    type: "SMS",
    text: "This is an urgent notice from the CBI. Your Aadhaar has been linked to illegal activity. Do not disconnect this call. Transfer funds to the verification account immediately or you will be arrested."
  },
  {
    label: "Fake job offer",
    type: "Email",
    text: "Congratulations! You have been selected for a work from home job. Earn ₹8,000 daily. Pay a refundable registration fee of ₹499 today to secure your position. Limited vacancies."
  },
  {
    label: "Family emergency voice scam",
    type: "WhatsApp",
    text: "Hi, I'm in trouble and using a friend's number. Please don't call me, just send ₹15,000 urgently to this UPI ID. I'll explain everything later. Keep this between us."
  },
  {
    label: "Likely safe message",
    type: "SMS",
    text: "Your electricity bill payment of ₹1,240 was received on 04 December. Transaction reference: 82XXXX. For help, open the official electricity board app."
  }
];

const RULES = [
  { id: "otp", points: 28, category: "Sensitive information request", terms: ["otp", "one time password", "upi pin", "pin number", "cvv", "password", "verification code"], why: "Requests for OTPs, PINs or passwords are a major warning sign. Never share these with anyone." },
  { id: "money", points: 25, category: "Urgent money transfer", terms: ["transfer funds", "send money", "pay now", "upi id", "payment immediately", "deposit", "registration fee", "processing fee"], why: "The message asks you to send money or pay a fee under pressure." },
  { id: "threat", points: 22, category: "Threats or intimidation", terms: ["arrested", "digital arrest", "cbi", "police", "legal action", "account blocked", "account suspended", "disconnect this call"], why: "Scammers impersonate authorities or banks and use threats to make people act without checking." },
  { id: "urgency", points: 15, category: "Artificial urgency", terms: ["immediately", "within 30 minutes", "urgent", "today only", "last chance", "expires today", "limited time", "do not disconnect"], why: "A tight deadline is being used to stop you from thinking or verifying the request." },
  { id: "link", points: 12, category: "Suspicious link or click request", terms: ["click this link", "click here", "verify your account", "update your kyc", "link below", "open this link"], why: "The message pushes you to follow a link to verify or update sensitive information." },
  { id: "identity", points: 12, category: "Impersonation", terms: ["your bank", "bank account", "aadhaar", "kyc", "courier", "customs", "cbi", "income tax", "police"], why: "The sender invokes a trusted institution or official identity. Verify independently using its official contact details." },
  { id: "secrecy", points: 12, category: "Isolation or secrecy pressure", terms: ["keep this secret", "don't tell anyone", "do not tell", "don't call me", "do not call"], why: "Scammers often isolate victims so they cannot get a second opinion." },
  { id: "too_good", points: 12, category: "Unrealistic offer", terms: ["earn ₹", "guaranteed returns", "double your money", "work from home", "selected for a job", "daily income", "risk free"], why: "Unusually high earnings or guaranteed returns can be bait for advance-fee or investment scams." },
  { id: "personal", points: 10, category: "Personal data request", terms: ["aadhaar", "pan card", "date of birth", "bank details", "card number", "personal details"], why: "The message requests sensitive identity or financial information." }
];

function analyzeMessage(raw) {
  const text = raw.toLowerCase();
  const matched = RULES.filter(rule => rule.terms.some(term => text.includes(term)));
  const unique = [...new Map(matched.map(x => [x.id, x])).values()];
  let score = Math.min(99, unique.reduce((sum, r) => sum + r.points, 0));
  const url = /(https?:\/\/|www\.|bit\.ly|tinyurl\.com)/i.test(raw);
  if (url && !unique.some(r => r.id === "link")) {
    unique.push({ id: "url", points: 10, category: "Contains a web link", why: "A link is present. Check the domain carefully and avoid opening unexpected links." });
    score = Math.min(99, score + 10);
  }
  if (!raw.trim()) return null;
  if (unique.length === 0) score = 8;
  const level = score >= 65 ? "High risk" : score >= 30 ? "Caution" : "Low risk";
  const type = unique.some(r => ["threat", "identity"].includes(r.id)) ? "Impersonation / authority scam"
    : unique.some(r => ["money", "too_good"].includes(r.id)) ? "Payment / advance-fee scam"
    : unique.some(r => ["otp", "personal"].includes(r.id)) ? "Credential or identity theft"
    : unique.some(r => ["link", "url"].includes(r.id)) ? "Possible phishing"
    : unique.length ? "Suspicious communication" : "No obvious scam indicators";
  const advice = score >= 65
    ? ["Do not click links or reply to the sender.", "Never share OTPs, UPI PINs, passwords or identity documents.", "Verify using the official app, website or phone number you find independently."]
    : score >= 30
    ? ["Pause before responding or making a payment.", "Contact the organisation or person through a trusted, separate channel.", "Do not share sensitive information or open unexpected links."]
    : ["No strong scam indicators were detected, but this is not proof the message is safe.", "Check the sender and any links independently.", "Never share OTPs, PINs or passwords."];
  return { score, level, type, signals: unique, advice, url };
}

function App() {
  const [message, setMessage] = useState("");
  const [channel, setChannel] = useState("WhatsApp");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("analyzer");

  const riskColor = result?.score >= 65 ? "red" : result?.score >= 30 ? "amber" : "green";

  function runAnalysis() {
    if (!message.trim()) return;
    setResult(analyzeMessage(message));
    setActiveTab("analyzer");
  }
  function loadExample(example) {
    setMessage(example.text);
    setChannel(example.type);
    setResult(analyzeMessage(example.text));
    setActiveTab("analyzer");
  }
  async function copyAdvice() {
    if (!result) return;
    await navigator.clipboard?.writeText(result.advice.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-icon"><ShieldCheck size={21}/></span><span>SCAMSHIELD<span className="brand-ai"> AI</span></span></a>
        <nav><button className={activeTab === "analyzer" ? "nav-link active" : "nav-link"} onClick={() => setActiveTab("analyzer")}>Analyzer</button><button className={activeTab === "examples" ? "nav-link active" : "nav-link"} onClick={() => setActiveTab("examples")}>Demo cases</button></nav>
        <div className="secure-pill"><span className="pulse"></span> Runs on your device</div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line"></span> YOUR PERSONAL FRAUD GUARDIAN</div>
            <h1>Spot it. Stop it.<br/><span>Before it costs anything.</span></h1>
            <p>Suspicious message? Don't guess. Check the warning signs and get clear next steps before you share money or personal information.</p>
            <div className="hero-points"><span><CheckCircle2 size={15}/> Instant analysis</span><span><CheckCircle2 size={15}/> Plain-English explanations</span><span><CheckCircle2 size={15}/> No account needed</span></div>
          </div>
          <div className="hero-visual">
            <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
            <div className="shield-illustration"><ShieldCheck size={86} strokeWidth={1.25}/><div className="shield-check"><CheckCircle2 size={24}/></div></div>
            <div className="floating-card card-top"><span className="mini-dot green-dot"></span> Threat monitoring <b>ACTIVE</b></div>
            <div className="floating-card card-bottom"><div className="mini-icon"><LockKeyhole size={16}/></div><div><b>Your data stays local</b><small>Message is analyzed in this browser</small></div></div>
          </div>
        </section>

        <section className="workspace">
          <div className="section-heading"><div><div className="eyebrow small">MESSAGE CHECK</div><h2>Analyze a suspicious message</h2><p>Paste the message exactly as you received it.</p></div><div className="step-tag"><span>01</span> CHECK A MESSAGE</div></div>
          <div className="workspace-grid">
            <div className="panel input-panel">
              <div className="panel-top"><div className="panel-title"><MessageCircle size={18}/> Message input</div><span className="optional">PRIVATE BY DESIGN</span></div>
              <div className="channel-select">
                {["WhatsApp", "SMS", "Email", "Other"].map(c => <button key={c} onClick={() => setChannel(c)} className={channel === c ? "channel active" : "channel"}>{c === "WhatsApp" ? <MessageCircle size={14}/> : c === "SMS" ? <Smartphone size={14}/> : c === "Email" ? <Mail size={14}/> : <Eye size={14}/>} {c}</button>)}
              </div>
              <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Example: Your bank account will be blocked today. Click this link and share your OTP to reactivate it..." maxLength={3000}/>
              <div className="input-meta"><span>{message.length}/3000 characters</span><button className="text-button" onClick={() => {setMessage(""); setResult(null);}}><RotateCcw size={13}/> Clear</button></div>
              <button className="analyze-button" onClick={runAnalysis} disabled={!message.trim()}><Search size={17}/> Analyze message <ArrowUpRight size={17}/></button>
              <div className="privacy-note"><LockKeyhole size={13}/> Your message is processed locally in this browser and is not uploaded.</div>
            </div>

            <div className="panel result-panel">
              {!result ? <div className="empty-state"><div className="empty-icon"><ShieldCheck size={34}/></div><h3>Your safety report will appear here</h3><p>Paste a suspicious message and select <b>Analyze message</b> to reveal risk signals and recommended actions.</p><div className="empty-steps"><span><i>1</i> Paste message</span><ChevronRight size={14}/><span><i>2</i> Analyze</span><ChevronRight size={14}/><span><i>3</i> Stay safe</span></div></div> :
                <div className="report">
                  <div className="report-header"><div><div className="eyebrow small">ANALYSIS COMPLETE</div><h3>Safety assessment</h3></div><span className={`risk-pill ${riskColor}`}>{result.level}</span></div>
                  <div className={`score-card ${riskColor}`}><div className="score-ring" style={{"--score": `${result.score * 3.6}deg`}}><div><strong>{result.score}</strong><small>/100</small></div></div><div className="score-copy"><b>{result.score >= 65 ? "Do not engage" : result.score >= 30 ? "Pause and verify" : "Stay observant"}</b><span>{result.type}</span><small>Heuristic risk score — not a guarantee or probability.</small></div></div>
                  <div className="report-block"><div className="block-title"><AlertTriangle size={15}/> Detected warning signs <span>{result.signals.length}</span></div>
                    {result.signals.length ? result.signals.map(s => <div className="signal" key={s.id}><span className="signal-mark"><AlertTriangle size={13}/></span><div><b>{s.category}</b><p>{s.why}</p></div></div>) : <div className="no-signals"><CheckCircle2 size={16}/> No strong indicators matched our current checks.</div>}
                  </div>
                  <div className="report-block advice-block"><div className="block-title"><ShieldCheck size={15}/> What you should do</div>{result.advice.map((a,i) => <div className="advice" key={i}><span>{i+1}</span>{a}</div>)}<button className="copy-button" onClick={copyAdvice}><Copy size={13}/>{copied ? "Copied" : "Copy safety steps"}</button></div>
                </div>
              }
            </div>
          </div>
        </section>

        <section className="examples-section">
          <div className="section-heading compact"><div><div className="eyebrow small">TRY A LIVE DEMO</div><h2>Practice with sample messages</h2><p>Choose a scenario to see how ScamShield responds.</p></div><button className="view-all" onClick={() => setActiveTab("examples")}>All examples <ArrowUpRight size={14}/></button></div>
          <div className="example-grid">{EXAMPLES.slice(0,3).map((ex,i) => <button className="example-card" key={ex.label} onClick={() => loadExample(ex)}><div className={`example-icon icon-${i}`}><Siren size={18}/></div><div><b>{ex.label}</b><small>{ex.type} · Sample scenario</small></div><ArrowUpRight size={16} className="example-arrow"/></button>)}</div>
        </section>

        {activeTab === "examples" && <section className="examples-drawer"><div className="drawer-head"><div><div className="eyebrow small">DEMO LIBRARY</div><h2>Explore test scenarios</h2></div><button className="close-drawer" onClick={() => setActiveTab("analyzer")}>Close ×</button></div><div className="all-examples">{EXAMPLES.map((ex,i) => <button className="full-example" key={ex.label} onClick={() => loadExample(ex)}><div><b>{ex.label}</b><small>{ex.type}</small><p>{ex.text}</p></div><span>Load <ArrowUpRight size={14}/></span></button>)}</div></section>}

        <section className="bottom-banner"><div className="banner-icon"><ShieldAlert size={23}/></div><div><b>Think something is wrong? Stop. Verify. Then act.</b><p>Never share OTPs, UPI PINs or passwords — even with someone claiming to be an official.</p></div><a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer">Cybercrime portal <ArrowUpRight size={14}/></a></section>
      </main>
      <footer><div className="footer-brand"><ShieldCheck size={16}/> SCAMSHIELD AI</div><span>Built to help people pause before they pay.</span><span className="footer-disclaimer"><Info size={12}/> Demo tool. Not a certified fraud detection service.</span></footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
