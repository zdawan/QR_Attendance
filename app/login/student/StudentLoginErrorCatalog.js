export const STUDENT_LOGIN_ERRORS = Object.freeze({ missingRegisterNumber: "Enter your register number.", invalidPassword: "Use your register number as the demo password.", unavailable: "Student login is temporarily unavailable." });
export const getStudentLoginError = (code) => STUDENT_LOGIN_ERRORS[code] || STUDENT_LOGIN_ERRORS.unavailable;
export default { getStudentLoginError };
