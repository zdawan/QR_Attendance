export const REPORT_FORM_ID = "tester-bug-report-form";
export const REPORT_FORM_HASH = `#${REPORT_FORM_ID}`;
export const PAGE_TITLE_ID = "tester-url-report-title";
export const NAVIGATION_STATUS_ID = "navigation-status-notice";
export const URL_CHECKLIST_ID = "tester-url-checklist";
export const URL_CHECKLIST_HASH = `#${URL_CHECKLIST_ID}`;
export const URL_CHECKLIST_HELP_ID = "tester-url-checklist-help";
export const URL_CONTEXT_ID = "tester-url-context";
export const URL_CONTEXT_HASH = `#${URL_CONTEXT_ID}`;

export const SECTION_MENU_OPENING_KEYS = [
  "ArrowDown",
  "ArrowUp",
  "Home",
  "End",
];
export const SECTION_MENU_NAVIGATION_KEYS = [
  ...SECTION_MENU_OPENING_KEYS,
  "PageUp",
  "PageDown",
];
export const SECTION_MENU_OPEN_SHORTCUTS = [
  ...SECTION_MENU_NAVIGATION_KEYS,
  "Escape",
].join(" ");
export const SECTION_MENU_LINK_SHORTCUTS = [
  ...SECTION_MENU_NAVIGATION_KEYS,
  "Escape",
].join(" ");

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
export const NAVIGATION_NOTICE_SECONDS = 5;
export const EMPTY_NAVIGATION_STATUS = Object.freeze({
  message: "",
  isError: false,
  sequence: 0,
});

export const SKIP_LINK_CLASS =
  "sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 " +
  "focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 " +
  "focus:text-sm focus:font-semibold focus:text-purple-800 " +
  "focus:shadow-lg focus:outline-2 focus:outline-offset-2 " +
  "focus:ring-2 focus:ring-purple-600";

export const SECTION_LINK_CLASS =
  "inline-flex min-h-10 items-center rounded-lg border " +
  "border-purple-200 bg-white px-3 py-2 text-sm font-medium " +
  "text-purple-800 transition hover:bg-purple-50 " +
  "focus:outline focus:outline-2 focus:outline-offset-2 " +
  "focus:outline-purple-700 focus:ring-2 focus:ring-purple-600";

export const NAVIGATION_TARGETS = [
  {
    id: REPORT_FORM_ID,
    hash: REPORT_FORM_HASH,
    label: "Bug report form",
    error: "Could not find the bug report form. Reload and try again.",
    complete: "Bug report form focused for the selected test URL.",
  },
  {
    id: URL_CHECKLIST_ID,
    hash: URL_CHECKLIST_HASH,
    label: "URL testing checklist",
    error: "Could not find the URL checklist. Reload and try again.",
    complete: "URL testing checklist focused.",
  },
  {
    id: URL_CONTEXT_ID,
    hash: URL_CONTEXT_HASH,
    label: "Test URL context",
    error: "Could not find the test URL context. Reload and try again.",
    complete: "Test URL context focused.",
  },
];

export const SECTION_IDS = NAVIGATION_TARGETS
  .filter(({ id }) => id !== REPORT_FORM_ID)
  .map(({ id }) => id);

export function getSectionLinkClass(isCurrent) {
  return isCurrent
    ? `${SECTION_LINK_CLASS} border-purple-500 bg-purple-50 text-purple-900`
    : SECTION_LINK_CLASS;
}

export function formatRemainingTime(seconds) {
  const unit = seconds === 1 ? "second" : "seconds";
  return `${seconds} ${unit} remaining`;
}

export function getScrollProgressLabel(progress, isScrollable) {
  if (!isScrollable) return "Page fits in viewport";
  if (progress === 0) return "At page start; 0% scrolled";
  if (progress === 100) return "At page end; 100% scrolled";

  return `${Math.round(progress)}% of page scrolled`;
}

export function getScrollProgress(scrollTop, maxScroll) {
  const isAtPageStart = scrollTop <= 0;
  const isAtPageEnd = scrollTop >= maxScroll;
  if (maxScroll <= 0 || isAtPageStart) return 0;
  if (isAtPageEnd) return 100;

  const progress = (scrollTop / maxScroll) * 100;
  return Math.min(99, Math.max(1, Math.round(progress)));
}

export function getScrollBehavior() {
  if (typeof window === "undefined") return "auto";
  if (typeof window.matchMedia !== "function") return "auto";

  const prefersReducedMotion = window.matchMedia(
    REDUCED_MOTION_QUERY,
  ).matches;
  return prefersReducedMotion ? "auto" : "smooth";
}

export function replacePageHash(hash) {
  if (typeof window === "undefined") return false;
  if (window.location.hash === hash) return false;

  const nextUrl = new URL(window.location.href);
  nextUrl.hash = hash;
  window.history.replaceState(window.history.state, "", nextUrl.href);
  return true;
}

export function clearPageHash() {
  return replacePageHash("");
}

export function getNavigationTargetByHash(hash) {
  return (
    NAVIGATION_TARGETS.find((target) => target.hash === hash) || null
  );
}

export function getNavigationTargetById(id) {
  return NAVIGATION_TARGETS.find((target) => target.id === id) || null;
}

export function getNavigationTargetElement(target) {
  if (!target || typeof document === "undefined") return null;
  return document.getElementById(target.id);
}

export function getNavigationTargetElementById(id) {
  const target = getNavigationTargetById(id);
  return getNavigationTargetElement(target);
}

