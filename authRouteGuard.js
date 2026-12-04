"use client";

export const ROUTE_ACCESS = Object.freeze({
  PUBLIC: "public",
  AUTHENTICATED: "authenticated",
  ROLE: "role",
  GUEST_ONLY: "guest-only",
});

export const GUARD_STATUS = Object.freeze({
  UNKNOWN: "unknown",
  CHECKING: "checking",
  ALLOWED: "allowed",
  REDIRECT: "redirect",
  DENIED: "denied",
  ERROR: "error",
});

export const GUARD_EVENTS = Object.freeze({
  CHECK: "check",
  ALLOW: "allow",
  REDIRECT: "redirect",
  DENY: "deny",
  ERROR: "error",
  RESET: "reset",
  NAVIGATE: "navigate",
});

export const GUARD_LIMITS = Object.freeze({
  MAX_RETURN_URL: 1000,
  MAX_HISTORY: 50,
  MAX_REDIRECTS: 4,
  LOOP_WINDOW_MS: 10000,
  CHECK_TIMEOUT_MS: 10000,
});

const plain = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value, fallback = "") => value === null || value === undefined ? fallback : String(value);
const number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const integer = (value, fallback = 0) => Math.floor(number(value, fallback));
const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
const now = () => Date.now();
const id = (prefix = "guard") => `${prefix}-${now()}-${Math.random().toString(36).slice(2, 9)}`;
const limit = (value, maximum, fallback = "") => text(value, fallback).slice(0, maximum);
const clone = (value) => { try { return structuredClone(value); } catch { try { return JSON.parse(JSON.stringify(value)); } catch { return value; } } };

export const normalizePath = (path, fallback = "/") => {
  const source = limit(path, GUARD_LIMITS.MAX_RETURN_URL, fallback).trim();
  if (!source.startsWith("/")) return fallback;
  if (source.startsWith("//") || source.includes("\\") || source.includes("javascript:")) return fallback;
  return source;
};

export const normalizeRole = (role) => text(role).trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
export const normalizeRoles = (roles) => (Array.isArray(roles) ? roles : [roles]).map(normalizeRole).filter(Boolean);
export const normalizeUser = (user) => plain(user) ? { id: limit(user.id || user._id, 180), email: limit(user.email, 254).toLowerCase(), role: normalizeRole(user.role || "tester"), name: limit(user.name || user.displayName, 160) } : null;
export const hasToken = (session) => Boolean(text(session?.token || session?.accessToken).trim());
export const isAuthenticated = (session) => Boolean(session && hasToken(session) && session.status !== "revoked" && session.status !== "expired");
export const getSessionUser = (session) => normalizeUser(session?.user || session);
export const getSessionRole = (session) => normalizeRole(session?.role || getSessionUser(session)?.role || "");
export const hasRequiredRole = (session, roles) => normalizeRoles(roles).includes(getSessionRole(session));
export const isGuest = (session) => !isAuthenticated(session);

export const createRouteRule = (path, options = {}) => ({ path: normalizePath(path), access: options.access || ROUTE_ACCESS.AUTHENTICATED, roles: normalizeRoles(options.roles), redirect: normalizePath(options.redirect, "/tester/login"), guestRedirect: normalizePath(options.guestRedirect, "/tester/dashboard"), preserveReturn: options.preserveReturn !== false, exact: options.exact !== false, label: limit(options.label, 160, path) });
export const routeMatches = (pathname, rule) => { const path = normalizePath(pathname); const rulePath = normalizePath(rule.path); return rule.exact ? path === rulePath : path === rulePath || path.startsWith(`${rulePath}/`); };
export const getRouteRule = (pathname, rules = []) => rules.find((rule) => routeMatches(pathname, rule)) || null;
export const createDefaultRouteRules = (options = {}) => [
  createRouteRule(options.loginPath || "/tester/login", { access: ROUTE_ACCESS.GUEST_ONLY, guestRedirect: "/tester/dashboard", label: "Tester login" }),
  createRouteRule(options.dashboardPath || "/tester/dashboard", { access: ROUTE_ACCESS.AUTHENTICATED, label: "Tester dashboard" }),
  createRouteRule(options.reportPath || "/tester/url-bug-report", { access: ROUTE_ACCESS.AUTHENTICATED, label: "URL bug report" }),
  createRouteRule(options.adminPath || "/admin", { access: ROUTE_ACCESS.ROLE, roles: ["admin"], redirect: "/admin/login", label: "Admin area" }),
  createRouteRule(options.developerPath || "/developer", { access: ROUTE_ACCESS.ROLE, roles: ["developer", "admin"], redirect: "/developer/login", label: "Developer area" }),
];

