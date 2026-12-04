"use client";

export const RECOVERY_STATUS = Object.freeze({
  READY: "ready",
  REQUESTING: "requesting",
  SENT: "sent",
  COOLDOWN: "cooldown",
  EXPIRED: "expired",
  RETRYING: "retrying",
  OFFLINE: "offline",
  LOCKED: "locked",
  FAILED: "failed",
});

export const RECOVERY_EVENTS = Object.freeze({
  REQUEST: "request",
  SUCCESS: "success",
  FAILURE: "failure",
  TICK: "tick",
  EXPIRE: "expire",
  RETRY: "retry",
  ONLINE: "online",
  OFFLINE: "offline",
  RESET: "reset",
  DISMISS: "dismiss",
});

export const RECOVERY_LIMITS = Object.freeze({
  CODE_TTL_MS: 600000,
  COOLDOWN_MS: 30000,
  MAX_RESENDS: 5,
  MAX_RETRIES: 3,
  LOCKOUT_MS: 600000,
  RETRY_BASE_MS: 800,
  RETRY_MAX_MS: 12000,
  HISTORY_LIMIT: 50,
  MESSAGE_LIMIT: 500,
});

const isObject = (value) => value !== null && typeof value === "object";
const isPlain = (value) => isObject(value) && !Array.isArray(value);
const text = (value, fallback = "") => value === null || value === undefined ? fallback : String(value);
const number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const integer = (value, fallback = 0) => Math.floor(number(value, fallback));
const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
const now = () => Date.now();
const id = (prefix = "recovery") => `${prefix}-${now()}-${Math.random().toString(36).slice(2, 9)}`;
const limit = (value, maximum, fallback = "") => text(value, fallback).slice(0, maximum);
const clone = (value) => { try { return structuredClone(value); } catch { try { return JSON.parse(JSON.stringify(value)); } catch { return value; } } };
const unique = (values) => [...new Set(values.filter(Boolean))];

export const normalizeRecoveryError = (error, fallback = "Could not send a new code.") => {
  const source = isPlain(error) ? error : {};
  const status = integer(source.status || source.statusCode, 0);
  const code = text(source.code || source.name, "unknown").toLowerCase();
  return { code, status, message: limit(source.message || fallback, RECOVERY_LIMITS.MESSAGE_LIMIT), retryable: source.retryable === undefined ? status >= 500 || code === "network" || code === "offline" : Boolean(source.retryable), offline: Boolean(source.offline || code === "offline"), locked: Boolean(source.locked || code === "locked"), at: now() };
};

export const createRecoveryState = (options = {}) => {
  const createdAt = now();
  const expiresAt = number(options.expiresAt, 0);
  return {
    id: limit(options.id, 160, id()),
    email: limit(options.email, 254).trim().toLowerCase(),
    status: RECOVERY_STATUS.READY,
    isOnline: options.isOnline !== false,
    expiresAt,
    cooldownUntil: number(options.cooldownUntil, 0),
    lockedUntil: number(options.lockedUntil, 0),
    resendCount: clamp(integer(options.resendCount, 0), 0, RECOVERY_LIMITS.MAX_RESENDS),
    retryCount: 0,
    requestCount: 0,
    maxResends: clamp(integer(options.maxResends, RECOVERY_LIMITS.MAX_RESENDS), 1, 20),
    maxRetries: clamp(integer(options.maxRetries, RECOVERY_LIMITS.MAX_RETRIES), 0, 10),
    error: null,
    announcement: expiresAt > createdAt ? "A verification code is active." : "You can request a verification code.",
    requestId: "",
    lastRequestAt: 0,
    lastSuccessAt: 0,
    lastUpdatedAt: createdAt,
    history: [],
  };
};

