import { getFacultyLoginReadiness } from "./FacultyLoginPolicy";

export const FACULTY_LOGIN_LANDMARKS = Object.freeze({ form: "Faculty login form", status: "Faculty login status", help: "Faculty login help" });
export const getFacultyAccessibilityStatus = () => ({ role: "faculty", ...FACULTY_LOGIN_LANDMARKS, checks: getFacultyLoginReadiness().accessibility.total });
export default { getFacultyAccessibilityStatus };
