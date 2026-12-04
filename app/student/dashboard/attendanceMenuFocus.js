/**
 * Focus lifecycle and dismissal helpers for report menus.
 *
 * Menus should return focus to the control that opened them, but real pages
 * also have rerenders, nested popovers, portals, pointer events, and removed
 * triggers. This module models those cases without making the menu component
 * responsible for every DOM edge case.
 */

export const DISMISS_REASONS = Object.freeze({
  escape: "escape",
  outsidePointer: "outside-pointer",
  outsideFocus: "outside-focus",
  selection: "selection",
  routeChange: "route-change",
  triggerToggle: "trigger-toggle",
  timeout: "timeout",
  unavailable: "unavailable",
  programmatic: "programmatic",
});

export const FOCUS_LIFECYCLE = Object.freeze({
  idle: "idle",
  opening: "opening",
  open: "open",
  restoring: "restoring",
  restored: "restored",
  dismissed: "dismissed",
  blocked: "blocked",
  unavailable: "unavailable",
});

export const FOCUS_LIMITS = Object.freeze({
  focusRestoreTimeoutMs: 900,
  dismissalDelayMs: 30,
  focusHistory: 12,
  selectorLength: 240,
  announcementLength: 180,
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function timestamp() {
  return Date.now();
}

function safeCall(callback, ...args) {
  try { return callback?.(...args); } catch { return undefined; }
}

function isFocusableElement(element) {
  if (!element || typeof element.focus !== "function") return false;
  if (element.disabled || element.getAttribute?.("aria-disabled") === "true") return false;
  if (element.hidden || element.getAttribute?.("aria-hidden") === "true") return false;
  return true;
}

function getActiveElement(doc) {
  try { return doc?.activeElement || null; } catch { return null; }
}

function contains(container, target) {
  try { return Boolean(container && target && (container === target || container.contains?.(target))); } catch { return false; }
}

function getDocument(options = {}) {
  return options.document || (typeof document !== "undefined" ? document : null);
}

function getWindow(options = {}) {
  return options.window || (typeof window !== "undefined" ? window : null);
}

function focusElement(element, options = {}) {
  if (!isFocusableElement(element)) return { focused: false, element: null, reason: "unavailable" };
  try {
    element.focus({ preventScroll: options.preventScroll !== false });
    return { focused: getActiveElement(getDocument(options)) === element, element, reason: "focused" };
  } catch {
    try { element.focus(); return { focused: true, element, reason: "focused" }; } catch { return { focused: false, element: null, reason: "focus-error" }; }
  }
}

function getElementIdentity(element) {
  if (!element) return "";
  return text(element.id || element.getAttribute?.("data-focus-id") || element.getAttribute?.("aria-label") || element.name || element.tagName).slice(0, FOCUS_LIMITS.selectorLength);
}

function getElementSelector(element) {
  if (!element) return "";
  if (element.id) return `#${typeof CSS !== "undefined" && CSS.escape ? CSS.escape(element.id) : element.id}`;
  const focusId = element.getAttribute?.("data-focus-id");
  if (focusId) return `[data-focus-id="${focusId}"]`;
  return "";
}

function getFocusableDescendants(container) {
  if (!container?.querySelectorAll) return [];
  try {
    return Array.from(container.querySelectorAll("button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])")).filter(isFocusableElement);
  } catch { return []; }
}

export function createFocusState(options = {}) {
  return {
    lifecycle: FOCUS_LIFECYCLE.idle,
    open: false,
    menuId: text(options.menuId || "menu"),
    triggerId: "",
    triggerSelector: "",
    triggerElement: null,
    menuElement: null,
    lastFocusedId: "",
    focusOrigin: text(options.focusOrigin || "programmatic"),
    restoreReason: "",
    dismissReason: "",
    nestedLevel: Number(options.nestedLevel || 0),
    parentMenuId: text(options.parentMenuId),
    isModal: Boolean(options.isModal),
    trapFocus: Boolean(options.trapFocus),
    inertBackground: Boolean(options.inertBackground),
    returnFocus: options.returnFocus !== false,
    restoreAttempts: 0,
    lastTransitionAt: timestamp(),
    announcement: "",
    focusHistory: [],
  };
}

function transition(state, patch, announcement = "") {
  return { ...state, ...patch, lastTransitionAt: timestamp(), announcement: text(announcement).slice(0, FOCUS_LIMITS.announcementLength) };
}

function addFocusHistory(state, element, reason) {
  const id = getElementIdentity(element);
  if (!id) return state.focusHistory;
  return [{ id, selector: getElementSelector(element), reason, at: timestamp() }, ...state.focusHistory.filter((entry) => entry.id !== id)].slice(0, FOCUS_LIMITS.focusHistory);
}

export function captureFocusOrigin(state, options = {}) {
  const doc = getDocument(options);
  const active = options.element || getActiveElement(doc);
  return transition(state, { triggerElement: active, triggerId: getElementIdentity(active), triggerSelector: getElementSelector(active), focusOrigin: options.origin || "trigger", lastFocusedId: getElementIdentity(active), focusHistory: addFocusHistory(state, active, options.origin || "trigger") }, active ? "Focus origin captured." : "No focus origin available.");
}

export function attachMenuElement(state, element) {
  return transition(state, { menuElement: element || null }, element ? "Menu element attached." : "Menu element detached.");
}

export function beginMenuOpen(state, options = {}) {
  const captured = captureFocusOrigin(state, options);
  return transition(captured, { lifecycle: FOCUS_LIFECYCLE.opening, open: true, dismissReason: "", restoreReason: "", restoreAttempts: 0, isModal: options.isModal ?? state.isModal, trapFocus: options.trapFocus ?? state.trapFocus, inertBackground: options.inertBackground ?? state.inertBackground }, "Menu opening.");
}

export function completeMenuOpen(state, options = {}) {
  const focusTarget = options.focusTarget || (state.trapFocus ? getFocusableDescendants(state.menuElement)[0] : null);
  const result = focusTarget ? focusElement(focusTarget, options) : { focused: false };
  return transition(state, { lifecycle: FOCUS_LIFECYCLE.open, open: true, lastFocusedId: getElementIdentity(focusTarget) || state.lastFocusedId }, result.focused ? "Menu opened and focus moved." : "Menu opened.");
}

export function getRestoreCandidates(state, options = {}) {
  const doc = getDocument(options);
  const candidates = [];
  if (options.preferredElement) candidates.push(options.preferredElement);
  if (state.triggerElement) candidates.push(state.triggerElement);
  if (state.triggerSelector && doc?.querySelector) {
    try { candidates.push(doc.querySelector(state.triggerSelector)); } catch { /* selector may be stale */ }
  }
  if (options.fallbackElement) candidates.push(options.fallbackElement);
  if (doc?.body) candidates.push(doc.body);
  return candidates.filter((element, index) => element && candidates.indexOf(element) === index);
}

export function restoreMenuFocus(state, options = {}) {
  if (!state.returnFocus && options.force !== true) return transition(state, { lifecycle: FOCUS_LIFECYCLE.restored, restoreReason: "disabled" }, "Focus restoration skipped.");
  const candidates = getRestoreCandidates(state, options);
  for (const candidate of candidates) {
    const result = focusElement(candidate, options);
    if (result.focused) return transition(state, { lifecycle: FOCUS_LIFECYCLE.restored, lastFocusedId: getElementIdentity(candidate), restoreReason: "focused", restoreAttempts: state.restoreAttempts + 1 }, "Focus returned to the menu trigger.");
  }
  return transition(state, { lifecycle: FOCUS_LIFECYCLE.unavailable, restoreReason: "no-focusable-target", restoreAttempts: state.restoreAttempts + 1 }, "The original focus target is unavailable.");
}

export function beginMenuDismiss(state, reason = DISMISS_REASONS.programmatic, options = {}) {
  return transition(state, { lifecycle: FOCUS_LIFECYCLE.restoring, open: false, dismissReason: reason, restoreReason: "", restoreAttempts: 0, returnFocus: options.returnFocus ?? state.returnFocus }, `Closing menu: ${reason}.`);
}

export function completeMenuDismiss(state, options = {}) {
  const next = beginMenuDismiss(state, options.reason || state.dismissReason || DISMISS_REASONS.programmatic, options);
  const restored = restoreMenuFocus(next, options);
  return transition(restored, { lifecycle: restored.lifecycle === FOCUS_LIFECYCLE.unavailable ? FOCUS_LIFECYCLE.unavailable : FOCUS_LIFECYCLE.dismissed, open: false }, restored.lifecycle === FOCUS_LIFECYCLE.unavailable ? "Menu closed." : "Menu closed and focus restored.");
}

export function dismissForEscape(state, options = {}) {
  if (!state.open && !options.force) return state;
  return completeMenuDismiss(state, { ...options, reason: DISMISS_REASONS.escape });
}

export function dismissForOutsidePointer(state, event, options = {}) {
  if (!state.open || contains(state.menuElement, event?.target) || contains(state.triggerElement, event?.target)) return state;
  return completeMenuDismiss(state, { ...options, reason: DISMISS_REASONS.outsidePointer });
}

export function dismissForOutsideFocus(state, event, options = {}) {
  if (!state.open || contains(state.menuElement, event?.target) || contains(state.triggerElement, event?.target)) return state;
  return completeMenuDismiss(state, { ...options, reason: DISMISS_REASONS.outsideFocus });
}

export function dismissForSelection(state, options = {}) {
  return completeMenuDismiss(state, { ...options, reason: DISMISS_REASONS.selection });
}

export function shouldDismissForKey(state, key) {
  return state.open && text(key) === "Escape";
}

export function shouldDismissForPointer(state, event) {
  return Boolean(state.open && event?.target && !contains(state.menuElement, event.target) && !contains(state.triggerElement, event.target));
}

export function setNestedMenu(state, options = {}) {
  return transition(state, { nestedLevel: Number(options.level ?? state.nestedLevel + 1), parentMenuId: text(options.parentMenuId), lifecycle: FOCUS_LIFECYCLE.open }, "Nested menu opened.");
}

export function closeNestedMenu(state, options = {}) {
  if (state.nestedLevel <= 0) return completeMenuDismiss(state, { ...options, reason: DISMISS_REASONS.programmatic });
  return transition(state, { nestedLevel: state.nestedLevel - 1, lifecycle: FOCUS_LIFECYCLE.open }, "Nested menu closed.");
}

export function moveFocusInsideMenu(state, direction = 1, options = {}) {
  const items = getFocusableDescendants(state.menuElement);
  if (!items.length) return state;
  const active = getActiveElement(getDocument(options));
  let index = items.indexOf(active);
  if (index < 0) index = direction > 0 ? -1 : items.length;
  const nextIndex = (index + direction + items.length) % items.length;
  const result = focusElement(items[nextIndex], options);
  return transition(state, { lastFocusedId: getElementIdentity(items[nextIndex]) }, result.focused ? "Focus moved within menu." : "Menu focus could not move.");
}

export function keepFocusWithinMenu(state, event, options = {}) {
  if (!state.open || !state.trapFocus || !state.menuElement) return state;
  const items = getFocusableDescendants(state.menuElement);
  if (!items.length || !event || event.key !== "Tab") return state;
  const active = getActiveElement(getDocument(options));
  const index = items.indexOf(active);
  if (index < 0) return state;
  if (!event.shiftKey && index === items.length - 1) { event.preventDefault?.(); focusElement(items[0], options); return transition(state, {}, "Focus wrapped to the first menu item."); }
  if (event.shiftKey && index === 0) { event.preventDefault?.(); focusElement(items[items.length - 1], options); return transition(state, {}, "Focus wrapped to the last menu item."); }
  return state;
}

export function setInertBackground(state, enabled, options = {}) {
  const doc = getDocument(options);
  const root = options.root || doc?.body;
  if (!root) return transition(state, { inertBackground: Boolean(enabled) }, "Background focus state updated.");
  try { root.setAttribute("data-menu-background-inert", enabled ? "true" : "false"); } catch { /* best effort */ }
  return transition(state, { inertBackground: Boolean(enabled) }, enabled ? "Background interaction paused." : "Background interaction restored.");
}

export function handleFocusEvent(state, event, options = {}) {
  if (!state.open) return state;
  if (contains(state.menuElement, event?.target) || contains(state.triggerElement, event?.target)) return transition(state, { lastFocusedId: getElementIdentity(event.target) }, "");
  return options.dismissOutside === false ? state : dismissForOutsideFocus(state, event, options);
}

export function handlePointerEvent(state, event, options = {}) {
  return options.dismissOutside === false ? state : dismissForOutsidePointer(state, event, options);
}

export function handleMenuKey(state, event, options = {}) {
  if (shouldDismissForKey(state, event?.key)) { event.preventDefault?.(); return dismissForEscape(state, options); }
  if (state.trapFocus && event?.key === "Tab") return keepFocusWithinMenu(state, event, options);
  if (event?.key === "ArrowDown" && state.open) { event.preventDefault?.(); return moveFocusInsideMenu(state, 1, options); }
  if (event?.key === "ArrowUp" && state.open) { event.preventDefault?.(); return moveFocusInsideMenu(state, -1, options); }
  return state;
}

export function createFocusController(options = {}) {
  let state = createFocusState(options);
  const listeners = new Set();
  let dismissalTimer = null;
  const emit = (event) => listeners.forEach((listener) => safeCall(listener, state, event));
  const update = (next, event) => { state = next; emit(event); return state; };
  const controller = {
    getState: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    attachMenu(element) { return update(attachMenuElement(state, element), { type: "attach" }); },
    open(options) { return update(completeMenuOpen(beginMenuOpen(state, options), options), { type: "open" }); },
    dismiss(reason, options) { return update(completeMenuDismiss(state, { ...options, reason }), { type: "dismiss", reason }); },
    pointer(event, options) { return update(handlePointerEvent(state, event, options), { type: "pointer" }); },
    focus(event, options) { return update(handleFocusEvent(state, event, options), { type: "focus" }); },
    key(event, options) { return update(handleMenuKey(state, event, options), { type: "key", key: event?.key }); },
    scheduleDismiss(reason = DISMISS_REASONS.timeout, options = {}) { if (dismissalTimer) clearTimeout(dismissalTimer); dismissalTimer = setTimeout(() => { dismissalTimer = null; controller.dismiss(reason, options); }, options.delayMs || FOCUS_LIMITS.dismissalDelayMs); return state; },
    restore(options) { return update(restoreMenuFocus(state, options), { type: "restore" }); },
    destroy() { if (dismissalTimer) clearTimeout(dismissalTimer); listeners.clear(); },
  };
  return controller;
}

export function getFocusDescription(state) {
  if (state.lifecycle === FOCUS_LIFECYCLE.unavailable) return "Menu closed; focus target is unavailable.";
  if (state.lifecycle === FOCUS_LIFECYCLE.restoring) return "Returning focus to the menu trigger.";
  if (state.open) return "Menu is open.";
  return "Menu is closed.";
}

export function serializeFocusState(state) {
  return { lifecycle: state.lifecycle, open: state.open, menuId: state.menuId, triggerId: state.triggerId, triggerSelector: state.triggerSelector, focusOrigin: state.focusOrigin, dismissReason: state.dismissReason, restoreReason: state.restoreReason, nestedLevel: state.nestedLevel, returnFocus: state.returnFocus, trapFocus: state.trapFocus, inertBackground: state.inertBackground, lastFocusedId: state.lastFocusedId };
}

export function restoreFocusState(state, snapshot = {}) {
  return transition(state, { ...snapshot, triggerElement: state.triggerElement, menuElement: state.menuElement, lifecycle: snapshot.open ? FOCUS_LIFECYCLE.open : FOCUS_LIFECYCLE.idle }, "Focus state restored.");
}

const menuFocusDismissal = {
  DISMISS_REASONS,
  FOCUS_LIFECYCLE,
  FOCUS_LIMITS,
  attachMenuElement,
  beginMenuDismiss,
  beginMenuOpen,
  captureFocusOrigin,
  closeNestedMenu,
  completeMenuDismiss,
  completeMenuOpen,
  createFocusController,
  createFocusState,
  dismissForEscape,
  dismissForOutsideFocus,
  dismissForOutsidePointer,
  dismissForSelection,
  getFocusDescription,
  getRestoreCandidates,
  handleFocusEvent,
  handleMenuKey,
  handlePointerEvent,
  keepFocusWithinMenu,
  moveFocusInsideMenu,
  restoreFocusState,
  restoreMenuFocus,
  serializeFocusState,
  setInertBackground,
  setNestedMenu,
};

export default menuFocusDismissal;