export const getRemaining = (value, at = now()) => Math.max(0, number(value, 0) - at);
export const getCooldownMs = (state, at = now()) => getRemaining(state.cooldownUntil, at);
export const getExpiryMs = (state, at = now()) => getRemaining(state.expiresAt, at);
export const getLockMs = (state, at = now()) => getRemaining(state.lockedUntil, at);
export const isCoolingDown = (state, at = now()) => getCooldownMs(state, at) > 0;
export const isExpired = (state, at = now()) => state.expiresAt > 0 && getExpiryMs(state, at) === 0;
export const isLocked = (state, at = now()) => getLockMs(state, at) > 0;
export const canRequest = (state, at = now()) => state.isOnline && !isCoolingDown(state, at) && !isLocked(state, at) && state.resendCount < state.maxResends && state.status !== RECOVERY_STATUS.REQUESTING;
export const canRetry = (state) => Boolean(state.error?.retryable) && state.retryCount < state.maxRetries && state.isOnline;
export const formatSeconds = (milliseconds) => { const seconds = Math.max(0, Math.ceil(number(milliseconds, 0) / 1000)); const minutes = Math.floor(seconds / 60); return minutes ? `${minutes}:${String(seconds % 60).padStart(2, "0")}` : `${seconds}s`; };
export const getCooldownLabel = (state, at = now()) => isCoolingDown(state, at) ? `Try again in ${formatSeconds(getCooldownMs(state, at))}` : "You can request a new code";
export const getExpiryLabel = (state, at = now()) => isExpired(state, at) ? "Code expired" : `Code expires in ${formatSeconds(getExpiryMs(state, at))}`;
export const getLockLabel = (state, at = now()) => isLocked(state, at) ? `Recovery locked for ${formatSeconds(getLockMs(state, at))}` : "";

export const createRecoveryHistory = (event, state, details = {}) => ({ id: id("recovery-event"), event, status: state.status, message: limit(details.message, 240), at: now(), requestId: state.requestId, resendCount: state.resendCount, retryCount: state.retryCount });
export const appendHistory = (state, event, details = {}) => ({ ...state, history: [...state.history, createRecoveryHistory(event, state, details)].slice(-RECOVERY_LIMITS.HISTORY_LIMIT) });
export const createRequestId = (provided) => limit(provided, 180, id("otp-request"));

export const startRequest = (state, options = {}) => {
  if (!canRequest(state)) return state;
  const next = { ...state, status: RECOVERY_STATUS.REQUESTING, requestCount: state.requestCount + 1, requestId: createRequestId(options.requestId), error: null, announcement: "Requesting a new verification code.", lastRequestAt: now(), lastUpdatedAt: now() };
  return appendHistory(next, RECOVERY_EVENTS.REQUEST);
};

export const completeRequest = (state, response = {}, options = {}) => {
  const cooldown = number(response.cooldownMs || options.cooldownMs, RECOVERY_LIMITS.COOLDOWN_MS);
  const ttl = number(response.ttlMs || options.ttlMs, RECOVERY_LIMITS.CODE_TTL_MS);
  const next = { ...state, status: RECOVERY_STATUS.COOLDOWN, expiresAt: number(response.expiresAt, now() + ttl), cooldownUntil: now() + cooldown, resendCount: state.resendCount + 1, retryCount: 0, error: null, lastSuccessAt: now(), announcement: text(response.message, "A new verification code was sent."), lastUpdatedAt: now() };
  return appendHistory(next, RECOVERY_EVENTS.SUCCESS, { message: next.announcement });
};

export const failRequest = (state, error) => {
  const normalized = normalizeRecoveryError(error);
  const status = normalized.offline ? RECOVERY_STATUS.OFFLINE : normalized.locked ? RECOVERY_STATUS.LOCKED : RECOVERY_STATUS.FAILED;
  const next = { ...state, status, error: normalized, announcement: normalized.message, lastUpdatedAt: now() };
  return appendHistory(next, RECOVERY_EVENTS.FAILURE, { message: normalized.message });
};

