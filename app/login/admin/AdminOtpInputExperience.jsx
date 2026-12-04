"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

export const OTP_VIEW_STATUS = Object.freeze({
  EMPTY: "empty",
  PARTIAL: "partial",
  COMPLETE: "complete",
  INVALID: "invalid",
  EXPIRED: "expired",
  LOCKED: "locked",
  VERIFYING: "verifying",
  VERIFIED: "verified",
  ERROR: "error",
});

export const OTP_EVENTS = Object.freeze({
  INPUT: "input",
  DIGIT: "digit",
  PASTE: "paste",
  BACKSPACE: "backspace",
  ARROW: "arrow",
  FOCUS: "focus",
  BLUR: "blur",
  VERIFY: "verify",
  SUCCESS: "success",
  FAILURE: "failure",
  EXPIRE: "expire",
  RESEND: "resend",
  RESET: "reset",
});

export const OTP_LIMITS = Object.freeze({
  DEFAULT_LENGTH: 6,
  MAX_LENGTH: 8,
  MIN_LENGTH: 4,
  DEFAULT_EXPIRY: 600000,
  MAX_ATTEMPTS: 5,
  MAX_PASTE_LENGTH: 32,
  ANNOUNCEMENT_LIMIT: 400,
  HISTORY_LIMIT: 40,
});

const asText = (value, fallback = "") => value === null || value === undefined ? fallback : String(value);
const asNumber = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const integer = (value, fallback = 0) => Math.floor(asNumber(value, fallback));
const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
const now = () => Date.now();
const makeId = (prefix = "otp") => `${prefix}-${now()}-${Math.random().toString(36).slice(2, 9)}`;
const limitText = (value, length) => asText(value).slice(0, length);
const clone = (value) => {
  if (typeof structuredClone === "function") {
    try { return structuredClone(value); } catch { /* fallback */ }
  }
  try { return JSON.parse(JSON.stringify(value)); } catch { return value; }
};
const unique = (values) => [...new Set(values.filter(Boolean))];

export const normalizeOtpValue = (value, length = OTP_LIMITS.DEFAULT_LENGTH) => asText(value).replace(/\D/g, "").slice(0, clamp(integer(length, OTP_LIMITS.DEFAULT_LENGTH), OTP_LIMITS.MIN_LENGTH, OTP_LIMITS.MAX_LENGTH));
export const normalizeOtpLength = (length) => clamp(integer(length, OTP_LIMITS.DEFAULT_LENGTH), OTP_LIMITS.MIN_LENGTH, OTP_LIMITS.MAX_LENGTH);
export const createEmptyDigits = (length = OTP_LIMITS.DEFAULT_LENGTH) => Array.from({ length: normalizeOtpLength(length) }, () => "");
export const valueToDigits = (value, length = OTP_LIMITS.DEFAULT_LENGTH) => { const normalized = normalizeOtpValue(value, length); return Array.from({ length: normalizeOtpLength(length) }, (_, index) => normalized[index] || ""); };
export const digitsToValue = (digits = []) => digits.map((digit) => asText(digit).replace(/\D/g, "").slice(-1)).join("");
export const isOtpComplete = (digits, length = digits?.length || OTP_LIMITS.DEFAULT_LENGTH) => digitsToValue(digits).length === normalizeOtpLength(length);
export const isOtpEmpty = (digits) => digitsToValue(digits).length === 0;
export const isOtpPartial = (digits, length = digits?.length || OTP_LIMITS.DEFAULT_LENGTH) => { const value = digitsToValue(digits); return value.length > 0 && value.length < normalizeOtpLength(length); };
export const getFirstEmptyIndex = (digits = []) => digits.findIndex((digit) => !asText(digit));
export const getLastFilledIndex = (digits = []) => { for (let index = digits.length - 1; index >= 0; index -= 1) if (asText(digits[index])) return index; return -1; };
export const getSafeIndex = (index, length) => clamp(integer(index, 0), 0, Math.max(0, length - 1));

