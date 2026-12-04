"use client";

export const EXPORT_FORMAT = Object.freeze({
  JSON: "json",
  CSV: "csv",
  MARKDOWN: "markdown",
  TEXT: "text",
});

export const EXPORT_STATUS = Object.freeze({
  IDLE: "idle",
  PREPARING: "preparing",
  READY: "ready",
  BLOCKED: "blocked",
  FAILED: "failed",
  DOWNLOADED: "downloaded",
  COPIED: "copied",
});

export const EXPORT_LIMITS = Object.freeze({
  MAX_BYTES: 500000,
  MAX_FINDINGS: 500,
  MAX_HISTORY: 40,
  MAX_TEXT: 12000,
  MAX_LABEL: 180,
  MAX_ROWS: 1000,
});

const isObject = (value) => value !== null && typeof value === "object";
const isPlainObject = (value) => isObject(value) && !Array.isArray(value);
const asText = (value, fallback = "") => value === null || value === undefined ? fallback : String(value);
const asNumber = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const asBool = (value, fallback = false) => value === undefined ? fallback : Boolean(value);
const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
const now = () => Date.now();
const makeId = (prefix = "export") => `${prefix}-${now()}-${Math.random().toString(36).slice(2, 9)}`;
const limitText = (value, limit, fallback = "") => asText(value, fallback).slice(0, limit);
const clone = (value) => {
  if (typeof structuredClone === "function") {
    try { return structuredClone(value); } catch { /* fallback below */ }
  }
  try { return JSON.parse(JSON.stringify(value)); } catch { return value; }
};
const safeJson = (value) => { try { return JSON.stringify(value, null, 2); } catch { return ""; } };
const bytes = (value) => {
  const source = asText(value);
  if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(source).length;
  return source.length;
};
const escapeCsv = (value) => `"${asText(value).replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
const escapeMarkdown = (value) => asText(value).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");

export const AUDIT_SECTIONS = Object.freeze([
  "summary",
  "normalization",
  "context",
  "queryPrivacy",
  "fragmentPath",
  "checklist",
  "navigation",
  "accessibility",
  "form",
  "submission",
  "privacy",
]);

export const AUDIT_SEVERITY = Object.freeze({
  INFO: "info",
  NOTICE: "notice",
  WARNING: "warning",
  ERROR: "error",
  BLOCKED: "blocked",
});

export const AUDIT_SEVERITY_WEIGHT = Object.freeze({
  [AUDIT_SEVERITY.INFO]: 0,
  [AUDIT_SEVERITY.NOTICE]: 1,
  [AUDIT_SEVERITY.WARNING]: 2,
  [AUDIT_SEVERITY.ERROR]: 3,
  [AUDIT_SEVERITY.BLOCKED]: 4,
});

export const normalizeAuditItem = (item = {}, section = "summary") => {
  const source = isPlainObject(item) ? item : {};
  const severity = Object.values(AUDIT_SEVERITY).includes(source.severity) ? source.severity : AUDIT_SEVERITY.INFO;
  return {
    id: limitText(source.id, 160, makeId("audit-item")),
    section: limitText(source.section, 80, section),
    code: limitText(source.code, 100, "general"),
    title: limitText(source.title, EXPORT_LIMITS.MAX_LABEL, "Audit result"),
    message: limitText(source.message || source.description, EXPORT_LIMITS.MAX_TEXT, ""),
    severity,
    passed: source.passed === undefined ? severity === AUDIT_SEVERITY.INFO : Boolean(source.passed),
    actionable: source.actionable !== false,
    recommendation: limitText(source.recommendation, EXPORT_LIMITS.MAX_TEXT),
    value: limitText(source.value, 1200),
    createdAt: asNumber(source.createdAt, now()),
    metadata: isPlainObject(source.metadata) ? clone(source.metadata) : {},
  };
};

export const normalizeAuditSection = (section, value) => {
  const items = Array.isArray(value) ? value : isPlainObject(value) && Array.isArray(value.items) ? value.items : [];
  return { id: section, label: formatSectionLabel(section), items: items.slice(0, EXPORT_LIMITS.MAX_FINDINGS).map((item) => normalizeAuditItem(item, section)) };
};

export const formatSectionLabel = (section) => asText(section, "summary").split(/[-_]/g).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");

export const createAuditReport = (input = {}, options = {}) => {
  const source = isPlainObject(input) ? input : {};
  const sections = AUDIT_SECTIONS.map((section) => normalizeAuditSection(section, source[section])).filter((section) => section.items.length > 0 || options.includeEmpty);
  const items = sections.flatMap((section) => section.items);
  const counts = items.reduce((result, item) => { result.total += 1; result[item.severity] = (result[item.severity] || 0) + 1; if (item.passed) result.passed += 1; return result; }, { total: 0, passed: 0, info: 0, notice: 0, warning: 0, error: 0, blocked: 0 });
  return {
    version: 1,
    id: limitText(source.id, 180, makeId("audit-report")),
    createdAt: asNumber(source.createdAt, now()),
    updatedAt: now(),
    localOnly: options.localOnly !== false,
    url: limitText(source.url, 1200),
    title: limitText(source.title, EXPORT_LIMITS.MAX_LABEL, "URL bug audit"),
    sections,
    items,
    counts,
    score: calculateAuditScore(items),
    metadata: normalizeAuditMetadata(source.metadata, options),
  };
};

export const normalizeAuditMetadata = (metadata = {}, options = {}) => {
  const source = isPlainObject(metadata) ? metadata : {};
  return {
    source: limitText(source.source, 100, "url-bug-report"),
    route: limitText(source.route, 300, ""),
    browser: limitText(source.browser, 180, ""),
    platform: limitText(source.platform, 180, ""),
    appVersion: limitText(source.appVersion, 100, ""),
    localOnly: options.localOnly !== false,
    generatedBy: "client-audit-export",
    generatedAt: now(),
  };
};

export const calculateAuditScore = (items = []) => {
  if (!items.length) return 100;
  const deductions = items.reduce((total, item) => total + (AUDIT_SEVERITY_WEIGHT[item.severity] || 0) * (item.passed ? 0.2 : 1), 0);
  return clamp(Math.round(100 - (deductions / items.length) * 25), 0, 100);
};

export const getAuditTone = (report) => {
  const counts = report?.counts || {};
  if (counts.blocked > 0) return "danger";
  if (counts.error > 0) return "danger";
  if (counts.warning > 0) return "warning";
  return "success";
};

export const getAuditLabel = (report) => {
  const score = asNumber(report?.score, 0);
  if (report?.counts?.blocked > 0) return "Action required";
  if (score >= 90) return "Audit looks healthy";
  if (score >= 70) return "Review recommended";
  return "Changes recommended";
};

export const createAuditSummary = (report) => ({
  id: report.id,
  title: report.title,
  url: report.url,
  score: report.score,
  label: getAuditLabel(report),
  tone: getAuditTone(report),
  counts: report.counts,
  sections: report.sections.map((section) => ({ id: section.id, label: section.label, count: section.items.length })),
  localOnly: report.localOnly,
  createdAt: report.createdAt,
  updatedAt: report.updatedAt,
});

export const flattenAuditRows = (report) => report.items.slice(0, EXPORT_LIMITS.MAX_ROWS).map((item) => ({ id: item.id, section: item.section, sectionLabel: formatSectionLabel(item.section), code: item.code, title: item.title, severity: item.severity, passed: item.passed ? "pass" : "review", message: item.message, recommendation: item.recommendation, value: item.value, createdAt: new Date(item.createdAt).toISOString() }));

export const createJsonExport = (report, options = {}) => {
  const payload = { exportVersion: 1, exportedAt: new Date().toISOString(), localOnly: report.localOnly !== false, purpose: limitText(options.purpose, 180, "local audit review"), report: clone(report) };
  const content = safeJson(payload);
  return createExportArtifact(content, EXPORT_FORMAT.JSON, options, payload);
};

export const createCsvExport = (report, options = {}) => {
  const rows = flattenAuditRows(report);
  const headers = ["id", "section", "sectionLabel", "code", "title", "severity", "passed", "message", "recommendation", "value", "createdAt"];
  const lines = [headers.map(escapeCsv).join(","), ...rows.map((row) => headers.map((header) => escapeCsv(row[header])).join(","))];
  return createExportArtifact(lines.join("\n"), EXPORT_FORMAT.CSV, options, { rowCount: rows.length });
};

export const createMarkdownExport = (report, options = {}) => {
  const lines = [`# ${escapeMarkdown(report.title)}`, "", `- Generated: ${new Date().toISOString()}`, `- URL: ${escapeMarkdown(report.url || "Not provided")}`, `- Score: ${report.score}/100`, `- Privacy: ${report.localOnly ? "Local only" : "Review destination before sharing"}`, "", "## Summary", "", `**${getAuditLabel(report)}**`, "", `Pass: ${report.counts.passed} | Total: ${report.counts.total}`, ""];
  report.sections.forEach((section) => { lines.push(`## ${section.label}`, ""); section.items.forEach((item) => { lines.push(`- **${item.severity.toUpperCase()}** — ${escapeMarkdown(item.title)}: ${escapeMarkdown(item.message)}`); if (item.recommendation) lines.push(`  - Recommendation: ${escapeMarkdown(item.recommendation)}`); }); lines.push(""); });
  return createExportArtifact(lines.join("\n"), EXPORT_FORMAT.MARKDOWN, options, { sectionCount: report.sections.length });
};

