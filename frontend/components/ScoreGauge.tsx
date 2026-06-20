"use client";

import { useEffect, useState } from "react";

function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "");
  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
}

function lerpColor(start: string, end: string, t: number) {
  const a = hexToRgb(start);
  const b = hexToRgb(end);
  const r = Math.round(a.r + (b.r - a.r) * t);
  const g = Math.round(a.g + (b.g - a.g) * t);
  const bl = Math.round(a.b + (b.b - a.b) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

export function getScoreColor(score: number) {
  if (score <= 50) {
    return lerpColor("#EF4444", "#F59E0B", score / 50);
  }
  return lerpColor("#F59E0B", "#10B981", (score - 50) / 50);
}

export function getScoreLabel(score: number) {
  if (score >= 80) return "Strong fit";
  if (score >= 60) return "Good fit";
  if (score >= 40) return "Moderate fit";
  return "Needs work";
}

type ScoreGaugeProps = {
  score: number;
  size?: "default" | "compact";
};

export default function ScoreGauge({ score, size = "default" }: ScoreGaugeProps) {
  const [displayScore, setDisplayScore] = useState(0);
  const isCompact = size === "compact";
  const radius = isCompact ? 44 : 54;
  const circumference = 2 * Math.PI * radius;
  const progress = (displayScore / 100) * circumference;
  const color = getScoreColor(score);
  const label = getScoreLabel(score);

  useEffect(() => {
    const duration = 900;
    const start = performance.now();

    function frame(now: number) {
      const elapsed = now - start;
      const t = Math.min(elapsed / duration, 1);
      const eased = 1 - (1 - t) ** 3;
      setDisplayScore(Math.round(score * eased));

      if (t < 1) {
        requestAnimationFrame(frame);
      }
    }

    requestAnimationFrame(frame);
  }, [score]);

  const svgSize = isCompact ? "h-32 w-32" : "h-40 w-40";
  const scoreText = isCompact ? "text-3xl" : "text-4xl";

  return (
    <div className="flex flex-col items-center">
      <div className={`relative ${svgSize}`}>
        <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="var(--color-border)"
            strokeWidth={isCompact ? 8 : 10}
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={isCompact ? 8 : 10}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference - progress}
            className="transition-[stroke-dashoffset] duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex items-baseline">
            <span className={`font-mono ${scoreText} font-bold text-ink`}>
              {displayScore}
            </span>
            <span className="ml-0.5 font-sans text-sm text-muted">/100</span>
          </div>
        </div>
      </div>
      <p
        className="mt-2 text-sm font-semibold"
        style={{ color }}
      >
        {label}
      </p>
      {!isCompact && (
        <p className="mt-0.5 text-xs text-muted">Match score</p>
      )}
    </div>
  );
}
