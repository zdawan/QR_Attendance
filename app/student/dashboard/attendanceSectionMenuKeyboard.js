/**
 * Keyboard interaction model for report section menus.
 *
 * The menu supports roving focus, typeahead, directional navigation, and
 * predictable activation without coupling those rules to a particular JSX
 * layout. The helpers are pure so they can be used by browser tests as well
 * as the floating menu component.
 */

export const MENU_KEYS = Object.freeze({
  arrowDown: "ArrowDown",
  arrowUp: "ArrowUp",
  arrowLeft: "ArrowLeft",
  arrowRight: "ArrowRight",
  home: "Home",
  end: "End",
  enter: "Enter",
  space: " ",
  escape: "Escape",
  tab: "Tab",
  pageUp: "PageUp",
  pageDown: "PageDown",
});

export const MENU_KEYBOARD_ACTIONS = Object.freeze({
  next: "next",
  previous: "previous",
  first: "first",
  last: "last",
  activate: "activate",
  close: "close",
  pageNext: "page-next",
  pagePrevious: "page-previous",
  typeahead: "typeahead",
  noop: "noop",
});

export const MENU_KEYBOARD_LIMITS = Object.freeze({
  typeaheadWindowMs: 700,
  maxTypeaheadLength: 40,
  pageSize: 5,
  maxItems: 100,
  announcementLength: 200,
});

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function normalize(value) {
  return text(value).trim().toLocaleLowerCase();
}

function normalizeItem(item, index) {
  if (typeof item === "string") return { id: item, label: item, index, disabled: false, available: true };
  return { ...item, id: text(item?.id || item?.value || `item-${index}`), label: text(item?.label || item?.title || item?.id || `Item ${index + 1}`), index, disabled: Boolean(item?.disabled), available: item?.available !== false };
}

export function normalizeMenuItems(items = []) {
  const seen = new Set();
  return (Array.isArray(items) ? items : []).slice(0, MENU_KEYBOARD_LIMITS.maxItems).map(normalizeItem).filter((item) => { if (seen.has(item.id)) return false; seen.add(item.id); return true; });
}

export function isNavigableItem(item) {
  return Boolean(item && !item.disabled && item.available !== false);
}

export function getNavigableItems(items = []) {
  return normalizeMenuItems(items).filter(isNavigableItem);
}

export function getItemIndex(items, id) {
  return getNavigableItems(items).findIndex((item) => item.id === text(id));
}

export function getItemAt(items, index) {
  const list = getNavigableItems(items);
  return list[index] || null;
}

export function clampIndex(items, index) {
  const list = getNavigableItems(items);
  if (!list.length) return -1;
  return Math.max(0, Math.min(list.length - 1, Number(index) || 0));
}

export function wrapIndex(items, index) {
  const list = getNavigableItems(items);
  if (!list.length) return -1;
  const next = Number(index) || 0;
  return ((next % list.length) + list.length) % list.length;
}

export function getFirstItem(items) {
  return getItemAt(items, 0);
}

export function getLastItem(items) {
  const list = getNavigableItems(items);
  return list[list.length - 1] || null;
}

export function getNextItem(items, currentId, options = {}) {
  const list = getNavigableItems(items);
  if (!list.length) return null;
  const currentIndex = getItemIndex(list, currentId);
  const step = options.step || 1;
  const index = options.wrap === false ? clampIndex(list, currentIndex < 0 ? 0 : currentIndex + step) : wrapIndex(list, currentIndex < 0 ? 0 : currentIndex + step);
  return list[index] || null;
}

export function getPreviousItem(items, currentId, options = {}) {
  return getNextItem(items, currentId, { ...options, step: -(options.step || 1) });
}

export function getPageItem(items, currentId, direction, pageSize = MENU_KEYBOARD_LIMITS.pageSize) {
  return getNextItem(items, currentId, { step: direction * pageSize, wrap: false });
}

export function findItemByPrefix(items, prefix, options = {}) {
  const list = getNavigableItems(items);
  const needle = normalize(prefix);
  if (!needle) return null;
  const start = Math.max(0, getItemIndex(list, options.currentId) + 1);
  const ordered = [...list.slice(start), ...list.slice(0, start)];
  return ordered.find((item) => normalize(item.label).startsWith(needle) || normalize(item.id).startsWith(needle)) || null;
}