export const createTextExport = (report, options = {}) => {
  const lines = [`${report.title}`, `Score: ${report.score}/100`, `URL: ${report.url || "Not provided"}`, `Generated: ${new Date().toISOString()}`, ""];
  flattenAuditRows(report).forEach((row) => lines.push(`[${row.severity.toUpperCase()}] ${row.sectionLabel}: ${row.title} — ${row.message}`));
  return createExportArtifact(lines.join("\n"), EXPORT_FORMAT.TEXT, options, { rowCount: report.items.length });
};

export const createExportArtifact = (content, format, options = {}, details = {}) => {
  const normalizedContent = limitText(content, EXPORT_LIMITS.MAX_BYTES * 2);
  const size = bytes(normalizedContent);
  const allowed = size <= asNumber(options.maxBytes, EXPORT_LIMITS.MAX_BYTES);
  const extension = format === EXPORT_FORMAT.MARKDOWN ? "md" : format;
  const filename = createExportFilename(options.filename || "url-bug-audit", extension);
  return { id: makeId("artifact"), format, filename, content: normalizedContent, bytes: size, allowed, status: allowed ? EXPORT_STATUS.READY : EXPORT_STATUS.BLOCKED, localOnly: options.localOnly !== false, createdAt: now(), details, warning: allowed ? "" : "Export exceeds the configured local size limit." };
};