export const createReturnUrl = (pathname, search = "", hash = "") => { const path = normalizePath(pathname); const query = text(search).startsWith("?") ? text(search) : search ? `?${search}` : ""; const fragment = text(hash).startsWith("#") ? text(hash) : hash ? `#${hash}` : ""; return normalizePath(`${path}${query}${fragment}`, "/"); };
export const encodeReturnUrl = (url) => encodeURIComponent(normalizePath(url));
export const decodeReturnUrl = (value, fallback = "/tester/dashboard") => { try { return normalizePath(decodeURIComponent(text(value)), fallback); } catch { return fallback; } };
export const addReturnUrl = (loginPath, returnUrl) => { const path = normalizePath(loginPath, "/tester/login"); const target = normalizePath(returnUrl); return `${path}?returnTo=${encodeReturnUrl(target)}`; };
export const readReturnUrl = (searchParams, fallback = "/tester/dashboard") => { if (!searchParams) return fallback; const value = typeof searchParams.get === "function" ? searchParams.get("returnTo") : searchParams.returnTo; return decodeReturnUrl(value, fallback); };
export const stripReturnUrl = (url) => normalizePath(url).replace(/[?&]returnTo=[^&]*/g, "").replace(/[?&]$/, "");

export const createGuardState = (options = {}) => ({
  id: limit(options.id, 160, id()),
  status: GUARD_STATUS.UNKNOWN,
  pathname: normalizePath(options.pathname),
  rule: options.rule || null,
  session: options.session || null,
  user: getSessionUser(options.session),
  role: getSessionRole(options.session),
  returnUrl: normalizePath(options.returnUrl, "/tester/dashboard"),
  redirectTo: "",
  reason: "",
  pending: false,
  error: null,
  redirectCount: integer(options.redirectCount, 0),
  lastRedirectAt: 0,
  announcement: "Checking access.",
  history: [],
  updatedAt: now(),
});

export const createGuardHistoryItem = (event, state, details = {}) => ({ id: id("guard-event"), event, pathname: state.pathname, status: state.status, target: state.redirectTo, reason: limit(details.reason, 160), at: now() });
export const appendGuardHistory = (state, event, details = {}) => ({ ...state, history: [...state.history, createGuardHistoryItem(event, state, details)].slice(-GUARD_LIMITS.MAX_HISTORY) });
export const isRedirectLoop = (state, at = now()) => state.redirectCount >= GUARD_LIMITS.MAX_REDIRECTS && at - state.lastRedirectAt <= GUARD_LIMITS.LOOP_WINDOW_MS;
export const canRedirect = (state, at = now()) => !isRedirectLoop(state, at);

export const evaluateAccess = (state, options = {}) => {
  const rule = state.rule || createRouteRule(state.pathname, options);
  const authenticated = isAuthenticated(state.session);
  const roleAllowed = !rule.roles.length || hasRequiredRole(state.session, rule.roles);
  if (rule.access === ROUTE_ACCESS.PUBLIC) return { allowed: true, status: GUARD_STATUS.ALLOWED, redirectTo: "", reason: "public" };
  if (rule.access === ROUTE_ACCESS.GUEST_ONLY) return authenticated ? { allowed: false, status: GUARD_STATUS.REDIRECT, redirectTo: rule.guestRedirect, reason: "already-authenticated" } : { allowed: true, status: GUARD_STATUS.ALLOWED, redirectTo: "", reason: "guest" };
  if (!authenticated) return { allowed: false, status: GUARD_STATUS.REDIRECT, redirectTo: rule.preserveReturn ? addReturnUrl(rule.redirect, state.returnUrl || state.pathname) : rule.redirect, reason: "authentication-required" };
  if (rule.access === ROUTE_ACCESS.ROLE && !roleAllowed) return { allowed: false, status: GUARD_STATUS.DENIED, redirectTo: rule.redirect, reason: "role-required" };
  return { allowed: true, status: GUARD_STATUS.ALLOWED, redirectTo: "", reason: "authorized" };
};

