/**
 * Route and protocol context extraction for URL bug reports.
 *
 * This module intentionally keeps route interpretation separate from URL
 * validation. A URL can be syntactically valid while still carrying useful
 * context that the report form should expose: protocol, origin, route kind,
 * route segments, locale prefixes, resource identifiers, and query intent.
 */

import {
  URL_PROTOCOLS,
  coerceUrlInput,
  normalizePathname,
  normalizeQueryEntries,
  parseHttpUrl,
  safeDecode,
} from "./attendanceUrlNormalization";

export const ROUTE_KINDS = Object.freeze({
  root: "root",
  landing: "landing",
  collection: "collection",
  detail: "detail",
  action: "action",
  auth: "auth",
  dashboard: "dashboard",
  api: "api",
  asset: "asset",
  search: "search",
  unknown: "unknown",
});

export const PROTOCOL_LABELS = Object.freeze({
  "http:": "HTTP",
  "https:": "HTTPS",
});

export const ROUTE_LIMITS = Object.freeze({
  segments: 64,
  segmentLength: 256,
  breadcrumbs: 32,
  routeLabel: 120,
  identifierLength: 128,
});

export const ATTENDANCE_ROUTE_SEGMENTS = Object.freeze([
  "student",
  "faculty",
  "attendance",
  "dashboard",
  "login",
  "history",
  "qr-generator",
]);

const LOCALE_RE = /^[a-z]{2}(?:-[a-z]{2})?$/i;
const VERSION_RE = /^v\d+(?:\.\d+)?$/i;
const NUMERIC_ID_RE = /^\d{1,20}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/i;
const FILE_RE = /\.(?:css|js|json|map|png|jpg|jpeg|gif|svg|webp|ico|woff2?|ttf|pdf|zip)$/i;
const SEARCH_KEY_RE = /^(?:q|query|search|term|keyword|s)$/i;
const ACTION_SEGMENTS = new Set([
  "new",
  "create",
  "edit",
  "update",
  "delete",
  "remove",
  "clone",
  "copy",
  "share",
  "invite",
  "verify",
  "reset",
  "checkout",
]);
const AUTH_SEGMENTS = new Set([
  "login",
  "signin",
  "sign-in",
  "logout",
  "signout",
  "sign-out",
  "register",
  "signup",
  "sign-up",
  "oauth",
  "authorize",
  "callback",
  "password",
  "forgot-password",
  "reset-password",
  "verify",
]);
const DASHBOARD_SEGMENTS = new Set([
  "admin",
  "dashboard",
  "app",
  "console",
  "settings",
  "account",
  "profile",
  "workspace",
  "workspaces",
  "projects",
]);
const API_SEGMENTS = new Set(["api", "graphql", "rest", "rpc", "v1", "v2", "v3"]);
const ACTIONABLE_QUERY_KEYS = new Set([
  "next",
  "return",
  "returnTo",
  "redirect",
  "redirect_uri",
  "continue",
  "callback",
  "tab",
  "view",
  "mode",
  "filter",
  "sort",
]);