export const getOtpStatus = (state) => {
  if (state.verified) return OTP_VIEW_STATUS.VERIFIED;
  if (state.verifying) return OTP_VIEW_STATUS.VERIFYING;
  if (state.lockedUntil > now()) return OTP_VIEW_STATUS.LOCKED;
  if (state.expiresAt > 0 && state.expiresAt <= now()) return OTP_VIEW_STATUS.EXPIRED;
  if (state.error) return OTP_VIEW_STATUS.ERROR;
  if (isOtpComplete(state.digits, state.length)) return OTP_VIEW_STATUS.COMPLETE;
  if (isOtpPartial(state.digits, state.length)) return OTP_VIEW_STATUS.PARTIAL;
  return OTP_VIEW_STATUS.EMPTY;
};

export const createOtpState = (options = {}) => {
  const length = normalizeOtpLength(options.length);
  const digits = valueToDigits(options.value, length);
  return {
    id: limitText(options.id, 120) || makeId("otp-control"),
    length,
    digits,
    value: digitsToValue(digits),
    activeIndex: getFirstEmptyIndex(digits) >= 0 ? getFirstEmptyIndex(digits) : length - 1,
    focused: false,
    touched: false,
    dirty: digitsToValue(digits).length > 0,
    verifying: false,
    verified: false,
    error: null,
    warning: null,
    expiresAt: asNumber(options.expiresAt, 0),
    lockedUntil: asNumber(options.lockedUntil, 0),
    attempts: integer(options.attempts, 0),
    maxAttempts: clamp(integer(options.maxAttempts, OTP_LIMITS.MAX_ATTEMPTS), 1, 20),
    announcement: "Enter the verification code.",
    lastUpdatedAt: now(),
    history: [],
  };
};

export const createHistoryItem = (event, state, details = {}) => ({ id: makeId("otp-event"), event, index: state.activeIndex, valueLength: state.value.length, message: limitText(details.message, 180), at: now() });
export const appendHistory = (state, event, details = {}) => ({ ...state, history: [...state.history, createHistoryItem(event, state, details)].slice(-OTP_LIMITS.HISTORY_LIMIT) });
export const setDigits = (state, digits, details = {}) => { const nextDigits = valueToDigits(digitsToValue(digits), state.length); const next = { ...state, digits: nextDigits, value: digitsToValue(nextDigits), activeIndex: getSafeIndex(details.activeIndex ?? getFirstEmptyIndex(nextDigits) >= 0 ? getFirstEmptyIndex(nextDigits) : state.length - 1, state.length), dirty: true, touched: true, error: details.clearError === false ? state.error : null, warning: null, verified: false, lastUpdatedAt: now(), announcement: details.announcement || `Digit ${Math.min(state.length, (details.activeIndex ?? state.activeIndex) + 1)} updated.` }; return appendHistory(next, details.event || OTP_EVENTS.INPUT, details); };

export const setDigit = (state, index, digit) => {
  const safeIndex = getSafeIndex(index, state.length);
  const nextDigits = [...state.digits];
  nextDigits[safeIndex] = asText(digit).replace(/\D/g, "").slice(-1);
  const nextIndex = nextDigits[safeIndex] ? Math.min(safeIndex + 1, state.length - 1) : safeIndex;
  return setDigits(state, nextDigits, { activeIndex: nextIndex, event: OTP_EVENTS.DIGIT, announcement: nextDigits[safeIndex] ? `Digit ${safeIndex + 1} entered.` : `Digit ${safeIndex + 1} cleared.` });
};

export const pasteDigits = (state, value, startIndex = state.activeIndex) => {
  const pasted = normalizeOtpValue(limitText(value, OTP_LIMITS.MAX_PASTE_LENGTH), state.length);
  if (!pasted) return { ...state, announcement: "No digits found in the pasted value." };
  const digits = [...state.digits];
  const start = getSafeIndex(startIndex, state.length);
  pasted.split("").forEach((digit, offset) => { if (start + offset < state.length) digits[start + offset] = digit; });
  const activeIndex = Math.min(start + pasted.length, state.length - 1);
  return setDigits(state, digits, { activeIndex, event: OTP_EVENTS.PASTE, announcement: `${Math.min(pasted.length, state.length)} verification digits pasted.` });
};

