"use client";

export const LOGIN_STATUS = Object.freeze({
  IDLE: "idle",
  EDITING: "editing",
  VALIDATING: "validating",
  READY: "ready",
  SUBMITTING: "submitting",
  SUCCESS: "success",
  ERROR: "error",
  LOCKED: "locked",
  OFFLINE: "offline",
});

export const LOGIN_STEP = Object.freeze({
  EMAIL: "email",
  OTP: "otp",
  COMPLETE: "complete",
});

export const LOGIN_EVENTS = Object.freeze({
  CHANGE: "change",
  BLUR: "blur",
  FOCUS: "focus",
  VALIDATE: "validate",
  VALIDATED: "validated",
  SUBMIT: "submit",
  SUCCESS: "success",
  FAILURE: "failure",
  RESET: "reset",
  LOCK: "lock",
  UNLOCK: "unlock",
  OFFLINE: "offline",
  ONLINE: "online",
  NEXT: "next",
  BACK: "back",
  RESEND: "resend",
});

export const LOGIN_LIMITS = Object.freeze({
  EMAIL_MAX: 254,
  OTP_LENGTH: 6,
  OTP_MAX_LENGTH: 8,
  NAME_MAX: 120,
  MESSAGE_MAX: 600,
  ATTEMPTS: 5,
  RESEND_LIMIT: 5,
  RESEND_COOLDOWN: 30000,
  OTP_EXPIRY: 600000,
  VALIDATION_DEBOUNCE: 250,
  HISTORY_LIMIT: 50,
  ANNOUNCEMENT_LIMIT: 400,
});

const object = (value) => value !== null && typeof value === "object";
const plain = (value) => object(value) && !Array.isArray(value);
const text = (value, fallback = "") => value === null || value === undefined ? fallback : String(value);
const number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const integer = (value, fallback = 0) => Math.floor(number(value, fallback));
const boolean = (value, fallback = false) => value === undefined ? fallback : Boolean(value);
const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
const now = () => Date.now();
const id = (prefix = "login") => `${prefix}-${now()}-${Math.random().toString(36).slice(2, 9)}`;
const limit = (value, maximum, fallback = "") => text(value, fallback).slice(0, maximum);
const clone = (value) => {
  if (typeof structuredClone === "function") {
    try { return structuredClone(value); } catch { /* fallback */ }
  }
  try { return JSON.parse(JSON.stringify(value)); } catch { return value; }
};
const safeJson = (value) => { try { return JSON.stringify(value); } catch { return ""; } };
const same = (left, right) => safeJson(left) === safeJson(right);
const unique = (values) => [...new Set(values.filter(Boolean))];
const isBrowser = () => typeof window !== "undefined" && typeof document !== "undefined";

export const LOGIN_FIELDS = Object.freeze({
  EMAIL: "email",
  OTP: "otp",
  DISPLAY_NAME: "displayName",
  REMEMBER: "remember",
});

export const LOGIN_FIELD_ORDER = Object.freeze([
  LOGIN_FIELDS.EMAIL,
  LOGIN_FIELDS.OTP,
  LOGIN_FIELDS.DISPLAY_NAME,
]);

export const LOGIN_ERROR = Object.freeze({
  REQUIRED: "required",
  INVALID_EMAIL: "invalid-email",
  INVALID_OTP: "invalid-otp",
  OTP_LENGTH: "otp-length",
  OTP_EXPIRED: "otp-expired",
  TOO_MANY_ATTEMPTS: "too-many-attempts",
  TOO_MANY_RESENDS: "too-many-resends",
  NETWORK: "network",
  SERVER: "server",
  UNAUTHORIZED: "unauthorized",
  LOCKED: "locked",
  OFFLINE: "offline",
  UNKNOWN: "unknown",
});

export const LOGIN_ERROR_MESSAGES = Object.freeze({
  [LOGIN_ERROR.REQUIRED]: "This field is required.",
  [LOGIN_ERROR.INVALID_EMAIL]: "Enter a valid email address.",
  [LOGIN_ERROR.INVALID_OTP]: "Enter the verification code from your email.",
  [LOGIN_ERROR.OTP_LENGTH]: "Enter all six digits of the verification code.",
  [LOGIN_ERROR.OTP_EXPIRED]: "This verification code has expired. Request a new code.",
  [LOGIN_ERROR.TOO_MANY_ATTEMPTS]: "Too many attempts. Request a new code to continue.",
  [LOGIN_ERROR.TOO_MANY_RESENDS]: "Resend limit reached. Please try again later.",
  [LOGIN_ERROR.NETWORK]: "Network error. Check your connection and try again.",
  [LOGIN_ERROR.SERVER]: "The service is temporarily unavailable.",
  [LOGIN_ERROR.UNAUTHORIZED]: "The verification code is not valid.",
  [LOGIN_ERROR.LOCKED]: "This login flow is temporarily locked.",
  [LOGIN_ERROR.OFFLINE]: "You are offline. Reconnect before continuing.",
  [LOGIN_ERROR.UNKNOWN]: "Something went wrong. Please try again.",
});

export const normalizeEmail = (value) => limit(value, LOGIN_LIMITS.EMAIL_MAX).trim().toLowerCase();
export const normalizeOtp = (value) => limit(value, LOGIN_LIMITS.OTP_MAX_LENGTH).replace(/\D/g, "");
export const normalizeDisplayName = (value) => limit(value, LOGIN_LIMITS.NAME_MAX).replace(/\s+/g, " ").trim();
export const normalizeBoolean = (value) => Boolean(value);
export const normalizeField = (field, value) => {
  if (field === LOGIN_FIELDS.EMAIL) return normalizeEmail(value);
  if (field === LOGIN_FIELDS.OTP) return normalizeOtp(value);
  if (field === LOGIN_FIELDS.DISPLAY_NAME) return normalizeDisplayName(value);
  if (field === LOGIN_FIELDS.REMEMBER) return normalizeBoolean(value);
  return value;
};

export const normalizeFields = (fields = {}) => ({
  email: normalizeEmail(fields.email),
  otp: normalizeOtp(fields.otp),
  displayName: normalizeDisplayName(fields.displayName),
  remember: normalizeBoolean(fields.remember),
});

export const normalizeError = (error, fallback = LOGIN_ERROR.UNKNOWN) => {
  const source = plain(error) ? error : {};
  const code = text(source.code || source.errorCode || source.name, fallback).toLowerCase();
  const known = Object.values(LOGIN_ERROR).includes(code) ? code : fallback;
  return {
    code: known,
    message: limit(source.message || LOGIN_ERROR_MESSAGES[known], LOGIN_LIMITS.MESSAGE_MAX),
    status: integer(source.status || source.statusCode, 0),
    field: text(source.field, ""),
    retryable: source.retryable === undefined ? [LOGIN_ERROR.NETWORK, LOGIN_ERROR.SERVER, LOGIN_ERROR.OFFLINE].includes(known) : Boolean(source.retryable),
    timestamp: now(),
  };
};

export const createFieldState = (field, value = "") => ({
  field,
  value: normalizeField(field, value),
  initialValue: normalizeField(field, value),
  touched: false,
  focused: false,
  dirty: false,
  valid: null,
  validating: false,
  error: null,
  warning: null,
  helperText: "",
  changedAt: 0,
  validatedAt: 0,
});

export const createFieldMap = (fields = {}) => LOGIN_FIELD_ORDER.reduce((result, field) => { result[field] = createFieldState(field, fields[field]); return result; }, {});

export const createEmailRules = (options = {}) => ({
  required: options.required !== false,
  allowPlusAddressing: options.allowPlusAddressing !== false,
  allowInternational: options.allowInternational !== false,
  allowedDomains: Array.isArray(options.allowedDomains) ? options.allowedDomains.map((domain) => text(domain).toLowerCase()) : [],
  blockedDomains: Array.isArray(options.blockedDomains) ? options.blockedDomains.map((domain) => text(domain).toLowerCase()) : [],
  maxLength: clamp(integer(options.maxLength, LOGIN_LIMITS.EMAIL_MAX), 3, LOGIN_LIMITS.EMAIL_MAX),
});

export const createOtpRules = (options = {}) => ({
  required: options.required !== false,
  length: clamp(integer(options.length, LOGIN_LIMITS.OTP_LENGTH), 4, LOGIN_LIMITS.OTP_MAX_LENGTH),
  numericOnly: options.numericOnly !== false,
  expiresAt: number(options.expiresAt, 0),
  attempts: clamp(integer(options.attempts, 0), 0, LOGIN_LIMITS.ATTEMPTS),
  maxAttempts: clamp(integer(options.maxAttempts, LOGIN_LIMITS.ATTEMPTS), 1, 20),
});

export const isEmailShapeValid = (value) => {
  const normalized = normalizeEmail(value);
  if (!normalized || normalized.length > LOGIN_LIMITS.EMAIL_MAX) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u.test(normalized);
};

export const getEmailDomain = (value) => {
  const normalized = normalizeEmail(value);
  return normalized.includes("@") ? normalized.split("@").pop() : "";
};

export const validateEmail = (value, options = {}) => {
  const rules = createEmailRules(options);
  const normalized = normalizeEmail(value);
  if (rules.required && !normalized) return createValidationError(LOGIN_ERROR.REQUIRED, "email");
  if (!normalized) return createValidationSuccess(normalized);
  if (normalized.length > rules.maxLength) return createValidationError(LOGIN_ERROR.INVALID_EMAIL, "email", "Email address is too long.");
  if (!isEmailShapeValid(normalized)) return createValidationError(LOGIN_ERROR.INVALID_EMAIL, "email");
  const domain = getEmailDomain(normalized);
  if (rules.allowedDomains.length && !rules.allowedDomains.includes(domain)) return createValidationError(LOGIN_ERROR.INVALID_EMAIL, "email", "Use an email address from an allowed domain.");
  if (rules.blockedDomains.includes(domain)) return createValidationError(LOGIN_ERROR.INVALID_EMAIL, "email", "This email domain cannot be used.");
  return createValidationSuccess(normalized);
};

export const validateOtp = (value, options = {}) => {
  const rules = createOtpRules(options);
  const normalized = normalizeOtp(value);
  if (rules.required && !normalized) return createValidationError(LOGIN_ERROR.REQUIRED, "otp");
  if (!normalized) return createValidationSuccess(normalized);
  if (rules.numericOnly && !/^\d+$/u.test(normalized)) return createValidationError(LOGIN_ERROR.INVALID_OTP, "otp");
  if (normalized.length !== rules.length) return createValidationError(LOGIN_ERROR.OTP_LENGTH, "otp");
  if (rules.expiresAt > 0 && rules.expiresAt <= now()) return createValidationError(LOGIN_ERROR.OTP_EXPIRED, "otp");
  if (rules.attempts >= rules.maxAttempts) return createValidationError(LOGIN_ERROR.TOO_MANY_ATTEMPTS, "otp");
  return createValidationSuccess(normalized);
};

export const validateDisplayName = (value, options = {}) => {
  const normalized = normalizeDisplayName(value);
  if (options.required && !normalized) return createValidationError(LOGIN_ERROR.REQUIRED, "displayName");
  if (normalized.length > LOGIN_LIMITS.NAME_MAX) return createValidationError(LOGIN_ERROR.UNKNOWN, "displayName", "Display name is too long.");
  return createValidationSuccess(normalized);
};

export const createValidationSuccess = (value) => ({ valid: true, code: "", message: "", field: "", value, error: null, warning: null });
export const createValidationError = (code, field, message = "") => ({ valid: false, code, message: message || LOGIN_ERROR_MESSAGES[code] || LOGIN_ERROR_MESSAGES[LOGIN_ERROR.UNKNOWN], field, value: "", error: { code, message: message || LOGIN_ERROR_MESSAGES[code] || LOGIN_ERROR_MESSAGES[LOGIN_ERROR.UNKNOWN], field }, warning: null });
export const createValidationWarning = (code, field, message) => ({ valid: true, code, message, field, value: "", error: null, warning: { code, message, field } });

