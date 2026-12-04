/**
 * Fragment and sensitive-path auditing for tester URLs.
 *
 * Hash fragments are not sent to the server, but they are still visible in
 * browser history, copied links, analytics hooks, and client-side routing.
 * Path segments can also expose account identifiers or private workflows.
 * This module provides one shared, explainable audit for both surfaces.
 */

import {
  createSafeShareUrl,
  normalizePathname,
  parseHttpUrl,
  safeDecode,
} from "./attendanceUrlNormalization";

export const FRAGMENT_RISK_LEVELS = Object.freeze({
  none: "none",
  low: "low",
  moderate: "moderate",
  high: "high",
  critical: "critical",
});

export const FRAGMENT_FINDING_TYPES = Object.freeze({
  state: "state",
  credential: "credential",
  redirect: "redirect",
  identifier: "identifier",
  privateRoute: "private-route",
  encoded: "encoded",
  empty: "empty",
  long: "long",
  malformed: "malformed",
});

export const PATH_FINDING_TYPES = Object.freeze({
  auth: "auth",
  account: "account",
  admin: "admin",
  private: "private",
  identifier: "identifier",
  encoded: "encoded",
  internal: "internal",
  deep: "deep",
  long: "long",
});

export const FRAGMENT_PATH_LIMITS = Object.freeze({
  fragmentLength: 2048,
  decodedFragmentLength: 4096,
  pathLength: 2048,
  pathSegments: 64,
  segmentLength: 256,
  deepPathSegments: 8,
  previewLength: 120,
});

const LEVEL_WEIGHT = Object.freeze({
  [FRAGMENT_RISK_LEVELS.none]: 0,
  [FRAGMENT_RISK_LEVELS.low]: 1,
  [FRAGMENT_RISK_LEVELS.moderate]: 2,
  [FRAGMENT_RISK_LEVELS.high]: 3,
  [FRAGMENT_RISK_LEVELS.critical]: 4,
});

const LEVEL_LABELS = Object.freeze({
  [FRAGMENT_RISK_LEVELS.none]: "No risk detected",
  [FRAGMENT_RISK_LEVELS.low]: "Low review risk",
  [FRAGMENT_RISK_LEVELS.moderate]: "Review recommended",
  [FRAGMENT_RISK_LEVELS.high]: "Sensitive content",
  [FRAGMENT_RISK_LEVELS.critical]: "Do not share",
});

const FRAGMENT_RULES = Object.freeze([
  { pattern: /(?:access[_-]?token|refresh[_-]?token|id[_-]?token|token)/i, type: FRAGMENT_FINDING_TYPES.credential, level: FRAGMENT_RISK_LEVELS.critical, label: "Token-like fragment", detail: "The fragment resembles an access or session token." },
  { pattern: /(?:auth|authorization|session|sid|credential|secret|password|passwd|api[_-]?key)/i, type: FRAGMENT_FINDING_TYPES.credential, level: FRAGMENT_RISK_LEVELS.critical, label: "Credential-like fragment", detail: "The fragment resembles authentication material." },
  { pattern: /(?:code|otp|verify|verification|state|nonce|challenge)/i, type: FRAGMENT_FINDING_TYPES.state, level: FRAGMENT_RISK_LEVELS.high, label: "Verification state", detail: "The fragment may contain temporary login or verification state." },
  { pattern: /(?:redirect|return|continue|callback|next|target|destination)/i, type: FRAGMENT_FINDING_TYPES.redirect, level: FRAGMENT_RISK_LEVELS.moderate, label: "Redirect state", detail: "The fragment may influence the client-side destination." },
  { pattern: /(?:user|account|profile|customer|member|org|workspace|project)[=:/_-]/i, type: FRAGMENT_FINDING_TYPES.identifier, level: FRAGMENT_RISK_LEVELS.moderate, label: "Account identifier", detail: "The fragment may identify an account, customer, or workspace." },
  { pattern: /(?:tab|panel|modal|drawer|view|section|route|screen)[=:/_-]/i, type: FRAGMENT_FINDING_TYPES.state, level: FRAGMENT_RISK_LEVELS.low, label: "UI state fragment", detail: "The fragment appears to control client-side interface state." },
]);