export const clearDigit = (state, index) => { const digits = [...state.digits]; digits[getSafeIndex(index, state.length)] = ""; return setDigits(state, digits, { activeIndex: getSafeIndex(index, state.length), event: OTP_EVENTS.BACKSPACE, announcement: "Verification digit cleared." }); };
export const clearOtp = (state) => setDigits({ ...state, error: null, warning: null }, createEmptyDigits(state.length), { activeIndex: 0, event: OTP_EVENTS.RESET, announcement: "Verification code cleared." });
export const focusOtp = (state, index = state.activeIndex) => ({ ...state, focused: true, activeIndex: getSafeIndex(index, state.length), announcement: `Digit ${getSafeIndex(index, state.length) + 1} of ${state.length}.`, lastUpdatedAt: now() });
export const blurOtp = (state) => ({ ...state, focused: false, touched: true, lastUpdatedAt: now() });
export const moveActiveIndex = (state, direction) => ({ ...state, activeIndex: getSafeIndex(state.activeIndex + direction, state.length), announcement: `Digit ${getSafeIndex(state.activeIndex + direction, state.length) + 1} of ${state.length}.`, lastUpdatedAt: now() });
export const moveToFirstEmpty = (state) => ({ ...state, activeIndex: getFirstEmptyIndex(state.digits) >= 0 ? getFirstEmptyIndex(state.digits) : state.length - 1 });
export const moveToLastFilled = (state) => ({ ...state, activeIndex: getLastFilledIndex(state.digits) >= 0 ? getLastFilledIndex(state.digits) : 0 });

export const getRemainingMs = (value, at = now()) => Math.max(0, asNumber(value, 0) - at);
export const getRemainingExpiryMs = (state, at = now()) => getRemainingMs(state.expiresAt, at);
export const getRemainingLockMs = (state, at = now()) => getRemainingMs(state.lockedUntil, at);
export const isOtpExpiredState = (state, at = now()) => state.expiresAt > 0 && state.expiresAt <= at;
export const isOtpLockedState = (state, at = now()) => state.lockedUntil > at;
export const isOtpVerifiable = (state, at = now()) => isOtpComplete(state.digits, state.length) && !isOtpExpiredState(state, at) && !isOtpLockedState(state, at) && !state.verifying && !state.verified;
export const formatDuration = (milliseconds) => { const seconds = Math.max(0, Math.ceil(asNumber(milliseconds, 0) / 1000)); const minutes = Math.floor(seconds / 60); return minutes ? `${minutes}:${String(seconds % 60).padStart(2, "0")}` : `${seconds}s`; };
export const expiryLabel = (state, at = now()) => isOtpExpiredState(state, at) ? "Code expired" : `Code expires in ${formatDuration(getRemainingExpiryMs(state, at))}`;
export const lockLabel = (state, at = now()) => isOtpLockedState(state, at) ? `Try again in ${formatDuration(getRemainingLockMs(state, at))}` : "";
export const createTimerModel = (state, at = now()) => ({ expiresAt: state.expiresAt, lockedUntil: state.lockedUntil, expired: isOtpExpiredState(state, at), locked: isOtpLockedState(state, at), expiryMs: getRemainingExpiryMs(state, at), lockMs: getRemainingLockMs(state, at), expiryText: expiryLabel(state, at), lockText: lockLabel(state, at) });

export const normalizeOtpError = (error, fallback = "Verification failed.") => {
  const source = error && typeof error === "object" ? error : {};
  const code = asText(source.code || source.errorCode, "unknown");
  return { code, message: limitText(source.message || fallback, 400), retryable: source.retryable !== false, field: "otp", at: now() };
};

export const validateOtpState = (state, at = now()) => {
  if (isOtpLockedState(state, at)) return { valid: false, code: "locked", message: lockLabel(state, at) };
  if (isOtpExpiredState(state, at)) return { valid: false, code: "expired", message: "This verification code has expired." };
  if (!isOtpComplete(state.digits, state.length)) return { valid: false, code: "incomplete", message: `Enter all ${state.length} digits.` };
  return { valid: true, code: "", message: "" };
};