export const markExpired = (state) => appendHistory({ ...state, status: RECOVERY_STATUS.EXPIRED, error: null, announcement: "The verification code expired. Request a new code.", lastUpdatedAt: now() }, RECOVERY_EVENTS.EXPIRE);
export const markOffline = (state) => failRequest({ ...state, isOnline: false }, { code: "offline", offline: true, retryable: true, message: "You are offline. Reconnect before requesting a new code." });
export const markOnline = (state) => ({ ...state, isOnline: true, status: state.status === RECOVERY_STATUS.OFFLINE ? RECOVERY_STATUS.READY : state.status, error: state.status === RECOVERY_STATUS.OFFLINE ? null : state.error, announcement: state.status === RECOVERY_STATUS.OFFLINE ? "Connection restored. You can request a new code." : state.announcement, lastUpdatedAt: now() });
export const lockRecovery = (state, duration = RECOVERY_LIMITS.LOCKOUT_MS, message = "Recovery is temporarily locked.") => appendHistory({ ...state, status: RECOVERY_STATUS.LOCKED, lockedUntil: now() + duration, error: normalizeRecoveryError({ code: "locked", locked: true, retryable: false, message }), announcement: message, lastUpdatedAt: now() }, RECOVERY_EVENTS.FAILURE);
export const unlockRecovery = (state) => ({ ...state, status: RECOVERY_STATUS.READY, lockedUntil: 0, error: null, announcement: "Recovery is available again.", lastUpdatedAt: now() });
export const resetRecovery = (state, options = {}) => createRecoveryState({ ...options, email: options.email || state.email });

export const calculateRetryDelay = (retryCount, options = {}) => { const base = clamp(number(options.baseDelay, RECOVERY_LIMITS.RETRY_BASE_MS), 100, RECOVERY_LIMITS.RETRY_MAX_MS); const maximum = clamp(number(options.maxDelay, RECOVERY_LIMITS.RETRY_MAX_MS), base, 60000); return Math.min(maximum, base * (2 ** Math.max(0, integer(retryCount, 0)))); };
export const startRetry = (state) => { if (!canRetry(state)) return state; const next = { ...state, status: RECOVERY_STATUS.RETRYING, retryCount: state.retryCount + 1, error: null, announcement: `Retrying request in ${formatSeconds(calculateRetryDelay(state.retryCount))}.`, lastUpdatedAt: now() }; return appendHistory(next, RECOVERY_EVENTS.RETRY); };
export const completeRetry = (state) => ({ ...state, status: RECOVERY_STATUS.READY, error: null, announcement: "Retry is ready.", lastUpdatedAt: now() });

export const recoveryReducer = (state, action = {}) => {
  const current = state || createRecoveryState();
  switch (action.type) {
    case RECOVERY_EVENTS.REQUEST: return startRequest(current, action);
    case RECOVERY_EVENTS.SUCCESS: return completeRequest(current, action.response, action);
    case RECOVERY_EVENTS.FAILURE: return failRequest(current, action.error);
    case RECOVERY_EVENTS.TICK: if (isLocked(current)) return current; if (isExpired(current) && current.status !== RECOVERY_STATUS.EXPIRED) return markExpired(current); if (!isCoolingDown(current) && current.status === RECOVERY_STATUS.COOLDOWN) return { ...current, status: RECOVERY_STATUS.READY, announcement: "You can request a new code.", lastUpdatedAt: now() }; return current;
    case RECOVERY_EVENTS.EXPIRE: return markExpired(current);
    case RECOVERY_EVENTS.RETRY: return startRetry(current);
    case RECOVERY_EVENTS.ONLINE: return markOnline(current);
    case RECOVERY_EVENTS.OFFLINE: return markOffline(current);
    case RECOVERY_EVENTS.RESET: return resetRecovery(current, action);
    case RECOVERY_EVENTS.DISMISS: return { ...current, error: null, announcement: "Recovery message dismissed.", lastUpdatedAt: now() };
    default: return current;
  }
};

