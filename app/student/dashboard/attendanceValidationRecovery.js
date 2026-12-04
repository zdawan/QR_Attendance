/**
 * Validation focus recovery.
 *
 * Validation can finish after a field unmounts, after the user moves focus,
 * or after a summary rerenders. This coordinator keeps validation results
 * ordered, prevents stale async responses from stealing focus, and provides
 * deterministic recovery targets.
 */

export const VALIDATION_STATUS = Object.freeze({
  idle: "idle",
  validating: "validating",
  valid: "valid",
  invalid: "invalid",
  recovering: "recovering",
  recovered: "recovered",
  stale: "stale",
  cancelled: "cancelled",
});

export const VALIDATION_SOURCES = Object.freeze({
  blur: "blur",
  change: "change",
  submit: "submit",
  restore: "restore",
  async: "async",
  server: "server",
  manual: "manual",
});

export const RECOVERY_STRATEGIES = Object.freeze({
  firstInvalid: "first-invalid",
  lastFocused: "last-focused",
  activeField: "active-field",
  summary: "summary",
  nearestInvalid: "nearest-invalid",
});

export const VALIDATION_LIMITS = Object.freeze({
  fields: 160,
  errors: 120,
  focusAttempts: 4,
  focusRetryMs: 80,
  announcementLength: 260,
  history: 40,
  requestHistory: 24,
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function normalizeId(value) {
  return text(value).trim().replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 160);
}

function timestamp() {
  return Date.now();
}

function safeCall(callback, ...args) {
  try { return callback?.(...args); } catch { return undefined; }
}

function normalizeField(field, index = 0) {
  const id = normalizeId(field?.id || field?.name || `field-${index}`);
  return { id, name: text(field?.name || id), label: text(field?.label || field?.name || id), order: Number.isFinite(field?.order) ? field.order : index, invalid: Boolean(field?.invalid || field?.error), error: text(field?.error), valid: field?.valid !== false, mounted: field?.mounted !== false, disabled: Boolean(field?.disabled), group: text(field?.group || "general"), value: field?.value ?? "", lastFocusedAt: Number(field?.lastFocusedAt || 0) };
}

function normalizeFields(fields) {
  const map = new Map();
  (Array.isArray(fields) ? fields : []).slice(0, VALIDATION_LIMITS.fields).map(normalizeField).forEach((field) => { if (!map.has(field.id)) map.set(field.id, field); });
  return Array.from(map.values()).sort((left, right) => left.order - right.order);
}

function normalizeError(error, index = 0) {
  if (typeof error === "string") return { id: `error-${index}`, fieldId: "", message: error, code: "invalid", severity: "error", order: index };
  return { id: normalizeId(error?.id || `${error?.fieldId || "form"}-${index}`), fieldId: normalizeId(error?.fieldId), message: text(error?.message || "This value is invalid."), code: text(error?.code || "invalid"), severity: text(error?.severity || "error"), order: Number.isFinite(error?.order) ? error.order : index, focusable: error?.focusable !== false };
}

function normalizeErrors(errors) {
  return (Array.isArray(errors) ? errors : []).slice(0, VALIDATION_LIMITS.errors).map(normalizeError);
}

export function createValidationState(options = {}) {
  const fields = normalizeFields(options.fields);
  return { status: options.status || VALIDATION_STATUS.idle, source: options.source || VALIDATION_SOURCES.manual, fields, errors: normalizeErrors(options.errors), activeFieldId: normalizeId(options.activeFieldId), lastFocusedId: normalizeId(options.lastFocusedId), recoveryTargetId: "", strategy: options.strategy || RECOVERY_STRATEGIES.firstInvalid, requestId: 0, currentRequestId: 0, focusAttempt: 0, focusPending: false, summaryFocusPending: false, announcement: "", history: [], requestHistory: [], updatedAt: timestamp() };
}

function transition(state, patch, event, message = "") {
  const announcement = text(message).slice(0, VALIDATION_LIMITS.announcementLength);
  const next = { ...state, ...patch, announcement, updatedAt: timestamp() };
  next.history = [...state.history, { event, status: next.status, target: next.recoveryTargetId, at: next.updatedAt }].slice(-VALIDATION_LIMITS.history);
  return next;
}

export function registerValidationFields(state, fields) {
  const normalized = normalizeFields(fields);
  const active = normalized.some((field) => field.id === state.activeFieldId) ? state.activeFieldId : "";
  const last = normalized.some((field) => field.id === state.lastFocusedId) ? state.lastFocusedId : "";
  return transition(state, { fields: normalized, activeFieldId: active, lastFocusedId: last }, "register", `${normalized.length} validation fields registered.`);
}

export function setValidationFocus(state, id, options = {}) {
  const target = normalizeId(id);
  const exists = state.fields.some((field) => field.id === target);
  if (!exists) return state;
  const fields = state.fields.map((field) => field.id === target ? { ...field, lastFocusedAt: timestamp() } : field);
  return transition(state, { fields, activeFieldId: target, lastFocusedId: target }, "focus", options.announce ? `${state.fields.find((field) => field.id === target)?.label || target} focused.` : "");
}

export function updateValidationErrors(state, errors, options = {}) {
  const normalized = normalizeErrors(errors);
  const byField = new Map(normalized.filter((error) => error.fieldId).map((error) => [error.fieldId, error]));
  const fields = state.fields.map((field) => { const error = byField.get(field.id); return { ...field, invalid: Boolean(error), valid: !error, error: error?.message || "" }; });
  const status = normalized.length ? VALIDATION_STATUS.invalid : VALIDATION_STATUS.valid;
  const first = fields.find((field) => field.invalid && field.mounted && !field.disabled)?.id || "";
  return transition(state, { errors: normalized, fields, recoveryTargetId: first, status, source: options.source || VALIDATION_SOURCES.manual, focusPending: Boolean(first && options.focus !== false) }, "errors", normalized.length ? `${normalized.length} validation issue${normalized.length === 1 ? "" : "s"}.` : options.announceClear ? "Validation passed." : "");
}

export function getInvalidFields(state, options = {}) {
  const invalidIds = new Set(state.errors.filter((error) => error.fieldId).map((error) => error.fieldId));
  return state.fields.filter((field) => (field.invalid || invalidIds.has(field.id)) && field.mounted && !field.disabled).sort((left, right) => left.order - right.order || left.lastFocusedAt - right.lastFocusedAt).filter((field) => !options.group || field.group === options.group);
}

export function getFirstInvalidField(state, options = {}) {
  return getInvalidFields(state, options)[0] || null;
}

export function getNearestInvalidField(state, currentId) {
  const invalid = getInvalidFields(state);
  if (!invalid.length) return null;
  const current = state.fields.find((field) => field.id === normalizeId(currentId));
  if (!current) return invalid[0];
  return invalid.reduce((closest, field) => Math.abs(field.order - current.order) < Math.abs(closest.order - current.order) ? field : closest, invalid[0]);
}

export function chooseRecoveryTarget(state, strategy = state.strategy, options = {}) {
  const invalid = getInvalidFields(state, options);
  if (!invalid.length) return null;
  if (strategy === RECOVERY_STRATEGIES.lastFocused) return invalid.find((field) => field.id === state.lastFocusedId) || invalid[0];
  if (strategy === RECOVERY_STRATEGIES.activeField) return invalid.find((field) => field.id === state.activeFieldId) || invalid[0];
  if (strategy === RECOVERY_STRATEGIES.nearestInvalid) return getNearestInvalidField(state, state.activeFieldId || state.lastFocusedId) || invalid[0];
  return invalid[0];
}

export function beginValidation(state, options = {}) {
  const requestId = state.requestId + 1;
  return transition(state, { status: VALIDATION_STATUS.validating, source: options.source || VALIDATION_SOURCES.submit, requestId, currentRequestId: requestId, focusPending: false, recoveryTargetId: "", summaryFocusPending: false, requestHistory: [...state.requestHistory, { requestId, source: options.source || VALIDATION_SOURCES.submit, startedAt: timestamp() }].slice(-VALIDATION_LIMITS.requestHistory) }, "validate-start", "Checking fields.");
}

export function isStaleValidation(state, requestId) {
  return Number(requestId) !== Number(state.currentRequestId);
}

export function cancelValidation(state, requestId = state.currentRequestId) {
  if (requestId !== state.currentRequestId) return transition(state, { status: VALIDATION_STATUS.stale }, "validate-stale", "Older validation result ignored.");
  return transition(state, { status: VALIDATION_STATUS.cancelled, focusPending: false }, "validate-cancel", "Validation cancelled.");
}

export function completeValidation(state, requestId, errors, options = {}) {
  if (isStaleValidation(state, requestId)) return transition(state, { status: VALIDATION_STATUS.stale }, "validate-stale", "Older validation result ignored.");
  return updateValidationErrors(state, errors, { ...options, source: options.source || VALIDATION_SOURCES.async, focus: options.focus !== false });
}

function getElement(field, options = {}) {
  if (options.element) return options.element;
  const doc = options.document || (typeof document !== "undefined" ? document : null);
  if (!doc || !field) return null;
  try { return field.selector ? doc.querySelector(field.selector) : doc.getElementById(field.id) || doc.querySelector(`[name="${field.name}"]`); } catch { return null; }
}

function focusElement(element, options = {}) {
  if (!element || typeof element.focus !== "function") return false;
  try { element.scrollIntoView?.({ behavior: options.reducedMotion ? "auto" : "smooth", block: "center" }); element.focus({ preventScroll: true }); return true; } catch { try { element.focus(); return true; } catch { return false; } }
}

export function focusRecoveryTarget(state, options = {}) {
  const field = state.fields.find((item) => item.id === state.recoveryTargetId) || chooseRecoveryTarget(state, options.strategy || state.strategy, options);
  if (!field) return transition(state, { status: VALIDATION_STATUS.valid, focusPending: false, recoveryTargetId: "" }, "focus-none", "No invalid field requires focus.");
  const element = getElement(field, options);
  if (focusElement(element, options)) return transition(state, { status: VALIDATION_STATUS.recovered, focusPending: false, recoveryTargetId: field.id, focusAttempt: state.focusAttempt + 1, activeFieldId: field.id, lastFocusedId: field.id }, "focus-recovered", `${field.label} needs attention.`);
  return transition(state, { status: VALIDATION_STATUS.recovering, focusPending: true, recoveryTargetId: field.id, focusAttempt: state.focusAttempt + 1 }, "focus-pending", `${field.label} is not available yet.`);
}

export function retryFocusRecovery(state, options = {}) {
  if (!state.focusPending || state.focusAttempt >= VALIDATION_LIMITS.focusAttempts) return transition(state, { focusPending: false, status: VALIDATION_STATUS.invalid }, "focus-exhausted", "The invalid field could not receive focus.");
  return focusRecoveryTarget(state, options);
}

export function markFieldCorrected(state, id, options = {}) {
  const target = normalizeId(id);
  const fields = state.fields.map((field) => field.id === target ? { ...field, invalid: false, valid: true, error: "" } : field);
  const errors = state.errors.filter((error) => error.fieldId !== target);
  const remaining = fields.some((field) => field.invalid);
  return transition(state, { fields, errors, status: remaining ? VALIDATION_STATUS.invalid : VALIDATION_STATUS.valid, focusPending: false, recoveryTargetId: remaining ? chooseRecoveryTarget({ ...state, fields, errors }, state.strategy)?.id || "" : "" }, "corrected", options.announce ? remaining ? "Field corrected; another issue remains." : "All validation issues corrected." : "");
}

export function focusNextRecoveryTarget(state, options = {}) {
  const invalid = getInvalidFields(state);
  const index = invalid.findIndex((field) => field.id === state.recoveryTargetId || field.id === state.activeFieldId);
  const field = invalid[(index + 1) % invalid.length];
  return field ? focusRecoveryTarget(transition(state, { recoveryTargetId: field.id }, "focus-next", ""), options) : state;
}

export function focusPreviousRecoveryTarget(state, options = {}) {
  const invalid = getInvalidFields(state);
  const index = invalid.findIndex((field) => field.id === state.recoveryTargetId || field.id === state.activeFieldId);
  const field = invalid[(index <= 0 ? invalid.length : index) - 1];
  return field ? focusRecoveryTarget(transition(state, { recoveryTargetId: field.id }, "focus-previous", ""), options) : state;
}

export function focusErrorSummary(state, options = {}) {
  const element = options.element || (options.document || (typeof document !== "undefined" ? document : null))?.getElementById?.(options.summaryId || "form-error-summary");
  if (focusElement(element, options)) return transition(state, { summaryFocusPending: false }, "summary-focus", "Validation summary focused.");
  return transition(state, { summaryFocusPending: true }, "summary-pending", "Validation summary is not available yet.");
}

export function handleValidationSubmit(state, errors, options = {}) {
  const started = beginValidation(state, { source: VALIDATION_SOURCES.submit });
  const completed = completeValidation(started, started.currentRequestId, errors, { ...options, source: VALIDATION_SOURCES.submit });
  return completed.errors.length ? focusRecoveryTarget(completed, options) : completed;
}

export function handleValidationBlur(state, id, errors, options = {}) {
  const focused = { ...state, activeFieldId: normalizeId(id), lastFocusedId: normalizeId(id) };
  return updateValidationErrors(focused, errors, { ...options, source: VALIDATION_SOURCES.blur, focus: false });
}

export function getValidationSummary(state) {
  const invalid = getInvalidFields(state);
  return { count: invalid.length, firstInvalidId: invalid[0]?.id || "", fields: invalid.map((field) => ({ id: field.id, label: field.label, message: field.error || state.errors.find((error) => error.fieldId === field.id)?.message || "This field is invalid." })), groups: invalid.reduce((groups, field) => { groups[field.group] ||= []; groups[field.group].push(field.id); return groups; }, {}) };
}

export function getValidationActionState(state) {
  const summary = getValidationSummary(state);
  return { hasErrors: summary.count > 0, canRecoverFocus: Boolean(summary.firstInvalidId), isValidating: state.status === VALIDATION_STATUS.validating, isRecovering: state.status === VALIDATION_STATUS.recovering, canRetry: state.focusPending && state.focusAttempt < VALIDATION_LIMITS.focusAttempts, focusAttempt: state.focusAttempt, firstInvalidId: summary.firstInvalidId };
}

export function getValidationAnnouncement(state) {
  if (state.status === VALIDATION_STATUS.validating) return "Validating form fields.";
  if (state.status === VALIDATION_STATUS.recovered) return state.announcement || "Focus moved to the next invalid field.";
  if (state.status === VALIDATION_STATUS.valid) return "All fields are valid.";
  if (state.status === VALIDATION_STATUS.stale) return "An older validation result was ignored.";
  return state.announcement || (getValidationSummary(state).count ? `${getValidationSummary(state).count} fields need attention.` : "");
}

export function serializeValidationState(state) {
  return { version: 1, status: state.status, source: state.source, fields: state.fields, errors: state.errors, activeFieldId: state.activeFieldId, lastFocusedId: state.lastFocusedId, recoveryTargetId: state.recoveryTargetId, strategy: state.strategy, requestId: state.requestId, currentRequestId: state.currentRequestId };
}

export function restoreValidationState(state, snapshot, options = {}) {
  if (!snapshot || typeof snapshot !== "object") return state;
  return transition(state, { ...snapshot, fields: normalizeFields(snapshot.fields), errors: normalizeErrors(snapshot.errors), status: options.status || VALIDATION_STATUS.recovered, focusPending: false }, "restore", options.message || "Validation state restored.");
}

export function createValidationController(options = {}) {
  let state = createValidationState(options);
  const listeners = new Set();
  const emit = (event) => listeners.forEach((listener) => { try { listener(state, event); } catch { /* isolate subscribers */ } });
  const update = (next, event) => { state = next; emit(event); return state; };
  return { getState: () => state, subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }, register(fields) { return update(registerValidationFields(state, fields), { type: "register" }); }, focus(id, focusOptions) { return update(setValidationFocus(state, id, focusOptions), { type: "focus", id }); }, begin(validationOptions) { return update(beginValidation(state, validationOptions), { type: "begin" }); }, complete(requestId, errors, completeOptions) { return update(completeValidation(state, requestId, errors, completeOptions), { type: "complete", requestId }); }, submit(errors, submitOptions) { return update(handleValidationSubmit(state, errors, submitOptions), { type: "submit" }); }, retry(retryOptions) { return update(retryFocusRecovery(state, retryOptions), { type: "retry" }); }, next(retryOptions) { return update(focusNextRecoveryTarget(state, retryOptions), { type: "next" }); }, previous(retryOptions) { return update(focusPreviousRecoveryTarget(state, retryOptions), { type: "previous" }); }, corrected(id, correctedOptions) { return update(markFieldCorrected(state, id, correctedOptions), { type: "corrected", id }); }, summary(summaryOptions) { return update(focusErrorSummary(state, summaryOptions), { type: "summary" }); }, restore(snapshot, restoreOptions) { return update(restoreValidationState(state, snapshot, restoreOptions), { type: "restore" }); }, destroy() { listeners.clear(); } };
}

