"use client";

export const AUDIT_EVENT = Object.freeze({
  LOGIN_STARTED: "login-started",
  CODE_REQUESTED: "code-requested",
  CODE_SENT: "code-sent",
  CODE_VERIFIED: "code-verified",
  LOGIN_SUCCESS: "login-success",
  LOGIN_FAILED: "login-failed",
  LOGIN_CANCELLED: "login-cancelled",
  LOGIN_EXPIRED: "login-expired",
  RESEND_REQUESTED: "resend-requested",
  SESSION_RESTORED: "session-restored",
  SESSION_REFRESHED: "session-refreshed",
  SESSION_REVOKED: "session-revoked",
  ROLE_CHECKED: "role-checked",
  ACCESS_DENIED: "access-denied",
});

export const AUDIT_SEVERITY = Object.freeze({ INFO: "info", NOTICE: "notice", WARNING: "warning", ERROR: "error", CRITICAL: "critical" });
export const AUDIT_FILTER = Object.freeze({ ALL: "all", SUCCESS: "success", FAILURE: "failure", SECURITY: "security", SESSION: "session" });
export const AUDIT_LIMITS = Object.freeze({ MAX_EVENTS: 200, MAX_MESSAGE: 500, MAX_AGENT: 180, MAX_EMAIL: 254, MAX_EXPORT: 200000, HISTORY_LIMIT: 40 });

const plain = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value, fallback = "") => value === null || value === undefined ? fallback : String(value);
const number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const integer = (value, fallback = 0) => Math.floor(number(value, fallback));
const now = () => Date.now();
const id = (prefix = "audit") => `${prefix}-${now()}-${Math.random().toString(36).slice(2, 9)}`;
const limit = (value, maximum, fallback = "") => text(value, fallback).slice(0, maximum);
const clone = (value) => { try { return structuredClone(value); } catch { try { return JSON.parse(JSON.stringify(value)); } catch { return value; } } };
const unique = (values) => [...new Set(values.filter(Boolean))];

export const sanitizeEmail = (email) => { const value = text(email).trim().toLowerCase(); if (!value.includes("@")) return ""; const [name, domain] = value.split("@"); return `${name.slice(0, 2)}***@${domain}`.slice(0, AUDIT_LIMITS.MAX_EMAIL); };
export const sanitizeIp = (ip) => { const value = text(ip); if (!value) return ""; return value.includes(":") ? `${value.split(":").slice(0, 2).join(":")}::` : `${value.split(".").slice(0, 2).join(".")}.*.*`; };
export const sanitizeToken = () => "[redacted]";
export const sanitizeUser = (user) => plain(user) ? { id: limit(user.id || user._id, 180), email: sanitizeEmail(user.email), role: limit(user.role, 60), name: limit(user.name || user.displayName, 120) } : null;
export const sanitizeMetadata = (metadata = {}) => { const source = plain(metadata) ? metadata : {}; return { route: limit(source.route, 300), userAgent: limit(source.userAgent, AUDIT_LIMITS.MAX_AGENT), ip: sanitizeIp(source.ip), requestId: limit(source.requestId, 180), device: limit(source.device, 120), online: source.online === undefined ? true : Boolean(source.online), source: limit(source.source, 80, "client") }; };