export const startVerification = (state) => {
  const validation = validateOtpState(state);
  if (!validation.valid) return { ...state, error: { code: validation.code, message: validation.message }, announcement: validation.message, lastUpdatedAt: now() };
  const next = { ...state, verifying: true, verified: false, error: null, warning: null, attempts: state.attempts + 1, announcement: "Verifying your code.", lastUpdatedAt: now() };
  return appendHistory(next, OTP_EVENTS.VERIFY);
};

export const completeVerification = (state, response = {}) => appendHistory({ ...state, verifying: false, verified: true, error: null, warning: null, announcement: asText(response.message, "Verification complete."), lastUpdatedAt: now(), response: clone(response) }, OTP_EVENTS.SUCCESS);
export const failVerification = (state, error) => { const normalized = normalizeOtpError(error); const locked = state.attempts >= state.maxAttempts || normalized.code === "too-many-attempts"; const next = { ...state, verifying: false, verified: false, error: normalized, lockedUntil: locked ? now() + 600000 : state.lockedUntil, announcement: locked ? "Too many attempts. The verification flow is locked." : normalized.message, lastUpdatedAt: now() }; return appendHistory(next, OTP_EVENTS.FAILURE, { message: next.announcement }); };
export const expireOtp = (state) => appendHistory({ ...state, verifying: false, verified: false, error: { code: "expired", message: "This verification code has expired." }, announcement: "Verification code expired. Request a new code.", lastUpdatedAt: now() }, OTP_EVENTS.EXPIRE);
export const resetOtpState = (state, options = {}) => createOtpState({ ...options, length: state.length, expiresAt: options.expiresAt || state.expiresAt });
export const clearOtpError = (state) => ({ ...state, error: null, warning: null, announcement: "Enter the verification code.", lastUpdatedAt: now() });
export const setOtpWarning = (state, message) => ({ ...state, warning: { code: "warning", message: limitText(message, 300) }, announcement: limitText(message, 300), lastUpdatedAt: now() });

export const otpReducer = (state, action = {}) => {
  const current = state || createOtpState();
  switch (action.type) {
    case OTP_EVENTS.DIGIT: return setDigit(current, action.index, action.digit);
    case OTP_EVENTS.INPUT: return setDigits(current, action.digits || valueToDigits(action.value, current.length), action);
    case OTP_EVENTS.PASTE: return pasteDigits(current, action.value, action.startIndex);
    case OTP_EVENTS.BACKSPACE: return action.clearAll ? clearOtp(current) : clearDigit(current, action.index ?? current.activeIndex);
    case OTP_EVENTS.ARROW: return moveActiveIndex(current, action.direction || 0);
    case OTP_EVENTS.FOCUS: return focusOtp(current, action.index);
    case OTP_EVENTS.BLUR: return blurOtp(current);
    case OTP_EVENTS.VERIFY: return startVerification(current);
    case OTP_EVENTS.SUCCESS: return completeVerification(current, action.response);
    case OTP_EVENTS.FAILURE: return failVerification(current, action.error);
    case OTP_EVENTS.EXPIRE: return expireOtp(current);
    case OTP_EVENTS.RESET: return resetOtpState(current, action);
    case "clear-error": return clearOtpError(current);
    case "warning": return setOtpWarning(current, action.message);
    default: return current;
  }
};

export const createOtpController = (options = {}) => {
  let state = createOtpState(options);
  let destroyed = false;
  let timer = null;
  let previousStatus = getOtpStatus(state);
  const listeners = new Set();
  const emit = (action) => listeners.forEach((listener) => { try { listener({ action, state: clone(state), status: getOtpStatus(state), announcement: createOtpAnnouncement(state, previousStatus) }); } catch { /* isolate listeners */ } });
  const dispatch = (action) => { if (destroyed) return state; previousStatus = getOtpStatus(state); state = otpReducer(state, action); emit(action); return state; };
  const subscribe = (listener) => { if (typeof listener !== "function") return () => {}; listeners.add(listener); return () => listeners.delete(listener); };
  const scheduleExpiry = () => { if (timer) clearTimeout(timer); const remaining = getRemainingExpiryMs(state); if (!remaining) return; timer = setTimeout(() => dispatch({ type: OTP_EVENTS.EXPIRE }), remaining); };
  const getState = () => clone(state);
  const destroy = () => { if (timer) clearTimeout(timer); destroyed = true; listeners.clear(); };
  return { getState, dispatch, subscribe, scheduleExpiry, destroy };
};

