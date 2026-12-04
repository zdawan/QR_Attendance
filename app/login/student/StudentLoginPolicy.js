/**
 * Student login policy assembled from the shared admin login contracts.
 *
 * The source matrices remain unchanged; this adapter gives the student flow
 * the same access, action, audit-event, and audit-evidence behavior with
 * student routes and role metadata.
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

const ROLE = "student";
const LOGIN_ROUTE = "/login/student";
const DESTINATION = "/student/dashboard";
const PREFIX = "STUDENT_LOGIN";

const adapt = (items, transform) => items.map((item) => transform(item));

export const STUDENT_LOGIN_ACCESS_RULES = Object.freeze(adapt(ADMIN_LOGIN_ACCESS_RULES, (rule) => ({
  ...rule,
  id: `student-${rule.id}`,
  key: rule.key.replace(/^ADMIN_LOGIN/, PREFIX),
  role: ROLE,
  route: LOGIN_ROUTE,
  deniedAction: `Return to ${LOGIN_ROUTE} or use the student support recovery path.`,
  tags: [...rule.tags.filter((tag) => tag !== "ADMIN-login"), "student-login"],
})));

export const STUDENT_LOGIN_ACTION_MATRIX = Object.freeze(adapt(ADMIN_LOGIN_ACTION_MATRIX, (entry) => ({
  ...entry,
  id: `student-${entry.id}`,
  key: entry.key.replace(/^ADMIN_LOGIN/, PREFIX),
  tags: [...entry.tags.filter((tag) => tag !== "ADMIN-login"), "student-login"],
})));

export const STUDENT_LOGIN_AUDIT_EVENTS = Object.freeze(adapt(ADMIN_LOGIN_AUDIT_EVENTS, (event) => ({
  ...event,
  id: `student-${event.id}`,
  key: event.key.replace(/^ADMIN_LOGIN/, PREFIX),
  tags: [...event.tags.filter((tag) => tag !== "ADMIN-login"), "student-login"],
})));

export const STUDENT_LOGIN_AUDIT_MATRIX = Object.freeze(adapt(ADMIN_LOGIN_AUDIT_MATRIX, (entry) => ({
  ...entry,
  id: `student-${entry.id}`,
  key: entry.key.replace(/^ADMIN_LOGIN/, PREFIX),
  tags: [...entry.tags.filter((tag) => tag !== "ADMIN-login"), "student-login"],
})));

const findById = (items, id) => items.find((item) => item.id === id || item.key === id) || null;

export function evaluateStudentLoginAccess(rule, context = {}) {
  const selected = typeof rule === "object" ? rule : findById(STUDENT_LOGIN_ACCESS_RULES, rule);
  return evaluateAdminLoginAccess(selected, { ...context, role: ROLE });
}

export function evaluateStudentLoginAction(action, observation = {}) {
  const selected = typeof action === "object" ? action : findById(STUDENT_LOGIN_ACTION_MATRIX, action);
  return evaluateAdminLoginAction(selected, observation);
}

export function createStudentLoginAuditRecord(event, payload = {}) {
  const selected = typeof event === "object" ? event : findById(STUDENT_LOGIN_AUDIT_EVENTS, event);
  return createAdminLoginAuditRecord(selected, { ...payload, surface: "student-login" });
}

export function evaluateStudentLoginAuditEvent(event, record) {
  const selected = typeof event === "object" ? event : findById(STUDENT_LOGIN_AUDIT_EVENTS, event);
  return evaluateAdminLoginAuditRecord(selected, record);
}

export function evaluateStudentLoginAuditRule(rule, observation = {}) {
  const selected = typeof rule === "object" ? rule : findById(STUDENT_LOGIN_AUDIT_MATRIX, rule);
  return evaluateAdminLoginAuditRule(selected, observation);
}

export function getStudentLoginPolicySummary() {
  return {
    role: ROLE,
    loginRoute: LOGIN_ROUTE,
    destination: DESTINATION,
    access: getAdminLoginAccessSummary(STUDENT_LOGIN_ACCESS_RULES),
    actions: getAdminLoginActionSummary(STUDENT_LOGIN_ACTION_MATRIX),
    auditEvents: getAuditEventSummary(STUDENT_LOGIN_AUDIT_EVENTS),
    auditRules: getAuditMatrixSummary(STUDENT_LOGIN_AUDIT_MATRIX),
  };
}

export const createStudentAuthState = (options = {}) => authRequestState.createAuthState({ ...options, role: ROLE });

export const createStudentRouteRules = () => [
  authRouteGuard.createRouteRule("/student/dashboard", {
    access: authRouteGuard.ROUTE_ACCESS.ROLE,
    roles: [ROLE],
    redirect: LOGIN_ROUTE,
    label: "Student dashboard",
  }),
];

export const evaluateStudentRoute = (pathname, session, options = {}) => authRouteGuard.createNavigationDecision(
  pathname,
  session,
  { ...options, rules: createStudentRouteRules(), fallback: LOGIN_ROUTE },
);

export function getStudentLoginReadiness() {
  return {
    ...getStudentLoginPolicySummary(),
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

export const STUDENT_LOGIN_POLICY = Object.freeze({
  role: ROLE,
  loginRoute: LOGIN_ROUTE,
  destination: DESTINATION,
  accessRules: STUDENT_LOGIN_ACCESS_RULES,
  actionMatrix: STUDENT_LOGIN_ACTION_MATRIX,
  auditEvents: STUDENT_LOGIN_AUDIT_EVENTS,
  auditMatrix: STUDENT_LOGIN_AUDIT_MATRIX,
});

export default STUDENT_LOGIN_POLICY;
