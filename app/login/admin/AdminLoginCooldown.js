import { useEffect, useState } from "react";

function getRemainingSeconds(deadline) {
  const safeDeadline = Number(deadline) || 0;
  if (!safeDeadline) return 0;
  return Math.max(0, Math.ceil((safeDeadline - Date.now()) / 1000));
}

export function getAdminLoginCooldownDeadline(seconds = 0, now = Date.now()) {
  const safeSeconds = Math.max(0, Number(seconds) || 0);
  return safeSeconds ? now + safeSeconds * 1000 : 0;
}

export function useAdminLoginCooldown(deadline = 0) {
  const [remaining, setRemaining] = useState(() => getRemainingSeconds(deadline));

  useEffect(() => {
    const update = () => setRemaining(getRemainingSeconds(deadline));
    update();

    if (!deadline || getRemainingSeconds(deadline) === 0) return undefined;

    const timer = window.setInterval(update, 1000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") update();
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [deadline]);

  return remaining;
}
