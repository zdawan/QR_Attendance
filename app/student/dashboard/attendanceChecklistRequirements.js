/**
 * Dynamic testing checklist requirements.
 *
 * A static checklist cannot adapt to the URL being tested. This module turns
 * URL and report context into a deterministic set of requirements, while
 * keeping every generated item explainable and persistable by the UI.
 */

export const REQUIREMENT_GROUPS = Object.freeze({
  baseline: "baseline",
  protocol: "protocol",
  route: "route",
  privacy: "privacy",
  accessibility: "accessibility",
  responsive: "responsive",
  reproducibility: "reproducibility",
  submission: "submission",
});

export const REQUIREMENT_STATUS = Object.freeze({
  pending: "pending",
  passed: "passed",
  skipped: "skipped",
  blocked: "blocked",
  needsReview: "needs-review",
});

export const REQUIREMENT_PRIORITY = Object.freeze({
  required: "required",
  recommended: "recommended",
  optional: "optional",
});

export const REQUIREMENT_LIMITS = Object.freeze({
  minimumBaseline: 8,
  maximumGenerated: 80,
  titleLength: 120,
  detailLength: 280,
});

const BASE_REQUIREMENTS = Object.freeze([
  { id: "baseline-open", group: REQUIREMENT_GROUPS.baseline, title: "Open the target URL", detail: "Confirm that the target URL loads in a clean browser context.", priority: REQUIREMENT_PRIORITY.required, evidence: "load" },
  { id: "baseline-console", group: REQUIREMENT_GROUPS.baseline, title: "Check browser console", detail: "Review console errors and warnings produced during the initial load.", priority: REQUIREMENT_PRIORITY.required, evidence: "console" },
  { id: "baseline-network", group: REQUIREMENT_GROUPS.baseline, title: "Check failed requests", detail: "Look for failed document, script, stylesheet, image, and API requests.", priority: REQUIREMENT_PRIORITY.required, evidence: "network" },
  { id: "baseline-refresh", group: REQUIREMENT_GROUPS.baseline, title: "Refresh the page", detail: "Refresh once and confirm that the page remains usable after a new load.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "refresh" },
  { id: "baseline-back", group: REQUIREMENT_GROUPS.baseline, title: "Test browser navigation", detail: "Use back and forward navigation and verify that state remains understandable.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "navigation" },
  { id: "baseline-empty", group: REQUIREMENT_GROUPS.baseline, title: "Check empty states", detail: "Look for blank, missing, or loading states that do not explain what to do next.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "empty-state" },
  { id: "baseline-errors", group: REQUIREMENT_GROUPS.baseline, title: "Trigger safe recovery", detail: "Check whether a recoverable error provides a clear retry or recovery action.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "recovery" },
  { id: "baseline-report", group: REQUIREMENT_GROUPS.reproducibility, title: "Record reproduction steps", detail: "Capture the smallest reliable sequence that reproduces the observed issue.", priority: REQUIREMENT_PRIORITY.required, evidence: "steps" },
]);

const PROTOCOL_REQUIREMENTS = Object.freeze({
  http: [
    { id: "protocol-http-redirect", title: "Check HTTP redirect", detail: "Confirm whether HTTP redirects to HTTPS and whether the redirect preserves the route.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "redirect" },
    { id: "protocol-http-warning", title: "Record insecure transport", detail: "Document any browser security warning or mixed-content behavior on HTTP.", priority: REQUIREMENT_PRIORITY.required, evidence: "security" },
  ],
  https: [
    { id: "protocol-https-certificate", title: "Check certificate trust", detail: "Confirm that the certificate is trusted and the hostname matches the target.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "certificate" },
    { id: "protocol-https-assets", title: "Check secure assets", detail: "Confirm that scripts, styles, and media are not blocked as mixed content.", priority: REQUIREMENT_PRIORITY.required, evidence: "mixed-content" },
  ],
});

const ROUTE_REQUIREMENTS = Object.freeze({
  auth: [
    { id: "route-auth-invalid", title: "Test invalid credentials", detail: "Confirm that invalid authentication input produces a clear and safe error.", priority: REQUIREMENT_PRIORITY.required, evidence: "auth-error" },
    { id: "route-auth-recovery", title: "Test authentication recovery", detail: "Check password reset, verification, or recovery links when available.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "auth-recovery" },
    { id: "route-auth-focus", title: "Check form focus", detail: "Verify that the first invalid field receives focus and an accessible message.", priority: REQUIREMENT_PRIORITY.required, evidence: "focus" },
  ],
  dashboard: [
    { id: "route-dashboard-session", title: "Check session expiry", detail: "Verify that an expired session explains what happened and offers a safe next step.", priority: REQUIREMENT_PRIORITY.required, evidence: "session" },
    { id: "route-dashboard-navigation", title: "Test primary navigation", detail: "Open the main navigation paths and confirm active state and back behavior.", priority: REQUIREMENT_PRIORITY.required, evidence: "navigation" },
    { id: "route-dashboard-data", title: "Check data loading", detail: "Review loading, success, empty, and failed data states in the dashboard.", priority: REQUIREMENT_PRIORITY.required, evidence: "data-state" },
  ],
  api: [
    { id: "route-api-status", title: "Record response status", detail: "Capture status code, response time, and the visible result for the API route.", priority: REQUIREMENT_PRIORITY.required, evidence: "status" },
    { id: "route-api-errors", title: "Check error payload", detail: "Confirm that error responses do not reveal secrets or internal stack traces.", priority: REQUIREMENT_PRIORITY.required, evidence: "api-error" },
    { id: "route-api-method", title: "Confirm request method", detail: "Verify that the route behaves correctly for the expected request method.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "method" },
  ],
  search: [
    { id: "route-search-empty", title: "Test empty search", detail: "Submit an empty search and confirm the interface explains what is required.", priority: REQUIREMENT_PRIORITY.required, evidence: "empty-search" },
    { id: "route-search-no-results", title: "Test no results", detail: "Search for an unlikely value and inspect the no-results guidance.", priority: REQUIREMENT_PRIORITY.required, evidence: "no-results" },
    { id: "route-search-query", title: "Preserve search context", detail: "Confirm that refresh and navigation preserve or clearly reset the search query.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "query-state" },
  ],
  detail: [
    { id: "route-detail-missing", title: "Test missing resource", detail: "Change or remove the resource identifier and verify the not-found state.", priority: REQUIREMENT_PRIORITY.required, evidence: "not-found" },
    { id: "route-detail-share", title: "Test deep-link access", detail: "Open the detail route directly in a new tab and verify it initializes correctly.", priority: REQUIREMENT_PRIORITY.required, evidence: "deep-link" },
  ],
  collection: [
    { id: "route-collection-empty", title: "Test empty collection", detail: "Check the collection state when no records are available.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "empty-collection" },
    { id: "route-collection-pagination", title: "Test collection controls", detail: "Verify pagination, filtering, sorting, or load-more controls when present.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "collection-controls" },
  ],
  asset: [
    { id: "route-asset-loading", title: "Check asset response", detail: "Confirm the asset returns the expected content type and status.", priority: REQUIREMENT_PRIORITY.required, evidence: "asset-response" },
  ],
});

const PRIVACY_REQUIREMENTS = Object.freeze([
  { id: "privacy-query", title: "Review query parameters", detail: "Check whether query parameters contain credentials, personal data, or tracking values.", priority: REQUIREMENT_PRIORITY.required, evidence: "query-audit" },
  { id: "privacy-fragment", title: "Review URL fragment", detail: "Check whether the hash contains client state, tokens, redirect values, or identifiers.", priority: REQUIREMENT_PRIORITY.required, evidence: "fragment-audit" },
  { id: "privacy-path", title: "Review path privacy", detail: "Check whether the path exposes account, workspace, admin, or resource identifiers.", priority: REQUIREMENT_PRIORITY.required, evidence: "path-audit" },
  { id: "privacy-share", title: "Create safe share URL", detail: "Prepare a redacted URL for screenshots, exports, and team communication.", priority: REQUIREMENT_PRIORITY.required, evidence: "safe-share" },
]);

const ACCESSIBILITY_REQUIREMENTS = Object.freeze([
  { id: "a11y-keyboard", title: "Navigate by keyboard", detail: "Use Tab, Shift+Tab, Enter, and Escape without losing the current task context.", priority: REQUIREMENT_PRIORITY.required, evidence: "keyboard" },
  { id: "a11y-focus", title: "Check focus visibility", detail: "Confirm that every interactive control has a visible focus indicator.", priority: REQUIREMENT_PRIORITY.required, evidence: "focus-visible" },
  { id: "a11y-labels", title: "Check accessible names", detail: "Verify that buttons, inputs, menus, and landmarks have understandable accessible names.", priority: REQUIREMENT_PRIORITY.required, evidence: "accessible-name" },
  { id: "a11y-status", title: "Check status announcements", detail: "Confirm that loading, success, and error changes are announced appropriately.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "live-region" },
  { id: "a11y-motion", title: "Check reduced motion", detail: "Enable reduced motion and confirm that essential feedback remains understandable.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "reduced-motion" },
]);

const RESPONSIVE_REQUIREMENTS = Object.freeze([
  { id: "responsive-mobile", title: "Test narrow viewport", detail: "Check the flow at a narrow mobile viewport without horizontal overflow.", priority: REQUIREMENT_PRIORITY.required, evidence: "mobile" },
  { id: "responsive-tablet", title: "Test intermediate viewport", detail: "Check layout, navigation, and controls at an intermediate viewport.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "tablet" },
  { id: "responsive-wide", title: "Test wide viewport", detail: "Check maximum content width, whitespace, and reading order on a wide screen.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "desktop" },
  { id: "responsive-zoom", title: "Test browser zoom", detail: "Zoom the browser and confirm controls remain visible and usable.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "zoom" },
]);

const SUBMISSION_REQUIREMENTS = Object.freeze([
  { id: "submit-title", group: REQUIREMENT_GROUPS.submission, title: "Write a useful title", detail: "Summarize the user-visible problem and affected route in a concise title.", priority: REQUIREMENT_PRIORITY.required, evidence: "title" },
  { id: "submit-steps", group: REQUIREMENT_GROUPS.submission, title: "Verify reproduction steps", detail: "Ensure the submitted steps are ordered, specific, and reproducible.", priority: REQUIREMENT_PRIORITY.required, evidence: "steps" },
  { id: "submit-evidence", group: REQUIREMENT_GROUPS.submission, title: "Attach safe evidence", detail: "Check screenshots, console output, and URLs for private values before submission.", priority: REQUIREMENT_PRIORITY.required, evidence: "evidence" },
  { id: "submit-draft", group: REQUIREMENT_GROUPS.submission, title: "Confirm draft state", detail: "Verify that the report can be recovered if submission is interrupted.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "draft" },
]);

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function cloneRequirement(requirement, overrides = {}) {
  return {
    status: REQUIREMENT_STATUS.pending,
    group: requirement.group || REQUIREMENT_GROUPS.baseline,
    priority: REQUIREMENT_PRIORITY.recommended,
    evidence: "manual",
    ...requirement,
    ...overrides,
  };
}

function normalizeContext(context = {}) {
  const route = context.route || {};
  const protocol = context.protocol || {};
  const query = route.query || context.query || {};
  const fragment = route.fragment || context.fragment || {};
  const flags = route.flags || context.flags || {};
  return {
    protocol: text(protocol.value || context.protocol || "").replace(":", "").toLowerCase(),
    secure: Boolean(protocol.secure || context.secure),
    routeKind: text(route.kind || context.routeKind || "unknown").toLowerCase(),
    hasQuery: Boolean(query.hasQuery || query.count || context.hasQuery),
    queryCount: Number(query.count || context.queryCount || 0),
    hasFragment: Boolean(fragment.present || context.hasFragment),
    hasSensitiveQuery: Boolean(context.hasSensitiveQuery || query.hasSensitive),
    hasSensitivePath: Boolean(context.hasSensitivePath || flags.hasAuthSegment || flags.hasDashboardSegment),
    hasIdentifier: Boolean(context.hasIdentifier || flags.hasIdentifier),
    hasRedirect: Boolean(context.hasRedirect || flags.hasRedirect),
    hasAuth: Boolean(context.hasAuth || flags.hasAuthSegment || route.kind === "auth"),
    isApi: Boolean(context.isApi || flags.hasApiSegment || route.kind === "api"),
    isMobile: Boolean(context.isMobile),
    hasForm: Boolean(context.hasForm),
    hasMedia: Boolean(context.hasMedia),
    hasTable: Boolean(context.hasTable),
    hasNavigation: context.hasNavigation !== false,
  };
}

function uniqueRequirements(requirements) {
  const map = new Map();
  requirements.forEach((requirement) => {
    if (!requirement?.id || map.has(requirement.id)) return;
    map.set(requirement.id, cloneRequirement(requirement));
  });
  return Array.from(map.values()).slice(0, REQUIREMENT_LIMITS.maximumGenerated);
}

function addGroup(requirements, group, source, condition = true) {
  if (!condition) return;
  source.forEach((requirement) => requirements.push(cloneRequirement(requirement, { group })));
}

export function getBaselineRequirements() {
  return BASE_REQUIREMENTS.map((requirement) => cloneRequirement(requirement));
}

export function getDynamicChecklistRequirements(context = {}) {
  const normalized = normalizeContext(context);
  const requirements = [...getBaselineRequirements()];
  const protocolRequirements = PROTOCOL_REQUIREMENTS[normalized.protocol];
  if (protocolRequirements) addGroup(requirements, REQUIREMENT_GROUPS.protocol, protocolRequirements);
  addGroup(requirements, REQUIREMENT_GROUPS.route, ROUTE_REQUIREMENTS[normalized.routeKind] || []);
  addGroup(requirements, REQUIREMENT_GROUPS.privacy, PRIVACY_REQUIREMENTS, normalized.hasQuery || normalized.hasFragment || normalized.hasSensitivePath || normalized.hasIdentifier);
  addGroup(requirements, REQUIREMENT_GROUPS.accessibility, ACCESSIBILITY_REQUIREMENTS, normalized.hasForm || normalized.hasNavigation);
  addGroup(requirements, REQUIREMENT_GROUPS.responsive, RESPONSIVE_REQUIREMENTS, true);
  addGroup(requirements, REQUIREMENT_GROUPS.submission, SUBMISSION_REQUIREMENTS, true);
  if (normalized.hasQuery) requirements.push(cloneRequirement({ id: "privacy-query-count", group: REQUIREMENT_GROUPS.privacy, title: "Check query complexity", detail: `${normalized.queryCount || "Several"} query parameters may affect reproducibility or privacy.`, priority: normalized.queryCount > 10 ? REQUIREMENT_PRIORITY.required : REQUIREMENT_PRIORITY.recommended, evidence: "query-count" }));
  if (normalized.hasFragment) requirements.push(cloneRequirement({ id: "privacy-fragment-navigation", group: REQUIREMENT_GROUPS.privacy, title: "Refresh with fragment", detail: "Refresh the URL with its fragment and verify client-side state initializes correctly.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "fragment-navigation" }));
  if (normalized.hasRedirect) requirements.push(cloneRequirement({ id: "route-redirect-target", group: REQUIREMENT_GROUPS.route, title: "Verify redirect target", detail: "Confirm redirect and return values do not send the reviewer to an unexpected destination.", priority: REQUIREMENT_PRIORITY.required, evidence: "redirect-target" }));
  if (normalized.hasIdentifier) requirements.push(cloneRequirement({ id: "privacy-generic-identifier", group: REQUIREMENT_GROUPS.privacy, title: "Try a generic identifier", detail: "Check whether the issue reproduces with a non-personal or generic resource identifier.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "generic-identifier" }));
  if (normalized.isApi) requirements.push(cloneRequirement({ id: "route-api-copy", group: REQUIREMENT_GROUPS.route, title: "Copy request details safely", detail: "Capture method and status without copying authorization headers or private response data.", priority: REQUIREMENT_PRIORITY.required, evidence: "safe-request" }));
  if (normalized.hasMedia) requirements.push(cloneRequirement({ id: "responsive-media", group: REQUIREMENT_GROUPS.responsive, title: "Check media behavior", detail: "Verify media scales, loads, and remains keyboard accessible at different widths.", priority: REQUIREMENT_PRIORITY.recommended, evidence: "media" }));
  if (normalized.hasTable) requirements.push(cloneRequirement({ id: "responsive-table", group: REQUIREMENT_GROUPS.responsive, title: "Check table overflow", detail: "Confirm dense table content remains readable without breaking the page layout.", priority: REQUIREMENT_PRIORITY.required, evidence: "table" }));
  return uniqueRequirements(requirements);
}

export function getRequirementById(requirements, id) {
  return (requirements || []).find((requirement) => requirement.id === id) || null;
}

export function updateRequirementStatus(requirements, id, status, metadata = {}) {
  return (requirements || []).map((requirement) => requirement.id === id ? { ...requirement, status, updatedAt: new Date().toISOString(), ...metadata } : requirement);
}

export function markRequirementPassed(requirements, id, evidence = {}) {
  return updateRequirementStatus(requirements, id, REQUIREMENT_STATUS.passed, { evidenceData: evidence });
}

export function markRequirementSkipped(requirements, id, reason = "") {
  return updateRequirementStatus(requirements, id, REQUIREMENT_STATUS.skipped, { skipReason: text(reason).slice(0, REQUIREMENT_LIMITS.detailLength) });
}

export function markRequirementBlocked(requirements, id, reason = "") {
  return updateRequirementStatus(requirements, id, REQUIREMENT_STATUS.blocked, { blockReason: text(reason).slice(0, REQUIREMENT_LIMITS.detailLength) });
}

export function resetRequirement(requirements, id) {
  return updateRequirementStatus(requirements, id, REQUIREMENT_STATUS.pending, { evidenceData: null, skipReason: "", blockReason: "" });
}

export function getRequirementCounts(requirements = []) {
  return requirements.reduce((counts, requirement) => {
    counts.total += 1;
    counts[requirement.status] = (counts[requirement.status] || 0) + 1;
    counts[requirement.priority] = (counts[requirement.priority] || 0) + 1;
    counts[requirement.group] = (counts[requirement.group] || 0) + 1;
    return counts;
  }, { total: 0, pending: 0, passed: 0, skipped: 0, blocked: 0, "needs-review": 0, required: 0, recommended: 0, optional: 0 });
}

export function getRequirementProgress(requirements = []) {
  const counts = getRequirementCounts(requirements);
  const completed = counts.passed + counts.skipped;
  const required = requirements.filter((requirement) => requirement.priority === REQUIREMENT_PRIORITY.required);
  const requiredCompleted = required.filter((requirement) => [REQUIREMENT_STATUS.passed, REQUIREMENT_STATUS.skipped].includes(requirement.status)).length;
  return {
    ...counts,
    completed,
    remaining: Math.max(0, counts.total - completed),
    percentage: counts.total ? Math.round((completed / counts.total) * 100) : 0,
    requiredTotal: required.length,
    requiredCompleted,
    requiredPercentage: required.length ? Math.round((requiredCompleted / required.length) * 100) : 0,
    readyForSubmission: required.length > 0 && requiredCompleted === required.length && counts.blocked === 0,
  };
}

export function getGroupProgress(requirements = [], group) {
  return getRequirementProgress(requirements.filter((requirement) => requirement.group === group));
}

export function getNextRequirement(requirements = [], options = {}) {
  const { includeSkipped = false } = options;
  return requirements.find((requirement) => requirement.status === REQUIREMENT_STATUS.pending || requirement.status === REQUIREMENT_STATUS.needsReview || (includeSkipped && requirement.status === REQUIREMENT_STATUS.skipped)) || null;
}

export function getBlockedRequirements(requirements = []) {
  return requirements.filter((requirement) => requirement.status === REQUIREMENT_STATUS.blocked);
}

export function getIncompleteRequiredRequirements(requirements = []) {
  return requirements.filter((requirement) => requirement.priority === REQUIREMENT_PRIORITY.required && ![REQUIREMENT_STATUS.passed, REQUIREMENT_STATUS.skipped].includes(requirement.status));
}

export function validateRequirementState(requirements = []) {
  const errors = [];
  const ids = new Set();
  requirements.forEach((requirement) => {
    if (!requirement.id) errors.push("Requirement is missing an id.");
    if (ids.has(requirement.id)) errors.push(`Duplicate requirement id: ${requirement.id}`);
    ids.add(requirement.id);
    if (!Object.values(REQUIREMENT_STATUS).includes(requirement.status)) errors.push(`Invalid status for ${requirement.id}.`);
    if (!Object.values(REQUIREMENT_PRIORITY).includes(requirement.priority)) errors.push(`Invalid priority for ${requirement.id}.`);
  });
  return { valid: errors.length === 0, errors };
}

export function mergeRequirementProgress(generated, saved = []) {
  const savedMap = new Map(saved.map((requirement) => [requirement.id, requirement]));
  return generated.map((requirement) => {
    const previous = savedMap.get(requirement.id);
    return previous ? { ...requirement, status: previous.status || requirement.status, evidenceData: previous.evidenceData || null, updatedAt: previous.updatedAt, skipReason: previous.skipReason || "", blockReason: previous.blockReason || "" } : requirement;
  });
}

export function serializeRequirements(requirements = []) {
  return requirements.map(({ id, group, title, detail, priority, evidence, status, evidenceData, updatedAt, skipReason, blockReason }) => ({ id, group, title, detail, priority, evidence, status, evidenceData, updatedAt, skipReason, blockReason }));
}

export function createChecklistSnapshot(requirements, context = {}) {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    context: normalizeContext(context),
    requirements: serializeRequirements(requirements),
    progress: getRequirementProgress(requirements),
  };
}

export function getRequirementGroups(requirements = []) {
  return Object.values(REQUIREMENT_GROUPS).map((group) => ({ group, requirements: requirements.filter((requirement) => requirement.group === group), progress: getGroupProgress(requirements, group) })).filter((item) => item.requirements.length);
}

export function filterRequirements(requirements = [], filters = {}) {
  return requirements.filter((requirement) => {
    if (filters.group && requirement.group !== filters.group) return false;
    if (filters.status && requirement.status !== filters.status) return false;
    if (filters.priority && requirement.priority !== filters.priority) return false;
    if (filters.search) {
      const haystack = `${requirement.title} ${requirement.detail} ${requirement.evidence}`.toLowerCase();
      if (!haystack.includes(text(filters.search).toLowerCase())) return false;
    }
    return true;
  });
}

export function getRequirementLabel(group) {
  return { baseline: "Baseline", protocol: "Protocol", route: "Route", privacy: "Privacy", accessibility: "Accessibility", responsive: "Responsive", reproducibility: "Reproducibility", submission: "Submission" }[group] || group;
}

const checklistRequirements = {
  REQUIREMENT_GROUPS,
  REQUIREMENT_LIMITS,
  REQUIREMENT_PRIORITY,
  REQUIREMENT_STATUS,
  createChecklistSnapshot,
  filterRequirements,
  getDynamicChecklistRequirements,
  getGroupProgress,
  getIncompleteRequiredRequirements,
  getNextRequirement,
  getRequirementGroups,
  getRequirementProgress,
  markRequirementBlocked,
  markRequirementPassed,
  markRequirementSkipped,
  mergeRequirementProgress,
  resetRequirement,
  serializeRequirements,
  updateRequirementStatus,
  validateRequirementState,
};

export default checklistRequirements;
