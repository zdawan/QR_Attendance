import * as authState from "./StudentLoginAuthState";
import * as routeGuard from "./StudentLoginRouteGuard";
import * as security from "./StudentLoginSecurity";
import * as accessibility from "./StudentLoginAccessibility";
import * as audit from "./StudentLoginAudit";
import * as api from "./StudentLoginApi";
import * as errors from "./StudentLoginErrorHandling";
import * as session from "./StudentLoginSession";
import * as recovery from "./StudentLoginRecovery";
import * as checklist from "./StudentLoginChecklist";

export const STUDENT_LOGIN_MODULES = Object.freeze({ authState, routeGuard, security, accessibility, audit, api, errors, session, recovery, checklist });
export const getStudentLoginModuleStatus = () => ({ role: "student", total: Object.keys(STUDENT_LOGIN_MODULES).length, names: Object.keys(STUDENT_LOGIN_MODULES) });
export default STUDENT_LOGIN_MODULES;
