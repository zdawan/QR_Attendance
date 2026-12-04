"use client";

export const USER_ROLE = Object.freeze({
  ADMIN: "ADMIN",
  DEVELOPER: "developer",
  ADMIN: "admin",
  OWNER: "owner",
  GUEST: "guest",
});

export const PERMISSION = Object.freeze({
  READ_PROFILE: "read:profile",
  UPDATE_PROFILE: "update:profile",
  READ_BUG: "read:bug",
  CREATE_BUG: "create:bug",
  UPDATE_BUG: "update:bug",
  ASSIGN_BUG: "assign:bug",
  DELETE_BUG: "delete:bug",
  READ_ANALYTICS: "read:analytics",
  MANAGE_USERS: "manage:users",
  MANAGE_ROLES: "manage:roles",
  READ_AUDIT: "read:audit",
  EXPORT_DATA: "export:data",
  RUN_AI_ANALYSIS: "run:ai-analysis",
  MANAGE_SYSTEM: "manage:system",
});

export const ACCESS_STATUS = Object.freeze({
  UNKNOWN: "unknown",
  ALLOWED: "allowed",
  DENIED: "denied",
  GUEST: "guest",
  EXPIRED: "expired",
  SWITCHING: "switching",
  ERROR: "error",
});

export const ACCESS_EVENTS = Object.freeze({
  CHECK: "check",
  ALLOW: "allow",
  DENY: "deny",
  SWITCH: "switch",
  ERROR: "error",
  RESET: "reset",
});

const plain = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value, fallback = "") => value === null || value === undefined ? fallback : String(value);
const now = () => Date.now();
const id = (prefix = "access") => `${prefix}-${now()}-${Math.random().toString(36).slice(2, 9)}`;
const limit = (value, maximum, fallback = "") => text(value, fallback).slice(0, maximum);
const clone = (value) => { try { return structuredClone(value); } catch { try { return JSON.parse(JSON.stringify(value)); } catch { return value; } } };

export const normalizeRole = (role) => text(role, USER_ROLE.GUEST).trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
export const normalizeRoles = (roles) => (Array.isArray(roles) ? roles : [roles]).map(normalizeRole).filter(Boolean);
export const normalizePermission = (permission) => text(permission).trim().toLowerCase();
export const normalizePermissions = (permissions) => (Array.isArray(permissions) ? permissions : [permissions]).map(normalizePermission).filter(Boolean);
export const normalizeUser = (user) => plain(user) ? { id: limit(user.id || user._id, 180), email: limit(user.email, 254).toLowerCase(), name: limit(user.name || user.displayName, 160), role: normalizeRole(user.role), permissions: normalizePermissions(user.permissions), active: user.active !== false } : null;

export const ROLE_PERMISSIONS = Object.freeze({
  [USER_ROLE.GUEST]: [],
  [USER_ROLE.ADMIN]: [PERMISSION.READ_PROFILE, PERMISSION.UPDATE_PROFILE, PERMISSION.READ_BUG, PERMISSION.CREATE_BUG, PERMISSION.UPDATE_BUG, PERMISSION.READ_ANALYTICS, PERMISSION.EXPORT_DATA],
  [USER_ROLE.DEVELOPER]: [PERMISSION.READ_PROFILE, PERMISSION.UPDATE_PROFILE, PERMISSION.READ_BUG, PERMISSION.UPDATE_BUG, PERMISSION.ASSIGN_BUG, PERMISSION.READ_ANALYTICS, PERMISSION.RUN_AI_ANALYSIS, PERMISSION.EXPORT_DATA],
  [USER_ROLE.ADMIN]: Object.values(PERMISSION).filter((permission) => permission !== PERMISSION.MANAGE_SYSTEM),
  [USER_ROLE.OWNER]: Object.values(PERMISSION),
});