export function getSectionMenuEntries() {
  return [
    {
      hash: URL_CONTEXT_HASH,
      id: URL_CONTEXT_ID,
      label: "Test URL context",
      shortcut: SECTION_MENU_LINK_SHORTCUTS,
    },
    {
      hash: URL_CHECKLIST_HASH,
      id: URL_CHECKLIST_ID,
      label: "URL testing checklist",
      shortcut: SECTION_MENU_LINK_SHORTCUTS,
    },
    {
      hash: REPORT_FORM_HASH,
      id: REPORT_FORM_ID,
      label: "Bug report form",
      shortcut: SECTION_MENU_LINK_SHORTCUTS,
    },
  ];
}

export function getCurrentSectionLabel(sectionHash) {
  if (sectionHash === URL_CONTEXT_HASH) return "test URL context";
  if (sectionHash === URL_CHECKLIST_HASH) return "URL testing checklist";
  if (sectionHash === REPORT_FORM_HASH) return "bug report form";
  return "page overview";
}

export function getNavigationPauseReason({
  isDocumentHidden,
  isCountdownManuallyPaused,
}) {
  if (isDocumentHidden) {
    return isCountdownManuallyPaused
      ? "Paused · tab hidden and by you"
      : "Paused · tab hidden";
  }
  return isCountdownManuallyPaused ? "Paused · by you" : "";
}

export function isNoticePaused({
  isDocumentHidden,
  isCountdownManuallyPaused,
}) {
  return isDocumentHidden || isCountdownManuallyPaused;
}

export function getPageScrollMetrics() {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return {
      scrollTop: 0,
      maxScroll: 0,
      progress: 0,
      isScrollable: false,
    };
  }

  const scrollElement =
    document.scrollingElement || document.documentElement;
  const maxScroll = Math.max(
    0,
    scrollElement.scrollHeight - window.innerHeight,
  );
  const scrollTop = Math.max(0, scrollElement.scrollTop);

  return {
    scrollTop,
    maxScroll,
    progress: getScrollProgress(scrollTop, maxScroll),
    isScrollable: maxScroll > 0,
  };
}

export function getElementMarkerState(markerY, sectionIds) {
  if (typeof document === "undefined") return null;

  const sections = sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const sectionAtMarker = sections.find((section) => {
    const bounds = section.getBoundingClientRect();
    return bounds.top <= markerY && bounds.bottom > markerY;
  });

  return sectionAtMarker ||
    [...sections]
      .reverse()
      .find((section) => section.getBoundingClientRect().top <= markerY) ||
    sections[0] ||
    null;
}

export function getNearestSection(markerY, sectionIds) {
  if (typeof document === "undefined") return null;

  return sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean)
    .sort((left, right) => {
      const leftBounds = left.getBoundingClientRect();
      const rightBounds = right.getBoundingClientRect();
      const leftDistance = Math.min(
        Math.abs(leftBounds.top - markerY),
        Math.abs(leftBounds.bottom - markerY),
      );
      const rightDistance = Math.min(
        Math.abs(rightBounds.top - markerY),
        Math.abs(rightBounds.bottom - markerY),
      );
      return leftDistance - rightDistance;
    })[0] || null;
}

export function getVisibleSectionMenuLinks(menu) {
  if (!menu || typeof document === "undefined") return [];
  if (document.visibilityState !== "visible") return [];

  return Array.from(menu.querySelectorAll("a")).filter(
    (link) =>
      !link.hasAttribute("aria-disabled") &&
      !link.hidden &&
      typeof link.focus === "function",
  );
}

export function focusSectionMenuLink(link) {
  if (
    !link ||
    typeof document === "undefined" ||
    document.visibilityState !== "visible"
  ) {
    return false;
  }

  link.focus({ preventScroll: true });
  return document.activeElement === link;
}

export function isModifiedNavigationClick(event) {
  return Boolean(
    event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey,
  );
}

export function isNavigationMenuOpeningKey(event) {
  if (!event || event.defaultPrevented) return false;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return false;
  }
  return SECTION_MENU_OPENING_KEYS.includes(event.key);
}

export function isNavigationMenuLinkKey(event) {
  if (!event || event.defaultPrevented) return false;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return false;
  }
  return SECTION_MENU_NAVIGATION_KEYS.includes(event.key);
}

export function getNavigationKeyTargetIndex({
  links,
  currentLink,
  key,
}) {
  if (!Array.isArray(links) || links.length < 2) return -1;

  const currentIndex = links.indexOf(currentLink);
  if (currentIndex < 0) return -1;

  if (key === "Home") return 0;
  if (key === "End") return links.length - 1;
  if (key === "PageUp") return 0;
  if (key === "PageDown") return links.length - 1;
  if (key === "ArrowDown") {
    return (currentIndex + 1) % links.length;
  }
  if (key === "ArrowUp") {
    return (currentIndex - 1 + links.length) % links.length;
  }
  return -1;
}

export function getNavigationNoticeTone(status, seconds) {
  if (status?.isError) return "error";
  if (!status?.message) return "empty";
  if (seconds <= 2) return "warning";
  return "success";
}

export function getNavigationNoticeProgress(seconds) {
  if (seconds <= 0) return 100;
  if (seconds >= NAVIGATION_NOTICE_SECONDS) return 0;
  return (
    ((NAVIGATION_NOTICE_SECONDS - seconds) /
      NAVIGATION_NOTICE_SECONDS) *
    100
  );
}

export function canUseDocumentNavigation() {
  return (
    typeof window !== "undefined" &&
    typeof document !== "undefined" &&
    typeof window.requestAnimationFrame === "function"
  );
}
