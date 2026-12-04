"use client";

export const AUTH_REQUEST_STATUS = Object.freeze({
  IDLE: "idle",
  PREPARING: "preparing",
  REQUESTING_CODE: "requesting-code",
  CODE_SENT: "code-sent",
  VERIFYING_CODE: "verifying-code",
  AUTHENTICATED: "authenticated",
  FAILED: "failed",
  CANCELLED: "cancelled",
  TIMEOUT: "timeout",
  OFFLINE: "offline",
  LOCKED: "locked",
  DUPLICATE: "duplicate",
});

export const AUTH_REQUEST_EVENTS = Object.freeze({
  START_EMAIL: "start-email",
  EMAIL_SUCCESS: "email-success",
  START_VERIFY: "start-verify",
  VERIFY_SUCCESS: "verify-success",
  FAILURE: "failure",
  CANCEL: "cancel",
  TIMEOUT: "timeout",
  RETRY: "retry",
  ONLINE: "online",
  OFFLINE: "offline",
  RESET: "reset",
  SESSION: "session",
});

export const AUTH_REQUEST_LIMITS = Object.freeze({
  TIMEOUT_MS: 30000,
  MAX_RETRIES: 3,
  MAX_REQUESTS: 8,
  RETRY_BASE_MS: 800,
  RETRY_MAX_MS: 10000,
  HISTORY_LIMIT: 60,
  MESSAGE_LIMIT: 600,
});

const plain = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value, fallback = "") => value === null || value === undefined ? fallback : String(value);
const number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const integer = (value, fallback = 0) => Math.floor(number(value, fallback));
const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
const now = () => Date.now();
const id = (prefix = "auth") => `${prefix}-${now()}-${Math.random().toString(36).slice(2, 9)}`;
const limit = (value, maximum, fallback = "") => text(value, fallback).slice(0, maximum);
const clone = (value) => { try { return structuredClone(value); } catch { try { return JSON.parse(JSON.stringify(value)); } catch { return value; } } };
const isBrowser = () => typeof window !== "undefined" && typeof navigator !== "undefined";

export const AUTH_ERROR = Object.freeze({
  NETWORK: "network",
  OFFLINE: "offline",
  TIMEOUT: "timeout",
  INVALID_EMAIL: "invalid-email",
  INVALID_CODE: "invalid-code",
  EXPIRED: "expired",
  LOCKED: "locked",
  RATE_LIMITED: "rate-limited",
  SERVER: "server",
  UNAUTHORIZED: "unauthorized",
  CANCELLED: "cancelled",
  UNKNOWN: "unknown",
});

export const AUTH_ERROR_MESSAGES = Object.freeze({
  [AUTH_ERROR.NETWORK]: "Network error. Check your connection and try again.",
  [AUTH_ERROR.OFFLINE]: "You are offline. Reconnect before signing in.",
  [AUTH_ERROR.TIMEOUT]: "The authentication request timed out.",
  [AUTH_ERROR.INVALID_EMAIL]: "Enter a valid email address.",
  [AUTH_ERROR.INVALID_CODE]: "The verification code is not valid.",
  [AUTH_ERROR.EXPIRED]: "The verification code has expired.",
  [AUTH_ERROR.LOCKED]: "This authentication flow is temporarily locked.",
  [AUTH_ERROR.RATE_LIMITED]: "Too many requests. Please wait and try again.",
  [AUTH_ERROR.SERVER]: "The authentication service is unavailable.",
  [AUTH_ERROR.UNAUTHORIZED]: "Authentication could not be completed.",
  [AUTH_ERROR.CANCELLED]: "Authentication was cancelled.",
  [AUTH_ERROR.UNKNOWN]: "Something went wrong while signing in.",
});

