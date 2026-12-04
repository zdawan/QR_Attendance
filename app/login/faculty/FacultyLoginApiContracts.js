import { getFacultyLoginReadiness } from "./FacultyLoginPolicy";

export const FACULTY_LOGIN_API_ROUTE = "/api/auth/faculty";
export const createFacultyLoginPayload = (email) => ({ role: "faculty", email: String(email || "").trim().toLowerCase(), client: "faculty-login" });
export const getFacultyApiReadiness = () => ({ route: FACULTY_LOGIN_API_ROUTE, contracts: getFacultyLoginReadiness().api.total, responses: getFacultyLoginReadiness().responses.total });
export default { createFacultyLoginPayload, getFacultyApiReadiness };