export const beginGuardCheck = (state) => appendGuardHistory({ ...state, status: GUARD_STATUS.CHECKING, pending: true, error: null, announcement: "Checking access.", updatedAt: now() }, GUARD_EVENTS.CHECK);
export const completeGuardCheck = (state, result) => { const next = { ...state, status: result.status, pending: false, redirectTo: result.redirectTo || "", reason: result.reason || "", announcement: result.allowed ? "Access granted." : result.status === GUARD_STATUS.DENIED ? "You do not have access to this page." : "Redirecting to continue.", updatedAt: now() }; if (result.status === GUARD_STATUS.REDIRECT) { next.redirectCount += 1; next.lastRedirectAt = now(); } return appendGuardHistory(next, result.status === GUARD_STATUS.ALLOWED ? GUARD_EVENTS.ALLOW : result.status === GUARD_STATUS.DENIED ? GUARD_EVENTS.DENY : GUARD_EVENTS.REDIRECT, { reason: result.reason }); };
export const failGuardCheck = (state, error) => appendGuardHistory({ ...state, status: GUARD_STATUS.ERROR, pending: false, error: { code: text(error?.code, "guard-error"), message: limit(error?.message, 500, "Could not check access.") }, announcement: "Access check failed.", updatedAt: now() }, GUARD_EVENTS.ERROR);
export const resetGuard = (state, options = {}) => createGuardState({ ...options, pathname: options.pathname || state.pathname, session: options.session || state.session, returnUrl: options.returnUrl || state.returnUrl });

export const guardReducer = (state, action = {}) => {
  const current = state || createGuardState();
  switch (action.type) {
    case GUARD_EVENTS.CHECK: return beginGuardCheck(current);
    case GUARD_EVENTS.ALLOW:
    case GUARD_EVENTS.REDIRECT:
    case GUARD_EVENTS.DENY: return completeGuardCheck(current, action.result || action);
    case GUARD_EVENTS.ERROR: return failGuardCheck(current, action.error);
    case GUARD_EVENTS.NAVIGATE: return { ...current, pathname: normalizePath(action.pathname), returnUrl: normalizePath(action.returnUrl || action.pathname), updatedAt: now() };
    case GUARD_EVENTS.RESET: return resetGuard(current, action);
    default: return current;
  }
};

export const createGuardController = (options = {}) => {
  let state = createGuardState(options);
  let destroyed = false;
  const listeners = new Set();
  const dispatch = (action) => { if (destroyed) return state; state = guardReducer(state, action); listeners.forEach((listener) => { try { listener({ action, state: clone(state), view: createGuardView(state) }); } catch { /* isolate subscribers */ } }); return state; };
  const check = (session = state.session, rules = options.rules || createDefaultRouteRules(options)) => { state = { ...state, session, rule: getRouteRule(state.pathname, rules) || state.rule, user: getSessionUser(session), role: getSessionRole(session) }; dispatch({ type: GUARD_EVENTS.CHECK }); try { return dispatch({ type: GUARD_EVENTS.ALLOW, result: evaluateAccess(state, { rules }) }); } catch (error) { return dispatch({ type: GUARD_EVENTS.ERROR, error }); } };
  const navigate = (pathname, session = state.session) => { dispatch({ type: GUARD_EVENTS.NAVIGATE, pathname }); return check(session, options.rules || createDefaultRouteRules(options)); };
  const subscribe = (listener) => { if (typeof listener !== "function") return () => {}; listeners.add(listener); return () => listeners.delete(listener); };
  const getState = () => clone(state);
  const destroy = () => { destroyed = true; listeners.clear(); };
  return { getState, dispatch, check, navigate, subscribe, destroy };
};

