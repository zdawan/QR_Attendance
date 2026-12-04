"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  closeNavigationMenu,
  completeSectionNavigation,
  createNavigationState,
  focusFirstSection,
  focusLastSection,
  getNavigationActionState,
  getNavigationAnnouncement,
  getNavigationProgress,
  handleNavigationKey,
  openNavigationMenu,
  requestSection,
  setFocusedSection,
} from "./attendanceSectionNavigationState";

const MENU_LABEL = "Report sections";

function cx(...values) {
  return values.filter(Boolean).join(" ");
}

function text(value, fallback = "") {
  return value === null || value === undefined ? fallback : String(value);
}

function normalizeItems(items = []) {
  return items.map((item, index) => ({
    id: text(item?.id || item?.value || item, `section-${index}`),
    label: text(item?.label || item?.title || item?.id || item, `Section ${index + 1}`),
    description: text(item?.description),
    disabled: Boolean(item?.disabled),
    available: item?.available !== false,
    order: item?.order ?? index,
  }));
}

export const SectionMenuButton = React.forwardRef(function SectionMenuButton({ open, onClick, progress, disabled = false, label = MENU_LABEL, className = "" }, ref) {
  return (
    <button ref={ref} type="button" className={cx("inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-purple-400 hover:text-purple-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60", className)} aria-expanded={open} aria-haspopup="menu" aria-label={label} onClick={onClick} disabled={disabled}>
      <span aria-hidden="true" className="text-base">☰</span>
      <span className="hidden sm:inline">{label}</span>
      {progress ? <span className="rounded-full bg-purple-100 px-1.5 py-0.5 text-[10px] text-purple-800">{progress.current}/{progress.total}</span> : null}
      <span aria-hidden="true" className={cx("text-xs transition-transform", open && "rotate-180")}>⌄</span>
    </button>
  );
});

