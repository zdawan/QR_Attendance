import { createFacultyAuthState } from "./FacultyLoginPolicy";

export const FACULTY_AUTH_STEPS = Object.freeze(["email", "password", "session"]);
export const createFacultyLoginState = (options = {}) => createFacultyAuthState({ ...options, role: "faculty", step: "email" });
export const getFacultyLoginStep = (state = {}) => state.authenticated ? "session" : state.password ? "password" : "email";
export default { createFacultyLoginState, getFacultyLoginStep };