export const normalizeEmail = (email) => limit(email, 254).trim().toLowerCase();
export const normalizeCode = (code) => limit(code, 8).replace(/\D/g, "");
export const normalizeAuthError = (error, fallback = AUTH_ERROR.UNKNOWN) => {
  const source = plain(error) ? error : {};
  const status = integer(source.status || source.statusCode, 0);
  const rawCode = text(source.code || source.errorCode || source.name, fallback).toLowerCase();
  const code = Object.values(AUTH_ERROR).includes(rawCode) ? rawCode : status === 401 ? AUTH_ERROR.UNAUTHORIZED : status >= 500 ? AUTH_ERROR.SERVER : fallback;
  return { code, status, message: limit(source.message || AUTH_ERROR_MESSAGES[code], AUTH_REQUEST_LIMITS.MESSAGE_LIMIT), retryable: source.retryable === undefined ? [AUTH_ERROR.NETWORK, AUTH_ERROR.OFFLINE, AUTH_ERROR.TIMEOUT, AUTH_ERROR.SERVER].includes(code) : Boolean(source.retryable), cancelled: code === AUTH_ERROR.CANCELLED, offline: code === AUTH_ERROR.OFFLINE, at: now() };
};

export const createAuthState = (options = {}) => ({
  id: limit(options.id, 160, id("auth-flow")),
  status: AUTH_REQUEST_STATUS.IDLE,
  email: normalizeEmail(options.email),
  code: "",
  requestId: "",
  session: null,
  error: null,
  isOnline: options.isOnline !== false,
  isBusy: false,
  canCancel: false,
  canRetry: false,
  attempts: 0,
  retries: 0,
  requestCount: 0,
  expiresAt: number(options.expiresAt, 0),
  lockedUntil: number(options.lockedUntil, 0),
  sentAt: 0,
  completedAt: 0,
  lastUpdatedAt: now(),
  announcement: "Ready to sign in.",
  history: [],
});

export const getRemaining = (value, at = now()) => Math.max(0, number(value, 0) - at);
export const isExpired = (state, at = now()) => state.expiresAt > 0 && getRemaining(state.expiresAt, at) === 0;
export const isLocked = (state, at = now()) => state.lockedUntil > at;
export const isRequestActive = (state) => [AUTH_REQUEST_STATUS.PREPARING, AUTH_REQUEST_STATUS.REQUESTING_CODE, AUTH_REQUEST_STATUS.VERIFYING_CODE].includes(state.status);
export const canStartEmail = (state) => Boolean(state.isOnline && !isRequestActive(state) && !isLocked(state) && state.requestCount < AUTH_REQUEST_LIMITS.MAX_REQUESTS);
export const canStartVerification = (state) => Boolean(state.isOnline && state.email && state.code && !isRequestActive(state) && !isExpired(state) && !isLocked(state));
export const getRetryDelay = (retries, options = {}) => { const base = clamp(number(options.baseDelay, AUTH_REQUEST_LIMITS.RETRY_BASE_MS), 100, AUTH_REQUEST_LIMITS.RETRY_MAX_MS); const maximum = clamp(number(options.maxDelay, AUTH_REQUEST_LIMITS.RETRY_MAX_MS), base, 60000); return Math.min(maximum, base * (2 ** Math.max(0, integer(retries, 0)))); };

export const createHistoryItem = (event, state, details = {}) => ({ id: id("auth-event"), event, status: state.status, message: limit(details.message, 240), requestId: state.requestId, at: now() });
export const appendHistory = (state, event, details = {}) => ({ ...state, history: [...state.history, createHistoryItem(event, state, details)].slice(-AUTH_REQUEST_LIMITS.HISTORY_LIMIT) });
export const createRequestId = (provided) => limit(provided, 180, id("request"));

export const startEmailRequest = (state, options = {}) => {
  if (!canStartEmail(state)) return { ...state, status: isLocked(state) ? AUTH_REQUEST_STATUS.LOCKED : AUTH_REQUEST_STATUS.DUPLICATE, announcement: isLocked(state) ? AUTH_ERROR_MESSAGES[AUTH_ERROR.LOCKED] : "An authentication request is already active." };
  const next = { ...state, status: AUTH_REQUEST_STATUS.REQUESTING_CODE, isBusy: true, canCancel: true, canRetry: false, email: normalizeEmail(options.email || state.email), requestId: createRequestId(options.requestId), requestCount: state.requestCount + 1, error: null, announcement: "Requesting a verification code.", lastUpdatedAt: now() };
  return appendHistory(next, AUTH_REQUEST_EVENTS.START_EMAIL);
};