export const validateField = (field, value, options = {}) => {
  if (field === LOGIN_FIELDS.EMAIL) return validateEmail(value, options.email);
  if (field === LOGIN_FIELDS.OTP) return validateOtp(value, options.otp);
  if (field === LOGIN_FIELDS.DISPLAY_NAME) return validateDisplayName(value, options.displayName);
  return createValidationSuccess(value);
};

export const validateFields = (fields = {}, options = {}) => {
  const normalized = normalizeFields(fields);
  const results = LOGIN_FIELD_ORDER.reduce((result, field) => { result[field] = validateField(field, normalized[field], options); return result; }, {});
  const errors = Object.values(results).filter((result) => !result.valid);
  return { valid: errors.length === 0, fields: normalized, results, errors, firstError: errors[0] || null };
};

export const validateEmailStep = (fields, options = {}) => { const result = validateEmail(fields.email, options); return { valid: result.valid, fields: { email: result }, errors: result.valid ? [] : [result] }; };
export const validateOtpStep = (fields, options = {}) => { const results = { email: validateEmail(fields.email, options), otp: validateOtp(fields.otp, options.otp) }; const errors = Object.values(results).filter((result) => !result.valid); return { valid: errors.length === 0, fields: results, errors, firstError: errors[0] || null }; };

export const getInvalidFields = (validation) => Object.values(validation?.results || validation?.fields || {}).filter((result) => result && result.valid === false).map((result) => result.field).filter(Boolean);
export const getFirstInvalidField = (validation) => getInvalidFields(validation)[0] || "";
export const hasFieldError = (state, field) => Boolean(state?.fields?.[field]?.error);
export const getFieldError = (state, field) => state?.fields?.[field]?.error?.message || "";
export const getFieldValue = (state, field) => state?.fields?.[field]?.value ?? "";

export const createLoginState = (options = {}) => {
  const fields = normalizeFields(options.fields);
  const step = Object.values(LOGIN_STEP).includes(options.step) ? options.step : LOGIN_STEP.EMAIL;
  return {
    status: LOGIN_STATUS.IDLE,
    step,
    fields: createFieldMap(fields),
    email: fields.email,
    otp: fields.otp,
    rules: { email: createEmailRules(options.emailRules), otp: createOtpRules(options.otpRules), displayName: options.displayNameRules || {} },
    errors: {},
    warnings: {},
    firstError: "",
    validation: { valid: null, pending: false, checkedAt: 0 },
    touchedFields: [],
    dirtyFields: [],
    focusedField: "",
    attempts: 0,
    resendCount: 0,
    resendAvailableAt: 0,
    otpExpiresAt: number(options.otpExpiresAt, 0),
    lockedUntil: 0,
    authenticated: false,
    isOnline: options.isOnline !== false,
    isBusy: false,
    canSubmit: false,
    canContinue: false,
    announcement: "Enter your email address to continue.",
    serverError: null,
    history: [],
    lastUpdatedAt: now(),
  };
};

export const getValues = (state) => LOGIN_FIELD_ORDER.reduce((values, field) => { values[field] = state?.fields?.[field]?.value ?? ""; return values; }, { remember: Boolean(state?.fields?.remember?.value) });
export const createHistoryItem = (event, state, details = {}) => ({ id: id("login-event"), event, step: state.step, status: state.status, field: text(details.field, ""), message: limit(details.message, 240), at: now() });
export const appendHistory = (state, event, details = {}) => ({ ...state, history: [...state.history, createHistoryItem(event, state, details)].slice(-LOGIN_LIMITS.HISTORY_LIMIT) });

export const updateField = (state, field, value, options = {}) => {
  const normalized = normalizeField(field, value);
  const previous = state.fields[field] || createFieldState(field);
  const nextField = { ...previous, value: normalized, dirty: !same(normalized, previous.initialValue), changedAt: now(), error: options.clearError === false ? previous.error : null, warning: null, valid: options.validate === false ? previous.valid : null };
  const fields = { ...state.fields, [field]: nextField };
  const dirtyFields = Object.keys(fields).filter((name) => fields[name].dirty);
  const touchedFields = Object.keys(fields).filter((name) => fields[name].touched);
  const next = { ...state, fields, [field]: normalized, dirtyFields, touchedFields, status: LOGIN_STATUS.EDITING, serverError: null, lastUpdatedAt: now() };
  return appendHistory(next, LOGIN_EVENTS.CHANGE, { field });
};

export const focusField = (state, field) => ({ ...state, focusedField: field, fields: { ...state.fields, [field]: { ...state.fields[field], focused: true } }, lastUpdatedAt: now() });
export const blurField = (state, field, options = {}) => {
  const fieldState = state.fields[field] || createFieldState(field);
  const result = options.validate === false ? null : validateField(field, fieldState.value, state.rules);
  const nextField = { ...fieldState, focused: false, touched: true, valid: result ? result.valid : fieldState.valid, error: result?.error || null, warning: result?.warning || null, validatedAt: result ? now() : fieldState.validatedAt };
  const fields = { ...state.fields, [field]: nextField };
  const errors = { ...state.errors };
  const warnings = { ...state.warnings };
  if (result?.error) errors[field] = result.error;
  else delete errors[field];
  if (result?.warning) warnings[field] = result.warning;
  else delete warnings[field];
  const next = { ...state, fields, errors, warnings, touchedFields: unique([...state.touchedFields, field]), firstError: Object.keys(errors)[0] || "", lastUpdatedAt: now() };
  return appendHistory(next, LOGIN_EVENTS.BLUR, { field });
};

export const markFieldValidating = (state, field, validating = true) => ({ ...state, fields: { ...state.fields, [field]: { ...state.fields[field], validating, valid: validating ? null : state.fields[field].valid } }, validation: { ...state.validation, pending: validating }, lastUpdatedAt: now() });
export const applyFieldValidation = (state, field, result) => {
  const normalized = result || validateField(field, getFieldValue(state, field), state.rules);
  const current = state.fields[field] || createFieldState(field);
  const fields = { ...state.fields, [field]: { ...current, validating: false, valid: normalized.valid, error: normalized.error || null, warning: normalized.warning || null, validatedAt: now() } };
  const errors = { ...state.errors };
  const warnings = { ...state.warnings };
  if (normalized.error) errors[field] = normalized.error; else delete errors[field];
  if (normalized.warning) warnings[field] = normalized.warning; else delete warnings[field];
  return { ...state, fields, errors, warnings, firstError: Object.keys(errors)[0] || "", validation: { ...state.validation, pending: false, checkedAt: now(), valid: Object.keys(errors).length === 0 }, lastUpdatedAt: now() };
};

export const applyValidation = (state, validation) => {
  const results = validation?.results || validation?.fields || {};
  let next = state;
  Object.entries(results).forEach(([field, result]) => { next = applyFieldValidation(next, field, result); });
  return { ...next, validation: { valid: validation.valid, pending: false, checkedAt: now() }, firstError: getFirstInvalidField(validation), status: validation.valid ? LOGIN_STATUS.READY : LOGIN_STATUS.ERROR, canContinue: validation.valid, canSubmit: validation.valid };
};

export const validateCurrentStep = (state) => {
  const values = getValues(state);
  const validation = state.step === LOGIN_STEP.OTP ? validateOtpStep(values, state.rules) : validateEmailStep(values, state.rules);
  return applyValidation(state, { ...validation, results: validation.fields });
};

export const isLocked = (state, at = now()) => number(state.lockedUntil, 0) > at;
export const isOtpExpired = (state, at = now()) => number(state.otpExpiresAt || state.rules.otp.expiresAt, 0) > 0 && number(state.otpExpiresAt || state.rules.otp.expiresAt, 0) <= at;
export const getRemainingLockMs = (state, at = now()) => Math.max(0, number(state.lockedUntil, 0) - at);
export const getRemainingOtpMs = (state, at = now()) => Math.max(0, number(state.otpExpiresAt || state.rules.otp.expiresAt, 0) - at);
export const getRemainingResendMs = (state, at = now()) => Math.max(0, number(state.resendAvailableAt, 0) - at);
export const canResendOtp = (state, at = now()) => state.resendCount < LOGIN_LIMITS.RESEND_LIMIT && getRemainingResendMs(state, at) === 0 && !isLocked(state, at);
export const canContinueFromEmail = (state) => Boolean(state.fields.email?.valid && !isLocked(state));
export const canSubmitOtp = (state) => Boolean(state.fields.email?.valid && state.fields.otp?.valid && !isLocked(state) && state.isOnline);

export const moveToOtpStep = (state, options = {}) => {
  const validated = validateCurrentStep(state);
  if (!validated.canContinue) return validated;
  const expiresAt = number(options.expiresAt, now() + LOGIN_LIMITS.OTP_EXPIRY);
  const next = { ...validated, step: LOGIN_STEP.OTP, status: LOGIN_STATUS.READY, otpExpiresAt: expiresAt, rules: { ...validated.rules, otp: { ...validated.rules.otp, expiresAt } }, announcement: "A verification code was sent. Enter the six-digit code.", lastUpdatedAt: now() };
  return appendHistory(next, LOGIN_EVENTS.NEXT, { message: "Moved to OTP step." });
};

export const moveToEmailStep = (state) => appendHistory({ ...state, step: LOGIN_STEP.EMAIL, status: LOGIN_STATUS.EDITING, announcement: "Enter your email address to continue.", serverError: null, lastUpdatedAt: now() }, LOGIN_EVENTS.BACK);

export const startValidation = (state) => ({ ...state, status: LOGIN_STATUS.VALIDATING, validation: { ...state.validation, pending: true }, isBusy: true, announcement: "Checking your details.", lastUpdatedAt: now() });
export const finishValidation = (state, validation) => ({ ...applyValidation(state, validation), isBusy: false, announcement: validation.valid ? "Details are valid." : "Review the highlighted fields." });

export const startSubmit = (state) => {
  if (isLocked(state)) return setLoginError(state, { code: LOGIN_ERROR.LOCKED, message: LOGIN_ERROR_MESSAGES[LOGIN_ERROR.LOCKED] });
  if (!state.isOnline) return setLoginError(state, { code: LOGIN_ERROR.OFFLINE, message: LOGIN_ERROR_MESSAGES[LOGIN_ERROR.OFFLINE] });
  const validation = validateOtpStep(getValues(state), state.rules);
  const validated = applyValidation(state, { ...validation, results: validation.fields });
  if (!validated.canContinue) return validated;
  return appendHistory({ ...validated, status: LOGIN_STATUS.SUBMITTING, isBusy: true, attempts: state.attempts + 1, serverError: null, announcement: "Verifying your code.", lastUpdatedAt: now() }, LOGIN_EVENTS.SUBMIT);
};

export const completeSubmit = (state, response = {}) => appendHistory({ ...state, status: LOGIN_STATUS.SUCCESS, step: LOGIN_STEP.COMPLETE, isBusy: false, authenticated: true, serverError: null, announcement: text(response.message, "You are signed in."), lastUpdatedAt: now(), response: clone(response) }, LOGIN_EVENTS.SUCCESS);
export const setLoginError = (state, error) => {
  const normalized = normalizeError(error);
  const next = { ...state, status: normalized.code === LOGIN_ERROR.LOCKED ? LOGIN_STATUS.LOCKED : normalized.code === LOGIN_ERROR.OFFLINE ? LOGIN_STATUS.OFFLINE : LOGIN_STATUS.ERROR, isBusy: false, serverError: normalized, announcement: normalized.message, lastUpdatedAt: now() };
  return appendHistory(next, LOGIN_EVENTS.FAILURE, { message: normalized.message });
};

export const failSubmit = (state, error) => {
  const normalized = normalizeError(error);
  if (normalized.code === LOGIN_ERROR.TOO_MANY_ATTEMPTS) return lockLogin(state, now() + LOGIN_LIMITS.OTP_EXPIRY, normalized.message);
  return setLoginError(state, normalized);
};

