"use client";

export const DRAFT_STATUS = Object.freeze({
  EMPTY: "empty",
  READY: "ready",
  DIRTY: "dirty",
  SAVING: "saving",
  SAVED: "saved",
  RESTORED: "restored",
  EXPIRED: "expired",
  CORRUPT: "corrupt",
  FAILED: "failed",
  DISABLED: "disabled",
});

export const DRAFT_EVENTS = Object.freeze({
  CHANGE: "change",
  SAVE_REQUESTED: "save-requested",
  SAVE_STARTED: "save-started",
  SAVE_COMPLETED: "save-completed",
  SAVE_FAILED: "save-failed",
  RESTORE_STARTED: "restore-started",
  RESTORE_COMPLETED: "restore-completed",
  RESTORE_FAILED: "restore-failed",
  EXPIRED: "expired",
  DISCARDED: "discarded",
  RESET: "reset",
});

export const DRAFT_LIMITS = Object.freeze({
  MAX_PAYLOAD_BYTES: 250000,
  MAX_HISTORY_ITEMS: 12,
  MAX_FIELD_LENGTH: 30000,
  MAX_TITLE_LENGTH: 180,
  MAX_NOTE_LENGTH: 2000,
  DEFAULT_TTL_MS: 1000 * 60 * 60 * 24 * 14,
  DEFAULT_DEBOUNCE_MS: 900,
  MAX_DEBOUNCE_MS: 10000,
  RETRY_LIMIT: 3,
});

const isObject = (value) => value !== null && typeof value === "object";
const isPlainObject = (value) => isObject(value) && !Array.isArray(value);
const asText = (value, fallback = "") => {
  if (value === null || value === undefined) return fallback;
  return String(value);
};
const asBool = (value, fallback = false) => (value === undefined ? fallback : Boolean(value));
const asNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const now = () => Date.now();
const makeId = (prefix = "draft") => `${prefix}-${now()}-${Math.random().toString(36).slice(2, 10)}`;
const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
const limitText = (value, limit, fallback = "") => asText(value, fallback).slice(0, limit);
const clone = (value) => {
  if (typeof structuredClone === "function") {
    try { return structuredClone(value); } catch { /* fall through */ }
  }
  try { return JSON.parse(JSON.stringify(value)); } catch { return value; }
};
const isBrowser = () => typeof window !== "undefined" && typeof document !== "undefined";
const safeJson = (value) => {
  try { return JSON.stringify(value); } catch { return ""; }
};
const parseJson = (value) => {
  try { return JSON.parse(value); } catch { return null; }
};
const byteLength = (value) => {
  const text = asText(value);
  if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(text).length;
  return text.length;
};
const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

export const DEFAULT_DRAFT_FIELDS = Object.freeze([
  "url",
  "title",
  "description",
  "stepsToReproduce",
  "expectedBehavior",
  "actualBehavior",
  "severity",
  "priority",
  "environment",
  "browser",
  "os",
  "attachments",
  "additionalNotes",
]);

const normalizeAttachments = (attachments) => {
  if (!Array.isArray(attachments)) return [];
  return attachments.slice(0, 20).map((attachment, index) => {
    const item = isPlainObject(attachment) ? attachment : { name: attachment };
    return {
      id: limitText(item.id, 100, `attachment-${index}`),
      name: limitText(item.name, 180, "Attachment"),
      type: limitText(item.type, 120, "application/octet-stream"),
      size: clamp(asNumber(item.size, 0), 0, 100 * 1024 * 1024),
      status: limitText(item.status, 40, "pending"),
      url: limitText(item.url, 1000),
    };
  });
};