function normalizeSegment(value) {
  return safeDecode(coerceUrlInput(value).trim()).replace(/[?#]/g, "");
}

function splitPath(pathname) {
  return normalizePathname(pathname)
    .split("/")
    .map(normalizeSegment)
    .filter(Boolean)
    .slice(0, ROUTE_LIMITS.segments);
}

function lower(value) {
  return coerceUrlInput(value).toLowerCase();
}

function titleCase(value) {
  return coerceUrlInput(value)
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function isIdentifier(segment) {
  return NUMERIC_ID_RE.test(segment) || UUID_RE.test(segment) || /^[a-f0-9]{16,}$/i.test(segment);
}

function isLikelySlug(segment) {
  return SLUG_RE.test(segment) && !LOCALE_RE.test(segment) && !VERSION_RE.test(segment);
}

function getProtocolContext(parsed) {
  const protocol = parsed?.protocol || "";
  return {
    value: protocol,
    label: PROTOCOL_LABELS[protocol] || protocol.replace(":", "").toUpperCase(),
    secure: protocol === "https:",
    supported: URL_PROTOCOLS.includes(protocol),
    defaultPort: protocol === "https:" ? "443" : protocol === "http:" ? "80" : "",
  };
}

function getHostContext(parsed) {
  if (!parsed) return { hostname: "", host: "", port: "", subdomain: "", registrableHint: "" };
  const labels = parsed.hostname.split(".").filter(Boolean);
  const subdomain = labels.length > 2 ? labels.slice(0, -2).join(".") : "";
  const registrableHint = labels.length >= 2 ? labels.slice(-2).join(".") : parsed.hostname;
  return {
    hostname: parsed.hostname,
    host: parsed.host,
    port: parsed.port || "",
    subdomain,
    registrableHint,
    isIpAddress: /^\d{1,3}(?:\.\d{1,3}){3}$/.test(parsed.hostname) || parsed.hostname.startsWith("["),
    isLocalhost: parsed.hostname === "localhost" || parsed.hostname.endsWith(".localhost"),
  };
}

function getLocaleContext(segments) {
  const first = segments[0] || "";
  const second = segments[1] || "";
  const locale = LOCALE_RE.test(first) ? first : LOCALE_RE.test(second) && first === "locale" ? second : "";
  return {
    value: locale,
    detected: Boolean(locale),
    index: locale === first ? 0 : locale ? 1 : -1,
    language: locale ? locale.split("-")[0].toLowerCase() : "",
    region: locale.includes("-") ? locale.split("-")[1].toUpperCase() : "",
  };
}

function getVersionContext(segments) {
  const index = segments.findIndex((segment) => VERSION_RE.test(segment));
  return {
    value: index >= 0 ? segments[index] : "",
    detected: index >= 0,
    index,
  };
}

function classifyRouteKind(segments, queryEntries) {
  if (!segments.length) return ROUTE_KINDS.root;
  const values = segments.map(lower);
  if (values.some((segment) => AUTH_SEGMENTS.has(segment))) return ROUTE_KINDS.auth;
  if (values.some((segment) => API_SEGMENTS.has(segment))) return ROUTE_KINDS.api;
  if (values.some((segment) => DASHBOARD_SEGMENTS.has(segment))) return ROUTE_KINDS.dashboard;
  if (values.some((segment) => ACTION_SEGMENTS.has(segment))) return ROUTE_KINDS.action;
  if (queryEntries.some((entry) => SEARCH_KEY_RE.test(entry.key))) return ROUTE_KINDS.search;
  if (segments.some((segment) => FILE_RE.test(segment))) return ROUTE_KINDS.asset;
  if (segments.length === 1 && isLikelySlug(segments[0])) return ROUTE_KINDS.landing;
  if (segments.some(isIdentifier)) return ROUTE_KINDS.detail;
  return ROUTE_KINDS.collection;
}

function getRouteLabel(kind, segments) {
  if (kind === ROUTE_KINDS.root) return "Home page";
  if (kind === ROUTE_KINDS.auth) return "Authentication route";
  if (kind === ROUTE_KINDS.api) return "API route";
  if (kind === ROUTE_KINDS.dashboard) return "Application route";
  if (kind === ROUTE_KINDS.action) return "Action route";
  if (kind === ROUTE_KINDS.search) return "Search results";
  if (kind === ROUTE_KINDS.asset) return "Static asset";
  if (kind === ROUTE_KINDS.detail) return "Detail page";
  if (kind === ROUTE_KINDS.collection) return "Collection page";
  return segments.length ? titleCase(segments[segments.length - 1]) : "Web page";
}

function createSegmentDetails(segments, locale, version) {
  return segments.map((value, index) => {
    const previous = segments[index - 1] || "";
    const next = segments[index + 1] || "";
    const normalized = lower(value);
    const isLocale = index === locale.index;
    const isVersion = index === version.index;
    const isId = isIdentifier(value);
    const isFile = FILE_RE.test(value);
    return {
      index,
      value,
      decoded: safeDecode(value),
      label: titleCase(value),
      normalized,
      previous,
      next,
      isLocale,
      isVersion,
      isIdentifier: isId,
      isFile,
      isSlug: isLikelySlug(value),
      isAction: ACTION_SEGMENTS.has(normalized),
      isSensitiveHint: AUTH_SEGMENTS.has(normalized) || DASHBOARD_SEGMENTS.has(normalized),
      role: isLocale ? "locale" : isVersion ? "version" : isId ? "identifier" : isFile ? "asset" : "segment",
    };
  });
}

function createBreadcrumbs(parsed, segmentDetails) {
  if (!parsed) return [];
  const breadcrumbs = [{ label: "Home", href: `${parsed.origin}/`, index: -1 }];
  let path = "";
  segmentDetails.slice(0, ROUTE_LIMITS.breadcrumbs).forEach((segment) => {
    path += `/${encodeURIComponent(segment.value)}`;
    breadcrumbs.push({
      label: segment.label,
      href: `${parsed.origin}${path}`,
      index: segment.index,
      role: segment.role,
      isCurrent: segment.index === segmentDetails.length - 1,
    });
  });
  return breadcrumbs;
}

function getQueryContext(parsed) {
  const entries = normalizeQueryEntries(parsed);
  const actionable = entries.filter((entry) => ACTIONABLE_QUERY_KEYS.has(entry.key));
  const search = entries.find((entry) => SEARCH_KEY_RE.test(entry.key));
  return {
    entries,
    count: entries.length,
    hasQuery: entries.length > 0,
    hasSearch: Boolean(search),
    searchKey: search?.key || "",
    searchValue: search?.value || "",
    actionable,
    actionableKeys: actionable.map((entry) => entry.key),
    duplicateKeys: entries
      .map((entry) => entry.key)
      .filter((key, index, list) => list.indexOf(key) !== index)
      .filter((key, index, list) => list.indexOf(key) === index),
  };
}

function getFragmentContext(parsed) {
  const value = parsed?.hash?.replace(/^#/, "") || "";
  const decoded = safeDecode(value);
  return {
    value,
    decoded,
    present: Boolean(value),
    looksLikeElementId: Boolean(value) && /^[\w:.-]+$/.test(decoded),
    looksLikeState: /(?:token|state|auth|session|access|code|redirect)/i.test(decoded),
  };
}

function getRouteFlags(segments, query, fragment) {
  const values = segments.map(lower);
  return {
    hasAuthSegment: values.some((value) => AUTH_SEGMENTS.has(value)),
    hasDashboardSegment: values.some((value) => DASHBOARD_SEGMENTS.has(value)),
    hasApiSegment: values.some((value) => API_SEGMENTS.has(value)),
    hasActionSegment: values.some((value) => ACTION_SEGMENTS.has(value)),
    hasIdentifier: segments.some(isIdentifier),
    hasFile: segments.some((value) => FILE_RE.test(value)),
    hasSearch: query.hasSearch,
    hasRedirect: query.actionableKeys.some((key) => /redirect|return|continue|callback/i.test(key)),
    hasStateFragment: fragment.looksLikeState,
  };
}

export function parseProtocolContext(value) {
  const parsed = parseHttpUrl(value, { allowProtocolless: true });
  if (!parsed) {
    return {
      valid: false,
      value: coerceUrlInput(value),
      protocol: "",
      label: "Unknown",
      secure: false,
      supported: false,
    };
  }
  return { valid: true, value: parsed.protocol, ...getProtocolContext(parsed) };
}

export function parseRoutePath(value) {
  const parsed = value instanceof URL ? value : parseHttpUrl(value, { allowProtocolless: true });
  if (!parsed) {
    return {
      valid: false,
      pathname: normalizePathname(value),
      segments: [],
      segmentDetails: [],
      kind: ROUTE_KINDS.unknown,
      label: "Unknown route",
      breadcrumbs: [],
    };
  }
  const segments = splitPath(parsed.pathname);
  const locale = getLocaleContext(segments);
  const version = getVersionContext(segments);
  const query = getQueryContext(parsed);
  const fragment = getFragmentContext(parsed);
  const kind = classifyRouteKind(segments, query.entries);
  const segmentDetails = createSegmentDetails(segments, locale, version);
  return {
    valid: true,
    pathname: normalizePathname(parsed.pathname),
    segments,
    segmentDetails,
    kind,
    label: getRouteLabel(kind, segments),
    locale,
    version,
    query,
    fragment,
    flags: getRouteFlags(segments, query, fragment),
    breadcrumbs: createBreadcrumbs(parsed, segmentDetails),
  };
}

export function getRouteContext(value) {
  const input = coerceUrlInput(value);
  const parsed = parseHttpUrl(input, { allowProtocolless: true });
  if (!parsed) {
    return {
      input,
      valid: false,
      url: null,
      protocol: parseProtocolContext(input),
      host: getHostContext(null),
      route: parseRoutePath(input),
      origin: "",
      href: "",
      display: input,
      identity: "",
    };
  }
  const route = parseRoutePath(parsed);
  const protocol = getProtocolContext(parsed);
  const host = getHostContext(parsed);
  const displayPath = route.pathname === "/" ? "/" : route.pathname;
  return {
    input,
    valid: true,
    url: parsed,
    protocol,
    host,
    route,
    origin: parsed.origin,
    href: parsed.toString(),
    display: `${parsed.host}${displayPath}`,
    identity: `${parsed.origin}${displayPath}`,
    title: route.label,
    summary: `${protocol.label} ${route.label} on ${host.hostname}`,
  };
}

export function normalizeRouteInput(value, options = {}) {
  const { fallbackProtocol = "https:" } = options;
  const input = coerceUrlInput(value);
  if (!input) return "";
  const candidate = /^[a-z][a-z\d+.-]*:/i.test(input) || input.startsWith("//")
    ? input
    : `${fallbackProtocol}//${input}`;
  const context = getRouteContext(candidate);
  return context.valid ? context.href : input;
}

export function getRouteSegments(value) {
  return getRouteContext(value).route.segments;
}

export function getRouteBreadcrumbs(value) {
  return getRouteContext(value).route.breadcrumbs;
}

export function getRouteKind(value) {
  return getRouteContext(value).route.kind;
}

export function getProtocolLabel(value) {
  return getRouteContext(value).protocol.label;
}

export function getContextSummary(value) {
  const context = getRouteContext(value);
  if (!context.valid) return "The URL could not be parsed into route context.";
  return context.summary;
}

export function createRouteAudit(value) {
  const context = getRouteContext(value);
  const warnings = [];
  if (!context.valid) warnings.push("The route could not be parsed.");
  if (context.valid && !context.protocol.secure) warnings.push("The route uses HTTP instead of HTTPS.");
  if (context.route.fragment.looksLikeState) warnings.push("The fragment may contain client state.");
  if (context.route.flags.hasRedirect) warnings.push("The query includes navigation state.");
  if (context.route.flags.hasIdentifier) warnings.push("The route includes an identifier segment.");
  return {
    ...context,
    warnings,
    warningCount: warnings.length,
    isNavigational: Boolean(context.route.flags.hasRedirect || context.route.flags.hasActionSegment),
    isResource: Boolean(context.route.flags.hasIdentifier || context.route.flags.hasFile),
    isInteractive: Boolean(context.route.flags.hasAuthSegment || context.route.flags.hasActionSegment),
  };
}

export function routeMatches(value, matcher) {
  const context = getRouteContext(value);
  if (!context.valid) return false;
  if (typeof matcher === "function") return Boolean(matcher(context));
  if (typeof matcher === "string") return context.route.segments.some((segment) => lower(segment) === lower(matcher));
  if (matcher instanceof RegExp) return matcher.test(context.route.pathname);
  return false;
}

export function routeHasAnySegment(value, candidates) {
  const set = new Set((candidates || []).map(lower));
  return getRouteSegments(value).some((segment) => set.has(lower(segment)));
}

export function getRouteResource(value) {
  const context = getRouteContext(value);
  const details = context.route.segmentDetails;
  const identifier = details.find((segment) => segment.isIdentifier);
  const collection = details
    .slice(0, identifier ? identifier.index : details.length)
    .filter((segment) => !segment.isLocale && !segment.isVersion)
    .pop();
  return {
    collection: collection?.value || "",
    identifier: identifier?.value || "",
    identifierType: identifier?.value ? (UUID_RE.test(identifier.value) ? "uuid" : "id") : "",
    hasResource: Boolean(identifier),
  };
}

export function getRouteNavigationState(value) {
  const context = getRouteContext(value);
  const query = context.route.query;
  return {
    next: query.entries.find((entry) => /^(?:next|continue)$/i.test(entry.key))?.value || "",
    redirect: query.entries.find((entry) => /redirect|return|callback/i.test(entry.key))?.value || "",
    tab: query.entries.find((entry) => /^tab$/i.test(entry.key))?.value || "",
    view: query.entries.find((entry) => /^view$/i.test(entry.key))?.value || "",
  };
}

export function serializeRouteContext(value) {
  const context = getRouteContext(value);
  return {
    input: context.input,
    valid: context.valid,
    origin: context.origin,
    display: context.display,
    protocol: context.protocol,
    host: context.host,
    route: {
      pathname: context.route.pathname,
      segments: context.route.segments,
      kind: context.route.kind,
      label: context.route.label,
      locale: context.route.locale,
      version: context.route.version,
      flags: context.route.flags,
      breadcrumbs: context.route.breadcrumbs,
    },
  };
}

export function createRouteContextExport(value) {
  const context = serializeRouteContext(value);
  return {
    exportedAt: new Date().toISOString(),
    ...context,
    url: context.valid ? `${context.origin}${context.route.pathname}` : context.input,
  };
}

export function createRoutePreview(value) {
  const audit = createRouteAudit(value);
  return {
    title: audit.title || "Unknown route",
    display: audit.display,
    summary: audit.summary || "Unable to read route context",
    protocol: audit.protocol.label,
    secure: audit.protocol.secure,
    kind: audit.route.kind,
    segments: audit.route.segmentDetails.map((segment) => segment.label),
    breadcrumbs: audit.route.breadcrumbs,
    warnings: audit.warnings,
  };
}

export function compareRouteContext(first, second) {
  const left = getRouteContext(first);
  const right = getRouteContext(second);
  return {
    sameOrigin: Boolean(left.valid && right.valid && left.origin === right.origin),
    sameProtocol: Boolean(left.valid && right.valid && left.protocol.value === right.protocol.value),
    sameRoute: Boolean(left.valid && right.valid && left.route.pathname === right.route.pathname),
    changedSegments: left.route.segments.filter((segment, index) => segment !== right.route.segments[index]),
    addedSegments: right.route.segments.filter((segment, index) => segment !== left.route.segments[index]),
    removedSegments: left.route.segments.filter((segment, index) => !right.route.segments.includes(segment)),
  };
}

/**
 * Adds attendance-specific meaning to the generic route context.
 * This keeps dashboard URL checks consistent with the student/faculty flows
 * without changing the lower-level URL parser used by other screens.
 */
export function getAttendanceRouteContext(value) {
  const context = getRouteContext(value);
  const segments = context.route?.segments || [];
  const normalizedSegments = segments.map(lower);
  const role = normalizedSegments.includes("student")
    ? "student"
    : normalizedSegments.includes("faculty")
      ? "faculty"
      : "unknown";
  const isAttendanceRoute = normalizedSegments.some((segment) => ATTENDANCE_ROUTE_SEGMENTS.includes(segment));

  return {
    ...context,
    attendance: {
      role,
      isAttendanceRoute,
      isSecure: Boolean(context.protocol?.secure),
      isShareable: Boolean(context.valid && context.protocol?.secure && isAttendanceRoute),
      section: normalizedSegments.includes("history")
        ? "history"
        : normalizedSegments.includes("qr-generator")
          ? "qr-generator"
          : normalizedSegments.includes("dashboard")
            ? "dashboard"
            : "general",
    },
  };
}

export function isSafeAttendanceUrl(value, options = {}) {
  const context = getAttendanceRouteContext(value);
  const requireHttps = options.requireHttps !== false;
  return Boolean(
    context.valid
      && context.protocol?.supported
      && (!requireHttps || context.protocol.secure)
      && context.attendance.isAttendanceRoute,
  );
}

export function getAttendanceRouteLabel(value) {
  const context = getAttendanceRouteContext(value);
  if (!context.valid) return "Invalid attendance URL";
  if (context.attendance.role === "student") return "Student attendance route";
  if (context.attendance.role === "faculty") return "Faculty attendance route";
  return context.route.label || "Attendance route";
}

export function getAttendanceRouteMetadata(value) {
  const context = getAttendanceRouteContext(value);
  return {
    label: getAttendanceRouteLabel(value),
    role: context.attendance.role,
    section: context.attendance.section,
    secure: context.attendance.isSecure,
    shareable: context.attendance.isShareable,
    pathname: context.route.pathname,
  };
}

export function getAttendanceRouteStatus(value) {
  const metadata = getAttendanceRouteMetadata(value);
  if (metadata.role === "unknown") return "unassigned";
  if (!metadata.secure) return "insecure";
  if (!metadata.shareable) return "unavailable";
  return "ready";
}

export function getAttendanceRouteStatusMessage(value) {
  const status = getAttendanceRouteStatus(value);
  const messages = {
    ready: "Attendance route is ready to share.",
    insecure: "Use HTTPS before sharing this attendance route.",
    unavailable: "This attendance route is not available for sharing.",
    unassigned: "This URL is not assigned to a student or faculty route.",
  };
  return messages[status];
}

const urlContextParsing = {
  ROUTE_KINDS,
  createRouteAudit,
  createRouteContextExport,
  createRoutePreview,
  getAttendanceRouteContext,
  getAttendanceRouteLabel,
 getAttendanceRouteMetadata, getAttendanceRouteStatus, getAttendanceRouteStatusMessage,
  getContextSummary,
  getRouteBreadcrumbs,
  getRouteContext,
  getRouteKind,
  getRouteNavigationState,
  getRouteResource,
  normalizeRouteInput,
  parseProtocolContext,
  parseRoutePath,
  routeMatches,
  serializeRouteContext,
  isSafeAttendanceUrl,
};

export default urlContextParsing;