export const lockLogin = (state, until, message = LOGIN_ERROR_MESSAGES[LOGIN_ERROR.LOCKED]) => appendHistory({ ...state, status: LOGIN_STATUS.LOCKED, isBusy: false, lockedUntil: number(until, now() + LOGIN_LIMITS.OTP_EXPIRY), serverError: normalizeError({ code: LOGIN_ERROR.LOCKED, message, retryable: false }), announcement: message, lastUpdatedAt: now() }, LOGIN_EVENTS.LOCK);
export const unlockLogin = (state) => appendHistory({ ...state, status: LOGIN_STATUS.READY, lockedUntil: 0, serverError: null, announcement: "Login is available again.", lastUpdatedAt: now() }, LOGIN_EVENTS.UNLOCK);
export const setOffline = (state) => setLoginError({ ...state, isOnline: false }, { code: LOGIN_ERROR.OFFLINE, message: LOGIN_ERROR_MESSAGES[LOGIN_ERROR.OFFLINE], retryable: true });
export const setOnline = (state) => ({ ...state, isOnline: true, status: state.status === LOGIN_STATUS.OFFLINE ? LOGIN_STATUS.READY : state.status, serverError: state.status === LOGIN_STATUS.OFFLINE ? null : state.serverError, announcement: state.status === LOGIN_STATUS.OFFLINE ? "Connection restored. You can continue." : state.announcement, lastUpdatedAt: now() });

export const requestResend = (state, options = {}) => {
  if (!canResendOtp(state)) return setLoginError(state, { code: state.resendCount >= LOGIN_LIMITS.RESEND_LIMIT ? LOGIN_ERROR.TOO_MANY_RESENDS : LOGIN_ERROR.LOCKED });
  const next = { ...state, status: LOGIN_STATUS.SUBMITTING, isBusy: true, resendCount: state.resendCount + 1, resendAvailableAt: now() + number(options.cooldown, LOGIN_LIMITS.RESEND_COOLDOWN), otpExpiresAt: now() + LOGIN_LIMITS.OTP_EXPIRY, attempts: 0, announcement: "Requesting a new verification code.", lastUpdatedAt: now() };
  next.rules = { ...next.rules, otp: { ...next.rules.otp, expiresAt: next.otpExpiresAt, attempts: 0 } };
  return appendHistory(next, LOGIN_EVENTS.RESEND);
};

export const completeResend = (state, response = {}) => ({ ...state, status: LOGIN_STATUS.READY, isBusy: false, serverError: null, announcement: text(response.message, "A new verification code was sent."), lastUpdatedAt: now() });
export const failResend = (state, error) => setLoginError(state, error);
export const clearErrors = (state, fields = LOGIN_FIELD_ORDER) => { const nextFields = { ...state.fields }; const errors = { ...state.errors }; const warnings = { ...state.warnings }; fields.forEach((field) => { nextFields[field] = { ...nextFields[field], error: null, warning: null }; delete errors[field]; delete warnings[field]; }); return { ...state, fields: nextFields, errors, warnings, firstError: Object.keys(errors)[0] || "", serverError: null, lastUpdatedAt: now() }; };
export const resetField = (state, field) => updateField({ ...state, fields: { ...state.fields, [field]: { ...state.fields[field], initialValue: "" } }, errors: { ...state.errors, [field]: undefined } }, field, "", { validate: false });
export const resetLogin = (state, options = {}) => createLoginState({ ...options, fields: options.fields || {} });

export const getLoginLabel = (status) => ({ [LOGIN_STATUS.IDLE]: "Ready", [LOGIN_STATUS.EDITING]: "Editing", [LOGIN_STATUS.VALIDATING]: "Checking details", [LOGIN_STATUS.READY]: "Ready to continue", [LOGIN_STATUS.SUBMITTING]: "Signing in", [LOGIN_STATUS.SUCCESS]: "Signed in", [LOGIN_STATUS.ERROR]: "Needs attention", [LOGIN_STATUS.LOCKED]: "Temporarily locked", [LOGIN_STATUS.OFFLINE]: "Offline" }[status] || "Login status");
export const getLoginTone = (status) => ({ [LOGIN_STATUS.IDLE]: "neutral", [LOGIN_STATUS.EDITING]: "info", [LOGIN_STATUS.VALIDATING]: "info", [LOGIN_STATUS.READY]: "success", [LOGIN_STATUS.SUBMITTING]: "info", [LOGIN_STATUS.SUCCESS]: "success", [LOGIN_STATUS.ERROR]: "danger", [LOGIN_STATUS.LOCKED]: "danger", [LOGIN_STATUS.OFFLINE]: "warning" }[status] || "neutral");
export const createLoginNotice = (state) => ({ visible: state.status !== LOGIN_STATUS.IDLE || Boolean(state.serverError), status: state.status, label: getLoginLabel(state.status), tone: getLoginTone(state.status), message: state.serverError?.message || state.announcement, busy: state.isBusy, error: state.serverError, canRetry: Boolean(state.serverError?.retryable), remainingLockMs: getRemainingLockMs(state), remainingOtpMs: getRemainingOtpMs(state), remainingResendMs: getRemainingResendMs(state) });
export const createAnnouncement = (state, previous = "") => { if (state.serverError) return state.serverError.message; if (state.status !== previous) return getLoginLabel(state.status); return state.announcement; };

export const createFieldId = (field) => `login-${field}`;
export const createErrorId = (field) => `${createFieldId(field)}-error`;
export const createHelpId = (field) => `${createFieldId(field)}-help`;
export const createFieldProps = (state, field, handlers = {}, options = {}) => {
  const fieldState = state.fields[field] || createFieldState(field);
  const invalid = Boolean(fieldState.error);
  const describedBy = [fieldState.error && createErrorId(field), options.helpText && createHelpId(field)].filter(Boolean).join(" ") || undefined;
  return { id: createFieldId(field), name: field, value: fieldState.value, onChange: (event) => handlers.onChange?.(field, event?.target?.value ?? event), onBlur: () => handlers.onBlur?.(field), onFocus: () => handlers.onFocus?.(field), "aria-invalid": invalid, "aria-describedby": describedBy, "aria-required": options.required !== false, autoComplete: options.autoComplete || (field === LOGIN_FIELDS.EMAIL ? "email" : "one-time-code"), disabled: state.isBusy || isLocked(state), inputMode: field === LOGIN_FIELDS.OTP ? "numeric" : "email", maxLength: field === LOGIN_FIELDS.OTP ? state.rules.otp.length : undefined };
};

export const createLabelProps = (field, options = {}) => ({ htmlFor: createFieldId(field), children: options.label || (field === LOGIN_FIELDS.EMAIL ? "Email address" : field === LOGIN_FIELDS.OTP ? "Verification code" : "Display name") });
export const createErrorProps = (state, field) => ({ id: createErrorId(field), role: "alert", "aria-live": "polite", hidden: !state.fields[field]?.error, children: state.fields[field]?.error?.message || "" });
export const createHelpProps = (field, textValue) => ({ id: createHelpId(field), children: textValue });
export const createSubmitProps = (state, handlers = {}) => ({ type: "submit", disabled: state.isBusy || !state.canSubmit || isLocked(state), "aria-busy": state.isBusy, "aria-disabled": state.isBusy || !state.canSubmit, onClick: handlers.onSubmit, children: state.isBusy ? "Signing in…" : "Continue" });
export const createNextProps = (state, handlers = {}) => ({ type: "button", disabled: state.isBusy || !state.canContinue || isLocked(state), onClick: handlers.onNext, children: "Send code" });
export const createBackProps = (state, handlers = {}) => ({ type: "button", disabled: state.isBusy, onClick: handlers.onBack, children: "Back" });
export const createResendProps = (state, handlers = {}) => ({ type: "button", disabled: state.isBusy || !canResendOtp(state), onClick: handlers.onResend, "aria-disabled": state.isBusy || !canResendOtp(state), children: getRemainingResendMs(state) > 0 ? `Resend in ${Math.ceil(getRemainingResendMs(state) / 1000)}s` : "Resend code" });

export const createProgress = (state) => ({ step: state.step, emailComplete: Boolean(state.fields.email?.valid), otpComplete: Boolean(state.fields.otp?.valid), percent: state.step === LOGIN_STEP.EMAIL ? state.fields.email?.valid ? 50 : 0 : state.fields.otp?.valid ? 100 : 50, label: state.step === LOGIN_STEP.EMAIL ? "Step 1 of 2" : "Step 2 of 2" });
export const createLoginSummary = (state) => ({ status: state.status, step: state.step, label: getLoginLabel(state.status), tone: getLoginTone(state.status), email: state.fields.email?.value || "", emailValid: Boolean(state.fields.email?.valid), otpValid: Boolean(state.fields.otp?.valid), attempts: state.attempts, resendCount: state.resendCount, authenticated: state.authenticated, online: state.isOnline, busy: state.isBusy });

export const loginReducer = (state, action = {}) => {
  const current = state || createLoginState();
  switch (action.type) {
    case LOGIN_EVENTS.CHANGE: return updateField(current, action.field, action.value, action.options);
    case LOGIN_EVENTS.FOCUS: return focusField(current, action.field);
    case LOGIN_EVENTS.BLUR: return blurField(current, action.field, action.options);
    case LOGIN_EVENTS.VALIDATE: return startValidation(current);
    case LOGIN_EVENTS.VALIDATED: return finishValidation(current, action.validation);
    case LOGIN_EVENTS.NEXT: return moveToOtpStep(current, action);
    case LOGIN_EVENTS.BACK: return moveToEmailStep(current);
    case LOGIN_EVENTS.SUBMIT: return startSubmit(current);
    case LOGIN_EVENTS.SUCCESS: return completeSubmit(current, action.response);
    case LOGIN_EVENTS.FAILURE: return failSubmit(current, action.error);
    case LOGIN_EVENTS.RESEND: return requestResend(current, action);
    case "resend-success": return completeResend(current, action.response);
    case "resend-failure": return failResend(current, action.error);
    case LOGIN_EVENTS.LOCK: return lockLogin(current, action.until, action.message);
    case LOGIN_EVENTS.UNLOCK: return unlockLogin(current);
    case LOGIN_EVENTS.OFFLINE: return setOffline(current);
    case LOGIN_EVENTS.ONLINE: return setOnline(current);
    case LOGIN_EVENTS.RESET: return resetLogin(current, action);
    case "clear-errors": return clearErrors(current, action.fields);
    default: return current;
  }
};

export const createLoginController = (options = {}) => {
  let state = createLoginState(options);
  let previousStatus = state.status;
  let destroyed = false;
  let validationTimer = null;
  const listeners = new Set();
  const emit = (action) => listeners.forEach((listener) => { try { listener({ action, state: clone(state), notice: createLoginNotice(state), announcement: createAnnouncement(state, previousStatus) }); } catch { /* isolate listeners */ } });
  const dispatch = (action) => { if (destroyed) return state; previousStatus = state.status; state = loginReducer(state, action); emit(action); return state; };
  const change = (field, value, actionOptions = {}) => { const next = dispatch({ type: LOGIN_EVENTS.CHANGE, field, value, options: actionOptions }); if (actionOptions.validate) scheduleValidation(field); return next; };
  const scheduleValidation = (field) => { if (validationTimer) clearTimeout(validationTimer); validationTimer = setTimeout(() => { validationTimer = null; dispatch({ type: LOGIN_EVENTS.BLUR, field, options: { validate: true } }); }, LOGIN_LIMITS.VALIDATION_DEBOUNCE); };
  const validate = () => dispatch({ type: LOGIN_EVENTS.VALIDATED, validation: state.step === LOGIN_STEP.OTP ? validateOtpStep(getValues(state), state.rules) : validateEmailStep(getValues(state), state.rules) });
  const subscribe = (listener) => { if (typeof listener !== "function") return () => {}; listeners.add(listener); return () => listeners.delete(listener); };
  const getState = () => clone(state);
  const reset = () => dispatch({ type: LOGIN_EVENTS.RESET });
  const destroy = () => { if (validationTimer) clearTimeout(validationTimer); destroyed = true; listeners.clear(); };
  return { getState, dispatch, change, validate, scheduleValidation, subscribe, reset, destroy };
};

