import * as authState from "./StudentLoginAuthRequestState";
import * as routeGuard from "./StudentLoginAuthRouteGuard";
import * as security from "./StudentLoginSecurityPolicy";
import * as accessibility from "./StudentLoginAccessibilityMatrix";
import * as audit from "./StudentLoginAuditEvents";
import * as api from "./StudentLoginApiContracts";
import * as errors from "./StudentLoginErrorCatalog";
import * as session from "./StudentLoginSessionLifecycle";
import * as recovery from "./StudentLoginRecoveryActions";
import * as checklist from "./StudentLoginVerificationChecklist";

export const STUDENT_LOGIN_MODULES = Object.freeze({ authState, routeGuard, security, accessibility, audit, api, errors, session, recovery, checklist });
export const getStudentLoginModuleStatus = () => ({ role: "student", total: Object.keys(STUDENT_LOGIN_MODULES).length, names: Object.keys(STUDENT_LOGIN_MODULES) });
export default STUDENT_LOGIN_MODULES;