export const ROLE_HIERARCHY = Object.freeze({ [USER_ROLE.GUEST]: 0, [USER_ROLE.ADMIN]: 10, [USER_ROLE.DEVELOPER]: 20, [USER_ROLE.ADMIN]: 30, [USER_ROLE.OWNER]: 40 });
export const ROLE_LABELS = Object.freeze({ [USER_ROLE.GUEST]: "Guest", [USER_ROLE.ADMIN]: "ADMIN", [USER_ROLE.DEVELOPER]: "Developer", [USER_ROLE.ADMIN]: "Administrator", [USER_ROLE.OWNER]: "Owner" });
export const PERMISSION_LABELS = Object.freeze({ [PERMISSION.READ_PROFILE]: "View profile", [PERMISSION.UPDATE_PROFILE]: "Update profile", [PERMISSION.READ_BUG]: "View bug reports", [PERMISSION.CREATE_BUG]: "Create bug reports", [PERMISSION.UPDATE_BUG]: "Update bug reports", [PERMISSION.ASSIGN_BUG]: "Assign bug reports", [PERMISSION.DELETE_BUG]: "Delete bug reports", [PERMISSION.READ_ANALYTICS]: "View analytics", [PERMISSION.MANAGE_USERS]: "Manage users", [PERMISSION.MANAGE_ROLES]: "Manage roles", [PERMISSION.READ_AUDIT]: "View audit logs", [PERMISSION.EXPORT_DATA]: "Export data", [PERMISSION.RUN_AI_ANALYSIS]: "Run AI analysis", [PERMISSION.MANAGE_SYSTEM]: "Manage system" });

export const getRoleLabel = (role) => ROLE_LABELS[normalizeRole(role)] || "Unknown role";
export const getPermissionLabel = (permission) => PERMISSION_LABELS[normalizePermission(permission)] || "Unknown permission";
export const getRoleLevel = (role) => ROLE_HIERARCHY[normalizeRole(role)] || 0;
export const isRoleAtLeast = (role, required) => getRoleLevel(role) >= getRoleLevel(required);
export const isKnownRole = (role) => Object.prototype.hasOwnProperty.call(ROLE_HIERARCHY, normalizeRole(role));
export const isKnownPermission = (permission) => Object.values(PERMISSION).includes(normalizePermission(permission));
export const getRolePermissions = (role) => ROLE_PERMISSIONS[normalizeRole(role)] || [];
export const getEffectivePermissions = (user) => [...new Set([...getRolePermissions(user?.role), ...normalizePermissions(user?.permissions)])];
export const hasPermission = (user, permission) => getEffectivePermissions(user).includes(normalizePermission(permission));
export const hasAnyPermission = (user, permissions) => normalizePermissions(permissions).some((permission) => hasPermission(user, permission));
export const hasAllPermissions = (user, permissions) => normalizePermissions(permissions).every((permission) => hasPermission(user, permission));
export const hasRole = (user, role) => normalizeRole(user?.role) === normalizeRole(role);
export const hasAnyRole = (user, roles) => normalizeRoles(roles).includes(normalizeRole(user?.role));

export const createPolicy = (options = {}) => ({
  id: limit(options.id, 160, id("policy")),
  name: limit(options.name, 120, "route-policy"),
  roles: normalizeRoles(options.roles),
  permissions: normalizePermissions(options.permissions),
  requireAll: options.requireAll !== false,
  minimumRole: normalizeRole(options.minimumRole),
  allowInactive: Boolean(options.allowInactive),
  fallback: options.fallback || "deny",
});

export const createRoutePolicy = (path, options = {}) => ({ ...createPolicy(options), path: limit(path, 500, "/"), label: limit(options.label, 160, path), redirect: limit(options.redirect, 500, "/ADMIN/login"), deniedPath: limit(options.deniedPath, 500, "/403") });
export const createDefaultPolicies = () => [
  createRoutePolicy("/ADMIN", { roles: [USER_ROLE.ADMIN, USER_ROLE.DEVELOPER, USER_ROLE.ADMIN, USER_ROLE.OWNER], permissions: [PERMISSION.READ_PROFILE], label: "ADMIN portal" }),
  createRoutePolicy("/ADMIN/url-bug-report", { roles: [USER_ROLE.ADMIN, USER_ROLE.ADMIN, USER_ROLE.OWNER], permissions: [PERMISSION.CREATE_BUG], label: "URL bug report" }),
  createRoutePolicy("/developer", { roles: [USER_ROLE.DEVELOPER, USER_ROLE.ADMIN, USER_ROLE.OWNER], permissions: [PERMISSION.READ_BUG], label: "Developer portal" }),
  createRoutePolicy("/admin", { roles: [USER_ROLE.ADMIN, USER_ROLE.OWNER], permissions: [PERMISSION.MANAGE_USERS], label: "Administration" }),
];

export const createAccessState = (options = {}) => ({
  id: limit(options.id, 160, id("access-state")),
  status: ACCESS_STATUS.UNKNOWN,
  user: normalizeUser(options.user),
  requestedRole: normalizeRole(options.requestedRole),
  requestedPermission: normalizePermission(options.requestedPermission),
  policy: options.policy || null,
  reason: "",
  error: null,
  pending: false,
  activeRole: normalizeRole(options.user?.role),
  lastCheckedAt: 0,
  updatedAt: now(),
  announcement: "Checking permissions.",
  history: [],
});