export const completeEmailRequest = (state, response = {}, options = {}) => {
  const ttl = number(response.expiresAt, now() + number(options.ttlMs, 600000));
  const next = { ...state, status: AUTH_REQUEST_STATUS.CODE_SENT, isBusy: false, canCancel: false, canRetry: false, code: "", expiresAt: ttl, sentAt: now(), error: null, announcement: text(response.message, "A verification code was sent to your email."), lastUpdatedAt: now() };
  return appendHistory(next, AUTH_REQUEST_EVENTS.EMAIL_SUCCESS, { message: next.announcement });
};

export const startVerificationRequest = (state, options = {}) => {
  if (!canStartVerification(state)) return state;
  const next = { ...state, status: AUTH_REQUEST_STATUS.VERIFYING_CODE, isBusy: true, canCancel: true, canRetry: false, attempts: state.attempts + 1, requestId: createRequestId(options.requestId || state.requestId), error: null, announcement: "Verifying the code.", lastUpdatedAt: now() };
  return appendHistory(next, AUTH_REQUEST_EVENTS.START_VERIFY);
};

export const completeVerificationRequest = (state, response = {}) => appendHistory({ ...state, status: AUTH_REQUEST_STATUS.AUTHENTICATED, isBusy: false, canCancel: false, canRetry: false, session: plain(response.session) ? clone(response.session) : plain(response.user) ? { user: clone(response.user), token: text(response.token || response.accessToken) } : clone(response), completedAt: now(), error: null, announcement: text(response.message, "You are signed in."), lastUpdatedAt: now() }, AUTH_REQUEST_EVENTS.VERIFY_SUCCESS);
export const failAuthRequest = (state, error) => { const normalized = normalizeAuthError(error); const status = normalized.offline ? AUTH_REQUEST_STATUS.OFFLINE : normalized.code === AUTH_ERROR.LOCKED ? AUTH_REQUEST_STATUS.LOCKED : normalized.code === AUTH_ERROR.TIMEOUT ? AUTH_REQUEST_STATUS.TIMEOUT : normalized.cancelled ? AUTH_REQUEST_STATUS.CANCELLED : AUTH_REQUEST_STATUS.FAILED; const next = { ...state, status, isBusy: false, canCancel: false, canRetry: normalized.retryable && state.retries < AUTH_REQUEST_LIMITS.MAX_RETRIES, error: normalized, announcement: normalized.message, lastUpdatedAt: now() }; return appendHistory(next, AUTH_REQUEST_EVENTS.FAILURE, { message: normalized.message }); };
export const cancelAuthRequest = (state, message = AUTH_ERROR_MESSAGES[AUTH_ERROR.CANCELLED]) => failAuthRequest(state, { code: AUTH_ERROR.CANCELLED, message, retryable: false, cancelled: true });
export const timeoutAuthRequest = (state) => failAuthRequest(state, { code: AUTH_ERROR.TIMEOUT, message: AUTH_ERROR_MESSAGES[AUTH_ERROR.TIMEOUT], retryable: true });
export const markOffline = (state) => failAuthRequest({ ...state, isOnline: false }, { code: AUTH_ERROR.OFFLINE, message: AUTH_ERROR_MESSAGES[AUTH_ERROR.OFFLINE], retryable: true, offline: true });
export const markOnline = (state) => ({ ...state, isOnline: true, status: state.status === AUTH_REQUEST_STATUS.OFFLINE ? AUTH_REQUEST_STATUS.FAILED : state.status, error: state.status === AUTH_REQUEST_STATUS.OFFLINE ? null : state.error, announcement: state.status === AUTH_REQUEST_STATUS.OFFLINE ? "Connection restored. You can retry authentication." : state.announcement, lastUpdatedAt: now() });
export const lockAuth = (state, duration = 600000) => failAuthRequest({ ...state, lockedUntil: now() + duration }, { code: AUTH_ERROR.LOCKED, message: AUTH_ERROR_MESSAGES[AUTH_ERROR.LOCKED], retryable: false });
export const unlockAuth = (state) => ({ ...state, lockedUntil: 0, status: AUTH_REQUEST_STATUS.IDLE, error: null, canRetry: false, announcement: "Authentication is available again.", lastUpdatedAt: now() });
export const resetAuth = (state, options = {}) => createAuthState({ ...options, email: options.email || state.email, isOnline: state.isOnline });