export const normalizeDraftFields = (fields = {}) => {
  const source = isPlainObject(fields) ? fields : {};
  return {
    url: limitText(source.url, DRAFT_LIMITS.MAX_FIELD_LENGTH),
    title: limitText(source.title, DRAFT_LIMITS.MAX_TITLE_LENGTH),
    description: limitText(source.description, DRAFT_LIMITS.MAX_FIELD_LENGTH),
    stepsToReproduce: limitText(source.stepsToReproduce, DRAFT_LIMITS.MAX_FIELD_LENGTH),
    expectedBehavior: limitText(source.expectedBehavior, DRAFT_LIMITS.MAX_FIELD_LENGTH),
    actualBehavior: limitText(source.actualBehavior, DRAFT_LIMITS.MAX_FIELD_LENGTH),
    severity: limitText(source.severity, 60),
    priority: limitText(source.priority, 60),
    environment: limitText(source.environment, 6000),
    browser: limitText(source.browser, 160),
    os: limitText(source.os, 160),
    attachments: normalizeAttachments(source.attachments),
    additionalNotes: limitText(source.additionalNotes, DRAFT_LIMITS.MAX_NOTE_LENGTH),
  };
};

export const createDraftKey = (scope = "url-bug-report", identity = "anonymous") => {
  const cleanScope = limitText(scope, 100, "url-bug-report").replace(/[^a-zA-Z0-9_-]/g, "-");
  const cleanIdentity = limitText(identity, 100, "anonymous").replace(/[^a-zA-Z0-9_-]/g, "-");
  return `bug-tracker:draft:${cleanScope}:${cleanIdentity}`;
};

export const normalizeDraftMetadata = (metadata = {}) => {
  const source = isPlainObject(metadata) ? metadata : {};
  return {
    route: limitText(source.route, 240, "url-bug-report"),
    source: limitText(source.source, 80, "tester"),
    title: limitText(source.title, DRAFT_LIMITS.MAX_TITLE_LENGTH),
    note: limitText(source.note, DRAFT_LIMITS.MAX_NOTE_LENGTH),
    userId: limitText(source.userId, 180),
    sessionId: limitText(source.sessionId, 180),
    device: limitText(source.device, 180),
    browser: limitText(source.browser, 180),
    pathname: limitText(source.pathname, 600),
    createdBy: limitText(source.createdBy, 80, "client"),
  };
};

export const createEmptyDraft = (options = {}) => {
  const timestamp = now();
  const ttl = clamp(asNumber(options.ttlMs, DRAFT_LIMITS.DEFAULT_TTL_MS), 1000, 1000 * 60 * 60 * 24 * 90);
  return {
    schemaVersion: 1,
    id: limitText(options.id, 180, makeId()),
    key: limitText(options.key, 300, createDraftKey(options.scope, options.identity)),
    revision: 0,
    status: DRAFT_STATUS.EMPTY,
    fields: normalizeDraftFields(options.fields),
    metadata: normalizeDraftMetadata(options.metadata),
    timestamps: {
      createdAt: timestamp,
      updatedAt: timestamp,
      savedAt: 0,
      restoredAt: 0,
      expiresAt: timestamp + ttl,
    },
    history: [],
    dirtyFields: [],
    checksum: "",
    size: 0,
  };
};

export const calculateChecksum = (draft) => {
  const source = {
    fields: normalizeDraftFields(draft?.fields),
    metadata: normalizeDraftMetadata(draft?.metadata),
    revision: asNumber(draft?.revision, 0),
  };
  const text = safeJson(source);
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
};

export const calculateDraftSize = (draft) => byteLength(safeJson(draft));

export const isDraftExpired = (draft, timestamp = now()) => {
  const expiresAt = asNumber(draft?.timestamps?.expiresAt, 0);
  return expiresAt > 0 && expiresAt <= timestamp;
};

export const isDraftEmpty = (fields) => {
  const normalized = normalizeDraftFields(fields);
  return DEFAULT_DRAFT_FIELDS.every((field) => {
    const value = normalized[field];
    return Array.isArray(value) ? value.length === 0 : asText(value).trim() === "";
  });
};

