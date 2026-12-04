/**
 * Query-parameter privacy auditing for URL bug reports.
 *
 * Query strings often contain more than harmless filters. This module gives
 * the tester flow a consistent, explainable privacy model that can be shown
 * in the UI without exposing the original values in logs or exports.
 */

import {
  REDACTED_VALUE,
} from "./attendanceUrlNormalization";

import {
  createSafeShareUrl,
  normalizeQueryEntries,
  parseHttpUrl,
} from "./attendanceUrlNormalization";

export const QUERY_PRIVACY_LEVELS = Object.freeze({
  public: "public",
  low: "low",
  moderate: "moderate",
  high: "high",
  critical: "critical",
});

export const QUERY_FINDING_TYPES = Object.freeze({
  credential: "credential",
  personal: "personal",
  tracking: "tracking",
  navigation: "navigation",
  payment: "payment",
  diagnostic: "diagnostic",
  encoded: "encoded",
  duplicate: "duplicate",
  oversized: "oversized",
  unknown: "unknown",
});

export const QUERY_LIMITS = Object.freeze({
  parameterCount: 100,
  keyLength: 256,
  valueLength: 2048,
  totalLength: 4096,
  previewValueLength: 80,
  reportValueLength: 160,
});

const RULES = Object.freeze([
  { pattern: /^(?:password|passwd|passcode|pin)$/i, type: QUERY_FINDING_TYPES.credential, level: QUERY_PRIVACY_LEVELS.critical, label: "Password or PIN", detail: "This parameter may contain a password, PIN, or passcode." },
  { pattern: /^(?:token|access_token|refresh_token|id_token|jwt)$/i, type: QUERY_FINDING_TYPES.credential, level: QUERY_PRIVACY_LEVELS.critical, label: "Authentication token", detail: "This parameter can grant access to an account or session." },
  { pattern: /^(?:api_key|apikey|api-key|client_secret|clientsecret|secret)$/i, type: QUERY_FINDING_TYPES.credential, level: QUERY_PRIVACY_LEVELS.critical, label: "Secret credential", detail: "This parameter resembles a secret or API credential." },
  { pattern: /^(?:auth|authorization|signature|sig|hmac|assertion)$/i, type: QUERY_FINDING_TYPES.credential, level: QUERY_PRIVACY_LEVELS.high, label: "Authorization value", detail: "This parameter may be used to authorize a request." },
  { pattern: /(?:session|sess_id|session_id|sid|csrf|xsrf)/i, type: QUERY_FINDING_TYPES.credential, level: QUERY_PRIVACY_LEVELS.high, label: "Session value", detail: "This parameter may identify a logged-in browser session." },
  { pattern: /^(?:email|e-mail|mail|user_email)$/i, type: QUERY_FINDING_TYPES.personal, level: QUERY_PRIVACY_LEVELS.high, label: "Email address", detail: "This parameter may identify a person by email address." },
  { pattern: /(?:phone|mobile|tel|telephone)/i, type: QUERY_FINDING_TYPES.personal, level: QUERY_PRIVACY_LEVELS.high, label: "Phone number", detail: "This parameter may contain a personal telephone number." },
  { pattern: /(?:name|first_name|last_name|fullname|display_name)/i, type: QUERY_FINDING_TYPES.personal, level: QUERY_PRIVACY_LEVELS.moderate, label: "Personal name", detail: "This parameter may contain a person’s name." },
  { pattern: /(?:address|street|city|zip|postal|country)/i, type: QUERY_FINDING_TYPES.personal, level: QUERY_PRIVACY_LEVELS.moderate, label: "Location detail", detail: "This parameter may contain a physical location." },
  { pattern: /(?:dob|birth|age|gender)/i, type: QUERY_FINDING_TYPES.personal, level: QUERY_PRIVACY_LEVELS.high, label: "Personal profile data", detail: "This parameter may contain sensitive profile information." },
  { pattern: /(?:card|credit|debit|cvv|cvc|iban|routing|account_number)/i, type: QUERY_FINDING_TYPES.payment, level: QUERY_PRIVACY_LEVELS.critical, label: "Payment information", detail: "This parameter may contain payment or banking information." },
  { pattern: /(?:utm_|gclid|fbclid|msclkid|dclid|yclid|mc_cid|mc_eid)/i, type: QUERY_FINDING_TYPES.tracking, level: QUERY_PRIVACY_LEVELS.low, label: "Marketing tracker", detail: "This parameter is commonly used for campaign attribution." },
  { pattern: /(?:ref|referrer|affiliate|campaign|source|medium|term|content)/i, type: QUERY_FINDING_TYPES.tracking, level: QUERY_PRIVACY_LEVELS.low, label: "Referral metadata", detail: "This parameter may identify a campaign, referral, or acquisition source." },
  { pattern: /(?:redirect|redirect_uri|return|return_to|next|continue|callback|url|target|destination)/i, type: QUERY_FINDING_TYPES.navigation, level: QUERY_PRIVACY_LEVELS.moderate, label: "Navigation target", detail: "This parameter can influence where the browser navigates next." },
  { pattern: /(?:debug|trace|verbose|log|preview|experiment|feature_flag|feature)/i, type: QUERY_FINDING_TYPES.diagnostic, level: QUERY_PRIVACY_LEVELS.low, label: "Diagnostic control", detail: "This parameter may change diagnostic or experimental behavior." },
  { pattern: /(?:code|otp|one_time|verification|verify)/i, type: QUERY_FINDING_TYPES.credential, level: QUERY_PRIVACY_LEVELS.high, label: "Verification value", detail: "This parameter may be a temporary verification code." },
]);

