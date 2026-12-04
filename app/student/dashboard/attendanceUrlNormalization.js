/**
 * Shared URL normalization and validation utilities for the tester report flow.
 *
 * The report screen receives URLs from several sources: query parameters,
 * pasted input, links from the checklist, and restored drafts. Keeping the
 * rules here prevents each surface from making subtly different assumptions.
 * The functions are deliberately dependency-free so they can be used by
 * client components, event handlers, and local export helpers.
 */

export const URL_PROTOCOLS = Object.freeze(["http:", "https:"]);

export const URL_LIMITS = Object.freeze({
  input: 4096,
  hostname: 253,
  pathname: 2048,
  search: 4096,
  hash: 2048,
  queryParameters: 100,
  queryKey: 256,
  queryValue: 2048,
});

export const DEFAULT_PORTS = Object.freeze({
  "http:": "80",
  "https:": "443",
});

export const URL_ISSUE_CODES = Object.freeze({
  EMPTY: "empty",
  TOO_LONG: "too-long",
  CONTROL_CHARACTER: "control-character",
  MISSING_PROTOCOL: "missing-protocol",
  UNSUPPORTED_PROTOCOL: "unsupported-protocol",
  INVALID_SYNTAX: "invalid-syntax",
  MISSING_HOST: "missing-host",
  HOST_TOO_LONG: "host-too-long",
  CREDENTIALS_PRESENT: "credentials-present",
  DEFAULT_PORT: "default-port",
  EXPLICIT_PORT: "explicit-port",
  PATH_TOO_LONG: "path-too-long",
  QUERY_TOO_LONG: "query-too-long",
  HASH_TOO_LONG: "hash-too-long",
  TOO_MANY_PARAMETERS: "too-many-parameters",
  SENSITIVE_PARAMETER: "sensitive-parameter",
  SENSITIVE_PATH: "sensitive-path",
  ENCODED_CONTROL: "encoded-control",
  MALFORMED_ENCODING: "malformed-encoding",
  NORMALIZABLE: "normalizable",
});

export const URL_ISSUE_SEVERITY = Object.freeze({
  info: "info",
  warning: "warning",
  error: "error",
});

const CONTROL_CHARACTER_RE = /[\u0000-\u001F\u007F]/;
const ENCODED_CONTROL_RE = /%(?:00|0[1-9a-f]|1[0-9a-f]|7f)/i;
const WHITESPACE_RE = /[\s\u00a0\u2000-\u200b\u2028\u2029\ufeff]/g;
const PROTOCOL_RE = /^([a-z][a-z\d+.-]*):/i;
const HOSTNAME_RE = /^[a-z\d.-]+$/i;
const IPV4_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6_RE = /^\[[0-9a-f:.]+\]$/i;
const PERCENT_ESCAPE_RE = /%[0-9a-f]{2}/gi;
const MALFORMED_PERCENT_RE = /%(?![0-9a-f]{2})/i;
export const REDACTED_VALUE = "[redacted]";

const SENSITIVE_QUERY_RE =
  /token|secret|password|passwd|auth|authorization|session|credential|email|phone|mobile|code|otp|key|signature|sig|jwt|api[-_]?key|access[-_]?id|refresh[-_]?token/i;

const SENSITIVE_PATH_RE =
  /\/((?:admin|account|auth|login|logout|session|password|reset|verify|verification|invite|private|internal|dashboard|billing|payment|checkout)(?:\/|$))/i;