export const getDraftPreview = (draft) => {
  const fields = normalizeDraftFields(draft?.fields);
  const description = fields.description || fields.actualBehavior || fields.stepsToReproduce;
  return {
    id: limitText(draft?.id, 180),
    title: fields.title || "Untitled bug report",
    description: limitText(description, 240),
    url: limitText(fields.url, 400),
    revision: asNumber(draft?.revision, 0),
    updatedAt: asNumber(draft?.timestamps?.updatedAt, 0),
    savedAt: asNumber(draft?.timestamps?.savedAt, 0),
    expiresAt: asNumber(draft?.timestamps?.expiresAt, 0),
    status: limitText(draft?.status, 40, DRAFT_STATUS.EMPTY),
    size: asNumber(draft?.size, 0),
  };
};

export const normalizeDraft = (input, options = {}) => {
  const source = isPlainObject(input) ? input : {};
  const fallback = createEmptyDraft(options);
  const timestamp = now();
  const fields = normalizeDraftFields(source.fields || source);
  const metadata = normalizeDraftMetadata(source.metadata);
  const createdAt = asNumber(source.timestamps?.createdAt, timestamp);
  const updatedAt = asNumber(source.timestamps?.updatedAt, createdAt);
  const expiresAt = asNumber(source.timestamps?.expiresAt, timestamp + asNumber(options.ttlMs, DRAFT_LIMITS.DEFAULT_TTL_MS));
  const normalized = {
    ...fallback,
    ...source,
    schemaVersion: 1,
    id: limitText(source.id, 180, fallback.id),
    key: limitText(source.key, 300, fallback.key),
    revision: Math.max(0, Math.floor(asNumber(source.revision, 0))),
    status: limitText(source.status, 40, DRAFT_STATUS.READY),
    fields,
    metadata,
    timestamps: { createdAt, updatedAt, savedAt: asNumber(source.timestamps?.savedAt, 0), restoredAt: asNumber(source.timestamps?.restoredAt, 0), expiresAt },
    history: Array.isArray(source.history) ? source.history.slice(-DRAFT_LIMITS.MAX_HISTORY_ITEMS).map((item) => normalizeHistoryItem(item)) : [],
    dirtyFields: Array.isArray(source.dirtyFields) ? source.dirtyFields.map((field) => limitText(field, 100)).filter(Boolean) : [],
  };
  normalized.checksum = calculateChecksum(normalized);
  normalized.size = calculateDraftSize(normalized);
  if (isDraftExpired(normalized, timestamp)) normalized.status = DRAFT_STATUS.EXPIRED;
  if (normalized.size > DRAFT_LIMITS.MAX_PAYLOAD_BYTES) normalized.status = DRAFT_STATUS.FAILED;
  return normalized;
};

export const normalizeHistoryItem = (item = {}) => {
  const source = isPlainObject(item) ? item : {};
  return {
    id: limitText(source.id, 180, makeId("history")),
    revision: Math.max(0, Math.floor(asNumber(source.revision, 0))),
    timestamp: asNumber(source.timestamp, now()),
    reason: limitText(source.reason, 100, "autosave"),
    fields: normalizeDraftFields(source.fields),
  };
};

export const addDraftHistory = (draft, reason = "autosave") => {
  const normalized = normalizeDraft(draft);
  const item = normalizeHistoryItem({ id: makeId("history"), revision: normalized.revision, timestamp: now(), reason, fields: normalized.fields });
  return { ...normalized, history: [...normalized.history, item].slice(-DRAFT_LIMITS.MAX_HISTORY_ITEMS) };
};

export const updateDraftFields = (draft, patch = {}, reason = "field-change") => {
  const current = normalizeDraft(draft);
  const incoming = isPlainObject(patch) ? patch : {};
  const nextFields = normalizeDraftFields({ ...current.fields, ...incoming });
  const changedFields = DEFAULT_DRAFT_FIELDS.filter((field) => safeJson(current.fields[field]) !== safeJson(nextFields[field]));
  if (changedFields.length === 0) return current;
  const next = {
    ...current,
    revision: current.revision + 1,
    status: DRAFT_STATUS.DIRTY,
    fields: nextFields,
    dirtyFields: [...new Set([...current.dirtyFields, ...changedFields])],
    timestamps: { ...current.timestamps, updatedAt: now() },
  };
  const withHistory = addDraftHistory(next, reason);
  withHistory.checksum = calculateChecksum(withHistory);
  withHistory.size = calculateDraftSize(withHistory);
  return withHistory;
};