const LEVEL_WEIGHT = Object.freeze({
  [QUERY_PRIVACY_LEVELS.public]: 0,
  [QUERY_PRIVACY_LEVELS.low]: 1,
  [QUERY_PRIVACY_LEVELS.moderate]: 2,
  [QUERY_PRIVACY_LEVELS.high]: 3,
  [QUERY_PRIVACY_LEVELS.critical]: 4,
});

const LEVEL_LABELS = Object.freeze({
  [QUERY_PRIVACY_LEVELS.public]: "Public",
  [QUERY_PRIVACY_LEVELS.low]: "Low sensitivity",
  [QUERY_PRIVACY_LEVELS.moderate]: "Review recommended",
  [QUERY_PRIVACY_LEVELS.high]: "Sensitive",
  [QUERY_PRIVACY_LEVELS.critical]: "Do not share",
});

const VALUE_PATTERNS = Object.freeze([
  { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, type: QUERY_FINDING_TYPES.personal, level: QUERY_PRIVACY_LEVELS.high, label: "Email-shaped value" },
  { pattern: /^\+?[\d ()-]{7,20}$/, type: QUERY_FINDING_TYPES.personal, level: QUERY_PRIVACY_LEVELS.high, label: "Phone-shaped value" },
  { pattern: /^eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+$/, type: QUERY_FINDING_TYPES.credential, level: QUERY_PRIVACY_LEVELS.critical, label: "JWT-shaped value" },
  { pattern: /^[a-f0-9]{32,}$/i, type: QUERY_FINDING_TYPES.credential, level: QUERY_PRIVACY_LEVELS.high, label: "Hash or token-shaped value" },
  { pattern: /^(?:https?:\/\/|\/\/)/i, type: QUERY_FINDING_TYPES.navigation, level: QUERY_PRIVACY_LEVELS.moderate, label: "URL-shaped value" },
  { pattern: /%[0-9a-f]{2}/i, type: QUERY_FINDING_TYPES.encoded, level: QUERY_PRIVACY_LEVELS.low, label: "Encoded value" },
]);

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function levelAtLeast(level, minimum) {
  return LEVEL_WEIGHT[level] >= LEVEL_WEIGHT[minimum];
}

