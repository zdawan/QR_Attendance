"use client";

export const SESSION_STATUS = Object.freeze({
  EMPTY: "empty",
  ACTIVE: "active",
  EXPIRING: "expiring",
  REFRESHING: "refreshing",
  RESTORED: "restored",
  EXPIRED: "expired",
  REVOKED: "revoked",
  FAILED: "failed",
  OFFLINE: "offline",
});

export const SESSION_EVENTS = Object.freeze({
  RESTORE: "restore",
  SAVE: "save",
  REFRESH: "refresh",
  REFRESH_SUCCESS: "refresh-success",
  REFRESH_FAILURE: "refresh-failure",
  EXPIRE: "expire",
  LOGOUT: "logout",
  REVOKE: "revoke",
  ONLINE: "online",
  OFFLINE: "offline",
  TAB_SYNC: "tab-sync",
  RESET: "reset",
});

export const SESSION_LIMITS = Object.freeze({
  REFRESH_WINDOW_MS: 120000,
  DEFAULT_TTL_MS: 3600000,
  MAX_HISTORY: 40,
  MAX_TOKEN_LENGTH: 12000,
  MAX_USER_LENGTH: 300,
  STORAGE_VERSION: 1,
});

const plain = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value, fallback = "") => value === null || value === undefined ? fallback : String(value);
const number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const integer = (value, fallback = 0) => Math.floor(number(value, fallback));
const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
const now = () => Date.now();
const id = (prefix = "session") => `${prefix}-${now()}-${Math.random().toString(36).slice(2, 9)}`;
const limit = (value, maximum, fallback = "") => text(value, fallback).slice(0, maximum);
const clone = (value) => { try { return structuredClone(value); } catch { try { return JSON.parse(JSON.stringify(value)); } catch { return value; } } };
const browser = () => typeof window !== "undefined" && typeof document !== "undefined";

export const SESSION_ERROR = Object.freeze({
  MISSING: "missing",
  INVALID: "invalid",
  EXPIRED: "expired",
  REFRESH_FAILED: "refresh-failed",
  REVOKED: "revoked",
  STORAGE: "storage",
  OFFLINE: "offline",
  UNKNOWN: "unknown",
});

export const normalizeToken = (token) => limit(token, SESSION_LIMITS.MAX_TOKEN_LENGTH).trim();
export const normalizeUser = (user) => plain(user) ? { id: limit(user.id || user._id, 180), email: limit(user.email, 254).toLowerCase(), name: limit(user.name || user.displayName, SESSION_LIMITS.MAX_USER_LENGTH), role: limit(user.role, 80, "ADMIN") } : null;
export const normalizeSession = (session = {}) => ({
  id: limit(session.id || session.sessionId, 180, id()),
  token: normalizeToken(session.token || session.accessToken),
  refreshToken: normalizeToken(session.refreshToken),
  user: normalizeUser(session.user),
  role: limit(session.role || session.user?.role, 80, "ADMIN"),
  issuedAt: number(session.issuedAt, now()),
  expiresAt: number(session.expiresAt, now() + SESSION_LIMITS.DEFAULT_TTL_MS),
  refreshedAt: number(session.refreshedAt, 0),
  remember: Boolean(session.remember),
  provider: limit(session.provider, 80, "otp"),
});

export const createSessionState = (options = {}) => {
  const session = options.session ? normalizeSession(options.session) : null;
  return {
    status: session?.token ? SESSION_STATUS.ACTIVE : SESSION_STATUS.EMPTY,
    session,
    error: null,
    isOnline: options.isOnline !== false,
    isBusy: false,
    refreshInFlight: false,
    restoreAttempted: false,
    lastActivityAt: now(),
    lastUpdatedAt: now(),
    announcement: session?.token ? "Signed-in session is active." : "No active session.",
    history: [],
  };
};