export const createAccessHistory = (event, state, details = {}) => ({ id: id("access-event"), event, status: state.status, role: state.activeRole, permission: state.requestedPermission, reason: limit(details.reason, 180), at: now() });
export const appendAccessHistory = (state, event, details = {}) => ({ ...state, history: [...state.history, createAccessHistory(event, state, details)].slice(-50) });
export const beginAccessCheck = (state) => appendAccessHistory({ ...state, status: ACCESS_STATUS.UNKNOWN, pending: true, error: null, announcement: "Checking permissions.", updatedAt: now() }, ACCESS_EVENTS.CHECK);

export const evaluatePolicy = (userInput, policyInput) => {
  const user = normalizeUser(userInput);
  const policy = createPolicy(policyInput);
  if (!user || !user.active) return { allowed: false, status: ACCESS_STATUS.GUEST, reason: "missing-user", policy, user };
  if (policy.minimumRole && !isRoleAtLeast(user.role, policy.minimumRole)) return { allowed: false, status: ACCESS_STATUS.DENIED, reason: "minimum-role", policy, user };
  if (policy.roles.length && !policy.roles.includes(user.role)) return { allowed: false, status: ACCESS_STATUS.DENIED, reason: "role-not-allowed", policy, user };
  const permissionsAllowed = policy.requireAll ? hasAllPermissions(user, policy.permissions) : hasAnyPermission(user, policy.permissions);
  if (policy.permissions.length && !permissionsAllowed) return { allowed: false, status: ACCESS_STATUS.DENIED, reason: "permission-missing", policy, user };
  return { allowed: true, status: ACCESS_STATUS.ALLOWED, reason: "authorized", policy, user };
};

export const completeAccessCheck = (state, result) => { const next = { ...state, status: result.allowed ? ACCESS_STATUS.ALLOWED : result.status || ACCESS_STATUS.DENIED, pending: false, policy: result.policy, user: result.user, activeRole: normalizeRole(result.user?.role), reason: result.reason, announcement: result.allowed ? "Access granted." : result.status === ACCESS_STATUS.GUEST ? "Please sign in to continue." : "You do not have permission to view this area.", lastCheckedAt: now(), updatedAt: now() }; return appendAccessHistory(next, result.allowed ? ACCESS_EVENTS.ALLOW : result.status === ACCESS_STATUS.GUEST ? ACCESS_EVENTS.DENY : ACCESS_EVENTS.DENY, { reason: result.reason }); };
export const failAccessCheck = (state, error) => appendAccessHistory({ ...state, status: ACCESS_STATUS.ERROR, pending: false, error: { code: text(error?.code, "access-error"), message: limit(error?.message, 500, "Permission check failed.") }, announcement: "Permission check failed.", updatedAt: now() }, ACCESS_EVENTS.ERROR);
export const switchRole = (state, role) => appendAccessHistory({ ...state, status: ACCESS_STATUS.SWITCHING, requestedRole: normalizeRole(role), pending: true, announcement: `Switching to ${getRoleLabel(role)} view.`, updatedAt: now() }, ACCESS_EVENTS.SWITCH);
export const resetAccess = (state, options = {}) => createAccessState({ ...options, user: options.user || state.user });

export const accessReducer = (state, action = {}) => {
  const current = state || createAccessState();
  switch (action.type) {
    case ACCESS_EVENTS.CHECK: return beginAccessCheck(current);
    case ACCESS_EVENTS.ALLOW:
    case ACCESS_EVENTS.DENY: return completeAccessCheck(current, action.result || action);
    case ACCESS_EVENTS.ERROR: return failAccessCheck(current, action.error);
    case ACCESS_EVENTS.SWITCH: return switchRole(current, action.role);
    case ACCESS_EVENTS.RESET: return resetAccess(current, action);
    default: return current;
  }
};

export const createAccessController = (options = {}) => {
  let state = createAccessState(options);
  let destroyed = false;
  const listeners = new Set();
  const dispatch = (action) => { if (destroyed) return state; state = accessReducer(state, action); listeners.forEach((listener) => { try { listener({ action, state: clone(state), view: createAccessView(state) }); } catch { /* isolate listeners */ } }); return state; };
  const check = (user = state.user, policy = state.policy || createPolicy()) => { dispatch({ type: ACCESS_EVENTS.CHECK }); try { return dispatch({ type: ACCESS_EVENTS.ALLOW, result: evaluatePolicy(user, policy) }); } catch (error) { return dispatch({ type: ACCESS_EVENTS.ERROR, error }); } };
  const checkPermission = (user, permission) => check(user, createPolicy({ permissions: [permission] }));
  const checkRole = (user, role) => check(user, createPolicy({ roles: [role] }));
  const subscribe = (listener) => { if (typeof listener !== "function") return () => {}; listeners.add(listener); return () => listeners.delete(listener); };
  const getState = () => clone(state);
  const destroy = () => { destroyed = true; listeners.clear(); };
  return { getState, dispatch, check, checkPermission, checkRole, subscribe, destroy };
};