function maxLevel(levels) {
  return levels.reduce(
    (highest, level) => (LEVEL_WEIGHT[level] > LEVEL_WEIGHT[highest] ? level : highest),
    QUERY_PRIVACY_LEVELS.public,
  );
}

function ruleForKey(key) {
  return RULES.find((rule) => rule.pattern.test(text(key))) || null;
}

function rulesForKey(key) {
  return RULES.filter((rule) => rule.pattern.test(text(key)));
}

function valueRules(value) {
  return VALUE_PATTERNS.filter((rule) => rule.pattern.test(text(value)));
}

function shortValue(value, limit = QUERY_LIMITS.previewValueLength) {
  const valueText = text(value);
  if (valueText.length <= limit) return valueText;
  return `${valueText.slice(0, Math.max(0, limit - 1))}…`;
}

function redactValue(value, level) {
  const valueText = text(value);
  if (!valueText) return "";
  if (levelAtLeast(level, QUERY_PRIVACY_LEVELS.high)) return REDACTED_VALUE;
  if (valueText.length <= QUERY_LIMITS.reportValueLength) return valueText;
  return `${valueText.slice(0, QUERY_LIMITS.reportValueLength - 1)}…`;
}

function createFindingBase(entry, index) {
  const keyRules = rulesForKey(entry.key);
  const matchingValueRules = valueRules(entry.originalValue ?? entry.value);
  const levels = [...keyRules, ...matchingValueRules].map((rule) => rule.level);
  const level = maxLevel(levels);
  const primaryRule = keyRules[0] || matchingValueRules[0];
  return {
    id: `query-${index}-${entry.key}`,
    index,
    key: entry.key,
    occurrence: entry.occurrence,
    level,
    type: primaryRule?.type || QUERY_FINDING_TYPES.unknown,
    label: primaryRule?.label || "Unclassified parameter",
    detail: primaryRule?.detail || "Review this parameter before sharing the URL.",
    keyMatched: keyRules.length > 0,
    valueMatched: matchingValueRules.length > 0,
    matchedRules: [...keyRules, ...matchingValueRules].map((rule) => rule.label),
    originalLength: text(entry.originalValue ?? entry.value).length,
    preview: shortValue(entry.originalValue ?? entry.value),
    redactedValue: redactValue(entry.originalValue ?? entry.value, level),
    isSensitive: levelAtLeast(level, QUERY_PRIVACY_LEVELS.moderate),
    shouldRedact: levelAtLeast(level, QUERY_PRIVACY_LEVELS.high),
  };
}

function createDuplicateFindings(entries) {
  const grouped = entries.reduce((groups, entry, index) => {
    const key = text(entry.key).toLowerCase();
    groups[key] ||= [];
    groups[key].push({ entry, index });
    return groups;
  }, {});
  return Object.entries(grouped)
    .filter(([, values]) => values.length > 1)
    .flatMap(([key, values]) => values.map(({ entry, index }) => ({
      id: `duplicate-${index}-${key}`,
      index,
      key: entry.key,
      type: QUERY_FINDING_TYPES.duplicate,
      level: QUERY_PRIVACY_LEVELS.low,
      label: "Repeated parameter",
      detail: "This key appears more than once and may change how the server interprets the request.",
      occurrence: entry.occurrence,
      isSensitive: false,
      shouldRedact: false,
      preview: shortValue(entry.originalValue ?? entry.value),
      redactedValue: shortValue(entry.originalValue ?? entry.value),
    })));
}

