import React, { useMemo, useState } from "react";
import { AlertTriangle, Eye } from "lucide-react";
import type { RiskLevel, SuspiciousPhrase } from "../types/scam";

interface HighlightedMessageProps {
  text: string;
  phrases: SuspiciousPhrase[];
  easyRead?: boolean;
}

interface TextSegment {
  text: string;
  highlight?: SuspiciousPhrase;
  index: number;
}

function getPhraseStyle(severity: RiskLevel, isSelected: boolean): string {
  if (severity === "HIGH") {
    return isSelected
      ? "bg-red-500/35 text-red-100 border-b-2 border-red-400 ring-1 ring-red-400/60"
      : "bg-red-500/20 text-red-200 border-b-2 border-red-400/80 hover:bg-red-500/30";
  }
  if (severity === "MEDIUM") {
    return isSelected
      ? "bg-amber-500/35 text-amber-100 border-b-2 border-amber-400 ring-1 ring-amber-400/60"
      : "bg-amber-500/20 text-amber-200 border-b-2 border-amber-400/80 hover:bg-amber-500/30";
  }
  return isSelected
    ? "bg-sky-500/30 text-sky-100 border-b-2 border-sky-400 ring-1 ring-sky-400/60"
    : "bg-sky-500/15 text-sky-200 border-b-2 border-sky-400/70 hover:bg-sky-500/25";
}

function buildSegments(
  text: string,
  phrases: SuspiciousPhrase[]
): TextSegment[] {
  if (!phrases.length) {
    return [{ text, index: 0 }];
  }

  const lowerText = text.toLowerCase();
  const sortedPhrases = [...phrases]
    .filter((p) => p.phrase.trim().length >= 2)
    .sort((a, b) => b.phrase.length - a.phrase.length);

  interface MatchRange {
    start: number;
    end: number;
    highlight: SuspiciousPhrase;
  }

  const ranges: MatchRange[] = [];

  for (const item of sortedPhrases) {
    const needle = item.phrase.toLowerCase();
    let searchFrom = 0;

    while (searchFrom < lowerText.length) {
      const idx = lowerText.indexOf(needle, searchFrom);
      if (idx === -1) break;
      const end = idx + needle.length;
      const overlaps = ranges.some((r) => !(end <= r.start || idx >= r.end));
      if (!overlaps) {
        ranges.push({ start: idx, end, highlight: item });
        break;
      }
      searchFrom = idx + 1;
    }
  }

  ranges.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const r of ranges) {
    if (r.start > cursor) {
      segments.push({
        text: text.slice(cursor, r.start),
        index: segments.length,
      });
    }
    segments.push({
      text: text.slice(r.start, r.end),
      highlight: r.highlight,
      index: segments.length,
    });
    cursor = r.end;
  }

  if (cursor < text.length) {
    segments.push({
      text: text.slice(cursor),
      index: segments.length,
    });
  }

  return segments;
}

export const HighlightedMessage: React.FC<HighlightedMessageProps> = ({
  text,
  phrases,
  easyRead = false,
}) => {
  const segments = useMemo(() => buildSegments(text, phrases), [text, phrases]);
  const firstMatch = useMemo(
    () => segments.find((s) => s.highlight)?.highlight ?? null,
    [segments]
  );
  const [selectedPhrase, setSelectedPhrase] =
    useState<SuspiciousPhrase | null>(firstMatch);

  const activeHighlight =
    selectedPhrase &&
    phrases.some(
      (p) => p.phrase.toLowerCase() === selectedPhrase.phrase.toLowerCase()
    )
      ? selectedPhrase
      : firstMatch;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
          <Eye className="w-4 h-4 text-[#f5b83d] shrink-0" />
          Explainable Phrase Inspection
        </h4>
        <span className="text-xs text-slate-400 tabular-nums">
          {phrases.length} suspicious phrase{phrases.length === 1 ? "" : "s"}{" "}
          flagged
        </span>
      </div>

      <div
        className={`rounded-lg border border-[#25344a] bg-[#0b1322] p-3.5 text-slate-200 whitespace-pre-wrap break-words ${
          easyRead ? "text-base leading-8" : "text-sm leading-7"
        }`}
      >
        {segments.map((seg) => {
          if (!seg.highlight) {
            return <React.Fragment key={seg.index}>{seg.text}</React.Fragment>;
          }

          const isSelected =
            activeHighlight?.phrase.toLowerCase() ===
            seg.highlight.phrase.toLowerCase();

          return (
            <button
              key={seg.index}
              type="button"
              onClick={() => setSelectedPhrase(seg.highlight!)}
              className={`inline px-1 py-0.5 rounded-sm font-medium transition-colors cursor-pointer ${getPhraseStyle(
                seg.highlight.severity,
                isSelected
              )}`}
              title={seg.highlight.reason}
            >
              {seg.text}
            </button>
          );
        })}
      </div>

      {activeHighlight ? (
        <div className="rounded-lg border border-[#2b3c55] bg-[#152236] p-3 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[#f5b83d] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span className="font-semibold text-slate-100">
                “{activeHighlight.phrase}”
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeHighlight.dimension}</span>
              <span aria-hidden="true">·</span>
              <span>{activeHighlight.severity} severity</span>
            </div>
            <p
              className={`text-slate-300 leading-relaxed mt-1 ${
                easyRead ? "text-sm" : "text-xs"
              }`}
            >
              {activeHighlight.reason}
            </p>
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-400">
          No specific suspicious phrases were flagged inside this message text.
        </p>
      )}
    </div>
  );
};