export const createAccessView = (state) => ({ status: state.status, allowed: state.status === ACCESS_STATUS.ALLOWED, denied: state.status === ACCESS_STATUS.DENIED, guest: state.status === ACCESS_STATUS.GUEST, pending: state.pending, switching: state.status === ACCESS_STATUS.SWITCHING, error: state.error, role: getRoleLabel(state.activeRole), reason: state.reason, message: state.error?.message || state.announcement });
export const createAccessNotice = (state) => ({ visible: state.pending || state.status !== ACCESS_STATUS.ALLOWED, role: state.error ? "alert" : "status", tone: state.error || state.status === ACCESS_STATUS.DENIED ? "danger" : state.status === ACCESS_STATUS.GUEST ? "warning" : "info", message: state.error?.message || state.announcement });
export const createAccessLiveProps = (state) => ({ role: "status", "aria-live": "polite", "aria-atomic": true, children: state.error?.message || state.announcement });
export const createAccessDeniedProps = (state) => ({ role: "alert", hidden: state.status !== ACCESS_STATUS.DENIED, children: "You do not have permission to access this area." });
export const createAccessLoadingProps = (state) => ({ role: "status", "aria-busy": state.pending, hidden: !state.pending, children: "Checking permissions…" });
export const createRoleBadgeProps = (state) => ({ "data-role": state.activeRole, "aria-label": `Current role: ${getRoleLabel(state.activeRole)}`, children: getRoleLabel(state.activeRole) });
export const createPermissionBadgeProps = (user, permission) => ({ "data-permission": permission, "data-allowed": hasPermission(user, permission), children: getPermissionLabel(permission) });

export const createRoleGuard = (user, roles, options = {}) => { const normalized = normalizeUser(user); const allowed = Boolean(normalized && normalized.active && hasAnyRole(normalized, roles)); return { allowed, status: !normalized ? ACCESS_STATUS.GUEST : allowed ? ACCESS_STATUS.ALLOWED : ACCESS_STATUS.DENIED, roles: normalizeRoles(roles), redirect: allowed ? "" : limit(options.redirect, 500, "/ADMIN/login"), reason: !normalized ? "missing-user" : allowed ? "authorized" : "role-not-allowed" }; };
export const createPermissionGuard = (user, permissions, options = {}) => { const normalized = normalizeUser(user); const allowed = Boolean(normalized && normalized.active && (options.requireAll === false ? hasAnyPermission(normalized, permissions) : hasAllPermissions(normalized, permissions))); return { allowed, status: !normalized ? ACCESS_STATUS.GUEST : allowed ? ACCESS_STATUS.ALLOWED : ACCESS_STATUS.DENIED, permissions: normalizePermissions(permissions), redirect: allowed ? "" : limit(options.redirect, 500, "/403"), reason: !normalized ? "missing-user" : allowed ? "authorized" : "permission-missing" }; };
export const createMinimumRoleGuard = (user, role, options = {}) => { const normalized = normalizeUser(user); const allowed = Boolean(normalized && normalized.active && isRoleAtLeast(normalized.role, role)); return { allowed, status: !normalized ? ACCESS_STATUS.GUEST : allowed ? ACCESS_STATUS.ALLOWED : ACCESS_STATUS.DENIED, requiredRole: normalizeRole(role), actualRole: normalized?.role || USER_ROLE.GUEST, redirect: allowed ? "" : limit(options.redirect, 500, "/403") }; };