export const setEmail = (state, email) => ({ ...state, email: normalizeEmail(email), error: null, status: AUTH_REQUEST_STATUS.PREPARING, announcement: "Email address updated.", lastUpdatedAt: now() });
export const setCode = (state, code) => ({ ...state, code: normalizeCode(code), error: null, status: state.status === AUTH_REQUEST_STATUS.CODE_SENT ? AUTH_REQUEST_STATUS.PREPARING : state.status, announcement: "Verification code updated.", lastUpdatedAt: now() });
export const setSession = (state, session) => ({ ...state, session: plain(session) ? clone(session) : null, lastUpdatedAt: now() });
export const clearSession = (state) => ({ ...state, session: null, status: AUTH_REQUEST_STATUS.IDLE, announcement: "Session cleared.", lastUpdatedAt: now() });
export const setExpiry = (state, expiresAt) => ({ ...state, expiresAt: number(expiresAt, 0), lastUpdatedAt: now() });
export const expireAuthCode = (state) => ({ ...state, status: AUTH_REQUEST_STATUS.FAILED, error: normalizeAuthError({ code: AUTH_ERROR.EXPIRED, retryable: false }), announcement: AUTH_ERROR_MESSAGES[AUTH_ERROR.EXPIRED], lastUpdatedAt: now() });

export const authRequestReducer = (state, action = {}) => {
  const current = state || createAuthState();
  switch (action.type) {
    case AUTH_REQUEST_EVENTS.START_EMAIL: return startEmailRequest(current, action);
    case AUTH_REQUEST_EVENTS.EMAIL_SUCCESS: return completeEmailRequest(current, action.response, action);
    case AUTH_REQUEST_EVENTS.START_VERIFY: return startVerificationRequest(current, action);
    case AUTH_REQUEST_EVENTS.VERIFY_SUCCESS: return completeVerificationRequest(current, action.response);
    case AUTH_REQUEST_EVENTS.FAILURE: return failAuthRequest(current, action.error);
    case AUTH_REQUEST_EVENTS.CANCEL: return cancelAuthRequest(current, action.message);
    case AUTH_REQUEST_EVENTS.TIMEOUT: return timeoutAuthRequest(current);
    case AUTH_REQUEST_EVENTS.OFFLINE: return markOffline(current);
    case AUTH_REQUEST_EVENTS.ONLINE: return markOnline(current);
    case AUTH_REQUEST_EVENTS.RESET: return resetAuth(current, action);
    case AUTH_REQUEST_EVENTS.SESSION: return setSession(current, action.session);
    case "email": return setEmail(current, action.email);
    case "code": return setCode(current, action.code);
    case "expire-code": return expireAuthCode(current);
    case "unlock": return unlockAuth(current);
    default: return current;
  }
};

export const createAuthRequestController = (options = {}) => {
  let state = createAuthState(options);
  let destroyed = false;
  let timeoutId = null;
  const listeners = new Set();
  const emit = (action) => listeners.forEach((listener) => { try { listener({ action, state: clone(state), view: createAuthView(state) }); } catch { /* isolate subscribers */ } });
  const dispatch = (action) => { if (destroyed) return state; state = authRequestReducer(state, action); emit(action); return state; };
  const subscribe = (listener) => { if (typeof listener !== "function") return () => {}; listeners.add(listener); return () => listeners.delete(listener); };
  const armTimeout = (duration = AUTH_REQUEST_LIMITS.TIMEOUT_MS) => { if (timeoutId) clearTimeout(timeoutId); timeoutId = setTimeout(() => dispatch({ type: AUTH_REQUEST_EVENTS.TIMEOUT }), duration); };
  const clearTimeoutGuard = () => { if (timeoutId) clearTimeout(timeoutId); timeoutId = null; };
  const getState = () => clone(state);
  const destroy = () => { clearTimeoutGuard(); destroyed = true; listeners.clear(); };
  return { getState, dispatch, subscribe, armTimeout, clearTimeoutGuard, destroy };
};

