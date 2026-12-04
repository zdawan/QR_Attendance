/**
 * Accessible form navigation and announcement helpers.
 *
 * Report forms need predictable invalid-field focus, grouped error summaries,
 * status announcements, and a clear relationship between controls and help.
 * This module keeps those rules independent from a specific form component.
 */

export const FORM_FIELD_STATUS = Object.freeze({
  pristine: "pristine",
  focused: "focused",
  dirty: "dirty",
  valid: "valid",
  invalid: "invalid",
  validating: "validating",
  disabled: "disabled",
});

export const FORM_STATUS = Object.freeze({
  idle: "idle",
  editing: "editing",
  validating: "validating",
  invalid: "invalid",
  submitting: "submitting",
  submitted: "submitted",
  failed: "failed",
  recovered: "recovered",
});

export const FORM_ANNOUNCEMENT_TYPES = Object.freeze({
  focus: "focus",
  validation: "validation",
  submit: "submit",
  error: "error",
  success: "success",
  recovery: "recovery",
});

export const FORM_LIMITS = Object.freeze({
  fields: 160,
  errors: 120,
  announcements: 40,
  messageLength: 260,
  labelLength: 140,
  descriptionLength: 280,
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function normalizeId(value, fallback = "field") {
  return text(value).trim().replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 160) || fallback;
}

function timestamp() {
  return Date.now();
}

function safeCall(callback, ...args) {
  try { return callback?.(...args); } catch { return undefined; }
}

function normalizeField(field, index = 0) {
  const id = normalizeId(field?.id || field?.name || `field-${index}`);
  return { id, name: text(field?.name || id), label: text(field?.label || field?.name || id).slice(0, FORM_LIMITS.labelLength), description: text(field?.description || field?.helpText).slice(0, FORM_LIMITS.descriptionLength), group: text(field?.group || "general"), order: Number.isFinite(field?.order) ? field.order : index, required: Boolean(field?.required), disabled: Boolean(field?.disabled), status: field?.disabled ? FORM_FIELD_STATUS.disabled : field?.status || FORM_FIELD_STATUS.pristine, value: field?.value ?? "", error: text(field?.error), touched: Boolean(field?.touched), dirty: Boolean(field?.dirty), selector: text(field?.selector), inputType: text(field?.inputType || "text"), describedBy: Array.isArray(field?.describedBy) ? field.describedBy.map(normalizeId) : [] };
}

function normalizeFields(fields) {
  const map = new Map();
  (Array.isArray(fields) ? fields : []).slice(0, FORM_LIMITS.fields).map(normalizeField).forEach((field) => { if (!map.has(field.id)) map.set(field.id, field); });
  return Array.from(map.values()).sort((left, right) => left.order - right.order);
}

function normalizeError(error, index = 0) {
  if (typeof error === "string") return { id: `error-${index}`, fieldId: "", message: error.slice(0, FORM_LIMITS.messageLength), severity: "error", group: "general" };
  return { id: normalizeId(error?.id || `${error?.fieldId || "form"}-${index}`), fieldId: normalizeId(error?.fieldId), message: text(error?.message || "This field needs attention.").slice(0, FORM_LIMITS.messageLength), severity: text(error?.severity || "error"), group: text(error?.group || "general"), code: text(error?.code), summary: text(error?.summary) };
}

function normalizeErrors(errors) {
  return (Array.isArray(errors) ? errors : []).slice(0, FORM_LIMITS.errors).map(normalizeError);
}

export function createFormNavigationState(options = {}) {
  const fields = normalizeFields(options.fields);
  return { status: options.status || FORM_STATUS.idle, fields, errors: normalizeErrors(options.errors), activeFieldId: normalizeId(options.activeFieldId, ""), firstInvalidId: "", focusedFieldId: "", submitAttempted: false, submitting: false, submitCount: 0, announcement: "", announcements: [], errorSummaryId: normalizeId(options.errorSummaryId || "form-error-summary"), formId: normalizeId(options.formId || "report-form"), liveRegionId: normalizeId(options.liveRegionId || "form-live-region"), recoveryAvailable: false, lastUpdatedAt: timestamp(), history: [] };
}

function transition(state, patch, type, message = "") {
  const announcement = text(message).slice(0, FORM_LIMITS.messageLength);
  const next = { ...state, ...patch, announcement, lastUpdatedAt: timestamp() };
  if (announcement) next.announcements = [...state.announcements, { type, message: announcement, at: next.lastUpdatedAt }].slice(-FORM_LIMITS.announcements);
  next.history = [...state.history, { type, activeFieldId: next.activeFieldId, status: next.status, at: next.lastUpdatedAt }].slice(-FORM_LIMITS.announcements);
  return next;
}

export function registerFormFields(state, fields) {
  const normalized = normalizeFields(fields);
  const active = normalized.some((field) => field.id === state.activeFieldId) ? state.activeFieldId : "";
  return transition(state, { fields: normalized, activeFieldId: active, focusedFieldId: active }, "register", `${normalized.length} form fields ready.`);
}

export function registerField(state, field) {
  return registerFormFields(state, [...state.fields, field]);
}

export function unregisterField(state, id) {
  const target = normalizeId(id);
  return transition(state, { fields: state.fields.filter((field) => field.id !== target), activeFieldId: state.activeFieldId === target ? "" : state.activeFieldId, focusedFieldId: state.focusedFieldId === target ? "" : state.focusedFieldId }, "unregister", "");
}

export function setFieldFocus(state, id, options = {}) {
  const target = normalizeId(id);
  const field = state.fields.find((item) => item.id === target);
  if (!field) return transition(state, { focusedFieldId: "" }, "focus", "Field is unavailable.");
  return transition(state, { focusedFieldId: target, activeFieldId: target, fields: state.fields.map((item) => item.id === target ? { ...item, status: item.status === FORM_FIELD_STATUS.pristine ? FORM_FIELD_STATUS.focused : item.status } : item) }, FORM_ANNOUNCEMENT_TYPES.focus, options.announce ? `${field.label} focused.` : "");
}

export function setFieldValue(state, id, value, options = {}) {
  const target = normalizeId(id);
  const field = state.fields.find((item) => item.id === target);
  if (!field) return state;
  const nextFields = state.fields.map((item) => item.id === target ? { ...item, value, dirty: true, touched: true, status: FORM_FIELD_STATUS.dirty, error: options.clearError ? "" : item.error } : item);
  return transition(state, { fields: nextFields, activeFieldId: target, status: state.status === FORM_STATUS.idle ? FORM_STATUS.editing : state.status }, "change", "");
}

export function setFieldStatus(state, id, status, error = "") {
  const target = normalizeId(id);
  return transition(state, { fields: state.fields.map((field) => field.id === target ? { ...field, status, error: text(error) } : field) }, "field-status", "");
}

export function setValidationErrors(state, errors, options = {}) {
  const normalized = normalizeErrors(errors);
  const errorsByField = new Map(normalized.filter((error) => error.fieldId).map((error) => [error.fieldId, error]));
  const fields = state.fields.map((field) => {
    const error = errorsByField.get(field.id);
    return { ...field, status: error ? FORM_FIELD_STATUS.invalid : field.status === FORM_FIELD_STATUS.invalid ? FORM_FIELD_STATUS.valid : field.status, error: error?.message || "" };
  });
  const firstInvalidId = fields.find((field) => field.status === FORM_FIELD_STATUS.invalid)?.id || normalized.find((error) => error.fieldId)?.fieldId || "";
  const message = normalized.length ? `${normalized.length} validation issue${normalized.length === 1 ? "" : "s"} require${normalized.length === 1 ? "s" : ""} attention.` : options.announceClear ? "Validation passed." : "";
  return transition(state, { errors: normalized, fields, firstInvalidId, status: normalized.length ? FORM_STATUS.invalid : FORM_STATUS.editing }, FORM_ANNOUNCEMENT_TYPES.validation, message);
}

export function clearFieldError(state, id) {
  const target = normalizeId(id);
  return setValidationErrors(state, state.errors.filter((error) => error.fieldId !== target));
}

export function clearAllErrors(state) {
  return setValidationErrors(state, []);
}

export function getInvalidFields(state) {
  const ids = new Set(state.errors.filter((error) => error.fieldId).map((error) => error.fieldId));
  return state.fields.filter((field) => field.status === FORM_FIELD_STATUS.invalid || ids.has(field.id));
}

export function getFirstInvalidField(state) {
  return getInvalidFields(state)[0] || null;
}

export function getNextInvalidField(state, currentId = "") {
  const fields = getInvalidFields(state);
  if (!fields.length) return null;
  const index = fields.findIndex((field) => field.id === normalizeId(currentId));
  return fields[index < 0 ? 0 : (index + 1) % fields.length] || null;
}

export function getPreviousInvalidField(state, currentId = "") {
  const fields = getInvalidFields(state);
  if (!fields.length) return null;
  const index = fields.findIndex((field) => field.id === normalizeId(currentId));
  return fields[index <= 0 ? fields.length - 1 : index - 1] || null;
}

function focusElement(element, options = {}) {
  if (!element || typeof element.focus !== "function") return false;
  try { element.focus({ preventScroll: options.preventScroll !== false }); return true; } catch { try { element.focus(); return true; } catch { return false; } }
}

function getFieldElement(field, options = {}) {
  if (options.element) return options.element;
  const doc = options.document || (typeof document !== "undefined" ? document : null);
  if (!doc) return null;
  try { return field.selector ? doc.querySelector(field.selector) : doc.getElementById(field.id) || doc.querySelector(`[name="${field.name}"]`); } catch { return null; }
}

export function focusField(state, id, options = {}) {
  const target = normalizeId(id);
  const field = state.fields.find((item) => item.id === target);
  if (!field) return transition(state, { status: FORM_STATUS.invalid }, "focus-error", "The invalid field is unavailable.");
  const element = getFieldElement(field, options);
  if (options.scroll !== false) element?.scrollIntoView?.({ behavior: options.reducedMotion ? "auto" : "smooth", block: "center" });
  const focused = focusElement(element, options);
  return transition(state, { activeFieldId: target, focusedFieldId: focused ? target : "", status: focused ? state.status : FORM_STATUS.invalid }, "focus-invalid", focused ? `${field.label} needs attention.` : `Could not focus ${field.label}.`);
}

export function focusFirstInvalid(state, options = {}) {
  const field = getFirstInvalidField(state);
  return field ? focusField(state, field.id, options) : transition(state, {}, "focus-invalid", "There are no invalid fields.");
}

export function focusNextInvalid(state, options = {}) {
  const field = getNextInvalidField(state, state.focusedFieldId || state.activeFieldId);
  return field ? focusField(state, field.id, options) : state;
}

export function focusPreviousInvalid(state, options = {}) {
  const field = getPreviousInvalidField(state, state.focusedFieldId || state.activeFieldId);
  return field ? focusField(state, field.id, options) : state;
}

export function createErrorSummary(state, options = {}) {
  const invalid = getInvalidFields(state);
  const grouped = invalid.reduce((groups, field) => { groups[field.group] ||= []; groups[field.group].push({ id: field.id, label: field.label, message: field.error || state.errors.find((error) => error.fieldId === field.id)?.message || "This field needs attention." }); return groups; }, {});
  return { id: state.errorSummaryId, count: invalid.length, fields: invalid.map((field) => ({ id: field.id, label: field.label, message: field.error || "This field needs attention." })), groups: grouped, message: invalid.length ? `${invalid.length} field${invalid.length === 1 ? "" : "s"} need${invalid.length === 1 ? "s" : ""} attention.` : "", shouldFocus: options.shouldFocus ?? state.submitAttempted };
}

export function createLiveRegionProps(state, options = {}) {
  return { id: state.liveRegionId, role: options.role || "status", "aria-live": options.priority || "polite", "aria-atomic": "true", className: options.className || "sr-only" };
}

export function createFieldProps(state, id, options = {}) {
  const field = state.fields.find((item) => item.id === normalizeId(id));
  if (!field) return {};
  const errorId = `${field.id}-error`;
  const descriptionId = `${field.id}-description`;
  const describedBy = [...field.describedBy];
  if (field.description && !describedBy.includes(descriptionId)) describedBy.push(descriptionId);
  if (field.error && !describedBy.includes(errorId)) describedBy.push(errorId);
  return { id: field.id, name: field.name, required: field.required || undefined, disabled: field.disabled || undefined, "aria-invalid": field.status === FORM_FIELD_STATUS.invalid || undefined, "aria-describedby": describedBy.length ? describedBy.join(" ") : undefined, "aria-errormessage": field.error ? errorId : undefined, "data-field-status": field.status, onFocus: () => options.onFocus?.(field), onBlur: () => options.onBlur?.(field) };
}

export function createErrorProps(state, id) {
  const field = state.fields.find((item) => item.id === normalizeId(id));
  if (!field || !field.error) return { hidden: true };
  return { id: `${field.id}-error`, role: "alert", "aria-live": "polite", children: field.error };
}

export function createDescriptionProps(field) {
  return { id: `${normalizeId(field?.id)}-description`, children: text(field?.description) };
}

export function beginSubmit(state) {
  return transition(state, { status: FORM_STATUS.validating, submitting: true, submitAttempted: true, submitCount: state.submitCount + 1 }, FORM_ANNOUNCEMENT_TYPES.submit, "Checking the report form.");
}

export function submitInvalid(state, errors, options = {}) {
  const validated = setValidationErrors({ ...state, submitting: false, status: FORM_STATUS.invalid }, errors, { announceClear: false });
  return transition(validated, { submitting: false, status: FORM_STATUS.invalid }, FORM_ANNOUNCEMENT_TYPES.error, options.message || createErrorSummary(validated).message || "Please fix the highlighted fields.");
}

export function submitSucceeded(state, options = {}) {
  return transition(state, { status: FORM_STATUS.submitted, submitting: false, recoveryAvailable: false, errors: [], firstInvalidId: "" }, FORM_ANNOUNCEMENT_TYPES.success, options.message || "Report submitted successfully.");
}

export function submitFailed(state, error, options = {}) {
  return transition(state, { status: FORM_STATUS.failed, submitting: false, recoveryAvailable: options.recoveryAvailable !== false }, FORM_ANNOUNCEMENT_TYPES.error, text(error || options.message || "Report submission failed."));
}

export function recoverForm(state, options = {}) {
  return transition(state, { status: FORM_STATUS.recovered, submitting: false, recoveryAvailable: false }, FORM_ANNOUNCEMENT_TYPES.recovery, options.message || "Report draft restored.");
}

export function resetFormNavigation(state, options = {}) {
  const fields = state.fields.map((field) => ({ ...field, status: field.disabled ? FORM_FIELD_STATUS.disabled : FORM_FIELD_STATUS.pristine, touched: false, dirty: false, error: "", value: options.keepValues ? field.value : "" }));
  return transition(state, { fields, errors: [], firstInvalidId: "", activeFieldId: "", focusedFieldId: "", status: FORM_STATUS.idle, submitting: false, submitAttempted: false, recoveryAvailable: false }, "reset", "Form navigation reset.");
}

export function getFormActionState(state) {
  const invalid = getInvalidFields(state);
  return { canSubmit: !state.submitting && !invalid.length, canRetry: state.status === FORM_STATUS.failed, canRecover: state.recoveryAvailable, hasErrors: invalid.length > 0, hasSummary: invalid.length > 0, isSubmitting: state.submitting, isSubmitted: state.status === FORM_STATUS.submitted, firstInvalidId: invalid[0]?.id || "" };
}

export function getFormAnnouncement(state) {
  return state.announcement || (state.status === FORM_STATUS.submitting ? "Submitting report." : state.status === FORM_STATUS.submitted ? "Report submitted." : createErrorSummary(state).message);
}

export function serializeFormNavigation(state) {
  return { version: 1, formId: state.formId, status: state.status, fields: state.fields.map(({ id, name, status, value, error, touched, dirty }) => ({ id, name, status, value, error, touched, dirty })), errors: state.errors, activeFieldId: state.activeFieldId, firstInvalidId: state.firstInvalidId, submitAttempted: state.submitAttempted, submitCount: state.submitCount };
}

export function restoreFormNavigation(state, snapshot, options = {}) {
  if (!snapshot || typeof snapshot !== "object") return state;
  const saved = new Map((snapshot.fields || []).map((field) => [normalizeId(field.id), field]));
  const fields = state.fields.map((field) => saved.has(field.id) ? { ...field, ...saved.get(field.id) } : field);
  return transition(state, { ...snapshot, fields, errors: normalizeErrors(snapshot.errors), submitting: false, status: options.status || FORM_STATUS.recovered, recoveryAvailable: false }, FORM_ANNOUNCEMENT_TYPES.recovery, options.message || "Form state restored.");
}

export function createFormNavigationController(options = {}) {
  let state = createFormNavigationState(options);
  const listeners = new Set();
  const emit = (event) => listeners.forEach((listener) => { try { listener(state, event); } catch { /* isolate subscribers */ } });
  const update = (next, event) => { state = next; emit(event); return state; };
  return { getState: () => state, subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }, register(fields) { return update(registerFormFields(state, fields), { type: "register" }); }, focus(id, focusOptions) { return update(focusField(state, id, focusOptions), { type: "focus", id }); }, value(id, value, valueOptions) { return update(setFieldValue(state, id, value, valueOptions), { type: "value", id }); }, errors(errors) { return update(setValidationErrors(state, errors), { type: "errors" }); }, submit() { return update(beginSubmit(state), { type: "submit" }); }, invalid(errors, submitOptions) { return update(submitInvalid(state, errors, submitOptions), { type: "invalid" }); }, success(submitOptions) { return update(submitSucceeded(state, submitOptions), { type: "success" }); }, failure(error, submitOptions) { return update(submitFailed(state, error, submitOptions), { type: "failure" }); }, recover(recoveryOptions) { return update(recoverForm(state, recoveryOptions), { type: "recover" }); }, reset(resetOptions) { return update(resetFormNavigation(state, resetOptions), { type: "reset" }); }, snapshot() { return serializeFormNavigation(state); }, restore(snapshot, restoreOptions) { return update(restoreFormNavigation(state, snapshot, restoreOptions), { type: "restore" }); }, destroy() { listeners.clear(); } };
}