function createSizeFindings(entries, queryLength) {
  const findings = [];
  if (queryLength > QUERY_LIMITS.totalLength) {
    findings.push({
      id: "query-total-size",
      index: -1,
      key: "",
      type: QUERY_FINDING_TYPES.oversized,
      level: QUERY_PRIVACY_LEVELS.moderate,
      label: "Large query string",
      detail: "The query string is unusually large and should be reduced before sharing.",
      occurrence: 0,
      isSensitive: true,
      shouldRedact: false,
      preview: `${queryLength} characters`,
      redactedValue: "[large query]",
    });
  }
  entries.forEach((entry, index) => {
    const length = text(entry.originalValue ?? entry.value).length;
    if (length > QUERY_LIMITS.valueLength) {
      findings.push({
        id: `query-value-size-${index}`,
        index,
        key: entry.key,
        type: QUERY_FINDING_TYPES.oversized,
        level: QUERY_PRIVACY_LEVELS.moderate,
        label: "Large parameter value",
        detail: "This value is longer than the supported privacy preview limit.",
        occurrence: entry.occurrence,
        isSensitive: true,
        shouldRedact: true,
        preview: `${length} characters`,
        redactedValue: REDACTED_VALUE,
      });
    }
  });
  return findings;
}

function createRecommendation(id, label, detail, action, priority = "normal") {
  return { id, label, detail, action, priority };
}

function buildRecommendations(findings, entries, parsed) {
  const recommendations = [];
  const critical = findings.some((finding) => finding.level === QUERY_PRIVACY_LEVELS.critical);
  const high = findings.some((finding) => finding.level === QUERY_PRIVACY_LEVELS.high);
  const tracking = findings.some((finding) => finding.type === QUERY_FINDING_TYPES.tracking);
  const navigation = findings.some((finding) => finding.type === QUERY_FINDING_TYPES.navigation);
  const duplicates = findings.some((finding) => finding.type === QUERY_FINDING_TYPES.duplicate);
  if (critical) recommendations.push(createRecommendation("redact-credentials", "Redact credentials", "Remove or redact credentials before copying this URL into a report.", "redact", "urgent"));
  else if (high) recommendations.push(createRecommendation("review-sensitive", "Review sensitive values", "Review the highlighted values before sharing this URL with another person.", "review", "high"));
  if (tracking) recommendations.push(createRecommendation("remove-trackers", "Remove tracking metadata", "Campaign identifiers are usually unnecessary for reproducing a UI issue.", "remove-tracking", "normal"));
  if (navigation) recommendations.push(createRecommendation("verify-navigation", "Verify navigation targets", "Redirect and callback values can send a reviewer to another destination.", "review-navigation", "high"));
  if (duplicates) recommendations.push(createRecommendation("dedupe-parameters", "Review repeated keys", "Repeated keys can have framework-specific behavior and should be intentional.", "deduplicate", "normal"));
  if (entries.length > 20) recommendations.push(createRecommendation("reduce-parameters", "Reduce query parameters", "Keep only parameters required to reproduce the reported behavior.", "reduce", "normal"));
  if (parsed?.hash) recommendations.push(createRecommendation("review-fragment", "Review the fragment", "Fragments can contain client-side state even though they are not sent to the server.", "review-fragment", "normal"));
  if (!recommendations.length) recommendations.push(createRecommendation("keep-clean", "Query looks clean", "No common sensitive query patterns were found.", "none", "low"));
  return recommendations;
}

function createCounts(findings) {
  return findings.reduce((counts, finding) => {
    counts[finding.level] = (counts[finding.level] || 0) + 1;
    counts[finding.type] = (counts[finding.type] || 0) + 1;
    return counts;
  }, {});
}

function getOverallLevel(findings) {
  return maxLevel(findings.map((finding) => finding.level));
}

export function classifyQueryKey(key) {
  const rules = rulesForKey(key);
  return {
    key: text(key),
    matched: rules.length > 0,
    type: rules[0]?.type || QUERY_FINDING_TYPES.unknown,
    level: maxLevel(rules.map((rule) => rule.level)),
    labels: rules.map((rule) => rule.label),
    details: rules.map((rule) => rule.detail),
  };
}