export const EVENT_LABELS = Object.freeze({ [AUDIT_EVENT.LOGIN_STARTED]: "Login started", [AUDIT_EVENT.CODE_REQUESTED]: "Verification code requested", [AUDIT_EVENT.CODE_SENT]: "Verification code sent", [AUDIT_EVENT.CODE_VERIFIED]: "Verification code verified", [AUDIT_EVENT.LOGIN_SUCCESS]: "Login successful", [AUDIT_EVENT.LOGIN_FAILED]: "Login failed", [AUDIT_EVENT.LOGIN_CANCELLED]: "Login cancelled", [AUDIT_EVENT.LOGIN_EXPIRED]: "Login expired", [AUDIT_EVENT.RESEND_REQUESTED]: "Code resend requested", [AUDIT_EVENT.SESSION_RESTORED]: "Session restored", [AUDIT_EVENT.SESSION_REFRESHED]: "Session refreshed", [AUDIT_EVENT.SESSION_REVOKED]: "Session revoked", [AUDIT_EVENT.ROLE_CHECKED]: "Role checked", [AUDIT_EVENT.ACCESS_DENIED]: "Access denied" });
export const EVENT_SEVERITY = Object.freeze({ [AUDIT_EVENT.LOGIN_STARTED]: AUDIT_SEVERITY.INFO, [AUDIT_EVENT.CODE_REQUESTED]: AUDIT_SEVERITY.INFO, [AUDIT_EVENT.CODE_SENT]: AUDIT_SEVERITY.INFO, [AUDIT_EVENT.CODE_VERIFIED]: AUDIT_SEVERITY.NOTICE, [AUDIT_EVENT.LOGIN_SUCCESS]: AUDIT_SEVERITY.INFO, [AUDIT_EVENT.LOGIN_FAILED]: AUDIT_SEVERITY.WARNING, [AUDIT_EVENT.LOGIN_CANCELLED]: AUDIT_SEVERITY.NOTICE, [AUDIT_EVENT.LOGIN_EXPIRED]: AUDIT_SEVERITY.WARNING, [AUDIT_EVENT.RESEND_REQUESTED]: AUDIT_SEVERITY.NOTICE, [AUDIT_EVENT.SESSION_RESTORED]: AUDIT_SEVERITY.NOTICE, [AUDIT_EVENT.SESSION_REFRESHED]: AUDIT_SEVERITY.INFO, [AUDIT_EVENT.SESSION_REVOKED]: AUDIT_SEVERITY.WARNING, [AUDIT_EVENT.ROLE_CHECKED]: AUDIT_SEVERITY.INFO, [AUDIT_EVENT.ACCESS_DENIED]: AUDIT_SEVERITY.ERROR });
export const SECURITY_EVENTS = Object.freeze([AUDIT_EVENT.LOGIN_FAILED, AUDIT_EVENT.LOGIN_EXPIRED, AUDIT_EVENT.SESSION_REVOKED, AUDIT_EVENT.ACCESS_DENIED]);
export const SESSION_EVENTS = Object.freeze([AUDIT_EVENT.SESSION_RESTORED, AUDIT_EVENT.SESSION_REFRESHED, AUDIT_EVENT.SESSION_REVOKED]);

export const createAuditEvent = (event, details = {}) => ({
  id: limit(details.id, 180, id("auth-audit")),
  type: event,
  label: EVENT_LABELS[event] || "Authentication event",
  severity: details.severity || EVENT_SEVERITY[event] || AUDIT_SEVERITY.INFO,
  message: limit(details.message, AUDIT_LIMITS.MAX_MESSAGE, EVENT_LABELS[event] || "Authentication event recorded."),
  user: sanitizeUser(details.user),
  metadata: sanitizeMetadata(details.metadata),
  errorCode: limit(details.errorCode, 100),
  success: details.success === undefined ? ![AUDIT_EVENT.LOGIN_FAILED, AUDIT_EVENT.ACCESS_DENIED].includes(event) : Boolean(details.success),
  createdAt: number(details.createdAt, now()),
});