export const parseApiError = (error) => {
  const source = plain(error?.response?.data) ? error.response.data : plain(error) ? error : {};
  const status = integer(error?.response?.status || source.status, 0);
  if (status === 401 || status === 403) return normalizeError({ code: LOGIN_ERROR.UNAUTHORIZED, message: source.message, status, retryable: false });
  if (status === 429) return normalizeError({ code: LOGIN_ERROR.TOO_MANY_ATTEMPTS, message: source.message, status, retryable: false });
  if (status >= 500) return normalizeError({ code: LOGIN_ERROR.SERVER, message: source.message, status, retryable: true });
  if (!isBrowser() || !navigator.onLine) return normalizeError({ code: LOGIN_ERROR.OFFLINE, message: LOGIN_ERROR_MESSAGES[LOGIN_ERROR.OFFLINE], retryable: true });
  return normalizeError({ code: source.code || LOGIN_ERROR.NETWORK, message: source.message, status, retryable: true });
};

export const createLoginPayload = (state, options = {}) => ({ email: normalizeEmail(getFieldValue(state, LOGIN_FIELDS.EMAIL)), otp: normalizeOtp(getFieldValue(state, LOGIN_FIELDS.OTP)), displayName: normalizeDisplayName(getFieldValue(state, LOGIN_FIELDS.DISPLAY_NAME)), remember: Boolean(getFieldValue(state, LOGIN_FIELDS.REMEMBER)), clientRequestId: text(options.clientRequestId, id("request")), clientTimestamp: new Date().toISOString() });
export const isLoginReady = (state) => state.step === LOGIN_STEP.EMAIL ? canContinueFromEmail(state) : canSubmitOtp(state);
export const getFocusTarget = (state) => state.firstError || (state.step === LOGIN_STEP.EMAIL ? LOGIN_FIELDS.EMAIL : LOGIN_FIELDS.OTP);
export const createFocusInstruction = (state) => ({ field: getFocusTarget(state), id: createFieldId(getFocusTarget(state)), shouldFocus: Boolean(state.firstError), preventScroll: true });
export const createKeyboardMap = (state, handlers = {}) => ({ Enter: state.step === LOGIN_STEP.EMAIL ? handlers.onNext : handlers.onSubmit, Escape: handlers.onReset, ArrowLeft: state.step === LOGIN_STEP.OTP ? handlers.onBack : undefined });

export const createLoginAnalytics = (state) => ({ step: state.step, status: state.status, attempts: state.attempts, resendCount: state.resendCount, validationErrors: Object.keys(state.errors), touchedFields: state.touchedFields, dirtyFields: state.dirtyFields, duration: state.lastUpdatedAt - (state.history[0]?.at || state.lastUpdatedAt), online: state.isOnline });
export const serializeLoginState = (state) => safeJson({ version: 1, exportedAt: now(), state: { ...state, serverError: null, otp: "", fields: { ...state.fields, otp: { ...state.fields.otp, value: "", initialValue: "" } } } });
export const restoreLoginState = (serialized, options = {}) => { try { const parsed = typeof serialized === "string" ? JSON.parse(serialized) : serialized; const restored = parsed?.state || {}; return { ...createLoginState(options), ...restored, status: LOGIN_STATUS.IDLE, isBusy: false, authenticated: false, otp: "", fields: { ...createFieldMap(restored), otp: createFieldState(LOGIN_FIELDS.OTP) }, announcement: "Login form restored. Enter your verification code." }; } catch { return createLoginState(options); } };

export const createLoginDebugSnapshot = (state) => ({ summary: createLoginSummary(state), notice: createLoginNotice(state), progress: createProgress(state), focus: createFocusInstruction(state), analytics: createLoginAnalytics(state), values: { email: state.fields.email?.value || "", otpPresent: Boolean(state.fields.otp?.value) }, history: state.history.slice(-10) });

export const createLoginFieldDefinitions = (options = {}) => ({
  [LOGIN_FIELDS.EMAIL]: { label: "Email address", type: "email", required: true, autoComplete: "email", inputMode: "email", placeholder: options.emailPlaceholder || "you@example.com", helpText: "We will send a one-time verification code to this address." },
  [LOGIN_FIELDS.OTP]: { label: "Verification code", type: "text", required: true, autoComplete: "one-time-code", inputMode: "numeric", placeholder: options.otpPlaceholder || "000000", helpText: "Enter the six-digit code sent to your email." },
  [LOGIN_FIELDS.DISPLAY_NAME]: { label: "Display name", type: "text", required: false, autoComplete: "name", inputMode: "text", placeholder: options.namePlaceholder || "Optional" },
});

export const createLoginFormProps = (state, handlers = {}, options = {}) => ({ noValidate: true, onSubmit: handlers.onSubmit, onKeyDown: (event) => { const action = createKeyboardMap(state, handlers)[event.key]; if (action) { event.preventDefault(); action(event); } }, "aria-busy": state.isBusy, "data-login-step": state.step, "data-login-status": state.status, autoComplete: options.autoComplete || "on" });
export const createStepProps = (state) => ({ role: "group", "aria-label": state.step === LOGIN_STEP.EMAIL ? "Email verification step" : "One-time password step", "data-step": state.step });
export const createLiveRegionProps = (state) => ({ role: "status", "aria-live": "polite", "aria-atomic": true, children: state.serverError?.message || state.announcement });
export const createStatusPanelProps = (state) => ({ role: state.serverError ? "alert" : "status", "data-tone": getLoginTone(state.status), hidden: !state.serverError && state.status === LOGIN_STATUS.IDLE, children: createLoginNotice(state).message });

export const calculatePasswordlessTrust = (state, options = {}) => {
  const signals = [state.fields.email?.valid, state.fields.otp?.valid, state.isOnline, !isLocked(state)].filter(Boolean).length;
  const total = 4;
  return { score: Math.round((signals / total) * 100), trusted: signals === total, signals, total, reason: options.reason || "verification-state" };
};

export const getOtpDigitValues = (state) => normalizeOtp(getFieldValue(state, LOGIN_FIELDS.OTP)).split("").map((digit) => digit || "");
export const updateOtpDigit = (state, index, value) => { const digits = getOtpDigitValues(state); digits[clamp(integer(index, 0), 0, state.rules.otp.length - 1)] = text(value).replace(/\D/g, "").slice(-1); return updateField(state, LOGIN_FIELDS.OTP, digits.join("")); };
export const createOtpDigitProps = (state, index, handlers = {}) => ({ value: getOtpDigitValues(state)[index] || "", maxLength: 1, inputMode: "numeric", autoComplete: index === 0 ? "one-time-code" : "off", "aria-label": `Verification digit ${index + 1} of ${state.rules.otp.length}`, onChange: (event) => handlers.onDigit?.(index, event.target.value), onKeyDown: (event) => handlers.onKeyDown?.(index, event), disabled: state.isBusy || isLocked(state) });
export const getNextOtpIndex = (index, length) => Math.min(integer(index, 0) + 1, Math.max(0, integer(length, LOGIN_LIMITS.OTP_LENGTH) - 1));
export const getPreviousOtpIndex = (index) => Math.max(0, integer(index, 0) - 1);

export const createCooldownState = (state, at = now()) => ({ resendMs: getRemainingResendMs(state, at), otpMs: getRemainingOtpMs(state, at), lockMs: getRemainingLockMs(state, at), resendSeconds: Math.ceil(getRemainingResendMs(state, at) / 1000), otpSeconds: Math.ceil(getRemainingOtpMs(state, at) / 1000), lockSeconds: Math.ceil(getRemainingLockMs(state, at) / 1000), canResend: canResendOtp(state, at), expired: isOtpExpired(state, at), locked: isLocked(state, at) });
export const formatSeconds = (value) => { const seconds = Math.max(0, integer(value, 0)); const minutes = Math.floor(seconds / 60); const remainder = seconds % 60; return minutes ? `${minutes}:${String(remainder).padStart(2, "0")}` : `${remainder}s`; };
export const createCooldownLabels = (state, at = now()) => { const cooldown = createCooldownState(state, at); return { resend: cooldown.canResend ? "Resend code" : `Resend in ${formatSeconds(cooldown.resendSeconds)}`, otp: cooldown.expired ? "Code expired" : `Code expires in ${formatSeconds(cooldown.otpSeconds)}`, lock: cooldown.locked ? `Try again in ${formatSeconds(cooldown.lockSeconds)}` : "" }; };

export const canUseRememberMe = (options = {}) => options.enabled !== false && isBrowser();
export const rememberStorageKey = (options = {}) => `bug-tracker:login:${limit(options.scope, 80, "tester")}`;
export const readRememberedEmail = (options = {}) => { if (!canUseRememberMe(options)) return ""; try { return normalizeEmail(window.localStorage.getItem(rememberStorageKey(options))); } catch { return ""; } };
export const writeRememberedEmail = (email, options = {}) => { if (!canUseRememberMe(options)) return false; try { window.localStorage.setItem(rememberStorageKey(options), normalizeEmail(email)); return true; } catch { return false; } };
export const clearRememberedEmail = (options = {}) => { if (!canUseRememberMe(options)) return false; try { window.localStorage.removeItem(rememberStorageKey(options)); return true; } catch { return false; } };

export const attachLoginLifecycle = (controller) => {
  if (!isBrowser() || !controller) return () => {};
  const onOffline = () => controller.dispatch({ type: LOGIN_EVENTS.OFFLINE });
  const onOnline = () => controller.dispatch({ type: LOGIN_EVENTS.ONLINE });
  const onVisibility = () => { if (document.visibilityState === "visible" && controller.getState().status === LOGIN_STATUS.LOCKED && !isLocked(controller.getState())) controller.dispatch({ type: LOGIN_EVENTS.UNLOCK }); };
  window.addEventListener("offline", onOffline);
  window.addEventListener("online", onOnline);
  document.addEventListener("visibilitychange", onVisibility);
  return () => { window.removeEventListener("offline", onOffline); window.removeEventListener("online", onOnline); document.removeEventListener("visibilitychange", onVisibility); };
};

export const createLoginRequestGuard = (state) => ({ allowed: isLoginReady(state) && !state.isBusy && !isLocked(state) && state.isOnline, reasons: [!isLoginReady(state) && "form-invalid", state.isBusy && "request-active", isLocked(state) && "flow-locked", !state.isOnline && "offline"].filter(Boolean) });
export const createEmailRequestGuard = (state) => ({ allowed: canContinueFromEmail(state) && !state.isBusy && state.isOnline, reasons: [!canContinueFromEmail(state) && "email-invalid", state.isBusy && "request-active", !state.isOnline && "offline"].filter(Boolean) });
export const createOtpRequestGuard = (state) => ({ allowed: canSubmitOtp(state) && !state.isBusy, reasons: [!canSubmitOtp(state) && "otp-invalid", state.isBusy && "request-active"].filter(Boolean) });

export const getFieldAnnouncement = (field, result) => result?.valid ? `${field} is valid.` : `${field}: ${result?.message || LOGIN_ERROR_MESSAGES[LOGIN_ERROR.UNKNOWN]}`;
export const getStepAnnouncement = (step) => step === LOGIN_STEP.EMAIL ? "Email step. Enter your email address." : step === LOGIN_STEP.OTP ? "Verification step. Enter the code sent to your email." : "Login complete.";
export const createErrorSummary = (state) => Object.entries(state.errors).map(([field, error]) => ({ field, id: createFieldId(field), errorId: createErrorId(field), message: error.message }));
export const createErrorSummaryProps = (state, handlers = {}) => ({ role: "alert", tabIndex: -1, hidden: createErrorSummary(state).length === 0, "aria-labelledby": "login-error-summary-title", children: createErrorSummary(state), onLinkClick: (field) => handlers.onFocusField?.(field) });