export const markDraftSaved = (draft, timestamp = now()) => {
  const normalized = normalizeDraft(draft);
  const next = {
    ...normalized,
    status: DRAFT_STATUS.SAVED,
    dirtyFields: [],
    timestamps: { ...normalized.timestamps, savedAt: timestamp, updatedAt: timestamp },
  };
  next.checksum = calculateChecksum(next);
  next.size = calculateDraftSize(next);
  return next;
};

export const markDraftRestored = (draft, timestamp = now()) => {
  const normalized = normalizeDraft(draft);
  return { ...normalized, status: DRAFT_STATUS.RESTORED, timestamps: { ...normalized.timestamps, restoredAt: timestamp } };
};

export const markDraftDiscarded = (draft) => ({ ...normalizeDraft(draft), status: DRAFT_STATUS.EMPTY, fields: normalizeDraftFields(), dirtyFields: [] });

export const validateDraft = (draft, options = {}) => {
  const normalized = normalizeDraft(draft, options);
  const errors = [];
  const warnings = [];
  if (normalized.size > DRAFT_LIMITS.MAX_PAYLOAD_BYTES) errors.push({ code: "payload-too-large", message: "Draft exceeds the local storage limit." });
  if (isDraftExpired(normalized)) errors.push({ code: "expired", message: "Draft has expired." });
  if (!normalized.key) errors.push({ code: "missing-key", message: "Draft storage key is missing." });
  if (normalized.checksum !== calculateChecksum(normalized)) errors.push({ code: "checksum-mismatch", message: "Draft integrity check failed." });
  if (isDraftEmpty(normalized.fields)) warnings.push({ code: "empty", message: "Draft does not contain report content yet." });
  if (!normalized.fields.url) warnings.push({ code: "missing-url", message: "Add a URL before submitting the report." });
  return { valid: errors.length === 0, errors, warnings, draft: normalized };
};

const storageMemory = new Map();
const getStorage = (provided) => {
  if (provided && typeof provided.getItem === "function") return provided;
  if (isBrowser() && window.localStorage) return window.localStorage;
  return {
    getItem: (key) => storageMemory.get(key) || null,
    setItem: (key, value) => storageMemory.set(key, value),
    removeItem: (key) => storageMemory.delete(key),
  };
};

export const createStorageAdapter = (provided) => {
  const storage = getStorage(provided);
  return {
    read(key) { try { return parseJson(storage.getItem(key)); } catch { return null; } },
    write(key, value) { try { storage.setItem(key, safeJson(value)); return true; } catch { return false; } },
    remove(key) { try { storage.removeItem(key); return true; } catch { return false; } },
    has(key) { try { return storage.getItem(key) !== null; } catch { return false; } },
  };
};

export const createDraftStorage = (options = {}) => {
  const adapter = createStorageAdapter(options.storage);
  const key = createDraftKey(options.scope, options.identity);
  return {
    key,
    read() {
      const raw = adapter.read(key);
      if (!raw) return { draft: null, error: null };
      const validation = validateDraft(raw, options);
      return validation.valid ? { draft: validation.draft, error: null, warnings: validation.warnings } : { draft: validation.draft, error: validation.errors[0], warnings: validation.warnings };
    },
    write(draft) {
      const validation = validateDraft(draft, options);
      if (!validation.valid) return { ok: false, error: validation.errors[0], draft: validation.draft };
      const ok = adapter.write(key, validation.draft);
      return { ok, error: ok ? null : { code: "storage-write-failed", message: "Could not save the draft locally." }, draft: validation.draft };
    },
    remove() { return adapter.remove(key); },
    exists() { return adapter.has(key); },
  };
};

