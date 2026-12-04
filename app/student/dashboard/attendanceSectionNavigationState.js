/**
 * Section navigation state machine for the URL bug report page.
 *
 * Floating section menus have more state than a simple active id: a click can
 * be pending while scrolling, the target can disappear after a render, focus
 * may need to return to the trigger, and browser history should not duplicate
 * every observer update. This module keeps those transitions predictable.
 */

export const NAVIGATION_EVENTS = Object.freeze({
  initialize: "initialize",
  register: "register",
  unregister: "unregister",
  observe: "observe",
  request: "request",
  begin: "begin",
  complete: "complete",
  cancel: "cancel",
  fail: "fail",
  focus: "focus",
  blur: "blur",
  keydown: "keydown",
  resize: "resize",
  scroll: "scroll",
  visibility: "visibility",
  restore: "restore",
  reset: "reset",
});

export const NAVIGATION_STATUS = Object.freeze({
  idle: "idle",
  ready: "ready",
  pending: "pending",
  scrolling: "scrolling",
  settled: "settled",
  focused: "focused",
  paused: "paused",
  unavailable: "unavailable",
  error: "error",
});

export const NAVIGATION_MODES = Object.freeze({
  click: "click",
  keyboard: "keyboard",
  observer: "observer",
  history: "history",
  restore: "restore",
  programmatic: "programmatic",
});

