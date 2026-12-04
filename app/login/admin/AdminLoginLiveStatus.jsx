"use client";

import { useEffect, useRef, useState } from "react";

const DEFAULT_MESSAGE = "ADMIN sign-in is ready.";

function normalizeMessage(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function getStatusMessage({
  step,
  isSending,
  isVerifying,
  resendCooldown,
  error,
}) {
  const safeError = normalizeMessage(error);

  if (safeError) {
    return {
      message: safeError,
      priority: "assertive",
      key: `error:${safeError}`,
    };
  }

  if (isSending) {
    return {
      message: "Sending your verification code. Please wait.",
      priority: "polite",
      key: "sending",
    };
  }

  if (isVerifying) {
    return {
      message: "Checking your verification code.",
      priority: "polite",
      key: "verifying",
    };
  }

  if (step === "otp" && Number(resendCooldown) > 0) {
    return {
      message: `Verification code sent. You can request another code in ${resendCooldown} seconds.`,
      priority: "polite",
      key: `cooldown:${resendCooldown}`,
    };
  }

  if (step === "otp") {
    return {
      message: "Enter the six-digit verification code sent to your email.",
      priority: "polite",
      key: "otp-ready",
    };
  }

  return {
    message: DEFAULT_MESSAGE,
    priority: "polite",
    key: "email-ready",
  };
}

export function getAdminLoginStatusAnnouncement(options = {}) {
  return getStatusMessage(options);
}

export default function AdminLoginLiveStatus({
  step = "email",
  isSending = false,
  isVerifying = false,
  resendCooldown = 0,
  error = "",
}) {
  const status = getStatusMessage({
    step,
    isSending,
    isVerifying,
    resendCooldown,
    error,
  });
  const previousKey = useRef("");
  const [announcement, setAnnouncement] = useState("");
  const [assertiveAnnouncement, setAssertiveAnnouncement] = useState("");

  useEffect(() => {
    if (previousKey.current === status.key) return;
    previousKey.current = status.key;

    if (status.priority === "assertive") {
      setAssertiveAnnouncement("");
      const timer = window.setTimeout(() => {
        setAssertiveAnnouncement(status.message);
      }, 20);
      return () => window.clearTimeout(timer);
    }

    setAnnouncement("");
    const timer = window.setTimeout(() => {
      setAnnouncement(status.message);
    }, 20);
    return () => window.clearTimeout(timer);
  }, [status.key, status.message, status.priority]);

  return (
    <>
      <p
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        data-testid="ADMIN-login-live-status"
      >
        {announcement}
      </p>
      <p
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
        data-testid="ADMIN-login-live-error"
      >
        {assertiveAnnouncement}
      </p>
    </>
  );
}
