import { getStudentLoginReadiness } from "./StudentLoginPolicy";

export const getStudentLoginChecklist = () => [
  { id: "student-role", label: "Student role is selected", complete: true },
  { id: "student-access", label: "Student access rules loaded", complete: getStudentLoginReadiness().access.total > 0 },
  { id: "student-audit", label: "Student audit rules loaded", complete: getStudentLoginReadiness().auditRules.total > 0 },
];
export default { getStudentLoginChecklist };
