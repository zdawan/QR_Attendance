/**
 * Checklist reset and recovery actions.
 *
 * Resetting a checklist should be deliberate and reversible. This module
 * provides scoped reset plans, undo snapshots, recovery validation, and
 * conflict-aware restoration helpers for the local persistence layer.
 */

import {
  CHECKLIST_STORAGE_NAMESPACE,
  createChecklistRecord,
  createChecklistStorageKey,
  readChecklistRecord,
  removeChecklistRecord,
  writeChecklistRecord,
} from "./attendanceChecklistPersistence";

export const RECOVERY_ACTIONS = Object.freeze({
  resetAll: "reset-all",
  resetPending: "reset-pending",
  resetSkipped: "reset-skipped",
  resetBlocked: "reset-blocked",
  resetGroup: "reset-group",
  resetSelected: "reset-selected",
  undoReset: "undo-reset",
  restoreSaved: "restore-saved",
  restoreRecovery: "restore-recovery",
  mergeSaved: "merge-saved",
  keepCurrent: "keep-current",
  discardSaved: "discard-saved",
});

export const RECOVERY_SCOPES = Object.freeze({
  all: "all",
  pending: "pending",
  skipped: "skipped",
  blocked: "blocked",
  group: "group",
  selected: "selected",
});

export const RECOVERY_STATUS = Object.freeze({
  ready: "ready",
  preview: "preview",
  applied: "applied",
  restored: "restored",
  merged: "merged",
  cancelled: "cancelled",
  unavailable: "unavailable",
  conflict: "conflict",
  invalid: "invalid",
  error: "error",
});

