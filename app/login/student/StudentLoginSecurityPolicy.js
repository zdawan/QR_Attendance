import { evaluateStudentLoginAccess } from "./StudentLoginPolicy";

export const STUDENT_SECURITY_ROLE = "student";
export const evaluateStudentSecurity = (session, feature = "attendance") => evaluateStudentLoginAccess("student-access-001", { session, role: STUDENT_SECURITY_ROLE, feature });
export const getStudentSecurityMessage = (result) => result?.allowed ? "Student access verified." : "Student access requires a valid session.";
export default { evaluateStudentSecurity, getStudentSecurityMessage };