export const mergeLoginState = (state, patch = {}) => {
  const next = { ...state, ...patch, fields: { ...state.fields, ...(patch.fields || {}) }, lastUpdatedAt: now() };
  return { ...next, dirtyFields: Object.keys(next.fields).filter((field) => next.fields[field].dirty), touchedFields: Object.keys(next.fields).filter((field) => next.fields[field].touched) };
};
export const compareLoginStates = (before, after) => ({ changed: !same(before, after), fields: LOGIN_FIELD_ORDER.filter((field) => !same(before?.fields?.[field]?.value, after?.fields?.[field]?.value)), statusChanged: before?.status !== after?.status, stepChanged: before?.step !== after?.step });
export const getChangedFields = (before, after) => compareLoginStates(before, after).fields;
export const isFormPristine = (state) => state.dirtyFields.length === 0;
export const isFormTouched = (state) => state.touchedFields.length > 0;
export const getCompletionPercent = (state) => { const fields = state.step === LOGIN_STEP.EMAIL ? [LOGIN_FIELDS.EMAIL] : [LOGIN_FIELDS.EMAIL, LOGIN_FIELDS.OTP]; const complete = fields.filter((field) => state.fields[field]?.valid).length; return Math.round((complete / fields.length) * 100); };
export const createCompletionLabel = (state) => `${getCompletionPercent(state)}% complete`;

export const createLoginMetrics = (state) => ({ completion: getCompletionPercent(state), status: state.status, step: state.step, attempts: state.attempts, resends: state.resendCount, errors: Object.keys(state.errors).length, warnings: Object.keys(state.warnings).length, touched: state.touchedFields.length, dirty: state.dirtyFields.length, history: state.history.length, online: state.isOnline, locked: isLocked(state), otpExpired: isOtpExpired(state) });
export const sanitizeLoginState = (state) => ({ ...clone(state), otp: "", fields: { ...state.fields, otp: { ...state.fields.otp, value: "", initialValue: "" } }, serverError: state.serverError ? { ...state.serverError, message: limit(state.serverError.message, LOGIN_LIMITS.MESSAGE_MAX) } : null });
export const exportLoginDiagnostics = (state) => safeJson({ version: 1, createdAt: now(), metrics: createLoginMetrics(state), summary: createLoginSummary(state), history: state.history.slice(-10), errors: createErrorSummary(state) });

export const createDefaultLoginOptions = (options = {}) => ({
  emailRules: createEmailRules(options.emailRules),
  otpRules: createOtpRules(options.otpRules),
  displayNameRules: options.displayNameRules || {},
  rememberEnabled: options.rememberEnabled !== false,
  autoValidate: options.autoValidate !== false,
  autoFocus: options.autoFocus !== false,
  scope: limit(options.scope, 80, "tester"),
  announcements: options.announcements !== false,
});

export const hydrateLoginState = (options = {}) => {
  const defaults = createDefaultLoginOptions(options);
  const remembered = options.rememberedEmail || readRememberedEmail(defaults);
  return createLoginState({ ...options, ...defaults, fields: { ...(options.fields || {}), email: remembered || options.fields?.email || "" } });
};

export const createLoginControllerWithLifecycle = (options = {}) => {
  const controller = createLoginController(hydrateLoginState(options));
  const detach = attachLoginLifecycle(controller);
  const destroy = controller.destroy;
  controller.destroy = () => { detach(); destroy(); };
  return controller;
};

export const createLoginTestCases = () => ({
  emptyEmail: { value: "", valid: false, code: LOGIN_ERROR.REQUIRED },
  malformedEmail: { value: "tester", valid: false, code: LOGIN_ERROR.INVALID_EMAIL },
  validEmail: { value: "tester@example.com", valid: true, code: "" },
  shortOtp: { value: "123", valid: false, code: LOGIN_ERROR.OTP_LENGTH },
  nonNumericOtp: { value: "12ab56", valid: false, code: LOGIN_ERROR.OTP_LENGTH },
  validOtp: { value: "123456", valid: true, code: "" },
});

export const runValidationSmokeTest = () => {
  const tests = createLoginTestCases();
  return Object.entries(tests).map(([name, test]) => { const result = name.includes("Email") || name.includes("email") ? validateEmail(test.value) : validateOtp(test.value); return { name, expected: test.valid, actual: result.valid, passed: result.valid === test.valid, code: result.code }; });
};

export const loginFieldConfig = Object.freeze({
  email: { id: "login-email", label: "Email address", kind: "email", required: true, step: LOGIN_STEP.EMAIL },
  otp: { id: "login-otp", label: "Verification code", kind: "otp", required: true, step: LOGIN_STEP.OTP },
  displayName: { id: "login-display-name", label: "Display name", kind: "text", required: false, step: LOGIN_STEP.EMAIL },
  remember: { id: "login-remember", label: "Remember this device", kind: "boolean", required: false, step: LOGIN_STEP.EMAIL },
});

export const getConfiguredField = (field) => loginFieldConfig[field] || { id: createFieldId(field), label: field, kind: "text", required: false };
export const getConfiguredFieldLabel = (field) => getConfiguredField(field).label;
export const getConfiguredFieldKind = (field) => getConfiguredField(field).kind;
export const getConfiguredFieldStep = (field) => getConfiguredField(field).step || LOGIN_STEP.EMAIL;
export const isConfiguredFieldRequired = (field) => Boolean(getConfiguredField(field).required);
export const isOtpField = (field) => field === LOGIN_FIELDS.OTP;
export const isEmailField = (field) => field === LOGIN_FIELDS.EMAIL;
export const isOptionalField = (field) => !isConfiguredFieldRequired(field);
export const getLoginFieldsForStep = (step) => Object.keys(loginFieldConfig).filter((field) => getConfiguredFieldStep(field) === step);
export const getRequiredFieldsForStep = (step) => getLoginFieldsForStep(step).filter(isConfiguredFieldRequired);
export const getVisibleFieldsForStep = (step, options = {}) => getLoginFieldsForStep(step).filter((field) => options.hideDisplayName && field === LOGIN_FIELDS.DISPLAY_NAME ? false : true);
export const isFieldKnown = (field) => Object.prototype.hasOwnProperty.call(loginFieldConfig, field);
export const fieldHasValue = (state, field) => text(getFieldValue(state, field)).trim().length > 0;
export const fieldIsTouched = (state, field) => Boolean(state.fields[field]?.touched);
export const fieldIsFocused = (state, field) => Boolean(state.fields[field]?.focused);
export const fieldIsDirty = (state, field) => Boolean(state.fields[field]?.dirty);
export const fieldIsValid = (state, field) => state.fields[field]?.valid === true;
export const fieldIsInvalid = (state, field) => state.fields[field]?.valid === false;
export const fieldIsValidating = (state, field) => Boolean(state.fields[field]?.validating);
export const fieldHasWarning = (state, field) => Boolean(state.fields[field]?.warning);
export const getFieldWarning = (state, field) => state.fields[field]?.warning?.message || "";
export const getFieldValidationState = (state, field) => ({ valid: fieldIsValid(state, field), invalid: fieldIsInvalid(state, field), validating: fieldIsValidating(state, field), touched: fieldIsTouched(state, field), dirty: fieldIsDirty(state, field), focused: fieldIsFocused(state, field) });
export const getFieldStatusLabel = (state, field) => fieldIsValidating(state, field) ? "Checking" : fieldIsInvalid(state, field) ? "Invalid" : fieldIsValid(state, field) ? "Valid" : "Not checked";
export const getFieldStatusTone = (state, field) => fieldIsInvalid(state, field) ? "danger" : fieldIsValid(state, field) ? "success" : fieldIsValidating(state, field) ? "info" : "neutral";

export const createFieldStatusProps = (state, field) => ({ id: `${createFieldId(field)}-status`, role: "status", "aria-live": "polite", "data-status": getFieldStatusLabel(state, field), "data-tone": getFieldStatusTone(state, field), children: getFieldStatusLabel(state, field) });
export const createFieldContainerProps = (state, field) => ({ "data-field": field, "data-touched": fieldIsTouched(state, field), "data-dirty": fieldIsDirty(state, field), "data-invalid": fieldIsInvalid(state, field), "data-validating": fieldIsValidating(state, field) });
export const createFieldDescription = (state, field, options = {}) => state.fields[field]?.error?.message || state.fields[field]?.warning?.message || options.helpText || "";
export const createFieldDescriptionProps = (state, field, options = {}) => ({ id: `${createFieldId(field)}-description`, hidden: !createFieldDescription(state, field, options), children: createFieldDescription(state, field, options) });
export const createRequiredIndicator = (field) => isConfiguredFieldRequired(field) ? "Required" : "Optional";
export const createFieldAnnouncement = (state, field) => `${getConfiguredFieldLabel(field)} ${getFieldStatusLabel(state, field)}${getFieldError(state, field) ? `: ${getFieldError(state, field)}` : ""}.`;
export const createAllFieldAnnouncements = (state) => getVisibleFieldsForStep(state.step).map((field) => createFieldAnnouncement(state, field));

export const actionChange = (field, value, options = {}) => ({ type: LOGIN_EVENTS.CHANGE, field, value, options });
export const actionFocus = (field) => ({ type: LOGIN_EVENTS.FOCUS, field });
export const actionBlur = (field, options = {}) => ({ type: LOGIN_EVENTS.BLUR, field, options });
export const actionValidate = () => ({ type: LOGIN_EVENTS.VALIDATE });
export const actionValidated = (validation) => ({ type: LOGIN_EVENTS.VALIDATED, validation });
export const actionNext = (options = {}) => ({ type: LOGIN_EVENTS.NEXT, ...options });
export const actionBack = () => ({ type: LOGIN_EVENTS.BACK });
export const actionSubmit = (options = {}) => ({ type: LOGIN_EVENTS.SUBMIT, ...options });
export const actionSuccess = (response) => ({ type: LOGIN_EVENTS.SUCCESS, response });
export const actionFailure = (error) => ({ type: LOGIN_EVENTS.FAILURE, error });
export const actionResend = (options = {}) => ({ type: LOGIN_EVENTS.RESEND, ...options });
export const actionResendSuccess = (response) => ({ type: "resend-success", response });
export const actionResendFailure = (error) => ({ type: "resend-failure", error });
export const actionReset = (options = {}) => ({ type: LOGIN_EVENTS.RESET, ...options });
export const actionLock = (until, message) => ({ type: LOGIN_EVENTS.LOCK, until, message });
export const actionUnlock = () => ({ type: LOGIN_EVENTS.UNLOCK });
export const actionOffline = () => ({ type: LOGIN_EVENTS.OFFLINE });
export const actionOnline = () => ({ type: LOGIN_EVENTS.ONLINE });
export const actionClearErrors = (fields) => ({ type: "clear-errors", fields });
export const actionMarkEmail = (value) => actionChange(LOGIN_FIELDS.EMAIL, value, { validate: true });
export const actionMarkOtp = (value) => actionChange(LOGIN_FIELDS.OTP, value, { validate: true });
export const actionMarkName = (value) => actionChange(LOGIN_FIELDS.DISPLAY_NAME, value, { validate: true });
export const actionRememberDevice = (value) => actionChange(LOGIN_FIELDS.REMEMBER, value, { validate: false });
export const actionSubmitEmail = () => actionNext();
export const actionSubmitOtp = () => actionSubmit();
export const actionReturnToEmail = () => actionBack();
export const actionRequestNewCode = () => actionResend();

