/**
 * Pause-aware navigation countdown controller.
 *
 * Countdown UI is easy to make inaccurate when a tab is hidden, a browser
 * throttles timers, or the user pauses to inspect a section. This module uses
 * timestamps as the source of truth and treats interval callbacks as display
 * updates only.
 */

export const COUNTDOWN_STATUS = Object.freeze({
  idle: "idle",
  running: "running",
  paused: "paused",
  completed: "completed",
  cancelled: "cancelled",
  expired: "expired",
  hidden: "hidden",
  blocked: "blocked",
});

export const COUNTDOWN_REASONS = Object.freeze({
  user: "user",
  visibility: "visibility",
  blur: "blur",
  focus: "focus",
  navigation: "navigation",
  timeout: "timeout",
  restored: "restored",
  reset: "reset",
  system: "system",
});

export const COUNTDOWN_LIMITS = Object.freeze({
  minimumDurationMs: 100,
  maximumDurationMs: 1000 * 60 * 60,
  tickMs: 250,
  announcementIntervalMs: 1000,
  historyLimit: 24,
  maxLabelLength: 120,
});

function number(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function currentTime(clock) {
  try { return number(clock?.(), Date.now()); } catch { return Date.now(); }
}

function clampDuration(value) {
  return Math.min(COUNTDOWN_LIMITS.maximumDurationMs, Math.max(COUNTDOWN_LIMITS.minimumDurationMs, number(value, COUNTDOWN_LIMITS.minimumDurationMs)));
}

function clampRemaining(value, duration) {
  return Math.min(duration, Math.max(0, number(value, duration)));
}

function formatTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function createHistoryEntry(type, reason, at, remaining) {
  return { type, reason, at, remainingMs: Math.max(0, remaining) };
}

export function createCountdownState(options = {}) {
  const durationMs = clampDuration(options.durationMs || options.duration || 10000);
  const initialRemaining = clampRemaining(options.remainingMs ?? durationMs, durationMs);
  return {
    status: options.autoStart ? COUNTDOWN_STATUS.running : COUNTDOWN_STATUS.idle,
    reason: "",
    label: text(options.label || "Navigation countdown").slice(0, COUNTDOWN_LIMITS.maxLabelLength),
    durationMs,
    remainingMs: initialRemaining,
    elapsedMs: Math.max(0, durationMs - initialRemaining),
    startedAt: options.autoStart ? currentTime(options.clock) : 0,
    lastUpdatedAt: currentTime(options.clock),
    pausedAt: 0,
    pauseCount: 0,
    tickCount: 0,
    lastAnnouncementAt: 0,
    lastAnnouncementSecond: Math.ceil(initialRemaining / 1000),
    visibility: options.visibility || "visible",
    hasFocus: options.hasFocus !== false,
    pauseOnHidden: options.pauseOnHidden !== false,
    pauseOnBlur: options.pauseOnBlur === true,
    reducedMotion: Boolean(options.reducedMotion),
    history: [],
    error: "",
  };
}

function transition(state, patch, type, reason = "", clock) {
  const at = currentTime(clock);
  const history = type ? [...state.history, createHistoryEntry(type, reason, at, patch.remainingMs ?? state.remainingMs)].slice(-COUNTDOWN_LIMITS.historyLimit) : state.history;
  return { ...state, ...patch, reason, lastUpdatedAt: at, history };
}

function computeRemaining(state, at) {
  if (state.status !== COUNTDOWN_STATUS.running || !state.startedAt) return state.remainingMs;
  const elapsed = Math.max(0, at - state.lastUpdatedAt);
  return clampRemaining(state.remainingMs - elapsed, state.durationMs);
}

function finalizeIfNeeded(state, remaining, clock) {
  if (remaining > 0) return transition(state, { remainingMs: remaining, elapsedMs: state.durationMs - remaining }, "tick", "", clock);
  return transition(state, { status: COUNTDOWN_STATUS.completed, remainingMs: 0, elapsedMs: state.durationMs, reason: COUNTDOWN_REASONS.timeout }, "complete", COUNTDOWN_REASONS.timeout, clock);
}

export function startCountdown(state, options = {}) {
  const at = currentTime(options.clock);
  if (state.status === COUNTDOWN_STATUS.completed || state.status === COUNTDOWN_STATUS.cancelled || options.restart) {
    const reset = resetCountdown(state, { ...options, reason: COUNTDOWN_REASONS.reset });
    return transition(reset, { status: COUNTDOWN_STATUS.running, startedAt: at, lastUpdatedAt: at, reason: "" }, "start", options.reason || "", options.clock);
  }
  if (state.status === COUNTDOWN_STATUS.running) return state;
  return transition(state, { status: COUNTDOWN_STATUS.running, startedAt: at, lastUpdatedAt: at, pausedAt: 0, reason: "", error: "" }, "start", options.reason || "", options.clock);
}

export function tickCountdown(state, options = {}) {
  const at = currentTime(options.clock);
  if (![COUNTDOWN_STATUS.running].includes(state.status)) return state;
  const remaining = computeRemaining(state, at);
  return finalizeIfNeeded(state, remaining, options.clock);
}

export function pauseCountdown(state, reason = COUNTDOWN_REASONS.user, options = {}) {
  if (state.status !== COUNTDOWN_STATUS.running) return state;
  const at = currentTime(options.clock);
  const remaining = computeRemaining(state, at);
  return transition(state, { status: COUNTDOWN_STATUS.paused, remainingMs: remaining, elapsedMs: state.durationMs - remaining, pausedAt: at, pauseCount: state.pauseCount + 1 }, "pause", reason, options.clock);
}

export function resumeCountdown(state, options = {}) {
  if (![COUNTDOWN_STATUS.paused, COUNTDOWN_STATUS.hidden].includes(state.status)) return state;
  const at = currentTime(options.clock);
  return transition(state, { status: COUNTDOWN_STATUS.running, startedAt: at, lastUpdatedAt: at, pausedAt: 0, reason: "" }, "resume", options.reason || COUNTDOWN_REASONS.user, options.clock);
}

export function cancelCountdown(state, reason = COUNTDOWN_REASONS.user, options = {}) {
  const at = currentTime(options.clock);
  const remaining = state.status === COUNTDOWN_STATUS.running ? computeRemaining(state, at) : state.remainingMs;
  return transition(state, { status: COUNTDOWN_STATUS.cancelled, remainingMs: remaining, elapsedMs: state.durationMs - remaining, pausedAt: 0 }, "cancel", reason, options.clock);
}

export function resetCountdown(state, options = {}) {
  const durationMs = clampDuration(options.durationMs || state.durationMs);
  const at = currentTime(options.clock);
  return transition(state, { status: COUNTDOWN_STATUS.idle, durationMs, remainingMs: durationMs, elapsedMs: 0, startedAt: 0, pausedAt: 0, pauseCount: 0, tickCount: 0, lastUpdatedAt: at, lastAnnouncementAt: 0, lastAnnouncementSecond: Math.ceil(durationMs / 1000), reason: options.reason || COUNTDOWN_REASONS.reset, error: "" }, "reset", options.reason || COUNTDOWN_REASONS.reset, options.clock);
}

export function handleVisibilityChange(state, visibility, options = {}) {
  const hidden = visibility === "hidden";
  if (hidden) {
    if (state.pauseOnHidden && state.status === COUNTDOWN_STATUS.running) return transition(pauseCountdown(state, COUNTDOWN_REASONS.visibility, options), { status: COUNTDOWN_STATUS.hidden, visibility: "hidden" }, "hide", COUNTDOWN_REASONS.visibility, options.clock);
    return transition(state, { visibility: "hidden" }, "visibility", COUNTDOWN_REASONS.visibility, options.clock);
  }
  const visibleState = transition(state, { visibility: "visible" }, "visibility", COUNTDOWN_REASONS.visibility, options.clock);
  return visibleState.status === COUNTDOWN_STATUS.hidden ? resumeCountdown(visibleState, { ...options, reason: COUNTDOWN_REASONS.visibility }) : visibleState;
}

export function handleFocusChange(state, focused, options = {}) {
  if (!focused && state.pauseOnBlur && state.status === COUNTDOWN_STATUS.running) return pauseCountdown({ ...state, hasFocus: false }, COUNTDOWN_REASONS.blur, options);
  if (focused && !state.hasFocus && state.status === COUNTDOWN_STATUS.paused && state.reason === COUNTDOWN_REASONS.blur) return resumeCountdown({ ...state, hasFocus: true }, { ...options, reason: COUNTDOWN_REASONS.focus });
  return transition(state, { hasFocus: Boolean(focused) }, "focus", focused ? COUNTDOWN_REASONS.focus : COUNTDOWN_REASONS.blur, options.clock);
}

export function updateCountdownOptions(state, options = {}) {
  const durationMs = options.durationMs ? clampDuration(options.durationMs) : state.durationMs;
  const remainingMs = options.durationMs ? clampRemaining(state.remainingMs + (durationMs - state.durationMs), durationMs) : state.remainingMs;
  return transition(state, { durationMs, remainingMs, pauseOnHidden: options.pauseOnHidden ?? state.pauseOnHidden, pauseOnBlur: options.pauseOnBlur ?? state.pauseOnBlur, reducedMotion: options.reducedMotion ?? state.reducedMotion, label: options.label ? text(options.label).slice(0, COUNTDOWN_LIMITS.maxLabelLength) : state.label }, "options", COUNTDOWN_REASONS.system, options.clock);
}

export function getCountdownProgress(state, options = {}) {
  const remaining = state.status === COUNTDOWN_STATUS.running ? computeRemaining(state, currentTime(options.clock)) : state.remainingMs;
  const elapsed = state.durationMs - remaining;
  return { remainingMs: remaining, elapsedMs: elapsed, percentage: state.durationMs ? Math.round((elapsed / state.durationMs) * 100) : 0, remainingSeconds: Math.ceil(remaining / 1000), elapsedSeconds: Math.floor(elapsed / 1000), formattedRemaining: formatTime(remaining), formattedElapsed: formatTime(elapsed), completed: remaining <= 0, paused: state.status === COUNTDOWN_STATUS.paused || state.status === COUNTDOWN_STATUS.hidden, running: state.status === COUNTDOWN_STATUS.running };
}

export function shouldAnnounceCountdown(state, options = {}) {
  const at = currentTime(options.clock);
  const progress = getCountdownProgress(state, options);
  if (state.status !== COUNTDOWN_STATUS.running && state.status !== COUNTDOWN_STATUS.paused) return false;
  if (at - state.lastAnnouncementAt < (options.intervalMs || COUNTDOWN_LIMITS.announcementIntervalMs)) return false;
  return progress.remainingSeconds !== state.lastAnnouncementSecond;
}

export function createCountdownAnnouncement(state, options = {}) {
  const progress = getCountdownProgress(state, options);
  if (state.status === COUNTDOWN_STATUS.completed) return `${state.label} completed.`;
  if (state.status === COUNTDOWN_STATUS.cancelled) return `${state.label} cancelled.`;
  if (state.status === COUNTDOWN_STATUS.paused || state.status === COUNTDOWN_STATUS.hidden) return `${state.label} paused with ${progress.formattedRemaining} remaining.`;
  if (state.status === COUNTDOWN_STATUS.running) return `${state.label}: ${progress.formattedRemaining} remaining.`;
  return `${state.label} ready.`;
}

export function markAnnouncement(state, options = {}) {
  const progress = getCountdownProgress(state, options);
  return transition(state, { lastAnnouncementAt: currentTime(options.clock), lastAnnouncementSecond: progress.remainingSeconds }, "announce", COUNTDOWN_REASONS.system, options.clock);
}

export function restoreCountdown(snapshot, options = {}) {
  const base = createCountdownState({ ...snapshot, autoStart: false, clock: options.clock });
  const at = currentTime(options.clock);
  if (snapshot?.status === COUNTDOWN_STATUS.running && options.resume !== false) return transition(base, { status: COUNTDOWN_STATUS.running, startedAt: at, lastUpdatedAt: at }, "restore", COUNTDOWN_REASONS.restored, options.clock);
  return transition(base, { status: snapshot?.status || COUNTDOWN_STATUS.idle, lastUpdatedAt: at }, "restore", COUNTDOWN_REASONS.restored, options.clock);
}

export function serializeCountdown(state, options = {}) {
  const progress = getCountdownProgress(state, options);
  return { status: state.status, reason: state.reason, label: state.label, durationMs: state.durationMs, remainingMs: progress.remainingMs, elapsedMs: progress.elapsedMs, pauseCount: state.pauseCount, visibility: state.visibility, hasFocus: state.hasFocus, pauseOnHidden: state.pauseOnHidden, pauseOnBlur: state.pauseOnBlur, reducedMotion: state.reducedMotion, savedAt: currentTime(options.clock) };
}

export function isCountdownActive(state) {
  return state.status === COUNTDOWN_STATUS.running || state.status === COUNTDOWN_STATUS.paused || state.status === COUNTDOWN_STATUS.hidden;
}

export function canResumeCountdown(state) {
  return state.status === COUNTDOWN_STATUS.paused || state.status === COUNTDOWN_STATUS.hidden;
}

export function getCountdownActionState(state) {
  return { canStart: state.status === COUNTDOWN_STATUS.idle || state.status === COUNTDOWN_STATUS.cancelled || state.status === COUNTDOWN_STATUS.completed, canPause: state.status === COUNTDOWN_STATUS.running, canResume: canResumeCountdown(state), canCancel: isCountdownActive(state), canReset: state.status !== COUNTDOWN_STATUS.idle, isActive: isCountdownActive(state), isComplete: state.status === COUNTDOWN_STATUS.completed };
}

export function createCountdownController(options = {}) {
  let state = createCountdownState(options);
  let timer = null;
  const listeners = new Set();
  const emit = (event) => listeners.forEach((listener) => { try { listener(state, event); } catch { /* isolate subscribers */ } });
  const update = (next, event) => { state = next; emit(event); return state; };
  const controller = {
    getState: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    start(startOptions) { const next = update(startCountdown(state, startOptions), { type: "start" }); controller.ensureTimer(); return next; },
    pause(reason, pauseOptions) { const next = update(pauseCountdown(state, reason, pauseOptions), { type: "pause", reason }); controller.clearTimer(); return next; },
    resume(resumeOptions) { const next = update(resumeCountdown(state, resumeOptions), { type: "resume" }); controller.ensureTimer(); return next; },
    cancel(reason, cancelOptions) { const next = update(cancelCountdown(state, reason, cancelOptions), { type: "cancel", reason }); controller.clearTimer(); return next; },
    reset(resetOptions) { const next = update(resetCountdown(state, resetOptions), { type: "reset" }); controller.clearTimer(); return next; },
    tick(tickOptions) { const next = update(tickCountdown(state, tickOptions), { type: "tick" }); if (next.status !== COUNTDOWN_STATUS.running) controller.clearTimer(); return next; },
    visibility(value, visibilityOptions) { const next = update(handleVisibilityChange(state, value, visibilityOptions), { type: "visibility", value }); if (next.status === COUNTDOWN_STATUS.running) controller.ensureTimer(); else controller.clearTimer(); return next; },
    focus(value, focusOptions) { const next = update(handleFocusChange(state, value, focusOptions), { type: "focus", value }); if (next.status === COUNTDOWN_STATUS.running) controller.ensureTimer(); else if (next.status === COUNTDOWN_STATUS.paused) controller.clearTimer(); return next; },
    ensureTimer() { if (timer || state.status !== COUNTDOWN_STATUS.running || typeof setInterval !== "function") return; timer = setInterval(() => controller.tick(), options.tickMs || COUNTDOWN_LIMITS.tickMs); },
    clearTimer() { if (timer) clearInterval(timer); timer = null; },
    destroy() { controller.clearTimer(); listeners.clear(); },
  };
  if (options.autoStart) controller.ensureTimer();
  return controller;
}

export function getCountdownNotice(state, options = {}) {
  const progress = getCountdownProgress(state, options);
  if (state.status === COUNTDOWN_STATUS.hidden) return "Countdown paused while the page is hidden.";
  if (state.status === COUNTDOWN_STATUS.paused) return `Countdown paused at ${progress.formattedRemaining}.`;
  if (state.status === COUNTDOWN_STATUS.completed) return "Navigation countdown complete.";
  if (state.status === COUNTDOWN_STATUS.cancelled) return "Navigation countdown cancelled.";
  if (state.status === COUNTDOWN_STATUS.running) return `${progress.formattedRemaining} remaining.`;
  return "Navigation countdown ready.";
}

const navigationCountdown = {
  COUNTDOWN_LIMITS,
  COUNTDOWN_REASONS,
  COUNTDOWN_STATUS,
  cancelCountdown,
  canResumeCountdown,
  createCountdownAnnouncement,
  createCountdownController,
  createCountdownState,
  getCountdownActionState,
  getCountdownNotice,
  getCountdownProgress,
  handleFocusChange,
  handleVisibilityChange,
  isCountdownActive,
  markAnnouncement,
  pauseCountdown,
  resetCountdown,
  restoreCountdown,
  resumeCountdown,
  serializeCountdown,
  startCountdown,
  tickCountdown,
  updateCountdownOptions,
};

export default navigationCountdown;