export const NAVIGATION_LIMITS = Object.freeze({
  history: 24,
  sections: 80,
  labelLength: 120,
  targetTimeoutMs: 1400,
  focusTimeoutMs: 800,
  observerSettleMs: 120,
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function timestamp() {
  return Date.now();
}

function normalizeId(value) {
  return text(value).trim().replace(/^#/, "").slice(0, 160);
}

function normalizeSection(section) {
  if (typeof section === "string") return { id: normalizeId(section), label: normalizeId(section), order: 0, available: true };
  return {
    id: normalizeId(section?.id),
    label: text(section?.label || section?.title || section?.id).slice(0, NAVIGATION_LIMITS.labelLength),
    order: Number.isFinite(section?.order) ? section.order : 0,
    available: section?.available !== false,
    disabled: Boolean(section?.disabled),
    landmark: text(section?.landmark),
  };
}

function normalizeSections(sections) {
  const map = new Map();
  (Array.isArray(sections) ? sections : []).slice(0, NAVIGATION_LIMITS.sections).forEach((section, index) => {
    const normalized = normalizeSection({ ...section, order: section?.order ?? index });
    if (normalized.id && !map.has(normalized.id)) map.set(normalized.id, normalized);
  });
  return Array.from(map.values()).sort((left, right) => left.order - right.order);
}

function availableSections(sections) {
  return normalizeSections(sections).filter((section) => section.available && !section.disabled);
}

function firstAvailable(sections) {
  return availableSections(sections)[0]?.id || "";
}

function lastAvailable(sections) {
  const list = availableSections(sections);
  return list[list.length - 1]?.id || "";
}

function indexOfSection(sections, id) {
  return availableSections(sections).findIndex((section) => section.id === normalizeId(id));
}

function sectionAt(sections, index) {
  return availableSections(sections)[index] || null;
}

function clampIndex(sections, index) {
  const list = availableSections(sections);
  if (!list.length) return -1;
  return Math.max(0, Math.min(list.length - 1, index));
}

export function createNavigationState(options = {}) {
  const sections = normalizeSections(options.sections);
  const initial = normalizeId(options.activeId) || firstAvailable(sections);
  return {
    status: sections.length ? NAVIGATION_STATUS.ready : NAVIGATION_STATUS.unavailable,
    mode: options.mode || NAVIGATION_MODES.programmatic,
    sections,
    activeId: sections.some((section) => section.id === initial) ? initial : firstAvailable(sections),
    pendingId: "",
    requestedId: "",
    focusedId: "",
    previousActiveId: "",
    lastSettledId: initial,
    error: "",
    scrollProgress: 0,
    scrollTop: 0,
    documentHeight: 0,
    viewportHeight: 0,
    isAtStart: true,
    isAtEnd: false,
    menuOpen: false,
    menuWasOpen: false,
    focusOrigin: "",
    restoreFocusId: "",
    navigationStartedAt: 0,
    lastTransitionAt: timestamp(),
    history: [],
    announcement: "",
    visibility: "visible",
    reducedMotion: Boolean(options.reducedMotion),
  };
}

function withTransition(state, patch, event) {
  return { ...state, ...patch, lastTransitionAt: timestamp(), lastEvent: event };
}

function addHistory(state, id, mode) {
  const normalized = normalizeId(id);
  if (!normalized || state.history[0]?.id === normalized) return state.history;
  return [{ id: normalized, mode, at: timestamp() }, ...state.history].slice(0, NAVIGATION_LIMITS.history);
}

function announce(state, message) {
  return text(message).slice(0, 240);
}

export function registerSections(state, sections) {
  const normalized = normalizeSections(sections);
  const activeId = normalized.some((section) => section.id === state.activeId) ? state.activeId : firstAvailable(normalized);
  return withTransition(state, { sections: normalized, activeId, status: normalized.length ? NAVIGATION_STATUS.ready : NAVIGATION_STATUS.unavailable, error: "", announcement: activeId ? `Current section: ${activeId}` : "No sections available." }, NAVIGATION_EVENTS.register);
}

export function unregisterSection(state, id) {
  const target = normalizeId(id);
  const sections = state.sections.filter((section) => section.id !== target);
  const activeId = state.activeId === target ? firstAvailable(sections) : state.activeId;
  return withTransition(state, { sections, activeId, pendingId: state.pendingId === target ? "" : state.pendingId, focusedId: state.focusedId === target ? "" : state.focusedId, status: sections.length ? NAVIGATION_STATUS.ready : NAVIGATION_STATUS.unavailable }, NAVIGATION_EVENTS.unregister);
}

export function requestSection(state, id, options = {}) {
  const target = normalizeId(id);
  const section = state.sections.find((item) => item.id === target);
  if (!section || section.disabled || !section.available) {
    return withTransition(state, { status: NAVIGATION_STATUS.error, error: `Section ${target || "target"} is unavailable.`, announcement: "The selected section is unavailable." }, NAVIGATION_EVENTS.fail);
  }
  const mode = options.mode || NAVIGATION_MODES.click;
  const shouldOpenMenu = options.openMenu !== undefined ? options.openMenu : state.menuOpen;
  return withTransition(state, { status: NAVIGATION_STATUS.pending, mode, requestedId: target, pendingId: target, navigationStartedAt: timestamp(), error: "", menuOpen: shouldOpenMenu, focusOrigin: text(options.focusOrigin), restoreFocusId: normalizeId(options.restoreFocusId), announcement: `Moving to ${section.label || target}.` }, NAVIGATION_EVENTS.request);
}

export function beginSectionNavigation(state, id, options = {}) {
  const target = normalizeId(id || state.pendingId || state.requestedId);
  if (!target || !state.sections.some((section) => section.id === target)) return withTransition(state, { status: NAVIGATION_STATUS.error, error: "Navigation target is unavailable." }, NAVIGATION_EVENTS.fail);
  return withTransition(state, { status: NAVIGATION_STATUS.scrolling, pendingId: target, requestedId: target, mode: options.mode || state.mode, navigationStartedAt: state.navigationStartedAt || timestamp(), announcement: `Scrolling to ${target}.` }, NAVIGATION_EVENTS.begin);
}

export function completeSectionNavigation(state, id, options = {}) {
  const target = normalizeId(id || state.pendingId || state.requestedId);
  if (!target) return withTransition(state, { status: NAVIGATION_STATUS.ready, pendingId: "" }, NAVIGATION_EVENTS.complete);
  const section = state.sections.find((item) => item.id === target);
  if (!section) return withTransition(state, { status: NAVIGATION_STATUS.error, error: "Completed section is unavailable." }, NAVIGATION_EVENTS.fail);
  const mode = options.mode || state.mode;
  return withTransition(state, { status: NAVIGATION_STATUS.settled, activeId: target, previousActiveId: state.activeId, lastSettledId: target, pendingId: "", requestedId: "", error: "", history: addHistory(state, target, mode), announcement: `Section ${section.label || target} selected.` }, NAVIGATION_EVENTS.complete);
}

export function cancelSectionNavigation(state, reason = "") {
  return withTransition(state, { status: state.activeId ? NAVIGATION_STATUS.ready : NAVIGATION_STATUS.unavailable, pendingId: "", requestedId: "", error: text(reason), announcement: reason || "Section navigation cancelled." }, NAVIGATION_EVENTS.cancel);
}

export function failSectionNavigation(state, error = "Section navigation failed.") {
  return withTransition(state, { status: NAVIGATION_STATUS.error, pendingId: "", requestedId: "", error: text(error).slice(0, 240), announcement: text(error).slice(0, 240) }, NAVIGATION_EVENTS.fail);
}

export function setFocusedSection(state, id, options = {}) {
  const target = normalizeId(id);
  const exists = state.sections.some((section) => section.id === target);
  return withTransition(state, { focusedId: exists ? target : "", menuOpen: options.menuOpen !== undefined ? options.menuOpen : state.menuOpen, status: exists ? NAVIGATION_STATUS.focused : state.status, focusOrigin: text(options.origin || state.focusOrigin) }, NAVIGATION_EVENTS.focus);
}

export function clearFocusedSection(state, options = {}) {
  return withTransition(state, { focusedId: "", status: options.status || (state.activeId ? NAVIGATION_STATUS.ready : state.status) }, NAVIGATION_EVENTS.blur);
}

export function openNavigationMenu(state, focusId = "") {
  return withTransition(state, { menuOpen: true, menuWasOpen: true, focusedId: normalizeId(focusId) || state.focusedId || state.activeId, status: NAVIGATION_STATUS.focused, announcement: "Section menu opened." }, NAVIGATION_EVENTS.focus);
}

export function closeNavigationMenu(state, options = {}) {
  return withTransition(state, { menuOpen: false, focusedId: options.keepFocus ? state.focusedId : "", restoreFocusId: normalizeId(options.restoreFocusId || state.focusOrigin), announcement: "Section menu closed.", status: state.activeId ? NAVIGATION_STATUS.ready : state.status }, NAVIGATION_EVENTS.blur);
}

export function moveFocus(state, direction = 1) {
  const sections = availableSections(state.sections);
  if (!sections.length) return state;
  const currentIndex = indexOfSection(sections, state.focusedId || state.activeId);
  const nextIndex = clampIndex(sections, currentIndex < 0 ? 0 : currentIndex + direction);
  const next = sectionAt(sections, nextIndex);
  return next ? setFocusedSection(state, next.id, { origin: "keyboard", menuOpen: true }) : state;
}

export function focusFirstSection(state) {
  return setFocusedSection(state, firstAvailable(state.sections), { origin: "keyboard", menuOpen: true });
}

export function focusLastSection(state) {
  return setFocusedSection(state, lastAvailable(state.sections), { origin: "keyboard", menuOpen: true });
}

export function handleNavigationKey(state, key, options = {}) {
  if (key === "ArrowDown" || key === "ArrowRight") return moveFocus(state, 1);
  if (key === "ArrowUp" || key === "ArrowLeft") return moveFocus(state, -1);
  if (key === "Home") return focusFirstSection(state);
  if (key === "End") return focusLastSection(state);
  if (key === "Escape") return closeNavigationMenu(state, { restoreFocusId: options.restoreFocusId || state.focusOrigin });
  if (key === "Enter" || key === " ") return state.focusedId ? requestSection(state, state.focusedId, { mode: NAVIGATION_MODES.keyboard, focusOrigin: options.focusOrigin }) : state;
  return state;
}

export function updateScrollMetrics(state, metrics = {}) {
  const scrollTop = Math.max(0, Number(metrics.scrollTop || 0));
  const documentHeight = Math.max(0, Number(metrics.documentHeight || 0));
  const viewportHeight = Math.max(0, Number(metrics.viewportHeight || 0));
  const denominator = Math.max(1, documentHeight - viewportHeight);
  const progress = Math.max(0, Math.min(1, scrollTop / denominator));
  const atEnd = documentHeight > 0 && scrollTop + viewportHeight >= documentHeight - Math.max(2, Number(metrics.endThreshold || 2));
  return withTransition(state, { scrollTop, documentHeight, viewportHeight, scrollProgress: progress, isAtStart: scrollTop <= 2, isAtEnd: atEnd }, NAVIGATION_EVENTS.scroll);
}

export function observeSection(state, id, options = {}) {
  const target = normalizeId(id);
  if (!state.sections.some((section) => section.id === target)) return state;
  if (state.status === NAVIGATION_STATUS.scrolling && state.pendingId && target !== state.pendingId && !options.allowCompeting) return state;
  const mode = options.mode || NAVIGATION_MODES.observer;
  return withTransition(state, { activeId: target, previousActiveId: state.activeId, lastSettledId: target, mode, status: NAVIGATION_STATUS.settled, announcement: options.announce ? `Current section: ${target}.` : state.announcement, history: options.recordHistory ? addHistory(state, target, mode) : state.history }, NAVIGATION_EVENTS.observe);
}

export function settleObservedSection(state, id, options = {}) {
  const target = normalizeId(id);
  if (state.pendingId && target === state.pendingId) return completeSectionNavigation(state, target, options);
  return observeSection(state, target, options);
}

export function pauseNavigation(state, reason = "") {
  if (![NAVIGATION_STATUS.pending, NAVIGATION_STATUS.scrolling].includes(state.status)) return state;
  return withTransition(state, { status: NAVIGATION_STATUS.paused, error: text(reason), announcement: reason || "Section navigation paused." }, NAVIGATION_EVENTS.visibility);
}

export function resumeNavigation(state) {
  if (state.status !== NAVIGATION_STATUS.paused) return state;
  return withTransition(state, { status: state.pendingId ? NAVIGATION_STATUS.scrolling : NAVIGATION_STATUS.ready, error: "", announcement: state.pendingId ? "Section navigation resumed." : state.announcement }, NAVIGATION_EVENTS.visibility);
}

export function handleVisibility(state, visibility) {
  const value = visibility === "hidden" ? "hidden" : "visible";
  if (value === "hidden") return withTransition({ ...pauseNavigation(state, "Navigation paused while the page is hidden."), visibility: value }, { visibility: value }, NAVIGATION_EVENTS.visibility);
  return withTransition({ ...resumeNavigation(state), visibility: value }, { visibility: value }, NAVIGATION_EVENTS.visibility);
}

export function restoreNavigation(state, snapshot = {}) {
  const sections = normalizeSections(snapshot.sections || state.sections);
  const activeId = sections.some((section) => section.id === normalizeId(snapshot.activeId)) ? normalizeId(snapshot.activeId) : firstAvailable(sections);
  return withTransition(state, { sections, activeId, pendingId: "", requestedId: "", focusedId: "", status: sections.length ? NAVIGATION_STATUS.ready : NAVIGATION_STATUS.unavailable, history: Array.isArray(snapshot.history) ? snapshot.history.slice(0, NAVIGATION_LIMITS.history) : state.history, announcement: activeId ? `Restored section ${activeId}.` : "Navigation restored." }, NAVIGATION_EVENTS.restore);
}

export function resetNavigationState(state, options = {}) {
  return createNavigationState({ sections: options.sections || state.sections, activeId: options.activeId || firstAvailable(state.sections), reducedMotion: state.reducedMotion });
}

export function getNavigationProgress(state) {
  const sections = availableSections(state.sections);
  const index = indexOfSection(sections, state.activeId);
  return { index: index < 0 ? 0 : index, total: sections.length, current: index < 0 ? 0 : index + 1, percentage: sections.length ? Math.round(((index + 1) / sections.length) * 100) : 0, firstId: sections[0]?.id || "", lastId: sections[sections.length - 1]?.id || "" };
}

export function getNavigationSnapshot(state) {
  return { sections: state.sections, activeId: state.activeId, history: state.history, scrollTop: state.scrollTop, scrollProgress: state.scrollProgress, visibility: state.visibility };
}

export function getNavigationAnnouncement(state) {
  return state.announcement || (state.activeId ? `Current section: ${state.activeId}.` : "No current section.");
}

export function getNavigationActionState(state) {
  const sections = availableSections(state.sections);
  const index = indexOfSection(sections, state.activeId);
  return { canPrevious: index > 0, canNext: index >= 0 && index < sections.length - 1, canFirst: sections.length > 0, canLast: sections.length > 0, canCancel: Boolean(state.pendingId), canRestoreFocus: Boolean(state.restoreFocusId), menuOpen: state.menuOpen, isBusy: [NAVIGATION_STATUS.pending, NAVIGATION_STATUS.scrolling].includes(state.status) };
}

const sectionNavigationState = {
  NAVIGATION_EVENTS,
  NAVIGATION_LIMITS,
  NAVIGATION_MODES,
  NAVIGATION_STATUS,
  beginSectionNavigation,
  cancelSectionNavigation,
  clearFocusedSection,
  closeNavigationMenu,
  completeSectionNavigation,
  createNavigationState,
  focusFirstSection,
  focusLastSection,
  getNavigationActionState,
  getNavigationAnnouncement,
  getNavigationProgress,
  getNavigationSnapshot,
  handleNavigationKey,
  handleVisibility,
  moveFocus,
  observeSection,
  openNavigationMenu,
  pauseNavigation,
  registerSections,
  requestSection,
  resetNavigationState,
  restoreNavigation,
  resumeNavigation,
  setFocusedSection,
  settleObservedSection,
  unregisterSection,
  updateScrollMetrics,
};

export default sectionNavigationState;