export const isSecurityEvent = (event) => SECURITY_EVENTS.includes(event?.type || event);
export const isSessionEvent = (event) => SESSION_EVENTS.includes(event?.type || event);
export const isSuccessfulEvent = (event) => Boolean(event?.success && ![AUDIT_EVENT.LOGIN_FAILED, AUDIT_EVENT.ACCESS_DENIED].includes(event?.type));
export const isFailureEvent = (event) => [AUDIT_EVENT.LOGIN_FAILED, AUDIT_EVENT.ACCESS_DENIED].includes(event?.type) || event?.success === false;
export const getEventLabel = (event) => EVENT_LABELS[event?.type || event] || "Authentication event";
export const getEventSeverity = (event) => event?.severity || EVENT_SEVERITY[event?.type || event] || AUDIT_SEVERITY.INFO;
export const getSeverityTone = (severity) => ({ [AUDIT_SEVERITY.INFO]: "info", [AUDIT_SEVERITY.NOTICE]: "neutral", [AUDIT_SEVERITY.WARNING]: "warning", [AUDIT_SEVERITY.ERROR]: "danger", [AUDIT_SEVERITY.CRITICAL]: "danger" }[severity] || "neutral");
export const getEventTone = (event) => getSeverityTone(getEventSeverity(event));
export const formatEventTime = (event, locale) => { const value = number(event?.createdAt, 0); if (!value) return "Unknown time"; try { return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(value); } catch { return new Date(value).toLocaleString(); } };
export const formatRelativeTime = (event, at = now()) => { const age = Math.max(0, at - number(event?.createdAt, at)); if (age < 60000) return "just now"; if (age < 3600000) return `${Math.floor(age / 60000)}m ago`; if (age < 86400000) return `${Math.floor(age / 3600000)}h ago`; return `${Math.floor(age / 86400000)}d ago`; };

export const createAuditState = (options = {}) => ({ events: Array.isArray(options.events) ? options.events.slice(-AUDIT_LIMITS.MAX_EVENTS).map((event) => createAuditEvent(event.type || AUDIT_EVENT.LOGIN_STARTED, event)) : [], filter: AUDIT_FILTER.ALL, query: "", selectedId: "", loading: false, error: null, page: 1, pageSize: clamp(integer(options.pageSize, 10), 5, 50), announcement: "Authentication audit is ready.", lastUpdatedAt: now(), history: [] });
export const appendAuditEvent = (state, event, details = {}) => ({ ...state, events: [...state.events, createAuditEvent(event, details)].slice(-AUDIT_LIMITS.MAX_EVENTS), lastUpdatedAt: now(), announcement: `${EVENT_LABELS[event] || "Authentication event"} recorded.` });
export const appendAuditHistory = (state, action, details = {}) => ({ ...state, history: [...state.history, { id: id("audit-action"), action, at: now(), details: limit(details.message, 200) }].slice(-AUDIT_LIMITS.HISTORY_LIMIT) });
export const setAuditFilter = (state, filter) => appendAuditHistory({ ...state, filter: Object.values(AUDIT_FILTER).includes(filter) ? filter : AUDIT_FILTER.ALL, page: 1, lastUpdatedAt: now() }, "filter", { message: filter });
export const setAuditQuery = (state, query) => appendAuditHistory({ ...state, query: limit(query, 180), page: 1, lastUpdatedAt: now() }, "query");
export const selectAuditEvent = (state, eventId) => ({ ...state, selectedId: limit(eventId, 180), lastUpdatedAt: now() });
export const clearAuditSelection = (state) => ({ ...state, selectedId: "", lastUpdatedAt: now() });
export const setAuditLoading = (state, loading) => ({ ...state, loading: Boolean(loading), lastUpdatedAt: now() });
export const setAuditError = (state, error) => ({ ...state, loading: false, error: { code: text(error?.code, "audit-error"), message: limit(error?.message, 500, "Could not load authentication audit.") }, announcement: "Authentication audit failed to load.", lastUpdatedAt: now() });
export const clearAuditError = (state) => ({ ...state, error: null, lastUpdatedAt: now() });

export const filterAuditEvents = (events, filter = AUDIT_FILTER.ALL, query = "") => {
  const normalizedQuery = text(query).trim().toLowerCase();
  return events.filter((event) => { const matchesFilter = filter === AUDIT_FILTER.ALL || filter === AUDIT_FILTER.SECURITY && isSecurityEvent(event) || filter === AUDIT_FILTER.SESSION && isSessionEvent(event) || filter === AUDIT_FILTER.SUCCESS && isSuccessfulEvent(event) || filter === AUDIT_FILTER.FAILURE && isFailureEvent(event); const searchable = `${event.label} ${event.message} ${event.errorCode} ${event.metadata?.route}`.toLowerCase(); return matchesFilter && (!normalizedQuery || searchable.includes(normalizedQuery)); });
};