export const createExportFilename = (base, extension) => {
  const safeBase = limitText(base, 120, "audit-export").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-|-$/g, "");
  const safeExtension = limitText(extension, 12, "txt").replace(/[^a-zA-Z0-9]/g, "");
  return `${safeBase || "audit-export"}-${new Date().toISOString().slice(0, 10)}.${safeExtension}`;
};

export const buildExport = (report, format = EXPORT_FORMAT.JSON, options = {}) => {
  const normalized = createAuditReport(report, options);
  if (format === EXPORT_FORMAT.CSV) return createCsvExport(normalized, options);
  if (format === EXPORT_FORMAT.MARKDOWN) return createMarkdownExport(normalized, options);
  if (format === EXPORT_FORMAT.TEXT) return createTextExport(normalized, options);
  return createJsonExport(normalized, options);
};

export const createExportPolicy = (options = {}) => ({
  localOnly: options.localOnly !== false,
  allowJson: options.allowJson !== false,
  allowCsv: options.allowCsv !== false,
  allowMarkdown: options.allowMarkdown !== false,
  allowText: options.allowText !== false,
  requirePrivacyReview: options.requirePrivacyReview !== false,
  requireAcknowledgement: Boolean(options.requireAcknowledgement),
  maxBytes: clamp(asNumber(options.maxBytes, EXPORT_LIMITS.MAX_BYTES), 1000, 2000000),
  includeValues: Boolean(options.includeValues),
  includeMetadata: options.includeMetadata !== false,
});

export const getAllowedFormats = (policy = {}) => [policy.allowJson !== false && EXPORT_FORMAT.JSON, policy.allowCsv !== false && EXPORT_FORMAT.CSV, policy.allowMarkdown !== false && EXPORT_FORMAT.MARKDOWN, policy.allowText !== false && EXPORT_FORMAT.TEXT].filter(Boolean);

