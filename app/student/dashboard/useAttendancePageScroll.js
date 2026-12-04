"use client";

import { useEffect, useRef, useState } from "react";
import {
  getElementMarkerState,
  getPageScrollMetrics,
  REPORT_FORM_ID,
  URL_CHECKLIST_ID,
  URL_CONTEXT_ID,
} from "./attendanceReportNavigation";

const SECTION_IDS = [
  URL_CONTEXT_ID,
  URL_CHECKLIST_ID,
  REPORT_FORM_ID,
];

function createResizeObserver(callback) {
  if (typeof ResizeObserver === "undefined") return null;
  return new ResizeObserver(callback);
}

export function useReportPageScroll({
  onActiveSectionChange,
  markerRatio = 0.3,
}) {
  const [pageScrollProgress, setPageScrollProgress] = useState(0);
  const [isPageScrollable, setIsPageScrollable] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState("");
  const [pageScrollState, setPageScrollState] = useState("top");
  const scrollFrameRef = useRef(null);
  const sectionFrameRef = useRef(null);
  const hasScrolledRef = useRef(false);
  const lastSectionIdRef = useRef("");

  useEffect(() => {
    const syncScrollState = () => {
      if (scrollFrameRef.current !== null) return;

      scrollFrameRef.current = window.requestAnimationFrame(() => {
        scrollFrameRef.current = null;
        const metrics = getPageScrollMetrics();
        setIsPageScrollable(metrics.isScrollable);
        setPageScrollProgress((currentProgress) =>
          currentProgress === metrics.progress
            ? currentProgress
            : metrics.progress,
        );

        if (!metrics.isScrollable) setPageScrollState("fit");
        else if (metrics.progress <= 0) setPageScrollState("top");
        else if (metrics.progress >= 100) setPageScrollState("end");
        else setPageScrollState("middle");
      });
    };

    const handleScroll = () => {
      hasScrolledRef.current = true;
      syncScrollState();
    };
    const handlePageShow = () => syncScrollState();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncScrollState();
      }
    };
    const visualViewport = window.visualViewport;

    const resizeObserver = createResizeObserver(syncScrollState);
    resizeObserver?.observe(document.documentElement);
    resizeObserver?.observe(document.body);

    syncScrollState();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", syncScrollState);
    window.addEventListener("load", syncScrollState);
    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    visualViewport?.addEventListener("resize", syncScrollState);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", syncScrollState);
      window.removeEventListener("load", syncScrollState);
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      visualViewport?.removeEventListener("resize", syncScrollState);
      resizeObserver?.disconnect();
      if (scrollFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollFrameRef.current);
        scrollFrameRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const applyActiveSection = (section) => {
      if (!section) return;
      if (lastSectionIdRef.current === section.id) return;
      lastSectionIdRef.current = section.id;
      setActiveSectionId(section.id);
      onActiveSectionChange?.(section);
    };

    if (typeof IntersectionObserver === "undefined") {
      const updateActiveSection = () => {
        if (sectionFrameRef.current !== null) return;
        sectionFrameRef.current = window.requestAnimationFrame(() => {
          sectionFrameRef.current = null;
          const markerY = window.innerHeight * markerRatio;
          applyActiveSection(
            getElementMarkerState(markerY, SECTION_IDS),
          );
        });
      };

      updateActiveSection();
      window.addEventListener("scroll", updateActiveSection, {
        passive: true,
      });
      window.addEventListener("resize", updateActiveSection);

      return () => {
        window.removeEventListener("scroll", updateActiveSection);
        window.removeEventListener("resize", updateActiveSection);
        if (sectionFrameRef.current !== null) {
          window.cancelAnimationFrame(sectionFrameRef.current);
          sectionFrameRef.current = null;
        }
      };
    }

    const visibleSections = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleSections.set(entry.target, entry.intersectionRatio);
          } else {
            visibleSections.delete(entry.target);
          }
        });

        const sortedSections = [...visibleSections.entries()].sort(
          (left, right) => right[1] - left[1],
        );
        const markerY = window.innerHeight * markerRatio;
        const fallbackSection = getElementMarkerState(
          markerY,
          SECTION_IDS,
        );
        applyActiveSection(sortedSections[0]?.[0] || fallbackSection);
      },
      {
        rootMargin: "-20% 0px -60% 0px",
        threshold: [0, 0.1, 0.25],
      },
    );

    SECTION_IDS.forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });

    return () => observer.disconnect();
  }, [markerRatio, onActiveSectionChange]);

  const resetScrollTracking = () => {
    hasScrolledRef.current = false;
    lastSectionIdRef.current = "";
    setPageScrollProgress(0);
    setActiveSectionId("");
    setPageScrollState("top");
  };

  const markScrolled = () => {
    hasScrolledRef.current = true;
  };

  const refreshScrollMetrics = () => {
    const metrics = getPageScrollMetrics();
    setIsPageScrollable(metrics.isScrollable);
    setPageScrollProgress(metrics.progress);

    if (!metrics.isScrollable) setPageScrollState("fit");
    else if (metrics.progress <= 0) setPageScrollState("top");
    else if (metrics.progress >= 100) setPageScrollState("end");
    else setPageScrollState("middle");

    return metrics;
  };

  const hasReachedPageStart =
    isPageScrollable && pageScrollProgress === 0;
  const hasReachedPageEnd =
    isPageScrollable && pageScrollProgress === 100;

  return {
    pageScrollProgress,
    isPageScrollable,
    activeSectionId,
    pageScrollState,
    hasReachedPageStart,
    hasReachedPageEnd,
    hasScrolledRef,
    resetScrollTracking,
    markScrolled,
    refreshScrollMetrics,
  };
}