export const getToken = (state) => normalizeToken(state.session?.token);
export const getRefreshToken = (state) => normalizeToken(state.session?.refreshToken);
export const getUser = (state) => normalizeUser(state.session?.user);
export const getRole = (state) => text(state.session?.role, "ADMIN");
export const getExpiryMs = (state, at = now()) => Math.max(0, number(state.session?.expiresAt, 0) - at);
export const getIssuedAgeMs = (state, at = now()) => Math.max(0, at - number(state.session?.issuedAt, at));
export const isSessionPresent = (state) => Boolean(getToken(state));
export const isSessionExpired = (state, at = now()) => isSessionPresent(state) && getExpiryMs(state, at) === 0;
export const isSessionExpiring = (state, at = now()) => isSessionPresent(state) && getExpiryMs(state, at) <= SESSION_LIMITS.REFRESH_WINDOW_MS;
export const isSessionUsable = (state, at = now()) => isSessionPresent(state) && !isSessionExpired(state, at) && state.status !== SESSION_STATUS.REVOKED;
export const needsRefresh = (state, at = now()) => isSessionUsable(state, at) && isSessionExpiring(state, at) && Boolean(getRefreshToken(state));
export const canRefresh = (state, at = now()) => Boolean(state.isOnline && needsRefresh(state, at) && !state.refreshInFlight);

export const normalizeSessionError = (error, fallback = SESSION_ERROR.UNKNOWN) => { const source = plain(error) ? error : {}; const code = text(source.code || source.errorCode, fallback).toLowerCase(); return { code, message: limit(source.message, 500, code === SESSION_ERROR.EXPIRED ? "Your session has expired." : "Your session could not be restored."), retryable: source.retryable !== false, at: now() }; };
export const createHistoryItem = (event, state, details = {}) => ({ id: id("session-event"), event, status: state.status, message: limit(details.message, 200), at: now() });
export const appendHistory = (state, event, details = {}) => ({ ...state, history: [...state.history, createHistoryItem(event, state, details)].slice(-SESSION_LIMITS.MAX_HISTORY) });

export const activateSession = (state, session, event = SESSION_EVENTS.SAVE) => { const normalized = normalizeSession(session); const next = { ...state, status: normalized.expiresAt <= now() ? SESSION_STATUS.EXPIRED : SESSION_STATUS.ACTIVE, session: normalized, error: null, isBusy: false, refreshInFlight: false, lastActivityAt: now(), lastUpdatedAt: now(), announcement: "Signed-in session is active." }; return appendHistory(next, event); };
export const markExpiring = (state) => ({ ...state, status: SESSION_STATUS.EXPIRING, announcement: "Your session will expire soon.", lastUpdatedAt: now() });
export const startRefresh = (state) => { if (!canRefresh(state)) return state; return appendHistory({ ...state, status: SESSION_STATUS.REFRESHING, refreshInFlight: true, isBusy: true, error: null, announcement: "Refreshing your session.", lastUpdatedAt: now() }, SESSION_EVENTS.REFRESH); };
export const completeRefresh = (state, response = {}) => { const session = normalizeSession({ ...state.session, ...response, token: response.token || response.accessToken || state.session?.token, refreshToken: response.refreshToken || state.session?.refreshToken, refreshedAt: now(), issuedAt: now() }); return appendHistory({ ...state, status: SESSION_STATUS.ACTIVE, session, refreshInFlight: false, isBusy: false, error: null, lastActivityAt: now(), lastUpdatedAt: now(), announcement: "Session refreshed." }, SESSION_EVENTS.REFRESH_SUCCESS); };
export const failRefresh = (state, error) => { const normalized = normalizeSessionError(error, SESSION_ERROR.REFRESH_FAILED); return appendHistory({ ...state, status: normalized.code === SESSION_ERROR.OFFLINE ? SESSION_STATUS.OFFLINE : SESSION_STATUS.FAILED, refreshInFlight: false, isBusy: false, error: normalized, announcement: normalized.message, lastUpdatedAt: now() }, SESSION_EVENTS.REFRESH_FAILURE, { message: normalized.message }); };
export const expireSession = (state) => appendHistory({ ...state, status: SESSION_STATUS.EXPIRED, session: state.session ? { ...state.session, token: "", refreshToken: "" } : null, isBusy: false, refreshInFlight: false, error: normalizeSessionError({ code: SESSION_ERROR.EXPIRED, retryable: false }), announcement: "Your session expired. Please sign in again.", lastUpdatedAt: now() }, SESSION_EVENTS.EXPIRE);
export const revokeSession = (state, message = "Your session was signed out.") => appendHistory({ ...state, status: SESSION_STATUS.REVOKED, session: null, isBusy: false, refreshInFlight: false, error: normalizeSessionError({ code: SESSION_ERROR.REVOKED, message, retryable: false }), announcement: message, lastUpdatedAt: now() }, SESSION_EVENTS.REVOKE);
export const markOffline = (state) => ({ ...state, isOnline: false, status: isSessionPresent(state) ? state.status : SESSION_STATUS.OFFLINE, announcement: "You are offline. Session refresh is paused.", lastUpdatedAt: now() });
export const markOnline = (state) => ({ ...state, isOnline: true, status: state.status === SESSION_STATUS.OFFLINE && isSessionPresent(state) ? SESSION_STATUS.ACTIVE : state.status, error: state.status === SESSION_STATUS.OFFLINE ? null : state.error, announcement: "Connection restored.", lastUpdatedAt: now() });
export const touchSession = (state) => ({ ...state, lastActivityAt: now(), lastUpdatedAt: now() });
export const resetSession = () => createSessionState();