export const validateExportRequest = (report, format, policy = {}, privacy = {}) => {
  const errors = [];
  if (!report || !report.items) errors.push({ code: "missing-report", message: "Audit report is not ready." });
  if (!getAllowedFormats(policy).includes(format)) errors.push({ code: "format-disabled", message: "This export format is disabled." });
  if (policy.localOnly !== false && report?.localOnly === false) errors.push({ code: "remote-report", message: "This report is not marked local-only." });
  if (policy.requirePrivacyReview && privacy.blocked) errors.push({ code: "privacy-blocked", message: "Resolve privacy findings before exporting." });
  if (policy.requireAcknowledgement && !privacy.acknowledged) errors.push({ code: "privacy-unacknowledged", message: "Acknowledge the privacy disclosure before exporting." });
  return { valid: errors.length === 0, errors };
};

export const createExportState = (options = {}) => ({
  status: EXPORT_STATUS.IDLE,
  format: asText(options.format, EXPORT_FORMAT.JSON),
  artifact: null,
  error: null,
  history: [],
  copiedAt: 0,
  downloadedAt: 0,
  localOnly: options.localOnly !== false,
  lastReportId: "",
  announcement: "Audit export is ready.",
});

export const exportReducer = (state, action = {}) => {
  const current = state || createExportState();
  switch (action.type) {
    case "prepare": return { ...current, status: EXPORT_STATUS.PREPARING, format: action.format || current.format, error: null, announcement: "Preparing local audit export." };
    case "ready": return { ...current, status: EXPORT_STATUS.READY, artifact: action.artifact, error: null, lastReportId: action.reportId || current.lastReportId, announcement: `Audit export ${action.artifact?.filename || "is ready"}.` };
    case "blocked": return { ...current, status: EXPORT_STATUS.BLOCKED, artifact: action.artifact || null, error: action.error, announcement: action.error?.message || "Export is blocked." };
    case "failed": return { ...current, status: EXPORT_STATUS.FAILED, error: action.error, announcement: action.error?.message || "Export failed." };
    case "downloaded": return { ...current, status: EXPORT_STATUS.DOWNLOADED, downloadedAt: now(), announcement: "Audit export downloaded locally.", history: [...current.history, { type: "downloaded", at: now(), filename: current.artifact?.filename || "" }].slice(-EXPORT_LIMITS.MAX_HISTORY) };
    case "copied": return { ...current, status: EXPORT_STATUS.COPIED, copiedAt: now(), announcement: "Audit export copied to the clipboard.", history: [...current.history, { type: "copied", at: now(), filename: current.artifact?.filename || "" }].slice(-EXPORT_LIMITS.MAX_HISTORY) };
    case "reset": return createExportState({ localOnly: current.localOnly, format: current.format });
    default: return current;
  }
};

export const createExportController = (options = {}) => {
  let state = createExportState(options);
  const policy = createExportPolicy(options);
  const listeners = new Set();
  let destroyed = false;
  const emit = (action) => listeners.forEach((listener) => { try { listener({ action, state: clone(state), notice: createExportNotice(state) }); } catch { /* isolate subscribers */ } });
  const dispatch = (action) => { if (destroyed) return state; state = exportReducer(state, action); emit(action); return state; };
  const prepare = (report, format, privacy = {}) => {
    dispatch({ type: "prepare", format });
    const request = validateExportRequest(report, format, policy, privacy);
    if (!request.valid) return dispatch({ type: "blocked", error: request.errors[0] });
    try { const artifact = buildExport(report, format, { ...policy, localOnly: true }); return artifact.allowed ? dispatch({ type: "ready", artifact, reportId: report.id }) : dispatch({ type: "blocked", artifact, error: { code: "size-limit", message: artifact.warning } }); } catch (error) { return dispatch({ type: "failed", error: { code: "build-failed", message: asText(error?.message, "Could not build export.") } }); }
  };
  const subscribe = (listener) => { if (typeof listener !== "function") return () => {}; listeners.add(listener); return () => listeners.delete(listener); };
  const getState = () => clone(state);
  const reset = () => dispatch({ type: "reset" });
  const destroy = () => { destroyed = true; listeners.clear(); };
  return { getState, dispatch, prepare, subscribe, reset, destroy, policy };
};