export const sortAuditEvents = (events, direction = "desc") => [...events].sort((left, right) => { const result = number(right.createdAt) - number(left.createdAt); return direction === "asc" ? -result : result; });
export const paginateAuditEvents = (events, page = 1, pageSize = 10) => { const size = clamp(integer(pageSize, 10), 1, 100); const current = Math.max(1, integer(page, 1)); const start = (current - 1) * size; return { items: events.slice(start, start + size), page: current, pageSize: size, total: events.length, pageCount: Math.max(1, Math.ceil(events.length / size)), hasNext: start + size < events.length, hasPrevious: current > 1 }; };
export const getFilteredAuditEvents = (state) => sortAuditEvents(filterAuditEvents(state.events, state.filter, state.query));
export const getPagedAuditEvents = (state) => paginateAuditEvents(getFilteredAuditEvents(state), state.page, state.pageSize);
export const getSelectedAuditEvent = (state) => state.events.find((event) => event.id === state.selectedId) || null;
export const getEventCounts = (events = []) => events.reduce((counts, event) => { counts.total += 1; counts[event.severity] = (counts[event.severity] || 0) + 1; if (isSuccessfulEvent(event)) counts.success += 1; if (isFailureEvent(event)) counts.failure += 1; if (isSecurityEvent(event)) counts.security += 1; if (isSessionEvent(event)) counts.session += 1; return counts; }, { total: 0, success: 0, failure: 0, security: 0, session: 0, info: 0, notice: 0, warning: 0, error: 0, critical: 0 });

export const auditReducer = (state, action = {}) => {
  const current = state || createAuditState();
  switch (action.type) {
    case "event": return appendAuditEvent(current, action.event, action.details);
    case "filter": return setAuditFilter(current, action.value);
    case "query": return setAuditQuery(current, action.value);
    case "select": return selectAuditEvent(current, action.id);
    case "clear-selection": return clearAuditSelection(current);
    case "loading": return setAuditLoading(current, action.value);
    case "error": return setAuditError(current, action.error);
    case "clear-error": return clearAuditError(current);
    case "page": return ({ ...current, page: Math.max(1, integer(action.value, 1)), lastUpdatedAt: now() });
    case "page-size": return ({ ...current, pageSize: clamp(integer(action.value, 10), 5, 50), page: 1, lastUpdatedAt: now() });
    case "reset": return createAuditState({ pageSize: current.pageSize });
    default: return current;
  }
};

export const createAuditController = (options = {}) => { let state = createAuditState(options); let destroyed = false; const listeners = new Set(); const dispatch = (action) => { if (destroyed) return state; state = auditReducer(state, action); listeners.forEach((listener) => { try { listener({ action, state: clone(state), view: createAuditView(state) }); } catch { /* isolate listeners */ } }); return state; }; const subscribe = (listener) => { if (typeof listener !== "function") return () => {}; listeners.add(listener); return () => listeners.delete(listener); }; const getState = () => clone(state); const destroy = () => { destroyed = true; listeners.clear(); }; return { getState, dispatch, subscribe, destroy }; };

