import { getFacultyLoginReadiness } from "./FacultyLoginPolicy";

export const getFacultyLoginChecklist = () => [
  { id: "faculty-role", label: "Faculty role is selected", complete: true },
  { id: "faculty-access", label: "Faculty access rules loaded", complete: getFacultyLoginReadiness().access.total > 0 },
  { id: "faculty-audit", label: "Faculty audit rules loaded", complete: getFacultyLoginReadiness().auditRules.total > 0 },
];
export default { getFacultyLoginChecklist };