export const createDraftController = (options = {}) => {
  const storage = createDraftStorage(options);
  const debounceMs = clamp(asNumber(options.debounceMs, DRAFT_LIMITS.DEFAULT_DEBOUNCE_MS), 0, DRAFT_LIMITS.MAX_DEBOUNCE_MS);
  const listeners = new Set();
  let draft = normalizeDraft(options.initialDraft || createEmptyDraft({ ...options, key: storage.key }));
  let timer = null;
  let destroyed = false;
  let saving = false;
  let retryCount = 0;

  const emit = (event, payload = {}) => {
    listeners.forEach((listener) => {
      try { listener({ event, draft: clone(draft), ...payload }); } catch { /* listener errors are isolated */ }
    });
  };
  const setDraft = (next, event = DRAFT_EVENTS.CHANGE, payload = {}) => {
    if (destroyed) return draft;
    draft = normalizeDraft(next, options);
    emit(event, payload);
    return draft;
  };
  const save = async (reason = "autosave") => {
    if (destroyed || saving || draft.status === DRAFT_STATUS.EMPTY) return { ok: false, skipped: true, draft };
    saving = true;
    emit(DRAFT_EVENTS.SAVE_STARTED, { reason });
    const result = storage.write(draft);
    saving = false;
    if (result.ok) {
      retryCount = 0;
      setDraft(markDraftSaved(result.draft), DRAFT_EVENTS.SAVE_COMPLETED, { reason });
      return { ...result, draft };
    }
    retryCount += 1;
    setDraft({ ...draft, status: DRAFT_STATUS.FAILED }, DRAFT_EVENTS.SAVE_FAILED, { reason, retryCount, error: result.error });
    return { ...result, draft, retryCount };
  };
  const scheduleSave = (reason = "autosave") => {
    if (timer) clearTimeout(timer);
    emit(DRAFT_EVENTS.SAVE_REQUESTED, { reason, debounceMs });
    timer = setTimeout(() => { timer = null; void save(reason); }, debounceMs);
    return timer;
  };
  const update = (patch, reason = "field-change") => {
    const next = updateDraftFields(draft, patch, reason);
    setDraft(next, DRAFT_EVENTS.CHANGE, { reason });
    if (!isDraftEmpty(next.fields)) scheduleSave(reason);
    return next;
  };
  const restore = () => {
    emit(DRAFT_EVENTS.RESTORE_STARTED);
    const result = storage.read();
    if (!result.draft) {
      emit(DRAFT_EVENTS.RESTORE_FAILED, { error: result.error || { code: "not-found", message: "No saved draft was found." } });
      return { ok: false, error: result.error || { code: "not-found", message: "No saved draft was found." }, draft };
    }
    if (result.draft.status === DRAFT_STATUS.EXPIRED) {
      emit(DRAFT_EVENTS.EXPIRED, { draft: result.draft });
      return { ok: false, expired: true, draft: result.draft };
    }
    setDraft(markDraftRestored(result.draft), DRAFT_EVENTS.RESTORE_COMPLETED, { warnings: result.warnings || [] });
    return { ok: true, draft, warnings: result.warnings || [] };
  };
  const discard = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    storage.remove();
    setDraft(createEmptyDraft({ ...options, key: storage.key }), DRAFT_EVENTS.DISCARDED);
    return draft;
  };
  const subscribe = (listener) => {
    if (typeof listener !== "function") return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const destroy = () => {
    if (timer) clearTimeout(timer);
    listeners.clear();
    destroyed = true;
  };
  const getState = () => clone(draft);
  return { getState, update, save, scheduleSave, restore, discard, subscribe, destroy, storage, get retryCount() { return retryCount; } };
};

export const loadDraftSnapshot = (options = {}) => createDraftStorage(options).read();
export const saveDraftSnapshot = (draft, options = {}) => createDraftStorage(options).write(draft);
export const removeDraftSnapshot = (options = {}) => createDraftStorage(options).remove();
export const hasDraftSnapshot = (options = {}) => createDraftStorage(options).exists();