export const createExportNotice = (state) => ({
  visible: state.status !== EXPORT_STATUS.IDLE,
  status: state.status,
  tone: state.status === EXPORT_STATUS.BLOCKED || state.status === EXPORT_STATUS.FAILED ? "danger" : state.status === EXPORT_STATUS.READY ? "success" : "info",
  label: state.status === EXPORT_STATUS.READY ? "Ready" : state.status === EXPORT_STATUS.DOWNLOADED ? "Downloaded" : state.status === EXPORT_STATUS.COPIED ? "Copied" : state.status === EXPORT_STATUS.BLOCKED ? "Blocked" : state.status === EXPORT_STATUS.FAILED ? "Failed" : "Preparing",
  message: state.error?.message || state.announcement,
  filename: state.artifact?.filename || "",
  canDownload: state.status === EXPORT_STATUS.READY || state.status === EXPORT_STATUS.COPIED || state.status === EXPORT_STATUS.DOWNLOADED,
  canCopy: Boolean(state.artifact?.content),
});

export const createExportButtonProps = (state, handlers = {}) => ({ type: "button", disabled: !state.artifact?.allowed || state.status === EXPORT_STATUS.PREPARING, "aria-busy": state.status === EXPORT_STATUS.PREPARING, "aria-label": `Download ${state.artifact?.filename || "audit export"}`, onClick: handlers.onDownload, children: "Download local audit" });
export const createCopyButtonProps = (state, handlers = {}) => ({ type: "button", disabled: !state.artifact?.content, "aria-label": "Copy audit export", onClick: handlers.onCopy, children: "Copy report" });
export const createFormatOptionProps = (format, selected, policy = {}, onChange) => ({ value: format, checked: format === selected, disabled: !getAllowedFormats(policy).includes(format), onChange: () => onChange?.(format), "data-export-format": format });

export const createDownloadDescriptor = (artifact) => ({ filename: artifact.filename, mimeType: artifact.format === EXPORT_FORMAT.JSON ? "application/json" : artifact.format === EXPORT_FORMAT.CSV ? "text/csv" : artifact.format === EXPORT_FORMAT.MARKDOWN ? "text/markdown" : "text/plain", content: artifact.content, size: artifact.bytes, localOnly: artifact.localOnly });

export const triggerLocalDownload = (artifact) => {
  if (!artifact?.allowed) return { ok: false, error: { code: "not-ready", message: "Export is not ready." } };
  if (typeof document === "undefined" || typeof Blob === "undefined" || typeof URL === "undefined") return { ok: false, error: { code: "browser-unavailable", message: "Downloads are unavailable in this environment." } };
  try {
    const descriptor = createDownloadDescriptor(artifact);
    const blob = new Blob([descriptor.content], { type: descriptor.mimeType });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = descriptor.filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 0);
    return { ok: true, descriptor };
  } catch (error) { return { ok: false, error: { code: "download-failed", message: asText(error?.message, "Could not start download.") } }; }
};

export const copyExportToClipboard = async (artifact) => {
  if (!artifact?.content) return { ok: false, error: { code: "empty-export", message: "There is no export content to copy." } };
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) return { ok: false, error: { code: "clipboard-unavailable", message: "Clipboard access is unavailable." } };
  try { await navigator.clipboard.writeText(artifact.content); return { ok: true, copiedAt: now() }; } catch (error) { return { ok: false, error: { code: "clipboard-failed", message: asText(error?.message, "Could not copy export.") } }; }
};

export const createAuditReportFromSections = (sections = {}, options = {}) => createAuditReport(sections, options);
export const createAuditReportFromChecklist = (items = [], options = {}) => createAuditReport({ checklist: items.map((item) => ({ ...item, passed: item.complete, severity: item.complete ? AUDIT_SEVERITY.INFO : AUDIT_SEVERITY.WARNING })) }, options);
export const createAuditReportFromPrivacy = (privacy = {}, options = {}) => createAuditReport({ privacy: (privacy.findings || []).map((item) => ({ ...item, passed: item.resolved || privacy.decisions?.[item.id], severity: item.level || AUDIT_SEVERITY.WARNING, recommendation: item.guidance })) }, options);

export const mergeAuditReports = (reports = [], options = {}) => {
  const valid = reports.filter(Boolean).map((report) => createAuditReport(report, options));
  const sections = {};
  valid.forEach((report) => report.sections.forEach((section) => { sections[section.id] = [...(sections[section.id] || []), ...section.items]; }));
  return createAuditReport({ id: makeId("merged-audit"), title: options.title || "Combined URL audit", url: valid.find((report) => report.url)?.url || "", ...sections }, options);
};