export const sessionReducer = (state, action = {}) => {
  const current = state || createSessionState();
  switch (action.type) {
    case SESSION_EVENTS.SAVE: return activateSession(current, action.session, SESSION_EVENTS.SAVE);
    case SESSION_EVENTS.RESTORE: return activateSession({ ...current, restoreAttempted: true }, action.session, SESSION_EVENTS.RESTORE);
    case SESSION_EVENTS.REFRESH: return startRefresh(current);
    case SESSION_EVENTS.REFRESH_SUCCESS: return completeRefresh(current, action.response);
    case SESSION_EVENTS.REFRESH_FAILURE: return failRefresh(current, action.error);
    case SESSION_EVENTS.EXPIRE: return expireSession(current);
    case SESSION_EVENTS.REVOKE:
    case SESSION_EVENTS.LOGOUT: return revokeSession(current, action.message);
    case SESSION_EVENTS.OFFLINE: return markOffline(current);
    case SESSION_EVENTS.ONLINE: return markOnline(current);
    case SESSION_EVENTS.TAB_SYNC: return action.session ? activateSession(current, action.session, SESSION_EVENTS.TAB_SYNC) : revokeSession(current, "Session ended in another tab.");
    case SESSION_EVENTS.RESET: return resetSession();
    case "expiring": return markExpiring(current);
    case "touch": return touchSession(current);
    default: return current;
  }
};

export const createStorageAdapter = (provided) => {
  const memory = new Map();
  const storage = provided || (typeof window !== "undefined" ? window.localStorage : null);
  return {
    read(key) { try { return JSON.parse(storage ? storage.getItem(key) : memory.get(key)); } catch { return null; } },
    write(key, value) { try { const serialized = JSON.stringify(value); if (storage) storage.setItem(key, serialized); else memory.set(key, serialized); return true; } catch { return false; } },
    remove(key) { try { if (storage) storage.removeItem(key); else memory.delete(key); return true; } catch { return false; } },
  };
};

export const createSessionStorageKey = (scope = "ADMIN") => `bug-tracker:session:${limit(scope, 80, "ADMIN")}`;
export const createSessionStorageRecord = (state) => ({ version: SESSION_LIMITS.STORAGE_VERSION, savedAt: now(), session: normalizeSession(state.session) });
export const saveSession = (state, options = {}) => createStorageAdapter(options.storage).write(createSessionStorageKey(options.scope), createSessionStorageRecord(state));
export const loadSession = (options = {}) => { const stored = createStorageAdapter(options.storage).read(createSessionStorageKey(options.scope)); return stored?.session ? normalizeSession(stored.session) : null; };
export const removeSession = (options = {}) => createStorageAdapter(options.storage).remove(createSessionStorageKey(options.scope));
export const clearSessionStorage = (options = {}) => removeSession(options);
export const canPersistSession = (state) => Boolean(state.session?.remember && getToken(state));
export const persistIfAllowed = (state, options = {}) => canPersistSession(state) ? saveSession(state, options) : removeSession(options);

