export const FACULTY_RECOVERY_ROUTE = "/login/faculty";
export const getFacultyRecoveryActions = (state = {}) => state?.offline ? ["retry-connection"] : state?.error ? ["check-email", "try-again"] : ["return-to-login"];
export default { getFacultyRecoveryActions };