export const RECOVERY_LIMITS = Object.freeze({
  undoHistory: 8,
  selectedItems: 160,
  reasonLength: 240,
  snapshotAgeMs: 1000 * 60 * 60 * 24 * 7,
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function clone(value) {
  try { return JSON.parse(JSON.stringify(value)); } catch { return value; }
}

function timestamp() {
  return new Date().toISOString();
}

function requirementStatus(requirement) {
  return text(requirement?.status || "pending");
}

function normalizeIds(ids) {
  return [...new Set((Array.isArray(ids) ? ids : [ids]).map((id) => text(id).trim()).filter(Boolean))].slice(0, RECOVERY_LIMITS.selectedItems);
}

function normalizeRequirements(requirements) {
  return Array.isArray(requirements) ? requirements.map((requirement) => ({ ...requirement })) : [];
}

function pendingRequirement(requirement) {
  return {
    ...requirement,
    status: "pending",
    evidenceData: null,
    updatedAt: timestamp(),
    skipReason: "",
    blockReason: "",
  };
}

function resetByPredicate(requirements, predicate) {
  return normalizeRequirements(requirements).map((requirement) => predicate(requirement) ? pendingRequirement(requirement) : requirement);
}

export function createRecoverySnapshot(requirements, metadata = {}) {
  return {
    snapshotId: `recovery-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: timestamp(),
    createdAtMs: Date.now(),
    requirements: normalizeRequirements(requirements),
    metadata: {
      action: text(metadata.action || RECOVERY_ACTIONS.undoReset),
      reason: text(metadata.reason).slice(0, RECOVERY_LIMITS.reasonLength),
      identity: text(metadata.identity),
      group: text(metadata.group),
    },
  };
}

export function validateRecoverySnapshot(snapshot, options = {}) {
  const errors = [];
  if (!snapshot || typeof snapshot !== "object") errors.push("Recovery snapshot is missing.");
  if (snapshot && !text(snapshot.snapshotId)) errors.push("Recovery snapshot id is missing.");
  if (snapshot && !Array.isArray(snapshot.requirements)) errors.push("Recovery requirements are missing.");
  if (snapshot && !options.allowExpired && Date.now() - Number(snapshot.createdAtMs || 0) > (options.maxAgeMs || RECOVERY_LIMITS.snapshotAgeMs)) errors.push("Recovery snapshot has expired.");
  const ids = new Set();
  snapshot?.requirements?.forEach((requirement) => {
    if (!requirement.id) errors.push("A recovery requirement is missing an id.");
    if (ids.has(requirement.id)) errors.push(`Duplicate recovery requirement: ${requirement.id}`);
    ids.add(requirement.id);
  });
  return { valid: errors.length === 0, errors };
}

export function createResetPlan(requirements, options = {}) {
  const scope = options.scope || RECOVERY_SCOPES.all;
  const ids = normalizeIds(options.ids);
  const group = text(options.group);
  const list = normalizeRequirements(requirements);
  const affected = list.filter((requirement) => {
    if (scope === RECOVERY_SCOPES.all) return true;
    if (scope === RECOVERY_SCOPES.pending) return requirementStatus(requirement) === "pending";
    if (scope === RECOVERY_SCOPES.skipped) return requirementStatus(requirement) === "skipped";
    if (scope === RECOVERY_SCOPES.blocked) return requirementStatus(requirement) === "blocked";
    if (scope === RECOVERY_SCOPES.group) return requirement.group === group;
    if (scope === RECOVERY_SCOPES.selected) return ids.includes(requirement.id);
    return false;
  });
  return {
    action: options.action || (scope === RECOVERY_SCOPES.all ? RECOVERY_ACTIONS.resetAll : `reset-${scope}`),
    scope,
    group,
    ids,
    affectedIds: affected.map((requirement) => requirement.id),
    affectedCount: affected.length,
    totalCount: list.length,
    requiresConfirmation: scope === RECOVERY_SCOPES.all || affected.length > 10,
    reason: text(options.reason).slice(0, RECOVERY_LIMITS.reasonLength),
    createdAt: timestamp(),
  };
}

export function applyResetPlan(requirements, plan) {
  const affected = new Set(plan?.affectedIds || []);
  const next = normalizeRequirements(requirements).map((requirement) => affected.has(requirement.id) ? pendingRequirement(requirement) : requirement);
  return {
    requirements: next,
    changed: next.some((requirement, index) => JSON.stringify(requirement) !== JSON.stringify(requirements?.[index])),
    resetIds: plan?.affectedIds || [],
    plan,
  };
}

export function createResetResult(requirements, plan, metadata = {}) {
  const snapshot = createRecoverySnapshot(requirements, { ...metadata, action: plan.action, group: plan.group });
  const applied = applyResetPlan(requirements, plan);
  return {
    status: RECOVERY_STATUS.preview,
    snapshot,
    plan,
    ...applied,
    message: plan.affectedCount ? `${plan.affectedCount} checklist item${plan.affectedCount === 1 ? "" : "s"} will be reset.` : "No checklist items match this reset.",
  };
}

export function undoReset(snapshot, currentRequirements) {
  const validation = validateRecoverySnapshot(snapshot);
  if (!validation.valid) return { status: RECOVERY_STATUS.invalid, requirements: normalizeRequirements(currentRequirements), errors: validation.errors };
  return {
    status: RECOVERY_STATUS.restored,
    requirements: clone(snapshot.requirements),
    restoredIds: snapshot.requirements.map((requirement) => requirement.id),
    snapshot,
    errors: [],
  };
}

export function createUndoHistory(existing = [], snapshot) {
  const next = [snapshot, ...(Array.isArray(existing) ? existing : [])].filter(Boolean);
  return next.slice(0, RECOVERY_LIMITS.undoHistory);
}

export function getLatestUndoSnapshot(history = []) {
  return Array.isArray(history) && history.length ? history[0] : null;
}

export function removeUndoSnapshot(history = [], snapshotId) {
  return (Array.isArray(history) ? history : []).filter((snapshot) => snapshot.snapshotId !== snapshotId);
}

export function clearUndoHistory() {
  return [];
}

function indexById(requirements) {
  return new Map(normalizeRequirements(requirements).map((requirement) => [requirement.id, requirement]));
}

export function compareRequirementSets(current, incoming) {
  const left = indexById(current);
  const right = indexById(incoming);
  const added = [];
  const removed = [];
  const changed = [];
  right.forEach((requirement, id) => { if (!left.has(id)) added.push(id); else if (JSON.stringify(left.get(id)) !== JSON.stringify(requirement)) changed.push(id); });
  left.forEach((_, id) => { if (!right.has(id)) removed.push(id); });
  return { added, removed, changed, identical: !added.length && !removed.length && !changed.length };
}

export function detectRecoveryConflict(current, saved, options = {}) {
  const comparison = compareRequirementSets(current, saved);
  const currentUpdated = text(options.currentUpdatedAt);
  const savedUpdated = text(options.savedUpdatedAt);
  const hasTimestampConflict = Boolean(currentUpdated && savedUpdated && currentUpdated !== savedUpdated);
  return {
    conflict: hasTimestampConflict || comparison.changed.length > 0,
    hasTimestampConflict,
    comparison,
    reason: hasTimestampConflict ? "Both local and saved checklist versions changed." : comparison.changed.length ? "Checklist statuses differ between versions." : "No recovery conflict detected.",
  };
}

export function mergeRecoveryRequirements(current, saved, options = {}) {
  const conflict = detectRecoveryConflict(current, saved, options);
  const currentMap = indexById(current);
  const savedMap = indexById(saved);
  const merged = [];
  const allIds = new Set([...currentMap.keys(), ...savedMap.keys()]);
  allIds.forEach((id) => {
    const local = currentMap.get(id);
    const remote = savedMap.get(id);
    if (!local) merged.push(remote);
    else if (!remote) merged.push(local);
    else if (options.prefer === "saved") merged.push(remote);
    else if (options.prefer === "current") merged.push(local);
    else if (local.status !== "pending") merged.push(local);
    else merged.push(remote);
  });
  return { status: conflict.conflict ? RECOVERY_STATUS.conflict : RECOVERY_STATUS.merged, requirements: merged, conflict, errors: [] };
}

export function restoreSavedRequirements(current, savedRecord, options = {}) {
  if (!savedRecord?.requirements) return { status: RECOVERY_STATUS.invalid, requirements: normalizeRequirements(current), errors: ["Saved checklist requirements are missing."] };
  const merged = mergeRecoveryRequirements(current, savedRecord.requirements, options);
  if (merged.status === RECOVERY_STATUS.conflict && options.requireConfirmation !== false) return merged;
  return { ...merged, status: RECOVERY_STATUS.restored };
}

export function resetRequirementGroup(requirements, group, metadata = {}) {
  const plan = createResetPlan(requirements, { scope: RECOVERY_SCOPES.group, group, ...metadata });
  return createResetResult(requirements, plan, metadata);
}

export function resetSelectedRequirements(requirements, ids, metadata = {}) {
  const plan = createResetPlan(requirements, { scope: RECOVERY_SCOPES.selected, ids, ...metadata });
  return createResetResult(requirements, plan, metadata);
}

export function resetIncompleteRequirements(requirements, metadata = {}) {
  const plan = createResetPlan(requirements, { scope: RECOVERY_SCOPES.pending, ...metadata });
  return createResetResult(requirements, plan, metadata);
}

export function resetSkippedRequirements(requirements, metadata = {}) {
  const plan = createResetPlan(requirements, { scope: RECOVERY_SCOPES.skipped, ...metadata });
  return createResetResult(requirements, plan, metadata);
}

export function resetBlockedRequirements(requirements, metadata = {}) {
  const plan = createResetPlan(requirements, { scope: RECOVERY_SCOPES.blocked, ...metadata });
  return createResetResult(requirements, plan, metadata);
}

export function resetAllRequirements(requirements, metadata = {}) {
  const plan = createResetPlan(requirements, { scope: RECOVERY_SCOPES.all, ...metadata });
  return createResetResult(requirements, plan, metadata);
}

export function persistRecoverySnapshot(identity, snapshot, options = {}) {
  if (!snapshot) return { status: RECOVERY_STATUS.invalid, errors: ["Recovery snapshot is missing."] };
  const validation = validateRecoverySnapshot(snapshot, { allowExpired: true });
  if (!validation.valid) return { status: RECOVERY_STATUS.invalid, errors: validation.errors };
  const record = createChecklistRecord({ identity, requirements: snapshot.requirements, metadata: { recovery: snapshot.snapshotId, ...options.metadata } });
  const result = writeChecklistRecord(record, { ...options, namespace: `${CHECKLIST_STORAGE_NAMESPACE}:recovery` });
  return { ...result, status: result.status === "saved" ? RECOVERY_STATUS.applied : RECOVERY_STATUS.error, snapshot, errors: result.errors || [] };
}

export function readPersistedRecovery(identity, options = {}) {
  const result = readChecklistRecord(identity, { ...options, namespace: `${CHECKLIST_STORAGE_NAMESPACE}:recovery`, allowExpired: true });
  if (!result.record) return { status: result.status, snapshot: null, errors: result.errors || [] };
  const snapshot = createRecoverySnapshot(result.record.requirements, { identity, action: RECOVERY_ACTIONS.restoreSaved });
  return { status: RECOVERY_STATUS.restored, snapshot, record: result.record, errors: [] };
}

export function discardPersistedRecovery(identity, options = {}) {
  const result = removeChecklistRecord(identity, { ...options, namespace: `${CHECKLIST_STORAGE_NAMESPACE}:recovery` });
  return { ...result, status: result.removed ? RECOVERY_STATUS.cancelled : RECOVERY_STATUS.error };
}

export function getRecoveryActionLabel(action) {
  return {
    [RECOVERY_ACTIONS.resetAll]: "Reset all",
    [RECOVERY_ACTIONS.resetPending]: "Reset pending",
    [RECOVERY_ACTIONS.resetSkipped]: "Reset skipped",
    [RECOVERY_ACTIONS.resetBlocked]: "Reset blocked",
    [RECOVERY_ACTIONS.resetGroup]: "Reset group",
    [RECOVERY_ACTIONS.resetSelected]: "Reset selected",
    [RECOVERY_ACTIONS.undoReset]: "Undo reset",
    [RECOVERY_ACTIONS.restoreSaved]: "Restore saved",
    [RECOVERY_ACTIONS.restoreRecovery]: "Restore recovery",
    [RECOVERY_ACTIONS.mergeSaved]: "Merge saved",
    [RECOVERY_ACTIONS.keepCurrent]: "Keep current",
    [RECOVERY_ACTIONS.discardSaved]: "Discard saved",
  }[action] || action;
}

export function getRecoveryNotice(result) {
  if (!result) return "Checklist recovery is ready.";
  if (result.status === RECOVERY_STATUS.conflict) return "Saved and current checklist progress differ. Choose which version to keep.";
  if (result.status === RECOVERY_STATUS.restored) return "Checklist progress was restored.";
  if (result.status === RECOVERY_STATUS.applied) return "Recovery data was saved locally.";
  if (result.status === RECOVERY_STATUS.cancelled) return "Recovery action cancelled.";
  if (result.status === RECOVERY_STATUS.invalid) return "The recovery data is invalid and could not be applied.";
  if (result.status === RECOVERY_STATUS.error) return "The recovery action could not be completed.";
  return result.message || "Checklist recovery is ready.";
}

export function getRecoveryActionState(requirements, history = []) {
  const list = normalizeRequirements(requirements);
  const blocked = list.filter((requirement) => requirementStatus(requirement) === "blocked");
  const skipped = list.filter((requirement) => requirementStatus(requirement) === "skipped");
  return {
    canResetAll: list.length > 0,
    canResetSkipped: skipped.length > 0,
    canResetBlocked: blocked.length > 0,
    canUndo: history.length > 0,
    latestSnapshot: getLatestUndoSnapshot(history),
    blockedCount: blocked.length,
    skippedCount: skipped.length,
  };
}

const checklistRecovery = {
  RECOVERY_ACTIONS,
  RECOVERY_LIMITS,
  RECOVERY_SCOPES,
  RECOVERY_STATUS,
  applyResetPlan,
  compareRequirementSets,
  createRecoverySnapshot,
  createResetPlan,
  createResetResult,
  detectRecoveryConflict,
  getRecoveryActionLabel,
  getRecoveryActionState,
  getRecoveryNotice,
  mergeRecoveryRequirements,
  persistRecoverySnapshot,
  readPersistedRecovery,
  resetAllRequirements,
  resetBlockedRequirements,
  resetIncompleteRequirements,
  resetRequirementGroup,
  resetSelectedRequirements,
  resetSkippedRequirements,
  undoReset,
  validateRecoverySnapshot,
};

export default checklistRecovery;
