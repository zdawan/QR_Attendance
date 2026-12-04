import * as authState from "./FacultyLoginAuthRequestState";
import * as routeGuard from "./FacultyLoginAuthRouteGuard";
import * as security from "./FacultyLoginSecurityPolicy";
import * as accessibility from "./FacultyLoginAccessibilityMatrix";
import * as audit from "./FacultyLoginAuditEvents";
import * as api from "./FacultyLoginApiContracts";
import * as errors from "./FacultyLoginErrorCatalog";
import * as session from "./FacultyLoginSessionLifecycle";
import * as recovery from "./FacultyLoginRecoveryOptions";
import * as checklist from "./FacultyLoginReadinessChecklist";

export const FACULTY_LOGIN_MODULES = Object.freeze({ authState, routeGuard, security, accessibility, audit, api, errors, session, recovery, checklist });
export const getFacultyLoginModuleStatus = () => ({ role: "faculty", total: Object.keys(FACULTY_LOGIN_MODULES).length, names: Object.keys(FACULTY_LOGIN_MODULES) });
export default FACULTY_LOGIN_MODULES;
