/**
 * Skip-link and landmark navigation helpers.
 *
 * This module keeps keyboard landmarks discoverable even when sections mount
 * conditionally. It handles target registration, focus-safe jumps, fallback
 * targets, announcements, and a small navigation history for recovery.
 */

export const LANDMARK_ROLES = Object.freeze({
  banner: "banner",
  navigation: "navigation",
  main: "main",
  complementary: "complementary",
  contentinfo: "contentinfo",
  search: "search",
  form: "form",
  region: "region",
});

export const NAV_TARGET_TYPES = Object.freeze({
  landmark: "landmark",
  section: "section",
  form: "form",
  control: "control",
  heading: "heading",
});

export const A11Y_NAV_STATUS = Object.freeze({
  idle: "idle",
  ready: "ready",
  moving: "moving",
  focused: "focused",
  unavailable: "unavailable",
  error: "error",
});

export const A11Y_NAV_LIMITS = Object.freeze({
  targets: 100,
  history: 30,
  labelLength: 120,
  announcementLength: 220,
  focusDelayMs: 0,
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function normalizeId(value) {
  return text(value).trim().replace(/^#/, "").slice(0, 180);
}

function safeCall(callback, ...args) {
  try { return callback?.(...args); } catch { return undefined; }
}

function getDocument(options = {}) {
  return options.document || (typeof document !== "undefined" ? document : null);
}

function getTargetElement(id, options = {}) {
  const doc = getDocument(options);
  if (options.element) return options.element;
  if (!doc?.getElementById) return null;
  try { return doc.getElementById(normalizeId(id)); } catch { return null; }
}

function isFocusable(element) {
  return Boolean(element && typeof element.focus === "function" && !element.disabled && element.getAttribute?.("aria-hidden") !== "true");
}

function normalizeTarget(target, index = 0) {
  if (typeof target === "string") return { id: normalizeId(target), label: normalizeId(target), type: NAV_TARGET_TYPES.section, order: index, available: true };
  return { id: normalizeId(target?.id || target?.target), label: text(target?.label || target?.title || target?.id).slice(0, A11Y_NAV_LIMITS.labelLength), type: target?.type || NAV_TARGET_TYPES.section, role: target?.role || "region", order: target?.order ?? index, available: target?.available !== false, hidden: Boolean(target?.hidden), description: text(target?.description), selector: text(target?.selector) };
}

function normalizeTargets(targets) {
  const map = new Map();
  (Array.isArray(targets) ? targets : []).slice(0, A11Y_NAV_LIMITS.targets).map(normalizeTarget).forEach((target) => { if (target.id && !map.has(target.id)) map.set(target.id, target); });
  return Array.from(map.values()).sort((left, right) => left.order - right.order);
}

export function createNavigationTarget(target, index = 0) {
  return normalizeTarget(target, index);
}

export function registerLandmarks(targets, options = {}) {
  const normalized = normalizeTargets(targets);
  const roles = options.roles || Object.values(LANDMARK_ROLES);
  return normalized.filter((target) => !target.role || roles.includes(target.role));
}

export function registerNavigationTargets(state, targets) {
  const normalized = normalizeTargets(targets);
  const activeId = normalized.some((target) => target.id === state.activeId) ? state.activeId : normalized[0]?.id || "";
  return { ...state, targets: normalized, activeId, status: normalized.length ? A11Y_NAV_STATUS.ready : A11Y_NAV_STATUS.unavailable, announcement: activeId ? `Navigation target ${activeId} available.` : "No navigation targets available." };
}

export function createAccessibilityNavigationState(options = {}) {
  const targets = registerLandmarks(options.targets || options.landmarks || [], options);
  return { status: targets.length ? A11Y_NAV_STATUS.ready : A11Y_NAV_STATUS.unavailable, targets, activeId: normalizeId(options.activeId || targets[0]?.id), pendingId: "", focusedId: "", lastFocusId: "", returnFocusId: "", source: "initial", history: [], announcements: [], skipLinkVisible: false, reducedMotion: Boolean(options.reducedMotion), focusDelayMs: options.focusDelayMs ?? A11Y_NAV_LIMITS.focusDelayMs, error: "" };
}

function transition(state, patch, source, message = "") {
  const announcement = text(message).slice(0, A11Y_NAV_LIMITS.announcementLength);
  const next = { ...state, ...patch, source, announcement };
  next.announcements = announcement ? [...state.announcements, { message: announcement, source, at: Date.now() }].slice(-A11Y_NAV_LIMITS.history) : state.announcements;
  next.history = [...state.history, { activeId: next.activeId, pendingId: next.pendingId, source, at: Date.now() }].slice(-A11Y_NAV_LIMITS.history);
  return next;
}

export function showSkipLink(state) {
  return transition(state, { skipLinkVisible: true }, "skip-link", "Skip navigation is available.");
}

export function hideSkipLink(state) {
  return transition(state, { skipLinkVisible: false }, "skip-link", "");
}

export function requestNavigation(state, id, options = {}) {
  const target = normalizeId(id);
  const item = state.targets.find((candidate) => candidate.id === target);
  if (!item || item.hidden || item.available === false) return transition(state, { status: A11Y_NAV_STATUS.error, error: "Navigation target is unavailable.", pendingId: "" }, options.source || "request", "The requested destination is unavailable.");
  return transition(state, { status: A11Y_NAV_STATUS.moving, pendingId: target, returnFocusId: normalizeId(options.returnFocusId || state.lastFocusId), error: "" }, options.source || "skip-link", `Moving to ${item.label || target}.`);
}

export function focusNavigationTarget(state, id, options = {}) {
  const targetId = normalizeId(id || state.pendingId || state.activeId);
  const element = options.element || getTargetElement(targetId, options);
  if (!element) return transition(state, { status: A11Y_NAV_STATUS.unavailable, error: "Target element is not mounted.", pendingId: "" }, options.source || "focus", "The destination is not currently available.");
  const target = state.targets.find((item) => item.id === targetId);
  try {
    if (options.scroll !== false) element.scrollIntoView?.({ behavior: state.reducedMotion ? "auto" : options.behavior || "smooth", block: options.block || "start" });
    if (options.makeFocusable !== false && !element.hasAttribute?.("tabindex")) element.setAttribute?.("tabindex", "-1");
    if (isFocusable(element)) element.focus({ preventScroll: options.preventScroll !== false });
    return transition(state, { status: A11Y_NAV_STATUS.focused, activeId: targetId, pendingId: "", focusedId: targetId, lastFocusId: targetId }, options.source || "focus", `${target?.label || targetId} focused.`);
  } catch {
    return transition(state, { status: A11Y_NAV_STATUS.error, error: "Could not focus destination.", pendingId: "" }, options.source || "focus", "The destination could not receive focus.");
  }
}

export function navigateBySkipLink(state, id, options = {}) {
  const requested = requestNavigation(state, id, { ...options, source: "skip-link" });
  return focusNavigationTarget(requested, id, { ...options, source: "skip-link" });
}

export function navigateByLandmark(state, id, options = {}) {
  const requested = requestNavigation(state, id, { ...options, source: "landmark" });
  return focusNavigationTarget(requested, id, { ...options, source: "landmark" });
}

export function navigateBySection(state, id, options = {}) {
  const requested = requestNavigation(state, id, { ...options, source: "section" });
  return focusNavigationTarget(requested, id, { ...options, source: "section" });
}

export function focusFirstTarget(state, options = {}) {
  return state.targets[0] ? focusNavigationTarget(state, state.targets[0].id, options) : state;
}

export function focusLastTarget(state, options = {}) {
  const target = state.targets[state.targets.length - 1];
  return target ? focusNavigationTarget(state, target.id, options) : state;
}

export function findNextTarget(state, currentId, direction = 1) {
  const available = state.targets.filter((target) => target.available !== false && !target.hidden);
  if (!available.length) return null;
  const current = available.findIndex((target) => target.id === normalizeId(currentId));
  const next = current < 0 ? 0 : (current + direction + available.length) % available.length;
  return available[next] || null;
}

export function navigateRelative(state, direction, options = {}) {
  const target = findNextTarget(state, state.activeId, direction);
  return target ? navigateByLandmark(state, target.id, options) : transition(state, { status: A11Y_NAV_STATUS.unavailable }, "relative", "No additional navigation target is available.");
}

export function restoreNavigationFocus(state, options = {}) {
  const id = normalizeId(options.id || state.returnFocusId || state.lastFocusId);
  const element = options.element || getTargetElement(id, options);
  if (!element) return transition(state, { status: A11Y_NAV_STATUS.unavailable, returnFocusId: "" }, "restore-focus", "Focus return target is unavailable.");
  try { element.focus({ preventScroll: true }); return transition(state, { status: A11Y_NAV_STATUS.focused, returnFocusId: "", lastFocusId: id }, "restore-focus", "Focus returned to the previous control."); } catch { return transition(state, { status: A11Y_NAV_STATUS.error }, "restore-focus", "Focus could not be restored."); }
}

export function setReturnFocus(state, elementOrId) {
  const id = typeof elementOrId === "string" ? normalizeId(elementOrId) : normalizeId(elementOrId?.id || elementOrId?.getAttribute?.("data-focus-id"));
  return transition(state, { returnFocusId: id, lastFocusId: id }, "focus-origin", "");
}

export function handleNavigationKey(state, eventOrKey, options = {}) {
  const key = typeof eventOrKey === "string" ? eventOrKey : eventOrKey?.key;
  if (key === "Home") { eventOrKey?.preventDefault?.(); return focusFirstTarget(state, options); }
  if (key === "End") { eventOrKey?.preventDefault?.(); return focusLastTarget(state, options); }
  if (key === "ArrowDown" || key === "ArrowRight") { eventOrKey?.preventDefault?.(); return navigateRelative(state, 1, options); }
  if (key === "ArrowUp" || key === "ArrowLeft") { eventOrKey?.preventDefault?.(); return navigateRelative(state, -1, options); }
  if (key === "Escape") { eventOrKey?.preventDefault?.(); return restoreNavigationFocus(state, options); }
  return state;
}

export function createSkipLinkProps(targetId, options = {}) {
  const id = normalizeId(targetId);
  return { href: `#${id}`, "data-skip-target": id, "aria-label": options.label || `Skip to ${id}`, className: options.className || "sr-only focus:not-sr-only focus:absolute focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow-lg" };
}

export function createLandmarkProps(target, options = {}) {
  const normalized = normalizeTarget(target);
  const props = { id: normalized.id, role: normalized.role || LANDMARK_ROLES.region, tabIndex: options.tabIndex ?? -1, "aria-label": normalized.label, "data-navigation-target": normalized.id };
  if (normalized.description) props["aria-description"] = normalized.description;
  return props;
}

export function createHeadingProps(target, level = 2) {
  const normalized = normalizeTarget(target);
  return { id: normalized.id, "data-navigation-target": normalized.id, "aria-level": level, tabIndex: -1 };
}

export function getNavigationAnnouncement(state) {
  return state.announcement || (state.activeId ? `Current navigation target: ${state.activeId}.` : "Navigation ready.");
}

export function getNavigationActionState(state) {
  const target = state.targets.find((item) => item.id === state.activeId);
  return { canNavigate: state.targets.length > 0, canPrevious: Boolean(findNextTarget(state, state.activeId, -1)), canNext: Boolean(findNextTarget(state, state.activeId, 1)), canRestoreFocus: Boolean(state.returnFocusId || state.lastFocusId), targetAvailable: Boolean(target && target.available !== false), isMoving: state.status === A11Y_NAV_STATUS.moving };
}

export function serializeNavigationState(state) {
  return { version: 1, activeId: state.activeId, focusedId: state.focusedId, lastFocusId: state.lastFocusId, returnFocusId: state.returnFocusId, status: state.status, source: state.source, skipLinkVisible: state.skipLinkVisible };
}

export function restoreNavigationState(state, snapshot) {
  if (!snapshot || typeof snapshot !== "object") return state;
  return transition(state, { activeId: normalizeId(snapshot.activeId), focusedId: normalizeId(snapshot.focusedId), lastFocusId: normalizeId(snapshot.lastFocusId), returnFocusId: normalizeId(snapshot.returnFocusId), status: state.targets.length ? A11Y_NAV_STATUS.ready : A11Y_NAV_STATUS.unavailable, skipLinkVisible: Boolean(snapshot.skipLinkVisible) }, "restore", "Navigation state restored.");
}

export function createNavigationController(options = {}) {
  let state = createAccessibilityNavigationState(options);
  const listeners = new Set();
  const emit = (event) => listeners.forEach((listener) => { try { listener(state, event); } catch { /* isolate subscribers */ } });
  const update = (next, event) => { state = next; emit(event); return state; };
  return {
    getState: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    register(targets) { return update(registerNavigationTargets(state, targets), { type: "register" }); },
    skip(id, navOptions) { return update(navigateBySkipLink(state, id, navOptions), { type: "skip", id }); },
    landmark(id, navOptions) { return update(navigateByLandmark(state, id, navOptions), { type: "landmark", id }); },
    section(id, navOptions) { return update(navigateBySection(state, id, navOptions), { type: "section", id }); },
    key(event, navOptions) { return update(handleNavigationKey(state, event, navOptions), { type: "key", key: event?.key }); },
    focus(id, navOptions) { return update(focusNavigationTarget(state, id, navOptions), { type: "focus", id }); },
    restore(navOptions) { return update(restoreNavigationFocus(state, navOptions), { type: "restore" }); },
    setReturnFocus(target) { return update(setReturnFocus(state, target), { type: "focus-origin" }); },
    snapshot() { return serializeNavigationState(state); },
    restoreState(snapshot) { return update(restoreNavigationState(state, snapshot), { type: "restore-state" }); },
    destroy() { listeners.clear(); },
  };
}

export function createTargetAudit(state, options = {}) {
  const doc = getDocument(options);
  return state.targets.map((target) => {
    const element = getTargetElement(target.id, options);
    return { ...target, mounted: Boolean(element), focusable: isFocusable(element), hasLabel: Boolean(element?.getAttribute?.("aria-label") || target.label), roleValid: !target.role || Object.values(LANDMARK_ROLES).includes(target.role), inDocument: Boolean(element && doc?.documentElement?.contains?.(element)) };
  });
}

export function getMissingTargets(state, options = {}) {
  return createTargetAudit(state, options).filter((target) => !target.mounted);
}

export function getNavigationNotice(state) {
  if (state.status === A11Y_NAV_STATUS.unavailable) return "Some navigation destinations are unavailable right now.";
  if (state.status === A11Y_NAV_STATUS.error) return state.error || "Navigation could not be completed.";
  if (state.status === A11Y_NAV_STATUS.moving) return "Moving to the selected destination.";
  return "Use skip links and landmarks to move through the report.";
}

const accessibilityNavigation = {
  A11Y_NAV_LIMITS,
  A11Y_NAV_STATUS,
  LANDMARK_ROLES,
  NAV_TARGET_TYPES,
  createAccessibilityNavigationState,
  createHeadingProps,
  createLandmarkProps,
  createNavigationController,
  createNavigationTarget,
  createSkipLinkProps,
  createTargetAudit,
  focusNavigationTarget,
  getNavigationActionState,
  getNavigationAnnouncement,
  getNavigationNotice,
  getMissingTargets,
  handleNavigationKey,
  navigateByLandmark,
  navigateBySection,
  navigateBySkipLink,
  registerLandmarks,
  registerNavigationTargets,
  restoreNavigationFocus,
  restoreNavigationState,
  serializeNavigationState,
  setReturnFocus,
};

export default accessibilityNavigation;
