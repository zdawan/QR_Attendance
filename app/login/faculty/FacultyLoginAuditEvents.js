import { createFacultyLoginAuditRecord, evaluateFacultyLoginAuditEvent } from "./FacultyLoginPolicy";

export const recordFacultyLoginAudit = (event, details = {}) => createFacultyLoginAuditRecord(event, { ...details, role: "faculty" });
export const validateFacultyLoginAudit = (event, record) => evaluateFacultyLoginAuditEvent(event, record);
export default { recordFacultyLoginAudit, validateFacultyLoginAudit };