export const createOtpAnnouncement = (state, previousStatus = "") => {
  const status = getOtpStatus(state);
  if (state.error) return state.error.message;
  if (state.warning) return state.warning.message;
  if (status !== previousStatus) return status === OTP_VIEW_STATUS.COMPLETE ? "Code complete. Ready to verify." : status === OTP_VIEW_STATUS.EXPIRED ? "Code expired." : status === OTP_VIEW_STATUS.LOCKED ? "Verification is locked." : status === OTP_VIEW_STATUS.VERIFIED ? "Code verified." : state.announcement;
  return state.announcement;
};

export const createOtpNotice = (state, at = now()) => ({ visible: Boolean(state.error || state.warning || state.announcement), status: getOtpStatus(state), tone: state.error ? "danger" : state.warning ? "warning" : state.verified ? "success" : "info", message: state.error?.message || state.warning?.message || state.announcement, expiry: expiryLabel(state, at), locked: isOtpLockedState(state, at), busy: state.verifying });
export const createOtpSummary = (state, at = now()) => ({ id: state.id, valueLength: state.value.length, length: state.length, status: getOtpStatus(state), complete: isOtpComplete(state.digits, state.length), empty: isOtpEmpty(state.digits), partial: isOtpPartial(state.digits, state.length), validatable: isOtpVerifiable(state, at), activeIndex: state.activeIndex, attempts: state.attempts, remainingExpiryMs: getRemainingExpiryMs(state, at), remainingLockMs: getRemainingLockMs(state, at) });

export const createSlotId = (baseId, index) => `${baseId}-digit-${index + 1}`;
export const createSlotErrorId = (baseId) => `${baseId}-error`;
export const createSlotHelpId = (baseId) => `${baseId}-help`;
export const createSlotLabel = (index, length) => `Verification digit ${index + 1} of ${length}`;
export const createSlotProps = (state, index, handlers = {}, options = {}) => ({ id: createSlotId(options.id || state.id, index), value: state.digits[index] || "", type: "text", inputMode: "numeric", pattern: "[0-9]*", maxLength: 1, autoComplete: index === 0 ? "one-time-code" : "off", "aria-label": createSlotLabel(index, state.length), "aria-invalid": Boolean(state.error), "aria-describedby": state.error ? createSlotErrorId(options.id || state.id) : options.helpText ? createSlotHelpId(options.id || state.id) : undefined, "data-index": index, "data-filled": Boolean(state.digits[index]), "data-active": state.activeIndex === index, disabled: state.verifying || isOtpLockedState(state), onChange: (event) => handlers.onChange?.(index, event.target.value), onKeyDown: (event) => handlers.onKeyDown?.(index, event), onPaste: (event) => handlers.onPaste?.(index, event), onFocus: () => handlers.onFocus?.(index), onBlur: () => handlers.onBlur?.(index) });
export const createOtpGroupProps = (state, options = {}) => ({ role: "group", id: options.id || state.id, "aria-label": options.label || "Verification code", "aria-invalid": Boolean(state.error), "aria-describedby": [state.error && createSlotErrorId(options.id || state.id), options.helpText && createSlotHelpId(options.id || state.id)].filter(Boolean).join(" ") || undefined, "data-status": getOtpStatus(state), "data-length": state.length });
export const createOtpErrorProps = (state, options = {}) => ({ id: createSlotErrorId(options.id || state.id), role: "alert", "aria-live": "polite", hidden: !state.error, children: state.error?.message || "" });
export const createOtpHelpProps = (state, options = {}) => ({ id: createSlotHelpId(options.id || state.id), hidden: !options.helpText, children: options.helpText || "" });
export const createOtpLiveProps = (state) => ({ role: "status", "aria-live": "polite", "aria-atomic": true, children: state.error?.message || state.warning?.message || state.announcement });
export const createVerifyButtonProps = (state, handlers = {}) => ({ type: "button", disabled: !isOtpVerifiable(state) || state.verifying, "aria-busy": state.verifying, "aria-disabled": !isOtpVerifiable(state) || state.verifying, onClick: handlers.onVerify, children: state.verifying ? "Verifying…" : state.verified ? "Verified" : "Verify code" });
export const createClearButtonProps = (state, handlers = {}) => ({ type: "button", disabled: isOtpEmpty(state.digits) || state.verifying, "aria-label": "Clear verification code", onClick: handlers.onClear, children: "Clear" });
export const createResendButtonProps = (state, handlers = {}, at = now()) => ({ type: "button", disabled: state.verifying || isOtpLockedState(state, at) || getRemainingExpiryMs(state, at) > 0, onClick: handlers.onResend, children: getRemainingExpiryMs(state, at) > 0 ? `Request new code in ${formatDuration(getRemainingExpiryMs(state, at))}` : "Request new code" });