export const createGuardView = (state) => ({ status: state.status, pending: state.pending, allowed: state.status === GUARD_STATUS.ALLOWED, redirecting: state.status === GUARD_STATUS.REDIRECT, denied: state.status === GUARD_STATUS.DENIED, errored: state.status === GUARD_STATUS.ERROR, redirectTo: state.redirectTo, reason: state.reason, message: state.error?.message || state.announcement, role: state.role });
export const createGuardNotice = (state) => ({ visible: state.pending || state.status !== GUARD_STATUS.ALLOWED, role: state.error ? "alert" : "status", tone: state.error || state.status === GUARD_STATUS.DENIED ? "danger" : state.status === GUARD_STATUS.REDIRECT ? "warning" : "info", message: state.error?.message || state.announcement });
export const createGuardLiveProps = (state) => ({ role: "status", "aria-live": "polite", "aria-atomic": true, children: state.error?.message || state.announcement });
export const createLoadingProps = (state) => ({ role: "status", "aria-busy": state.pending, hidden: !state.pending, children: "Checking access…" });
export const createDeniedProps = (state) => ({ role: "alert", hidden: state.status !== GUARD_STATUS.DENIED, children: state.announcement });
export const createRedirectProps = (state) => ({ role: "status", hidden: state.status !== GUARD_STATUS.REDIRECT, "data-target": state.redirectTo, children: `Redirecting to ${state.redirectTo}` });

export const createGuardRedirect = (state, options = {}) => ({ shouldRedirect: state.status === GUARD_STATUS.REDIRECT && Boolean(state.redirectTo) && canRedirect(state), target: normalizePath(state.redirectTo, options.fallback || "/tester/login"), replace: options.replace !== false, reason: state.reason, count: state.redirectCount });
export const createDeniedRedirect = (state, options = {}) => ({ shouldRedirect: state.status === GUARD_STATUS.DENIED && Boolean(options.deniedPath), target: normalizePath(options.deniedPath, "/403"), replace: true });
export const createLoginRedirect = (state, options = {}) => ({ shouldRedirect: state.status === GUARD_STATUS.REDIRECT && state.reason === "authentication-required", target: normalizePath(state.redirectTo, options.loginPath || "/tester/login"), returnUrl: state.returnUrl });
export const createGuestRedirect = (state, options = {}) => ({ shouldRedirect: state.status === GUARD_STATUS.REDIRECT && state.reason === "already-authenticated", target: normalizePath(state.redirectTo, options.dashboardPath || "/tester/dashboard"), replace: true });
export const createRouteGuardProps = (state, options = {}) => ({ "data-guard-status": state.status, "data-guard-allowed": state.status === GUARD_STATUS.ALLOWED, "data-guard-pending": state.pending, "aria-busy": state.pending, hidden: state.status === GUARD_STATUS.REDIRECT || state.status === GUARD_STATUS.DENIED || state.status === GUARD_STATUS.ERROR, redirect: createGuardRedirect(state, options) });

export const createRouteManifest = (options = {}) => ({ public: ["/", "/about", "/tester/login"], authenticated: ["/tester/dashboard", "/tester/url-bug-report"], developer: ["/developer", "/developer/assigned"], admin: ["/admin", "/admin/assigned"], rules: createDefaultRouteRules(options) });
export const isPublicRoute = (pathname, manifest = createRouteManifest()) => manifest.public.some((path) => routeMatches(pathname, createRouteRule(path, { access: ROUTE_ACCESS.PUBLIC })));
export const isAuthenticatedRoute = (pathname, manifest = createRouteManifest()) => manifest.authenticated.some((path) => routeMatches(pathname, createRouteRule(path)));
export const isAdminRoute = (pathname) => routeMatches(pathname, createRouteRule("/admin", { access: ROUTE_ACCESS.ROLE }));
export const isDeveloperRoute = (pathname) => routeMatches(pathname, createRouteRule("/developer", { access: ROUTE_ACCESS.ROLE }));
export const getRouteCategory = (pathname, manifest = createRouteManifest()) => isPublicRoute(pathname, manifest) ? ROUTE_ACCESS.PUBLIC : isAdminRoute(pathname) ? "admin" : isDeveloperRoute(pathname) ? "developer" : isAuthenticatedRoute(pathname, manifest) ? ROUTE_ACCESS.AUTHENTICATED : "unknown";
export const createNavigationDecision = (pathname, session, options = {}) => { const rules = options.rules || createDefaultRouteRules(options); const rule = getRouteRule(pathname, rules); const state = createGuardState({ pathname, session, rule, returnUrl: pathname }); return { ...evaluateAccess(state, options), category: getRouteCategory(pathname, createRouteManifest(options)), rule }; };

