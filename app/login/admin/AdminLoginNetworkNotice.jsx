"use client";

import { useEffect, useState } from "react";

export function useAdminLoginNetworkStatus() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    setIsOnline(navigator.onLine);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return { isOnline };
}

export default function AdminLoginNetworkNotice({ isOnline = true }) {
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="assertive"
      className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"
    >
      <p className="font-semibold">You are offline</p>
      <p>
        Reconnect to request or verify a code. Your typed email and code will
        remain on this screen.
      </p>
    </div>
  );
}
