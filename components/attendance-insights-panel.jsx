"use client";

import { BarChart3, CheckCircle2, Clock3, Target, TrendingDown, TrendingUp } from "lucide-react";
import { getAttendanceRateTone } from "@/lib/attendance-insights";

const toneStyles = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  info: "border-blue-200 bg-blue-50 text-blue-800",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
};

function Metric({ label, value, detail, icon: Icon, tone = "info" }) {
  return (
    <div className={`rounded-xl border p-3 ${toneStyles[tone]}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide opacity-75">{label}</span>
        <Icon className="h-4 w-4 opacity-80" aria-hidden="true" />
      </div>
      <p className="mt-2 text-2xl font-bold">{value}</p>
      <p className="mt-1 text-[11px] opacity-75">{detail}</p>
    </div>
  );
}

export function AttendanceInsightsPanel({ insights }) {
  if (!insights) return null;
  const tone = getAttendanceRateTone(insights.overallRate);
  const weakestClass = insights.classBreakdown?.[0];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="attendance-insights-title">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="attendance-insights-title" className="text-lg font-semibold text-slate-900">Attendance insights</h2>
          <p className="text-sm text-slate-500">A quick view of your recorded QR attendance activity.</p>
        </div>
        <span className={`w-fit rounded-full border px-3 py-1 text-xs font-semibold ${toneStyles[tone]}`}>
          {insights.overallRate}% overall
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Present" value={insights.attendedSessions} detail={`${insights.totalSessions} total sessions`} icon={CheckCircle2} tone="success" />
        <Metric label="Late scans" value={insights.lateSessions} detail="Keep arrival consistent" icon={Clock3} tone="info" />
        <Metric label="Current streak" value={insights.streak} detail="Consecutive attendance days" icon={Target} tone="success" />
        <Metric label="Missed" value={insights.absentSessions} detail="Sessions marked absent" icon={BarChart3} tone="warning" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.3fr]">
        <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            {weakestClass && weakestClass.rate < 75 ? <TrendingDown className="h-4 w-4 text-amber-600" /> : <TrendingUp className="h-4 w-4 text-emerald-600" />}
            Class focus
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {weakestClass ? `${weakestClass.name} is currently at ${weakestClass.rate}%.` : "Attendance details will appear after your first scan."}
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
            <div className={`h-full rounded-full ${weakestClass && weakestClass.rate < 75 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${weakestClass?.rate || 0}%` }} />
          </div>
        </div>
        <div className="space-y-2">
          {(insights.recommendations || []).map((recommendation) => (
            <div key={recommendation.title} className={`rounded-xl border p-3 ${toneStyles[recommendation.tone]}`}>
              <p className="text-sm font-semibold">{recommendation.title}</p>
              <p className="mt-1 text-xs opacity-80">{recommendation.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default AttendanceInsightsPanel;