const ISSUE_CATALOG = Object.freeze({
  [URL_ISSUE_CODES.EMPTY]: {
    severity: URL_ISSUE_SEVERITY.error,
    label: "URL is empty",
    message: "Enter a complete HTTP or HTTPS URL before starting the report.",
  },
  [URL_ISSUE_CODES.TOO_LONG]: {
    severity: URL_ISSUE_SEVERITY.error,
    label: "URL is too long",
    message: "The URL is longer than the supported 4096 character limit.",
  },
  [URL_ISSUE_CODES.CONTROL_CHARACTER]: {
    severity: URL_ISSUE_SEVERITY.error,
    label: "Control character found",
    message: "Remove line breaks or hidden control characters from the URL.",
  },
  [URL_ISSUE_CODES.MISSING_PROTOCOL]: {
    severity: URL_ISSUE_SEVERITY.warning,
    label: "Protocol will be added",
    message: "A missing protocol can be safely completed as HTTPS.",
  },
  [URL_ISSUE_CODES.UNSUPPORTED_PROTOCOL]: {
    severity: URL_ISSUE_SEVERITY.error,
    label: "Unsupported protocol",
    message: "Only HTTP and HTTPS URLs can be tested in this report flow.",
  },
  [URL_ISSUE_CODES.INVALID_SYNTAX]: {
    severity: URL_ISSUE_SEVERITY.error,
    label: "Invalid URL syntax",
    message: "Check the host, path, and percent-encoded characters.",
  },
  [URL_ISSUE_CODES.MISSING_HOST]: {
    severity: URL_ISSUE_SEVERITY.error,
    label: "Host is missing",
    message: "Include a domain name or IP address after the protocol.",
  },
  [URL_ISSUE_CODES.HOST_TOO_LONG]: {
    severity: URL_ISSUE_SEVERITY.error,
    label: "Host is too long",
    message: "The hostname is longer than the DNS-safe limit.",
  },
  [URL_ISSUE_CODES.CREDENTIALS_PRESENT]: {
    severity: URL_ISSUE_SEVERITY.warning,
    label: "Credentials detected",
    message: "Credentials are removed from safe previews and exports.",
  },
  [URL_ISSUE_CODES.DEFAULT_PORT]: {
    severity: URL_ISSUE_SEVERITY.info,
    label: "Default port can be removed",
    message: "The explicit default port is redundant for this protocol.",
  },
  [URL_ISSUE_CODES.EXPLICIT_PORT]: {
    severity: URL_ISSUE_SEVERITY.info,
    label: "Explicit port detected",
    message: "Confirm that the non-default port is intentional before sharing.",
  },
  [URL_ISSUE_CODES.PATH_TOO_LONG]: {
    severity: URL_ISSUE_SEVERITY.error,
    label: "Path is too long",
    message: "The pathname is longer than the supported limit.",
  },
  [URL_ISSUE_CODES.QUERY_TOO_LONG]: {
    severity: URL_ISSUE_SEVERITY.error,
    label: "Query string is too long",
    message: "Shorten the query string or remove unnecessary parameters.",
  },
  [URL_ISSUE_CODES.HASH_TOO_LONG]: {
    severity: URL_ISSUE_SEVERITY.warning,
    label: "Fragment is too long",
    message: "Long fragments may contain state that should not be shared.",
  },
  [URL_ISSUE_CODES.TOO_MANY_PARAMETERS]: {
    severity: URL_ISSUE_SEVERITY.warning,
    label: "Many query parameters",
    message: "Review the query parameters before submitting or exporting.",
  },
  [URL_ISSUE_CODES.SENSITIVE_PARAMETER]: {
    severity: URL_ISSUE_SEVERITY.warning,
    label: "Sensitive query parameter",
    message: "A query parameter name suggests that its value may be private.",
  },
  [URL_ISSUE_CODES.SENSITIVE_PATH]: {
    severity: URL_ISSUE_SEVERITY.warning,
    label: "Sensitive path segment",
    message: "The path may identify an account, session, or private workflow.",
  },
  [URL_ISSUE_CODES.ENCODED_CONTROL]: {
    severity: URL_ISSUE_SEVERITY.warning,
    label: "Encoded control value",
    message: "An encoded control character was found and should be reviewed.",
  },
  [URL_ISSUE_CODES.MALFORMED_ENCODING]: {
    severity: URL_ISSUE_SEVERITY.error,
    label: "Malformed encoding",
    message: "A percent escape is incomplete or invalid.",
  },
  [URL_ISSUE_CODES.NORMALIZABLE]: {
    severity: URL_ISSUE_SEVERITY.info,
    label: "URL can be normalized",
    message: "Whitespace, default ports, or redundant separators can be cleaned up.",
  },
});