const PATH_RULES = Object.freeze([
  { pattern: /^(?:auth|oauth|login|signin|sign-in|logout|register|signup|callback|verify|verification)$/i, type: PATH_FINDING_TYPES.auth, level: FRAGMENT_RISK_LEVELS.high, label: "Authentication route", detail: "This path appears to be part of an authentication workflow." },
  { pattern: /^(?:account|profile|user|users|customer|customers|member|members)$/i, type: PATH_FINDING_TYPES.account, level: FRAGMENT_RISK_LEVELS.moderate, label: "Account route", detail: "This path may expose account or profile context." },
  { pattern: /^(?:admin|administrator|internal|staff|backoffice|console)$/i, type: PATH_FINDING_TYPES.admin, level: FRAGMENT_RISK_LEVELS.high, label: "Administrative route", detail: "This path appears to lead to an administrative or internal surface." },
  { pattern: /^(?:private|confidential|restricted|secret|secure)$/i, type: PATH_FINDING_TYPES.private, level: FRAGMENT_RISK_LEVELS.high, label: "Private route", detail: "This path explicitly suggests restricted content." },
  { pattern: /^(?:api|rpc|graphql|internal-api|service)$/i, type: PATH_FINDING_TYPES.internal, level: FRAGMENT_RISK_LEVELS.moderate, label: "Service route", detail: "This path may expose an internal service or API boundary." },
  { pattern: /^(?:session|sessions|password|reset|invite|invitation|payment|billing|checkout)$/i, type: PATH_FINDING_TYPES.private, level: FRAGMENT_RISK_LEVELS.high, label: "Sensitive workflow", detail: "This path appears related to a private or sensitive workflow." },
]);

const IDENTIFIER_RULES = Object.freeze([
  { pattern: /^\d{1,20}$/, label: "Numeric identifier", type: PATH_FINDING_TYPES.identifier, level: FRAGMENT_RISK_LEVELS.moderate },
  { pattern: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i, label: "UUID identifier", type: PATH_FINDING_TYPES.identifier, level: FRAGMENT_RISK_LEVELS.moderate },
  { pattern: /^[a-f0-9]{24,}$/i, label: "Opaque identifier", type: PATH_FINDING_TYPES.identifier, level: FRAGMENT_RISK_LEVELS.high },
  { pattern: /^(?:[A-Za-z0-9_-]{32,})$/, label: "Token-shaped identifier", type: PATH_FINDING_TYPES.identifier, level: FRAGMENT_RISK_LEVELS.high },
]);

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function weight(level) {
  return LEVEL_WEIGHT[level] ?? 0;
}

function maxLevel(levels) {
  return levels.reduce((highest, level) => (weight(level) > weight(highest) ? level : highest), FRAGMENT_RISK_LEVELS.none);
}

function short(value, limit = FRAGMENT_PATH_LIMITS.previewLength) {
  const valueText = text(value);
  return valueText.length > limit ? `${valueText.slice(0, limit - 1)}…` : valueText;
}

function decodeSafely(value) {
  const input = text(value);
  const decoded = safeDecode(input);
  return decoded === input ? input : safeDecode(decoded);
}

function splitPath(pathname) {
  return normalizePathname(pathname)
    .split("/")
    .filter(Boolean)
    .slice(0, FRAGMENT_PATH_LIMITS.pathSegments);
}

function matchRules(value, rules) {
  return rules.filter((rule) => rule.pattern.test(text(value)));
}

function createFinding(prefix, index, data) {
  return {
    id: `${prefix}-${index}-${data.type}`,
    index,
    ...data,
  };
}

