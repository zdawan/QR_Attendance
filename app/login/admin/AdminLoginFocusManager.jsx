"use client";

import { useEffect, useRef } from "react";

const FOCUSABLE_SELECTOR =
  "button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex='-1'])";

function findFirstFocusable(container) {
  if (!container) return null;
  return container.querySelector(FOCUSABLE_SELECTOR);
}

function focusElement(element) {
  if (!element || typeof element.focus !== "function") return false;
  element.focus({ preventScroll: true });
  return document.activeElement === element;
}

function focusLoginTarget(step) {
  const targetId = step === "otp" ? "ADMIN-otp-input" : "ADMIN-email";
  const target =
    document.getElementById(targetId) ||
    (step === "otp"
      ? document.querySelector("#ADMIN-otp-fields input")
      : null);
  if (focusElement(target)) return true;

  const panel = document.querySelector("[aria-label='ADMIN authentication']");
  return focusElement(findFirstFocusable(panel));
}

export function getAdminLoginFocusTarget(step = "email") {
  return step === "otp" ? "ADMIN-otp-input" : "ADMIN-email";
}

export default function AdminLoginFocusManager({
  step = "email",
  error = "",
  isSending = false,
  isVerifying = false,
}) {
  const previousStep = useRef(step);
  const previousError = useRef("");

  useEffect(() => {
    const stepChanged = previousStep.current !== step;
    const errorChanged = Boolean(error) && previousError.current !== error;
    previousStep.current = step;
    previousError.current = error;

    if ((!stepChanged && !errorChanged) || isSending || isVerifying) return undefined;

    let frameId = window.requestAnimationFrame(() => {
      if (errorChanged) {
        const errorTarget = document.getElementById(
          step === "otp" ? "ADMIN-otp-error" : "ADMIN-email-error",
        );
        if (focusElement(errorTarget)) return;
      }
      focusLoginTarget(step);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [error, isSending, isVerifying, step]);

  return null;
}