function hasValue(value) {
  return typeof value === "string" && value.length > 0;
}

export function trimUnicodeWhitespace(value) {
  if (typeof value !== "string") return "";
  return value.replace(WHITESPACE_RE, " ").trim();
}

export function coerceUrlInput(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return trimUnicodeWhitespace(value);
  if (typeof value === "URL") return value.toString();
  return String(value).trim();
}

export function hasControlCharacters(value) {
  return CONTROL_CHARACTER_RE.test(coerceUrlInput(value));
}

export function hasEncodedControlCharacters(value) {
  return ENCODED_CONTROL_RE.test(coerceUrlInput(value));
}

export function hasMalformedPercentEncoding(value) {
  return MALFORMED_PERCENT_RE.test(coerceUrlInput(value));
}

export function getProtocol(value) {
  const match = PROTOCOL_RE.exec(coerceUrlInput(value));
  return match ? `${match[1].toLowerCase()}:` : "";
}

export function hasProtocol(value) {
  return Boolean(getProtocol(value));
}

export function isSupportedProtocol(value) {
  return URL_PROTOCOLS.includes(getProtocol(value));
}

export function ensureProtocol(value, fallback = "https:") {
  const input = coerceUrlInput(value);
  if (!input) return "";
  if (hasProtocol(input)) return input;
  if (input.startsWith("//")) return `${fallback}${input}`;
  return `${fallback}//${input}`;
}

export function normalizeProtocol(value) {
  const input = coerceUrlInput(value);
  const protocol = getProtocol(input);
  if (!protocol) return input;
  return `${protocol}${input.slice(protocol.length)}`;
}

