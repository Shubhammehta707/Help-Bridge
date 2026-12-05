import React, { useState } from "react";
import {
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  HeartHandshake,
  LockKeyhole,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { EMERGENCY_SCENARIOS } from "../data/emergencyResponseData";

interface EmergencyResponseModuleProps {
  easyRead?: boolean;
  initialScenarioId?: string;
}

export const EmergencyResponseModule: React.FC<
  EmergencyResponseModuleProps
> = ({ easyRead = false, initialScenarioId }) => {
  const [selectedId, setSelectedId] = useState<string>(
    initialScenarioId || EMERGENCY_SCENARIOS[0].id
  );
  const [checkedStepsByScenario, setCheckedStepsByScenario] = useState<
    Record<string, number[]>
  >({});
  const [copied, setCopied] = useState(false);

  const activeScenario =
    EMERGENCY_SCENARIOS.find((s) => s.id === selectedId) ??
    EMERGENCY_SCENARIOS[0];

  const completedIndices = checkedStepsByScenario[activeScenario.id] ?? [];

  function toggleStep(stepIndex: number) {
    setCheckedStepsByScenario((prev) => {
      const current = prev[activeScenario.id] ?? [];
      const exists = current.includes(stepIndex);
      return {
        ...prev,
        [activeScenario.id]: exists
          ? current.filter((i) => i !== stepIndex)
          : [...current, stepIndex],
      };
    });
  }

  async function handleCopyChecklist() {
    const lines = [
      `HelpBridge — Emergency Fraud Response`,
      `Situation: ${activeScenario.title}`,
      "",
      `Immediate Protective Action:`,
      activeScenario.immediateAction,
      "",
      `Step-by-Step Instructions:`,
      ...activeScenario.steps.map((step, i) => `${i + 1}. ${step}`),
      "",
      `${activeScenario.bankContactGuidance.heading}:`,
      activeScenario.bankContactGuidance.detail,
      "",
      `Evidence to Preserve:`,
      ...activeScenario.evidenceChecklist.map((item) => `- ${item}`),
      "",
      `Official India Reporting:`,
      `- Call 1930 (Government of India's National Cyber Crime Helpline)`,
      `- Report online: https://cybercrime.gov.in/`,
    ];
    try {
      await navigator.clipboard?.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore restricted clipboard permissions
    }
  }

  return (
    <section
      id="emergency-response"
      aria-labelledby="emergency-response-heading"
      className="pt-10"
    >
      <div className="rounded-2xl border border-[#2a4268] bg-[#101c30] overflow-hidden shadow-lg">
        {/* Top Calm & Supportive Banner */}
        <div className="bg-gradient-to-r from-[#0b2e66] via-[#0f3f8b] to-[#134da8] px-5 sm:px-7 py-5 text-white border-b border-[#255299]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-100">
                <HeartHandshake className="w-4 h-4 text-white shrink-0" />
                <span>Emergency Fraud Response · Calm Step-by-Step Guide</span>
              </div>
              <h2
                id="emergency-response-heading"
                className="text-xl sm:text-2xl font-bold text-white tracking-tight"
              >
                I think I have been scammed. What should I do?
              </h2>
              <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                Choose what happened below for calm, practical steps to protect
                your money, preserve evidence, and report safely. You do not
                need to face this alone.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-lg bg-white/10 border border-white/25 px-3.5 py-2.5 text-xs text-blue-50 shrink-0 self-start lg:self-center">
              <LockKeyhole className="w-4 h-4 text-white shrink-0" />
              <span>
                HelpBridge never asks for or collects OTPs, PINs, or bank
                credentials.
              </span>
            </div>
          </div>
        </div>

        {/* Main Interactive Layout */}
        <div className="grid lg:grid-cols-12">
          {/* Left: 7 Interactive Scenario Buttons */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#21334f] bg-[#0c1526] p-4 sm:p-5 space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1 pb-1">
              Select what happened (7 situations)
            </div>
            <div
              role="tablist"
              aria-label="Emergency fraud scenarios"
              className="grid sm:grid-cols-2 lg:grid-cols-1 gap-2"
            >
              {EMERGENCY_SCENARIOS.map((scenario) => {
                const isActive = scenario.id === activeScenario.id;
                const doneCount =
                  checkedStepsByScenario[scenario.id]?.length ?? 0;
                return (
                  <button
                    key={scenario.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedId(scenario.id)}
                    className={`w-full text-left rounded-xl border px-3.5 py-3 min-h-[48px] transition-colors flex items-center justify-between gap-2.5 ${
                      isActive
                        ? "border-[#60a5fa] bg-[#152a4c] text-white"
                        : "border-[#1f304b] bg-[#111c2e] text-slate-300 hover:border-[#365380] hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                          isActive
                            ? "bg-[#3b82f6] text-white"
                            : "bg-[#1d2d47] text-slate-300"
                        }`}
                      >
                        {scenario.number}
                      </span>
                      <span
                        className={`font-medium leading-snug ${
                          easyRead ? "text-sm sm:text-base" : "text-xs sm:text-sm"
                        }`}
                      >
                        {scenario.title}
                      </span>
                    </span>
                    {doneCount > 0 && (
                      <span className="text-[11px] font-mono text-emerald-300 shrink-0 tabular-nums">
                        {doneCount}/{scenario.steps.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Guidance Details for Selected Scenario */}
          <div
            role="tabpanel"
            aria-label={activeScenario.title}
            className="lg:col-span-8 p-5 sm:p-6 space-y-5 bg-[#101c30]"
          >
            {/* Header + Reassurance */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#21334f] pb-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="text-xs font-semibold text-[#60a5fa]">
                  Situation {activeScenario.number} of{" "}
                  {EMERGENCY_SCENARIOS.length}
                </div>
                <h3
                  className={`font-bold text-slate-50 ${
                    easyRead ? "text-xl sm:text-2xl" : "text-lg sm:text-xl"
                  }`}
                >
                  {activeScenario.title}
                </h3>
                <p
                  className={`text-slate-300 leading-relaxed ${
                    easyRead ? "text-base" : "text-xs sm:text-sm"
                  }`}
                >
                  {activeScenario.reassurance}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyChecklist}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg border border-[#2f4568] bg-[#162642] text-xs font-semibold text-slate-100 hover:border-[#60a5fa] whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied plan
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-blue-300" />
                    Copy steps
                  </>
                )}
              </button>
            </div>

            {/* Immediate Protective Action Highlight */}
            <div className="rounded-xl border border-[#bfd6f6] bg-white text-[#0b2347] p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0d3e8a]">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Immediate Protective Action</span>
              </div>
              <p
                className={`font-semibold text-[#092b61] leading-relaxed ${
                  easyRead ? "text-base" : "text-sm sm:text-base"
                }`}
              >
                {activeScenario.immediateAction}
              </p>
            </div>

            {/* Interactive Step-by-Step Instructions */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4
                  className={`font-semibold text-slate-100 flex items-center gap-2 ${
                    easyRead ? "text-base" : "text-sm"
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  Clear Step-by-Step Instructions
                </h4>
                <span className="text-xs text-slate-400 tabular-nums">
                  {completedIndices.length} of {activeScenario.steps.length}{" "}
                  completed
                </span>
              </div>

              <div className="space-y-2">
                {activeScenario.steps.map((step, idx) => {
                  const isDone = completedIndices.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-pressed={isDone}
                      onClick={() => toggleStep(idx)}
                      className={`w-full text-left rounded-xl border p-3.5 min-h-[48px] transition-colors flex items-start gap-3 ${
                        isDone
                          ? "border-emerald-700/60 bg-emerald-950/25 text-slate-300"
                          : "border-[#233654] bg-[#14233b] text-slate-100 hover:border-[#3c5a88]"
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                          isDone
                            ? "bg-emerald-500 text-[#07150f]"
                            : "bg-[#1e3457] text-[#93c5fd]"
                        }`}
                      >
                        {isDone ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                      </span>
                      <span
                        className={`flex-1 leading-relaxed ${
                          isDone ? "line-through opacity-80" : ""
                        } ${easyRead ? "text-base" : "text-xs sm:text-sm"}`}
                      >
                        {step}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Verified Bank Contact + Preserve Evidence */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#243857] bg-[#0c1628] p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-100">
                  <Building2 className="w-4 h-4 text-[#60a5fa] shrink-0" />
                  <span>{activeScenario.bankContactGuidance.heading}</span>
                </div>
                <p
                  className={`text-slate-300 leading-relaxed ${
                    easyRead ? "text-sm" : "text-xs"
                  }`}
                >
                  {activeScenario.bankContactGuidance.detail}
                </p>
              </div>

              <div className="rounded-xl border border-[#243857] bg-[#0c1628] p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-100">
                  <Camera className="w-4 h-4 text-[#f5b83d] shrink-0" />
                  <span>How to Preserve Evidence (Do Not Delete)</span>
                </div>
                <ul
                  className={`space-y-1.5 text-slate-300 leading-relaxed list-disc pl-4 ${
                    easyRead ? "text-sm" : "text-xs"
                  }`}
                >
                  {activeScenario.evidenceChecklist.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Official India Cybercrime Reporting Bar */}
            <div className="rounded-xl border border-[#bfd6f6] bg-[#f3f7ff] text-[#0b2347] p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#0d3e8a]">
                    Official Government of India Cybercrime Resources
                  </div>
                  <p className="text-xs sm:text-sm text-[#244475] leading-relaxed">
                    If you become a victim of online financial fraud, report it
                    immediately by calling <strong>1930</strong> (official Govt.
                    of India helpline, not a private HelpBridge number) or online
                    at <strong>cybercrime.gov.in</strong>.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                  <a
                    href="tel:1930"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#0d3e8a] text-white text-xs sm:text-sm font-bold hover:bg-[#092b61] whitespace-nowrap"
                  >
                    <PhoneCall className="w-4 h-4 shrink-0" />
                    Call 1930 Now
                  </a>
                  <a
                    href="https://cybercrime.gov.in/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg border border-[#0d3e8a] bg-white text-[#0d3e8a] text-xs sm:text-sm font-semibold hover:bg-[#e5effe] whitespace-nowrap"
                  >
                    cybercrime.gov.in
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>
              </div>

              {activeScenario.extraOfficialResource && (
                <div className="pt-2.5 border-t border-[#d2e2fa] flex flex-wrap items-center justify-between gap-2 text-xs text-[#244475]">
                  <span>{activeScenario.extraOfficialResource.note}</span>
                  <a
                    href={activeScenario.extraOfficialResource.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-[#0d3e8a] hover:underline whitespace-nowrap"
                  >
                    {activeScenario.extraOfficialResource.label}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Privacy protection: Do not enter OTPs, UPI PINs, Aadhaar/PAN
                numbers, or bank credentials anywhere on this page.
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