export const dispatchChange = (controller, field, value, options = {}) => controller?.dispatch?.(actionChange(field, value, options));
export const dispatchFocus = (controller, field) => controller?.dispatch?.(actionFocus(field));
export const dispatchBlur = (controller, field, options = {}) => controller?.dispatch?.(actionBlur(field, options));
export const dispatchNext = (controller, options = {}) => controller?.dispatch?.(actionNext(options));
export const dispatchBack = (controller) => controller?.dispatch?.(actionBack());
export const dispatchSubmit = (controller, options = {}) => controller?.dispatch?.(actionSubmit(options));
export const dispatchResend = (controller, options = {}) => controller?.dispatch?.(actionResend(options));
export const dispatchReset = (controller, options = {}) => controller?.dispatch?.(actionReset(options));
export const dispatchOffline = (controller) => controller?.dispatch?.(actionOffline());
export const dispatchOnline = (controller) => controller?.dispatch?.(actionOnline());
export const dispatchFailure = (controller, error) => controller?.dispatch?.(actionFailure(error));
export const dispatchSuccess = (controller, response) => controller?.dispatch?.(actionSuccess(response));
export const dispatchLock = (controller, until, message) => controller?.dispatch?.(actionLock(until, message));
export const dispatchUnlock = (controller) => controller?.dispatch?.(actionUnlock());

export const getEmailInputProps = (state, handlers = {}) => createFieldProps(state, LOGIN_FIELDS.EMAIL, handlers, { required: true, autoComplete: "email", helpText: "We will use this address for verification." });
export const getOtpInputProps = (state, handlers = {}) => ({ ...createFieldProps(state, LOGIN_FIELDS.OTP, handlers, { required: true, autoComplete: "one-time-code" }), pattern: "[0-9]*", inputMode: "numeric", maxLength: state.rules.otp.length });
export const getNameInputProps = (state, handlers = {}) => createFieldProps(state, LOGIN_FIELDS.DISPLAY_NAME, handlers, { required: false, autoComplete: "name" });
export const getRememberInputProps = (state, handlers = {}) => ({ id: createFieldId(LOGIN_FIELDS.REMEMBER), name: LOGIN_FIELDS.REMEMBER, type: "checkbox", checked: Boolean(getFieldValue(state, LOGIN_FIELDS.REMEMBER)), onChange: (event) => handlers.onChange?.(LOGIN_FIELDS.REMEMBER, event.target.checked), disabled: state.isBusy });
export const getEmailErrorProps = (state) => createErrorProps(state, LOGIN_FIELDS.EMAIL);
export const getOtpErrorProps = (state) => createErrorProps(state, LOGIN_FIELDS.OTP);
export const getNameErrorProps = (state) => createErrorProps(state, LOGIN_FIELDS.DISPLAY_NAME);
export const getEmailStatusProps = (state) => createFieldStatusProps(state, LOGIN_FIELDS.EMAIL);
export const getOtpStatusProps = (state) => createFieldStatusProps(state, LOGIN_FIELDS.OTP);
export const getNameStatusProps = (state) => createFieldStatusProps(state, LOGIN_FIELDS.DISPLAY_NAME);
export const getEmailContainerProps = (state) => createFieldContainerProps(state, LOGIN_FIELDS.EMAIL);
export const getOtpContainerProps = (state) => createFieldContainerProps(state, LOGIN_FIELDS.OTP);
export const getNameContainerProps = (state) => createFieldContainerProps(state, LOGIN_FIELDS.DISPLAY_NAME);

export const normalizeServerFieldErrors = (errors = {}) => Object.entries(plain(errors) ? errors : {}).reduce((result, [field, value]) => { result[field] = normalizeError({ code: LOGIN_ERROR.UNKNOWN, message: text(value), field }, LOGIN_ERROR.UNKNOWN); return result; }, {});
export const applyServerFieldErrors = (state, errors = {}) => { const normalized = normalizeServerFieldErrors(errors); let next = state; Object.entries(normalized).forEach(([field, error]) => { next = applyFieldValidation(next, field, { valid: false, error, warning: null }); }); return { ...next, status: LOGIN_STATUS.ERROR, serverFieldErrors: normalized, firstError: Object.keys(normalized)[0] || "" }; };
export const getServerErrorMessage = (state) => state.serverError?.message || "";
export const hasServerError = (state) => Boolean(state.serverError);
export const hasServerFieldErrors = (state) => Object.keys(state.serverFieldErrors || {}).length > 0;
export const clearServerError = (state) => ({ ...state, serverError: null, serverFieldErrors: {}, lastUpdatedAt: now() });
export const clearServerFieldError = (state, field) => ({ ...state, serverFieldErrors: Object.fromEntries(Object.entries(state.serverFieldErrors || {}).filter(([name]) => name !== field)) });
export const mergeServerError = (state, error) => ({ ...state, serverError: normalizeError(error), lastUpdatedAt: now() });
export const shouldFocusErrorSummary = (state) => Boolean(state.serverError || Object.keys(state.errors).length > 0);
export const getErrorFocusOrder = (state) => unique([state.firstError, LOGIN_FIELDS.EMAIL, LOGIN_FIELDS.OTP, LOGIN_FIELDS.DISPLAY_NAME]);
export const getNextErrorField = (state, currentField = "") => { const fields = getErrorFocusOrder(state); const index = fields.indexOf(currentField); return fields[index + 1] || fields[0] || ""; };
export const getPreviousErrorField = (state, currentField = "") => { const fields = getErrorFocusOrder(state); const index = fields.indexOf(currentField); return fields[index - 1] || fields[fields.length - 1] || ""; };

export const createApiRequestContext = (state, options = {}) => ({ requestId: text(options.requestId, id("request")), step: state.step, email: normalizeEmail(getFieldValue(state, LOGIN_FIELDS.EMAIL)), attempt: state.attempts + 1, resendCount: state.resendCount, signal: options.signal, client: "bug-tracker-web" });
export const createEmailRequestBody = (state, options = {}) => ({ email: normalizeEmail(getFieldValue(state, LOGIN_FIELDS.EMAIL)), requestId: text(options.requestId, id("email-request")), remember: Boolean(getFieldValue(state, LOGIN_FIELDS.REMEMBER)) });
export const createOtpRequestBody = (state, options = {}) => ({ email: normalizeEmail(getFieldValue(state, LOGIN_FIELDS.EMAIL)), otp: normalizeOtp(getFieldValue(state, LOGIN_FIELDS.OTP)), requestId: text(options.requestId, id("otp-request")), remember: Boolean(getFieldValue(state, LOGIN_FIELDS.REMEMBER)) });
export const createResendRequestBody = (state, options = {}) => ({ email: normalizeEmail(getFieldValue(state, LOGIN_FIELDS.EMAIL)), requestId: text(options.requestId, id("resend-request")), force: Boolean(options.force) });
export const requestSucceeded = (response) => Boolean(response && response.ok !== false && !response.error);
export const responseMessage = (response, fallback) => text(response?.message || response?.detail, fallback);
export const responseOtpExpiry = (response, fallback = now() + LOGIN_LIMITS.OTP_EXPIRY) => number(response?.expiresAt || response?.otpExpiresAt, fallback);
export const responseAuthToken = (response) => text(response?.token || response?.accessToken, "");
export const responseUser = (response) => plain(response?.user) ? clone(response.user) : null;
export const responseNeedsOtp = (response) => Boolean(response?.requiresOtp || response?.step === LOGIN_STEP.OTP);
export const responseIsLocked = (response) => Boolean(response?.locked || response?.code === LOGIN_ERROR.LOCKED);

export const createLoginExecution = (controller, options = {}) => {
  const emailRequest = options.emailRequest;
  const otpRequest = options.otpRequest;
  const resendRequest = options.resendRequest;
  const sendEmail = async () => {
    const state = controller.getState();
    const guard = createEmailRequestGuard(state);
    if (!guard.allowed) return state;
    controller.dispatch(actionValidate());
    const validated = controller.validate();
    if (!validated.canContinue || typeof emailRequest !== "function") return validated;
    controller.dispatch(actionSubmit());
    try { const response = await emailRequest(createEmailRequestBody(controller.getState()), createApiRequestContext(controller.getState(), options)); controller.dispatch(actionResendSuccess(response)); return moveToOtpStep(controller.getState(), { expiresAt: responseOtpExpiry(response) }); } catch (error) { return controller.dispatch(actionFailure(parseApiError(error))); }
  };
  const verifyOtp = async () => {
    const state = controller.getState();
    const guard = createOtpRequestGuard(state);
    if (!guard.allowed || typeof otpRequest !== "function") return state;
    controller.dispatch(actionSubmit());
    if (controller.getState().status !== LOGIN_STATUS.SUBMITTING) return controller.getState();
    try { const response = await otpRequest(createOtpRequestBody(controller.getState()), createApiRequestContext(controller.getState(), options)); return controller.dispatch(requestSucceeded(response) ? actionSuccess(response) : actionFailure(response)); } catch (error) { return controller.dispatch(actionFailure(parseApiError(error))); }
  };
  const resend = async () => {
    const state = controller.getState();
    if (!canResendOtp(state) || typeof resendRequest !== "function") return state;
    controller.dispatch(actionResend());
    try { const response = await resendRequest(createResendRequestBody(controller.getState()), createApiRequestContext(controller.getState(), options)); controller.dispatch(actionResendSuccess(response)); return controller.getState(); } catch (error) { return controller.dispatch(actionResendFailure(parseApiError(error))); }
  };
  return { sendEmail, verifyOtp, resend };
};

export const createLoginActionHandlers = (controller, execution = {}) => ({
  onChange: (field, value) => dispatchChange(controller, field, value, { validate: true }),
  onFocus: (field) => dispatchFocus(controller, field),
  onBlur: (field) => dispatchBlur(controller, field, { validate: true }),
  onNext: () => execution.sendEmail?.(),
  onBack: () => dispatchBack(controller),
  onSubmit: () => execution.verifyOtp?.(),
  onResend: () => execution.resend?.(),
  onReset: () => dispatchReset(controller),
  onOffline: () => dispatchOffline(controller),
  onOnline: () => dispatchOnline(controller),
  onFocusField: (field) => dispatchFocus(controller, field),
});

export const createLoginViewModel = (state, handlers = {}, options = {}) => ({
  state,
  fields: { email: getEmailInputProps(state, handlers), otp: getOtpInputProps(state, handlers), displayName: getNameInputProps(state, handlers), remember: getRememberInputProps(state, handlers) },
  errors: { email: getEmailErrorProps(state), otp: getOtpErrorProps(state), displayName: getNameErrorProps(state) },
  statuses: { email: getEmailStatusProps(state), otp: getOtpStatusProps(state), displayName: getNameStatusProps(state) },
  actions: { submit: state.step === LOGIN_STEP.EMAIL ? createNextProps(state, handlers) : createSubmitProps(state, handlers), back: createBackProps(state, handlers), resend: createResendProps(state, handlers) },
  notice: createLoginNotice(state),
  progress: createProgress(state),
  cooldown: createCooldownState(state),
  cooldownLabels: createCooldownLabels(state),
  summary: createLoginSummary(state),
  form: createLoginFormProps(state, handlers, options),
  step: createStepProps(state),
  liveRegion: createLiveRegionProps(state),
});