export function classifyQueryValue(value) {
  const rules = valueRules(value);
  return {
    length: text(value).length,
    matched: rules.length > 0,
    type: rules[0]?.type || QUERY_FINDING_TYPES.unknown,
    level: maxLevel(rules.map((rule) => rule.level)),
    labels: rules.map((rule) => rule.label),
  };
}

export function auditQueryParameters(value, options = {}) {
  const parsed = value instanceof URL ? value : parseHttpUrl(value, { allowProtocolless: true });
  const entries = parsed ? normalizeQueryEntries(parsed) : [];
  const queryLength = parsed?.search?.length || 0;
  const findings = entries.map(createFindingBase);
  const duplicateFindings = createDuplicateFindings(entries);
  const sizeFindings = createSizeFindings(entries, queryLength);
  const allFindings = [...findings, ...duplicateFindings, ...sizeFindings];
  const overallLevel = getOverallLevel(allFindings);
  const safeUrl = parsed ? createSafeShareUrl(parsed, { redactQuery: true, removeHash: false }) : text(value);
  const cleanUrl = parsed ? createSafeShareUrl(parsed, { redactQuery: false, removeHash: false }) : text(value);
  const sensitiveKeys = findings.filter((finding) => finding.isSensitive).map((finding) => finding.key);
  return {
    valid: Boolean(parsed),
    input: text(value),
    query: parsed?.search || "",
    entries,
    findings: allFindings,
    sensitiveKeys: [...new Set(sensitiveKeys)],
    overallLevel,
    overallLabel: LEVEL_LABELS[overallLevel],
    counts: createCounts(allFindings),
    safeUrl,
    cleanUrl,
    recommendations: buildRecommendations(allFindings, entries, parsed),
    summary: {
      parameterCount: entries.length,
      findingCount: allFindings.length,
      sensitiveCount: findings.filter((finding) => finding.isSensitive).length,
      redactedCount: findings.filter((finding) => finding.shouldRedact).length,
      queryLength,
      hasCritical: overallLevel === QUERY_PRIVACY_LEVELS.critical,
      hasSensitive: levelAtLeast(overallLevel, QUERY_PRIVACY_LEVELS.moderate),
    },
    options,
  };
}

export function getPrivacyLevelLabel(level) {
  return LEVEL_LABELS[level] || LEVEL_LABELS[QUERY_PRIVACY_LEVELS.public];
}

export function getPrivacyLevelWeight(level) {
  return LEVEL_WEIGHT[level] ?? 0;
}

export function hasSensitiveQuery(value, minimum = QUERY_PRIVACY_LEVELS.moderate) {
  return levelAtLeast(auditQueryParameters(value).overallLevel, minimum);
}

export function redactQueryParameters(value) {
  return auditQueryParameters(value).safeUrl;
}

export function removeTrackingParameters(value) {
  const parsed = value instanceof URL ? new URL(value.toString()) : parseHttpUrl(value, { allowProtocolless: true });
  if (!parsed) return text(value);
  const entries = normalizeQueryEntries(parsed).filter((entry) => ruleForKey(entry.key)?.type !== QUERY_FINDING_TYPES.tracking);
  parsed.search = "";
  entries.forEach((entry) => parsed.searchParams.append(entry.key, entry.originalValue ?? entry.value));
  return parsed.toString();
}

export function removeSensitiveParameters(value, minimum = QUERY_PRIVACY_LEVELS.high) {
  const parsed = value instanceof URL ? new URL(value.toString()) : parseHttpUrl(value, { allowProtocolless: true });
  if (!parsed) return text(value);
  const entries = normalizeQueryEntries(parsed).filter((entry) => {
    const audit = classifyQueryKey(entry.key);
    return !levelAtLeast(audit.level, minimum);
  });
  parsed.search = "";
  entries.forEach((entry) => parsed.searchParams.append(entry.key, entry.originalValue ?? entry.value));
  return parsed.toString();
}