export function createFieldRecoveryProps(state, id, options = {}) {
  const field = state.fields.find((item) => item.id === normalizeId(id));
  if (!field) return {};
  return { id: field.id, "aria-invalid": field.invalid || undefined, "aria-describedby": field.error ? `${field.id}-error` : undefined, "data-validation-status": field.invalid ? "invalid" : field.valid ? "valid" : "pending", onFocus: () => options.onFocus?.(field), onBlur: () => options.onBlur?.(field) };
}

export function getRecoveryNotice(state) {
  if (state.status === VALIDATION_STATUS.recovering) return "Trying to restore focus to the invalid field.";
  if (state.status === VALIDATION_STATUS.recovered) return "Focus was moved to the invalid field.";
  if (state.status === VALIDATION_STATUS.stale) return "A stale validation response was ignored.";
  if (state.status === VALIDATION_STATUS.valid) return "Validation passed.";
  return getValidationSummary(state).count ? "Review the highlighted validation issues." : "Validation ready.";
}

const validationFocusRecovery = {
  RECOVERY_STRATEGIES,
  VALIDATION_LIMITS,
  VALIDATION_SOURCES,
  VALIDATION_STATUS,
  beginValidation,
  cancelValidation,
  chooseRecoveryTarget,
  completeValidation,
  createFieldRecoveryProps,
  createValidationController,
  createValidationState,
  focusErrorSummary,
  focusField: focusRecoveryTarget,
  focusFirstInvalid: focusRecoveryTarget,
  focusNextRecoveryTarget,
  focusPreviousRecoveryTarget,
  getFirstInvalidField,
  getInvalidFields,
  getRecoveryNotice,
  getValidationActionState,
  getValidationAnnouncement,
  getValidationSummary,
  handleValidationBlur,
  handleValidationSubmit,
  markFieldCorrected,
  registerValidationFields,
  restoreValidationState,
  serializeValidationState,
  setValidationFocus,
  updateValidationErrors,
};

export default validationFocusRecovery;
