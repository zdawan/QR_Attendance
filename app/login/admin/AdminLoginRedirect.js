const DEFAULT_ADMIN_RETURN_TO = "/ADMIN/url";
const ADMIN_LOGIN_PATH = "/ADMIN/login";
const ADMIN_ROOT_PATH = "/ADMIN";

export function isADMINPath(pathname) {
  return (
    typeof pathname === "string" &&
    (pathname === ADMIN_ROOT_PATH || pathname.startsWith(`${ADMIN_ROOT_PATH}/`))
  );
}

export function isInternalPath(pathname) {
  return (
    typeof pathname === "string" &&
    pathname.startsWith("/") &&
    !pathname.startsWith("//") &&
    !pathname.includes("\\")
  );
}

export function isLoginPath(pathname) {
  return typeof pathname === "string" && pathname.startsWith(ADMIN_LOGIN_PATH);
}

export function isSafeADMINReturnTo(pathname) {
  return isInternalPath(pathname) && isADMINPath(pathname) && !isLoginPath(pathname);
}

export function sanitizeADMINReturnTo(pathname, fallback = DEFAULT_ADMIN_RETURN_TO) {
  return isSafeADMINReturnTo(pathname) ? pathname : fallback;
}

export function readADMINReturnTo(search, fallback = DEFAULT_ADMIN_RETURN_TO) {
  if (typeof search !== "string" || !search) return fallback;

  try {
    const requestedPath = new URLSearchParams(search).get("returnTo");
    return sanitizeADMINReturnTo(requestedPath, fallback);
  } catch {
    return fallback;
  }
}

export function getADMINReturnToFromLocation(location, fallback = DEFAULT_ADMIN_RETURN_TO) {
  if (!location || typeof location.search !== "string") return fallback;
  return readADMINReturnTo(location.search, fallback);
}

export function getADMINDestinationName(pathname) {
  const safePath = sanitizeADMINReturnTo(pathname);
  const names = {
    "/ADMIN": "ADMIN workspace",
    "/ADMIN/url": "URL testing workspace",
    "/ADMIN/url-bug-report": "URL bug report workspace",
  };

  if (names[safePath]) return names[safePath];

  return safePath
    .replace(/^\/ADMIN\/?/, "")
    .split("/")
    .filter(Boolean)
    .map((part) => part.replace(/[-_]+/g, " "))
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" / ") || names[DEFAULT_ADMIN_RETURN_TO];
}

export function getADMINRedirectQuery(pathname) {
  const safePath = sanitizeADMINReturnTo(pathname);
  return `?returnTo=${encodeURIComponent(safePath)}`;
}

export function shouldPreserveADMINReturnTo(pathname) {
  return isSafeADMINReturnTo(pathname) && pathname !== ADMIN_LOGIN_PATH;
}

export const ADMIN_RETURN_DEFAULT = DEFAULT_ADMIN_RETURN_TO;
export const ADMIN_LOGIN_ROUTE = ADMIN_LOGIN_PATH;
