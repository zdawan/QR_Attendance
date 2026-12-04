import { evaluateStudentRoute } from "./StudentLoginPolicy";

export const STUDENT_PROTECTED_ROUTES = Object.freeze(["/student/dashboard", "/student/classes", "/student/history", "/student/profile", "/student/settings"]);
export const checkStudentRouteAccess = (pathname, session) => evaluateStudentRoute(pathname, session);
export const getStudentLoginRedirect = (decision) => decision?.allowed ? null : "/login/student";
export default { checkStudentRouteAccess, getStudentLoginRedirect };
