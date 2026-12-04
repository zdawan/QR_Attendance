/**
 * Previewable URL cleanup actions.
 *
 * Cleanup must be transparent in a bug report: removing a tracking key is
 * usually harmless, while removing a route segment can change the behavior.
 * This module models each operation as a reversible preview instead of
 * silently mutating the tester's URL.
 */

import {
  canonicalizeUrl,
  createSafeShareUrl,
  normalizeQueryEntries,
  parseHttpUrl,
} from "./attendanceUrlNormalization";
import {
  auditQueryParameters,
  deduplicateQueryParameters,
  removeSensitiveParameters,
  removeTrackingParameters,
} from "./attendanceQueryPrivacyAudit";
import {
  auditFragmentAndPath,
  removeFragment,
  removeSensitivePathSegments,
} from "./attendanceFragmentAudit";

export const CLEANUP_ACTIONS = Object.freeze({
  normalizeProtocol: "normalize-protocol",
  removeCredentials: "remove-credentials",
  removeDefaultPort: "remove-default-port",
  normalizePath: "normalize-path",
  removeFragment: "remove-fragment",
  redactSensitiveQuery: "redact-sensitive-query",
  removeSensitiveQuery: "remove-sensitive-query",
  removeTrackingQuery: "remove-tracking-query",
  deduplicateQuery: "deduplicate-query",
  sortQuery: "sort-query",
  removeSensitivePath: "remove-sensitive-path",
  safeShare: "safe-share",
});

export const CLEANUP_RISK = Object.freeze({
  none: "none",
  low: "low",
  moderate: "moderate",
  high: "high",
});

export const CLEANUP_LIMITS = Object.freeze({
  actionCount: 20,
  historyCount: 12,
  labelLength: 100,
  reasonLength: 240,
});

