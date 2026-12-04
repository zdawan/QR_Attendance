/**
 * BugForm integration state.
 *
 * The report page coordinates URL audits, checklist progress, form fields,
 * drafts, validation, and submission. This module gives BugForm one stable
 * state contract with explicit ownership and synchronization transitions.
 */

export const INTEGRATION_STATUS = Object.freeze({
  idle: "idle",
  hydrating: "hydrating",
  ready: "ready",
  editing: "editing",
  validating: "validating",
  submitting: "submitting",
  submitted: "submitted",
  failed: "failed",
  recovering: "recovering",
  offline: "offline",
  conflicted: "conflicted",
});

export const INTEGRATION_EVENTS = Object.freeze({
  hydrate: "hydrate",
  url: "url",
  audit: "audit",
  checklist: "checklist",
  field: "field",
  validate: "validate",
  submit: "submit",
  success: "success",
  failure: "failure",
  draft: "draft",
  recover: "recover",
  conflict: "conflict",
  online: "online",
  reset: "reset",
});

export const INTEGRATION_SOURCES = Object.freeze({
  page: "page",
  form: "form",
  audit: "audit",
  checklist: "checklist",
  draft: "draft",
  server: "server",
  recovery: "recovery",
});

export const INTEGRATION_LIMITS = Object.freeze({
  fields: 160,
  errors: 120,
  history: 50,
  messageLength: 320,
  titleLength: 160,
  urlLength: 4096,
  retryLimit: 3,
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function id(value, fallback = "item") {
  return text(value).trim().replace(/[^a-z0-9_-]/gi, "-").slice(0, 160) || fallback;
}

function number(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function now() {
  return Date.now();
}

function safeCall(callback, ...args) {
  try { return callback?.(...args); } catch { return undefined; }
}

function clone(value) {
  try { return JSON.parse(JSON.stringify(value)); } catch { return value; }
}

function normalizeField(field, index = 0) {
  const fieldId = id(field?.id || field?.name, `field-${index}`);
  return { id: fieldId, name: text(field?.name || fieldId), value: field?.value ?? "", initialValue: field?.initialValue ?? field?.value ?? "", dirty: Boolean(field?.dirty), touched: Boolean(field?.touched), valid: field?.valid !== false, error: text(field?.error), required: Boolean(field?.required), source: field?.source || INTEGRATION_SOURCES.form, order: number(field?.order, index) };
}

function normalizeFields(fields) {
  const map = new Map();
  (Array.isArray(fields) ? fields : []).slice(0, INTEGRATION_LIMITS.fields).map(normalizeField).forEach((field) => { if (!map.has(field.id)) map.set(field.id, field); });
  return Array.from(map.values()).sort((left, right) => left.order - right.order);
}

function normalizeErrors(errors) {
  return (Array.isArray(errors) ? errors : []).slice(0, INTEGRATION_LIMITS.errors).map((error, index) => typeof error === "string" ? { id: `error-${index}`, fieldId: "", message: error, source: INTEGRATION_SOURCES.form } : { id: id(error?.id, `error-${index}`), fieldId: id(error?.fieldId), message: text(error?.message || "Invalid value."), code: text(error?.code), source: error?.source || INTEGRATION_SOURCES.form });
}

function normalizeAudit(audit) {
  if (!audit || typeof audit !== "object") return null;
  return { valid: audit.valid !== false, normalized: text(audit.normalized || audit.input).slice(0, INTEGRATION_LIMITS.urlLength), safeShare: text(audit.safeShare), overallLevel: text(audit.overallLevel || "none"), issues: Array.isArray(audit.issues || audit.findings) ? (audit.issues || audit.findings).slice(0, INTEGRATION_LIMITS.errors) : [], summary: audit.summary || {} };
}

export function createBugFormIntegrationState(options = {}) {
  return { status: options.status || INTEGRATION_STATUS.idle, source: options.source || INTEGRATION_SOURCES.page, url: text(options.url).slice(0, INTEGRATION_LIMITS.urlLength), normalizedUrl: text(options.normalizedUrl || options.url).slice(0, INTEGRATION_LIMITS.urlLength), safeShareUrl: text(options.safeShareUrl), fields: normalizeFields(options.fields), errors: normalizeErrors(options.errors), audit: normalizeAudit(options.audit), checklist: clone(options.checklist || null), draft: clone(options.draft || null), submission: { requestId: 0, attempts: 0, startedAt: 0, completedAt: 0, responseId: "", error: "", retryable: false }, dirty: false, hydrated: false, online: options.online !== false, lastSyncedAt: now(), lastEvent: INTEGRATION_EVENTS.hydrate, message: "", conflict: null, history: [] };
}

function transition(state, patch, event, message = "", source = state.source) {
  const next = { ...state, ...patch, lastEvent: event, source, lastSyncedAt: now(), message: text(message).slice(0, INTEGRATION_LIMITS.messageLength) };
  next.history = [...state.history, { event, status: next.status, source, at: next.lastSyncedAt }].slice(-INTEGRATION_LIMITS.history);
  return next;
}

export function hydrateBugForm(state, payload = {}, options = {}) {
  const fields = normalizeFields(payload.fields || state.fields);
  const draft = payload.draft || null;
  return transition(state, { status: INTEGRATION_STATUS.ready, hydrated: true, fields, errors: normalizeErrors(payload.errors || []), draft: clone(draft), url: text(payload.url || state.url).slice(0, INTEGRATION_LIMITS.urlLength), normalizedUrl: text(payload.normalizedUrl || payload.url || state.normalizedUrl).slice(0, INTEGRATION_LIMITS.urlLength), safeShareUrl: text(payload.safeShareUrl || state.safeShareUrl), audit: normalizeAudit(payload.audit || state.audit), checklist: clone(payload.checklist || state.checklist), dirty: Boolean(payload.dirty), source: options.source || INTEGRATION_SOURCES.page }, INTEGRATION_EVENTS.hydrate, "Bug report form is ready.", options.source || INTEGRATION_SOURCES.page);
}

export function setIntegrationUrl(state, payload = {}, options = {}) {
  const url = text(payload.url ?? payload).slice(0, INTEGRATION_LIMITS.urlLength);
  return transition(state, { url, normalizedUrl: text(payload.normalizedUrl || url).slice(0, INTEGRATION_LIMITS.urlLength), safeShareUrl: text(payload.safeShareUrl || state.safeShareUrl), audit: normalizeAudit(payload.audit || state.audit), status: state.status === INTEGRATION_STATUS.idle ? INTEGRATION_STATUS.ready : INTEGRATION_STATUS.editing, dirty: true }, INTEGRATION_EVENTS.url, options.message || "Report URL updated.", options.source || INTEGRATION_SOURCES.page);
}

export function setIntegrationAudit(state, audit, options = {}) {
  const normalized = normalizeAudit(audit);
  return transition(state, { audit: normalized, normalizedUrl: text(normalized?.normalized || state.normalizedUrl), safeShareUrl: text(normalized?.safeShare || state.safeShareUrl) }, INTEGRATION_EVENTS.audit, options.message || "URL audit updated.", options.source || INTEGRATION_SOURCES.audit);
}

export function setChecklistIntegration(state, checklist, options = {}) {
  return transition(state, { checklist: clone(checklist), dirty: true }, INTEGRATION_EVENTS.checklist, options.message || "Checklist progress synchronized.", options.source || INTEGRATION_SOURCES.checklist);
}

export function setIntegrationField(state, fieldId, value, options = {}) {
  const target = id(fieldId);
  const fields = state.fields.map((field) => field.id === target ? { ...field, value, dirty: field.initialValue !== value, touched: true, valid: options.valid ?? field.valid, error: options.error ?? field.error } : field);
  return transition(state, { fields, status: state.status === INTEGRATION_STATUS.ready ? INTEGRATION_STATUS.editing : state.status, dirty: fields.some((field) => field.dirty) || state.dirty }, INTEGRATION_EVENTS.field, options.message || "", options.source || INTEGRATION_SOURCES.form);
}

export function setIntegrationFields(state, fields, options = {}) {
  const normalized = normalizeFields(fields);
  return transition(state, { fields: normalized, dirty: normalized.some((field) => field.dirty), status: normalized.some((field) => field.dirty) ? INTEGRATION_STATUS.editing : state.status }, INTEGRATION_EVENTS.field, options.message || "", options.source || INTEGRATION_SOURCES.form);
}

export function setIntegrationErrors(state, errors, options = {}) {
  const normalized = normalizeErrors(errors);
  const fieldErrors = new Map(normalized.filter((error) => error.fieldId).map((error) => [error.fieldId, error]));
  const fields = state.fields.map((field) => { const error = fieldErrors.get(field.id); return { ...field, valid: !error, error: error?.message || "" }; });
  return transition(state, { errors: normalized, fields, status: normalized.length ? INTEGRATION_STATUS.validating : state.status }, INTEGRATION_EVENTS.validate, normalized.length ? `${normalized.length} form issue${normalized.length === 1 ? "" : "s"} found.` : "Form validation passed.", options.source || INTEGRATION_SOURCES.form);
}

export function beginIntegrationValidation(state, options = {}) {
  return transition(state, { status: INTEGRATION_STATUS.validating, submission: { ...state.submission, requestId: state.submission.requestId + 1 } }, INTEGRATION_EVENTS.validate, "Validating report details.", options.source || INTEGRATION_SOURCES.form);
}

export function completeIntegrationValidation(state, errors, options = {}) {
  const next = setIntegrationErrors(state, errors, options);
  return transition(next, { status: next.errors.length ? INTEGRATION_STATUS.validating : INTEGRATION_STATUS.editing }, INTEGRATION_EVENTS.validate, next.errors.length ? "Fix validation issues before submitting." : "Report details are valid.", options.source || INTEGRATION_SOURCES.form);
}

export function beginIntegrationSubmit(state, options = {}) {
  if (state.errors.length) return transition(state, { status: INTEGRATION_STATUS.validating }, INTEGRATION_EVENTS.submit, "Fix validation issues before submitting.", options.source || INTEGRATION_SOURCES.form);
  const requestId = state.submission.requestId + 1;
  return transition(state, { status: INTEGRATION_STATUS.submitting, submission: { ...state.submission, requestId, attempts: state.submission.attempts + 1, startedAt: now(), error: "", retryable: false } }, INTEGRATION_EVENTS.submit, "Submitting bug report.", options.source || INTEGRATION_SOURCES.form);
}

export function integrationSubmitSucceeded(state, response = {}, options = {}) {
  return transition(state, { status: INTEGRATION_STATUS.submitted, dirty: false, draft: null, submission: { ...state.submission, completedAt: now(), responseId: text(response.id || response.responseId), error: "", retryable: false } }, INTEGRATION_EVENTS.success, options.message || "Bug report submitted successfully.", options.source || INTEGRATION_SOURCES.server);
}

export function integrationSubmitFailed(state, error, options = {}) {
  const attempts = state.submission.attempts;
  return transition(state, { status: state.online ? INTEGRATION_STATUS.failed : INTEGRATION_STATUS.offline, submission: { ...state.submission, error: text(error || "Submission failed."), retryable: options.retryable !== false && attempts < INTEGRATION_LIMITS.retryLimit } }, INTEGRATION_EVENTS.failure, text(error || "Bug report submission failed."), options.source || INTEGRATION_SOURCES.server);
}

export function retryIntegrationSubmit(state, options = {}) {
  if (!state.submission.retryable) return transition(state, {}, INTEGRATION_EVENTS.failure, "Submission cannot be retried yet.", options.source || INTEGRATION_SOURCES.form);
  return beginIntegrationSubmit(state, options);
}

export function setDraftIntegration(state, draft, options = {}) {
  return transition(state, { draft: clone(draft), dirty: true, status: state.status === INTEGRATION_STATUS.submitted ? INTEGRATION_STATUS.recovering : state.status }, INTEGRATION_EVENTS.draft, options.message || "Report draft saved.", options.source || INTEGRATION_SOURCES.draft);
}

export function restoreDraftIntegration(state, draft, options = {}) {
  const restored = clone(draft || {});
  return transition(state, { ...restored, fields: normalizeFields(restored.fields || state.fields), errors: normalizeErrors(restored.errors || []), draft: restored, dirty: true, status: INTEGRATION_STATUS.recovering, submission: { ...state.submission, error: "", retryable: false } }, INTEGRATION_EVENTS.recover, options.message || "Report draft restored.", options.source || INTEGRATION_SOURCES.recovery);
}

export function discardDraftIntegration(state, options = {}) {
  return transition(state, { draft: null, dirty: state.fields.some((field) => field.dirty) }, INTEGRATION_EVENTS.draft, "Saved draft discarded.", options.source || INTEGRATION_SOURCES.draft);
}

export function setIntegrationOnline(state, online, options = {}) {
  return transition(state, { online: Boolean(online), status: online ? (state.status === INTEGRATION_STATUS.offline ? INTEGRATION_STATUS.recovering : state.status) : INTEGRATION_STATUS.offline }, INTEGRATION_EVENTS.online, online ? "Connection restored." : "Offline mode enabled; local recovery remains available.", options.source || INTEGRATION_SOURCES.page);
}

export function detectIntegrationConflict(state, incoming = {}) {
  const incomingUpdated = number(incoming.updatedAt);
  const localUpdated = number(state.lastSyncedAt);
  const changed = incomingUpdated > 0 && localUpdated > 0 && incomingUpdated !== localUpdated && state.dirty;
  return { conflict: changed, localUpdated, incomingUpdated, reason: changed ? "Local and incoming form state both changed." : "No integration conflict detected." };
}

export function mergeIntegrationState(state, incoming = {}, options = {}) {
  const conflict = detectIntegrationConflict(state, incoming);
  if (conflict.conflict && options.requireConfirmation !== false) return transition(state, { status: INTEGRATION_STATUS.conflicted, conflict }, INTEGRATION_EVENTS.conflict, "Local and incoming report data differ.", INTEGRATION_SOURCES.recovery);
  const mergedFields = normalizeFields((incoming.fields || state.fields).map((field) => { const local = state.fields.find((item) => item.id === id(field.id)); return options.prefer === "local" && local ? local : field; }));
  return transition(state, { ...incoming, fields: mergedFields, errors: normalizeErrors(incoming.errors || state.errors), conflict: null, status: INTEGRATION_STATUS.recovering }, INTEGRATION_EVENTS.recover, "Report state synchronized.", options.source || INTEGRATION_SOURCES.recovery);
}

export function resolveIntegrationConflict(state, choice = "local", incoming = {}) {
  if (choice === "incoming") return mergeIntegrationState({ ...state, dirty: false }, incoming, { requireConfirmation: false, prefer: "incoming" });
  if (choice === "merge") return mergeIntegrationState({ ...state, conflict: null }, incoming, { requireConfirmation: false, prefer: "local" });
  return transition(state, { conflict: null, status: state.dirty ? INTEGRATION_STATUS.editing : INTEGRATION_STATUS.ready }, INTEGRATION_EVENTS.conflict, "Local report data kept.", INTEGRATION_SOURCES.recovery);
}

export function getIntegrationSummary(state) {
  const validFields = state.fields.filter((field) => field.valid && !field.error).length;
  const dirtyFields = state.fields.filter((field) => field.dirty).length;
  return { url: state.normalizedUrl || state.url, fieldCount: state.fields.length, validFieldCount: validFields, dirtyFieldCount: dirtyFields, errorCount: state.errors.length, auditValid: state.audit?.valid !== false, checklistProgress: state.checklist?.progress?.percentage ?? state.checklist?.percentage ?? null, status: state.status, readyToSubmit: !state.errors.length && state.audit?.valid !== false && state.online && state.status !== INTEGRATION_STATUS.submitting };
}

export function getIntegrationActionState(state) {
  const summary = getIntegrationSummary(state);
  return { canSubmit: summary.readyToSubmit, canRetry: state.status === INTEGRATION_STATUS.failed && state.submission.retryable, canRecover: Boolean(state.draft), canDiscardDraft: Boolean(state.draft), hasConflict: Boolean(state.conflict), isBusy: [INTEGRATION_STATUS.hydrating, INTEGRATION_STATUS.validating, INTEGRATION_STATUS.submitting, INTEGRATION_STATUS.recovering].includes(state.status), isOffline: !state.online, isDirty: state.dirty };
}

export function getIntegrationAnnouncement(state) {
  return state.message || (state.status === INTEGRATION_STATUS.submitting ? "Submitting bug report." : state.status === INTEGRATION_STATUS.submitted ? "Bug report submitted." : state.status === INTEGRATION_STATUS.offline ? "Offline mode." : "");
}

export function serializeIntegrationState(state) {
  return { version: 1, savedAt: now(), status: state.status, url: state.url, normalizedUrl: state.normalizedUrl, safeShareUrl: state.safeShareUrl, fields: state.fields, errors: state.errors, audit: state.audit, checklist: state.checklist, draft: state.draft, dirty: state.dirty, online: state.online, submission: state.submission };
}

export function restoreIntegrationState(state, snapshot, options = {}) {
  if (!snapshot || typeof snapshot !== "object") return state;
  return transition(state, { ...snapshot, fields: normalizeFields(snapshot.fields), errors: normalizeErrors(snapshot.errors), status: options.status || INTEGRATION_STATUS.recovering, submission: { ...state.submission, ...(snapshot.submission || {}), startedAt: 0, completedAt: 0 } }, INTEGRATION_EVENTS.recover, options.message || "Bug report state restored.", INTEGRATION_SOURCES.recovery);
}

export function resetIntegrationState(state, options = {}) {
  const fresh = createBugFormIntegrationState({ url: options.keepUrl ? state.url : "", fields: options.keepFields ? state.fields.map((field) => ({ ...field, dirty: false, error: "" })) : [], audit: options.keepAudit ? state.audit : null, checklist: options.keepChecklist ? state.checklist : null, online: state.online });
  return transition(fresh, { status: INTEGRATION_STATUS.ready }, INTEGRATION_EVENTS.reset, "Bug report form reset.", INTEGRATION_SOURCES.page);
}

export function createBugFormIntegrationController(options = {}) {
  let state = createBugFormIntegrationState(options);
  const listeners = new Set();
  const emit = (event) => listeners.forEach((listener) => { try { listener(state, event); } catch { /* isolate subscribers */ } });
  const update = (next, event) => { state = next; emit(event); return state; };
  return { getState: () => state, subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }, hydrate(payload, hydrateOptions) { return update(hydrateBugForm(state, payload, hydrateOptions), { type: INTEGRATION_EVENTS.hydrate }); }, url(payload, urlOptions) { return update(setIntegrationUrl(state, payload, urlOptions), { type: INTEGRATION_EVENTS.url }); }, audit(auditState, auditOptions) { return update(setIntegrationAudit(state, auditState, auditOptions), { type: INTEGRATION_EVENTS.audit }); }, checklist(checklistState, checklistOptions) { return update(setChecklistIntegration(state, checklistState, checklistOptions), { type: INTEGRATION_EVENTS.checklist }); }, field(fieldId, value, fieldOptions) { return update(setIntegrationField(state, fieldId, value, fieldOptions), { type: INTEGRATION_EVENTS.field, fieldId }); }, validate(validateOptions) { return update(beginIntegrationValidation(state, validateOptions), { type: "validate-start" }); }, validationComplete(errors, completeOptions) { return update(completeIntegrationValidation(state, errors, completeOptions), { type: "validate-complete" }); }, submit(submitOptions) { return update(beginIntegrationSubmit(state, submitOptions), { type: INTEGRATION_EVENTS.submit }); }, success(response, successOptions) { return update(integrationSubmitSucceeded(state, response, successOptions), { type: INTEGRATION_EVENTS.success }); }, failure(error, failureOptions) { return update(integrationSubmitFailed(state, error, failureOptions), { type: INTEGRATION_EVENTS.failure }); }, retry(retryOptions) { return update(retryIntegrationSubmit(state, retryOptions), { type: "retry" }); }, draft(draft, draftOptions) { return update(setDraftIntegration(state, draft, draftOptions), { type: INTEGRATION_EVENTS.draft }); }, recover(draft, recoverOptions) { return update(restoreDraftIntegration(state, draft, recoverOptions), { type: INTEGRATION_EVENTS.recover }); }, online(value, onlineOptions) { return update(setIntegrationOnline(state, value, onlineOptions), { type: INTEGRATION_EVENTS.online }); }, conflict(choice, incoming) { return update(resolveIntegrationConflict(state, choice, incoming), { type: INTEGRATION_EVENTS.conflict }); }, reset(resetOptions) { return update(resetIntegrationState(state, resetOptions), { type: INTEGRATION_EVENTS.reset }); }, snapshot() { return serializeIntegrationState(state); }, restore(snapshot, restoreOptions) { return update(restoreIntegrationState(state, snapshot, restoreOptions), { type: "restore" }); }, destroy() { listeners.clear(); } };
}

export function getIntegrationFieldProps(state, fieldId) {
  const field = state.fields.find((item) => item.id === id(fieldId));
  if (!field) return {};
  return { id: field.id, name: field.name, value: field.value, "aria-invalid": field.error ? "true" : undefined, "aria-describedby": field.error ? `${field.id}-error` : undefined, disabled: state.status === INTEGRATION_STATUS.submitting || undefined };
}

export function getIntegrationNotice(state) {
  if (state.status === INTEGRATION_STATUS.conflicted) return "Local and incoming report changes conflict.";
  if (state.status === INTEGRATION_STATUS.offline) return "Offline mode: changes remain local until connection returns.";
  if (state.status === INTEGRATION_STATUS.failed) return state.submission.error || "Submission failed; retry is available.";
  if (state.status === INTEGRATION_STATUS.submitted) return "Report submitted successfully.";
  if (state.dirty) return "Unsaved report changes are being tracked locally.";
  return "Report form ready.";
}

const bugFormIntegrationState = {
  INTEGRATION_EVENTS,
  INTEGRATION_LIMITS,
  INTEGRATION_SOURCES,
  INTEGRATION_STATUS,
  beginIntegrationSubmit,
  beginIntegrationValidation,
  completeIntegrationValidation,
  createBugFormIntegrationController,
  createBugFormIntegrationState,
  detectIntegrationConflict,
  discardDraftIntegration,
  getIntegrationActionState,
  getIntegrationAnnouncement,
  getIntegrationFieldProps,
  getIntegrationNotice,
  getIntegrationSummary,
  hydrateBugForm,
  integrationSubmitFailed,
  integrationSubmitSucceeded,
  mergeIntegrationState,
  resetIntegrationState,
  restoreDraftIntegration,
  restoreIntegrationState,
  retryIntegrationSubmit,
  resolveIntegrationConflict,
  serializeIntegrationState,
  setChecklistIntegration,
  setDraftIntegration,
  setIntegrationAudit,
  setIntegrationErrors,
  setIntegrationField,
  setIntegrationFields,
  setIntegrationOnline,
  setIntegrationUrl,
};

export default bugFormIntegrationState;
