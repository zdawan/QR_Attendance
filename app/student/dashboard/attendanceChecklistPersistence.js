/**
 * Local checklist persistence.
 *
 * Checklist progress is useful only if a refresh does not erase it. This
 * adapter keeps storage browser-local, validates every restored record, and
 * exposes recovery-friendly results instead of allowing malformed storage to
 * break the report flow.
 */

export const CHECKLIST_STORAGE_VERSION = 3;
export const CHECKLIST_STORAGE_NAMESPACE = "bug-tracker:test-checklist";
export const CHECKLIST_STORAGE_LIMITS = Object.freeze({
  maxRecords: 12,
  maxRecordAgeMs: 1000 * 60 * 60 * 24 * 14,
  maxPayloadBytes: 250000,
  maxHistory: 10,
  debounceMs: 350,
});

export const PERSISTENCE_STATUS = Object.freeze({
  idle: "idle",
  loading: "loading",
  saving: "saving",
  saved: "saved",
  restored: "restored",
  expired: "expired",
  unavailable: "unavailable",
  corrupted: "corrupted",
  blocked: "blocked",
  error: "error",
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function now() {
  return Date.now();
}

function safeJsonParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function safeJsonStringify(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

function byteLength(value) {
  return text(value).length * 2;
}

function isObject(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function getStorage(storage) {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function getSessionStorage(storage) {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function normalizeKeyPart(value) {
  return text(value).trim().replace(/[^a-z0-9._-]/gi, "-").slice(0, 120) || "default";
}

export function createChecklistStorageKey(identity, namespace = CHECKLIST_STORAGE_NAMESPACE) {
  return `${namespace}:${normalizeKeyPart(identity)}`;
}

export function createChecklistRecord({ identity = "default", requirements = [], context = {}, metadata = {} } = {}) {
  const savedAt = new Date().toISOString();
  return {
    version: CHECKLIST_STORAGE_VERSION,
    identity: normalizeKeyPart(identity),
    savedAt,
    savedAtMs: now(),
    context: sanitizeContext(context),
    requirements: sanitizeRequirements(requirements),
    metadata: sanitizeMetadata(metadata),
  };
}

function sanitizeContext(context) {
  if (!isObject(context)) return {};
  const safe = {};
  ["routeKind", "protocol", "origin", "pathname", "queryCount", "hasQuery", "hasFragment", "hasSensitiveQuery", "hasSensitivePath"].forEach((key) => {
    if (context[key] !== undefined) safe[key] = typeof context[key] === "string" ? text(context[key]).slice(0, 240) : context[key];
  });
  return safe;
}

function sanitizeMetadata(metadata) {
  if (!isObject(metadata)) return {};
  const safe = {};
  ["source", "page", "schema", "device", "createdBy"].forEach((key) => {
    if (metadata[key] !== undefined) safe[key] = text(metadata[key]).slice(0, 120);
  });
  return safe;
}

function sanitizeRequirements(requirements) {
  if (!Array.isArray(requirements)) return [];
  return requirements.slice(0, 120).map((requirement) => ({
    id: text(requirement?.id).slice(0, 160),
    group: text(requirement?.group).slice(0, 80),
    title: text(requirement?.title).slice(0, 160),
    priority: text(requirement?.priority).slice(0, 40),
    evidence: text(requirement?.evidence).slice(0, 80),
    status: text(requirement?.status || "pending").slice(0, 40),
    evidenceData: sanitizeEvidence(requirement?.evidenceData),
    updatedAt: text(requirement?.updatedAt).slice(0, 60),
    skipReason: text(requirement?.skipReason).slice(0, 240),
    blockReason: text(requirement?.blockReason).slice(0, 240),
  })).filter((requirement) => requirement.id);
}

function sanitizeEvidence(evidence) {
  if (!isObject(evidence)) return null;
  const safe = {};
  ["note", "result", "source", "type"].forEach((key) => {
    if (evidence[key] !== undefined) safe[key] = text(evidence[key]).slice(0, 500);
  });
  if (evidence.checkedAt) safe.checkedAt = text(evidence.checkedAt).slice(0, 60);
  return safe;
}

export function validateChecklistRecord(record, options = {}) {
  const { allowExpired = false, identity } = options;
  const errors = [];
  if (!isObject(record)) errors.push("Record is not an object.");
  if (isObject(record) && !Number.isInteger(record.version)) errors.push("Record version is missing.");
  if (isObject(record) && record.version > CHECKLIST_STORAGE_VERSION) errors.push("Record was created by a newer version.");
  if (isObject(record) && !text(record.identity)) errors.push("Record identity is missing.");
  if (identity && isObject(record) && normalizeKeyPart(identity) !== normalizeKeyPart(record.identity)) errors.push("Record identity does not match.");
  if (isObject(record) && !Array.isArray(record.requirements)) errors.push("Requirement data is missing.");
  if (isObject(record) && !allowExpired && isRecordExpired(record)) errors.push("Record has expired.");
  return { valid: errors.length === 0, errors, expired: isObject(record) && isRecordExpired(record) };
}

export function isRecordExpired(record, maxAgeMs = CHECKLIST_STORAGE_LIMITS.maxRecordAgeMs) {
  const timestamp = Number(record?.savedAtMs || Date.parse(record?.savedAt || ""));
  return !timestamp || now() - timestamp > maxAgeMs;
}

export function migrateChecklistRecord(record) {
  if (!isObject(record)) return null;
  const migrated = { ...record };
  const sourceVersion = Number(record.version || 1);
  if (sourceVersion < 2) {
    migrated.requirements = Array.isArray(record.items) ? record.items : record.requirements || [];
    delete migrated.items;
  }
  if (sourceVersion < 3) {
    migrated.context = migrated.context || {};
    migrated.metadata = migrated.metadata || {};
    migrated.savedAtMs = migrated.savedAtMs || Date.parse(migrated.savedAt || "") || now();
  }
  migrated.version = CHECKLIST_STORAGE_VERSION;
  return createChecklistRecord({ identity: migrated.identity, requirements: migrated.requirements, context: migrated.context, metadata: migrated.metadata });
}

export function serializeChecklistRecord(record) {
  const migrated = migrateChecklistRecord(record);
  const serialized = safeJsonStringify(migrated);
  return serialized && byteLength(serialized) <= CHECKLIST_STORAGE_LIMITS.maxPayloadBytes ? serialized : "";
}

export function deserializeChecklistRecord(value, options = {}) {
  const parsed = typeof value === "string" ? safeJsonParse(value) : value;
  if (!parsed) return { status: PERSISTENCE_STATUS.corrupted, record: null, errors: ["Stored data is not valid JSON."] };
  const migrated = migrateChecklistRecord(parsed);
  const validation = validateChecklistRecord(migrated, options);
  if (!validation.valid) return { status: validation.expired ? PERSISTENCE_STATUS.expired : PERSISTENCE_STATUS.corrupted, record: null, errors: validation.errors, expired: validation.expired };
  return { status: PERSISTENCE_STATUS.restored, record: migrated, errors: [] };
}

export function readChecklistRecord(identity, options = {}) {
  const storage = getStorage(options.storage);
  if (!storage) return { status: PERSISTENCE_STATUS.unavailable, record: null, errors: ["Local storage is unavailable."] };
  const key = createChecklistStorageKey(identity, options.namespace || CHECKLIST_STORAGE_NAMESPACE);
  try {
    const raw = storage.getItem(key);
    if (!raw) return { status: PERSISTENCE_STATUS.idle, record: null, errors: [] };
    const result = deserializeChecklistRecord(raw, { identity, allowExpired: options.allowExpired });
    if (result.status === PERSISTENCE_STATUS.expired && options.removeExpired !== false) {
      try { storage.removeItem(key); } catch { /* best effort cleanup */ }
    }
    return { ...result, key };
  } catch {
    return { status: PERSISTENCE_STATUS.error, record: null, key, errors: ["Could not read local checklist data."] };
  }
}

export function writeChecklistRecord(record, options = {}) {
  const storage = getStorage(options.storage);
  if (!storage) return { status: PERSISTENCE_STATUS.unavailable, record: null, errors: ["Local storage is unavailable."] };
  const normalized = createChecklistRecord(record);
  const serialized = serializeChecklistRecord(normalized);
  const key = createChecklistStorageKey(normalized.identity, options.namespace || CHECKLIST_STORAGE_NAMESPACE);
  if (!serialized) return { status: PERSISTENCE_STATUS.blocked, record: null, key, errors: ["Checklist data exceeds the local storage limit."] };
  try {
    storage.setItem(key, serialized);
    return { status: PERSISTENCE_STATUS.saved, record: normalized, key, errors: [] };
  } catch {
    return { status: PERSISTENCE_STATUS.error, record: null, key, errors: ["Could not save checklist data locally."] };
  }
}

export function removeChecklistRecord(identity, options = {}) {
  const storage = getStorage(options.storage);
  if (!storage) return { status: PERSISTENCE_STATUS.unavailable, removed: false, errors: ["Local storage is unavailable."] };
  const key = createChecklistStorageKey(identity, options.namespace || CHECKLIST_STORAGE_NAMESPACE);
  try {
    storage.removeItem(key);
    return { status: PERSISTENCE_STATUS.idle, removed: true, key, errors: [] };
  } catch {
    return { status: PERSISTENCE_STATUS.error, removed: false, key, errors: ["Could not remove local checklist data."] };
  }
}

export function listChecklistRecords(options = {}) {
  const storage = getStorage(options.storage);
  if (!storage) return { status: PERSISTENCE_STATUS.unavailable, records: [], errors: ["Local storage is unavailable."] };
  const namespace = options.namespace || CHECKLIST_STORAGE_NAMESPACE;
  const records = [];
  const errors = [];
  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (!key || !key.startsWith(`${namespace}:`)) continue;
      const result = deserializeChecklistRecord(storage.getItem(key), { allowExpired: options.allowExpired });
      if (result.record) records.push({ key, record: result.record }); else if (result.errors.length) errors.push({ key, errors: result.errors });
    }
  } catch {
    return { status: PERSISTENCE_STATUS.error, records, errors: ["Could not enumerate local checklist data."] };
  }
  records.sort((left, right) => Number(right.record.savedAtMs) - Number(left.record.savedAtMs));
  return { status: PERSISTENCE_STATUS.restored, records: records.slice(0, CHECKLIST_STORAGE_LIMITS.maxRecords), errors };
}

export function pruneChecklistRecords(options = {}) {
  const result = listChecklistRecords({ ...options, allowExpired: true });
  if (!result.records.length) return result;
  const storage = getStorage(options.storage);
  if (!storage) return result;
  const cutoff = now() - (options.maxAgeMs || CHECKLIST_STORAGE_LIMITS.maxRecordAgeMs);
  const removed = [];
  result.records.forEach(({ key, record }) => {
    if (Number(record.savedAtMs) < cutoff) {
      try { storage.removeItem(key); removed.push(key); } catch { /* best effort cleanup */ }
    }
  });
  return { ...result, removed, records: result.records.filter(({ key }) => !removed.includes(key)) };
}

export function createPersistenceController(options = {}) {
  let timer = null;
  let destroyed = false;
  const listeners = new Set();
  const emit = (event) => listeners.forEach((listener) => { try { listener(event); } catch { /* listener isolation */ } });
  const controller = {
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    read(identity) { const result = readChecklistRecord(identity, options); emit({ type: "read", ...result }); return result; },
    save(record) { const result = writeChecklistRecord(record, options); emit({ type: "save", ...result }); return result; },
    schedule(record) {
      if (destroyed) return { status: PERSISTENCE_STATUS.blocked, errors: ["Controller is destroyed."] };
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { timer = null; controller.save(record); }, options.debounceMs || CHECKLIST_STORAGE_LIMITS.debounceMs);
      return { status: PERSISTENCE_STATUS.saving, scheduled: true };
    },
    remove(identity) { const result = removeChecklistRecord(identity, options); emit({ type: "remove", ...result }); return result; },
    destroy() { destroyed = true; if (timer) clearTimeout(timer); timer = null; listeners.clear(); },
  };
  return controller;
}

export function subscribeToChecklistStorage(identity, listener, options = {}) {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return () => {};
  const key = createChecklistStorageKey(identity, options.namespace || CHECKLIST_STORAGE_NAMESPACE);
  const handler = (event) => {
    if (event.key !== key) return;
    const result = deserializeChecklistRecord(event.newValue, { identity, allowExpired: false });
    listener({ type: "external-change", ...result, key });
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}

export function createRecoverySnapshot(record, options = {}) {
  const session = getSessionStorage(options.sessionStorage);
  if (!session) return { status: PERSISTENCE_STATUS.unavailable, errors: ["Session storage is unavailable."] };
  const key = `${CHECKLIST_STORAGE_NAMESPACE}:recovery:${normalizeKeyPart(record?.identity)}`;
  const serialized = serializeChecklistRecord(record);
  if (!serialized) return { status: PERSISTENCE_STATUS.blocked, errors: ["Recovery data exceeds the storage limit."] };
  try { session.setItem(key, serialized); return { status: PERSISTENCE_STATUS.saved, key }; } catch { return { status: PERSISTENCE_STATUS.error, errors: ["Could not save a recovery snapshot."] }; }
}

export function readRecoverySnapshot(identity, options = {}) {
  const session = getSessionStorage(options.sessionStorage);
  if (!session) return { status: PERSISTENCE_STATUS.unavailable, record: null };
  const key = `${CHECKLIST_STORAGE_NAMESPACE}:recovery:${normalizeKeyPart(identity)}`;
  try { return { key, ...deserializeChecklistRecord(session.getItem(key), { identity, allowExpired: true }) }; } catch { return { status: PERSISTENCE_STATUS.error, record: null, key }; }
}

export function removeRecoverySnapshot(identity, options = {}) {
  const session = getSessionStorage(options.sessionStorage);
  if (!session) return { status: PERSISTENCE_STATUS.unavailable, removed: false };
  const key = `${CHECKLIST_STORAGE_NAMESPACE}:recovery:${normalizeKeyPart(identity)}`;
  try { session.removeItem(key); return { status: PERSISTENCE_STATUS.idle, removed: true, key }; } catch { return { status: PERSISTENCE_STATUS.error, removed: false, key }; }
}

export function getPersistenceNotice(result) {
  const messages = {
    [PERSISTENCE_STATUS.saved]: "Checklist progress saved locally.",
    [PERSISTENCE_STATUS.restored]: "Previous checklist progress restored.",
    [PERSISTENCE_STATUS.expired]: "Saved checklist progress expired and was cleared.",
    [PERSISTENCE_STATUS.unavailable]: "Local saving is unavailable in this browser.",
    [PERSISTENCE_STATUS.corrupted]: "Saved checklist data could not be restored.",
    [PERSISTENCE_STATUS.error]: "Checklist progress could not be saved locally.",
    [PERSISTENCE_STATUS.blocked]: "Checklist data was too large to save locally.",
  };
  return messages[result?.status] || "Checklist progress is ready.";
}

const checklistPersistence = {
  CHECKLIST_STORAGE_LIMITS,
  CHECKLIST_STORAGE_NAMESPACE,
  CHECKLIST_STORAGE_VERSION,
  PERSISTENCE_STATUS,
  createChecklistRecord,
  createChecklistStorageKey,
  createPersistenceController,
  createRecoverySnapshot,
  deserializeChecklistRecord,
  getPersistenceNotice,
  listChecklistRecords,
  migrateChecklistRecord,
  pruneChecklistRecords,
  readChecklistRecord,
  readRecoverySnapshot,
  removeChecklistRecord,
  removeRecoverySnapshot,
  serializeChecklistRecord,
  subscribeToChecklistStorage,
  validateChecklistRecord,
  writeChecklistRecord,
};

export default checklistPersistence;