export const createLoginScenario = (name, overrides = {}) => ({ name, initial: createLoginState(overrides), events: [], expected: { status: LOGIN_STATUS.IDLE, step: overrides.step || LOGIN_STEP.EMAIL } });
export const scenarioEmptyEmail = () => createLoginScenario("empty-email");
export const scenarioValidEmail = () => createLoginScenario("valid-email", { fields: { email: "tester@example.com" } });
export const scenarioOtpStep = () => createLoginScenario("otp-step", { step: LOGIN_STEP.OTP, fields: { email: "tester@example.com", otp: "" }, otpExpiresAt: now() + LOGIN_LIMITS.OTP_EXPIRY });
export const scenarioExpiredOtp = () => createLoginScenario("expired-otp", { step: LOGIN_STEP.OTP, fields: { email: "tester@example.com", otp: "123456" }, otpExpiresAt: now() - 1 });
export const scenarioOffline = () => createLoginScenario("offline", { isOnline: false });
export const scenarioLocked = () => createLoginScenario("locked", { lockedUntil: now() + 60000, status: LOGIN_STATUS.LOCKED });
export const scenarioSuccessful = () => createLoginScenario("successful", { status: LOGIN_STATUS.SUCCESS, authenticated: true, step: LOGIN_STEP.COMPLETE });
export const scenarioServerError = () => createLoginScenario("server-error", { status: LOGIN_STATUS.ERROR, serverError: normalizeError({ code: LOGIN_ERROR.SERVER }) });
export const scenarioResendCooldown = () => createLoginScenario("resend-cooldown", { resendCount: 1, resendAvailableAt: now() + LOGIN_LIMITS.RESEND_COOLDOWN });
export const scenarioMaxAttempts = () => createLoginScenario("max-attempts", { attempts: LOGIN_LIMITS.ATTEMPTS });

export const runScenario = (scenario, actions = []) => actions.reduce((state, action) => loginReducer(state, action), clone(scenario.initial));
export const runEmailSuccessScenario = () => runScenario(scenarioValidEmail(), [actionBlur(LOGIN_FIELDS.EMAIL), actionNext({ expiresAt: now() + LOGIN_LIMITS.OTP_EXPIRY })]);
export const runOtpSuccessScenario = () => runScenario(scenarioOtpStep(), [actionChange(LOGIN_FIELDS.OTP, "123456", { validate: true }), actionBlur(LOGIN_FIELDS.OTP), actionSubmit()]);
export const runOfflineScenario = () => runScenario(scenarioValidEmail(), [actionOffline(), actionNext()]);
export const runLockScenario = () => runScenario(scenarioOtpStep(), [actionLock(now() + 60000), actionSubmit()]);
export const runResetScenario = () => runScenario(scenarioSuccessful(), [actionReset()]);
export const scenarioResults = () => [scenarioEmptyEmail(), scenarioValidEmail(), scenarioOtpStep(), scenarioExpiredOtp(), scenarioOffline(), scenarioLocked(), scenarioSuccessful(), scenarioServerError(), scenarioResendCooldown(), scenarioMaxAttempts()].map((scenario) => ({ name: scenario.name, status: scenario.initial.status, step: scenario.initial.step }));

export const getLoginRoute = (step) => step === LOGIN_STEP.OTP ? "/tester/login/otp" : step === LOGIN_STEP.COMPLETE ? "/tester/dashboard" : "/tester/login";
export const getLoginRedirect = (state, options = {}) => state.authenticated ? options.successPath || "/tester/dashboard" : getLoginRoute(state.step);
export const shouldRedirect = (state) => Boolean(state.authenticated && state.status === LOGIN_STATUS.SUCCESS);
export const shouldReplaceHistory = (state) => state.step === LOGIN_STEP.OTP || shouldRedirect(state);
export const createRedirectInstruction = (state, options = {}) => ({ path: getLoginRedirect(state, options), replace: shouldReplaceHistory(state), authenticated: state.authenticated, step: state.step });
export const canNavigateBack = (state) => state.step === LOGIN_STEP.OTP && !state.isBusy;
export const canNavigateForward = (state) => state.step === LOGIN_STEP.EMAIL && canContinueFromEmail(state) && !state.isBusy;
export const getNavigationActions = (state) => ({ back: canNavigateBack(state), next: canNavigateForward(state), submit: state.step === LOGIN_STEP.OTP && canSubmitOtp(state) });

export const createLoginStorageRecord = (state, options = {}) => ({ version: 1, key: rememberStorageKey(options), savedAt: now(), step: state.step, email: normalizeEmail(getFieldValue(state, LOGIN_FIELDS.EMAIL)), remember: Boolean(getFieldValue(state, LOGIN_FIELDS.REMEMBER)) });
export const parseLoginStorageRecord = (record) => plain(record) ? { version: integer(record.version, 1), email: normalizeEmail(record.email), step: Object.values(LOGIN_STEP).includes(record.step) ? record.step : LOGIN_STEP.EMAIL, remember: Boolean(record.remember), savedAt: number(record.savedAt, 0) } : { version: 1, email: "", step: LOGIN_STEP.EMAIL, remember: false, savedAt: 0 };
export const shouldPersistLogin = (state) => Boolean(getFieldValue(state, LOGIN_FIELDS.REMEMBER) && isEmailField(LOGIN_FIELDS.EMAIL) && state.fields.email?.valid);
export const getPersistedLoginEmail = (state) => shouldPersistLogin(state) ? normalizeEmail(getFieldValue(state, LOGIN_FIELDS.EMAIL)) : "";
export const persistLoginPreferences = (state, options = {}) => { const email = getPersistedLoginEmail(state); return email ? writeRememberedEmail(email, options) : clearRememberedEmail(options); };
export const clearLoginPreferences = (options = {}) => clearRememberedEmail(options);

export const createValidationSummary = (state) => ({ valid: state.validation.valid === true, pending: state.validation.pending, checkedAt: state.validation.checkedAt, errors: createErrorSummary(state), warnings: Object.values(state.warnings), firstError: state.firstError });
export const createValidationBadge = (state) => ({ label: state.validation.pending ? "Checking" : state.validation.valid ? "Ready" : state.validation.valid === false ? "Review required" : "Not checked", tone: state.validation.pending ? "info" : state.validation.valid ? "success" : state.validation.valid === false ? "danger" : "neutral" });
export const getValidationMessage = (state) => state.validation.pending ? "Checking details…" : state.validation.valid ? "All required details are valid." : state.validation.valid === false ? "Review the highlighted fields." : "Complete the form to continue.";
export const createValidationPanelProps = (state) => ({ role: "status", "aria-live": "polite", "data-valid": state.validation.valid, children: getValidationMessage(state) });

export const createLoginAccessibilityMap = (state) => ({ form: "login-form", live: "login-live-region", errorSummary: "login-error-summary", email: createFieldId(LOGIN_FIELDS.EMAIL), emailError: createErrorId(LOGIN_FIELDS.EMAIL), otp: createFieldId(LOGIN_FIELDS.OTP), otpError: createErrorId(LOGIN_FIELDS.OTP), submit: "login-submit", resend: "login-resend", back: "login-back", step: state.step });
export const getAccessibilityFocusTarget = (state) => shouldFocusErrorSummary(state) ? "login-error-summary" : createFieldId(getFocusTarget(state));
export const createSkipLinkProps = (state) => ({ href: `#${getAccessibilityFocusTarget(state)}`, children: state.firstError ? "Skip to login error" : "Skip to login form" });
export const createHeadingProps = (state) => ({ id: `${state.step}-heading`, tabIndex: -1, children: state.step === LOGIN_STEP.EMAIL ? "Sign in to continue" : "Enter your verification code" });

export const loginReducerWithInvariants = (state, action) => {
  const next = loginReducer(state, action);
  const normalized = { ...next, email: normalizeEmail(next.fields.email?.value), otp: normalizeOtp(next.fields.otp?.value), canContinue: next.step === LOGIN_STEP.EMAIL ? Boolean(next.fields.email?.valid) : Boolean(next.fields.email?.valid && next.fields.otp?.valid), canSubmit: next.step === LOGIN_STEP.OTP ? Boolean(next.fields.email?.valid && next.fields.otp?.valid && next.isOnline && !isLocked(next)) : false };
  if (normalized.status === LOGIN_STATUS.SUCCESS) normalized.isBusy = false;
  if (isLocked(normalized) && normalized.status !== LOGIN_STATUS.SUCCESS) normalized.status = LOGIN_STATUS.LOCKED;
  return normalized;
};

export const createInvariantController = (options = {}) => {
  let state = createLoginState(options);
  const listeners = new Set();
  const dispatch = (action) => { state = loginReducerWithInvariants(state, action); listeners.forEach((listener) => listener({ state: clone(state), action })); return state; };
  const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
  return { getState: () => clone(state), dispatch, subscribe, destroy: () => listeners.clear() };
};

export const createLoginReducerActions = () => Object.freeze({ change: actionChange, focus: actionFocus, blur: actionBlur, validate: actionValidate, next: actionNext, back: actionBack, submit: actionSubmit, success: actionSuccess, failure: actionFailure, resend: actionResend, reset: actionReset, lock: actionLock, unlock: actionUnlock, offline: actionOffline, online: actionOnline });
export const createLoginSelectors = () => Object.freeze({ getValues, getFieldValue, getFieldError, getFirstInvalidField, getFocusTarget, getLoginSummary: createLoginSummary, getNotice: createLoginNotice, getProgress: createProgress, getCooldown: createCooldownState, getMetrics: createLoginMetrics, getViewModel: createLoginViewModel });
export const createLoginValidators = () => Object.freeze({ email: validateEmail, otp: validateOtp, displayName: validateDisplayName, field: validateField, fields: validateFields, emailStep: validateEmailStep, otpStep: validateOtpStep });
export const createLoginAdapters = () => Object.freeze({ normalizeEmail, normalizeOtp, normalizeDisplayName, parseApiError, createEmailRequestBody, createOtpRequestBody, createResendRequestBody, createLoginPayload });

export const createLoginDocumentation = () => ({ fields: Object.keys(loginFieldConfig), steps: Object.values(LOGIN_STEP), statuses: Object.values(LOGIN_STATUS), events: Object.values(LOGIN_EVENTS), errors: Object.values(LOGIN_ERROR), accessibility: ["labels", "descriptions", "live-regions", "error-summary", "focus-recovery"], recovery: ["offline", "retry", "lockout", "resend-cooldown", "reset"] });
export const getLoginDocumentationSection = (section) => createLoginDocumentation()[section] || [];
export const hasLoginFeature = (feature) => createLoginDocumentation().accessibility.includes(feature) || createLoginDocumentation().recovery.includes(feature);
export const listLoginFeatures = () => [...createLoginDocumentation().accessibility, ...createLoginDocumentation().recovery];
export const loginFeatureCount = () => listLoginFeatures().length;

export const createLoginPerformanceSnapshot = (state) => ({ updatedAt: state.lastUpdatedAt, historySize: state.history.length, validationAt: state.validation.checkedAt, requestCount: state.attempts, resendCount: state.resendCount, stateBytes: safeJson(sanitizeLoginState(state)).length });
export const createLoginTelemetryEvent = (state, event, metadata = {}) => ({ event, step: state.step, status: state.status, field: metadata.field || "", requestId: metadata.requestId || "", timestamp: now(), online: state.isOnline });
export const createLoginTelemetryBatch = (state) => state.history.map((item) => createLoginTelemetryEvent(state, item.event, item));
export const redactLoginTelemetry = (events = []) => events.map((event) => ({ ...event, email: undefined, otp: undefined, value: undefined }));
export const exportLoginTelemetry = (state) => safeJson(redactLoginTelemetry(createLoginTelemetryBatch(state)));

export const checkStateInvariant = (state) => ({ valid: Boolean(state && state.fields && state.step && state.status), missing: [!state && "state", !state?.fields && "fields", !state?.step && "step", !state?.status && "status"].filter(Boolean), canSubmitConsistent: state?.canSubmit === canSubmitOtp(state), firstErrorConsistent: state?.firstError === Object.keys(state?.errors || {})[0] });
export const repairLoginState = (state) => { const source = state || createLoginState(); const repaired = createLoginState({ ...source, fields: getValues(source), step: source.step, isOnline: source.isOnline }); return loginReducerWithInvariants({ ...repaired, ...source, fields: { ...repaired.fields, ...source.fields } }, { type: "noop" }); };
export const normalizeRestoredLoginState = (state) => repairLoginState({ ...state, otp: "", fields: { ...state.fields, otp: { ...state.fields.otp, value: "", initialValue: "" } }, isBusy: false, authenticated: false });
export const isRecoverableLoginState = (state) => Boolean(state?.serverError?.retryable || state?.status === LOGIN_STATUS.OFFLINE || state?.status === LOGIN_STATUS.ERROR);
export const createRecoveryOptions = (state) => ({ canRetry: isRecoverableLoginState(state), canReset: state.status !== LOGIN_STATUS.IDLE, canChangeEmail: state.step === LOGIN_STEP.OTP && !state.isBusy, canRequestNewCode: state.step === LOGIN_STEP.OTP && canResendOtp(state) });