export const createSessionController = (options = {}) => {
  let state = createSessionState(options);
  let destroyed = false;
  let refreshTimer = null;
  const listeners = new Set();
  const emit = (action) => listeners.forEach((listener) => { try { listener({ action, state: clone(state), view: createSessionView(state) }); } catch { /* isolate subscribers */ } });
  const dispatch = (action) => { if (destroyed) return state; state = sessionReducer(state, action); if (action.type !== SESSION_EVENTS.TAB_SYNC) persistIfAllowed(state, options); emit(action); return state; };
  const subscribe = (listener) => { if (typeof listener !== "function") return () => {}; listeners.add(listener); return () => listeners.delete(listener); };
  const scheduleRefresh = () => { if (refreshTimer) clearTimeout(refreshTimer); const delay = Math.max(0, getExpiryMs(state) - SESSION_LIMITS.REFRESH_WINDOW_MS); if (delay) refreshTimer = setTimeout(() => dispatch({ type: "expiring" }), delay); };
  const getState = () => clone(state);
  const destroy = () => { if (refreshTimer) clearTimeout(refreshTimer); destroyed = true; listeners.clear(); };
  return { getState, dispatch, subscribe, scheduleRefresh, destroy };
};

export const restoreSessionController = (options = {}) => {
  const controller = createSessionController(options);
  const session = loadSession(options);
  if (session) controller.dispatch({ type: SESSION_EVENTS.RESTORE, session });
  controller.scheduleRefresh();
  return controller;
};

export const createRefreshExecution = (controller, request, options = {}) => async () => {
  const started = controller.dispatch({ type: SESSION_EVENTS.REFRESH });
  if (started.status !== SESSION_STATUS.REFRESHING || typeof request !== "function") return started;
  try { const response = await request({ refreshToken: getRefreshToken(controller.getState()) }, { signal: options.signal }); const next = response?.ok === false ? controller.dispatch({ type: SESSION_EVENTS.REFRESH_FAILURE, error: response }) : controller.dispatch({ type: SESSION_EVENTS.REFRESH_SUCCESS, response }); controller.scheduleRefresh(); return next; } catch (error) { return controller.dispatch({ type: SESSION_EVENTS.REFRESH_FAILURE, error }); }
};

export const createLogoutExecution = (controller, request, options = {}) => async () => {
  const session = controller.getState();
  try { if (typeof request === "function" && getToken(session)) await request({ token: getToken(session), sessionId: session.session?.id }, { signal: options.signal }); } finally { removeSession(options); return controller.dispatch({ type: SESSION_EVENTS.LOGOUT }); }
};

export const createSessionView = (state, at = now()) => ({ status: state.status, active: isSessionUsable(state, at), expiring: isSessionExpiring(state, at), expired: isSessionExpired(state, at), refreshing: state.refreshInFlight, authenticated: state.status === SESSION_STATUS.ACTIVE || state.status === SESSION_STATUS.EXPIRING, offline: !state.isOnline, role: getRole(state), user: getUser(state), expiryMs: getExpiryMs(state, at), announcement: state.error?.message || state.announcement });
export const createSessionNotice = (state, at = now()) => ({ visible: state.status !== SESSION_STATUS.ACTIVE || isSessionExpiring(state, at), tone: state.error ? "danger" : isSessionExpiring(state, at) ? "warning" : "success", role: state.error ? "alert" : "status", message: state.error?.message || state.announcement });
export const createSessionLiveProps = (state) => ({ role: "status", "aria-live": "polite", "aria-atomic": true, children: state.error?.message || state.announcement });
export const createRefreshButtonProps = (state, handler) => ({ type: "button", disabled: !canRefresh(state), "aria-busy": state.refreshInFlight, onClick: handler, children: state.refreshInFlight ? "Refreshing…" : "Refresh session" });
export const createLogoutButtonProps = (state, handler) => ({ type: "button", disabled: state.isBusy, onClick: handler, children: "Sign out" });

