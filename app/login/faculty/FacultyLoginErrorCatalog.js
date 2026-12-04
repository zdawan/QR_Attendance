export const FACULTY_LOGIN_ERRORS = Object.freeze({ missingEmail: "Enter your faculty email.", invalidCredentials: "Check your faculty email and password.", unavailable: "Faculty login is temporarily unavailable." });
export const getFacultyLoginError = (code) => FACULTY_LOGIN_ERRORS[code] || FACULTY_LOGIN_ERRORS.unavailable;
export default { getFacultyLoginError };