export const createLoginContract = () => ({ required: ["email"], otp: { length: LOGIN_LIMITS.OTP_LENGTH, numeric: true, expires: true }, states: Object.values(LOGIN_STATUS), steps: Object.values(LOGIN_STEP), actions: Object.values(LOGIN_EVENTS), privacy: ["never-persist-otp", "redact-diagnostics", "normalize-email"] });
export const loginContractValid = (state) => { const contract = createLoginContract(); return contract.steps.includes(state.step) && contract.states.includes(state.status) && state.rules.otp.length === contract.otp.length; };
export const createLoginHealth = (state) => ({ healthy: loginContractValid(state) && checkStateInvariant(state).valid, contract: loginContractValid(state), invariant: checkStateInvariant(state), recovery: createRecoveryOptions(state), performance: createLoginPerformanceSnapshot(state) });
export const createLoginHealthMessage = (state) => createLoginHealth(state).healthy ? "Login form is healthy." : "Login form needs recovery or repair.";

export const loginFormStateVersion = "27.1.0";
export const loginFormStateMetadata = Object.freeze({ patch: 27, version: loginFormStateVersion, domain: "tester-authentication", localState: true, otpPersistence: false, supportsOffline: true, supportsAccessibility: true });
export const getLoginFormStateMetadata = () => ({ ...loginFormStateMetadata });
export const isCurrentLoginFormState = (version) => text(version) === loginFormStateVersion;
export const compareLoginFormVersions = (left, right) => text(left).localeCompare(text(right), undefined, { numeric: true });
export const needsLoginStateMigration = (version) => Boolean(version && compareLoginFormVersions(version, loginFormStateVersion) < 0);
export const migrateLoginState = (state) => normalizeRestoredLoginState({ ...state, version: loginFormStateVersion });

export const getEmailField = (state) => state.fields[LOGIN_FIELDS.EMAIL] || createFieldState(LOGIN_FIELDS.EMAIL);
export const getOtpField = (state) => state.fields[LOGIN_FIELDS.OTP] || createFieldState(LOGIN_FIELDS.OTP);
export const getDisplayNameField = (state) => state.fields[LOGIN_FIELDS.DISPLAY_NAME] || createFieldState(LOGIN_FIELDS.DISPLAY_NAME);
export const getRememberField = (state) => state.fields[LOGIN_FIELDS.REMEMBER] || createFieldState(LOGIN_FIELDS.REMEMBER);
export const getEmailValue = (state) => getEmailField(state).value;
export const getOtpValue = (state) => getOtpField(state).value;
export const getDisplayNameValue = (state) => getDisplayNameField(state).value;
export const getRememberValue = (state) => Boolean(getRememberField(state).value);
export const emailHasError = (state) => Boolean(getEmailField(state).error);
export const otpHasError = (state) => Boolean(getOtpField(state).error);
export const displayNameHasError = (state) => Boolean(getDisplayNameField(state).error);
export const emailHasFocus = (state) => Boolean(getEmailField(state).focused);
export const otpHasFocus = (state) => Boolean(getOtpField(state).focused);
export const emailWasTouched = (state) => Boolean(getEmailField(state).touched);
export const otpWasTouched = (state) => Boolean(getOtpField(state).touched);
export const emailWasChanged = (state) => Boolean(getEmailField(state).dirty);
export const otpWasChanged = (state) => Boolean(getOtpField(state).dirty);
export const emailValidationPending = (state) => Boolean(getEmailField(state).validating);
export const otpValidationPending = (state) => Boolean(getOtpField(state).validating);
export const emailIsValid = (state) => getEmailField(state).valid === true;
export const otpIsValid = (state) => getOtpField(state).valid === true;
export const emailIsInvalid = (state) => getEmailField(state).valid === false;
export const otpIsInvalid = (state) => getOtpField(state).valid === false;
export const emailErrorMessage = (state) => getEmailField(state).error?.message || "";
export const otpErrorMessage = (state) => getOtpField(state).error?.message || "";
export const emailWarningMessage = (state) => getEmailField(state).warning?.message || "";
export const otpWarningMessage = (state) => getOtpField(state).warning?.message || "";
export const emailStatusLabel = (state) => getFieldStatusLabel(state, LOGIN_FIELDS.EMAIL);
export const otpStatusLabel = (state) => getFieldStatusLabel(state, LOGIN_FIELDS.OTP);
export const emailStatusTone = (state) => getFieldStatusTone(state, LOGIN_FIELDS.EMAIL);
export const otpStatusTone = (state) => getFieldStatusTone(state, LOGIN_FIELDS.OTP);

export const createEmailViewModel = (state, handlers = {}) => ({
  value: getEmailValue(state),
  input: getEmailInputProps(state, handlers),
  error: getEmailErrorProps(state),
  status: getEmailStatusProps(state),
  container: getEmailContainerProps(state),
  valid: emailIsValid(state),
});

export const createOtpViewModel = (state, handlers = {}) => ({
  value: getOtpValue(state),
  input: getOtpInputProps(state, handlers),
  error: getOtpErrorProps(state),
  status: getOtpStatusProps(state),
  container: getOtpContainerProps(state),
  valid: otpIsValid(state),
});

export const createDisplayNameViewModel = (state, handlers = {}) => ({
  value: getDisplayNameValue(state),
  input: getNameInputProps(state, handlers),
  error: getNameErrorProps(state),
  status: getNameStatusProps(state),
  container: getNameContainerProps(state),
  valid: state.fields.displayName?.valid === true,
});

export const createRememberViewModel = (state, handlers = {}) => ({
  value: getRememberValue(state),
  input: getRememberInputProps(state, handlers),
  label: "Remember this device",
  enabled: canUseRememberMe(),
});

export const createStepViewModel = (state, handlers = {}) => ({
  email: createEmailViewModel(state, handlers),
  otp: createOtpViewModel(state, handlers),
  displayName: createDisplayNameViewModel(state, handlers),
  remember: createRememberViewModel(state, handlers),
  active: state.step,
  progress: createProgress(state),
});

export const createLoginFormSnapshot = (state) => ({
  metadata: getLoginFormStateMetadata(),
  values: getValues(state),
  summary: createLoginSummary(state),
  validation: createValidationSummary(state),
  navigation: getNavigationActions(state),
  recovery: createRecoveryOptions(state),
  health: createLoginHealth(state),
});

export const formatOtpExpiry = (state, at = now()) => {
  const remaining = getRemainingOtpMs(state, at);
  if (!remaining) return "Code expired";
  return `Code expires in ${formatSeconds(Math.ceil(remaining / 1000))}`;
};

export const formatResendAvailability = (state, at = now()) => {
  const remaining = getRemainingResendMs(state, at);
  return remaining ? `Resend available in ${formatSeconds(Math.ceil(remaining / 1000))}` : "You can request a new code";
};

export const formatLockoutMessage = (state, at = now()) => {
  const remaining = getRemainingLockMs(state, at);
  return remaining ? `Login locked for ${formatSeconds(Math.ceil(remaining / 1000))}` : "Login is available";
};

export const createTimerLabels = (state, at = now()) => ({
  otp: formatOtpExpiry(state, at),
  resend: formatResendAvailability(state, at),
  lock: formatLockoutMessage(state, at),
});

export const createTimerProps = (state, at = now()) => ({
  role: "timer",
  "aria-live": "polite",
  "data-expired": isOtpExpired(state, at),
  children: state.step === LOGIN_STEP.OTP ? formatOtpExpiry(state, at) : formatResendAvailability(state, at),
});

export const createLockedViewModel = (state, at = now()) => ({
  locked: isLocked(state, at),
  message: formatLockoutMessage(state, at),
  remainingMs: getRemainingLockMs(state, at),
  canUnlock: !isLocked(state, at),
  unlockAction: actionUnlock(),
});

export const createOfflineViewModel = (state) => ({
  offline: !state.isOnline,
  message: state.isOnline ? "Connection available" : LOGIN_ERROR_MESSAGES[LOGIN_ERROR.OFFLINE],
  retryable: Boolean(state.serverError?.retryable),
  action: actionOnline(),
});

export const createRecoveryViewModel = (state) => ({
  ...createRecoveryOptions(state),
  offline: createOfflineViewModel(state),
  locked: createLockedViewModel(state),
  serverError: state.serverError,
  focus: createFocusInstruction(state),
});

export const createLoginPageModel = (state, handlers = {}, options = {}) => ({
  form: createLoginViewModel(state, handlers, options),
  step: createStepViewModel(state, handlers),
  page: { title: state.step === LOGIN_STEP.EMAIL ? "Tester login" : "Verify your email", heading: createHeadingProps(state), skip: createSkipLinkProps(state) },
  status: createStatusPanelProps(state),
  live: createLiveRegionProps(state),
  errors: createErrorSummaryProps(state, handlers),
  recovery: createRecoveryViewModel(state),
});

export const createLoginRouteModel = (state, options = {}) => ({
  current: getLoginRoute(state.step),
  redirect: createRedirectInstruction(state, options),
  shouldRedirect: shouldRedirect(state),
  replace: shouldReplaceHistory(state),
  canBack: canNavigateBack(state),
  canForward: canNavigateForward(state),
});

export const createLoginSubmissionModel = (state, handlers = {}) => ({
  guard: createLoginRequestGuard(state),
  button: state.step === LOGIN_STEP.OTP ? createSubmitProps(state, handlers) : createNextProps(state, handlers),
  busy: state.isBusy,
  status: state.status,
  payload: state.step === LOGIN_STEP.OTP ? createOtpRequestBody(state) : createEmailRequestBody(state),
});

export const createLoginPersistenceModel = (state, options = {}) => ({
  enabled: canUseRememberMe(options),
  shouldPersist: shouldPersistLogin(state),
  email: getPersistedLoginEmail(state),
  key: rememberStorageKey(options),
  record: createLoginStorageRecord(state, options),
});

export const createLoginDiagnosticsModel = (state) => ({
  snapshot: createLoginDebugSnapshot(state),
  health: createLoginHealth(state),
  performance: createLoginPerformanceSnapshot(state),
  contract: createLoginContract(),
  version: getLoginFormStateMetadata(),
});

export const defaultLoginState = createLoginState();

const loginFormState = {
  LOGIN_STATUS,
  LOGIN_STEP,
  LOGIN_EVENTS,
  LOGIN_LIMITS,
  LOGIN_FIELDS,
  LOGIN_FIELD_ORDER,
  LOGIN_ERROR,
  LOGIN_ERROR_MESSAGES,
  normalizeEmail,
  normalizeOtp,
  normalizeDisplayName,
  normalizeFields,
  normalizeError,
  createFieldState,
  createFieldMap,
  createLoginState,
  validateEmail,
  validateOtp,
  validateDisplayName,
  validateField,
  validateFields,
  validateEmailStep,
  validateOtpStep,
  updateField,
  focusField,
  blurField,
  applyFieldValidation,
  applyValidation,
  validateCurrentStep,
  moveToOtpStep,
  moveToEmailStep,
  startSubmit,
  completeSubmit,
  failSubmit,
  lockLogin,
  unlockLogin,
  requestResend,
  createLoginNotice,
  createFieldProps,
  createSubmitProps,
  createResendProps,
  loginReducer,
  createLoginController,
  createLoginControllerWithLifecycle,
  parseApiError,
  createLoginPayload,
  serializeLoginState,
  restoreLoginState,
  createLoginDebugSnapshot,
  createLoginMetrics,
  runValidationSmokeTest,
};

export default loginFormState;