export const handleDigitKey = (state, index, key) => {
  if (key === "ArrowLeft") return { action: { type: OTP_EVENTS.ARROW, direction: -1 }, preventDefault: true };
  if (key === "ArrowRight") return { action: { type: OTP_EVENTS.ARROW, direction: 1 }, preventDefault: true };
  if (key === "Home") return { action: { type: OTP_EVENTS.FOCUS, index: 0 }, preventDefault: true };
  if (key === "End") return { action: { type: OTP_EVENTS.FOCUS, index: state.length - 1 }, preventDefault: true };
  if (key === "Backspace" && !state.digits[index]) return { action: { type: OTP_EVENTS.BACKSPACE, index: Math.max(0, index - 1) }, focusIndex: Math.max(0, index - 1), preventDefault: true };
  if (key === "Delete") return { action: { type: OTP_EVENTS.BACKSPACE, index }, focusIndex: index, preventDefault: true };
  return { action: null, focusIndex: null, preventDefault: false };
};

export const handleDigitInput = (state, index, value) => {
  const digits = normalizeOtpValue(value, state.length);
  if (digits.length > 1) return { action: { type: OTP_EVENTS.PASTE, value: digits, startIndex: index }, focusIndex: Math.min(index + digits.length, state.length - 1) };
  return { action: { type: OTP_EVENTS.DIGIT, index, digit: digits }, focusIndex: digits ? Math.min(index + 1, state.length - 1) : index };
};

export const handleDigitPaste = (state, index, value) => ({ action: { type: OTP_EVENTS.PASTE, value, startIndex: index }, focusIndex: Math.min(index + normalizeOtpValue(value, state.length).length, state.length - 1) });
export const handleDigitFocus = (state, index) => ({ action: { type: OTP_EVENTS.FOCUS, index }, focusIndex: index });
export const handleDigitBlur = () => ({ action: { type: OTP_EVENTS.BLUR }, focusIndex: null });
export const createKeyboardHandlers = (state, handlers = {}) => ({ onKeyDown: (index, event) => { const result = handleDigitKey(state, index, event.key); if (result.preventDefault) event.preventDefault(); if (result.action) handlers.onAction?.(result.action); if (result.focusIndex !== null && result.focusIndex !== undefined) handlers.onFocusIndex?.(result.focusIndex); }, onChange: (index, value) => { const result = handleDigitInput(state, index, value); handlers.onAction?.(result.action); if (result.focusIndex !== null) handlers.onFocusIndex?.(result.focusIndex); }, onPaste: (index, event) => { event.preventDefault(); const result = handleDigitPaste(state, index, event.clipboardData?.getData("text") || ""); handlers.onAction?.(result.action); if (result.focusIndex !== null) handlers.onFocusIndex?.(result.focusIndex); } });

