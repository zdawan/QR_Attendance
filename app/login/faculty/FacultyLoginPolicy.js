/**
 * Faculty login policy assembled from the shared admin login contracts.
 *
 * Faculty authentication uses the same safety and audit vocabulary as admin
 * authentication, while keeping its own role, route, destination, and UI
 * metadata so policy checks remain explicit at the login boundary.
 */

import {
  ADMIN_LOGIN_ACCESS_RULES,
  evaluateAdminLoginAccess,
  getAdminLoginAccessSummary,
} from "../admin/AdminLoginAccessRules";
import {
  ADMIN_LOGIN_ACTION_MATRIX,
  evaluateAdminLoginAction,
  getAdminLoginActionSummary,
} from "../admin/AdminLoginActionAvailabilityMatrix";
import {
  ADMIN_LOGIN_AUDIT_EVENTS,
  createAdminLoginAuditRecord,
  evaluateAdminLoginAuditRecord,
  getAdminLoginAuditSummary as getAuditEventSummary,
} from "../admin/AdminLoginAuditEvents";
import {
  ADMIN_LOGIN_AUDIT_MATRIX,
  evaluateAdminLoginAuditRule,
  getAdminLoginAuditSummary as getAuditMatrixSummary,
} from "../admin/AdminLoginAuditMatrix";
import * as authRequestState from "../admin/adminAuthRequestState";
import * as authRouteGuard from "../admin/adminAuthRouteGuard";
import * as abusePrevention from "../admin/AdminLoginAbusePreventionPlan";
import * as accessibilityMatrix from "../admin/AdminLoginAccessibilityMatrix";
import * as accessibilityRecovery from "../admin/AdminLoginAccessibilityRecoveryPlan";
import * as accessReview from "../admin/AdminLoginAccessReviewPlan";
import * as apiContracts from "../admin/AdminLoginApiContracts";
import * as apiResponses from "../admin/AdminLoginApiResponseMatrix";
import * as errorCatalog from "../admin/AdminLoginErrorCatalog";
import * as fieldContracts from "../admin/AdminLoginFieldContracts";
import * as featureFlags from "../admin/AdminLoginFeatureFlags";

const ROLE = "faculty";
const LOGIN_ROUTE = "/login/faculty";
const DESTINATION = "/faculty/dashboard";
const PREFIX = "FACULTY_LOGIN";

const adapt = (items, transform) => items.map((item) => transform(item));

export const FACULTY_LOGIN_ACCESS_RULES = Object.freeze(adapt(ADMIN_LOGIN_ACCESS_RULES, (rule) => ({
  ...rule,
  id: `faculty-${rule.id}`,
  key: rule.key.replace(/^ADMIN_LOGIN/, PREFIX),
  role: ROLE,
  route: LOGIN_ROUTE,
  deniedAction: `Return to ${LOGIN_ROUTE} or use the faculty support recovery path.`,
  tags: [...rule.tags.filter((tag) => tag !== "ADMIN-login"), "faculty-login"],
})));

export const FACULTY_LOGIN_ACTION_MATRIX = Object.freeze(adapt(ADMIN_LOGIN_ACTION_MATRIX, (entry) => ({
  ...entry,
  id: `faculty-${entry.id}`,
  key: entry.key.replace(/^ADMIN_LOGIN/, PREFIX),
  tags: [...entry.tags.filter((tag) => tag !== "ADMIN-login"), "faculty-login"],
})));

export const FACULTY_LOGIN_AUDIT_EVENTS = Object.freeze(adapt(ADMIN_LOGIN_AUDIT_EVENTS, (event) => ({
  ...event,
  id: `faculty-${event.id}`,
  key: event.key.replace(/^ADMIN_LOGIN/, PREFIX),
  tags: [...event.tags.filter((tag) => tag !== "ADMIN-login"), "faculty-login"],
})));

export const FACULTY_LOGIN_AUDIT_MATRIX = Object.freeze(adapt(ADMIN_LOGIN_AUDIT_MATRIX, (entry) => ({
  ...entry,
  id: `faculty-${entry.id}`,
  key: entry.key.replace(/^ADMIN_LOGIN/, PREFIX),
  tags: [...entry.tags.filter((tag) => tag !== "ADMIN-login"), "faculty-login"],
})));

