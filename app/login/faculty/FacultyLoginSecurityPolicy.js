import { evaluateFacultyLoginAccess } from "./FacultyLoginPolicy";

export const FACULTY_SECURITY_ROLE = "faculty";
export const evaluateFacultySecurity = (session, feature = "attendance-management") => evaluateFacultyLoginAccess("faculty-access-001", { session, role: FACULTY_SECURITY_ROLE, feature });
export const getFacultySecurityMessage = (result) => result?.allowed ? "Faculty access verified." : "Faculty access requires a valid session.";
export default { evaluateFacultySecurity, getFacultySecurityMessage };