export const createRestoreDecision = (savedDraft, currentFields = {}) => {
  const saved = normalizeDraft(savedDraft);
  const current = normalizeDraftFields(currentFields);
  const currentEmpty = isDraftEmpty(current);
  const savedEmpty = isDraftEmpty(saved.fields);
  if (savedEmpty) return { decision: "ignore", reason: "saved-empty", saved, current };
  if (currentEmpty) return { decision: "restore", reason: "current-empty", saved, current };
  const savedUpdated = asNumber(saved.timestamps.updatedAt, 0);
  return { decision: "review", reason: savedUpdated > 0 ? "both-have-content" : "unknown-age", saved, current };
};

export const mergeDraftFields = (currentFields = {}, savedFields = {}, strategy = "saved") => {
  const current = normalizeDraftFields(currentFields);
  const saved = normalizeDraftFields(savedFields);
  if (strategy === "current") return current;
  if (strategy === "saved") return saved;
  const merged = {};
  DEFAULT_DRAFT_FIELDS.forEach((field) => {
    const currentValue = current[field];
    const savedValue = saved[field];
    const currentPresent = Array.isArray(currentValue) ? currentValue.length > 0 : asText(currentValue).trim() !== "";
    merged[field] = currentPresent ? currentValue : savedValue;
  });
  return normalizeDraftFields(merged);
};

export const getDraftAge = (draft, timestamp = now()) => Math.max(0, timestamp - asNumber(draft?.timestamps?.updatedAt, timestamp));
export const formatDraftAge = (draft, timestamp = now()) => {
  const age = getDraftAge(draft, timestamp);
  if (age < 60000) return "just now";
  if (age < 3600000) return `${Math.floor(age / 60000)}m ago`;
  if (age < 86400000) return `${Math.floor(age / 3600000)}h ago`;
  return `${Math.floor(age / 86400000)}d ago`;
};

export const getDraftStatusLabel = (status) => ({
  [DRAFT_STATUS.EMPTY]: "No draft",
  [DRAFT_STATUS.READY]: "Ready to save",
  [DRAFT_STATUS.DIRTY]: "Unsaved changes",
  [DRAFT_STATUS.SAVING]: "Saving draft",
  [DRAFT_STATUS.SAVED]: "Draft saved",
  [DRAFT_STATUS.RESTORED]: "Draft restored",
  [DRAFT_STATUS.EXPIRED]: "Draft expired",
  [DRAFT_STATUS.CORRUPT]: "Draft unavailable",
  [DRAFT_STATUS.FAILED]: "Save failed",
  [DRAFT_STATUS.DISABLED]: "Autosave disabled",
}[status] || "Draft status unknown");

export const getDraftStatusTone = (status) => ({
  [DRAFT_STATUS.EMPTY]: "neutral",
  [DRAFT_STATUS.READY]: "info",
  [DRAFT_STATUS.DIRTY]: "warning",
  [DRAFT_STATUS.SAVING]: "info",
  [DRAFT_STATUS.SAVED]: "success",
  [DRAFT_STATUS.RESTORED]: "success",
  [DRAFT_STATUS.EXPIRED]: "danger",
  [DRAFT_STATUS.CORRUPT]: "danger",
  [DRAFT_STATUS.FAILED]: "danger",
  [DRAFT_STATUS.DISABLED]: "neutral",
}[status] || "neutral");

export const createDraftAnnouncement = (event, payload = {}) => {
  if (event === DRAFT_EVENTS.SAVE_COMPLETED) return "Your bug report draft was saved locally.";
  if (event === DRAFT_EVENTS.SAVE_FAILED) return "The bug report draft could not be saved. Your changes remain on screen.";
  if (event === DRAFT_EVENTS.RESTORE_COMPLETED) return "Your saved bug report draft was restored.";
  if (event === DRAFT_EVENTS.DISCARDED) return "The saved bug report draft was discarded.";
  if (event === DRAFT_EVENTS.EXPIRED) return "The saved bug report draft has expired.";
  if (event === DRAFT_EVENTS.SAVE_STARTED) return "Saving your bug report draft.";
  if (payload.reason === "field-change") return "Bug report changes recorded.";
  return "Bug report draft state updated.";
};