const findById = (items, id) => items.find((item) => item.id === id || item.key === id) || null;

export function evaluateFacultyLoginAccess(rule, context = {}) {
  const selected = typeof rule === "object" ? rule : findById(FACULTY_LOGIN_ACCESS_RULES, rule);
  return evaluateAdminLoginAccess(selected, { ...context, role: ROLE });
}

export function evaluateFacultyLoginAction(action, observation = {}) {
  const selected = typeof action === "object" ? action : findById(FACULTY_LOGIN_ACTION_MATRIX, action);
  return evaluateAdminLoginAction(selected, observation);
}

export function createFacultyLoginAuditRecord(event, payload = {}) {
  const selected = typeof event === "object" ? event : findById(FACULTY_LOGIN_AUDIT_EVENTS, event);
  return createAdminLoginAuditRecord(selected, { ...payload, surface: "faculty-login" });
}

export function evaluateFacultyLoginAuditEvent(event, record) {
  const selected = typeof event === "object" ? event : findById(FACULTY_LOGIN_AUDIT_EVENTS, event);
  return evaluateAdminLoginAuditRecord(selected, record);
}

export function evaluateFacultyLoginAuditRule(rule, observation = {}) {
  const selected = typeof rule === "object" ? rule : findById(FACULTY_LOGIN_AUDIT_MATRIX, rule);
  return evaluateAdminLoginAuditRule(selected, observation);
}

export function getFacultyLoginPolicySummary() {
  return {
    role: ROLE,
    loginRoute: LOGIN_ROUTE,
    destination: DESTINATION,
    access: getAdminLoginAccessSummary(FACULTY_LOGIN_ACCESS_RULES),
    actions: getAdminLoginActionSummary(FACULTY_LOGIN_ACTION_MATRIX),
    auditEvents: getAuditEventSummary(FACULTY_LOGIN_AUDIT_EVENTS),
    auditRules: getAuditMatrixSummary(FACULTY_LOGIN_AUDIT_MATRIX),
  };
}

export const createFacultyAuthState = (options = {}) => authRequestState.createAuthState({ ...options, role: ROLE });

export const createFacultyRouteRules = () => [
  authRouteGuard.createRouteRule("/faculty/dashboard", {
    access: authRouteGuard.ROUTE_ACCESS.ROLE,
    roles: [ROLE],
    redirect: LOGIN_ROUTE,
    label: "Faculty dashboard",
  }),
];

export const evaluateFacultyRoute = (pathname, session, options = {}) => authRouteGuard.createNavigationDecision(
  pathname,
  session,
  { ...options, rules: createFacultyRouteRules(), fallback: LOGIN_ROUTE },
);

export function getFacultyLoginReadiness() {
  return {
    ...getFacultyLoginPolicySummary(),
    request: authRequestState.authRequestMetadata,
    routeGuard: authRouteGuard.guardMetadata,
    abusePrevention: abusePrevention.getAdminLoginAbuseSummary(),
    accessibility: accessibilityMatrix.getAdminLoginAccessibilitySummary(),
    accessibilityRecovery: accessibilityRecovery.getAdminLoginAccessibilityRecoverySummary(),
    accessReview: accessReview.getAdminLoginAccessSummary(),
    api: apiContracts.getAdminLoginApiSummary(),
    responses: apiResponses.getAdminLoginResponseSummary(),
    errors: errorCatalog.getAdminLoginErrorSummary(),
    fields: fieldContracts.getAdminLoginFieldSummary(),
    featureFlags: featureFlags.getAdminLoginFeatureFlagSummary(),
  };
}

export const FACULTY_LOGIN_POLICY = Object.freeze({
  role: ROLE,
  loginRoute: LOGIN_ROUTE,
  destination: DESTINATION,
  accessRules: FACULTY_LOGIN_ACCESS_RULES,
  actionMatrix: FACULTY_LOGIN_ACTION_MATRIX,
  auditEvents: FACULTY_LOGIN_AUDIT_EVENTS,
  auditMatrix: FACULTY_LOGIN_AUDIT_MATRIX,
});

export default FACULTY_LOGIN_POLICY;