export const filterAuditItems = (report, filters = {}) => report.items.filter((item) => (!filters.section || item.section === filters.section) && (!filters.severity || item.severity === filters.severity) && (!filters.passed || item.passed === filters.passed) && (!filters.query || `${item.title} ${item.message}`.toLowerCase().includes(asText(filters.query).toLowerCase())));
export const sortAuditItems = (items = [], direction = "desc") => [...items].sort((left, right) => { const difference = (AUDIT_SEVERITY_WEIGHT[right.severity] || 0) - (AUDIT_SEVERITY_WEIGHT[left.severity] || 0); return direction === "asc" ? -difference : difference; });
export const getSectionStats = (report, sectionId) => { const items = report.items.filter((item) => item.section === sectionId); return { section: sectionId, total: items.length, passed: items.filter((item) => item.passed).length, warnings: items.filter((item) => item.severity === AUDIT_SEVERITY.WARNING).length, errors: items.filter((item) => [AUDIT_SEVERITY.ERROR, AUDIT_SEVERITY.BLOCKED].includes(item.severity)).length, score: calculateAuditScore(items) }; };

export const createAuditTableProps = (report, filters = {}, handlers = {}) => ({ role: "table", "aria-label": `${report.title} audit results`, rows: sortAuditItems(filterAuditItems(report, filters), filters.direction), onRowSelect: handlers.onRowSelect, columns: ["section", "title", "severity", "message", "recommendation"] });
export const createAuditRowProps = (item, handlers = {}) => ({ role: "row", "data-severity": item.severity, "data-passed": item.passed, tabIndex: 0, onClick: () => handlers.onSelect?.(item), onKeyDown: (event) => { if (event.key === "Enter" || event.key === " ") handlers.onSelect?.(item); } });

export const serializeAuditReport = (report) => safeJson({ exportVersion: 1, report: createAuditReport(report), exportedAt: now() });
export const restoreAuditReport = (serialized, options = {}) => { try { const parsed = typeof serialized === "string" ? JSON.parse(serialized) : serialized; return createAuditReport(parsed.report || parsed, options); } catch { return createAuditReport({}, options); } };
export const getAuditHistoryLabel = (entry) => `${entry.format?.toUpperCase() || "EXPORT"} ${entry.status || "created"} ${entry.at ? new Date(entry.at).toLocaleString() : ""}`.trim();
export const appendExportHistory = (state, artifact, status) => ({ ...state, history: [...state.history, { id: makeId("history"), format: artifact?.format || "", filename: artifact?.filename || "", bytes: artifact?.bytes || 0, status, at: now(), localOnly: true }].slice(-EXPORT_LIMITS.MAX_HISTORY) });
export const getExportHistorySummary = (state) => ({ total: state.history.length, downloads: state.history.filter((item) => item.status === "downloaded").length, copies: state.history.filter((item) => item.status === "copied").length, bytes: state.history.reduce((total, item) => total + asNumber(item.bytes, 0), 0) });
export const createExportDebugSnapshot = (state, report) => ({ state: clone(state), report: createAuditSummary(report), notice: createExportNotice(state), history: getExportHistorySummary(state), artifact: state.artifact ? { ...state.artifact, content: undefined } : null });

const auditExportReporting = {
  EXPORT_FORMAT,
  EXPORT_STATUS,
  EXPORT_LIMITS,
  AUDIT_SECTIONS,
  AUDIT_SEVERITY,
  normalizeAuditItem,
  normalizeAuditSection,
  createAuditReport,
  createAuditSummary,
  calculateAuditScore,
  createJsonExport,
  createCsvExport,
  createMarkdownExport,
  createTextExport,
  buildExport,
  createExportPolicy,
  validateExportRequest,
  createExportState,
  exportReducer,
  createExportController,
  createExportNotice,
  createDownloadDescriptor,
  triggerLocalDownload,
  copyExportToClipboard,
  createAuditReportFromSections,
  createAuditReportFromChecklist,
  createAuditReportFromPrivacy,
  mergeAuditReports,
  filterAuditItems,
  sortAuditItems,
  getSectionStats,
  createAuditTableProps,
  createAuditRowProps,
  serializeAuditReport,
  restoreAuditReport,
  appendExportHistory,
  createExportDebugSnapshot,
};

export default auditExportReporting;