export const createDraftNotice = (draft, options = {}) => {
  const normalized = normalizeDraft(draft);
  const age = formatDraftAge(normalized);
  return {
    visible: asBool(options.visible, normalized.status !== DRAFT_STATUS.EMPTY),
    status: normalized.status,
    tone: getDraftStatusTone(normalized.status),
    label: getDraftStatusLabel(normalized.status),
    message: normalized.status === DRAFT_STATUS.SAVED ? `Saved locally ${age}.` : getDraftStatusLabel(normalized.status),
    canRestore: normalized.status === DRAFT_STATUS.READY || normalized.status === DRAFT_STATUS.SAVED || normalized.status === DRAFT_STATUS.RESTORED,
    canDiscard: !isDraftEmpty(normalized.fields),
    canRetry: normalized.status === DRAFT_STATUS.FAILED,
  };
};

export const serializeDraftForExport = (draft) => {
  const normalized = normalizeDraft(draft);
  return safeJson({ ...normalized, exportedAt: now(), exportVersion: 1 });
};

export const importDraftFromExport = (serialized, options = {}) => {
  const parsed = typeof serialized === "string" ? parseJson(serialized) : serialized;
  if (!parsed) return { ok: false, error: { code: "invalid-export", message: "The selected draft file is not valid." } };
  const validation = validateDraft(parsed, options);
  return validation.valid ? { ok: true, draft: markDraftRestored(validation.draft), warnings: validation.warnings } : { ok: false, error: validation.errors[0], draft: validation.draft };
};

export const getDraftFieldChanges = (before, after) => {
  const previous = normalizeDraftFields(before);
  const next = normalizeDraftFields(after);
  return DEFAULT_DRAFT_FIELDS.filter((field) => safeJson(previous[field]) !== safeJson(next[field])).map((field) => ({ field, before: previous[field], after: next[field] }));
};

export const createDraftMetrics = (draft) => {
  const normalized = normalizeDraft(draft);
  const populatedFields = DEFAULT_DRAFT_FIELDS.filter((field) => {
    const value = normalized.fields[field];
    return Array.isArray(value) ? value.length > 0 : asText(value).trim() !== "";
  });
  return {
    populatedFields,
    populatedCount: populatedFields.length,
    totalFields: DEFAULT_DRAFT_FIELDS.length,
    completionPercent: Math.round((populatedFields.length / DEFAULT_DRAFT_FIELDS.length) * 100),
    revision: normalized.revision,
    historyCount: normalized.history.length,
    size: normalized.size,
    ageMs: getDraftAge(normalized),
  };
};

export const createDraftReducer = (options = {}) => {
  const initial = normalizeDraft(options.initialDraft || createEmptyDraft(options), options);
  return (state = initial, action = {}) => {
    const current = normalizeDraft(state, options);
    switch (action.type) {
      case DRAFT_EVENTS.CHANGE: return updateDraftFields(current, action.patch, action.reason);
      case DRAFT_EVENTS.SAVE_STARTED: return { ...current, status: DRAFT_STATUS.SAVING };
      case DRAFT_EVENTS.SAVE_COMPLETED: return markDraftSaved(action.draft || current);
      case DRAFT_EVENTS.SAVE_FAILED: return { ...current, status: DRAFT_STATUS.FAILED };
      case DRAFT_EVENTS.RESTORE_COMPLETED: return markDraftRestored(action.draft || current);
      case DRAFT_EVENTS.DISCARDED: return markDraftDiscarded(current);
      case DRAFT_EVENTS.RESET: return createEmptyDraft(options);
      default: return current;
    }
  };
};

