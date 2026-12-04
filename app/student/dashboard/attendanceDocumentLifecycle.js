/**
 * Browser document lifecycle coordinator.
 *
 * The tester page owns timers, local drafts, navigation observers, and focus.
 * This coordinator turns browser lifecycle signals into one consistent event
 * stream and makes cleanup/snapshot behavior explicit and testable.
 */

export const LIFECYCLE_EVENTS = Object.freeze({
  initialize: "initialize",
  visibility: "visibility",
  focus: "focus",
  blur: "blur",
  online: "online",
  offline: "offline",
  pagehide: "pagehide",
  pageshow: "pageshow",
  freeze: "freeze",
  resume: "resume",
  beforeUnload: "beforeunload",
  unload: "unload",
  routeChange: "route-change",
  destroy: "destroy",
});

export const LIFECYCLE_STATUS = Object.freeze({
  server: "server",
  active: "active",
  hidden: "hidden",
  frozen: "frozen",
  background: "background",
  offline: "offline",
  restoring: "restoring",
  destroyed: "destroyed",
});

export const LIFECYCLE_LIMITS = Object.freeze({
  history: 40,
  eventMessageLength: 240,
  snapshotAgeMs: 1000 * 60 * 60 * 24,
  debounceMs: 250,
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function timestamp(clock) {
  try { return Number(clock?.() || Date.now()); } catch { return Date.now(); }
}

function getDocument(options = {}) {
  return options.document || (typeof document !== "undefined" ? document : null);
}

function getWindow(options = {}) {
  return options.window || (typeof window !== "undefined" ? window : null);
}

function getNavigator(options = {}) {
  return options.navigator || (typeof navigator !== "undefined" ? navigator : null);
}

function safeCall(callback, ...args) {
  try { return callback?.(...args); } catch { return undefined; }
}

function hasEventTarget(value) {
  return Boolean(value && typeof value.addEventListener === "function" && typeof value.removeEventListener === "function");
}

export function readEnvironment(options = {}) {
  const doc = getDocument(options);
  const win = getWindow(options);
  const nav = getNavigator(options);
  return {
    visibility: doc?.visibilityState || "visible",
    focused: doc ? doc.hasFocus?.() !== false : true,
    online: nav?.onLine !== false,
    pageHidden: Boolean(doc?.hidden),
    persisted: false,
    frozen: false,
    href: text(win?.location?.href),
    readyState: text(doc?.readyState || "loading"),
  };
}

function statusFromEnvironment(environment) {
  if (environment.frozen) return LIFECYCLE_STATUS.frozen;
  if (!environment.online) return LIFECYCLE_STATUS.offline;
  if (environment.visibility === "hidden" || environment.pageHidden) return LIFECYCLE_STATUS.hidden;
  return LIFECYCLE_STATUS.active;
}

function createHistoryEntry(type, payload, at) {
  return { type, at, visibility: payload.visibility, status: payload.status, online: payload.online, focused: payload.focused, persisted: Boolean(payload.persisted) };
}

export function createLifecycleState(options = {}) {
  const environment = readEnvironment(options);
  return {
    status: typeof window === "undefined" && !options.window ? LIFECYCLE_STATUS.server : statusFromEnvironment(environment),
    visibility: environment.visibility,
    focused: environment.focused,
    online: environment.online,
    pageHidden: environment.pageHidden,
    frozen: environment.frozen,
    persisted: environment.persisted,
    href: environment.href,
    readyState: environment.readyState,
    initializedAt: timestamp(options.clock),
    lastEventAt: timestamp(options.clock),
    lastEvent: LIFECYCLE_EVENTS.initialize,
    backgroundStartedAt: environment.visibility === "hidden" ? timestamp(options.clock) : 0,
    offlineStartedAt: environment.online ? 0 : timestamp(options.clock),
    freezeStartedAt: 0,
    transitionCount: 0,
    snapshotRequested: false,
    cleanupRequested: false,
    routeKey: text(options.routeKey),
    history: [],
    announcement: "",
  };
}

function transition(state, patch, event, options = {}, announcement = "") {
  const at = timestamp(options.clock);
  const next = { ...state, ...patch, lastEvent: event, lastEventAt: at, transitionCount: state.transitionCount + 1, announcement: text(announcement).slice(0, LIFECYCLE_LIMITS.eventMessageLength) };
  next.history = [...state.history, createHistoryEntry(event, next, at)].slice(-LIFECYCLE_LIMITS.history);
  return next;
}

export function initializeLifecycle(state, options = {}) {
  const environment = readEnvironment(options);
  return transition(state, { ...environment, status: statusFromEnvironment(environment), initializedAt: timestamp(options.clock) }, LIFECYCLE_EVENTS.initialize, options, "Document lifecycle initialized.");
}

export function handleVisibility(state, visibility, options = {}) {
  const hidden = visibility === "hidden";
  const at = timestamp(options.clock);
  if (hidden) return transition(state, { visibility: "hidden", pageHidden: true, status: state.frozen ? LIFECYCLE_STATUS.frozen : LIFECYCLE_STATUS.hidden, backgroundStartedAt: state.backgroundStartedAt || at, snapshotRequested: true }, LIFECYCLE_EVENTS.visibility, options, "Page is hidden; background work should pause.");
  return transition(state, { visibility: "visible", pageHidden: false, status: state.online ? LIFECYCLE_STATUS.active : LIFECYCLE_STATUS.offline, backgroundStartedAt: 0, snapshotRequested: false }, LIFECYCLE_EVENTS.visibility, options, "Page is visible again.");
}

export function handleFocus(state, focused, options = {}) {
  return transition(state, { focused: Boolean(focused), status: !focused && state.visibility === "hidden" ? LIFECYCLE_STATUS.hidden : state.frozen ? LIFECYCLE_STATUS.frozen : state.online ? LIFECYCLE_STATUS.active : LIFECYCLE_STATUS.offline }, focused ? LIFECYCLE_EVENTS.focus : LIFECYCLE_EVENTS.blur, options, focused ? "Page focus restored." : "Page lost focus.");
}

export function handleOnline(state, online, options = {}) {
  const at = timestamp(options.clock);
  return transition(state, { online: Boolean(online), status: online ? (state.visibility === "hidden" ? LIFECYCLE_STATUS.hidden : LIFECYCLE_STATUS.active) : LIFECYCLE_STATUS.offline, offlineStartedAt: online ? 0 : state.offlineStartedAt || at }, online ? LIFECYCLE_EVENTS.online : LIFECYCLE_EVENTS.offline, options, online ? "Connection restored." : "Connection unavailable; local recovery remains available.");
}

export function handlePageHide(state, event = {}, options = {}) {
  return transition(state, { visibility: "hidden", pageHidden: true, persisted: Boolean(event.persisted), status: event.persisted ? LIFECYCLE_STATUS.background : LIFECYCLE_STATUS.hidden, snapshotRequested: true }, LIFECYCLE_EVENTS.pagehide, options, event.persisted ? "Page moved to the back-forward cache." : "Page is leaving; local state should be saved.");
}

export function handlePageShow(state, event = {}, options = {}) {
  return transition(state, { visibility: "visible", pageHidden: false, persisted: Boolean(event.persisted), status: state.online ? LIFECYCLE_STATUS.restoring : LIFECYCLE_STATUS.offline, snapshotRequested: false }, LIFECYCLE_EVENTS.pageshow, options, event.persisted ? "Page restored from the back-forward cache." : "Page shown.");
}

export function handleFreeze(state, options = {}) {
  return transition(state, { frozen: true, status: LIFECYCLE_STATUS.frozen, freezeStartedAt: timestamp(options.clock), snapshotRequested: true }, LIFECYCLE_EVENTS.freeze, options, "Page is frozen; timers and observers should pause.");
}

export function handleResume(state, options = {}) {
  return transition(state, { frozen: false, status: state.online ? (state.visibility === "hidden" ? LIFECYCLE_STATUS.hidden : LIFECYCLE_STATUS.active) : LIFECYCLE_STATUS.offline, freezeStartedAt: 0, snapshotRequested: false }, LIFECYCLE_EVENTS.resume, options, "Page lifecycle resumed.");
}

export function handleBeforeUnload(state, options = {}) {
  return transition(state, { snapshotRequested: true, cleanupRequested: true }, LIFECYCLE_EVENTS.beforeUnload, options, "Saving local state before leaving.");
}

export function handleUnload(state, options = {}) {
  return transition(state, { snapshotRequested: true, cleanupRequested: true, status: LIFECYCLE_STATUS.destroyed }, LIFECYCLE_EVENTS.unload, options, "Page unloading.");
}

export function handleRouteChange(state, routeKey, options = {}) {
  return transition(state, { routeKey: text(routeKey), snapshotRequested: true }, LIFECYCLE_EVENTS.routeChange, options, "Report route changed; local state should be reconciled.");
}

export function getBackgroundDuration(state, options = {}) {
  if (!state.backgroundStartedAt) return 0;
  return Math.max(0, timestamp(options.clock) - state.backgroundStartedAt);
}

export function getOfflineDuration(state, options = {}) {
  if (!state.offlineStartedAt) return 0;
  return Math.max(0, timestamp(options.clock) - state.offlineStartedAt);
}

export function getFreezeDuration(state, options = {}) {
  if (!state.freezeStartedAt) return 0;
  return Math.max(0, timestamp(options.clock) - state.freezeStartedAt);
}

export function shouldPauseWork(state) {
  return state.status === LIFECYCLE_STATUS.hidden || state.status === LIFECYCLE_STATUS.frozen || state.status === LIFECYCLE_STATUS.offline || state.status === LIFECYCLE_STATUS.destroyed;
}

export function shouldSaveSnapshot(state) {
  return Boolean(state.snapshotRequested || state.status === LIFECYCLE_STATUS.hidden || state.status === LIFECYCLE_STATUS.frozen || state.status === LIFECYCLE_STATUS.destroyed);
}

export function shouldRestoreAfterLifecycle(state) {
  return state.status === LIFECYCLE_STATUS.restoring || (state.status === LIFECYCLE_STATUS.active && state.lastEvent === LIFECYCLE_EVENTS.pageshow);
}

export function getLifecycleActionState(state) {
  return { shouldPauseWork: shouldPauseWork(state), shouldSaveSnapshot: shouldSaveSnapshot(state), shouldRestore: shouldRestoreAfterLifecycle(state), isInteractive: state.status === LIFECYCLE_STATUS.active && state.focused, isOffline: !state.online, isHidden: state.visibility === "hidden", isFrozen: state.frozen };
}

export function getLifecycleAnnouncement(state) {
  return state.announcement || ({ hidden: "Page hidden.", frozen: "Page frozen.", offline: "Offline mode.", restoring: "Restoring page state.", active: "Page active.", destroyed: "Page closed." }[state.status] || "Lifecycle state updated.");
}

export function serializeLifecycleState(state, options = {}) {
  return { version: 1, savedAt: timestamp(options.clock), status: state.status, visibility: state.visibility, focused: state.focused, online: state.online, pageHidden: state.pageHidden, frozen: state.frozen, persisted: state.persisted, routeKey: state.routeKey, backgroundDuration: getBackgroundDuration(state, options), offlineDuration: getOfflineDuration(state, options), freezeDuration: getFreezeDuration(state, options) };
}

export function restoreLifecycleState(state, snapshot, options = {}) {
  if (!snapshot || typeof snapshot !== "object") return state;
  return transition(state, { ...snapshot, status: state.online ? LIFECYCLE_STATUS.restoring : LIFECYCLE_STATUS.offline, lastEvent: LIFECYCLE_EVENTS.resume, snapshotRequested: false }, LIFECYCLE_EVENTS.resume, options, "Lifecycle state restored.");
}

export function attachLifecycleListeners(controller, options = {}) {
  const doc = getDocument(options);
  const win = getWindow(options);
  const nav = getNavigator(options);
  const cleanups = [];
  const listen = (target, event, handler, opts) => { if (!hasEventTarget(target)) return; target.addEventListener(event, handler, opts); cleanups.push(() => target.removeEventListener(event, handler, opts)); };
  listen(doc, "visibilitychange", () => controller.visibility(doc.visibilityState));
  listen(doc, "focus", () => controller.focus(true));
  listen(doc, "blur", () => controller.focus(false));
  listen(doc, "freeze", () => controller.freeze());
  listen(doc, "resume", () => controller.resume());
  listen(win, "online", () => controller.online(true));
  listen(win, "offline", () => controller.online(false));
  listen(win, "pagehide", (event) => controller.pagehide(event));
  listen(win, "pageshow", (event) => controller.pageshow(event));
  listen(win, "beforeunload", () => controller.beforeUnload());
  listen(win, "unload", () => controller.unload());
  return () => cleanups.splice(0).forEach((cleanup) => cleanup());
}

export function createLifecycleController(options = {}) {
  let state = createLifecycleState(options);
  const listeners = new Set();
  let detach = null;
  const emit = (event) => listeners.forEach((listener) => { try { listener(state, event); } catch { /* isolate subscribers */ } });
  const update = (next, event) => { state = next; emit(event); return state; };
  const controller = {
    getState: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    initialize() { return update(initializeLifecycle(state, options), { type: LIFECYCLE_EVENTS.initialize }); },
    visibility(value) { return update(handleVisibility(state, value, options), { type: LIFECYCLE_EVENTS.visibility, value }); },
    focus(value) { return update(handleFocus(state, value, options), { type: value ? LIFECYCLE_EVENTS.focus : LIFECYCLE_EVENTS.blur }); },
    online(value) { return update(handleOnline(state, value, options), { type: value ? LIFECYCLE_EVENTS.online : LIFECYCLE_EVENTS.offline }); },
    pagehide(event) { return update(handlePageHide(state, event, options), { type: LIFECYCLE_EVENTS.pagehide }); },
    pageshow(event) { return update(handlePageShow(state, event, options), { type: LIFECYCLE_EVENTS.pageshow }); },
    freeze() { return update(handleFreeze(state, options), { type: LIFECYCLE_EVENTS.freeze }); },
    resume() { return update(handleResume(state, options), { type: LIFECYCLE_EVENTS.resume }); },
    beforeUnload() { return update(handleBeforeUnload(state, options), { type: LIFECYCLE_EVENTS.beforeUnload }); },
    unload() { return update(handleUnload(state, options), { type: LIFECYCLE_EVENTS.unload }); },
    route(routeKey) { return update(handleRouteChange(state, routeKey, options), { type: LIFECYCLE_EVENTS.routeChange }); },
    attach() { if (!detach) detach = attachLifecycleListeners(controller, options); return detach; },
    detach() { if (detach) detach(); detach = null; },
    destroy() { controller.detach(); state = handleUnload(state, options); listeners.clear(); },
  };
  return controller;
}

export function createLifecycleSnapshot(state, options = {}) {
  return { ...serializeLifecycleState(state, options), routeKey: state.routeKey, status: state.status, history: state.history.slice(-10) };
}

export function isLifecycleSnapshotFresh(snapshot, options = {}) {
  const savedAt = Number(snapshot?.savedAt || 0);
  return Boolean(savedAt && timestamp(options.clock) - savedAt <= (options.maxAgeMs || LIFECYCLE_LIMITS.snapshotAgeMs));
}

export function getLifecycleNotice(state) {
  if (state.status === LIFECYCLE_STATUS.offline) return "You are offline. Local report recovery remains available.";
  if (state.status === LIFECYCLE_STATUS.hidden || state.status === LIFECYCLE_STATUS.frozen) return "Background work is paused while the page is inactive.";
  if (state.status === LIFECYCLE_STATUS.restoring) return "Restoring the report page state.";
  if (state.snapshotRequested) return "Local changes are ready to be saved.";
  return "Page lifecycle is active.";
}

const documentLifecycle = {
  LIFECYCLE_EVENTS,
  LIFECYCLE_LIMITS,
  LIFECYCLE_STATUS,
  attachLifecycleListeners,
  createLifecycleController,
  createLifecycleSnapshot,
  createLifecycleState,
  getLifecycleActionState,
  getLifecycleAnnouncement,
  getLifecycleNotice,
  handleBeforeUnload,
  handleFocus,
  handleFreeze,
  handleOnline,
  handlePageHide,
  handlePageShow,
  handleResume,
  handleRouteChange,
  handleUnload,
  handleVisibility,
  initializeLifecycle,
  isLifecycleSnapshotFresh,
  restoreLifecycleState,
  serializeLifecycleState,
  shouldPauseWork,
  shouldSaveSnapshot,
};

export default documentLifecycle;