export function deduplicateQueryParameters(value, strategy = "first") {
  const parsed = value instanceof URL ? new URL(value.toString()) : parseHttpUrl(value, { allowProtocolless: true });
  if (!parsed) return text(value);
  const entries = normalizeQueryEntries(parsed);
  const grouped = entries.reduce((map, entry) => {
    map[entry.key] ||= [];
    map[entry.key].push(entry);
    return map;
  }, {});
  parsed.search = "";
  Object.values(grouped).forEach((group) => {
    const selected = strategy === "last" ? group[group.length - 1] : group[0];
    parsed.searchParams.append(selected.key, selected.originalValue ?? selected.value);
  });
  return parsed.toString();
}

export function createPrivacyPreview(value) {
  const audit = auditQueryParameters(value);
  return {
    level: audit.overallLevel,
    label: audit.overallLabel,
    safeUrl: audit.safeUrl,
    parameterCount: audit.summary.parameterCount,
    sensitiveCount: audit.summary.sensitiveCount,
    rows: audit.findings.map((finding) => ({
      id: finding.id,
      key: finding.key,
      value: finding.shouldRedact ? REDACTED_VALUE : finding.preview,
      level: finding.level,
      label: finding.label,
      detail: finding.detail,
      shouldRedact: finding.shouldRedact,
    })),
    recommendations: audit.recommendations,
  };
}

export function createPrivacyExport(value) {
  const audit = auditQueryParameters(value);
  return {
    exportedAt: new Date().toISOString(),
    url: audit.safeUrl,
    privacyLevel: audit.overallLevel,
    summary: audit.summary,
    parameters: audit.findings.map((finding) => ({
      key: finding.key,
      value: finding.redactedValue,
      type: finding.type,
      level: finding.level,
      label: finding.label,
    })),
    recommendations: audit.recommendations,
  };
}

export function explainQueryParameter(key, value = "") {
  const keyAudit = classifyQueryKey(key);
  const valueAudit = classifyQueryValue(value);
  const level = maxLevel([keyAudit.level, valueAudit.level]);
  return {
    key: text(key),
    value: redactValue(value, level),
    level,
    label: keyAudit.labels[0] || valueAudit.labels[0] || "Unclassified parameter",
    explanation: keyAudit.details[0] || "No common sensitive pattern was detected.",
    keyAudit,
    valueAudit,
  };
}

export function getQueryPrivacyRules() {
  return RULES.map((rule) => ({
    type: rule.type,
    level: rule.level,
    label: rule.label,
    detail: rule.detail,
    pattern: rule.pattern.source,
  }));
}

export function getFindingColor(level) {
  return {
    [QUERY_PRIVACY_LEVELS.public]: "slate",
    [QUERY_PRIVACY_LEVELS.low]: "blue",
    [QUERY_PRIVACY_LEVELS.moderate]: "amber",
    [QUERY_PRIVACY_LEVELS.high]: "orange",
    [QUERY_PRIVACY_LEVELS.critical]: "red",
  }[level] || "slate";
}

export function getFindingIcon(level) {
  return {
    [QUERY_PRIVACY_LEVELS.public]: "circle-check",
    [QUERY_PRIVACY_LEVELS.low]: "info",
    [QUERY_PRIVACY_LEVELS.moderate]: "triangle-alert",
    [QUERY_PRIVACY_LEVELS.high]: "shield-alert",
    [QUERY_PRIVACY_LEVELS.critical]: "lock-keyhole",
  }[level] || "info";
}

export function groupFindingsByType(value) {
  const findings = auditQueryParameters(value).findings;
  return findings.reduce((groups, finding) => {
    groups[finding.type] ||= [];
    groups[finding.type].push(finding);
    return groups;
  }, {});
}