export const createSafeNavigationUrl = (pathname, session, options = {}) => { const decision = createNavigationDecision(pathname, session, options); return decision.allowed ? normalizePath(pathname) : normalizePath(decision.redirectTo, options.fallback || "/tester/login"); };
export const shouldReplaceNavigation = (decision) => decision.status === GUARD_STATUS.REDIRECT || decision.status === GUARD_STATUS.DENIED;
export const shouldBlockRender = (state) => state.pending || state.status === GUARD_STATUS.REDIRECT || state.status === GUARD_STATUS.DENIED || state.status === GUARD_STATUS.ERROR;
export const shouldRenderProtectedContent = (state) => state.status === GUARD_STATUS.ALLOWED;
export const getGuardFocusTarget = (state) => state.status === GUARD_STATUS.DENIED ? "guard-denied" : state.status === GUARD_STATUS.ERROR ? "guard-error" : state.status === GUARD_STATUS.REDIRECT ? "guard-redirect" : "guard-content";
export const createGuardFocusProps = (state) => ({ id: getGuardFocusTarget(state), tabIndex: -1, "aria-live": "polite" });

export const createAuthBoundaryModel = (state, options = {}) => ({ guard: createGuardView(state), loading: createLoadingProps(state), denied: createDeniedProps(state), redirect: createRedirectProps(state), live: createGuardLiveProps(state), route: createRouteGuardProps(state, options), renderContent: shouldRenderProtectedContent(state), blockContent: shouldBlockRender(state) });
export const createAuthBoundaryNotice = (state) => state.pending ? "Checking your session." : state.status === GUARD_STATUS.DENIED ? "You do not have access to this page." : state.status === GUARD_STATUS.REDIRECT ? "Redirecting to sign in." : state.error?.message || "";
export const createGuardDiagnostics = (state) => ({ state: clone(state), view: createGuardView(state), notice: createGuardNotice(state), redirect: createGuardRedirect(state), history: state.history.slice(-10), category: getRouteCategory(state.pathname) });
export const serializeGuardState = (state) => JSON.stringify({ version: 1, savedAt: now(), state: { ...state, session: null, history: state.history.slice(-10) } });
export const restoreGuardState = (serialized, options = {}) => { try { const parsed = typeof serialized === "string" ? JSON.parse(serialized) : serialized; return createGuardState({ ...options, pathname: parsed?.state?.pathname, returnUrl: parsed?.state?.returnUrl }); } catch { return createGuardState(options); } };
export const guardVersion = "32.0.0";
export const guardMetadata = Object.freeze({ patch: 32, version: guardVersion, preventsOpenRedirects: true, preservesReturnUrl: true, supportsRoles: true, detectsLoops: true });

const authRouteGuard = { ROUTE_ACCESS, GUARD_STATUS, GUARD_EVENTS, GUARD_LIMITS, normalizePath, normalizeRole, normalizeRoles, isAuthenticated, getSessionUser, getSessionRole, hasRequiredRole, createRouteRule, routeMatches, createDefaultRouteRules, createReturnUrl, encodeReturnUrl, decodeReturnUrl, addReturnUrl, readReturnUrl, createGuardState, evaluateAccess, beginGuardCheck, completeGuardCheck, failGuardCheck, guardReducer, createGuardController, createGuardView, createGuardNotice, createGuardLiveProps, createGuardRedirect, createRouteManifest, createNavigationDecision, createSafeNavigationUrl, createAuthBoundaryModel, createGuardDiagnostics, serializeGuardState, restoreGuardState };

export default authRouteGuard;