export function getScrollPositionSummary({
  isPageScrollable,
  pageScrollProgress,
  pageScrollState,
}) {
  if (!isPageScrollable) return "Page fits in viewport";
  if (pageScrollState === "top") return "At page start";
  if (pageScrollState === "end") return "At page end";
  return `${pageScrollProgress}% of page scrolled`;
}

export function getScrollTone({
  isPageScrollable,
  pageScrollState,
}) {
  if (!isPageScrollable) return "neutral";
  if (pageScrollState === "top") return "start";
  if (pageScrollState === "end") return "end";
  return "middle";
}

export function isNearPageStart(progress, threshold = 5) {
  return progress >= 0 && progress <= threshold;
}

export function isNearPageEnd(progress, threshold = 95) {
  return progress >= threshold && progress <= 100;
}

export function clampScrollProgress(progress) {
  if (!Number.isFinite(progress)) return 0;
  return Math.min(100, Math.max(0, Math.round(progress)));
}

export function getScrollFillProgress(progress) {
  return `${clampScrollProgress(progress)}%`;
}

export function getScrollDirection(previousProgress, nextProgress) {
  const previous = clampScrollProgress(previousProgress);
  const next = clampScrollProgress(nextProgress);
  if (next > previous) return "down";
  if (next < previous) return "up";
  return "unchanged";
}

export function getScrollBoundaryState(progress, isScrollable) {
  if (!isScrollable) return "fit";
  if (isNearPageStart(progress)) return "top";
  if (isNearPageEnd(progress)) return "end";
  return "middle";
}

export function getScrollProgressDifference(
  previousProgress,
  nextProgress,
) {
  return Math.abs(
    clampScrollProgress(nextProgress) -
      clampScrollProgress(previousProgress),
  );
}

export function shouldAnnounceScrollProgress(
  previousProgress,
  nextProgress,
  threshold = 10,
) {
  if (
    getScrollBoundaryState(previousProgress, true) !==
    getScrollBoundaryState(nextProgress, true)
  ) {
    return true;
  }
  return getScrollProgressDifference(
    previousProgress,
    nextProgress,
  ) >= threshold;
}

export function getActiveSectionDistance(
  section,
  markerY,
) {
  if (!section || typeof section.getBoundingClientRect !== "function") {
    return Number.POSITIVE_INFINITY;
  }
  const bounds = section.getBoundingClientRect();
  return Math.min(
    Math.abs(bounds.top - markerY),
    Math.abs(bounds.bottom - markerY),
  );
}

export function sortVisibleSectionEntries(entries, markerY) {
  if (!Array.isArray(entries)) return [];
  return [...entries].sort((left, right) => {
    const leftDistance = getActiveSectionDistance(left[0], markerY);
    const rightDistance = getActiveSectionDistance(right[0], markerY);
    if (leftDistance !== rightDistance) {
      return leftDistance - rightDistance;
    }
    return right[1] - left[1];
  });
}

export function getScrollAriaText({
  isPageScrollable,
  pageScrollProgress,
  pageScrollState,
}) {
  if (!isPageScrollable) return "Page fits in viewport";
  if (pageScrollState === "top") {
    return "At page start; 0% scrolled";
  }
  if (pageScrollState === "end") {
    return "At page end; 100% scrolled";
  }
  return `${clampScrollProgress(pageScrollProgress)}% of page scrolled`;
}

export function getScrollFillClassName({
  isPageScrollable,
  pageScrollState,
}) {
  if (!isPageScrollable) return "bg-slate-300";
  if (pageScrollState === "end") return "bg-emerald-600";
  if (pageScrollState === "top") return "bg-slate-300";
  return "bg-purple-700";
}

export function getScrollTrackClassName({
  isPageScrollable,
  pageScrollState,
}) {
  if (!isPageScrollable) return "bg-slate-100";
  if (pageScrollState === "top") return "bg-slate-200";
  return "bg-purple-100";
}

export function getScrollMenuBadgeText({
  isPageScrollable,
  pageScrollProgress,
  pageScrollState,
}) {
  if (!isPageScrollable) return "";
  if (pageScrollState === "top") return "Top";
  if (pageScrollState === "end") return "End";
  return `${clampScrollProgress(pageScrollProgress)}%`;
}

export function getScrollMenuBadgeClassName(pageScrollState) {
  if (pageScrollState === "end") return "bg-emerald-800";
  if (pageScrollState === "top") return "bg-slate-800";
  return "bg-purple-900";
}

export function normalizeScrollMetrics(metrics) {
  const isPageScrollable =
    typeof metrics?.isScrollable === "boolean"
      ? metrics.isScrollable
      : false;
  const pageScrollProgress = clampScrollProgress(
    metrics?.progress,
  );

  return {
    isPageScrollable,
    pageScrollProgress,
    pageScrollState: getScrollBoundaryState(
      pageScrollProgress,
      isPageScrollable,
    ),
  };
}

export function isScrollMetricsChanged(previousMetrics, nextMetrics) {
  if (!previousMetrics || !nextMetrics) return true;
  return (
    previousMetrics.isPageScrollable !==
      nextMetrics.isPageScrollable ||
    previousMetrics.pageScrollProgress !==
      nextMetrics.pageScrollProgress
  );
}
