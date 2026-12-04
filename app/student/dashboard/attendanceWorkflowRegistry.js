/**
 * Shared registry for the student attendance workflow.
 *
 * Keeping the dashboard services in one registry makes the relationship
 * between URL capture, checklist progress, privacy review, recovery, and
 * export behavior explicit. The page can use this for lightweight readiness
 * information without duplicating module ownership or state.
 */

import * as accessibilityNavigation from "./attendanceAccessibilityNavigation";
import * as auditExport from "./attendanceAuditExport";
import * as checklistPersistence from "./attendanceChecklistPersistence";
import * as checklistRecovery from "./attendanceChecklistRecovery";
import * as checklistRequirements from "./attendanceChecklistRequirements";
import * as documentLifecycle from "./attendanceDocumentLifecycle";
import * as formNavigation from "./attendanceFormNavigation";
import * as fragmentAudit from "./attendanceFragmentAudit";
import * as menuFocus from "./attendanceMenuFocus";
import * as navigationCountdown from "./attendanceNavigationCountdown";
import * as navigationNotices from "./attendanceNavigationNotices";
import * as privacyDisclosure from "./attendancePrivacyDisclosure";
import * as progressSync from "./attendanceProgressSync";
import * as queryPrivacyAudit from "./attendanceQueryPrivacyAudit";
import * as reportDraft from "./attendanceReportDraft";
import * as reportFormState from "./attendanceReportFormState";
import * as reportNavigation from "./attendanceReportNavigation";
import * as reportSubmission from "./attendanceReportSubmission";
import * as scrollProgress from "./attendanceScrollProgress";
import * as sectionMenuKeyboard from "./attendanceSectionMenuKeyboard";
import * as sectionNavigation from "./attendanceSectionNavigationState";
import * as urlCleanup from "./attendanceUrlCleanup";
import * as urlContext from "./attendanceUrlContext";
import * as urlNormalization from "./attendanceUrlNormalization";
import * as validationRecovery from "./attendanceValidationRecovery";

export const attendanceWorkflowModules = Object.freeze({
  accessibilityNavigation,
  auditExport,
  checklistPersistence,
  checklistRecovery,
  checklistRequirements,
  documentLifecycle,
  formNavigation,
  fragmentAudit,
  menuFocus,
  navigationCountdown,
  navigationNotices,
  privacyDisclosure,
  progressSync,
  queryPrivacyAudit,
  reportDraft,
  reportFormState,
  reportNavigation,
  reportSubmission,
  scrollProgress,
  sectionMenuKeyboard,
  sectionNavigation,
  urlCleanup,
  urlContext,
  urlNormalization,
  validationRecovery,
});

export const getAttendanceWorkflowHealth = () => {
  const modules = Object.entries(attendanceWorkflowModules);
  const readyModules = modules.filter(([, value]) => value && Object.keys(value).length > 0);

  return {
    totalModules: modules.length,
    readyModules: readyModules.length,
    ready: readyModules.length === modules.length,
  };
};

export default attendanceWorkflowModules;