export const getNavigationItems = (user, items = []) => items.filter((item) => { const roleResult = item.roles ? hasAnyRole(user, item.roles) : true; const permissionResult = item.permissions ? item.requireAll === false ? hasAnyPermission(user, item.permissions) : hasAllPermissions(user, item.permissions) : true; return roleResult && permissionResult; }).map((item) => ({ ...item, href: limit(item.href, 500, "/"), label: limit(item.label, 160, "Navigation item") }));
export const createNavigationItem = (href, label, options = {}) => ({ href: limit(href, 500, "/"), label: limit(label, 160), roles: normalizeRoles(options.roles), permissions: normalizePermissions(options.permissions), requireAll: options.requireAll !== false, icon: limit(options.icon, 80), active: Boolean(options.active) });
export const createRoleNavigation = (user, options = {}) => getNavigationItems(user, [createNavigationItem("/ADMIN/dashboard", "ADMIN dashboard", { roles: [USER_ROLE.ADMIN, USER_ROLE.DEVELOPER, USER_ROLE.ADMIN, USER_ROLE.OWNER] }), createNavigationItem("/ADMIN/url-bug-report", "Report a bug", { permissions: [PERMISSION.CREATE_BUG] }), createNavigationItem("/developer", "Developer portal", { roles: [USER_ROLE.DEVELOPER, USER_ROLE.ADMIN, USER_ROLE.OWNER] }), createNavigationItem("/admin", "Administration", { roles: [USER_ROLE.ADMIN, USER_ROLE.OWNER] }), ...(options.items || [])]);

export const createRoleMatrix = () => Object.entries(ROLE_PERMISSIONS).map(([role, permissions]) => ({ role, label: getRoleLabel(role), level: getRoleLevel(role), permissions: permissions.map((permission) => ({ id: permission, label: getPermissionLabel(permission) })) }));
export const createUserAccessSummary = (user) => { const normalized = normalizeUser(user); return { user: normalized, role: getRoleLabel(normalized?.role), level: getRoleLevel(normalized?.role), permissions: getEffectivePermissions(normalized), permissionCount: getEffectivePermissions(normalized).length, active: Boolean(normalized?.active) }; };
export const createPermissionSummary = (user, permissions = Object.values(PERMISSION)) => normalizePermissions(permissions).map((permission) => ({ permission, label: getPermissionLabel(permission), allowed: hasPermission(user, permission) }));
export const createRoleSwitchOptions = (user, roles = Object.values(USER_ROLE)) => normalizeRoles(roles).filter((role) => getRoleLevel(role) <= getRoleLevel(user?.role)).map((role) => ({ role, label: getRoleLabel(role), current: normalizeRole(user?.role) === role, level: getRoleLevel(role) }));
export const canSwitchToRole = (user, role) => isRoleAtLeast(user?.role, role);
export const createRoleSwitchResult = (user, role) => ({ allowed: canSwitchToRole(user, role), requested: normalizeRole(role), current: normalizeRole(user?.role), reason: canSwitchToRole(user, role) ? "authorized" : "insufficient-role" });

export const createAuditAccessEvent = (user, action, result) => ({ id: id("access-audit"), userId: user?.id || user?._id || "", role: normalizeRole(user?.role), action, allowed: Boolean(result?.allowed), reason: result?.reason || "", at: now() });
export const createAccessDiagnostics = (state) => ({ state: clone(state), view: createAccessView(state), notice: createAccessNotice(state), roleMatrix: createRoleMatrix(), userSummary: createUserAccessSummary(state.user), history: state.history.slice(-10) });
export const serializeAccessState = (state) => JSON.stringify({ version: 1, savedAt: now(), state: { ...state, user: null, history: state.history.slice(-10) } });
export const restoreAccessState = (serialized, options = {}) => { try { const parsed = typeof serialized === "string" ? JSON.parse(serialized) : serialized; return createAccessState({ ...options, requestedRole: parsed?.state?.requestedRole, requestedPermission: parsed?.state?.requestedPermission }); } catch { return createAccessState(options); } };
export const accessVersion = "33.0.0";
export const accessMetadata = Object.freeze({ patch: 33, version: accessVersion, roles: Object.values(USER_ROLE), permissionCount: Object.values(PERMISSION).length, supportsAudit: true, supportsNavigationFiltering: true });

const roleAccessControl = { USER_ROLE, PERMISSION, ACCESS_STATUS, ACCESS_EVENTS, ROLE_PERMISSIONS, ROLE_HIERARCHY, normalizeRole, normalizeRoles, normalizeUser, getRoleLabel, getPermissionLabel, getRoleLevel, getEffectivePermissions, hasPermission, hasAnyPermission, hasAllPermissions, createPolicy, createRoutePolicy, createDefaultPolicies, createAccessState, evaluatePolicy, completeAccessCheck, accessReducer, createAccessController, createAccessView, createAccessNotice, createRoleGuard, createPermissionGuard, createMinimumRoleGuard, getNavigationItems, createRoleNavigation, createRoleMatrix, createUserAccessSummary, createPermissionSummary, createAccessDiagnostics, serializeAccessState, restoreAccessState };

export default roleAccessControl;
