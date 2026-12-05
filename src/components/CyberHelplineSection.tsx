import React from "react";
import {
  ArrowUpRight,
  Clock,
  ExternalLink,
  FileWarning,
  Landmark,
  Phone,
  PhoneCall,
  Shield,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

interface CyberHelplineSectionProps {
  variant?: "homepage" | "contact";
  onOpenAnalyzer?: () => void;
}

export const CyberHelplineSection: React.FC<CyberHelplineSectionProps> = ({
  variant = "homepage",
  onOpenAnalyzer,
}) => {
  const isContactPage = variant === "contact";

  return (
    <section
      aria-labelledby={
        isContactPage ? "contact-helpline-heading" : "cyber-crime-help-heading"
      }
      className={isContactPage ? "pt-8 space-y-6" : "pt-10"}
    >
      {isContactPage && (
        <div className="rounded-2xl border border-[#1d4f9c] bg-gradient-to-br from-[#092a5e] via-[#0d3b82] to-[#1351ad] p-6 sm:p-8 text-white shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-100">
                <Shield className="w-4 h-4 text-white shrink-0" />
                <span>HelpBridge · Contact &amp; Official Cyber Crime Help</span>
              </div>
              <h1
                id="contact-helpline-heading"
                className="text-2xl sm:text-3xl font-bold text-white tracking-tight"
              >
                HelpBridge — Your Support, Just One Step Away.
              </h1>
              <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
                HelpBridge provides free AI-assisted message, URL, and voice
                transcript screening to help you spot scams early. For official
                police complaints and emergency fund-freeze requests in India,
                use the Government of India&apos;s National Cyber Crime Helpline
                and portal below.
              </p>
            </div>
            {onOpenAnalyzer && (
              <button
                type="button"
                onClick={onOpenAnalyzer}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-white text-[#0b326d] text-sm font-semibold hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
              >
                <ShieldCheck className="w-4 h-4 text-[#0e4290]" />
                Back to Scam Analyzer
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Blue & White Cybersecurity Emergency Card */}
      <div className="rounded-2xl border border-[#bfd6f6] bg-white text-[#0b2347] overflow-hidden shadow-lg">
        {/* Top Cybersecurity Blue Emergency Strip */}
        <div className="bg-gradient-to-r from-[#092b61] via-[#0d3e8a] to-[#1352b0] px-5 sm:px-7 py-4 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5 text-white" />
            </span>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-100">
                Government of India · Emergency Cyber Support
              </div>
              <h2
                id={isContactPage ? undefined : "cyber-crime-help-heading"}
                className="text-lg sm:text-xl font-bold text-white leading-tight"
              >
                Cyber Crime Help — National Helpline 1930
              </h2>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white text-[#092b61] text-xs font-bold tracking-wide whitespace-nowrap shrink-0">
            <PhoneCall className="w-3.5 h-3.5 text-[#1352b0]" />
            24×7 Official Govt. Helpline
          </span>
        </div>

        {/* Body Content in Crisp White + Blue Accents */}
        <div className="p-5 sm:p-7 space-y-6">
          <div className="grid lg:grid-cols-12 gap-6 items-center">
            {/* Left: Official 1930 Callout & Actions */}
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-lg bg-[#eef4ff] border border-[#c7dcfa] px-3 py-2 text-xs sm:text-sm font-medium text-[#0c3574]">
                <Landmark className="w-4 h-4 text-[#1352b0] shrink-0" />
                <span>
                  Official National Cyber Crime Helpline of the{" "}
                  <strong>Government of India</strong> (not a private HelpBridge
                  phone number).
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-12 h-12 rounded-xl bg-[#0d3e8a] text-white flex items-center justify-center shrink-0">
                    <Phone className="w-6 h-6" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#3b5d91]">
                      National Helpline Number
                    </div>
                    <div className="font-mono text-4xl sm:text-5xl font-extrabold text-[#092b61] tracking-tight tabular-nums leading-none mt-0.5">
                      1930
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-sm sm:text-base font-semibold text-[#0b2347] leading-relaxed">
                If you become a victim of online financial fraud, report it
                immediately by calling 1930.
              </p>

              <p className="text-xs sm:text-sm text-[#35507a] leading-relaxed">
                Prompt reporting helps the Indian Cyber Crime Coordination Centre
                (I4C) and participating banks trace and freeze disputed
                transactions before funds are withdrawn.
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <a
                  href="tel:1930"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-xl bg-[#0d3e8a] text-white text-sm sm:text-base font-bold hover:bg-[#092b61] transition-colors shadow-sm whitespace-nowrap"
                >
                  <PhoneCall className="w-4 h-4 shrink-0" />
                  Call Now · 1930
                </a>

                <a
                  href="https://cybercrime.gov.in/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl border-2 border-[#0d3e8a] bg-white text-[#0d3e8a] text-sm sm:text-base font-semibold hover:bg-[#eef4ff] transition-colors whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  Report at cybercrime.gov.in
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </a>
              </div>
            </div>

            {/* Right: Mobile-Friendly Emergency Action Steps */}
            <div className="lg:col-span-5 rounded-xl border border-[#cfe0fa] bg-[#f4f8ff] p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#092b61]">
                <Clock className="w-4 h-4 text-[#1352b0] shrink-0" />
                <span>Immediate Steps If Money Was Lost</span>
              </div>

              <ol className="space-y-3 text-xs sm:text-sm text-[#173665]">
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0d3e8a] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    <strong>Call 1930 immediately</strong> (Government of
                    India&apos;s National Cyber Crime Helpline) to log a
                    financial fraud alert.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0d3e8a] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    <strong>Keep details ready:</strong> transaction ID / UTR
                    number, bank or UPI app name, date/time, and scammer phone
                    or link.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0d3e8a] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>
                    <strong>File a formal report</strong> online at{" "}
                    <a
                      href="https://cybercrime.gov.in/"
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-semibold text-[#0d3e8a]"
                    >
                      cybercrime.gov.in
                    </a>{" "}
                    and alert your bank to block compromised cards or UPI.
                  </span>
                </li>
              </ol>
            </div>
          </div>

          {isContactPage && (
            <div className="grid md:grid-cols-2 gap-4 pt-4 border-t border-[#d8e6fb]">
              <div className="rounded-xl border border-[#d4e3fa] bg-[#f8fbff] p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#092b61]">
                  <ShieldCheck className="w-4 h-4 text-[#1352b0] shrink-0" />
                  <span>About HelpBridge</span>
                </div>
                <p className="text-xs sm:text-sm text-[#35507a] leading-relaxed">
                  <strong>HelpBridge</strong> (“Your Support, Just One Step
                  Away.”) is an automated scam-prevention assistant for checking
                  suspicious messages, website URLs, and call transcripts across
                  8 languages. HelpBridge does not operate a private call center
                  or collect personal bank credentials.
                </p>
              </div>

              <div className="rounded-xl border border-[#d4e3fa] bg-[#f8fbff] p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#092b61]">
                  <FileWarning className="w-4 h-4 text-[#1352b0] shrink-0" />
                  <span>Official Government Reporting Channels</span>
                </div>
                <p className="text-xs sm:text-sm text-[#35507a] leading-relaxed">
                  Helpline <strong>1930</strong> and{" "}
                  <strong>https://cybercrime.gov.in/</strong> are official
                  services of the Government of India&apos;s Ministry of Home
                  Affairs (I4C). Always verify phone numbers and avoid paying any
                  &ldquo;recovery fee&rdquo; to strangers online.
                </p>
                <a
                  href="https://cybercrime.gov.in/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0d3e8a] hover:underline pt-1"
                >
                  Open National Cyber Crime Portal
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