export const createDraftHydrationResult = (stored, options = {}) => {
  if (!stored) return { state: "empty", draft: createEmptyDraft(options), shouldPrompt: false, message: "No saved draft found." };
  const validation = validateDraft(stored, options);
  if (!validation.valid && validation.draft.status !== DRAFT_STATUS.EXPIRED) return { state: "invalid", draft: validation.draft, shouldPrompt: false, message: validation.errors[0]?.message || "Saved draft is unavailable." };
  if (validation.draft.status === DRAFT_STATUS.EXPIRED) return { state: "expired", draft: validation.draft, shouldPrompt: true, message: "Saved draft has expired." };
  return { state: "available", draft: validation.draft, shouldPrompt: true, message: `Saved draft from ${formatDraftAge(validation.draft)}.` };
};

export const createAutosavePolicy = (options = {}) => ({
  enabled: options.enabled !== false,
  debounceMs: clamp(asNumber(options.debounceMs, DRAFT_LIMITS.DEFAULT_DEBOUNCE_MS), 0, DRAFT_LIMITS.MAX_DEBOUNCE_MS),
  ttlMs: clamp(asNumber(options.ttlMs, DRAFT_LIMITS.DEFAULT_TTL_MS), 1000, 1000 * 60 * 60 * 24 * 90),
  saveOnBlur: options.saveOnBlur !== false,
  saveOnVisibilityChange: options.saveOnVisibilityChange !== false,
  saveOnUnload: options.saveOnUnload !== false,
  retryLimit: clamp(asNumber(options.retryLimit, DRAFT_LIMITS.RETRY_LIMIT), 0, 10),
  includeAttachments: options.includeAttachments !== false,
  storageScope: limitText(options.storageScope, 100, "url-bug-report"),
});

export const attachDraftLifecycle = (controller, options = {}) => {
  if (!isBrowser() || !controller) return () => {};
  const policy = createAutosavePolicy(options);
  const onBlur = () => { if (policy.enabled && policy.saveOnBlur) void controller.save("window-blur"); };
  const onVisibility = () => { if (document.visibilityState === "hidden" && policy.enabled && policy.saveOnVisibilityChange) void controller.save("visibility-hidden"); };
  const onBeforeUnload = () => { if (policy.enabled && policy.saveOnUnload) void controller.save("before-unload"); };
  window.addEventListener("blur", onBlur);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("beforeunload", onBeforeUnload);
  return () => {
    window.removeEventListener("blur", onBlur);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("beforeunload", onBeforeUnload);
  };
};

export const createDraftFieldProps = (controller, field, options = {}) => ({
  name: field,
  value: controller?.getState?.().fields?.[field] ?? "",
  onChange: (event) => controller?.update?.({ [field]: event?.target?.value ?? event }, "field-change"),
  onBlur: () => { if (options.saveOnBlur !== false) void controller?.save?.("field-blur"); },
  autoComplete: options.autoComplete || "off",
  "data-draft-field": field,
});

export const createDraftDebugSnapshot = (draft) => ({
  preview: getDraftPreview(draft),
  metrics: createDraftMetrics(draft),
  validation: validateDraft(draft),
  notice: createDraftNotice(draft),
  serializedBytes: byteLength(serializeDraftForExport(draft)),
});

const reportDraftAutosave = {
  DRAFT_STATUS,
  DRAFT_EVENTS,
  DRAFT_LIMITS,
  DEFAULT_DRAFT_FIELDS,
  normalizeDraftFields,
  createDraftKey,
  createEmptyDraft,
  normalizeDraft,
  calculateChecksum,
  calculateDraftSize,
  validateDraft,
  updateDraftFields,
  markDraftSaved,
  markDraftRestored,
  createDraftStorage,
  createDraftController,
  loadDraftSnapshot,
  saveDraftSnapshot,
  removeDraftSnapshot,
  hasDraftSnapshot,
  createRestoreDecision,
  mergeDraftFields,
  serializeDraftForExport,
  importDraftFromExport,
  createDraftReducer,
  createDraftHydrationResult,
  createAutosavePolicy,
  attachDraftLifecycle,
  createDraftFieldProps,
  createDraftDebugSnapshot,
};

export default reportDraftAutosave;
