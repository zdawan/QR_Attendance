import { getStudentLoginReadiness } from "./StudentLoginPolicy";

export const STUDENT_LOGIN_LANDMARKS = Object.freeze({ form: "Student login form", status: "Student login status", help: "Student login help" });
export const getStudentAccessibilityStatus = () => ({ role: "student", ...STUDENT_LOGIN_LANDMARKS, checks: getStudentLoginReadiness().accessibility.total });
export default { getStudentAccessibilityStatus };