function getFragmentParts(hash) {
  const raw = text(hash).replace(/^#/, "");
  const decoded = decodeSafely(raw);
  const parts = raw.split(/[&;]/).filter(Boolean);
  const keyValues = parts.map((part) => {
    const separator = part.indexOf("=");
    if (separator < 0) return { key: decodeSafely(part), value: "", raw: part };
    return {
      key: decodeSafely(part.slice(0, separator)),
      value: decodeSafely(part.slice(separator + 1)),
      raw: part,
    };
  });
  return { raw, decoded, parts, keyValues };
}

function scanFragmentPart(part, index) {
  const rules = matchRules(`${part.key}=${part.value}`, FRAGMENT_RULES);
  const encoded = /%[0-9a-f]{2}/i.test(part.raw);
  if (encoded) rules.push({ type: FRAGMENT_FINDING_TYPES.encoded, level: FRAGMENT_RISK_LEVELS.low, label: "Encoded fragment", detail: "The fragment contains encoded content that should be reviewed." });
  const levels = rules.map((rule) => rule.level);
  if (!rules.length) return null;
  const primary = rules[0];
  return createFinding("fragment", index, {
    key: part.key,
    valuePreview: short(part.value),
    redactedValue: weight(maxLevel(levels)) >= weight(FRAGMENT_RISK_LEVELS.high) ? "[redacted]" : short(part.value),
    type: primary.type,
    level: maxLevel(levels),
    label: primary.label,
    detail: primary.detail,
    rules: rules.map((rule) => rule.label),
    isSensitive: weight(maxLevel(levels)) >= weight(FRAGMENT_RISK_LEVELS.moderate),
  });
}

function scanFragmentStructure(parts) {
  const findings = parts.keyValues.map(scanFragmentPart).filter(Boolean);
  if (parts.raw.length > FRAGMENT_PATH_LIMITS.fragmentLength) {
    findings.push(createFinding("fragment", -1, {
      type: FRAGMENT_FINDING_TYPES.long,
      level: FRAGMENT_RISK_LEVELS.moderate,
      label: "Long fragment",
      detail: "Long fragments can contain client state that is easy to share accidentally.",
      valuePreview: `${parts.raw.length} characters`,
      redactedValue: "[long fragment]",
      isSensitive: true,
    }));
  }
  if (parts.decoded.length > FRAGMENT_PATH_LIMITS.decodedFragmentLength) {
    findings.push(createFinding("fragment", -2, {
      type: FRAGMENT_FINDING_TYPES.long,
      level: FRAGMENT_RISK_LEVELS.high,
      label: "Large decoded fragment",
      detail: "The decoded fragment is unusually large and should not be copied without review.",
      valuePreview: `${parts.decoded.length} decoded characters`,
      redactedValue: "[large fragment]",
      isSensitive: true,
    }));
  }
  if (/%(?![0-9a-f]{2})/i.test(parts.raw)) {
    findings.push(createFinding("fragment", -3, {
      type: FRAGMENT_FINDING_TYPES.malformed,
      level: FRAGMENT_RISK_LEVELS.moderate,
      label: "Malformed fragment encoding",
      detail: "The fragment contains an incomplete percent escape.",
      valuePreview: short(parts.raw),
      redactedValue: "[review encoding]",
      isSensitive: true,
    }));
  }
  return findings;
}

function scanPathSegment(segment, index) {
  const decoded = decodeSafely(segment);
  const rules = matchRules(decoded, PATH_RULES);
  const identifier = IDENTIFIER_RULES.find((rule) => rule.pattern.test(decoded));
  if (identifier) rules.push(identifier);
  if (/%[0-9a-f]{2}/i.test(segment)) {
    rules.push({ type: PATH_FINDING_TYPES.encoded, level: FRAGMENT_RISK_LEVELS.low, label: "Encoded path segment", detail: "The path segment contains encoded content that should be reviewed." });
  }
  if (!rules.length) return null;
  const primary = rules[0];
  const level = maxLevel(rules.map((rule) => rule.level));
  return createFinding("path", index, {
    segment: decoded,
    encodedSegment: segment,
    type: primary.type,
    level,
    label: primary.label,
    detail: primary.detail,
    rules: rules.map((rule) => rule.label),
    valuePreview: short(decoded),
    isIdentifier: rules.some((rule) => rule.type === PATH_FINDING_TYPES.identifier),
    isSensitive: weight(level) >= weight(FRAGMENT_RISK_LEVELS.moderate),
  });
}

function scanPathStructure(pathname) {
  const normalized = normalizePathname(pathname);
  const segments = splitPath(normalized);
  const findings = segments.map(scanPathSegment).filter(Boolean);
  if (normalized.length > FRAGMENT_PATH_LIMITS.pathLength) {
    findings.push(createFinding("path", -1, {
      type: PATH_FINDING_TYPES.long,
      level: FRAGMENT_RISK_LEVELS.moderate,
      label: "Long pathname",
      detail: "Long paths can contain more context than is necessary for a reproducible report.",
      valuePreview: `${normalized.length} characters`,
      isSensitive: true,
      isIdentifier: false,
    }));
  }
  if (segments.length > FRAGMENT_PATH_LIMITS.deepPathSegments) {
    findings.push(createFinding("path", -2, {
      type: PATH_FINDING_TYPES.deep,
      level: FRAGMENT_RISK_LEVELS.low,
      label: "Deep route",
      detail: "Deep routes can be difficult to scan and may carry nested private context.",
      valuePreview: `${segments.length} segments`,
      isSensitive: false,
      isIdentifier: false,
    }));
  }
  return { normalized, segments, findings };
}

export function classifyFragment(value) {
  const parts = getFragmentParts(value);
  const findings = scanFragmentStructure(parts);
  return {
    present: Boolean(parts.raw),
    raw: parts.raw,
    decoded: parts.decoded,
    parts: parts.keyValues,
    findings,
    riskLevel: maxLevel(findings.map((finding) => finding.level)),
    riskLabel: LEVEL_LABELS[maxLevel(findings.map((finding) => finding.level))],
    hasState: findings.some((finding) => finding.type === FRAGMENT_FINDING_TYPES.state),
    hasCredential: findings.some((finding) => finding.type === FRAGMENT_FINDING_TYPES.credential),
    hasRedirect: findings.some((finding) => finding.type === FRAGMENT_FINDING_TYPES.redirect),
  };
}

export function classifyPath(value) {
  const parsed = value instanceof URL ? value : parseHttpUrl(value, { allowProtocolless: true });
  const pathname = parsed ? parsed.pathname : text(value);
  const result = scanPathStructure(pathname);
  return {
    pathname: result.normalized,
    segments: result.segments,
    findings: result.findings,
    riskLevel: maxLevel(result.findings.map((finding) => finding.level)),
    riskLabel: LEVEL_LABELS[maxLevel(result.findings.map((finding) => finding.level))],
    hasPrivateRoute: result.findings.some((finding) => finding.type === PATH_FINDING_TYPES.private),
    hasAuthRoute: result.findings.some((finding) => finding.type === PATH_FINDING_TYPES.auth),
    hasIdentifier: result.findings.some((finding) => finding.isIdentifier),
  };
}

export function auditFragmentAndPath(value, options = {}) {
  const parsed = value instanceof URL ? value : parseHttpUrl(value, { allowProtocolless: true });
  if (!parsed) {
    return {
      valid: false,
      input: text(value),
      fragment: classifyFragment(""),
      path: classifyPath(text(value)),
      findings: [],
      riskLevel: FRAGMENT_RISK_LEVELS.none,
      riskLabel: LEVEL_LABELS[FRAGMENT_RISK_LEVELS.none],
      safeUrl: text(value),
      recommendations: [],
      summary: { fragmentFindingCount: 0, pathFindingCount: 0, sensitiveCount: 0 },
      options,
    };
  }
  const fragment = classifyFragment(parsed.hash);
  const path = classifyPath(parsed);
  const findings = [...fragment.findings, ...path.findings];
  const riskLevel = maxLevel(findings.map((finding) => finding.level));
  return {
    valid: true,
    input: text(value),
    fragment,
    path,
    findings,
    riskLevel,
    riskLabel: LEVEL_LABELS[riskLevel],
    safeUrl: createSafeShareUrl(parsed, { redactQuery: false, removeHash: false }),
    recommendations: createRecommendations(fragment, path, parsed),
    summary: {
      fragmentFindingCount: fragment.findings.length,
      pathFindingCount: path.findings.length,
      sensitiveCount: findings.filter((finding) => finding.isSensitive).length,
      hasFragment: fragment.present,
      hasSensitivePath: path.findings.some((finding) => finding.isSensitive),
      hasIdentifier: path.hasIdentifier,
    },
    options,
  };
}

function createRecommendations(fragment, path, parsed) {
  const recommendations = [];
  if (fragment.hasCredential) recommendations.push({ id: "remove-fragment-credentials", label: "Remove fragment credentials", action: "remove-fragment", priority: "urgent", detail: "Credential-like fragments should never be shared in a bug report." });
  else if (fragment.present) recommendations.push({ id: "review-fragment-state", label: "Review fragment state", action: "review-fragment", priority: "normal", detail: "Remove client state that is not required to reproduce the issue." });
  if (path.hasPrivateRoute) recommendations.push({ id: "review-private-route", label: "Review private route", action: "review-path", priority: "high", detail: "Confirm that this route does not expose a private workflow or account surface." });
  if (path.hasIdentifier) recommendations.push({ id: "check-path-identifier", label: "Check path identifiers", action: "review-identifiers", priority: "high", detail: "Replace account or resource identifiers when a generic route reproduces the issue." });
  if (parsed.hash) recommendations.push({ id: "remove-fragment", label: "Remove fragment for sharing", action: "remove-fragment", priority: "normal", detail: "Fragments are usually unnecessary for server-side URL reproduction." });
  if (!recommendations.length) recommendations.push({ id: "path-fragment-clean", label: "Path and fragment look clean", action: "none", priority: "low", detail: "No common sensitive path or fragment patterns were detected." });
  return recommendations;
}

export function removeFragment(value) {
  const parsed = value instanceof URL ? new URL(value.toString()) : parseHttpUrl(value, { allowProtocolless: true });
  if (!parsed) return text(value);
  parsed.hash = "";
  return parsed.toString();
}

export function removeSensitivePathSegments(value) {
  const parsed = value instanceof URL ? new URL(value.toString()) : parseHttpUrl(value, { allowProtocolless: true });
  if (!parsed) return text(value);
  const audit = classifyPath(parsed);
  const sensitiveIndexes = new Set(audit.findings.filter((finding) => finding.isSensitive).map((finding) => finding.index));
  const kept = audit.segments.filter((_, index) => !sensitiveIndexes.has(index));
  parsed.pathname = kept.length ? `/${kept.join("/")}` : "/";
  return parsed.toString();
}

export function createPathFragmentPreview(value) {
  const audit = auditFragmentAndPath(value);
  return {
    riskLevel: audit.riskLevel,
    riskLabel: audit.riskLabel,
    safeUrl: audit.safeUrl,
    fragment: {
      value: audit.fragment.decoded,
      present: audit.fragment.present,
      findings: audit.fragment.findings,
    },
    path: {
      pathname: audit.path.pathname,
      segments: audit.path.segments,
      findings: audit.path.findings,
    },
    recommendations: audit.recommendations,
  };
}

export function createPathFragmentExport(value) {
  const audit = auditFragmentAndPath(value);
  return {
    exportedAt: new Date().toISOString(),
    url: audit.safeUrl,
    riskLevel: audit.riskLevel,
    summary: audit.summary,
    fragmentFindings: audit.fragment.findings.map(({ id, type, level, label, detail }) => ({ id, type, level, label, detail })),
    pathFindings: audit.path.findings.map(({ id, type, level, label, detail, segment }) => ({ id, type, level, label, detail, segment })),
    recommendations: audit.recommendations,
  };
}

export function getPathFragmentNotice(value) {
  const audit = auditFragmentAndPath(value);
  if (!audit.valid) return "Enter a valid URL to review its path and fragment.";
  if (audit.riskLevel === FRAGMENT_RISK_LEVELS.critical) return "Credential-like state was found in the URL. Remove it before sharing.";
  if (audit.summary.hasSensitivePath) return "Review the path because it may identify a private workflow or resource.";
  if (audit.fragment.present) return "Review the fragment because it may contain client-side state.";
  return "No common sensitive path or fragment patterns were detected.";
}

export function getPathFragmentActionState(value) {
  const audit = auditFragmentAndPath(value);
  return {
    canShareOriginal: audit.valid && audit.riskLevel === FRAGMENT_RISK_LEVELS.none,
    canShareWithoutFragment: audit.valid,
    requiresConfirmation: audit.riskLevel !== FRAGMENT_RISK_LEVELS.none,
    recommendedAction: audit.fragment.present ? "remove-fragment" : audit.path.hasIdentifier ? "review-identifiers" : "share",
  };
}

export function getFragmentFindingColor(level) {
  return { none: "slate", low: "blue", moderate: "amber", high: "orange", critical: "red" }[level] || "slate";
}

export function getPathFindingColor(type) {
  return { auth: "orange", account: "amber", admin: "red", private: "red", identifier: "purple", internal: "blue", encoded: "slate", deep: "slate", long: "amber" }[type] || "slate";
}

const fragmentPathAudit = {
  FRAGMENT_FINDING_TYPES,
  FRAGMENT_PATH_LIMITS,
  FRAGMENT_RISK_LEVELS,
  PATH_FINDING_TYPES,
  auditFragmentAndPath,
  classifyFragment,
  classifyPath,
  createPathFragmentExport,
  createPathFragmentPreview,
  getPathFragmentActionState,
  getPathFragmentNotice,
  removeFragment,
  removeSensitivePathSegments,
};

export default fragmentPathAudit;
