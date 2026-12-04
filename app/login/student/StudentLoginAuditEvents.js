import { createStudentLoginAuditRecord, evaluateStudentLoginAuditEvent } from "./StudentLoginPolicy";

export const recordStudentLoginAudit = (event, details = {}) => createStudentLoginAuditRecord(event, { ...details, role: "student" });
export const validateStudentLoginAudit = (event, record) => evaluateStudentLoginAuditEvent(event, record);
export default { recordStudentLoginAudit, validateStudentLoginAudit };