const ACTION_DEFINITIONS = Object.freeze({
  [CLEANUP_ACTIONS.normalizeProtocol]: { label: "Normalize protocol", risk: CLEANUP_RISK.none, group: "syntax", description: "Use a consistent HTTP or HTTPS protocol.", behaviorChange: false },
  [CLEANUP_ACTIONS.removeCredentials]: { label: "Remove credentials", risk: CLEANUP_RISK.high, group: "privacy", description: "Remove username and password information from the URL.", behaviorChange: true },
  [CLEANUP_ACTIONS.removeDefaultPort]: { label: "Remove default port", risk: CLEANUP_RISK.none, group: "syntax", description: "Remove an explicit port when it matches the protocol default.", behaviorChange: false },
  [CLEANUP_ACTIONS.normalizePath]: { label: "Normalize path", risk: CLEANUP_RISK.low, group: "syntax", description: "Clean repeated separators and ensure the path starts with a slash.", behaviorChange: false },
  [CLEANUP_ACTIONS.removeFragment]: { label: "Remove fragment", risk: CLEANUP_RISK.moderate, group: "privacy", description: "Remove client-side hash state from the shared URL.", behaviorChange: true },
  [CLEANUP_ACTIONS.redactSensitiveQuery]: { label: "Redact sensitive values", risk: CLEANUP_RISK.moderate, group: "privacy", description: "Replace sensitive query values with a visible redaction marker.", behaviorChange: true },
  [CLEANUP_ACTIONS.removeSensitiveQuery]: { label: "Remove sensitive parameters", risk: CLEANUP_RISK.high, group: "privacy", description: "Drop query parameters that look like credentials or personal data.", behaviorChange: true },
  [CLEANUP_ACTIONS.removeTrackingQuery]: { label: "Remove tracking parameters", risk: CLEANUP_RISK.low, group: "privacy", description: "Drop common campaign and attribution parameters.", behaviorChange: false },
  [CLEANUP_ACTIONS.deduplicateQuery]: { label: "Deduplicate query", risk: CLEANUP_RISK.moderate, group: "syntax", description: "Keep one occurrence of each repeated query key.", behaviorChange: true },
  [CLEANUP_ACTIONS.sortQuery]: { label: "Sort query parameters", risk: CLEANUP_RISK.low, group: "syntax", description: "Sort query keys to make comparisons and reviews easier.", behaviorChange: false },
  [CLEANUP_ACTIONS.removeSensitivePath]: { label: "Remove sensitive path", risk: CLEANUP_RISK.high, group: "privacy", description: "Remove path segments that look like private workflows or identifiers.", behaviorChange: true },
  [CLEANUP_ACTIONS.safeShare]: { label: "Create safe share URL", risk: CLEANUP_RISK.moderate, group: "privacy", description: "Create a redacted preview without changing the original URL.", behaviorChange: true },
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function definition(action) {
  return ACTION_DEFINITIONS[action] || {
    label: action,
    risk: CLEANUP_RISK.high,
    group: "custom",
    description: "Apply a reviewed URL cleanup transformation.",
    behaviorChange: true,
  };
}

function parse(value) {
  return value instanceof URL ? new URL(value.toString()) : parseHttpUrl(value, { allowProtocolless: true });
}

function changeRecord(action, before, after, extra = {}) {
  const info = definition(action);
  return {
    action,
    label: info.label,
    description: info.description,
    risk: info.risk,
    group: info.group,
    behaviorChange: info.behaviorChange,
    before,
    after,
    changed: before !== after,
    ...extra,
  };
}

function appendQueryEntries(parsed, entries) {
  parsed.search = "";
  entries.forEach((entry) => parsed.searchParams.append(entry.key, entry.originalValue ?? entry.value));
}

function normalizeProtocol(value) {
  const parsed = parse(value);
  return parsed ? parsed.toString() : text(value).trim();
}

function removeCredentials(value) {
  const parsed = parse(value);
  if (!parsed) return text(value);
  parsed.username = "";
  parsed.password = "";
  return parsed.toString();
}

function removeDefaultPort(value) {
  const parsed = parse(value);
  if (!parsed) return text(value);
  if ((parsed.protocol === "http:" && parsed.port === "80") || (parsed.protocol === "https:" && parsed.port === "443")) parsed.port = "";
  return parsed.toString();
}

function normalizePath(value) {
  const parsed = parse(value);
  if (!parsed) return text(value);
  parsed.pathname = parsed.pathname.replace(/\\/g, "/").replace(/\/\/+/g, "/");
  if (!parsed.pathname.startsWith("/")) parsed.pathname = `/${parsed.pathname}`;
  return parsed.toString();
}

function redactSensitiveQuery(value) {
  const parsed = parse(value);
  if (!parsed) return text(value);
  const entries = normalizeQueryEntries(parsed, { redactSensitive: true });
  parsed.search = "";
  entries.forEach((entry) => parsed.searchParams.append(entry.key, entry.value));
  return parsed.toString();
}

function sortQuery(value) {
  const parsed = parse(value);
  if (!parsed) return text(value);
  const entries = normalizeQueryEntries(parsed).sort((left, right) => left.key.localeCompare(right.key) || left.occurrence - right.occurrence);
  appendQueryEntries(parsed, entries);
  return parsed.toString();
}

function applyAction(action, value) {
  switch (action) {
    case CLEANUP_ACTIONS.normalizeProtocol: return normalizeProtocol(value);
    case CLEANUP_ACTIONS.removeCredentials: return removeCredentials(value);
    case CLEANUP_ACTIONS.removeDefaultPort: return removeDefaultPort(value);
    case CLEANUP_ACTIONS.normalizePath: return normalizePath(value);
    case CLEANUP_ACTIONS.removeFragment: return removeFragment(value);
    case CLEANUP_ACTIONS.redactSensitiveQuery: return redactSensitiveQuery(value);
    case CLEANUP_ACTIONS.removeSensitiveQuery: return removeSensitiveParameters(value);
    case CLEANUP_ACTIONS.removeTrackingQuery: return removeTrackingParameters(value);
    case CLEANUP_ACTIONS.deduplicateQuery: return deduplicateQueryParameters(value);
    case CLEANUP_ACTIONS.sortQuery: return sortQuery(value);
    case CLEANUP_ACTIONS.removeSensitivePath: return removeSensitivePathSegments(value);
    case CLEANUP_ACTIONS.safeShare: return createSafeShareUrl(value, { redactQuery: true, removeHash: true });
    default: return text(value);
  }
}

export function getCleanupAction(action) {
  return { action, ...definition(action) };
}

export function getCleanupActions() {
  return Object.keys(ACTION_DEFINITIONS).map(getCleanupAction);
}

export function getCleanupActionsByGroup(group) {
  return getCleanupActions().filter((action) => action.group === group);
}

export function isCleanupActionSafe(action) {
  const info = definition(action);
  return info.risk === CLEANUP_RISK.none || info.risk === CLEANUP_RISK.low;
}

export function cleanupUrl(value, action) {
  const before = text(value);
  const after = applyAction(action, before);
  return changeRecord(action, before, after);
}

export function previewCleanup(value, action) {
  const result = cleanupUrl(value, action);
  const beforeAudit = auditQueryParameters(result.before);
  const afterAudit = auditQueryParameters(result.after);
  const beforePath = auditFragmentAndPath(result.before);
  const afterPath = auditFragmentAndPath(result.after);
  return {
    ...result,
    beforeAudit,
    afterAudit,
    beforePath,
    afterPath,
    queryFindingDelta: afterAudit.summary.findingCount - beforeAudit.summary.findingCount,
    sensitiveDelta: afterAudit.summary.sensitiveCount - beforeAudit.summary.sensitiveCount,
    pathFindingDelta: afterPath.summary.pathFindingCount - beforePath.summary.pathFindingCount,
    removesFragment: Boolean(beforePath.fragment.present && !afterPath.fragment.present),
    removesCredentials: Boolean(beforeAudit.summary.hasCritical && !afterAudit.summary.hasCritical),
    recommendation: result.changed ? `Apply “${result.label}” after reviewing the preview.` : "No change is needed for this URL.",
  };
}

export function previewCleanupPlan(value, actions = []) {
  const selected = [...new Set(actions)].slice(0, CLEANUP_LIMITS.actionCount);
  let current = text(value);
  const steps = selected.map((action, index) => {
    const preview = previewCleanup(current, action);
    current = preview.after;
    return { ...preview, step: index + 1, cumulativeUrl: current };
  });
  return {
    input: text(value),
    output: current,
    changed: current !== text(value),
    steps,
    changedSteps: steps.filter((step) => step.changed),
    risk: getPlanRisk(steps),
    behaviorChanges: steps.filter((step) => step.behaviorChange),
  };
}

function getPlanRisk(steps) {
  return steps.reduce((highest, step) => {
    const ranks = { none: 0, low: 1, moderate: 2, high: 3 };
    return ranks[step.risk] > ranks[highest] ? step.risk : highest;
  }, CLEANUP_RISK.none);
}

export function suggestCleanupActions(value) {
  const suggestions = [];
  const parsed = parse(value);
  if (!parsed) return suggestions;
  const query = auditQueryParameters(parsed);
  const path = auditFragmentAndPath(parsed);
  if (parsed.username || parsed.password) suggestions.push(CLEANUP_ACTIONS.removeCredentials);
  if ((parsed.protocol === "http:" && parsed.port === "80") || (parsed.protocol === "https:" && parsed.port === "443")) suggestions.push(CLEANUP_ACTIONS.removeDefaultPort);
  if (path.fragment.present) suggestions.push(CLEANUP_ACTIONS.removeFragment);
  if (query.summary.hasCritical) suggestions.push(CLEANUP_ACTIONS.redactSensitiveQuery);
  if (query.findings.some((finding) => finding.type === "tracking")) suggestions.push(CLEANUP_ACTIONS.removeTrackingQuery);
  if (query.findings.some((finding) => finding.type === "duplicate")) suggestions.push(CLEANUP_ACTIONS.deduplicateQuery);
  if (path.path.hasPrivateRoute || path.path.hasIdentifier) suggestions.push(CLEANUP_ACTIONS.removeSensitivePath);
  return [...new Set(suggestions)];
}

export function createCleanupPreview(value) {
  const actions = suggestCleanupActions(value);
  const plan = previewCleanupPlan(value, actions);
  return {
    ...plan,
    suggestions: actions.map(getCleanupAction),
    safeShare: createSafeShareUrl(value, { redactQuery: true, removeHash: true }),
    original: text(value),
    finalPreview: plan.output,
  };
}

export function createCleanupDiff(before, after) {
  const left = text(before);
  const right = text(after);
  let prefix = 0;
  while (prefix < left.length && prefix < right.length && left[prefix] === right[prefix]) prefix += 1;
  let suffix = 0;
  while (suffix < left.length - prefix && suffix < right.length - prefix && left[left.length - suffix - 1] === right[right.length - suffix - 1]) suffix += 1;
  return {
    before: left,
    after: right,
    changed: left !== right,
    prefix: left.slice(0, prefix),
    removed: left.slice(prefix, left.length - suffix || undefined),
    added: right.slice(prefix, right.length - suffix || undefined),
    suffix: suffix ? left.slice(left.length - suffix) : "",
  };
}

export function createCleanupExport(value, actions = []) {
  const plan = previewCleanupPlan(value, actions);
  return {
    exportedAt: new Date().toISOString(),
    originalUrl: createSafeShareUrl(value, { redactQuery: true, removeHash: false }),
    cleanedUrl: createSafeShareUrl(plan.output, { redactQuery: true, removeHash: false }),
    risk: plan.risk,
    steps: plan.steps.map(({ step, action, label, changed, risk, behaviorChange }) => ({ step, action, label, changed, risk, behaviorChange })),
  };
}

export function getCleanupNotice(value) {
  const preview = createCleanupPreview(value);
  if (!preview.suggestions.length) return "This URL does not need a suggested cleanup.";
  if (preview.risk === CLEANUP_RISK.high) return "Review the cleanup preview carefully because it may change route behavior.";
  return `${preview.changedSteps.length} cleanup action${preview.changedSteps.length === 1 ? "" : "s"} available for review.`;
}

export function getCleanupActionState(value) {
  const preview = createCleanupPreview(value);
  return {
    hasSuggestions: preview.suggestions.length > 0,
    canApply: preview.changed,
    requiresConfirmation: preview.risk === CLEANUP_RISK.high || preview.behaviorChanges.length > 0,
    original: preview.original,
    preview: preview.finalPreview,
    safeShare: preview.safeShare,
  };
}

export function restoreCleanupStep(plan, stepNumber) {
  if (!plan || !Array.isArray(plan.steps)) return "";
  if (stepNumber <= 0) return plan.input;
  return plan.steps[Math.min(stepNumber, plan.steps.length) - 1]?.cumulativeUrl || plan.input;
}

export function invertCleanupAction(action) {
  return {
    [CLEANUP_ACTIONS.removeFragment]: "restore-fragment",
    [CLEANUP_ACTIONS.removeCredentials]: "restore-credentials",
    [CLEANUP_ACTIONS.removeSensitiveQuery]: "restore-query",
    [CLEANUP_ACTIONS.removeTrackingQuery]: "restore-query",
    [CLEANUP_ACTIONS.removeSensitivePath]: "restore-path",
  }[action] || "restore-original";
}

export function describeCleanupChange(preview) {
  if (!preview?.changed) return "The URL remains unchanged.";
  const changes = [];
  if (preview.removesFragment) changes.push("removed the fragment");
  if (preview.removesCredentials) changes.push("removed credential-like values");
  if (preview.sensitiveDelta < 0) changes.push("reduced sensitive query findings");
  if (preview.pathFindingDelta < 0) changes.push("reduced path findings");
  return changes.length ? `This cleanup ${changes.join(", ")}.` : `This cleanup applies ${preview.label.toLowerCase()}.`;
}

const urlCleanupPreview = {
  CLEANUP_ACTIONS,
  CLEANUP_LIMITS,
  CLEANUP_RISK,
  cleanupUrl,
  createCleanupDiff,
  createCleanupExport,
  createCleanupPreview,
  describeCleanupChange,
  getCleanupActionState,
  getCleanupActions,
  getCleanupNotice,
  previewCleanup,
  previewCleanupPlan,
  restoreCleanupStep,
  suggestCleanupActions,
};

export default urlCleanupPreview;
