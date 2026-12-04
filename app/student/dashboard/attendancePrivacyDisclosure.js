"use client";

export const PRIVACY_LEVEL = Object.freeze({
  CLEAR: "clear",
  REVIEW: "review",
  SENSITIVE: "sensitive",
  BLOCKED: "blocked",
});

export const PRIVACY_CATEGORY = Object.freeze({
  CREDENTIAL: "credential",
  PERSONAL: "personal",
  FINANCIAL: "financial",
  SESSION: "session",
  TRACKING: "tracking",
  INTERNAL: "internal",
  CONTENT: "content",
  UNKNOWN: "unknown",
});

export const PRIVACY_ACTION = Object.freeze({
  REVIEW: "review",
  REDACT: "redact",
  REMOVE: "remove",
  KEEP: "keep",
  COPY_SAFE: "copy-safe",
  EXPORT: "export",
  SUBMIT: "submit",
});

export const PRIVACY_LIMITS = Object.freeze({
  MAX_VALUE_LENGTH: 6000,
  MAX_URL_LENGTH: 12000,
  MAX_FIELDS: 80,
  MAX_FINDINGS: 120,
  MAX_NOTICE_LENGTH: 600,
  MAX_EXPORT_BYTES: 200000,
  MAX_HISTORY: 30,
});

const isObject = (value) => value !== null && typeof value === "object";
const isPlainObject = (value) => isObject(value) && !Array.isArray(value);
const asText = (value, fallback = "") => value === null || value === undefined ? fallback : String(value);
const asNumber = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const asBool = (value, fallback = false) => value === undefined ? fallback : Boolean(value);
const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
const now = () => Date.now();
const makeId = (prefix = "privacy") => `${prefix}-${now()}-${Math.random().toString(36).slice(2, 9)}`;
const limitText = (value, limit, fallback = "") => asText(value, fallback).slice(0, limit);
const clone = (value) => {
  if (typeof structuredClone === "function") {
    try { return structuredClone(value); } catch { /* fallback below */ }
  }
  try { return JSON.parse(JSON.stringify(value)); } catch { return value; }
};
const unique = (values) => [...new Set(values.filter(Boolean))];
const safeJson = (value) => { try { return JSON.stringify(value); } catch { return ""; } };
const bytes = (value) => {
  const source = asText(value);
  if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(source).length;
  return source.length;
};