export const createEmailExecution = (controller, request, options = {}) => async () => {
  const started = controller.dispatch({ type: AUTH_REQUEST_EVENTS.START_EMAIL, email: options.email, requestId: options.requestId });
  if (started.status !== AUTH_REQUEST_STATUS.REQUESTING_CODE || typeof request !== "function") return started;
  controller.armTimeout(options.timeoutMs);
  try { const response = await request({ email: controller.getState().email, requestId: controller.getState().requestId }, { signal: options.signal }); controller.clearTimeoutGuard(); return controller.dispatch({ type: AUTH_REQUEST_EVENTS.EMAIL_SUCCESS, response, ttlMs: options.ttlMs }); } catch (error) { controller.clearTimeoutGuard(); return controller.dispatch({ type: AUTH_REQUEST_EVENTS.FAILURE, error }); }
};

export const createVerificationExecution = (controller, request, options = {}) => async () => {
  const started = controller.dispatch({ type: AUTH_REQUEST_EVENTS.START_VERIFY, requestId: options.requestId });
  if (started.status !== AUTH_REQUEST_STATUS.VERIFYING_CODE || typeof request !== "function") return started;
  controller.armTimeout(options.timeoutMs);
  try { const state = controller.getState(); const response = await request({ email: state.email, otp: state.code, requestId: state.requestId }, { signal: options.signal }); controller.clearTimeoutGuard(); return controller.dispatch(response?.ok === false ? { type: AUTH_REQUEST_EVENTS.FAILURE, error: response } : { type: AUTH_REQUEST_EVENTS.VERIFY_SUCCESS, response }); } catch (error) { controller.clearTimeoutGuard(); return controller.dispatch({ type: AUTH_REQUEST_EVENTS.FAILURE, error }); }
};

export const createAuthRetryExecution = (controller, execute, options = {}) => async () => {
  const state = controller.getState();
  if (!state.canRetry || typeof execute !== "function") return state;
  await new Promise((resolve) => setTimeout(resolve, getRetryDelay(state.retries, options)));
  return execute();
};

export const createAuthView = (state, at = now()) => ({ status: state.status, busy: state.isBusy, authenticated: state.status === AUTH_REQUEST_STATUS.AUTHENTICATED, codeSent: state.status === AUTH_REQUEST_STATUS.CODE_SENT || Boolean(state.expiresAt), failed: Boolean(state.error), offline: !state.isOnline, locked: isLocked(state, at), expired: isExpired(state, at), canCancel: state.canCancel, canRetry: state.canRetry, message: state.error?.message || state.announcement, expiryMs: getRemaining(state.expiresAt, at), lockMs: getRemaining(state.lockedUntil, at) });
export const createAuthNotice = (state, at = now()) => ({ visible: state.status !== AUTH_REQUEST_STATUS.IDLE || Boolean(state.error), role: state.error ? "alert" : "status", tone: state.error ? "danger" : state.status === AUTH_REQUEST_STATUS.AUTHENTICATED ? "success" : "info", message: createAuthView(state, at).message, status: state.status });
export const createAuthLiveProps = (state) => ({ role: "status", "aria-live": "polite", "aria-atomic": true, children: state.error?.message || state.announcement });
export const createAuthCancelProps = (state, handler) => ({ type: "button", disabled: !state.canCancel, hidden: !state.canCancel, onClick: handler, children: "Cancel" });
export const createAuthRetryProps = (state, handler) => ({ type: "button", disabled: !state.canRetry, hidden: !state.canRetry, onClick: handler, children: "Try again" });
export const createAuthSubmitProps = (state, handler) => ({ type: "submit", disabled: state.isBusy || !state.email || !state.code || isExpired(state) || isLocked(state), "aria-busy": state.isBusy, onClick: handler, children: state.isBusy ? "Signing in…" : "Verify code" });
export const createAuthEmailProps = (state, handler) => ({ type: "email", value: state.email, autoComplete: "email", required: true, disabled: state.isBusy, "aria-invalid": state.error?.code === AUTH_ERROR.INVALID_EMAIL, onChange: (event) => handler?.(event.target.value) });
export const createAuthCodeProps = (state, handler) => ({ type: "text", value: state.code, inputMode: "numeric", autoComplete: "one-time-code", maxLength: 6, required: true, disabled: state.isBusy || isLocked(state), "aria-invalid": Boolean(state.error), onChange: (event) => handler?.(event.target.value) });

