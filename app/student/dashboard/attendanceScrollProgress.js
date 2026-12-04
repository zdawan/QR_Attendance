/**
 * Accurate scroll progress and end detection.
 *
 * Scroll percentage is affected by fractional pixels, browser chrome, dynamic
 * content, nested containers, and late-loading media. This module centralizes
 * measurement and uses a single snapshot shape for UI and tests.
 */

export const SCROLL_STATUS = Object.freeze({
  idle: "idle",
  ready: "ready",
  scrolling: "scrolling",
  atStart: "at-start",
  atEnd: "at-end",
  unavailable: "unavailable",
});

export const SCROLL_SOURCES = Object.freeze({
  window: "window",
  element: "element",
  document: "document",
  observer: "observer",
  restore: "restore",
});

export const SCROLL_LIMITS = Object.freeze({
  endThresholdPx: 2,
  startThresholdPx: 2,
  minimumRangePx: 1,
  progressPrecision: 4,
  historyLimit: 30,
  resizeDebounceMs: 80,
  scrollDebounceMs: 16,
});

function number(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function round(value, precision = SCROLL_LIMITS.progressPrecision) {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

function getWindow(options = {}) {
  return options.window || (typeof window !== "undefined" ? window : null);
}

function getDocument(options = {}) {
  return options.document || (typeof document !== "undefined" ? document : null);
}

function getTarget(options = {}) {
  return options.target || getWindow(options) || getDocument(options)?.documentElement || null;
}

function readWindowMetrics(win, doc) {
  const root = doc?.documentElement;
  const body = doc?.body;
  const viewportHeight = number(win?.innerHeight || root?.clientHeight);
  const viewportWidth = number(win?.innerWidth || root?.clientWidth);
  const documentHeight = Math.max(number(root?.scrollHeight), number(root?.offsetHeight), number(body?.scrollHeight), number(body?.offsetHeight), viewportHeight);
  const scrollTop = Math.max(number(win?.scrollY), number(win?.pageYOffset), number(root?.scrollTop), number(body?.scrollTop));
  const scrollLeft = Math.max(number(win?.scrollX), number(win?.pageXOffset), number(root?.scrollLeft), number(body?.scrollLeft));
  return { scrollTop, scrollLeft, viewportHeight, viewportWidth, documentHeight, documentWidth: Math.max(number(root?.scrollWidth), number(body?.scrollWidth), viewportWidth) };
}

function readElementMetrics(element) {
  if (!element) return { scrollTop: 0, scrollLeft: 0, viewportHeight: 0, viewportWidth: 0, documentHeight: 0, documentWidth: 0 };
  return { scrollTop: number(element.scrollTop), scrollLeft: number(element.scrollLeft), viewportHeight: number(element.clientHeight), viewportWidth: number(element.clientWidth), documentHeight: Math.max(number(element.scrollHeight), number(element.clientHeight)), documentWidth: Math.max(number(element.scrollWidth), number(element.clientWidth)) };
}

export function measureScroll(options = {}) {
  const win = getWindow(options);
  const doc = getDocument(options);
  const target = getTarget(options);
  const isWindow = !target || target === win || target === doc || target === doc?.documentElement;
  const metrics = isWindow ? readWindowMetrics(win, doc) : readElementMetrics(target);
  return { ...metrics, source: isWindow ? SCROLL_SOURCES.window : SCROLL_SOURCES.element, available: Boolean(target || win || doc), measuredAt: Date.now() };
}

export function calculateScrollProgress(metrics = {}, options = {}) {
  const startThresholdPx = number(options.startThresholdPx, SCROLL_LIMITS.startThresholdPx);
  const endThresholdPx = number(options.endThresholdPx, SCROLL_LIMITS.endThresholdPx);
  const scrollTop = Math.max(0, number(metrics.scrollTop));
  const viewportHeight = Math.max(0, number(metrics.viewportHeight));
  const documentHeight = Math.max(0, number(metrics.documentHeight));
  const range = Math.max(0, documentHeight - viewportHeight);
  const hasScrollableRange = range > SCROLL_LIMITS.minimumRangePx;
  const rawProgress = hasScrollableRange ? scrollTop / range : scrollTop > startThresholdPx ? 1 : 0;
  const progress = round(clamp(rawProgress));
  const distanceFromEnd = Math.max(0, documentHeight - (scrollTop + viewportHeight));
  const atStart = scrollTop <= startThresholdPx;
  const atEnd = !hasScrollableRange || distanceFromEnd <= endThresholdPx || progress >= 1;
  return { progress, percentage: Math.round(progress * 100), rawProgress, scrollTop, viewportHeight, documentHeight, range, distanceFromEnd, atStart, atEnd, hasScrollableRange, direction: "idle" };
}

export function compareScrollPositions(previous, next) {
  const previousTop = number(previous?.scrollTop);
  const nextTop = number(next?.scrollTop);
  return { delta: nextTop - previousTop, direction: nextTop > previousTop ? "down" : nextTop < previousTop ? "up" : "idle", changed: nextTop !== previousTop, crossedStart: Boolean(previous?.atStart !== next?.atStart), crossedEnd: Boolean(previous?.atEnd !== next?.atEnd), progressDelta: number(next?.progress) - number(previous?.progress) };
}

export function createScrollSnapshot(metrics = {}, previous = null, options = {}) {
  const progress = calculateScrollProgress(metrics, options);
  const comparison = compareScrollPositions(previous || {}, progress);
  return { ...progress, ...comparison, source: metrics.source || SCROLL_SOURCES.window, measuredAt: metrics.measuredAt || Date.now(), status: !metrics.available && metrics.available !== undefined ? SCROLL_STATUS.unavailable : progress.atEnd ? SCROLL_STATUS.atEnd : progress.atStart ? SCROLL_STATUS.atStart : comparison.changed ? SCROLL_STATUS.scrolling : SCROLL_STATUS.ready };
}

export function createScrollState(options = {}) {
  const metrics = measureScroll(options);
  return { ...createScrollSnapshot(metrics, null, options), target: options.target || null, options: { endThresholdPx: options.endThresholdPx ?? SCROLL_LIMITS.endThresholdPx, startThresholdPx: options.startThresholdPx ?? SCROLL_LIMITS.startThresholdPx }, history: [], resizeCount: 0, scrollCount: 0, lastStableAt: Date.now(), lastEndAt: 0, lastStartAt: 0 };
}

function withHistory(state, patch, event, options = {}) {
  const next = { ...state, ...patch, lastEvent: event, updatedAt: Date.now() };
  const entry = { event, at: next.updatedAt, progress: next.progress, scrollTop: next.scrollTop, atEnd: next.atEnd, atStart: next.atStart, source: next.source };
  next.history = [...state.history, entry].slice(-SCROLL_LIMITS.historyLimit);
  return next;
}

export function updateScrollState(state, metrics, event = SCROLL_SOURCES.scroll, options = {}) {
  const snapshot = createScrollSnapshot(metrics, state, { ...state.options, ...options });
  const crossedEnd = !state.atEnd && snapshot.atEnd;
  const crossedStart = !state.atStart && snapshot.atStart;
  return withHistory(state, { ...snapshot, scrollCount: state.scrollCount + (event === SCROLL_SOURCES.window || event === SCROLL_SOURCES.element ? 1 : 0), lastEndAt: crossedEnd ? Date.now() : state.lastEndAt, lastStartAt: crossedStart ? Date.now() : state.lastStartAt, lastStableAt: snapshot.changed ? state.lastStableAt : Date.now() }, event, options);
}

export function updateFromMeasurement(state, options = {}) {
  return updateScrollState(state, measureScroll(options), options.source || SCROLL_SOURCES.observer, options);
}

export function updateOnScroll(state, event = {}, options = {}) {
  const target = options.target || event.currentTarget || event.target;
  const metrics = target && target !== getWindow(options) ? readElementMetrics(target) : measureScroll(options);
  return updateScrollState(state, metrics, target ? SCROLL_SOURCES.element : SCROLL_SOURCES.window, options);
}

export function updateOnResize(state, options = {}) {
  return withHistory(updateFromMeasurement(state, { ...options, source: SCROLL_SOURCES.observer }), { resizeCount: state.resizeCount + 1 }, SCROLL_SOURCES.observer, options);
}

export function getScrollProgress(state) {
  return { progress: state.progress, percentage: state.percentage, remainingPercentage: Math.max(0, 100 - state.percentage), atStart: state.atStart, atEnd: state.atEnd, distanceFromEnd: state.distanceFromEnd, direction: state.direction, status: state.status };
}

export function isAtDocumentEnd(state, options = {}) {
  return Boolean(state?.atEnd || calculateScrollProgress(state, options).atEnd);
}

export function isAtDocumentStart(state, options = {}) {
  return Boolean(state?.atStart || calculateScrollProgress(state, options).atStart);
}

export function getScrollStatusLabel(state) {
  if (!state || state.status === SCROLL_STATUS.unavailable) return "Scroll progress unavailable";
  if (state.atEnd) return "End of report reached";
  if (state.atStart) return "Beginning of report";
  return `${state.percentage}% of report reviewed`;
}

export function getScrollAnnouncement(state, options = {}) {
  if (!state) return "";
  if (state.atEnd && !options.repeatEnd) return "End of report reached.";
  if (state.atStart && !options.repeatStart) return "Beginning of report.";
  return `${state.percentage}% of report reviewed.`;
}

export function shouldAnnounceScroll(state, previous, options = {}) {
  if (!state) return false;
  if (state.atEnd && !previous?.atEnd) return true;
  if (state.atStart && !previous?.atStart) return true;
  const step = number(options.stepPercentage, 10);
  return Math.floor(number(state.percentage) / step) !== Math.floor(number(previous?.percentage) / step);
}

export function getScrollActionState(state) {
  return { canScrollTop: !state.atStart, canScrollBottom: !state.atEnd, isScrollable: state.hasScrollableRange, showTopControl: !state.atStart, showEndControl: !state.atEnd, progressVisible: state.hasScrollableRange || state.progress > 0 };
}

export function scrollToPosition(target, position, options = {}) {
  if (!target) return { moved: false, reason: "target-unavailable" };
  const behavior = options.reducedMotion ? "auto" : options.behavior || "smooth";
  try {
    if (typeof target.scrollTo === "function") { target.scrollTo({ top: position, left: options.left || 0, behavior }); return { moved: true, position, behavior }; }
    target.scrollTop = position;
    return { moved: true, position, behavior: "instant" };
  } catch { return { moved: false, reason: "scroll-error" }; }
}

export function scrollToTop(options = {}) {
  const target = getTarget(options);
  return scrollToPosition(target, 0, options);
}

export function scrollToEnd(options = {}) {
  const metrics = measureScroll(options);
  return scrollToPosition(getTarget(options), Math.max(0, metrics.documentHeight - metrics.viewportHeight), options);
}

export function scrollToElement(element, options = {}) {
  if (!element) return { moved: false, reason: "element-unavailable" };
  try { element.scrollIntoView({ behavior: options.reducedMotion ? "auto" : options.behavior || "smooth", block: options.block || "start", inline: options.inline || "nearest" }); return { moved: true, behavior: options.reducedMotion ? "auto" : options.behavior || "smooth" }; } catch { return { moved: false, reason: "scroll-error" }; }
}

export function serializeScrollState(state) {
  return { progress: state.progress, percentage: state.percentage, scrollTop: state.scrollTop, documentHeight: state.documentHeight, viewportHeight: state.viewportHeight, atStart: state.atStart, atEnd: state.atEnd, direction: state.direction, source: state.source, measuredAt: state.measuredAt };
}

export function restoreScrollState(state, snapshot, options = {}) {
  if (!snapshot) return state;
  const metrics = { ...snapshot, measuredAt: Date.now(), source: SCROLL_SOURCES.restore, available: true };
  return updateScrollState(state, metrics, SCROLL_SOURCES.restore, options);
}

export function createScrollController(options = {}) {
  let state = createScrollState(options);
  let scrollTimer = null;
  let resizeTimer = null;
  let cleanups = [];
  const listeners = new Set();
  const emit = (event) => listeners.forEach((listener) => { try { listener(state, event); } catch { /* isolate subscribers */ } });
  const update = (next, event) => { state = next; emit(event); return state; };
  const controller = {
    getState: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    measure(measureOptions) { return update(updateFromMeasurement(state, { ...options, ...measureOptions }), { type: "measure" }); },
    scroll(event) { return update(updateOnScroll(state, event, { ...options, target: event?.currentTarget || options.target }), { type: "scroll" }); },
    resize() { return update(updateOnResize(state, options), { type: "resize" }); },
    scheduleScroll(event, delay = options.scrollDebounceMs || SCROLL_LIMITS.scrollDebounceMs) { if (scrollTimer) clearTimeout(scrollTimer); scrollTimer = setTimeout(() => { scrollTimer = null; controller.scroll(event); }, delay); return state; },
    scheduleResize(delay = options.resizeDebounceMs || SCROLL_LIMITS.resizeDebounceMs) { if (resizeTimer) clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { resizeTimer = null; controller.resize(); }, delay); return state; },
    top(scrollOptions) { return scrollToTop({ ...options, ...scrollOptions }); },
    end(scrollOptions) { return scrollToEnd({ ...options, ...scrollOptions }); },
    element(element, scrollOptions) { return scrollToElement(element, { ...options, ...scrollOptions }); },
    restore(snapshot, restoreOptions) { return update(restoreScrollState(state, snapshot, { ...options, ...restoreOptions }), { type: "restore" }); },
    attach(target = getTarget(options)) { const win = getWindow(options); const resizeTarget = win || target; const onScroll = (event) => controller.scheduleScroll(event); const onResize = () => controller.scheduleResize(); try { target?.addEventListener?.("scroll", onScroll, { passive: true }); resizeTarget?.addEventListener?.("resize", onResize); cleanups = [() => target?.removeEventListener?.("scroll", onScroll), () => resizeTarget?.removeEventListener?.("resize", onResize)]; } catch { cleanups = []; } return () => controller.detach(); },
    detach() { cleanups.splice(0).forEach((cleanup) => { try { cleanup(); } catch { /* cleanup isolation */ } }); if (scrollTimer) clearTimeout(scrollTimer); if (resizeTimer) clearTimeout(resizeTimer); scrollTimer = null; resizeTimer = null; },
    destroy() { controller.detach(); listeners.clear(); },
  };
  return controller;
}

export function observeContentResize(controller, element, options = {}) {
  if (!element || typeof ResizeObserver === "undefined") return () => {};
  const observer = new ResizeObserver(() => controller.resize());
  try { observer.observe(element); } catch { return () => {}; }
  return () => observer.disconnect();
}

export function observeContentMutations(controller, element, options = {}) {
  if (!element || typeof MutationObserver === "undefined") return () => {};
  const observer = new MutationObserver(() => controller.resize());
  try { observer.observe(element, { childList: true, subtree: true, attributes: Boolean(options.attributes) }); } catch { return () => {}; }
  return () => observer.disconnect();
}

export function getScrollDebugInfo(state) {
  return { status: state.status, percentage: state.percentage, scrollTop: state.scrollTop, range: state.range, distanceFromEnd: state.distanceFromEnd, atStart: state.atStart, atEnd: state.atEnd, direction: state.direction, source: state.source, scrollCount: state.scrollCount, resizeCount: state.resizeCount, historyLength: state.history.length };
}

const scrollProgress = {
  SCROLL_LIMITS,
  SCROLL_SOURCES,
  SCROLL_STATUS,
  calculateScrollProgress,
  compareScrollPositions,
  createScrollController,
  createScrollSnapshot,
  createScrollState,
  getScrollActionState,
  getScrollAnnouncement,
  getScrollDebugInfo,
  getScrollProgress,
  getScrollStatusLabel,
  isAtDocumentEnd,
  isAtDocumentStart,
  measureScroll,
  observeContentMutations,
  observeContentResize,
  restoreScrollState,
  scrollToElement,
  scrollToEnd,
  scrollToPosition,
  scrollToTop,
  serializeScrollState,
  shouldAnnounceScroll,
  updateFromMeasurement,
  updateOnResize,
  updateOnScroll,
  updateScrollState,
};

export default scrollProgress;