export const createSessionGuard = (state, options = {}, at = now()) => ({ allowed: isSessionUsable(state, at), authenticated: isSessionUsable(state, at), role: getRole(state), redirect: isSessionUsable(state, at) ? "" : options.loginPath || "/ADMIN/login", reason: isSessionExpired(state, at) ? "expired" : !isSessionPresent(state) ? "missing" : state.status === SESSION_STATUS.REVOKED ? "revoked" : "unavailable" });
export const canAccessRole = (state, role) => isSessionUsable(state) && (getRole(state) === role || getRole(state) === "admin");
export const createProtectedRouteProps = (state, options = {}) => { const guard = createSessionGuard(state, options); return { allowed: guard.allowed, redirect: guard.redirect, "aria-busy": state.isBusy, "data-authenticated": guard.authenticated, "data-role": guard.role }; };
export const createSessionPayload = (state) => ({ token: getToken(state), sessionId: state.session?.id || "", userId: getUser(state)?.id || "", role: getRole(state) });
export const createSessionDiagnostics = (state) => ({ view: createSessionView(state), notice: createSessionNotice(state), guard: createSessionGuard(state), history: state.history.slice(-10), storage: { persistable: canPersistSession(state), key: createSessionStorageKey() } });
export const serializeSessionDiagnostics = (state) => JSON.stringify({ version: SESSION_LIMITS.STORAGE_VERSION, createdAt: now(), diagnostics: createSessionDiagnostics(state) });

export const attachSessionLifecycle = (controller, options = {}) => {
  if (!browser()) return () => {};
  const onOnline = () => controller.dispatch({ type: SESSION_EVENTS.ONLINE });
  const onOffline = () => controller.dispatch({ type: SESSION_EVENTS.OFFLINE });
  const onStorage = (event) => { if (event.key !== createSessionStorageKey(options.scope)) return; const session = loadSession(options); controller.dispatch({ type: SESSION_EVENTS.TAB_SYNC, session }); };
  const onActivity = () => controller.dispatch({ type: "touch" });
  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);
  window.addEventListener("storage", onStorage);
  window.addEventListener("focus", onActivity);
  return () => { window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline); window.removeEventListener("storage", onStorage); window.removeEventListener("focus", onActivity); };
};

export const createManagedSessionController = (options = {}) => { const controller = restoreSessionController(options); const detach = attachSessionLifecycle(controller, options); const destroy = controller.destroy; controller.destroy = () => { detach(); destroy(); }; return controller; };
export const sessionVersion = "31.0.0";
export const sessionMetadata = Object.freeze({ patch: 31, version: sessionVersion, storageVersion: SESSION_LIMITS.STORAGE_VERSION, tokenPersistence: true, refreshCoordination: true, crossTabSync: true, otpPersistence: false });
export const getSessionMetadata = () => ({ ...sessionMetadata });

const sessionRecoveryState = { SESSION_STATUS, SESSION_EVENTS, SESSION_LIMITS, SESSION_ERROR, normalizeSession, createSessionState, getToken, getRefreshToken, getUser, getRole, isSessionPresent, isSessionExpired, isSessionExpiring, isSessionUsable, needsRefresh, canRefresh, activateSession, startRefresh, completeRefresh, failRefresh, expireSession, revokeSession, markOffline, markOnline, sessionReducer, createStorageAdapter, createSessionStorageKey, saveSession, loadSession, removeSession, createSessionController, restoreSessionController, createRefreshExecution, createLogoutExecution, createSessionView, createSessionNotice, createSessionGuard, createProtectedRouteProps, createSessionDiagnostics, attachSessionLifecycle, createManagedSessionController };

export default sessionRecoveryState;