export function getFieldNavigationList(state) {
  return state.fields.filter((field) => !field.disabled).map((field, index) => ({ ...field, index, invalid: field.status === FORM_FIELD_STATUS.invalid || Boolean(field.error), props: createFieldProps(state, field.id) }));
}

export function getGroupedErrors(state) {
  return createErrorSummary(state).groups;
}

const accessibleFormNavigation = {
  FORM_ANNOUNCEMENT_TYPES,
  FORM_FIELD_STATUS,
  FORM_LIMITS,
  FORM_STATUS,
  beginSubmit,
  clearAllErrors,
  clearFieldError,
  createErrorProps,
  createErrorSummary,
  createFieldProps,
  createFormNavigationController,
  createFormNavigationState,
  createLiveRegionProps,
  focusField,
  focusFirstInvalid,
  focusNextInvalid,
  focusPreviousInvalid,
  getFieldNavigationList,
  getFormActionState,
  getFormAnnouncement,
  getGroupedErrors,
  getInvalidFields,
  recoverForm,
  registerFormFields,
  restoreFormNavigation,
  serializeFormNavigation,
  setFieldFocus,
  setFieldValue,
  setValidationErrors,
  submitFailed,
  submitInvalid,
  submitSucceeded,
};

export default accessibleFormNavigation;