export const PRIVACY_RULES = Object.freeze([
  { id: "password", category: PRIVACY_CATEGORY.CREDENTIAL, level: PRIVACY_LEVEL.BLOCKED, label: "Password", patterns: [/password/i, /passwd/i, /pwd/i], guidance: "Remove passwords before sharing this URL or report." },
  { id: "secret", category: PRIVACY_CATEGORY.CREDENTIAL, level: PRIVACY_LEVEL.BLOCKED, label: "Secret", patterns: [/secret/i, /client_secret/i, /app_secret/i], guidance: "Remove secrets and rotate them if they were exposed." },
  { id: "token", category: PRIVACY_CATEGORY.CREDENTIAL, level: PRIVACY_LEVEL.BLOCKED, label: "Access token", patterns: [/token/i, /access_token/i, /refresh_token/i, /id_token/i], guidance: "Remove tokens before submitting the report." },
  { id: "api-key", category: PRIVACY_CATEGORY.CREDENTIAL, level: PRIVACY_LEVEL.BLOCKED, label: "API key", patterns: [/api[_-]?key/i, /apikey/i, /x-api-key/i], guidance: "Remove API keys and replace them if necessary." },
  { id: "authorization", category: PRIVACY_CATEGORY.CREDENTIAL, level: PRIVACY_LEVEL.BLOCKED, label: "Authorization", patterns: [/authorization/i, /bearer/i, /basic_auth/i], guidance: "Do not include authorization headers or credentials." },
  { id: "email", category: PRIVACY_CATEGORY.PERSONAL, level: PRIVACY_LEVEL.REVIEW, label: "Email address", patterns: [/^email$/i, /email_address/i, /user_email/i], guidance: "Confirm that the email is necessary and belongs in the report." },
  { id: "phone", category: PRIVACY_CATEGORY.PERSONAL, level: PRIVACY_LEVEL.REVIEW, label: "Phone number", patterns: [/phone/i, /mobile/i, /telephone/i], guidance: "Remove personal phone numbers unless required for support." },
  { id: "name", category: PRIVACY_CATEGORY.PERSONAL, level: PRIVACY_LEVEL.REVIEW, label: "Personal name", patterns: [/full_name/i, /first_name/i, /last_name/i, /^name$/i], guidance: "Use a role or test account label where possible." },
  { id: "address", category: PRIVACY_CATEGORY.PERSONAL, level: PRIVACY_LEVEL.REVIEW, label: "Address", patterns: [/address/i, /street/i, /postal/i, /zip/i], guidance: "Remove personal address details from the report." },
  { id: "credit-card", category: PRIVACY_CATEGORY.FINANCIAL, level: PRIVACY_LEVEL.BLOCKED, label: "Payment card", patterns: [/card_number/i, /credit_card/i, /debit_card/i, /cvv/i, /cvc/i], guidance: "Never submit payment card information." },
  { id: "bank", category: PRIVACY_CATEGORY.FINANCIAL, level: PRIVACY_LEVEL.BLOCKED, label: "Bank information", patterns: [/bank_account/i, /iban/i, /routing_number/i, /account_number/i], guidance: "Never submit bank account details." },
  { id: "session", category: PRIVACY_CATEGORY.SESSION, level: PRIVACY_LEVEL.BLOCKED, label: "Session identifier", patterns: [/session/i, /sessionid/i, /sid/i, /cookie/i], guidance: "Remove session identifiers and cookies." },
  { id: "tracking", category: PRIVACY_CATEGORY.TRACKING, level: PRIVACY_LEVEL.REVIEW, label: "Tracking identifier", patterns: [/utm_/i, /tracking/i, /analytics/i, /gclid/i, /fbclid/i], guidance: "Remove tracking values unless they are needed to reproduce the bug." },
  { id: "internal-host", category: PRIVACY_CATEGORY.INTERNAL, level: PRIVACY_LEVEL.REVIEW, label: "Internal host", patterns: [/localhost/i, /127\.0\.0\.1/i, /\.internal$/i, /\.local$/i], guidance: "Confirm that the internal hostname can be shared." },
  { id: "debug", category: PRIVACY_CATEGORY.INTERNAL, level: PRIVACY_LEVEL.REVIEW, label: "Debug data", patterns: [/debug/i, /stacktrace/i, /trace_id/i, /request_id/i], guidance: "Keep only identifiers that support investigation." },
  { id: "free-text-secret", category: PRIVACY_CATEGORY.CREDENTIAL, level: PRIVACY_LEVEL.BLOCKED, label: "Possible credential", patterns: [/sk-[a-z0-9]{12,}/i, /ghp_[a-z0-9]{20,}/i, /AIza[a-z0-9_-]{20,}/i], guidance: "Remove the detected credential-like value." },
]);

export const findPrivacyRule = (key, value = "") => {
  const source = `${asText(key)} ${asText(value)}`;
  return PRIVACY_RULES.find((rule) => rule.patterns.some((pattern) => pattern.test(source))) || null;
};

export const classifyPrivacyLevel = (findings = []) => {
  if (findings.some((finding) => finding.level === PRIVACY_LEVEL.BLOCKED)) return PRIVACY_LEVEL.BLOCKED;
  if (findings.some((finding) => finding.level === PRIVACY_LEVEL.SENSITIVE)) return PRIVACY_LEVEL.SENSITIVE;
  if (findings.some((finding) => finding.level === PRIVACY_LEVEL.REVIEW)) return PRIVACY_LEVEL.REVIEW;
  return PRIVACY_LEVEL.CLEAR;
};

export const classifyValue = (key, value = "") => {
  const rule = findPrivacyRule(key, value);
  if (rule) return { level: rule.level, category: rule.category, ruleId: rule.id, label: rule.label, guidance: rule.guidance };
  return { level: PRIVACY_LEVEL.CLEAR, category: PRIVACY_CATEGORY.UNKNOWN, ruleId: "", label: "No obvious sensitive data", guidance: "Review the value before sharing." };
};

