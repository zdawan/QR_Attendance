/**
 * Student attendance analytics derived from the virtual attendance records.
 *
 * This module contains no UI concerns, so the same calculations can be used
 * by the student dashboard, history page, and a future faculty report.
 */

const PRESENT_STATUSES = new Set(["present", "late"]);

const toDate = (value) => {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const percentage = (value, total) => (total > 0 ? Math.round((value / total) * 100) : 0);

const getDayKey = (value) => {
  const date = toDate(value);
  return date ? date.toISOString().slice(0, 10) : "unknown";
};

const sortNewestFirst = (records) => [...records].sort((a, b) => {
  const first = toDate(a.date)?.getTime() || 0;
  const second = toDate(b.date)?.getTime() || 0;
  return second - first;
});

const buildClassBreakdown = (records) => {
  const byClass = new Map();

  records.forEach((record) => {
    const key = record.classId || record.className || "unknown";
    const current = byClass.get(key) || {
      id: key,
      name: record.className || "Unknown class",
      code: record.classCode || "N/A",
      total: 0,
      attended: 0,
      late: 0,
      absent: 0,
      lastMarked: null,
    };

    current.total += 1;
    if (PRESENT_STATUSES.has(record.status)) current.attended += 1;
    if (record.status === "late") current.late += 1;
    if (record.status === "absent") current.absent += 1;
    if (!current.lastMarked || (toDate(record.date)?.getTime() || 0) > (toDate(current.lastMarked)?.getTime() || 0)) {
      current.lastMarked = record.date;
    }
    current.rate = percentage(current.attended, current.total);
    byClass.set(key, current);
  });

  return [...byClass.values()].sort((a, b) => a.rate - b.rate || a.name.localeCompare(b.name));
};

const buildDailyTrend = (records) => {
  const byDay = new Map();
  records.forEach((record) => {
    const key = getDayKey(record.date);
    if (key === "unknown") return;
    const current = byDay.get(key) || { date: key, total: 0, attended: 0, absent: 0 };
    current.total += 1;
    if (PRESENT_STATUSES.has(record.status)) current.attended += 1;
    if (record.status === "absent") current.absent += 1;
    current.rate = percentage(current.attended, current.total);
    byDay.set(key, current);
  });
  return [...byDay.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
};

const getStreak = (records) => {
  const days = [...new Set(sortNewestFirst(records)
    .filter((record) => PRESENT_STATUSES.has(record.status))
    .map((record) => getDayKey(record.date))
    .filter((day) => day !== "unknown"))];
  if (!days.length) return 0;

  let streak = 1;
  for (let index = 1; index < days.length; index += 1) {
    const previous = new Date(`${days[index - 1]}T00:00:00Z`);
    const current = new Date(`${days[index]}T00:00:00Z`);
    const difference = Math.round((previous - current) / 86400000);
    if (difference !== 1) break;
    streak += 1;
  }
  return streak;
};

const buildRecommendations = ({ overallRate, classBreakdown, lateCount }) => {
  const recommendations = [];
  const weakestClass = classBreakdown[0];

  if (overallRate < 75) {
    recommendations.push({ tone: "warning", title: "Attendance needs attention", detail: "Aim for the next available class and review missed sessions early." });
  } else if (overallRate >= 90) {
    recommendations.push({ tone: "success", title: "Excellent consistency", detail: "Keep the same routine to protect your attendance target." });
  } else {
    recommendations.push({ tone: "info", title: "You are on track", detail: "A few more present sessions will strengthen your overall rate." });
  }

  if (weakestClass && weakestClass.rate < 75) {
    recommendations.push({ tone: "warning", title: `Review ${weakestClass.name}`, detail: `${weakestClass.rate}% attendance across ${weakestClass.total} recorded sessions.` });
  }
  if (lateCount > 0) {
    recommendations.push({ tone: "info", title: "Plan arrival time", detail: `${lateCount} late scan${lateCount === 1 ? "" : "s"} recorded in your history.` });
  }
  return recommendations.slice(0, 3);
};

export const createAttendanceInsights = (history = []) => {
  const records = Array.isArray(history) ? history.filter(Boolean) : [];
  const attended = records.filter((record) => PRESENT_STATUSES.has(record.status)).length;
  const late = records.filter((record) => record.status === "late").length;
  const absent = records.filter((record) => record.status === "absent").length;
  const classBreakdown = buildClassBreakdown(records);
  const overallRate = percentage(attended, records.length);
  const insights = {
    totalSessions: records.length,
    attendedSessions: attended,
    absentSessions: absent,
    lateSessions: late,
    overallRate,
    streak: getStreak(records),
    classBreakdown,
    dailyTrend: buildDailyTrend(records),
    recommendations: [],
    lastUpdated: records.length ? records[0].date : null,
  };
  insights.recommendations = buildRecommendations(insights);
  return insights;
};

export const getAttendanceRateTone = (rate) => {
  if (rate >= 85) return "success";
  if (rate >= 75) return "info";
  return "warning";
};

export const getAttendanceSummary = (insights) => ({
  label: insights?.overallRate >= 85 ? "Strong attendance" : insights?.overallRate >= 75 ? "Attendance on track" : "Needs attention",
  rate: clamp(Number(insights?.overallRate) || 0, 0, 100),
  sessions: Number(insights?.totalSessions) || 0,
});