export const createRecoveryController = (options = {}) => {
  let state = createRecoveryState(options);
  let destroyed = false;
  let timer = null;
  const listeners = new Set();
  const dispatch = (action) => { if (destroyed) return state; state = recoveryReducer(state, action); listeners.forEach((listener) => { try { listener({ action, state: clone(state), view: createRecoveryView(state) }); } catch { /* isolate subscribers */ } }); return state; };
  const subscribe = (listener) => { if (typeof listener !== "function") return () => {}; listeners.add(listener); return () => listeners.delete(listener); };
  const startTimer = () => { if (timer) clearInterval(timer); timer = setInterval(() => dispatch({ type: RECOVERY_EVENTS.TICK }), 1000); };
  const stopTimer = () => { if (timer) clearInterval(timer); timer = null; };
  const getState = () => clone(state);
  const destroy = () => { stopTimer(); destroyed = true; listeners.clear(); };
  return { getState, dispatch, subscribe, startTimer, stopTimer, destroy };
};

export const createRecoveryView = (state, at = now()) => ({
  status: state.status,
  ready: canRequest(state, at),
  requesting: state.status === RECOVERY_STATUS.REQUESTING,
  expired: isExpired(state, at),
  coolingDown: isCoolingDown(state, at),
  locked: isLocked(state, at),
  offline: !state.isOnline,
  retryable: canRetry(state),
  message: state.error?.message || state.announcement,
  cooldownLabel: getCooldownLabel(state, at),
  expiryLabel: getExpiryLabel(state, at),
  lockLabel: getLockLabel(state, at),
  resendCount: state.resendCount,
  maxResends: state.maxResends,
});

export const createRecoveryNotice = (state, at = now()) => ({ visible: Boolean(state.error || state.status !== RECOVERY_STATUS.READY), tone: state.error ? "danger" : state.status === RECOVERY_STATUS.COOLDOWN ? "info" : state.status === RECOVERY_STATUS.EXPIRED ? "warning" : state.status === RECOVERY_STATUS.LOCKED ? "danger" : "success", role: state.error ? "alert" : "status", message: createRecoveryView(state, at).message, label: state.status });
export const createRecoveryButtonProps = (state, handlers = {}, at = now()) => ({ type: "button", disabled: !canRequest(state, at), "aria-busy": state.status === RECOVERY_STATUS.REQUESTING, "aria-disabled": !canRequest(state, at), onClick: handlers.onRequest, children: isCoolingDown(state, at) ? getCooldownLabel(state, at) : state.resendCount ? "Send new code" : "Send code" });
export const createRetryButtonProps = (state, handlers = {}) => ({ type: "button", hidden: !canRetry(state), disabled: !canRetry(state), onClick: handlers.onRetry, children: "Try again" });
export const createRecoveryLiveProps = (state) => ({ role: "status", "aria-live": "polite", "aria-atomic": true, children: state.error?.message || state.announcement });
export const createRecoveryTimerProps = (state, at = now()) => ({ role: "timer", "aria-live": "polite", "data-cooldown": isCoolingDown(state, at), "data-expired": isExpired(state, at), children: isCoolingDown(state, at) ? getCooldownLabel(state, at) : getExpiryLabel(state, at) });
export const createRecoveryProgress = (state, at = now()) => ({ percent: state.status === RECOVERY_STATUS.REQUESTING ? 50 : state.status === RECOVERY_STATUS.SENT || isCoolingDown(state, at) ? 100 : 0, label: state.status === RECOVERY_STATUS.REQUESTING ? "Sending code" : isCoolingDown(state, at) ? "Code sent" : "Ready" });