export function findItemByText(items, query, options = {}) {
  const list = getNavigableItems(items);
  const needle = normalize(query);
  if (!needle) return null;
  const start = Math.max(0, getItemIndex(list, options.currentId) + 1);
  const ordered = [...list.slice(start), ...list.slice(0, start)];
  return ordered.find((item) => normalize(item.label).includes(needle) || normalize(item.id).includes(needle)) || null;
}

export function createTypeaheadState() {
  return { buffer: "", lastAt: 0, lastMatchId: "", repeated: false };
}

export function resetTypeahead(state = createTypeaheadState()) {
  return { ...state, buffer: "", lastAt: 0, lastMatchId: "", repeated: false };
}

export function appendTypeahead(state, character, at = Date.now()) {
  const value = text(character).toLocaleLowerCase();
  if (!value || value.length !== 1 || /[\s\u0000-\u001f]/.test(value)) return state;
  const withinWindow = state.lastAt && at - state.lastAt <= MENU_KEYBOARD_LIMITS.typeaheadWindowMs;
  const repeated = withinWindow && state.buffer.length === 1 && state.buffer === value;
  const buffer = (withinWindow && !repeated ? `${state.buffer}${value}` : value).slice(-MENU_KEYBOARD_LIMITS.maxTypeaheadLength);
  return { buffer, lastAt: at, lastMatchId: state.lastMatchId, repeated };
}

export function resolveTypeahead(items, state, options = {}) {
  const next = appendTypeahead(state, options.character, options.at);
  if (!next.buffer) return { state: next, item: null };
  const item = next.repeated ? getNextItem(items, options.currentId, { wrap: true }) : findItemByPrefix(items, next.buffer, { currentId: options.currentId });
  return { state: { ...next, lastMatchId: item?.id || next.lastMatchId }, item };
}

export function getKeyAction(key, options = {}) {
  if (key === MENU_KEYS.arrowDown || (options.orientation === "horizontal" && key === MENU_KEYS.arrowRight)) return MENU_KEYBOARD_ACTIONS.next;
  if (key === MENU_KEYS.arrowUp || (options.orientation === "horizontal" && key === MENU_KEYS.arrowLeft)) return MENU_KEYBOARD_ACTIONS.previous;
  if (key === MENU_KEYS.arrowRight && options.orientation !== "vertical") return MENU_KEYBOARD_ACTIONS.next;
  if (key === MENU_KEYS.arrowLeft && options.orientation !== "vertical") return MENU_KEYBOARD_ACTIONS.previous;
  if (key === MENU_KEYS.home) return MENU_KEYBOARD_ACTIONS.first;
  if (key === MENU_KEYS.end) return MENU_KEYBOARD_ACTIONS.last;
  if (key === MENU_KEYS.pageUp) return MENU_KEYBOARD_ACTIONS.pagePrevious;
  if (key === MENU_KEYS.pageDown) return MENU_KEYBOARD_ACTIONS.pageNext;
  if (key === MENU_KEYS.enter || key === MENU_KEYS.space) return MENU_KEYBOARD_ACTIONS.activate;
  if (key === MENU_KEYS.escape) return MENU_KEYBOARD_ACTIONS.close;
  return MENU_KEYBOARD_ACTIONS.noop;
}

export function isPrintableKey(eventOrKey) {
  const key = typeof eventOrKey === "string" ? eventOrKey : eventOrKey?.key;
  return text(key).length === 1 && !eventOrKey?.ctrlKey && !eventOrKey?.metaKey && !eventOrKey?.altKey;
}

export function createKeyboardState(options = {}) {
  const items = normalizeMenuItems(options.items);
  const navigable = getNavigableItems(items);
  const activeId = text(options.activeId || navigable[0]?.id);
  return { items, activeId, focusedId: text(options.focusedId || activeId), open: Boolean(options.open), orientation: options.orientation || "vertical", typeahead: createTypeaheadState(), lastAction: MENU_KEYBOARD_ACTIONS.noop, lastKey: "", lastAt: 0, announcement: "", restoreFocusId: text(options.restoreFocusId), wrap: options.wrap !== false, pageSize: options.pageSize || MENU_KEYBOARD_LIMITS.pageSize };
}