export const createAuditView = (state) => { const page = getPagedAuditEvents(state); return { items: page.items, pagination: page, counts: getEventCounts(state.events), selected: getSelectedAuditEvent(state), filter: state.filter, query: state.query, loading: state.loading, error: state.error, announcement: state.error?.message || state.announcement }; };
export const createAuditNotice = (state) => ({ visible: state.loading || Boolean(state.error), role: state.error ? "alert" : "status", tone: state.error ? "danger" : "info", message: state.error?.message || state.announcement });
export const createAuditLiveProps = (state) => ({ role: "status", "aria-live": "polite", "aria-atomic": true, children: state.error?.message || state.announcement });
export const createAuditFilterProps = (state, handlers = {}) => ({ value: state.filter, "aria-label": "Filter authentication events", onChange: (event) => handlers.onChange?.(event.target.value), children: Object.values(AUDIT_FILTER).map((filter) => ({ value: filter, label: filter === AUDIT_FILTER.ALL ? "All events" : filter[0].toUpperCase() + filter.slice(1) })) });
export const createAuditSearchProps = (state, handlers = {}) => ({ value: state.query, type: "search", placeholder: "Search authentication events", "aria-label": "Search authentication events", onChange: (event) => handlers.onChange?.(event.target.value) });
export const createAuditPaginationProps = (state, handlers = {}) => { const page = getPagedAuditEvents(state); return { page: page.page, pageCount: page.pageCount, hasNext: page.hasNext, hasPrevious: page.hasPrevious, onNext: () => handlers.onPage?.(page.page + 1), onPrevious: () => handlers.onPage?.(page.page - 1), nextDisabled: !page.hasNext, previousDisabled: !page.hasPrevious }; };
export const createAuditTableProps = (state) => ({ role: "table", "aria-label": "Authentication audit events", "aria-busy": state.loading, "data-count": state.events.length });
export const createAuditRowProps = (event, handlers = {}) => ({ role: "row", tabIndex: 0, "data-event": event.type, "data-severity": event.severity, onClick: () => handlers.onSelect?.(event), onKeyDown: (keyboardEvent) => { if (keyboardEvent.key === "Enter" || keyboardEvent.key === " ") handlers.onSelect?.(event); } });
export const createAuditCellProps = (event, field) => ({ role: "cell", "data-field": field, children: field === "createdAt" ? formatEventTime(event) : field === "type" ? getEventLabel(event) : event[field] || "" });

export const createAuditExportRows = (events = []) => events.slice(0, AUDIT_LIMITS.MAX_EVENTS).map((event) => ({ id: event.id, event: event.type, label: event.label, severity: event.severity, message: event.message, success: event.success, route: event.metadata.route, source: event.metadata.source, createdAt: new Date(event.createdAt).toISOString() }));
export const serializeAuditEvents = (events = []) => JSON.stringify({ version: 1, localOnly: true, exportedAt: new Date().toISOString(), events: createAuditExportRows(events) });
export const createAuditCsv = (events = []) => { const rows = createAuditExportRows(events); const headers = ["id", "event", "label", "severity", "message", "success", "route", "source", "createdAt"]; const quote = (value) => `"${text(value).replace(/"/g, '""').replace(/\r?\n/g, " ")}"`; return [headers.join(","), ...rows.map((row) => headers.map((header) => quote(row[header])).join(","))].join("\n"); };
export const canExportAudit = (events = []) => serializeAuditEvents(events).length <= AUDIT_LIMITS.MAX_EXPORT;
export const createAuditExport = (events = [], format = "json") => { const content = format === "csv" ? createAuditCsv(events) : serializeAuditEvents(events); return { id: id("audit-export"), format, content, bytes: content.length, allowed: content.length <= AUDIT_LIMITS.MAX_EXPORT, filename: `auth-audit-${new Date().toISOString().slice(0, 10)}.${format}` }; };