export function SectionMenuProgress({ progress, className = "" }) {
  if (!progress?.total) return null;
  return (
    <div className={cx("rounded-lg bg-slate-50 px-3 py-2", className)}>
      <div className="flex items-center justify-between gap-3 text-[11px] font-medium text-slate-600"><span>Reading progress</span><span>{progress.current} of {progress.total}</span></div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-purple-600 transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${progress.percentage}%` }} /></div>
    </div>
  );
}

export function SectionMenuItem({ item, active, focused, pending, onSelect, onFocus, buttonRef, index, total }) {
  return (
    <li role="none">
      <button ref={buttonRef} type="button" role="menuitem" tabIndex={focused ? 0 : -1} aria-current={active ? "location" : undefined} aria-posinset={index + 1} aria-setsize={total} disabled={item.disabled || !item.available} onClick={() => onSelect(item)} onFocus={() => onFocus(item.id)} className={cx("group flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500", active ? "bg-purple-50 text-purple-900" : "text-slate-700 hover:bg-slate-50", pending && "cursor-wait", (item.disabled || !item.available) && "cursor-not-allowed opacity-45")}>
        <span aria-hidden="true" className={cx("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold", active ? "border-purple-500 bg-purple-600 text-white" : "border-slate-300 text-slate-500 group-hover:border-purple-400")}>{active ? "✓" : index + 1}</span>
        <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{item.label}</span>{item.description ? <span className="mt-0.5 block line-clamp-2 text-[11px] leading-4 text-slate-500">{item.description}</span> : null}</span>
        {pending ? <span aria-label="Loading" className="mt-1 h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-purple-200 border-t-purple-700 motion-reduce:animate-none" /> : null}
      </button>
    </li>
  );
}

export function SectionMenuNotice({ message, status, className = "" }) {
  if (!message) return null;
  const tone = status === "error" ? "border-red-200 bg-red-50 text-red-800" : status === "pending" || status === "scrolling" ? "border-purple-200 bg-purple-50 text-purple-800" : "border-slate-200 bg-slate-50 text-slate-700";
  return <p className={cx("rounded-lg border px-3 py-2 text-xs leading-5", tone, className)} role="status" aria-live="polite">{message}</p>;
}

export function SectionNavigationMenu({ sections = [], activeId = "", onNavigate, onMenuChange, onFocusChange, onStateChange, reducedMotion = false, className = "", label = MENU_LABEL }) {
  const items = useMemo(() => normalizeItems(sections), [sections]);
  const [state, setState] = useState(() => createNavigationState({ sections: items, activeId, reducedMotion }));
  const menuRef = useRef(null);
  const itemRefs = useRef(new Map());
  const triggerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const progress = getNavigationProgress(state);
  const actionState = getNavigationActionState(state);

  useEffect(() => {
    setState((current) => ({ ...current, sections: items, activeId: items.some((item) => item.id === current.activeId) ? current.activeId : activeId || items[0]?.id || "" }));
  }, [items, activeId]);

  useEffect(() => { onStateChange?.(state); }, [state, onStateChange]);
  useEffect(() => { onMenuChange?.(open); }, [open, onMenuChange]);
  useEffect(() => { onFocusChange?.(state.focusedId); }, [state.focusedId, onFocusChange]);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointer = (event) => { if (!menuRef.current?.contains(event.target)) closeMenu(); };
    const handleEscape = (event) => { if (event.key === "Escape") { event.preventDefault(); closeMenu(); } };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleEscape);
    return () => { document.removeEventListener("pointerdown", handlePointer); document.removeEventListener("keydown", handleEscape); };
  });

  const focusItem = (id) => { const node = itemRefs.current.get(id); node?.focus(); };
  const updateState = (next) => { setState(next); return next; };
  const openMenu = () => { const next = updateState(openNavigationMenu(state, state.activeId)); setOpen(true); requestAnimationFrame(() => focusItem(next.focusedId || next.activeId)); };
  const closeMenu = (restore = true) => { updateState(closeNavigationMenu(state, { restoreFocusId: state.focusOrigin || state.activeId })); setOpen(false); if (restore) requestAnimationFrame(() => triggerRef.current?.focus()); };
  const selectItem = (item) => { if (item.disabled || !item.available) return; const next = updateState(requestSection(state, item.id, { mode: "click", openMenu: true, focusOrigin: state.focusedId || state.activeId })); setOpen(false); onNavigate?.(item.id, next); requestAnimationFrame(() => document.getElementById(item.id)?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" })); };
  const handleKeyDown = (event) => { if (event.key === "Tab") return; const next = handleNavigationKey(state, event.key, { restoreFocusId: state.activeId }); if (next !== state) { event.preventDefault(); updateState(next); if (next.focusedId) requestAnimationFrame(() => focusItem(next.focusedId)); if (event.key === "Enter" || event.key === " ") { setOpen(false); onNavigate?.(next.requestedId || next.activeId, next); } if (event.key === "Escape") closeMenu(); } };
  const setItemRef = (id, node) => { if (node) itemRefs.current.set(id, node); else itemRefs.current.delete(id); };

  return (
    <div ref={menuRef} className={cx("relative z-30", className)}>
      <SectionMenuButton ref={triggerRef} open={open} onClick={() => open ? closeMenu() : openMenu()} progress={progress} label={label} />
      {open ? <div className="absolute right-0 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10" role="dialog" aria-label={label}>
        <div className="flex items-start justify-between gap-3 px-2 py-1"><div><p className="text-sm font-bold text-slate-900">{label}</p><p className="mt-0.5 text-[11px] text-slate-500">Use arrow keys to move, Enter to select.</p></div><button type="button" onClick={() => closeMenu()} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100" aria-label="Close section menu">×</button></div>
        <SectionMenuProgress progress={progress} className="mt-2" />
        <SectionMenuNotice message={state.announcement} status={state.status} className="mt-2" />
        <ul role="menu" aria-label="Available report sections" onKeyDown={handleKeyDown} className="mt-2 max-h-[min(60vh,28rem)] space-y-1 overflow-y-auto overscroll-contain rounded-xl border border-slate-100 p-1 focus:outline-none">
          {items.map((item, index) => <SectionMenuItem key={item.id} item={item} index={index} total={items.length} active={state.activeId === item.id} focused={state.focusedId === item.id} pending={state.pendingId === item.id} onSelect={selectItem} onFocus={(id) => updateState(setFocusedSection(state, id, { menuOpen: true }))} buttonRef={(node) => setItemRef(item.id, node)} />)}
        </ul>
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-100 px-2 pt-2"><button type="button" className="text-[11px] font-semibold text-slate-600 hover:text-purple-700 disabled:opacity-40" disabled={!actionState.canFirst} onClick={() => { const next = updateState(focusFirstSection(state)); requestAnimationFrame(() => focusItem(next.focusedId)); }}>First</button><button type="button" className="text-[11px] font-semibold text-slate-600 hover:text-purple-700 disabled:opacity-40" disabled={!actionState.canLast} onClick={() => { const next = updateState(focusLastSection(state)); requestAnimationFrame(() => focusItem(next.focusedId)); }}>Last</button>{actionState.isBusy ? <button type="button" className="text-[11px] font-semibold text-red-700" onClick={() => updateState(completeSectionNavigation(state, state.pendingId))}>Stop</button> : null}</div>
      </div> : null}
    </div>
  );
}

export function CompactSectionNavigationMenu({ sections, activeId, onNavigate, className = "" }) {
  const items = normalizeItems(sections);
  return <nav className={cx("flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1", className)} aria-label={MENU_LABEL}>{items.map((item) => <button key={item.id} type="button" aria-current={activeId === item.id ? "location" : undefined} onClick={() => onNavigate?.(item.id)} className={cx("shrink-0 rounded-lg px-3 py-2 text-xs font-semibold", activeId === item.id ? "bg-purple-100 text-purple-800" : "text-slate-600 hover:bg-slate-50")}>{item.label}</button>)}</nav>;
}

export function SectionNavigationStatus({ state, className = "" }) {
  const progress = getNavigationProgress(state || createNavigationState());
  return <div className={cx("flex flex-wrap items-center gap-2 text-xs text-slate-600", className)} role="status" aria-live="polite"><span>{state?.status || "ready"}</span><span aria-hidden="true">·</span><span>{progress.current} of {progress.total} sections</span>{state?.pendingId ? <span className="font-semibold text-purple-700">Moving to {state.pendingId}</span> : null}</div>;
}

const SectionNavigationMenuExports = { CompactSectionNavigationMenu, SectionMenuButton, SectionMenuItem, SectionMenuNotice, SectionMenuProgress, SectionNavigationMenu, SectionNavigationStatus };

export default SectionNavigationMenuExports;