export const createOtpViewModel = (state, handlers = {}, options = {}) => ({ state, group: createOtpGroupProps(state, options), slots: state.digits.map((_, index) => createSlotProps(state, index, handlers, options)), error: createOtpErrorProps(state, options), help: createOtpHelpProps(state, options), live: createOtpLiveProps(state), notice: createOtpNotice(state), summary: createOtpSummary(state), timer: createTimerModel(state), verify: createVerifyButtonProps(state, handlers), clear: createClearButtonProps(state, handlers), resend: createResendButtonProps(state, handlers) });

export const createOtpTestCases = () => ({ empty: { value: "", complete: false }, partial: { value: "123", complete: false }, complete: { value: "123456", complete: true }, letters: { value: "12ab56", complete: false }, long: { value: "123456789", complete: true }, spaced: { value: "1 2 3 4 5 6", complete: true } });
export const runOtpSmokeTests = () => Object.entries(createOtpTestCases()).map(([name, test]) => { const digits = valueToDigits(test.value); return { name, expected: test.complete, actual: isOtpComplete(digits), passed: test.complete === isOtpComplete(digits), normalized: digitsToValue(digits) }; });
export const createOtpDiagnostics = (state) => ({ summary: createOtpSummary(state), timer: createTimerModel(state), notice: createOtpNotice(state), history: state.history.slice(-10), smokeTests: runOtpSmokeTests() });
export const serializeOtpState = (state) => JSON.stringify({ version: 1, createdAt: now(), state: { ...state, value: "", digits: createEmptyDigits(state.length), verified: false, verifying: false } });
export const restoreOtpState = (serialized, options = {}) => { try { const parsed = typeof serialized === "string" ? JSON.parse(serialized) : serialized; return createOtpState({ ...options, length: parsed?.state?.length || options.length, expiresAt: parsed?.state?.expiresAt || options.expiresAt }); } catch { return createOtpState(options); } };

export const createOtpAnnouncementProps = (state) => ({ role: "status", "aria-live": "polite", "aria-atomic": true, className: "sr-only", children: createOtpAnnouncement(state) });
export const createOtpStatusProps = (state) => ({ "data-status": getOtpStatus(state), "data-valid": isOtpVerifiable(state), "data-error": Boolean(state.error), "data-warning": Boolean(state.warning), "data-busy": state.verifying });
export const createOtpFocusInstruction = (state) => ({ index: state.activeIndex, id: createSlotId(state.id, state.activeIndex), preventScroll: true, reason: state.error ? "error" : "input" });
export const createOtpRecoveryModel = (state) => ({ expired: isOtpExpiredState(state), locked: isOtpLockedState(state), canClear: !isOtpEmpty(state.digits), canRetry: Boolean(state.error?.retryable), canResend: !state.verifying && !isOtpLockedState(state), canReset: Boolean(state.error || state.verified) });

export const createOtpHooksModel = (state) => ({ useFocus: true, useExpiryTimer: state.expiresAt > 0, useKeyboardNavigation: true, usePaste: true, useAutofill: true, useAnnouncements: true });
export const createOtpComponentContract = () => ({ requiredProps: ["onVerify"], optionalProps: ["value", "length", "expiresAt", "disabled", "error", "onChange", "onResend"], events: Object.values(OTP_EVENTS), statuses: Object.values(OTP_VIEW_STATUS), accessibility: ["group-label", "slot-labels", "error-live-region", "status-live-region", "focus-recovery"] });
export const validateOtpComponentContract = (props = {}) => ({ valid: typeof props.onVerify === "function", missing: typeof props.onVerify === "function" ? [] : ["onVerify"], contract: createOtpComponentContract() });

export const OtpSlot = ({ state, index, handlers, options }) => {
  const ref = useRef(null);
  useEffect(() => { if (state.activeIndex === index && state.focused && ref.current && document.activeElement !== ref.current) ref.current.focus({ preventScroll: true }); }, [index, state.activeIndex, state.focused]);
  return <input ref={ref} {...createSlotProps(state, index, handlers, options)} />;
};

