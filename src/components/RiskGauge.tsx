import React from "react";
import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";
import type { RiskLevel } from "../types/scam";

interface RiskGaugeProps {
  score: number;
  riskLevel: RiskLevel;
  confidence: RiskLevel;
  headlineVerdict: string;
  scoreExplanation: string;
}

export function getRiskTheme(level: RiskLevel) {
  if (level === "HIGH") {
    return {
      stroke: "#f87171",
      textClass: "text-red-300",
      surfaceClass: "bg-red-950/35 border-red-800/60",
      badgeClass: "bg-red-950/80 text-red-200 border-red-700/70",
      label: "HIGH RISK",
      actionHeading: "Do not engage or transfer money",
      Icon: ShieldAlert,
    };
  }
  if (level === "MEDIUM") {
    return {
      stroke: "#f5b83d",
      textClass: "text-amber-300",
      surfaceClass: "bg-amber-950/30 border-amber-800/60",
      badgeClass: "bg-amber-950/80 text-amber-200 border-amber-700/70",
      label: "MEDIUM RISK",
      actionHeading: "Pause and verify independently",
      Icon: AlertTriangle,
    };
  }
  return {
    stroke: "#34d399",
    textClass: "text-emerald-300",
    surfaceClass: "bg-emerald-950/25 border-emerald-800/50",
    badgeClass: "bg-emerald-950/80 text-emerald-200 border-emerald-700/70",
    label: "LOW RISK",
    actionHeading: "Stay observant and confirm sender",
    Icon: CheckCircle2,
  };
}

export const RiskGauge: React.FC<RiskGaugeProps> = ({
  score,
  riskLevel,
  confidence,
  headlineVerdict,
  scoreExplanation,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;
  const theme = getRiskTheme(riskLevel);
  const { Icon } = theme;

  return (
    <div
      className={`rounded-xl border p-4 sm:p-5 ${theme.surfaceClass}`}
      aria-label={`Risk score ${clamped} out of 100, ${theme.label}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
          <svg
            className="w-24 h-24 -rotate-90"
            viewBox="0 0 96 96"
            aria-hidden="true"
          >
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke="rgba(148, 163, 184, 0.18)"
              strokeWidth="8"
            />
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke={theme.stroke}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-2xl font-semibold text-slate-50 tabular-nums leading-none">
              {clamped}
            </span>
            <span className="text-[11px] text-slate-400 mt-1 tabular-nums">
              / 100
            </span>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold tracking-wide whitespace-nowrap ${theme.badgeClass}`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              {theme.label}
            </span>
            <span className="text-xs text-slate-400">
              {theme.actionHeading} · Confidence: {confidence}
            </span>
          </div>
          <h4 className="text-base font-semibold text-slate-50 leading-snug">
            {headlineVerdict}
          </h4>
          <p className="text-sm text-slate-300 leading-relaxed mt-1.5">
            {scoreExplanation}
          </p>
        </div>
      </div>
    </div>
  );
};