export const createRecoveryPayload = (state, options = {}) => ({ email: state.email, requestId: state.requestId || id("otp-request"), clientTimestamp: new Date().toISOString(), reason: options.reason || "resend", attempt: state.requestCount + 1 });
export const createRecoveryContext = (state, options = {}) => ({ requestId: state.requestId, email: state.email, resendCount: state.resendCount, retryCount: state.retryCount, signal: options.signal, online: state.isOnline });
export const isSuccessfulResponse = (response) => Boolean(response && response.ok !== false && !response.error);
export const getResponseMessage = (response, fallback) => text(response?.message || response?.detail, fallback);
export const getResponseExpiry = (response, fallback) => number(response?.expiresAt, fallback);
export const getResponseCooldown = (response, fallback) => number(response?.cooldownMs, fallback);
export const getResponseLocked = (response) => Boolean(response?.locked || response?.code === "locked");

export const createRecoveryExecution = (controller, request, options = {}) => {
  const execute = async () => {
    const started = controller.dispatch({ type: RECOVERY_EVENTS.REQUEST, requestId: options.requestId });
    if (started.status !== RECOVERY_STATUS.REQUESTING || typeof request !== "function") return started;
    try { const response = await request(createRecoveryPayload(controller.getState(), options), createRecoveryContext(controller.getState(), options)); return controller.dispatch(isSuccessfulResponse(response) ? { type: RECOVERY_EVENTS.SUCCESS, response, ...response } : { type: RECOVERY_EVENTS.FAILURE, error: response }); } catch (error) { return controller.dispatch({ type: RECOVERY_EVENTS.FAILURE, error }); }
  };
  const retry = async () => { const state = controller.dispatch({ type: RECOVERY_EVENTS.RETRY }); if (state.status !== RECOVERY_STATUS.RETRYING) return state; await new Promise((resolve) => setTimeout(resolve, calculateRetryDelay(state.retryCount, options))); return execute(); };
  return { execute, retry };
};

export const createRecoveryStorageKey = (email, scope = "ADMIN") => `bug-tracker:otp-recovery:${text(scope, "ADMIN")}:${text(email).trim().toLowerCase()}`;
export const serializeRecoveryState = (state) => JSON.stringify({ version: 1, savedAt: now(), state: { ...state, error: null, history: state.history.slice(-10) } });
export const restoreRecoveryState = (serialized, options = {}) => { try { const parsed = typeof serialized === "string" ? JSON.parse(serialized) : serialized; const source = parsed?.state || {}; return createRecoveryState({ ...options, email: source.email, expiresAt: source.expiresAt, cooldownUntil: source.cooldownUntil, resendCount: source.resendCount }); } catch { return createRecoveryState(options); } };
export const createRecoveryPersistenceRecord = (state) => ({ key: createRecoveryStorageKey(state.email), value: serializeRecoveryState(state), expiresAt: state.expiresAt, cooldownUntil: state.cooldownUntil });
export const canPersistRecoveryState = (state) => Boolean(state.email && state.status !== RECOVERY_STATUS.REQUESTING);

export const validateRecoveryEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u.test(text(email).trim().toLowerCase());
export const validateRecoveryRequest = (state, at = now()) => { const errors = []; if (!validateRecoveryEmail(state.email)) errors.push({ code: "email", message: "A valid email address is required." }); if (!state.isOnline) errors.push({ code: "offline", message: "Reconnect before requesting a code." }); if (isCoolingDown(state, at)) errors.push({ code: "cooldown", message: getCooldownLabel(state, at) }); if (isLocked(state, at)) errors.push({ code: "locked", message: getLockLabel(state, at) }); if (state.resendCount >= state.maxResends) errors.push({ code: "limit", message: "Resend limit reached." }); return { valid: errors.length === 0, errors, firstError: errors[0] || null }; };
export const getRecoveryValidationMessage = (state) => validateRecoveryRequest(state).firstError?.message || "Recovery is ready.";
export const createRecoveryValidationProps = (state) => ({ role: "status", "aria-live": "polite", "data-valid": validateRecoveryRequest(state).valid, children: getRecoveryValidationMessage(state) });