export function groupFindingsByLevel(value) {
  const findings = auditQueryParameters(value).findings;
  return findings.reduce((groups, finding) => {
    groups[finding.level] ||= [];
    groups[finding.level].push(finding);
    return groups;
  }, {});
}

export function getSensitiveParameterNames(value) {
  return auditQueryParameters(value).findings
    .filter((finding) => finding.isSensitive && finding.key)
    .map((finding) => finding.key)
    .filter((key, index, list) => list.indexOf(key) === index);
}

export function getTrackingParameterNames(value) {
  return auditQueryParameters(value).findings
    .filter((finding) => finding.type === QUERY_FINDING_TYPES.tracking)
    .map((finding) => finding.key)
    .filter((key, index, list) => list.indexOf(key) === index);
}

export function getNavigationParameterNames(value) {
  return auditQueryParameters(value).findings
    .filter((finding) => finding.type === QUERY_FINDING_TYPES.navigation)
    .map((finding) => finding.key)
    .filter((key, index, list) => list.indexOf(key) === index);
}

export function hasCredentialLikeParameter(value) {
  return auditQueryParameters(value).findings.some(
    (finding) => finding.type === QUERY_FINDING_TYPES.credential,
  );
}

export function getPrivacyActionState(value) {
  const audit = auditQueryParameters(value);
  return {
    canShareOriginal: !audit.summary.hasSensitive,
    canShareRedacted: Boolean(audit.valid),
    requiresConfirmation: audit.summary.hasSensitive,
    requiresCredentialWarning: audit.summary.hasCritical,
    recommendedAction: audit.summary.hasCritical
      ? "redact"
      : audit.summary.hasSensitive
        ? "review"
        : "share",
  };
}

export function createParameterRows(value) {
  const audit = auditQueryParameters(value);
  return audit.entries.map((entry, index) => {
    const finding = audit.findings.find((item) => item.index === index && item.key === entry.key);
    return {
      id: entry.id,
      key: entry.key,
      value: finding?.redactedValue || shortValue(entry.originalValue ?? entry.value),
      originalLength: text(entry.originalValue ?? entry.value).length,
      sensitivity: finding?.level || QUERY_PRIVACY_LEVELS.public,
      label: finding?.label || "No common sensitive pattern",
      type: finding?.type || QUERY_FINDING_TYPES.unknown,
      isRedacted: Boolean(finding?.shouldRedact),
      isDuplicate: audit.findings.some(
        (item) => item.type === QUERY_FINDING_TYPES.duplicate && item.index === index,
      ),
    };
  });
}

export function buildPrivacyNotice(value) {
  const audit = auditQueryParameters(value);
  if (!audit.valid) return "Enter a valid URL to review query privacy.";
  if (audit.summary.hasCritical) return "This URL contains credential-like query values. Redact them before sharing.";
  if (audit.summary.hasSensitive) return "Review the highlighted query values before including this URL in a report.";
  if (audit.summary.parameterCount === 0) return "This URL has no query parameters to review.";
  return "No common sensitive query patterns were detected, but verify values before sharing.";
}

export function createPrivacyState(value, options = {}) {
  const audit = auditQueryParameters(value, options);
  return {
    ...audit,
    notice: buildPrivacyNotice(value),
    action: getPrivacyActionState(value),
    rows: createParameterRows(value),
    groupedFindings: groupFindingsByType(value),
  };
}

const queryPrivacyAudit = {
  QUERY_FINDING_TYPES,
  QUERY_LIMITS,
  QUERY_PRIVACY_LEVELS,
  auditQueryParameters,
  classifyQueryKey,
  classifyQueryValue,
  createPrivacyExport,
  createPrivacyPreview,
  deduplicateQueryParameters,
  explainQueryParameter,
  getPrivacyLevelLabel,
  hasSensitiveQuery,
  redactQueryParameters,
  removeSensitiveParameters,
  removeTrackingParameters,
};

export default queryPrivacyAudit;
