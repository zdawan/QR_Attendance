import { getStudentLoginReadiness } from "./StudentLoginPolicy";

export const STUDENT_LOGIN_API_ROUTE = "/api/auth/student";
export const createStudentLoginPayload = (registerNumber) => ({ role: "student", registerNumber: String(registerNumber || "").trim(), client: "student-login" });
export const getStudentApiReadiness = () => ({ route: STUDENT_LOGIN_API_ROUTE, contracts: getStudentLoginReadiness().api.total, responses: getStudentLoginReadiness().responses.total });
export default { createStudentLoginPayload, getStudentApiReadiness };