export const createAuthAuditEvent = (event, state, details = {}) => createAuditEvent(event, { ...details, user: details.user || state.user, metadata: { ...details.metadata, route: details.route || state.route, requestId: details.requestId || state.requestId } });
export const auditLoginStarted = (state, details) => createAuthAuditEvent(AUDIT_EVENT.LOGIN_STARTED, state, details);
export const auditCodeRequested = (state, details) => createAuthAuditEvent(AUDIT_EVENT.CODE_REQUESTED, state, details);
export const auditCodeSent = (state, details) => createAuthAuditEvent(AUDIT_EVENT.CODE_SENT, state, details);
export const auditCodeVerified = (state, details) => createAuthAuditEvent(AUDIT_EVENT.CODE_VERIFIED, state, details);
export const auditLoginSuccess = (state, details) => createAuthAuditEvent(AUDIT_EVENT.LOGIN_SUCCESS, state, details);
export const auditLoginFailure = (state, details) => createAuthAuditEvent(AUDIT_EVENT.LOGIN_FAILED, state, details);
export const auditLoginCancelled = (state, details) => createAuthAuditEvent(AUDIT_EVENT.LOGIN_CANCELLED, state, details);
export const auditLoginExpired = (state, details) => createAuthAuditEvent(AUDIT_EVENT.LOGIN_EXPIRED, state, details);
export const auditResendRequested = (state, details) => createAuthAuditEvent(AUDIT_EVENT.RESEND_REQUESTED, state, details);
export const auditSessionRestored = (state, details) => createAuthAuditEvent(AUDIT_EVENT.SESSION_RESTORED, state, details);
export const auditSessionRefreshed = (state, details) => createAuthAuditEvent(AUDIT_EVENT.SESSION_REFRESHED, state, details);
export const auditSessionRevoked = (state, details) => createAuthAuditEvent(AUDIT_EVENT.SESSION_REVOKED, state, details);
export const auditAccessDenied = (state, details) => createAuthAuditEvent(AUDIT_EVENT.ACCESS_DENIED, state, details);

export const createAuditTimeline = (events = []) => sortAuditEvents(events).map((event, index) => ({ ...event, position: index + 1, first: index === 0, last: index === events.length - 1, relative: formatRelativeTime(event), tone: getEventTone(event) }));
export const groupAuditByDate = (events = []) => events.reduce((groups, event) => { const key = new Date(event.createdAt).toISOString().slice(0, 10); groups[key] = [...(groups[key] || []), event]; return groups; }, {});
export const groupAuditBySeverity = (events = []) => events.reduce((groups, event) => { groups[event.severity] = [...(groups[event.severity] || []), event]; return groups; }, {});
export const getLatestSecurityEvent = (events = []) => sortAuditEvents(events.filter(isSecurityEvent))[0] || null;
export const getLastSuccessfulEvent = (events = []) => sortAuditEvents(events.filter(isSuccessfulEvent))[0] || null;
export const getFailureRate = (events = []) => { if (!events.length) return 0; return Math.round((events.filter(isFailureEvent).length / events.length) * 100); };
export const getSecuritySummary = (events = []) => ({ securityEvents: events.filter(isSecurityEvent).length, latest: getLatestSecurityEvent(events), failures: events.filter(isFailureEvent).length, failureRate: getFailureRate(events) });
export const createAuditDiagnostics = (state) => ({ view: createAuditView(state), timeline: createAuditTimeline(state.events).slice(0, 10), security: getSecuritySummary(state.events), exportable: canExportAudit(state.events), history: state.history.slice(-10) });
export const authAuditVersion = "34.0.0";
export const authAuditMetadata = Object.freeze({ patch: 34, version: authAuditVersion, localOnly: true, redactsEmail: true, redactsIp: true, redactsTokens: true, supportsExport: true });

const authAuditLog = { AUDIT_EVENT, AUDIT_SEVERITY, AUDIT_FILTER, AUDIT_LIMITS, sanitizeEmail, sanitizeIp, sanitizeUser, sanitizeMetadata, createAuditEvent, isSecurityEvent, isSessionEvent, createAuditState, appendAuditEvent, filterAuditEvents, sortAuditEvents, paginateAuditEvents, auditReducer, createAuditController, createAuditView, createAuditNotice, createAuditLiveProps, createAuditFilterProps, createAuditSearchProps, createAuditPaginationProps, createAuditTableProps, createAuditRowProps, createAuditExport, createAuthAuditEvent, createAuditTimeline, groupAuditByDate, getSecuritySummary, createAuditDiagnostics };

export default authAuditLog;