function announcementFor(action, item, state) {
  if (!item) return action === MENU_KEYBOARD_ACTIONS.close ? "Menu closed." : "No section available.";
  if (action === MENU_KEYBOARD_ACTIONS.activate) return `${item.label} selected.`;
  if (action === MENU_KEYBOARD_ACTIONS.first) return `First section: ${item.label}.`;
  if (action === MENU_KEYBOARD_ACTIONS.last) return `Last section: ${item.label}.`;
  if (action === MENU_KEYBOARD_ACTIONS.typeahead) return `${item.label} focused.`;
  return `${item.label} focused. ${getNavigableItems(state.items).findIndex((candidate) => candidate.id === item.id) + 1} of ${getNavigableItems(state.items).length}.`;
}

function transition(state, patch, action, item) {
  return { ...state, ...patch, lastAction: action, announcement: announcementFor(action, item, state).slice(0, MENU_KEYBOARD_LIMITS.announcementLength), lastAt: Date.now() };
}

export function moveKeyboardFocus(state, direction, options = {}) {
  const item = direction > 0 ? getNextItem(state.items, state.focusedId, { wrap: options.wrap ?? state.wrap }) : getPreviousItem(state.items, state.focusedId, { wrap: options.wrap ?? state.wrap });
  return item ? transition(state, { focusedId: item.id, typeahead: resetTypeahead(state.typeahead) }, direction > 0 ? MENU_KEYBOARD_ACTIONS.next : MENU_KEYBOARD_ACTIONS.previous, item) : state;
}

export function moveKeyboardPage(state, direction) {
  const item = getPageItem(state.items, state.focusedId, direction, state.pageSize);
  return item ? transition(state, { focusedId: item.id, typeahead: resetTypeahead(state.typeahead) }, direction > 0 ? MENU_KEYBOARD_ACTIONS.pageNext : MENU_KEYBOARD_ACTIONS.pagePrevious, item) : state;
}

export function moveKeyboardHome(state) {
  const item = getFirstItem(state.items);
  return item ? transition(state, { focusedId: item.id, typeahead: resetTypeahead(state.typeahead) }, MENU_KEYBOARD_ACTIONS.first, item) : state;
}

export function moveKeyboardEnd(state) {
  const item = getLastItem(state.items);
  return item ? transition(state, { focusedId: item.id, typeahead: resetTypeahead(state.typeahead) }, MENU_KEYBOARD_ACTIONS.last, item) : state;
}

export function activateKeyboardItem(state) {
  const item = getNavigableItems(state.items).find((candidate) => candidate.id === state.focusedId);
  return item ? transition(state, { activeId: item.id, open: false, restoreFocusId: state.restoreFocusId }, MENU_KEYBOARD_ACTIONS.activate, item) : state;
}

export function closeKeyboardMenu(state, options = {}) {
  return transition(state, { open: false, focusedId: "", restoreFocusId: options.restoreFocusId || state.restoreFocusId, typeahead: resetTypeahead(state.typeahead) }, MENU_KEYBOARD_ACTIONS.close, null);
}

export function openKeyboardMenu(state, options = {}) {
  const item = getNavigableItems(state.items).find((candidate) => candidate.id === (options.focusId || state.activeId)) || getFirstItem(state.items);
  return transition(state, { open: true, focusedId: item?.id || "", restoreFocusId: options.restoreFocusId || state.restoreFocusId }, MENU_KEYBOARD_ACTIONS.noop, item);
}

export function handleMenuKey(state, eventOrKey, options = {}) {
  const key = typeof eventOrKey === "string" ? eventOrKey : eventOrKey?.key;
  const event = typeof eventOrKey === "string" ? null : eventOrKey;
  if (isPrintableKey(eventOrKey) && !Object.values(MENU_KEYS).includes(key)) {
    const resolved = resolveTypeahead(state.items, state.typeahead, { character: key, currentId: state.focusedId, at: options.at || Date.now() });
    return resolved.item ? transition(state, { focusedId: resolved.item.id, typeahead: resolved.state }, MENU_KEYBOARD_ACTIONS.typeahead, resolved.item) : { ...state, typeahead: resolved.state };
  }
  const action = getKeyAction(key, { orientation: options.orientation || state.orientation });
  if (action === MENU_KEYBOARD_ACTIONS.next) return moveKeyboardFocus(state, 1, options);
  if (action === MENU_KEYBOARD_ACTIONS.previous) return moveKeyboardFocus(state, -1, options);
  if (action === MENU_KEYBOARD_ACTIONS.first) return moveKeyboardHome(state);
  if (action === MENU_KEYBOARD_ACTIONS.last) return moveKeyboardEnd(state);
  if (action === MENU_KEYBOARD_ACTIONS.pageNext) return moveKeyboardPage(state, 1);
  if (action === MENU_KEYBOARD_ACTIONS.pagePrevious) return moveKeyboardPage(state, -1);
  if (action === MENU_KEYBOARD_ACTIONS.activate) return activateKeyboardItem(state);
  if (action === MENU_KEYBOARD_ACTIONS.close) return closeKeyboardMenu(state, options);
  return state;
}