export const redactValue = (value, options = {}) => {
  const source = asText(value);
  if (!source) return "";
  const replacement = asText(options.replacement, "[redacted]");
  const keepStart = clamp(asNumber(options.keepStart, 0), 0, 10);
  const keepEnd = clamp(asNumber(options.keepEnd, 0), 0, 10);
  if (source.length <= keepStart + keepEnd) return replacement;
  return `${source.slice(0, keepStart)}${replacement}${keepEnd ? source.slice(-keepEnd) : ""}`;
};

export const maskValue = (value, options = {}) => redactValue(value, { ...options, replacement: asText(options.replacement, "••••") });

export const inspectText = (textValue, source = "text") => {
  const value = limitText(textValue, PRIVACY_LIMITS.MAX_VALUE_LENGTH);
  const findings = [];
  PRIVACY_RULES.forEach((rule) => {
    rule.patterns.forEach((pattern) => {
      const match = value.match(pattern);
      if (match) findings.push({ id: makeId("finding"), source, key: source, value: redactValue(match[0], { keepStart: 2, keepEnd: 2 }), ruleId: rule.id, category: rule.category, level: rule.level, label: rule.label, guidance: rule.guidance, index: match.index ?? -1 });
    });
  });
  return dedupeFindings(findings);
};

export const dedupeFindings = (findings = []) => {
  const seen = new Set();
  return findings.filter((finding) => {
    const key = `${finding.source}:${finding.ruleId}:${finding.index}:${finding.label}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, PRIVACY_LIMITS.MAX_FINDINGS);
};

export const inspectField = (key, value, options = {}) => {
  const source = limitText(key, 160, "field");
  const raw = limitText(value, PRIVACY_LIMITS.MAX_VALUE_LENGTH);
  const classification = classifyValue(source, raw);
  const findings = [...inspectText(raw, source)];
  if (classification.ruleId && findings.length === 0) findings.push({ id: makeId("finding"), source, key: source, value: redactValue(raw, { keepStart: 2, keepEnd: 2 }), ruleId: classification.ruleId, category: classification.category, level: classification.level, label: classification.label, guidance: classification.guidance, index: -1 });
  return { key: source, value: raw, classification, findings: dedupeFindings(findings), reviewed: bool(options.reviewed, false), action: asText(options.action, "") };
};

export const inspectObject = (object, options = {}, prefix = "") => {
  const source = isPlainObject(object) ? object : {};
  const fields = [];
  Object.entries(source).slice(0, PRIVACY_LIMITS.MAX_FIELDS).forEach(([key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (isPlainObject(value)) fields.push(...inspectObject(value, options, fullKey));
    else if (Array.isArray(value)) value.slice(0, 20).forEach((item, index) => {
      if (isPlainObject(item)) fields.push(...inspectObject(item, options, `${fullKey}[${index}]`));
      else fields.push(inspectField(`${fullKey}[${index}]`, item, options));
    });
    else fields.push(inspectField(fullKey, value, options));
  });
  return fields;
};

export const parseUrlParts = (url) => {
  const raw = limitText(url, PRIVACY_LIMITS.MAX_URL_LENGTH);
  try {
    const parsed = new URL(raw);
    return { raw, valid: true, protocol: parsed.protocol, hostname: parsed.hostname, pathname: parsed.pathname, search: parsed.search, hash: parsed.hash, username: parsed.username, password: parsed.password, params: [...parsed.searchParams.entries()] };
  } catch {
    return { raw, valid: false, protocol: "", hostname: "", pathname: "", search: "", hash: "", username: "", password: "", params: [] };
  }
};

export const inspectUrl = (url, options = {}) => {
  const parts = parseUrlParts(url);
  const findings = [];
  const push = (key, value, rule, location = key) => findings.push({ id: makeId("url-finding"), source: "url", key, location, value: redactValue(value, { keepStart: 2, keepEnd: 2 }), ruleId: rule.id, category: rule.category, level: rule.level, label: rule.label, guidance: rule.guidance, action: "" });
  if (!parts.valid) {
    if (asText(url).trim()) findings.push({ id: makeId("url-finding"), source: "url", key: "url", location: "url", value: "Invalid URL", ruleId: "invalid-url", category: PRIVACY_CATEGORY.UNKNOWN, level: PRIVACY_LEVEL.REVIEW, label: "URL needs review", guidance: "Confirm the URL is complete before sharing." });
    return { parts, findings, level: classifyPrivacyLevel(findings), safe: false };
  }
  if (parts.username || parts.password) push("credentials", `${parts.username}:${parts.password}`, PRIVACY_RULES.find((rule) => rule.id === "authorization"), "userinfo");
  parts.params.forEach(([key, value]) => { const rule = findPrivacyRule(key, value); if (rule) push(key, value, rule, `query.${key}`); });
  const pathRule = findPrivacyRule(parts.pathname, parts.pathname);
  if (pathRule) push("pathname", parts.pathname, pathRule, "pathname");
  findings.push(...inspectText(parts.hash, "fragment"));
  const all = dedupeFindings(findings);
  return { parts, findings: all, level: classifyPrivacyLevel(all), safe: all.every((finding) => finding.level !== PRIVACY_LEVEL.BLOCKED), requiresReview: all.length > 0 || Boolean(options.alwaysReview) };
};

export const createDisclosureText = (context = {}) => {
  const mode = asText(context.mode, "report");
  const localOnly = asBool(context.localOnly, true);
  const hasFindings = asNumber(context.findingCount, 0) > 0;
  const base = mode === "export" ? "This export may contain information from your bug report." : "Review the information before sharing your bug report.";
  const storage = localOnly ? "Drafts are stored locally in this browser until you remove them." : "This report may be sent to the configured bug-tracking service.";
  const warning = hasFindings ? "Sensitive-looking values were detected and need your review." : "Do not include passwords, tokens, payment details, or private session data.";
  return limitText(`${base} ${storage} ${warning}`, PRIVACY_LIMITS.MAX_NOTICE_LENGTH);
};

export const createPrivacyDisclosure = (options = {}) => ({
  id: limitText(options.id, 120, "privacy-disclosure"),
  mode: limitText(options.mode, 40, "report"),
  title: limitText(options.title, 160, "Privacy review"),
  text: createDisclosureText(options),
  localOnly: asBool(options.localOnly, true),
  visible: options.visible !== false,
  expanded: asBool(options.expanded, false),
  acknowledged: asBool(options.acknowledged, false),
  requiresAcknowledgement: asBool(options.requiresAcknowledgement, false),
  updatedAt: now(),
});

export const createPrivacyState = (options = {}) => ({
  level: PRIVACY_LEVEL.CLEAR,
  findings: [],
  fields: [],
  acknowledged: false,
  redactions: {},
  decisions: {},
  disclosure: createPrivacyDisclosure(options),
  lastScanAt: 0,
  scanCount: 0,
  history: [],
  dirty: false,
});

export const scanPrivacy = (input = {}, options = {}) => {
  const source = isPlainObject(input) ? input : { value: input };
  const fields = inspectObject(source, options);
  const urlField = source.url ? inspectUrl(source.url, options) : null;
  const urlFindings = urlField?.findings || [];
  const allFindings = dedupeFindings([...fields.flatMap((field) => field.findings), ...urlFindings]);
  return { fields, url: urlField, findings: allFindings, level: classifyPrivacyLevel(allFindings), safe: allFindings.every((finding) => finding.level !== PRIVACY_LEVEL.BLOCKED), requiresReview: allFindings.length > 0 || options.alwaysReview === true, scannedAt: now() };
};

export const getFindingCounts = (findings = []) => findings.reduce((counts, finding) => { counts.total += 1; counts[finding.level] = (counts[finding.level] || 0) + 1; counts.categories[finding.category] = (counts.categories[finding.category] || 0) + 1; return counts; }, { total: 0, clear: 0, review: 0, sensitive: 0, blocked: 0, categories: {} });

export const createPrivacySummary = (stateOrScan = {}) => {
  const findings = Array.isArray(stateOrScan.findings) ? stateOrScan.findings : [];
  const counts = getFindingCounts(findings);
  return { level: stateOrScan.level || classifyPrivacyLevel(findings), label: getPrivacyLevelLabel(stateOrScan.level || classifyPrivacyLevel(findings)), tone: getPrivacyTone(stateOrScan.level || classifyPrivacyLevel(findings)), total: counts.total, blocked: counts.blocked, review: counts.review + counts.sensitive, safe: counts.blocked === 0, requiresAcknowledgement: counts.total > 0, counts };
};

export const getPrivacyLevelLabel = (level) => ({ [PRIVACY_LEVEL.CLEAR]: "No obvious sensitive data", [PRIVACY_LEVEL.REVIEW]: "Review before sharing", [PRIVACY_LEVEL.SENSITIVE]: "Sensitive data detected", [PRIVACY_LEVEL.BLOCKED]: "Remove sensitive data" }[level] || "Privacy review needed");
export const getPrivacyTone = (level) => ({ [PRIVACY_LEVEL.CLEAR]: "success", [PRIVACY_LEVEL.REVIEW]: "warning", [PRIVACY_LEVEL.SENSITIVE]: "danger", [PRIVACY_LEVEL.BLOCKED]: "danger" }[level] || "warning");
export const getCategoryLabel = (category) => ({ [PRIVACY_CATEGORY.CREDENTIAL]: "Credentials", [PRIVACY_CATEGORY.PERSONAL]: "Personal data", [PRIVACY_CATEGORY.FINANCIAL]: "Financial data", [PRIVACY_CATEGORY.SESSION]: "Session data", [PRIVACY_CATEGORY.TRACKING]: "Tracking data", [PRIVACY_CATEGORY.INTERNAL]: "Internal data", [PRIVACY_CATEGORY.CONTENT]: "Report content", [PRIVACY_CATEGORY.UNKNOWN]: "Other" }[category] || "Other");

export const applyFindingDecision = (state, findingId, action) => {
  const finding = state.findings.find((item) => item.id === findingId);
  if (!finding) return state;
  const decisions = { ...state.decisions, [findingId]: action };
  const redactions = { ...state.redactions };
  if (action === PRIVACY_ACTION.REDACT || action === PRIVACY_ACTION.REMOVE) redactions[findingId] = redactValue(finding.value, { keepStart: action === PRIVACY_ACTION.REDACT ? 2 : 0, keepEnd: action === PRIVACY_ACTION.REDACT ? 2 : 0 });
  return { ...state, decisions, redactions, acknowledged: false, dirty: true, history: [...state.history, { id: makeId("privacy-event"), type: action, findingId, at: now() }].slice(-PRIVACY_LIMITS.MAX_HISTORY) };
};

export const acknowledgePrivacy = (state, options = {}) => ({ ...state, acknowledged: true, disclosure: { ...state.disclosure, acknowledged: true, expanded: false, updatedAt: now() }, dirty: false, history: [...state.history, { id: makeId("privacy-event"), type: "acknowledge", at: now(), mode: options.mode || state.disclosure.mode }].slice(-PRIVACY_LIMITS.MAX_HISTORY) });
export const toggleDisclosure = (state, expanded) => ({ ...state, disclosure: { ...state.disclosure, expanded: expanded === undefined ? !state.disclosure.expanded : Boolean(expanded), updatedAt: now() } });
export const resetPrivacyState = (state) => ({ ...createPrivacyState(state.disclosure), history: [...state.history, { id: makeId("privacy-event"), type: "reset", at: now() }].slice(-PRIVACY_LIMITS.MAX_HISTORY) });

export const getResolvedFinding = (state, finding) => ({ ...finding, decision: state.decisions[finding.id] || "", redactedValue: state.redactions[finding.id] || redactValue(finding.value), resolved: Boolean(state.decisions[finding.id]) });
export const getUnresolvedFindings = (state) => state.findings.map((finding) => getResolvedFinding(state, finding)).filter((finding) => !finding.resolved);
export const hasBlockedUnresolvedFindings = (state) => getUnresolvedFindings(state).some((finding) => finding.level === PRIVACY_LEVEL.BLOCKED);
export const canSubmitWithPrivacy = (state, options = {}) => !hasBlockedUnresolvedFindings(state) && (!options.requireAcknowledgement || state.acknowledged);

export const redactObject = (input, state, options = {}, path = "") => {
  if (Array.isArray(input)) return input.map((item, index) => redactObject(item, state, options, `${path}[${index}]`));
  if (!isPlainObject(input)) return input;
  const output = {};
  Object.entries(input).forEach(([key, value]) => {
    const fullKey = path ? `${path}.${key}` : key;
    const field = state.fields.find((item) => item.key === fullKey || item.key === key);
    if (field?.findings?.length) {
      const blocked = field.findings.some((finding) => state.decisions[finding.id] === PRIVACY_ACTION.REMOVE || state.decisions[finding.id] === PRIVACY_ACTION.REDACT);
      output[key] = blocked ? redactValue(value, { keepStart: options.keepStart ?? 2, keepEnd: options.keepEnd ?? 2 }) : value;
    } else output[key] = redactObject(value, state, options, fullKey);
  });
  return output;
};

export const createSafeCopy = (payload, state, options = {}) => {
  const copied = redactObject(payload, state, options);
  return { payload: copied, json: safeJson(copied), bytes: bytes(safeJson(copied)), redactedCount: Object.keys(state.redactions).length, createdAt: now() };
};

export const createPrivacyExport = (payload, state, options = {}) => {
  const safe = createSafeCopy(payload, state, options);
  const exportData = { version: 1, exportedAt: new Date().toISOString(), purpose: limitText(options.purpose, 160, "bug-report-privacy-review"), disclosure: state.disclosure.text, data: safe.payload };
  const json = safeJson(exportData);
  return { ...safe, json, bytes: bytes(json), allowed: bytes(json) <= PRIVACY_LIMITS.MAX_EXPORT_BYTES, data: exportData };
};

export const createPrivacyNoticeProps = (state, handlers = {}) => ({
  role: "status",
  "aria-live": "polite",
  "data-privacy-level": state.level,
  "data-privacy-tone": getPrivacyTone(state.level),
  children: createDisclosureText({ ...state.disclosure, findingCount: state.findings.length }),
  onClick: handlers.onToggle,
});

export const createFindingProps = (finding, state, handlers = {}) => {
  const resolved = getResolvedFinding(state, finding);
  return { id: `privacy-${finding.id}`, role: "listitem", "data-level": finding.level, "data-category": finding.category, "aria-label": `${finding.label}: ${resolved.decision || "needs review"}`, onReview: () => handlers.onReview?.(finding), onRedact: () => handlers.onDecision?.(finding, PRIVACY_ACTION.REDACT), onRemove: () => handlers.onDecision?.(finding, PRIVACY_ACTION.REMOVE) };
};

export const createConsentProps = (state, handlers = {}) => ({ type: "checkbox", checked: state.acknowledged, disabled: hasBlockedUnresolvedFindings(state), onChange: (event) => handlers.onChange?.(event.target.checked), "aria-describedby": "privacy-disclosure-text" });

export const createPrivacyReducer = (options = {}) => {
  const initial = createPrivacyState(options);
  return (state = initial, action = {}) => {
    switch (action.type) {
      case "scan": { const result = scanPrivacy(action.payload, options); return { ...state, ...result, disclosure: createPrivacyDisclosure({ ...options, findingCount: result.findings.length }), lastScanAt: result.scannedAt, scanCount: state.scanCount + 1, acknowledged: false, dirty: false }; }
      case "decision": return applyFindingDecision(state, action.findingId, action.action);
      case "acknowledge": return acknowledgePrivacy(state, options);
      case "toggle": return toggleDisclosure(state, action.expanded);
      case "reset": return resetPrivacyState(state);
      default: return state;
    }
  };
};

export const createPrivacyController = (options = {}) => {
  let state = createPrivacyState(options);
  const reducer = createPrivacyReducer(options);
  const listeners = new Set();
  let destroyed = false;
  const dispatch = (action) => {
    if (destroyed) return state;
    state = reducer(state, action);
    listeners.forEach((listener) => { try { listener({ action, state: clone(state), summary: createPrivacySummary(state) }); } catch { /* isolate subscribers */ } });
    return state;
  };
  const scan = (payload) => dispatch({ type: "scan", payload });
  const decide = (findingId, action) => dispatch({ type: "decision", findingId, action });
  const acknowledge = () => dispatch({ type: "acknowledge" });
  const subscribe = (listener) => { if (typeof listener !== "function") return () => {}; listeners.add(listener); return () => listeners.delete(listener); };
  const getState = () => clone(state);
  const destroy = () => { destroyed = true; listeners.clear(); };
  return { getState, dispatch, scan, decide, acknowledge, subscribe, destroy };
};

export const createPrivacyMetrics = (state) => {
  const summary = createPrivacySummary(state);
  const resolved = state.findings.filter((finding) => Boolean(state.decisions[finding.id])).length;
  return { ...summary, resolved, unresolved: state.findings.length - resolved, scanCount: state.scanCount, acknowledged: state.acknowledged, redactionCount: Object.keys(state.redactions).length, historyCount: state.history.length };
};

export const serializePrivacyState = (state) => safeJson({ version: 1, exportedAt: now(), state: { ...state, fields: state.fields.slice(0, PRIVACY_LIMITS.MAX_FIELDS), findings: state.findings.slice(0, PRIVACY_LIMITS.MAX_FINDINGS), history: state.history.slice(-PRIVACY_LIMITS.MAX_HISTORY) } });
export const restorePrivacyState = (serialized, options = {}) => { try { const parsed = typeof serialized === "string" ? JSON.parse(serialized) : serialized; return { ...createPrivacyState(options), ...(isPlainObject(parsed?.state) ? parsed.state : {}) }; } catch { return createPrivacyState(options); } };

export const buildPrivacyChecklist = (state) => [
  { id: "credentials", label: "No passwords, tokens, or API keys", complete: !state.findings.some((finding) => finding.category === PRIVACY_CATEGORY.CREDENTIAL && !state.decisions[finding.id]) },
  { id: "personal", label: "Personal information reviewed", complete: !state.findings.some((finding) => finding.category === PRIVACY_CATEGORY.PERSONAL && !state.decisions[finding.id]) },
  { id: "financial", label: "Payment information removed", complete: !state.findings.some((finding) => finding.category === PRIVACY_CATEGORY.FINANCIAL && !state.decisions[finding.id]) },
  { id: "session", label: "Session and tracking values reviewed", complete: !state.findings.some((finding) => [PRIVACY_CATEGORY.SESSION, PRIVACY_CATEGORY.TRACKING].includes(finding.category) && !state.decisions[finding.id]) },
  { id: "acknowledge", label: "Privacy disclosure acknowledged", complete: state.acknowledged },
];

export const getPrivacyProgress = (state) => { const checklist = buildPrivacyChecklist(state); return { completed: checklist.filter((item) => item.complete).length, total: checklist.length, percent: Math.round((checklist.filter((item) => item.complete).length / checklist.length) * 100), checklist }; };
export const createPrivacyDebugSnapshot = (state) => ({ summary: createPrivacySummary(state), metrics: createPrivacyMetrics(state), progress: getPrivacyProgress(state), unresolved: getUnresolvedFindings(state), serializedBytes: bytes(serializePrivacyState(state)) });

const privacyDisclosure = {
  PRIVACY_LEVEL,
  PRIVACY_CATEGORY,
  PRIVACY_ACTION,
  PRIVACY_RULES,
  PRIVACY_LIMITS,
  findPrivacyRule,
  classifyPrivacyLevel,
  classifyValue,
  redactValue,
  maskValue,
  inspectText,
  inspectField,
  inspectObject,
  inspectUrl,
  createDisclosureText,
  createPrivacyDisclosure,
  createPrivacyState,
  scanPrivacy,
  createPrivacySummary,
  applyFindingDecision,
  acknowledgePrivacy,
  resetPrivacyState,
  getUnresolvedFindings,
  canSubmitWithPrivacy,
  redactObject,
  createSafeCopy,
  createPrivacyExport,
  createPrivacyNoticeProps,
  createFindingProps,
  createConsentProps,
  createPrivacyReducer,
  createPrivacyController,
  createPrivacyMetrics,
  serializePrivacyState,
  restorePrivacyState,
  buildPrivacyChecklist,
  getPrivacyProgress,
  createPrivacyDebugSnapshot,
};

export default privacyDisclosure;