export function safeDecode(value) {
  if (!hasValue(value)) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function safeEncode(value) {
  if (!hasValue(value)) return "";
  try {
    return encodeURIComponent(value);
  } catch {
    return value;
  }
}

export function decodeRepeatedly(value, maxPasses = 2) {
  let result = coerceUrlInput(value);
  for (let pass = 0; pass < maxPasses; pass += 1) {
    const decoded = safeDecode(result);
    if (decoded === result) break;
    result = decoded;
  }
  return result;
}

export function isValidHostname(hostname) {
  const value = coerceUrlInput(hostname).replace(/^\[|\]$/g, "");
  if (!value || value.length > URL_LIMITS.hostname) return false;
  if (IPV4_RE.test(value)) {
    return value.split(".").every((part) => Number(part) <= 255);
  }
  if (IPV6_RE.test(hostname)) return true;
  return value.split(".").every((label) => {
    if (!label || label.length > 63 || label.startsWith("-") || label.endsWith("-")) {
      return false;
    }
    return HOSTNAME_RE.test(label);
  });
}

export function parseHttpUrl(value, options = {}) {
  const { allowProtocolless = false, fallbackProtocol = "https:" } = options;
  const input = coerceUrlInput(value);
  if (!input || hasControlCharacters(input)) return null;
  const candidate = allowProtocolless ? ensureProtocol(input, fallbackProtocol) : input;
  if (!isSupportedProtocol(candidate)) return null;
  try {
    const parsed = new URL(normalizeProtocol(candidate));
    if (!URL_PROTOCOLS.includes(parsed.protocol) || !parsed.hostname) return null;
    if (!isValidHostname(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function stripCredentials(url) {
  const parsed = url instanceof URL ? new URL(url.toString()) : parseHttpUrl(url);
  if (!parsed) return coerceUrlInput(url);
  parsed.username = "";
  parsed.password = "";
  return parsed.toString();
}

export function isDefaultPort(url) {
  const parsed = url instanceof URL ? url : parseHttpUrl(url);
  if (!parsed || !parsed.port) return false;
  return DEFAULT_PORTS[parsed.protocol] === parsed.port;
}

export function stripDefaultPort(url) {
  const parsed = url instanceof URL ? new URL(url.toString()) : parseHttpUrl(url);
  if (!parsed) return coerceUrlInput(url);
  if (isDefaultPort(parsed)) parsed.port = "";
  return parsed.toString();
}

export function normalizePathname(pathname) {
  let path = coerceUrlInput(pathname) || "/";
  path = path.replace(/\\/g, "/");
  path = path.replace(/\/\/+/g, "/");
  if (!path.startsWith("/")) path = `/${path}`;
  return path;
}

export function normalizeSearch(search) {
  const value = coerceUrlInput(search);
  if (!value || value === "?") return "";
  return value.startsWith("?") ? value : `?${value}`;
}

export function normalizeHash(hash) {
  const value = coerceUrlInput(hash);
  if (!value || value === "#") return "";
  return value.startsWith("#") ? value : `#${value}`;
}

export function normalizeQueryEntries(url, options = {}) {
  const { redactSensitive = false, includeEmpty = true } = options;
  const parsed = url instanceof URL ? url : parseHttpUrl(url, { allowProtocolless: true });
  if (!parsed) return [];
  const counts = new Map();
  return Array.from(parsed.searchParams.entries())
    .filter(([, value]) => includeEmpty || value.length > 0)
    .map(([key, value], index) => {
      const occurrence = counts.get(key) || 0;
      counts.set(key, occurrence + 1);
      const sensitive = isSensitiveQueryKey(key);
      return {
        id: `${index}:${key}:${occurrence}`,
        index,
        key,
        value: redactSensitive && sensitive ? REDACTED_VALUE : value,
        originalValue: value,
        occurrence,
        isSensitive: sensitive,
        isPrivate: sensitive,
        hasEncodedControl: hasEncodedControlCharacters(value),
        hasMalformedEncoding: hasMalformedPercentEncoding(value),
      };
    });
}

export function isSensitiveQueryKey(key) {
  return SENSITIVE_QUERY_RE.test(coerceUrlInput(key));
}

export function findSensitiveQueryEntries(url) {
  return normalizeQueryEntries(url).filter((entry) => entry.isSensitive);
}

export function isSensitivePath(pathname) {
  return SENSITIVE_PATH_RE.test(normalizePathname(pathname));
}

export function getSensitivePathSegments(pathname) {
  const path = normalizePathname(pathname);
  return path
    .split("/")
    .filter(Boolean)
    .filter((segment) => SENSITIVE_PATH_RE.test(`/${segment}/`) || isSensitivePath(`/${segment}`));
}

export function canonicalizeUrl(value, options = {}) {
  const {
    allowProtocolless = true,
    removeCredentials = true,
    removeDefaultPort = true,
    removeHash = false,
    sortQuery = false,
    normalizePath = true,
  } = options;
  const parsed = parseHttpUrl(value, { allowProtocolless });
  if (!parsed) return "";
  const result = new URL(parsed.toString());
  if (removeCredentials) {
    result.username = "";
    result.password = "";
  }
  if (removeDefaultPort && isDefaultPort(result)) result.port = "";
  if (normalizePath) result.pathname = normalizePathname(result.pathname);
  if (removeHash) result.hash = "";
  if (sortQuery && result.searchParams.size > 1) {
    const entries = Array.from(result.searchParams.entries()).sort(([a], [b]) =>
      a.localeCompare(b),
    );
    result.search = "";
    entries.forEach(([key, item]) => result.searchParams.append(key, item));
  }
  return result.toString();
}

export function createSafeShareUrl(value, options = {}) {
  const { redactQuery = true, removeHash = true } = options;
  const parsed = parseHttpUrl(value, { allowProtocolless: true });
  if (!parsed) return coerceUrlInput(value);
  const result = new URL(parsed.toString());
  result.username = "";
  result.password = "";
  if (isDefaultPort(result)) result.port = "";
  if (removeHash) result.hash = "";
  if (redactQuery) {
    const entries = normalizeQueryEntries(result);
    result.search = "";
    entries.forEach(({ key, value: queryValue, isSensitive }) => {
      result.searchParams.append(key, isSensitive ? REDACTED_VALUE : queryValue);
    });
  }
  return result.toString();
}

export function resolveUrlForOrigin(value, activeValue) {
  const active = parseHttpUrl(activeValue, { allowProtocolless: true });
  if (!active) return null;
  const input = coerceUrlInput(value);
  if (!input) return null;
  try {
    const candidate = new URL(input, active.toString());
    if (!URL_PROTOCOLS.includes(candidate.protocol)) return null;
    if (candidate.origin !== active.origin) return null;
    candidate.username = "";
    candidate.password = "";
    return candidate;
  } catch {
    return null;
  }
}

export function isSameOrigin(first, second) {
  const left = parseHttpUrl(first, { allowProtocolless: true });
  const right = parseHttpUrl(second, { allowProtocolless: true });
  return Boolean(left && right && left.origin === right.origin);
}

export function createUrlSnapshot(value) {
  const input = coerceUrlInput(value);
  const parsed = parseHttpUrl(input, { allowProtocolless: true });
  if (!parsed) {
    return {
      input,
      valid: false,
      parsed: null,
      canonical: "",
      safeShare: input,
      origin: "",
      protocol: getProtocol(input),
      hostname: "",
      pathname: "",
      search: "",
      hash: "",
      queryEntries: [],
    };
  }
  return {
    input,
    valid: true,
    parsed,
    canonical: canonicalizeUrl(parsed, { removeHash: false }),
    safeShare: createSafeShareUrl(parsed),
    origin: parsed.origin,
    protocol: parsed.protocol,
    hostname: parsed.hostname,
    pathname: normalizePathname(parsed.pathname),
    search: parsed.search,
    hash: parsed.hash,
    queryEntries: normalizeQueryEntries(parsed),
  };
}

function addIssue(issues, code, details = {}) {
  const definition = ISSUE_CATALOG[code];
  if (!definition || issues.some((issue) => issue.code === code)) return;
  issues.push({ code, ...definition, ...details });
}

export function getUrlIssue(code) {
  const definition = ISSUE_CATALOG[code];
  return definition ? { code, ...definition } : null;
}

export function getUrlIssueSeverity(code) {
  return ISSUE_CATALOG[code]?.severity || URL_ISSUE_SEVERITY.info;
}

export function getUrlIssueLabel(code) {
  return ISSUE_CATALOG[code]?.label || code;
}

export function getUrlIssueMessage(code) {
  return ISSUE_CATALOG[code]?.message || "Review this URL before continuing.";
}

export function validateUrlInput(value, options = {}) {
  const { allowProtocolless = true, requireHttps = false } = options;
  const input = coerceUrlInput(value);
  const issues = [];
  if (!input) {
    addIssue(issues, URL_ISSUE_CODES.EMPTY);
    return { valid: false, normalized: "", input, issues, errors: issues, warnings: [] };
  }
  if (input.length > URL_LIMITS.input) addIssue(issues, URL_ISSUE_CODES.TOO_LONG);
  if (hasControlCharacters(input)) addIssue(issues, URL_ISSUE_CODES.CONTROL_CHARACTER);
  if (hasEncodedControlCharacters(input)) addIssue(issues, URL_ISSUE_CODES.ENCODED_CONTROL);
  if (hasMalformedPercentEncoding(input)) addIssue(issues, URL_ISSUE_CODES.MALFORMED_ENCODING);
  if (!hasProtocol(input)) addIssue(issues, URL_ISSUE_CODES.MISSING_PROTOCOL);
  else if (!isSupportedProtocol(input)) addIssue(issues, URL_ISSUE_CODES.UNSUPPORTED_PROTOCOL);
  const parsed = parseHttpUrl(input, { allowProtocolless });
  if (!parsed) {
    if (!issues.some((issue) => issue.severity === URL_ISSUE_SEVERITY.error)) {
      addIssue(issues, URL_ISSUE_CODES.INVALID_SYNTAX);
    }
    return {
      valid: false,
      normalized: ensureProtocol(input),
      input,
      parsed: null,
      issues,
      errors: issues.filter((issue) => issue.severity === URL_ISSUE_SEVERITY.error),
      warnings: issues.filter((issue) => issue.severity === URL_ISSUE_SEVERITY.warning),
    };
  }
  if (!parsed.hostname) addIssue(issues, URL_ISSUE_CODES.MISSING_HOST);
  if (parsed.hostname.length > URL_LIMITS.hostname) addIssue(issues, URL_ISSUE_CODES.HOST_TOO_LONG);
  if (parsed.username || parsed.password) addIssue(issues, URL_ISSUE_CODES.CREDENTIALS_PRESENT);
  if (isDefaultPort(parsed)) addIssue(issues, URL_ISSUE_CODES.DEFAULT_PORT);
  else if (parsed.port) addIssue(issues, URL_ISSUE_CODES.EXPLICIT_PORT);
  if (parsed.pathname.length > URL_LIMITS.pathname) addIssue(issues, URL_ISSUE_CODES.PATH_TOO_LONG);
  if (parsed.search.length > URL_LIMITS.search) addIssue(issues, URL_ISSUE_CODES.QUERY_TOO_LONG);
  if (parsed.hash.length > URL_LIMITS.hash) addIssue(issues, URL_ISSUE_CODES.HASH_TOO_LONG);
  const queryEntries = normalizeQueryEntries(parsed);
  if (queryEntries.length > URL_LIMITS.queryParameters) addIssue(issues, URL_ISSUE_CODES.TOO_MANY_PARAMETERS);
  const sensitiveParameters = queryEntries.filter((entry) => entry.isSensitive);
  if (sensitiveParameters.length) {
    addIssue(issues, URL_ISSUE_CODES.SENSITIVE_PARAMETER, {
      details: sensitiveParameters.map((entry) => entry.key),
    });
  }
  if (isSensitivePath(parsed.pathname)) addIssue(issues, URL_ISSUE_CODES.SENSITIVE_PATH);
  if (canonicalizeUrl(parsed) !== input && canonicalizeUrl(parsed) !== ensureProtocol(input)) {
    addIssue(issues, URL_ISSUE_CODES.NORMALIZABLE);
  }
  if (requireHttps && parsed.protocol !== "https:") addIssue(issues, URL_ISSUE_CODES.UNSUPPORTED_PROTOCOL, {
    label: "HTTPS is required",
    message: "Use an HTTPS URL for this operation.",
  });
  const errors = issues.filter((issue) => issue.severity === URL_ISSUE_SEVERITY.error);
  const warnings = issues.filter((issue) => issue.severity === URL_ISSUE_SEVERITY.warning);
  return {
    valid: errors.length === 0,
    input,
    parsed,
    normalized: canonicalizeUrl(parsed),
    safeShare: createSafeShareUrl(parsed),
    queryEntries,
    sensitiveParameters,
    sensitivePathSegments: getSensitivePathSegments(parsed.pathname),
    issues,
    errors,
    warnings,
  };
}

export function getUrlAudit(value, options = {}) {
  const result = validateUrlInput(value, options);
  const counts = result.issues.reduce((summary, issue) => {
    summary[issue.severity] = (summary[issue.severity] || 0) + 1;
    return summary;
  }, {});
  return {
    ...result,
    summary: {
      valid: result.valid,
      issueCount: result.issues.length,
      errorCount: result.errors.length,
      warningCount: result.warnings.length,
      infoCount: counts[URL_ISSUE_SEVERITY.info] || 0,
      sensitiveParameterCount: result.sensitiveParameters?.length || 0,
      hasSensitivePath: Boolean(result.sensitivePathSegments?.length),
    },
  };
}

export function getUrlSuggestions(value) {
  const audit = getUrlAudit(value);
  const suggestions = [];
  if (audit.parsed) {
    if (audit.parsed.username || audit.parsed.password) {
      suggestions.push({ id: "remove-credentials", label: "Remove credentials", value: stripCredentials(audit.parsed) });
    }
    if (isDefaultPort(audit.parsed)) {
      suggestions.push({ id: "remove-default-port", label: "Remove default port", value: stripDefaultPort(audit.parsed) });
    }
    if (audit.parsed.hash) {
      suggestions.push({ id: "remove-fragment", label: "Remove fragment", value: canonicalizeUrl(audit.parsed, { removeHash: true }) });
    }
    if (audit.sensitiveParameters.length) {
      suggestions.push({ id: "redact-query", label: "Redact sensitive values", value: createSafeShareUrl(audit.parsed) });
    }
  } else if (value && !hasProtocol(value)) {
    suggestions.push({ id: "add-https", label: "Add HTTPS", value: ensureProtocol(value) });
  }
  return suggestions;
}

export function createUrlPreview(value, options = {}) {
  const audit = getUrlAudit(value, options);
  return {
    original: audit.input,
    normalized: audit.normalized || audit.input,
    safeShare: audit.safeShare || audit.input,
    canSubmit: audit.valid,
    issues: audit.issues,
    suggestions: getUrlSuggestions(value),
    parts: audit.parsed
      ? {
          protocol: audit.parsed.protocol.replace(":", ""),
          host: audit.parsed.host,
          path: normalizePathname(audit.parsed.pathname),
          query: audit.parsed.search,
          fragment: audit.parsed.hash,
        }
      : null,
  };
}

export function formatUrlAudit(value, options = {}) {
  const audit = getUrlAudit(value, options);
  if (!audit.input) return "No URL supplied.";
  if (!audit.issues.length) return "URL passed validation.";
  return audit.issues.map((issue) => `${issue.label}: ${issue.message}`).join(" ");
}

export function createAuditExport(value, options = {}) {
  const audit = getUrlAudit(value, options);
  return {
    exportedAt: new Date().toISOString(),
    url: audit.safeShare || audit.input,
    normalizedUrl: audit.normalized,
    valid: audit.valid,
    summary: audit.summary,
    issues: audit.issues.map(({ code, severity, label, message }) => ({ code, severity, label, message })),
    queryParameters: audit.queryEntries.map(({ key, value: queryValue, isSensitive }) => ({
      key,
      value: isSensitive ? REDACTED_VALUE : queryValue,
      isSensitive,
    })),
  };
}

export function getUrlIssueCatalog() {
  return Object.entries(ISSUE_CATALOG).map(([code, definition]) => ({ code, ...definition }));
}

export function isSafeToShare(value) {
  const audit = getUrlAudit(value);
  return Boolean(audit.valid && !audit.sensitiveParameters.length && !audit.sensitivePathSegments.length && !audit.parsed?.hash);
}

export function getSafeNavigationUrl(value) {
  return canonicalizeUrl(value, { removeCredentials: true, removeDefaultPort: true, removeHash: false });
}

const urlNormalization = {
  URL_PROTOCOLS,
  URL_LIMITS,
  URL_ISSUE_CODES,
  canonicalizeUrl,
  createSafeShareUrl,
  createUrlAudit: getUrlAudit,
  createUrlPreview,
  createUrlSnapshot,
  ensureProtocol,
  getUrlAudit,
  normalizeQueryEntries,
  parseHttpUrl,
  resolveUrlForOrigin,
  validateUrlInput,
};

export default urlNormalization;
