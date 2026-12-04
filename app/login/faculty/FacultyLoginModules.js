import * as authState from "./FacultyLoginAuthState";
import * as routeGuard from "./FacultyLoginRouteGuard";
import * as security from "./FacultyLoginSecurity";
import * as accessibility from "./FacultyLoginAccessibility";
import * as audit from "./FacultyLoginAudit";
import * as api from "./FacultyLoginApi";
import * as errors from "./FacultyLoginErrorHandling";
import * as session from "./FacultyLoginSession";
import * as recovery from "./FacultyLoginRecovery";
import * as checklist from "./FacultyLoginChecklist";

export const FACULTY_LOGIN_MODULES = Object.freeze({ authState, routeGuard, security, accessibility, audit, api, errors, session, recovery, checklist });
export const getFacultyLoginModuleStatus = () => ({ role: "faculty", total: Object.keys(FACULTY_LOGIN_MODULES).length, names: Object.keys(FACULTY_LOGIN_MODULES) });
export default FACULTY_LOGIN_MODULES;