export const OtpInputExperience = ({ value = "", length = OTP_LIMITS.DEFAULT_LENGTH, expiresAt = 0, disabled = false, error = null, onChange, onVerify, onResend, onComplete, onFocus, onBlur, label = "Verification code", helpText = "Enter the verification code sent to your email." }) => {
  const baseId = useId();
  const [state, setState] = useState(() => createOtpState({ id: baseId, value, length, expiresAt }));
  const slotsRef = useRef([]);
  const update = useCallback((action) => { setState((current) => { const next = otpReducer({ ...current, error: error || current.error }, action); onChange?.(next.value); if (isOtpComplete(next.digits, next.length)) onComplete?.(next.value); return next; }); }, [error, onChange, onComplete]);
  const focusIndex = useCallback((index) => { const safe = getSafeIndex(index, state.length); slotsRef.current[safe]?.focus({ preventScroll: true }); update({ type: OTP_EVENTS.FOCUS, index: safe }); }, [state.length, update]);
  const handlers = useMemo(() => createKeyboardHandlers(state, { onAction: update, onFocusIndex: focusIndex }), [focusIndex, state, update]);
  useEffect(() => { if (value !== state.value) update({ type: OTP_EVENTS.INPUT, value }); }, [state.value, update, value]);
  useEffect(() => { if (!expiresAt) return undefined; const timer = setInterval(() => { setState((current) => current.expiresAt <= now() && current.expiresAt > 0 && !current.error ? expireOtp(current) : current); }, 1000); return () => clearInterval(timer); }, [expiresAt]);
  const handleVerify = () => { const next = startVerification(state); setState(next); if (next.verifying) Promise.resolve(onVerify?.(next.value, next)).then((response) => setState((current) => response?.ok === false ? failVerification(current, response) : completeVerification(current, response || {}))).catch((reason) => setState((current) => failVerification(current, reason))); };
  const handleResend = () => { onResend?.(state); update({ type: OTP_EVENTS.RESET, expiresAt: now() + OTP_LIMITS.DEFAULT_EXPIRY }); };
  const handleClear = () => { update({ type: OTP_EVENTS.RESET }); focusIndex(0); };
  const view = createOtpViewModel({ ...state, error: error || state.error }, { ...handlers, onVerify: handleVerify, onResend: handleResend, onClear: handleClear }, { id: baseId, label, helpText });
  return <div {...createOtpGroupProps(state, { id: baseId, label })} data-disabled={disabled}>
    <span id={`${baseId}-label`}>{label}</span>
    <div className="otp-input-slots">{state.digits.map((_, index) => <input key={createSlotId(baseId, index)} ref={(node) => { slotsRef.current[index] = node; }} {...view.slots[index]} disabled={disabled || view.slots[index].disabled} onChange={(event) => handlers.onChange(index, event.target.value)} onKeyDown={(event) => handlers.onKeyDown(index, event)} onPaste={(event) => handlers.onPaste(index, event)} onFocus={() => { update({ type: OTP_EVENTS.FOCUS, index }); onFocus?.(index); }} onBlur={() => { update({ type: OTP_EVENTS.BLUR }); onBlur?.(index); }} />)}</div>
    <span id={`${baseId}-help`}>{helpText}</span>
    <span {...view.error} />
    <span {...createOtpAnnouncementProps(state)} />
    <button {...view.verify} onClick={handleVerify} />
    <button {...view.clear} onClick={handleClear} />
    <button {...view.resend} onClick={handleResend} />
  </div>;
};

export const createOtpInputExperience = (options = {}) => {
  const controller = createOtpController(options);
  return { controller, getView: (handlers = {}) => createOtpViewModel(controller.getState(), handlers, options), getDiagnostics: () => createOtpDiagnostics(controller.getState()), destroy: () => controller.destroy() };
};

const otpInputExperience = { OTP_VIEW_STATUS, OTP_EVENTS, OTP_LIMITS, normalizeOtpValue, normalizeOtpLength, createEmptyDigits, valueToDigits, digitsToValue, isOtpComplete, createOtpState, getOtpStatus, setDigit, pasteDigits, clearOtp, startVerification, completeVerification, failVerification, expireOtp, otpReducer, createOtpController, createOtpAnnouncement, createOtpNotice, createOtpSummary, createSlotProps, createOtpViewModel, createOtpDiagnostics, OtpSlot, OtpInputExperience, createOtpInputExperience };

export default otpInputExperience;