export const createAuthPayload = (state, options = {}) => ({ email: normalizeEmail(state.email), otp: normalizeCode(state.code), requestId: state.requestId || id("request"), clientTimestamp: new Date().toISOString(), remember: Boolean(options.remember) });
export const createAuthContext = (state, options = {}) => ({ requestId: state.requestId, flowId: state.id, attempt: state.attempts, signal: options.signal, online: state.isOnline });
export const isAuthSuccess = (response) => Boolean(response && response.ok !== false && !response.error);
export const getAuthToken = (response) => text(response?.token || response?.accessToken, "");
export const getAuthUser = (response) => plain(response?.user) ? clone(response.user) : null;
export const getAuthSession = (response) => plain(response?.session) ? clone(response.session) : getAuthToken(response) ? { token: getAuthToken(response), user: getAuthUser(response) } : null;

export const parseAuthApiError = (error) => {
  const source = plain(error?.response?.data) ? error.response.data : plain(error) ? error : {};
  const status = integer(error?.response?.status || source.status, 0);
  if (status === 401 || status === 403) return normalizeAuthError({ ...source, code: AUTH_ERROR.UNAUTHORIZED, status, retryable: false });
  if (status === 408) return normalizeAuthError({ ...source, code: AUTH_ERROR.TIMEOUT, status, retryable: true });
  if (status === 429) return normalizeAuthError({ ...source, code: AUTH_ERROR.RATE_LIMITED, status, retryable: false });
  if (status >= 500) return normalizeAuthError({ ...source, code: AUTH_ERROR.SERVER, status, retryable: true });
  if (isBrowser() && navigator.onLine === false) return normalizeAuthError({ code: AUTH_ERROR.OFFLINE, retryable: true, offline: true });
  return normalizeAuthError({ ...source, code: source.code || AUTH_ERROR.NETWORK, status });
};

export const serializeAuthState = (state) => JSON.stringify({ version: 1, savedAt: now(), state: { ...state, code: "", session: null, error: null, history: state.history.slice(-10) } });
export const restoreAuthState = (serialized, options = {}) => { try { const parsed = typeof serialized === "string" ? JSON.parse(serialized) : serialized; const source = parsed?.state || {}; return createAuthState({ ...options, email: source.email, expiresAt: source.expiresAt, isOnline: source.isOnline }); } catch { return createAuthState(options); } };
export const createAuthDiagnostics = (state) => ({ view: createAuthView(state), notice: createAuthNotice(state), payload: { email: state.email, codePresent: Boolean(state.code), requestId: state.requestId }, history: state.history.slice(-10), retryDelay: getRetryDelay(state.retries) });
export const createAuthScenarios = () => ({ ready: createAuthState(), codeSent: completeEmailRequest(createAuthState({ email: "tester@example.com" }), { expiresAt: now() + 600000 }), offline: markOffline(createAuthState()), locked: lockAuth(createAuthState()), failed: failAuthRequest(createAuthState(), { code: AUTH_ERROR.NETWORK, retryable: true }) });
export const authRequestVersion = "30.0.0";
export const authRequestMetadata = Object.freeze({ patch: 30, version: authRequestVersion, storesCode: false, supportsTimeout: true, supportsCancel: true, supportsRetry: true });

const authRequestState = { AUTH_REQUEST_STATUS, AUTH_REQUEST_EVENTS, AUTH_REQUEST_LIMITS, AUTH_ERROR, createAuthState, normalizeAuthError, startEmailRequest, completeEmailRequest, startVerificationRequest, completeVerificationRequest, failAuthRequest, cancelAuthRequest, timeoutAuthRequest, markOffline, markOnline, resetAuth, authRequestReducer, createAuthRequestController, createEmailExecution, createVerificationExecution, createAuthRetryExecution, createAuthView, createAuthNotice, createAuthLiveProps, createAuthSubmitProps, createAuthEmailProps, createAuthCodeProps, createAuthPayload, parseAuthApiError, serializeAuthState, restoreAuthState, createAuthDiagnostics };

export default authRequestState;
