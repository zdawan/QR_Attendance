import { createStudentAuthState } from "./StudentLoginPolicy";

export const STUDENT_AUTH_STEPS = Object.freeze(["register-number", "password", "session"]);
export const createStudentLoginState = (options = {}) => createStudentAuthState({ ...options, role: "student", step: "register-number" });
export const getStudentLoginStep = (state = {}) => state.authenticated ? "session" : state.password ? "password" : "register-number";
export default { createStudentLoginState, getStudentLoginStep };