export function shouldPreventDefault(key, options = {}) {
  return [MENU_KEYS.arrowDown, MENU_KEYS.arrowUp, MENU_KEYS.arrowLeft, MENU_KEYS.arrowRight, MENU_KEYS.home, MENU_KEYS.end, MENU_KEYS.pageUp, MENU_KEYS.pageDown, MENU_KEYS.enter, MENU_KEYS.space, MENU_KEYS.escape].includes(key) && options.allowBrowserDefault !== true;
}

export function getRovingTabIndex(items, focusedId, itemId) {
  const list = getNavigableItems(items);
  if (!list.length) return -1;
  if (!focusedId) return list[0].id === itemId ? 0 : -1;
  return focusedId === itemId ? 0 : -1;
}

export function getMenuAnnouncement(state) {
  return state.announcement || (state.focusedId ? `${state.focusedId} focused.` : state.open ? "Menu opened." : "Menu closed.");
}

export function getKeyboardActionState(state) {
  const list = getNavigableItems(state.items);
  const index = getItemIndex(list, state.focusedId);
  return { canNext: list.length > 0 && (state.wrap || index < list.length - 1), canPrevious: list.length > 0 && (state.wrap || index > 0), canFirst: list.length > 0, canLast: list.length > 0, canActivate: Boolean(list.find((item) => item.id === state.focusedId)), canClose: state.open, position: index < 0 ? 0 : index + 1, total: list.length };
}

export function serializeKeyboardState(state) {
  return { activeId: state.activeId, focusedId: state.focusedId, open: state.open, orientation: state.orientation, lastAction: state.lastAction, restoreFocusId: state.restoreFocusId };
}

export function restoreKeyboardState(state, snapshot = {}) {
  const items = normalizeMenuItems(state.items);
  const focusedId = items.some((item) => item.id === snapshot.focusedId && isNavigableItem(item)) ? snapshot.focusedId : state.activeId;
  const activeId = items.some((item) => item.id === snapshot.activeId && isNavigableItem(item)) ? snapshot.activeId : focusedId;
  return { ...state, activeId, focusedId, open: Boolean(snapshot.open), orientation: snapshot.orientation || state.orientation, restoreFocusId: text(snapshot.restoreFocusId || state.restoreFocusId), typeahead: createTypeaheadState() };
}

export function updateKeyboardItems(state, items) {
  const normalized = normalizeMenuItems(items);
  const focusedId = normalized.some((item) => item.id === state.focusedId && isNavigableItem(item)) ? state.focusedId : getFirstItem(normalized)?.id || "";
  const activeId = normalized.some((item) => item.id === state.activeId && isNavigableItem(item)) ? state.activeId : focusedId;
  return { ...state, items: normalized, focusedId, activeId };
}

export function createKeyboardTestMatrix(items) {
  const state = createKeyboardState({ items, open: true });
  return [MENU_KEYS.arrowDown, MENU_KEYS.arrowUp, MENU_KEYS.home, MENU_KEYS.end, MENU_KEYS.pageDown, MENU_KEYS.pageUp, MENU_KEYS.enter, MENU_KEYS.escape].map((key) => ({ key, action: getKeyAction(key), result: serializeKeyboardState(handleMenuKey(state, key)) }));
}

const sectionMenuKeyboard = {
  MENU_KEYS,
  MENU_KEYBOARD_ACTIONS,
  MENU_KEYBOARD_LIMITS,
  activateKeyboardItem,
  appendTypeahead,
  closeKeyboardMenu,
  createKeyboardState,
  findItemByPrefix,
  getKeyboardActionState,
  getKeyAction,
  getMenuAnnouncement,
  getNavigableItems,
  getRovingTabIndex,
  handleMenuKey,
  normalizeMenuItems,
  openKeyboardMenu,
  restoreKeyboardState,
  shouldPreventDefault,
  updateKeyboardItems,
};

export default sectionMenuKeyboard;