export const createRecoveryScenario = (name, options = {}) => ({ name, initial: createRecoveryState(options), actions: [], expected: options.expected || {} });
export const scenarioReady = (email = "ADMIN@example.com") => createRecoveryScenario("ready", { email });
export const scenarioCooldown = (email = "ADMIN@example.com") => createRecoveryScenario("cooldown", { email, cooldownUntil: now() + RECOVERY_LIMITS.COOLDOWN_MS, expiresAt: now() + RECOVERY_LIMITS.CODE_TTL_MS, resendCount: 1, status: RECOVERY_STATUS.COOLDOWN });
export const scenarioExpired = (email = "ADMIN@example.com") => createRecoveryScenario("expired", { email, expiresAt: now() - 1, status: RECOVERY_STATUS.EXPIRED });
export const scenarioOffline = (email = "ADMIN@example.com") => createRecoveryScenario("offline", { email, isOnline: false, status: RECOVERY_STATUS.OFFLINE });
export const scenarioLocked = (email = "ADMIN@example.com") => createRecoveryScenario("locked", { email, lockedUntil: now() + RECOVERY_LIMITS.LOCKOUT_MS, status: RECOVERY_STATUS.LOCKED });
export const scenarioLimit = (email = "ADMIN@example.com") => createRecoveryScenario("limit", { email, resendCount: RECOVERY_LIMITS.MAX_RESENDS });
export const scenarioFailed = (email = "ADMIN@example.com") => createRecoveryScenario("failed", { email, status: RECOVERY_STATUS.FAILED, error: normalizeRecoveryError({ code: "network", retryable: true }) });
export const runRecoveryScenario = (scenario, actions = []) => actions.reduce((state, action) => recoveryReducer(state, action), clone(scenario.initial));
export const recoveryScenarioMatrix = () => [scenarioReady(), scenarioCooldown(), scenarioExpired(), scenarioOffline(), scenarioLocked(), scenarioLimit(), scenarioFailed()];
export const recoveryScenarioResults = () => recoveryScenarioMatrix().map((scenario) => ({ name: scenario.name, status: scenario.initial.status, requestable: canRequest(scenario.initial) }));

export const createRecoveryMetrics = (state, at = now()) => ({ status: state.status, requestCount: state.requestCount, resendCount: state.resendCount, retryCount: state.retryCount, remainingCooldownMs: getCooldownMs(state, at), remainingExpiryMs: getExpiryMs(state, at), remainingLockMs: getLockMs(state, at), online: state.isOnline, requestable: canRequest(state, at), historyCount: state.history.length });
export const createRecoveryDebugSnapshot = (state) => ({ state: clone(state), view: createRecoveryView(state), notice: createRecoveryNotice(state), metrics: createRecoveryMetrics(state), validation: validateRecoveryRequest(state), persistence: createRecoveryPersistenceRecord(state) });
export const recoveryVersion = "29.0.0";
export const recoveryMetadata = Object.freeze({ patch: 29, version: recoveryVersion, scope: "ADMIN-otp", storesOtp: false, storesEmail: true, supportsOffline: true, supportsLockout: true });
export const getRecoveryMetadata = () => ({ ...recoveryMetadata });

const otpRecoveryFlow = { RECOVERY_STATUS, RECOVERY_EVENTS, RECOVERY_LIMITS, createRecoveryState, normalizeRecoveryError, getRemaining, getCooldownMs, getExpiryMs, getLockMs, isCoolingDown, isExpired, isLocked, canRequest, canRetry, startRequest, completeRequest, failRequest, markExpired, markOffline, markOnline, lockRecovery, unlockRecovery, resetRecovery, calculateRetryDelay, startRetry, recoveryReducer, createRecoveryController, createRecoveryView, createRecoveryNotice, createRecoveryButtonProps, createRetryButtonProps, createRecoveryLiveProps, createRecoveryTimerProps, createRecoveryProgress, createRecoveryPayload, createRecoveryExecution, serializeRecoveryState, restoreRecoveryState, validateRecoveryRequest, recoveryScenarioMatrix, createRecoveryMetrics, createRecoveryDebugSnapshot };

export default otpRecoveryFlow;
