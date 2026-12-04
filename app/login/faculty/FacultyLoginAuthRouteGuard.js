import { evaluateFacultyRoute } from "./FacultyLoginPolicy";

export const FACULTY_PROTECTED_ROUTES = Object.freeze(["/faculty/dashboard", "/faculty/classes", "/faculty/attendance", "/faculty/profile", "/faculty/settings"]);
export const checkFacultyRouteAccess = (pathname, session) => evaluateFacultyRoute(pathname, session);
export const getFacultyLoginRedirect = (decision) => decision?.allowed ? null : "/login/faculty";
export default { checkFacultyRouteAccess, getFacultyLoginRedirect };
