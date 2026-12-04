export const STUDENT_RECOVERY_ROUTE = "/login/student";
export const getStudentRecoveryActions = (state = {}) => state?.offline ? ["retry-connection"] : state?.error ? ["check-register-number", "try-again"] : ["return-to-login"];
export default { getStudentRecoveryActions };
