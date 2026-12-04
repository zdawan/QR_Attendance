/**
 * Persistent navigation notices for the report flow.
 *
 * Notices should survive a refresh when they explain important navigation
 * behavior, while temporary observer chatter should disappear. This manager
 * separates persistence, acknowledgement, dismissal, expiration, and live
 * announcement timing so UI components can remain simple.
 */

export const NOTICE_TYPES = Object.freeze({
  navigation: "navigation",
  accessibility: "accessibility",
  privacy: "privacy",
  recovery: "recovery",
  system: "system",
  progress: "progress",
});

export const NOTICE_LEVELS = Object.freeze({
  info: "info",
  success: "success",
  warning: "warning",
  critical: "critical",
});

export const NOTICE_STATUS = Object.freeze({
  active: "active",
  acknowledged: "acknowledged",
  dismissed: "dismissed",
  expired: "expired",
  snoozed: "snoozed",
  archived: "archived",
});

export const NOTICE_STORAGE = Object.freeze({
  namespace: "bug-tracker:navigation-notices",
  version: 2,
  maxNotices: 80,
  maxHistory: 40,
  maxAgeMs: 1000 * 60 * 60 * 24 * 30,
  maxMessageLength: 480,
  maxTitleLength: 120,
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function now() {
  return Date.now();
}

function makeId(value) {
  const source = text(value).trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-|-$/g, "");
  return source.slice(0, 140) || `notice-${now()}`;
}

function safeParse(value) {
  try { return JSON.parse(value); } catch { return null; }
}

function safeStringify(value) {
  try { return JSON.stringify(value); } catch { return ""; }
}

function getStorage(storage) {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try { return window.localStorage; } catch { return null; }
}

function getSessionStorage(storage) {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try { return window.sessionStorage; } catch { return null; }
}

function storageKey(scope = "default") {
  return `${NOTICE_STORAGE.namespace}:${makeId(scope)}`;
}

function normalizeAction(action, index = 0) {
  if (typeof action === "string") return { id: makeId(action), label: action, index };
  return { id: makeId(action?.id || action?.label || `action-${index}`), label: text(action?.label || action?.id), href: text(action?.href), type: text(action?.type || "button"), index };
}

export function createNotice(input = {}, options = {}) {
  const createdAt = now();
  const id = makeId(input.id || `${input.type || NOTICE_TYPES.navigation}-${input.title || input.message || createdAt}`);
  return {
    id,
    version: NOTICE_STORAGE.version,
    type: input.type || NOTICE_TYPES.navigation,
    level: input.level || NOTICE_LEVELS.info,
    status: input.status || NOTICE_STATUS.active,
    title: text(input.title || "Navigation notice").slice(0, NOTICE_STORAGE.maxTitleLength),
    message: text(input.message || input.description).slice(0, NOTICE_STORAGE.maxMessageLength),
    scope: makeId(input.scope || options.scope || "default"),
    route: text(input.route || options.route),
    actions: (Array.isArray(input.actions) ? input.actions : []).slice(0, 4).map(normalizeAction),
    persistent: input.persistent !== false,
    dismissible: input.dismissible !== false,
    requiresAcknowledgement: Boolean(input.requiresAcknowledgement),
    createdAt,
    createdAtIso: new Date(createdAt).toISOString(),
    updatedAt: createdAt,
    expiresAt: Number(input.expiresAt || options.expiresAt || 0),
    snoozedUntil: 0,
    acknowledgedAt: 0,
    dismissedAt: 0,
    metadata: isPlainObject(input.metadata) ? input.metadata : {},
  };
}

function isPlainObject(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

export function isNoticeExpired(notice, at = now()) {
  return Boolean(notice?.expiresAt && notice.expiresAt <= at);
}

export function isNoticeSnoozed(notice, at = now()) {
  return Boolean(notice?.snoozedUntil && notice.snoozedUntil > at);
}

export function isNoticeVisible(notice, options = {}) {
  const at = options.at || now();
  if (!notice || notice.status === NOTICE_STATUS.archived || notice.status === NOTICE_STATUS.dismissed) return false;
  if (isNoticeExpired(notice, at) && !options.includeExpired) return false;
  if (isNoticeSnoozed(notice, at) && !options.includeSnoozed) return false;
  if (options.scope && notice.scope !== makeId(options.scope)) return false;
  if (options.route && notice.route && notice.route !== options.route) return false;
  if (options.type && notice.type !== options.type) return false;
  if (options.level && notice.level !== options.level) return false;
  return true;
}

export function normalizeNotice(notice, options = {}) {
  const created = Number(notice?.createdAt || Date.parse(notice?.createdAtIso || "") || now());
  const normalized = createNotice({ ...notice, id: notice?.id, createdAt: created }, options);
  return { ...normalized, ...notice, id: makeId(notice?.id || normalized.id), actions: (notice?.actions || normalized.actions).map(normalizeAction), createdAt: created, createdAtIso: new Date(created).toISOString(), updatedAt: Number(notice?.updatedAt || created), expiresAt: Number(notice?.expiresAt || 0), snoozedUntil: Number(notice?.snoozedUntil || 0), acknowledgedAt: Number(notice?.acknowledgedAt || 0), dismissedAt: Number(notice?.dismissedAt || 0) };
}

export function normalizeNoticeList(notices, options = {}) {
  const list = Array.isArray(notices) ? notices : [];
  const map = new Map();
  list.forEach((notice) => { const normalized = normalizeNotice(notice, options); if (normalized.id) map.set(normalized.id, normalized); });
  return Array.from(map.values()).sort((left, right) => right.updatedAt - left.updatedAt).slice(0, NOTICE_STORAGE.maxNotices);
}

export function validateNotice(notice) {
  const errors = [];
  if (!notice || typeof notice !== "object") errors.push("Notice is not an object.");
  if (notice && !text(notice.id)) errors.push("Notice id is missing.");
  if (notice && !text(notice.message)) errors.push("Notice message is missing.");
  if (notice && !Object.values(NOTICE_LEVELS).includes(notice.level)) errors.push("Notice level is invalid.");
  if (notice && !Object.values(NOTICE_STATUS).includes(notice.status)) errors.push("Notice status is invalid.");
  return { valid: errors.length === 0, errors };
}

export function addNotice(notices, input, options = {}) {
  const notice = normalizeNotice(createNotice(input, options), options);
  const next = normalizeNoticeList([notice, ...(Array.isArray(notices) ? notices : [])], options);
  return { notices: next, notice, changed: !notices?.some((item) => item.id === notice.id), status: NOTICE_STATUS.active };
}

export function updateNotice(notices, id, patch = {}) {
  const target = makeId(id);
  let changed = false;
  const next = normalizeNoticeList((Array.isArray(notices) ? notices : []).map((notice) => {
    if (notice.id !== target) return notice;
    changed = true;
    return normalizeNotice({ ...notice, ...patch, id: target, updatedAt: now() });
  }));
  return { notices: next, notice: next.find((notice) => notice.id === target) || null, changed };
}

export function acknowledgeNotice(notices, id, metadata = {}) {
  return updateNotice(notices, id, { status: NOTICE_STATUS.acknowledged, acknowledgedAt: now(), metadata: { ...(metadata || {}) } });
}

export function dismissNotice(notices, id, reason = "user") {
  return updateNotice(notices, id, { status: NOTICE_STATUS.dismissed, dismissedAt: now(), metadata: { dismissReason: text(reason).slice(0, 80) } });
}

export function archiveNotice(notices, id) {
  return updateNotice(notices, id, { status: NOTICE_STATUS.archived });
}

export function snoozeNotice(notices, id, durationMs = 1000 * 60 * 60) {
  return updateNotice(notices, id, { status: NOTICE_STATUS.snoozed, snoozedUntil: now() + Math.max(1000, durationMs) });
}

export function restoreNotice(notices, id) {
  return updateNotice(notices, id, { status: NOTICE_STATUS.active, snoozedUntil: 0, dismissedAt: 0 });
}

export function expireNotices(notices, at = now()) {
  let changed = false;
  const next = normalizeNoticeList((Array.isArray(notices) ? notices : []).map((notice) => {
    if (isNoticeExpired(notice, at) && notice.status !== NOTICE_STATUS.expired) { changed = true; return { ...notice, status: NOTICE_STATUS.expired, updatedAt: at }; }
    return notice;
  }));
  return { notices: next, changed, expiredCount: next.filter((notice) => notice.status === NOTICE_STATUS.expired).length };
}

export function clearNotices(notices, options = {}) {
  const before = Array.isArray(notices) ? notices : [];
  const next = before.filter((notice) => {
    if (options.keepPersistent && notice.persistent) return true;
    if (options.scope && notice.scope !== makeId(options.scope)) return true;
    if (options.type && notice.type !== options.type) return true;
    if (options.includeDismissed !== true && notice.status === NOTICE_STATUS.dismissed) return true;
    return false;
  });
  return { notices: normalizeNoticeList(next), removedCount: before.length - next.length };
}

export function getVisibleNotices(notices, options = {}) {
  return normalizeNoticeList(notices).filter((notice) => isNoticeVisible(notice, options));
}

export function getUnreadNotices(notices, options = {}) {
  return getVisibleNotices(notices, options).filter((notice) => notice.status === NOTICE_STATUS.active || notice.status === NOTICE_STATUS.snoozed);
}

export function getNoticeCounts(notices, options = {}) {
  return normalizeNoticeList(notices).filter((notice) => !options.scope || notice.scope === makeId(options.scope)).reduce((counts, notice) => { counts.total += 1; counts[notice.status] = (counts[notice.status] || 0) + 1; counts[notice.level] = (counts[notice.level] || 0) + 1; counts[notice.type] = (counts[notice.type] || 0) + 1; return counts; }, { total: 0, active: 0, acknowledged: 0, dismissed: 0, expired: 0, snoozed: 0, archived: 0, info: 0, success: 0, warning: 0, critical: 0 });
}

export function getHighestNotice(notices, options = {}) {
  const rank = { info: 1, success: 1, warning: 2, critical: 3 };
  return getVisibleNotices(notices, options).sort((left, right) => (rank[right.level] || 0) - (rank[left.level] || 0) || right.updatedAt - left.updatedAt)[0] || null;
}

export function getNoticeById(notices, id) {
  return normalizeNoticeList(notices).find((notice) => notice.id === makeId(id)) || null;
}

export function getNoticeMessage(notice) {
  if (!notice) return "";
  if (notice.title && notice.message) return `${notice.title}: ${notice.message}`;
  return notice.title || notice.message || "Navigation notice";
}

export function getNoticeAnnouncement(notice, action = "updated") {
  if (!notice) return "";
  const prefix = action === "dismissed" ? "Dismissed" : action === "acknowledged" ? "Acknowledged" : "Updated";
  return `${prefix}: ${getNoticeMessage(notice)}`.slice(0, NOTICE_STORAGE.maxMessageLength);
}

export function createNoticeSnapshot(notices, options = {}) {
  const list = normalizeNoticeList(notices, options);
  return { version: NOTICE_STORAGE.version, savedAt: now(), scope: makeId(options.scope || "default"), notices: list, unreadCount: getUnreadNotices(list, options).length };
}

export function serializeNoticeSnapshot(snapshot) {
  return safeStringify(snapshot);
}

export function deserializeNoticeSnapshot(raw, options = {}) {
  const parsed = typeof raw === "string" ? safeParse(raw) : raw;
  if (!parsed || !Array.isArray(parsed.notices)) return { valid: false, notices: [], errors: ["Notice storage is invalid."] };
  const notices = normalizeNoticeList(parsed.notices, options);
  const invalid = notices.map(validateNotice).some((result) => !result.valid);
  return { valid: !invalid, notices, snapshot: { ...parsed, notices }, errors: invalid ? ["One or more notices were invalid."] : [] };
}

export function readNoticeSnapshot(scope = "default", options = {}) {
  const storage = getStorage(options.storage);
  const key = storageKey(scope);
  if (!storage) return { status: "unavailable", key, notices: [], errors: ["Local storage is unavailable."] };
  try { const result = deserializeNoticeSnapshot(storage.getItem(key), { scope }); return { status: result.valid ? "restored" : "corrupted", key, notices: result.notices, snapshot: result.snapshot, errors: result.errors }; } catch { return { status: "error", key, notices: [], errors: ["Could not read navigation notices."] }; }
}

export function writeNoticeSnapshot(scope, notices, options = {}) {
  const storage = getStorage(options.storage);
  const key = storageKey(scope);
  if (!storage) return { status: "unavailable", key, errors: ["Local storage is unavailable."] };
  const snapshot = createNoticeSnapshot(notices, { ...options, scope });
  const serialized = serializeNoticeSnapshot(snapshot);
  try { storage.setItem(key, serialized); return { status: "saved", key, snapshot, errors: [] }; } catch { return { status: "error", key, errors: ["Could not save navigation notices."] }; }
}

export function removeNoticeSnapshot(scope, options = {}) {
  const storage = getStorage(options.storage);
  const key = storageKey(scope);
  if (!storage) return { status: "unavailable", key, removed: false };
  try { storage.removeItem(key); return { status: "removed", key, removed: true }; } catch { return { status: "error", key, removed: false }; }
}

export function subscribeNoticeStorage(scope, listener, options = {}) {
  if (typeof window === "undefined" || !window.addEventListener) return () => {};
  const key = storageKey(scope);
  const handler = (event) => { if (event.key !== key) return; listener(readNoticeSnapshot(scope, options)); };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}

export function createNoticeController(options = {}) {
  let notices = normalizeNoticeList(options.notices || [], options);
  const listeners = new Set();
  let timer = null;
  const emit = (event) => listeners.forEach((listener) => { try { listener({ ...event, notices }); } catch { /* isolate subscribers */ } });
  const commit = (result, event = {}) => { notices = result.notices || notices; emit({ ...event, result }); return result; };
  const controller = {
    getNotices: () => notices,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    add(input) { return commit(addNotice(notices, input, options), { type: "add" }); },
    acknowledge(id) { return commit(acknowledgeNotice(notices, id), { type: "acknowledge", id }); },
    dismiss(id, reason) { return commit(dismissNotice(notices, id, reason), { type: "dismiss", id }); },
    snooze(id, duration) { return commit(snoozeNotice(notices, id, duration), { type: "snooze", id }); },
    restore(id) { return commit(restoreNotice(notices, id), { type: "restore", id }); },
    expire() { return commit(expireNotices(notices), { type: "expire" }); },
    clear(clearOptions) { return commit(clearNotices(notices, clearOptions), { type: "clear" }); },
    read() { const result = readNoticeSnapshot(options.scope, options); notices = result.notices; emit({ type: "read", result }); return result; },
    save() { const result = writeNoticeSnapshot(options.scope, notices, options); emit({ type: "save", result }); return result; },
    scheduleSave(delay = options.debounceMs || 300) { if (timer) clearTimeout(timer); timer = setTimeout(() => { timer = null; controller.save(); }, delay); return { status: "scheduled" }; },
    destroy() { if (timer) clearTimeout(timer); listeners.clear(); },
  };
  return controller;
}

export function getNoticeStyle(level) {
  return { info: "blue", success: "green", warning: "amber", critical: "red" }[level] || "slate";
}

export function getNoticeActionState(notice) {
  return { canDismiss: Boolean(notice?.dismissible), canAcknowledge: Boolean(notice?.requiresAcknowledgement || notice?.status === NOTICE_STATUS.active), canSnooze: Boolean(notice?.persistent), isVisible: isNoticeVisible(notice), isUnread: notice?.status === NOTICE_STATUS.active };
}

export function getNoticeRecoveryState(notices, scope = "default") {
  const result = readNoticeSnapshot(scope);
  const current = getVisibleNotices(notices, { scope });
  return { hasSaved: result.notices.length > 0, savedCount: result.notices.length, currentCount: current.length, unreadCount: getUnreadNotices(current).length, status: result.status, errors: result.errors || [] };
}

const navigationNotices = {
  NOTICE_LEVELS,
  NOTICE_STATUS,
  NOTICE_STORAGE,
  NOTICE_TYPES,
  acknowledgeNotice,
  addNotice,
  archiveNotice,
  clearNotices,
  createNotice,
  createNoticeController,
  createNoticeSnapshot,
  deserializeNoticeSnapshot,
  dismissNotice,
  expireNotices,
  getHighestNotice,
  getNoticeActionState,
  getNoticeAnnouncement,
  getNoticeCounts,
  getNoticeRecoveryState,
  getVisibleNotices,
  normalizeNoticeList,
  readNoticeSnapshot,
  restoreNotice,
  snoozeNotice,
  subscribeNoticeStorage,
  writeNoticeSnapshot,
};

export default navigationNotices;
