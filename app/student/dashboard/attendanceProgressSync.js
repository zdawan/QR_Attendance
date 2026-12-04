/**
 * Section progress synchronization.
 *
 * The active section, scroll percentage, checklist progress, and completion
 * markers can disagree during smooth scrolling or dynamic rendering. This
 * coordinator provides one normalized progress model and deterministic merge
 * rules for those sources.
 */

export const PROGRESS_SOURCES = Object.freeze({
  scroll: "scroll",
  observer: "observer",
  navigation: "navigation",
  checklist: "checklist",
  restore: "restore",
  manual: "manual",
});

export const PROGRESS_STATUS = Object.freeze({
  idle: "idle",
  tracking: "tracking",
  syncing: "syncing",
  complete: "complete",
  unavailable: "unavailable",
  stale: "stale",
});

export const PROGRESS_LIMITS = Object.freeze({
  history: 40,
  sections: 100,
  completionThreshold: 0.9,
  observerWeight: 3,
  navigationWeight: 4,
  scrollWeight: 2,
  checklistWeight: 2,
  maxAnnouncementLength: 200,
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function number(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function normalizeSection(section, index) {
  if (typeof section === "string") return { id: section, label: section, index, weight: 1 };
  return { id: text(section?.id || `section-${index}`), label: text(section?.label || section?.title || section?.id || `Section ${index + 1}`), index, weight: number(section?.weight, 1), required: section?.required !== false, optional: Boolean(section?.optional), status: text(section?.status || "pending") };
}

function normalizeSections(sections) {
  const seen = new Set();
  return (Array.isArray(sections) ? sections : []).slice(0, PROGRESS_LIMITS.sections).map(normalizeSection).filter((section) => { if (seen.has(section.id)) return false; seen.add(section.id); return true; });
}

function now() {
  return Date.now();
}

function weightedAverage(values) {
  const valid = values.filter((value) => Number.isFinite(value.value) && value.weight > 0);
  if (!valid.length) return 0;
  const total = valid.reduce((sum, value) => sum + value.weight, 0);
  return valid.reduce((sum, value) => sum + value.value * value.weight, 0) / total;
}

export function createSectionProgressState(options = {}) {
  const sections = normalizeSections(options.sections);
  const completed = new Set(Array.isArray(options.completedIds) ? options.completedIds : []);
  const activeId = text(options.activeId || sections[0]?.id);
  return {
    status: sections.length ? PROGRESS_STATUS.tracking : PROGRESS_STATUS.unavailable,
    sections,
    activeId,
    previousActiveId: "",
    completedIds: [...completed].filter((id) => sections.some((section) => section.id === id)),
    visitedIds: activeId ? [activeId] : [],
    scrollProgress: clamp(number(options.scrollProgress)),
    sectionProgress: sections.length ? (sections.findIndex((section) => section.id === activeId) + 1) / sections.length : 0,
    checklistProgress: clamp(number(options.checklistProgress)),
    overallProgress: 0,
    source: PROGRESS_SOURCES.manual,
    lastSyncedAt: now(),
    stale: false,
    announcement: "",
    history: [],
    conflict: null,
  };
}

function transition(state, patch, event, source = PROGRESS_SOURCES.manual, announcement = "") {
  const next = { ...state, ...patch, source, lastSyncedAt: now(), stale: false, announcement: text(announcement).slice(0, PROGRESS_LIMITS.maxAnnouncementLength) };
  next.history = [...state.history, { event, source, activeId: next.activeId, overallProgress: next.overallProgress, at: next.lastSyncedAt }].slice(-PROGRESS_LIMITS.history);
  return next;
}

function calculateSectionProgress(sections, activeId, completedIds) {
  if (!sections.length) return 0;
  const activeIndex = Math.max(0, sections.findIndex((section) => section.id === activeId));
  const visitedWeight = sections.slice(0, activeIndex).reduce((sum, section) => sum + section.weight, 0);
  const currentWeight = sections[activeIndex]?.weight || 0;
  const completedWeight = sections.filter((section) => completedIds.has(section.id)).reduce((sum, section) => sum + section.weight, 0);
  const totalWeight = sections.reduce((sum, section) => sum + section.weight, 0);
  return totalWeight ? clamp(Math.max(visitedWeight + currentWeight * 0.5, completedWeight) / totalWeight) : 0;
}

function calculateOverallProgress(state) {
  return clamp(weightedAverage([
    { value: state.scrollProgress, weight: PROGRESS_LIMITS.scrollWeight },
    { value: state.sectionProgress, weight: PROGRESS_LIMITS.observerWeight },
    { value: state.checklistProgress, weight: PROGRESS_LIMITS.checklistWeight },
  ]));
}

export function calculateProgressSnapshot(state) {
  const completed = new Set(state.completedIds);
  const sectionProgress = calculateSectionProgress(state.sections, state.activeId, completed);
  const overallProgress = calculateOverallProgress({ ...state, sectionProgress });
  return { sectionProgress, overallProgress, completedCount: completed.size, totalCount: state.sections.length, percentage: Math.round(overallProgress * 100), sectionPercentage: Math.round(sectionProgress * 100), scrollPercentage: Math.round(state.scrollProgress * 100), checklistPercentage: Math.round(state.checklistProgress * 100) };
}

export function updateScrollProgress(state, progress, options = {}) {
  const next = { ...state, scrollProgress: clamp(number(progress)) };
  const snapshot = calculateProgressSnapshot(next);
  return transition(state, { ...next, ...snapshot }, PROGRESS_SOURCES.scroll, PROGRESS_SOURCES.scroll, options.announce ? `${snapshot.percentage}% report progress.` : "");
}

export function updateChecklistProgress(state, progress, options = {}) {
  const next = { ...state, checklistProgress: clamp(number(progress)) };
  const snapshot = calculateProgressSnapshot(next);
  return transition(state, { ...next, ...snapshot }, PROGRESS_SOURCES.checklist, PROGRESS_SOURCES.checklist, options.announce ? `Checklist progress ${snapshot.checklistPercentage}%.` : "");
}

export function observeActiveSection(state, id, options = {}) {
  const activeId = text(id);
  if (!state.sections.some((section) => section.id === activeId)) return transition(state, { stale: true, conflict: { type: "unknown-section", id: activeId } }, PROGRESS_SOURCES.observer, "The observed section is unavailable.");
  const completed = new Set(state.completedIds);
  if (options.markVisited !== false) completed.add(activeId);
  const next = { ...state, activeId, previousActiveId: state.activeId, completedIds: [...completed], visitedIds: [...new Set([...state.visitedIds, activeId])] };
  const snapshot = calculateProgressSnapshot(next);
  return transition(state, { ...next, ...snapshot }, PROGRESS_SOURCES.observer, PROGRESS_SOURCES.observer, options.announce ? `Current section: ${state.sections.find((section) => section.id === activeId)?.label || activeId}.` : "");
}

export function navigateToSection(state, id, options = {}) {
  const target = text(id);
  if (!state.sections.some((section) => section.id === target)) return transition(state, { stale: true, conflict: { type: "navigation-target", id: target } }, PROGRESS_SOURCES.navigation, "The requested section is unavailable.");
  return observeActiveSection(state, target, { ...options, markVisited: options.markVisited !== false });
}

export function markSectionComplete(state, id, options = {}) {
  const target = text(id || state.activeId);
  if (!state.sections.some((section) => section.id === target)) return state;
  const completed = new Set(state.completedIds);
  completed.add(target);
  const next = { ...state, completedIds: [...completed] };
  const snapshot = calculateProgressSnapshot(next);
  const complete = snapshot.completedCount >= state.sections.filter((section) => section.required).length;
  return transition(state, { ...next, ...snapshot, status: complete ? PROGRESS_STATUS.complete : PROGRESS_STATUS.tracking }, PROGRESS_SOURCES.manual, options.announce ? `${target} marked complete.` : "");
}

export function unmarkSectionComplete(state, id) {
  const completed = new Set(state.completedIds);
  completed.delete(text(id));
  const next = { ...state, completedIds: [...completed], status: PROGRESS_STATUS.tracking };
  return transition(state, { ...next, ...calculateProgressSnapshot(next) }, PROGRESS_SOURCES.manual, "Section completion cleared.");
}

export function syncSectionProgress(state, updates = {}, options = {}) {
  const next = { ...state };
  if (updates.activeId !== undefined) next.activeId = text(updates.activeId);
  if (updates.scrollProgress !== undefined) next.scrollProgress = clamp(number(updates.scrollProgress));
  if (updates.checklistProgress !== undefined) next.checklistProgress = clamp(number(updates.checklistProgress));
  if (Array.isArray(updates.completedIds)) next.completedIds = updates.completedIds.map(text).filter((id) => next.sections.some((section) => section.id === id));
  if (Array.isArray(updates.visitedIds)) next.visitedIds = updates.visitedIds.map(text).filter((id) => next.sections.some((section) => section.id === id));
  const snapshot = calculateProgressSnapshot(next);
  const mismatch = Math.abs(snapshot.overallProgress - number(updates.overallProgress, snapshot.overallProgress)) > 0.25;
  return transition(state, { ...next, ...snapshot, conflict: mismatch ? { type: "progress-mismatch", expected: snapshot.overallProgress, received: updates.overallProgress } : null, status: mismatch ? PROGRESS_STATUS.syncing : next.status }, options.source || PROGRESS_SOURCES.restore, mismatch ? "Progress sources differ; synchronizing." : "Progress synchronized.");
}

export function resolveProgressConflict(state, strategy = "derived") {
  if (!state.conflict) return state;
  if (strategy === "scroll") return transition(state, { overallProgress: state.scrollProgress, conflict: null, status: PROGRESS_STATUS.tracking }, PROGRESS_SOURCES.scroll, "Scroll position selected as progress source.");
  if (strategy === "checklist") return transition(state, { overallProgress: state.checklistProgress, conflict: null, status: PROGRESS_STATUS.tracking }, PROGRESS_SOURCES.checklist, "Checklist completion selected as progress source.");
  return transition(state, { ...calculateProgressSnapshot(state), conflict: null, status: PROGRESS_STATUS.tracking }, PROGRESS_SOURCES.restore, "Derived progress restored.");
}

export function getSectionProgress(state, id) {
  const index = state.sections.findIndex((section) => section.id === text(id));
  if (index < 0) return { id: text(id), index: -1, percentage: 0, completed: false, active: false };
  const completed = state.completedIds.includes(text(id));
  return { id: text(id), index, total: state.sections.length, percentage: Math.round(((index + (completed ? 1 : 0.5)) / state.sections.length) * 100), completed, active: state.activeId === text(id), visited: state.visitedIds.includes(text(id)) };
}

export function getSectionProgressList(state) {
  return state.sections.map((section) => ({ ...section, ...getSectionProgress(state, section.id) }));
}

export function getProgressActionState(state) {
  const snapshot = calculateProgressSnapshot(state);
  return { canMarkComplete: Boolean(state.activeId && !state.completedIds.includes(state.activeId)), canClearComplete: Boolean(state.completedIds.length), isComplete: state.status === PROGRESS_STATUS.complete, isSyncing: state.status === PROGRESS_STATUS.syncing, hasConflict: Boolean(state.conflict), percentage: snapshot.percentage, completedCount: snapshot.completedCount, totalCount: snapshot.totalCount };
}

export function getProgressAnnouncement(state) {
  if (state.conflict) return "Progress sources differ and are being synchronized.";
  if (state.status === PROGRESS_STATUS.complete) return "All required report sections are complete.";
  const snapshot = calculateProgressSnapshot(state);
  return `${state.activeId || "No section"} active. ${snapshot.percentage}% complete.`;
}

export function serializeSectionProgress(state) {
  return { version: 1, savedAt: now(), activeId: state.activeId, completedIds: state.completedIds, visitedIds: state.visitedIds, scrollProgress: state.scrollProgress, checklistProgress: state.checklistProgress, overallProgress: state.overallProgress, status: state.status };
}

export function restoreSectionProgress(state, snapshot, options = {}) {
  if (!snapshot || typeof snapshot !== "object") return transition(state, { stale: true }, PROGRESS_SOURCES.restore, "Progress snapshot unavailable.");
  return syncSectionProgress(state, snapshot, { ...options, source: PROGRESS_SOURCES.restore });
}

export function createProgressController(options = {}) {
  let state = createSectionProgressState(options);
  const listeners = new Set();
  const emit = (event) => listeners.forEach((listener) => { try { listener(state, event); } catch { /* isolate subscribers */ } });
  const update = (next, event) => { state = next; emit(event); return state; };
  return {
    getState: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    scroll(progress, updateOptions) { return update(updateScrollProgress(state, progress, updateOptions), { type: PROGRESS_SOURCES.scroll }); },
    checklist(progress, updateOptions) { return update(updateChecklistProgress(state, progress, updateOptions), { type: PROGRESS_SOURCES.checklist }); },
    observe(id, observeOptions) { return update(observeActiveSection(state, id, observeOptions), { type: PROGRESS_SOURCES.observer, id }); },
    navigate(id, navigateOptions) { return update(navigateToSection(state, id, navigateOptions), { type: PROGRESS_SOURCES.navigation, id }); },
    complete(id, completeOptions) { return update(markSectionComplete(state, id, completeOptions), { type: "complete", id }); },
    clear(id) { return update(unmarkSectionComplete(state, id), { type: "clear", id }); },
    sync(updates, syncOptions) { return update(syncSectionProgress(state, updates, syncOptions), { type: "sync" }); },
    resolve(strategy) { return update(resolveProgressConflict(state, strategy), { type: "resolve" }); },
    restore(snapshot, restoreOptions) { return update(restoreSectionProgress(state, snapshot, restoreOptions), { type: PROGRESS_SOURCES.restore }); },
    destroy() { listeners.clear(); },
  };
}

export function calculateRequiredCompletion(state) {
  const required = state.sections.filter((section) => section.required);
  const completed = required.filter((section) => state.completedIds.includes(section.id));
  return { required: required.length, completed: completed.length, percentage: required.length ? Math.round((completed.length / required.length) * 100) : 0, ready: required.length > 0 && completed.length === required.length };
}

export function getProgressDebugInfo(state) {
  return { status: state.status, source: state.source, activeId: state.activeId, completedIds: state.completedIds, visitedIds: state.visitedIds, scrollProgress: state.scrollProgress, sectionProgress: state.sectionProgress, checklistProgress: state.checklistProgress, overallProgress: state.overallProgress, historyLength: state.history.length, conflict: state.conflict };
}

const sectionProgressSync = {
  PROGRESS_LIMITS,
  PROGRESS_SOURCES,
  PROGRESS_STATUS,
  calculateProgressSnapshot,
  calculateRequiredCompletion,
  createProgressController,
  createSectionProgressState,
  getProgressActionState,
  getProgressAnnouncement,
  getProgressDebugInfo,
  getSectionProgress,
  getSectionProgressList,
  markSectionComplete,
  navigateToSection,
  observeActiveSection,
  restoreSectionProgress,
  resolveProgressConflict,
  serializeSectionProgress,
  syncSectionProgress,
  unmarkSectionComplete,
  updateChecklistProgress,
  updateScrollProgress,
};

export default sectionProgressSync;
