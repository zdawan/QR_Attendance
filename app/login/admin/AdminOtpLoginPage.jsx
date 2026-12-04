
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import OtpForm from "./OtpForm";
import AdminLoginReadinessPanel from "./AdminLoginReadinessPanel";
import AdminLoginWorkflowPreview from "./AdminLoginWorkflowPreview";
import AdminLoginStatusNotice from "./AdminLoginStatusNotice";
import AdminLoginTrustSummary from "./AdminLoginTrustSummary";
import AdminLoginDestinationNotice from "./AdminLoginDestinationNotice";
import AdminLoginLiveStatus from "./AdminLoginLiveStatus";
import AdminLoginFocusManager from "./AdminLoginFocusManager";
import AdminLoginNetworkNotice, {
  useAdminLoginNetworkStatus,
} from "./AdminLoginNetworkNotice";
import {
  getAdminLoginCooldownDeadline,
  useAdminLoginCooldown,
} from "./AdminLoginCooldown";
import { getAdminLoginJourneySummary } from "./AdminLoginJourneyModel";
import { getAdminLoginRecoverySummary } from "./AdminLoginRecoveryPlaybook";
import { getAdminLoginSecuritySummary } from "./AdminLoginSecurityPolicies";
import { getAdminLoginAccessibilitySummary } from "./AdminLoginAccessibilityMatrix";
import { getAdminLoginCompatibilitySummary } from "./AdminLoginCompatibilityMatrix";
import { getAdminLoginObservabilitySummary } from "./AdminLoginObservabilityCatalog";
import { getAdminLoginPerformanceSummary } from "./AdminLoginPerformanceBudgets";
import { getAdminLoginReleaseSummary } from "./AdminLoginReleaseTestCases";
import { getAdminLoginMessageSummary } from "./AdminLoginMessageCatalog";
import { getAdminLoginFeatureFlagSummary } from "./AdminLoginFeatureFlags";
import { getAdminLoginNavigationSummary } from "./AdminLoginNavigationPolicies";
import { getAdminLoginValidationSummary } from "./AdminLoginValidationRules";
import { getAdminLoginTransitionSummary } from "./AdminLoginStateTransitions";
import { getAdminLoginErrorSummary } from "./AdminLoginErrorCatalog";
import { getAdminLoginSessionSummary } from "./AdminLoginSessionPolicies";
import { getAdminLoginFieldSummary } from "./AdminLoginFieldContracts";
import { getAdminLoginApiSummary } from "./AdminLoginApiContracts";
import { getAdminLoginAccessSummary } from "./AdminLoginAccessRules";
import { getAdminLoginSupportSummary } from "./AdminLoginSupportPlaybook";
import { getAdminLoginPrivacySummary } from "./AdminLoginPrivacyRules";
import { getAdminLoginRetentionSummary } from "./AdminLoginRetentionRules";
import { getAdminLoginExperimentSummary } from "./AdminLoginExperiments";
import { getAdminLoginMetricsSummary } from "./AdminLoginMetrics";
import { getAdminLoginChecklistSummary } from "./AdminLoginChecklist";
import { getAdminLoginFixtureSummary } from "./AdminLoginFixtures";
import { getAdminLoginSnapshotSummary } from "./AdminLoginStateSnapshots";
import { getAdminLoginAuditSummary } from "./AdminLoginAuditEvents";
import { getAdminLoginHealthSummary } from "./AdminLoginHealthChecks";
import { getAdminLoginRegressionSummary } from "./AdminLoginRegressions";
import { getAdminLoginScenarioGate } from "./AdminLoginScenarioMatrix";
import { getAdminLoginDecisionGate } from "./AdminLoginDecisionTable";
import { getAdminLoginInteractionGate } from "./AdminLoginInteractionContracts";
import { getAdminLoginTransitionGate } from "./AdminLoginStateMachine";
import { getAdminLoginValidationGate } from "./AdminLoginValidationMatrix";
import { getAdminLoginBehaviorGate } from "./AdminLoginFormBehaviorMatrix";
import { getAdminLoginRecoveryGate } from "./AdminLoginRecoveryActions";
import { getAdminLoginSecurityGate } from "./AdminLoginSecurityChecklist";
import { getAdminLoginReleaseGateStatus } from "./AdminLoginReleaseGates";
import { getAdminLoginDiagnosticGate } from "./AdminLoginSupportDiagnostics";
import { getAdminLoginTelemetryGate } from "./AdminLoginTelemetryCatalog";
import { getAdminLoginRouteGate } from "./AdminLoginRoutePolicies";
import { getAdminLoginMessageGate } from "./AdminLoginMessageCatalog";
import { getAdminLoginTestGate } from "./AdminLoginTestPlan";
import { getAdminLoginUxGate } from "./AdminLoginUxChecklist";
import { getAdminLoginDeviceGate } from "./AdminLoginDeviceMatrix";
import { getAdminLoginPerformanceGate } from "./AdminLoginPerformanceMatrix";
import { getAdminLoginPersistenceGate } from "./AdminLoginPersistenceMatrix";
import { getAdminLoginSchemaGate } from "./AdminLoginFormSchemaMatrix";
import { getAdminLoginResponseGate } from "./AdminLoginApiResponseMatrix";
import { getAdminLoginActionGate } from "./AdminLoginActionAvailabilityMatrix";
import { getAdminLoginFocusGate } from "./AdminLoginFocusNavigationMatrix";
import { getAdminLoginErrorGate } from "./AdminLoginErrorRecoveryMatrix";
import { getAdminLoginPrivacyGate } from "./AdminLoginPrivacyDisclosureMatrix";
import { getAdminLoginLocaleGate } from "./AdminLoginLocalizationMatrix";
import { getAdminLoginLifecycleGate } from "./AdminLoginBrowserLifecycleMatrix";
import { getAdminLoginConsentGate } from "./AdminLoginConsentMatrix";
import { getAdminLoginVisualGate } from "./AdminLoginVisualAccessibilityMatrix";
import { getAdminLoginFlagGate } from "./AdminLoginFeatureFlagMatrix";
import { getAdminLoginExperimentGate } from "./AdminLoginExperimentMatrix";
import { getAdminLoginAuditGate } from "./AdminLoginAuditMatrix";
import { getAdminLoginSupportGate } from "./AdminLoginSupportPlaybookMatrix";
import { getAdminLoginFixtureGate } from "./AdminLoginContractFixtureCatalog";
import { getAdminLoginExecutionGate } from "./AdminLoginFixtureExecutionPlan";
import { getAdminLoginReportGate } from "./AdminLoginExecutionReport";
import { getAdminLoginEvidenceGate } from "./AdminLoginReleaseEvidence";
import { getAdminLoginDecisionGate } from "./AdminLoginReleaseDecision";
import { getAdminLoginHandoffGate } from "./AdminLoginHandoffChecklist";
import { getAdminLoginWatchGate } from "./AdminLoginPostReleaseWatch";
import { getAdminLoginIncidentGate } from "./AdminLoginIncidentResponsePlan";
import { getAdminLoginContinuityGate } from "./AdminLoginContinuityPlan";
import { getAdminLoginRetentionGate } from "./AdminLoginDataRetentionPlan";
import { getAdminLoginAccessGate } from "./AdminLoginAccessReviewPlan";
import { getAdminLoginThreatGate } from "./AdminLoginThreatModelPlan";
import { getAdminLoginAbuseGate } from "./AdminLoginAbusePreventionPlan";
import { getAdminLoginObservabilityGate } from "./AdminLoginObservabilityRunbook";
import { getAdminLoginSlaGate } from "./AdminLoginSlaPolicyPlan";
import { getAdminLoginCapacityGate } from "./AdminLoginCapacityPlan";
import { getAdminLoginSheddingGate } from "./AdminLoginLoadSheddingPlan";
import { getAdminLoginQueueGate } from "./AdminLoginQueuePolicyPlan";
import { getAdminLoginRetryGate } from "./AdminLoginRetryBudgetPlan";
import { getAdminLoginBreakerGate } from "./AdminLoginCircuitBreakerPlan";
import { getAdminLoginHealthGate } from "./AdminLoginHealthScorePlan";
import { getAdminLoginRollupGate } from "./AdminLoginReadinessRollupPlan";
import { getAdminLoginSummaryGate } from "./AdminLoginReleaseSummaryPlan";
import { getAdminLoginFinalGate } from "./AdminLoginFinalGatePlan";
import { getAdminLoginPostureGate } from "./AdminLoginSecurityPosturePlan";
import { getAdminLoginComplianceGate } from "./AdminLoginCompliancePlan";
import { getAdminLoginAuditProofGate } from "./AdminLoginAuditProofPlan";
import { getAdminLoginLineageGate } from "./AdminLoginDataLineagePlan";
import { getAdminLoginConsentGate } from "./AdminLoginConsentProofPlan";
import { getAdminLoginFeatureGate } from "./AdminLoginFeatureReadinessPlan";
import { getAdminLoginDependencyGate } from "./AdminLoginDependencyReadinessPlan";
import { getAdminLoginMigrationGate } from "./AdminLoginMigrationReadinessPlan";
import { getAdminLoginRollbackGate } from "./AdminLoginRollbackReadinessPlan";
import { getAdminLoginAttestationGate } from "./AdminLoginPostureAttestationPlan";
import { getAdminLoginDeviceContinuityGate } from "./AdminLoginDeviceContinuityPlan";
import { getAdminLoginRecoveryOrchestrationGate } from "./AdminLoginRecoveryOrchestrationPlan";
import { getAdminLoginConsentCommunicationGate } from "./AdminLoginConsentCommunicationPlan";
import { getAdminLoginAccessibilityRecoveryGate } from "./AdminLoginAccessibilityRecoveryPlan";
import { getAdminLoginSessionObservabilityGate } from "./AdminLoginSessionObservabilityPlan";
import { getAdminLoginErrorRecoveryGate } from "./AdminLoginErrorRecoveryPlan";
import { getAdminLoginRateLimitGate } from "./AdminLoginRateLimitPlan";
import { getAdminLoginRolloutGate } from "./AdminLoginRolloutSafetyPlan";
import { getAdminLoginCompatibilityGate } from "./AdminLoginCompatibilityPlan";
import { getAdminLoginAuditGate } from "./AdminLoginAuditTrailPlan";
import { getAdminLoginPerformanceGate } from "./AdminLoginPerformanceBudgetPlan";
import { getAdminLoginScenarioGate } from "./AdminLoginScenarioMatrixPlan";
import { getAdminLoginMachineGate } from "./AdminLoginStateMachinePlan";
import { getAdminLoginValidationGate } from "./AdminLoginValidationPlan";
import { getAdminLoginStorageGate } from "./AdminLoginStorageMigrationPlan";
import { getAdminLoginRequestGate } from "./AdminLoginRequestLifecyclePlan";
import { getAdminLoginSecurityGate } from "./AdminLoginSecurityPolicyPlan";
import { getAdminLoginPrivacyGate } from "./AdminLoginPrivacyBoundaryPlan";
import { getAdminLoginSupportGate } from "./AdminLoginSupportHandoffPlan";
import { getAdminLoginReleaseGate } from "./AdminLoginReleaseReadinessPlan";
import { getAdminLoginIncidentGate } from "./AdminLoginIncidentRecoveryPlan";
import { getAdminLoginNavigationGate } from "./AdminLoginNavigationPlan";
import { getAdminLoginMotionGate } from "./AdminLoginMotionPlan";
import { getAdminLoginComponentGate } from "./AdminLoginComponentContractPlan";
import { getAdminLoginFixtureGate } from "./AdminLoginFixturePlan";
import { getAdminLoginConfigGate } from "./AdminLoginEnvironmentConfigPlan";
import { getAdminLoginDependencyGate } from "./AdminLoginDependencyHealthPlan";
import { getAdminLoginMetricGate } from "./AdminLoginObservabilityDashboardPlan";
import { getAdminLoginVerificationGate } from "./AdminLoginVerificationEvidencePlan";
import { getAdminLoginDocumentationGate } from "./AdminLoginDocumentationPlan";
import { getAdminLoginThemeTokenGate } from "./AdminLoginThemeTokenPlan";
import { getAdminLoginKeyboardGate } from "./AdminLoginKeyboardInteractionPlan";
import { getAdminLoginAnalyticsGate } from "./AdminLoginFormAnalyticsPlan";
import { getAdminLoginBrowserGate } from "./AdminLoginBrowserCompatibilityPlan";
import { getAdminLoginLayoutGate } from "./AdminLoginResponsiveLayoutPlan";
import { getAdminLoginContentGate } from "./AdminLoginContentDesignPlan";
import { getAdminLoginVisualGate } from "./AdminLoginVisualStatePlan";
import { getAdminLoginFeedbackGate } from "./AdminLoginInteractionFeedbackPlan";
import { getAdminLoginQualityGate } from "./AdminLoginQualityAssurancePlan";
import { getAdminLoginReleaseVerificationGate } from "./AdminLoginReleaseVerificationPlan";
import { getAdminLoginSecurityVerificationGate } from "./AdminLoginSecurityVerificationPlan";
import { getAdminLoginLifecycleGate } from "./AdminLoginSessionLifecyclePlan";
import AdminLoginEmailGuidance from "./AdminLoginEmailGuidance";
import AdminLoginFormMeta from "./AdminLoginFormMeta";
import AdminLoginSessionPrivacy from "./AdminLoginSessionPrivacy";
import AdminLoginBrowserNotice from "./AdminLoginBrowserNotice";
import AdminLoginRecoveryHint from "./AdminLoginRecoveryHint";
import AdminLoginEmailSecurity from "./AdminLoginEmailSecurity";
import AdminLoginKeyboardGuide from "./AdminLoginKeyboardGuide";
import AdminLoginFocusStatus from "./AdminLoginFocusStatus";
import AdminLoginMobileHint from "./AdminLoginMobileHint";
import AdminLoginErrorRecovery from "./AdminLoginErrorRecovery";
import AdminLoginProgressHeader from "./AdminLoginProgressHeader";
import AdminLoginInboxReadinessCard from "./AdminLoginInboxReadinessCard";
import AdminLoginRequestPreview from "./AdminLoginRequestPreview";
import AdminLoginContactHint from "./AdminLoginContactHint";
import AdminLoginAddressBadge from "./AdminLoginAddressBadge";
import AdminLoginEmailDomainBadge from "./AdminLoginEmailDomainBadge";
import AdminLoginEmailLengthMeter from "./AdminLoginEmailLengthMeter";
import AdminLoginEmailInputState from "./AdminLoginEmailInputState";
import AdminLoginEmailIntent from "./AdminLoginEmailIntent";
import AdminLoginHelpCenter from "./AdminLoginHelpCenter";
import AdminLoginSupportScope from "./AdminLoginSupportScope";
import AdminLoginConsentNote from "./AdminLoginConsentNote";
import AdminLoginPasswordlessNote from "./AdminLoginPasswordlessNote";
import AdminLoginOneTimeCodeNote from "./AdminLoginOneTimeCodeNote";
import AdminLoginInboxSwitchNote from "./AdminLoginInboxSwitchNote";
import AdminLoginEmailPasteNote from "./AdminLoginEmailPasteNote";
import AdminLoginEmailCaseNote from "./AdminLoginEmailCaseNote";
import AdminLoginEmailWhitespaceNote from "./AdminLoginEmailWhitespaceNote";
import AdminLoginEmailRecoveryNote from "./AdminLoginEmailRecoveryNote";
import AdminLoginEmailHelpLink from "./AdminLoginEmailHelpLink";
import AdminLoginEmailSafeUseNote from "./AdminLoginEmailSafeUseNote";
import AdminLoginEmailOwnershipNote from "./AdminLoginEmailOwnershipNote";
import AdminLoginEmailContactNote from "./AdminLoginEmailContactNote";
import AdminLoginEmailActions from "./AdminLoginEmailActions";
import { getADMINReturnToFromLocation } from "./AdminLoginRedirect";
import {
  normalizeADMINEmail,
  validateADMINEmail,
} from "./AdminLoginValidation";
import { Mail } from "lucide-react";
import {
  API_ENDPOINTS,
  getApiErrorMessage,
  normalizeEmail,
  postJson,
} from "../../lib/apiClient";
import { useADMINAuth } from "../../lib/ADMINAuthProvider";
const RESEND_COOLDOWN_SECONDS = 30;

export default function AdminLoginPage() {
  const router = useRouter();
  const { setSession } = useADMINAuth();
  const { isOnline } = useAdminLoginNetworkStatus();
  const journeySummary = getAdminLoginJourneySummary();
  const recoverySummary = getAdminLoginRecoverySummary();
  const securitySummary = getAdminLoginSecuritySummary();
  const accessibilitySummary = getAdminLoginAccessibilitySummary();
  const compatibilitySummary = getAdminLoginCompatibilitySummary();
  const observabilitySummary = getAdminLoginObservabilitySummary();
  const performanceSummary = getAdminLoginPerformanceSummary();
  const releaseSummary = getAdminLoginReleaseSummary();
  const messageSummary = getAdminLoginMessageSummary();
  const featureFlagSummary = getAdminLoginFeatureFlagSummary();
  const navigationSummary = getAdminLoginNavigationSummary();
  const validationSummary = getAdminLoginValidationSummary();
  const transitionSummary = getAdminLoginTransitionSummary();
  const errorSummary = getAdminLoginErrorSummary();
  const sessionSummary = getAdminLoginSessionSummary();
  const fieldSummary = getAdminLoginFieldSummary();
  const apiSummary = getAdminLoginApiSummary();
  const accessSummary = getAdminLoginAccessSummary();
  const supportSummary = getAdminLoginSupportSummary();
  const privacySummary = getAdminLoginPrivacySummary();
  const retentionSummary = getAdminLoginRetentionSummary();
  const experimentSummary = getAdminLoginExperimentSummary();
  const metricsSummary = getAdminLoginMetricsSummary();
  const checklistSummary = getAdminLoginChecklistSummary();
  const fixtureSummary = getAdminLoginFixtureSummary();
  const snapshotSummary = getAdminLoginSnapshotSummary();
  const auditSummary = getAdminLoginAuditSummary();
  const healthSummary = getAdminLoginHealthSummary();
  const regressionSummary = getAdminLoginRegressionSummary();
  const scenarioGate = getAdminLoginScenarioGate();
  const machineGate = getAdminLoginMachineGate();
  const validationGate = getAdminLoginValidationGate();
  const storageGate = getAdminLoginStorageGate();
  const requestGate = getAdminLoginRequestGate();
  const securityGate = getAdminLoginSecurityGate();
  const privacyGate = getAdminLoginPrivacyGate();
  const supportGate = getAdminLoginSupportGate();
  const releaseGate = getAdminLoginReleaseGate();
  const incidentGate = getAdminLoginIncidentGate();
  const navigationGate = getAdminLoginNavigationGate();
  const motionGate = getAdminLoginMotionGate();
  const componentGate = getAdminLoginComponentGate();
  const fixtureGate = getAdminLoginFixtureGate();
  const configGate = getAdminLoginConfigGate();
  const dependencyHealthGate = getAdminLoginDependencyGate();
  const metricGate = getAdminLoginMetricGate();
  const verificationGate = getAdminLoginVerificationGate();
  const documentationGate = getAdminLoginDocumentationGate();
  const themeTokenGate = getAdminLoginThemeTokenGate();
  const keyboardGate = getAdminLoginKeyboardGate();
  const analyticsGate = getAdminLoginAnalyticsGate();
  const browserGate = getAdminLoginBrowserGate();
  const layoutGate = getAdminLoginLayoutGate();
  const contentGate = getAdminLoginContentGate();
  const visualGate = getAdminLoginVisualGate();
  const feedbackGate = getAdminLoginFeedbackGate();
  const qualityGate = getAdminLoginQualityGate();
  const releaseVerificationGate = getAdminLoginReleaseVerificationGate();
  const securityVerificationGate = getAdminLoginSecurityVerificationGate();
  const lifecycleGate = getAdminLoginLifecycleGate();
  const decisionGate = getAdminLoginDecisionGate();
  const handoffGate = getAdminLoginHandoffGate();
  const watchGate = getAdminLoginWatchGate();
  const incidentGate = getAdminLoginIncidentGate();
  const continuityGate = getAdminLoginContinuityGate();
  const retentionGate = getAdminLoginRetentionGate();
  const accessGate = getAdminLoginAccessGate();
  const threatGate = getAdminLoginThreatGate();
  const abuseGate = getAdminLoginAbuseGate();
  const observabilityGate = getAdminLoginObservabilityGate();
  const slaGate = getAdminLoginSlaGate();
  const capacityGate = getAdminLoginCapacityGate();
  const sheddingGate = getAdminLoginSheddingGate();
  const queueGate = getAdminLoginQueueGate();
  const retryGate = getAdminLoginRetryGate();
  const breakerGate = getAdminLoginBreakerGate();
  const healthGate = getAdminLoginHealthGate();
  const rollupGate = getAdminLoginRollupGate();
  const summaryGate = getAdminLoginSummaryGate();
  const finalGate = getAdminLoginFinalGate();
  const postureGate = getAdminLoginPostureGate();
  const complianceGate = getAdminLoginComplianceGate();
  const proofGate = getAdminLoginAuditProofGate();
  const lineageGate = getAdminLoginLineageGate();
  const consentProofGate = getAdminLoginConsentGate();
  const featureGate = getAdminLoginFeatureGate();
  const dependencyGate = getAdminLoginDependencyGate();
  const migrationGate = getAdminLoginMigrationGate();
  const rollbackGate = getAdminLoginRollbackGate();
  const attestationGate = getAdminLoginAttestationGate();
  const deviceContinuityGate = getAdminLoginDeviceContinuityGate();
  const recoveryOrchestrationGate = getAdminLoginRecoveryOrchestrationGate();
  const consentCommunicationGate = getAdminLoginConsentCommunicationGate();
  const accessibilityRecoveryGate = getAdminLoginAccessibilityRecoveryGate();
  const sessionObservabilityGate = getAdminLoginSessionObservabilityGate();
  const errorRecoveryGate = getAdminLoginErrorRecoveryGate();
  const rateLimitGate = getAdminLoginRateLimitGate();
  const rolloutGate = getAdminLoginRolloutGate();
  const compatibilityGate = getAdminLoginCompatibilityGate();
  const auditGate = getAdminLoginAuditGate();
  const performanceGate = getAdminLoginPerformanceGate();
  const scenarioGate = getAdminLoginScenarioGate();
  const interactionGate = getAdminLoginInteractionGate();
  const transitionGate = getAdminLoginTransitionGate();
  const validationGate = getAdminLoginValidationGate();
  const behaviorGate = getAdminLoginBehaviorGate();
  const recoveryGate = getAdminLoginRecoveryGate();
  const securityGate = getAdminLoginSecurityGate();
  const releaseGate = getAdminLoginReleaseGateStatus();
  const diagnosticGate = getAdminLoginDiagnosticGate();
  const telemetryGate = getAdminLoginTelemetryGate();
  const routeGate = getAdminLoginRouteGate();
  const messageGate = getAdminLoginMessageGate();
  const testGate = getAdminLoginTestGate();
  const uxGate = getAdminLoginUxGate();
  const deviceGate = getAdminLoginDeviceGate();
  const performanceGate = getAdminLoginPerformanceGate();
  const persistenceGate = getAdminLoginPersistenceGate();
  const schemaGate = getAdminLoginSchemaGate();
  const responseGate = getAdminLoginResponseGate();
  const actionGate = getAdminLoginActionGate();
  const focusGate = getAdminLoginFocusGate();
  const errorGate = getAdminLoginErrorGate();
  const privacyGate = getAdminLoginPrivacyGate();
  const localeGate = getAdminLoginLocaleGate();
  const lifecycleGate = getAdminLoginLifecycleGate();
  const consentGate = getAdminLoginConsentGate();
  const visualGate = getAdminLoginVisualGate();
  const flagGate = getAdminLoginFlagGate();
  const experimentGate = getAdminLoginExperimentGate();
  const auditGate = getAdminLoginAuditGate();
  const supportGate = getAdminLoginSupportGate();
  const fixtureGate = getAdminLoginFixtureGate();
  const executionGate = getAdminLoginExecutionGate();
  const reportGate = getAdminLoginReportGate();
  const evidenceGate = getAdminLoginEvidenceGate();
  const decisionGate = getAdminLoginDecisionGate();

  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [authError, setAuthError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [resendAvailableAt, setResendAvailableAt] = useState(0);
  const resendCooldown = useAdminLoginCooldown(resendAvailableAt);
  const [returnTo, setReturnTo] = useState("/ADMIN/url");
  const mountedRef = useRef(false);
  const requestSequenceRef = useRef(0);

  const beginRequest = () => {
    requestSequenceRef.current += 1;
    return requestSequenceRef.current;
  };

  const isRequestActive = (requestId) =>
    mountedRef.current && requestSequenceRef.current === requestId;

  useEffect(() => {
    mountedRef.current = true;
    setReturnTo(getADMINReturnToFromLocation(window.location));

    return () => {
      mountedRef.current = false;
      requestSequenceRef.current += 1;
    };
  }, []);

  const requestOtp = async (normalizedEmail) => {
    if (!isOnline) {
      const message = "Reconnect to the internet before requesting a code.";
      setAuthError(message);
      toast.error(message);
      return false;
    }

    const requestId = beginRequest();
    setAuthError("");
    setIsSending(true);

    try {
      const data = await postJson(API_ENDPOINTS.ADMINs.sendOtp, {
        email: normalizedEmail,
      });

      if (!isRequestActive(requestId)) return false;
      setResendAvailableAt(
        getAdminLoginCooldownDeadline(RESEND_COOLDOWN_SECONDS),
      );
      toast.success(
        data.message || `A verification code was sent to ${normalizedEmail}.`,
      );
      return true;
    } catch (error) {
      if (!isRequestActive(requestId)) return false;
      const message = getApiErrorMessage(
        error,
        "Could not send a verification code. Please try again.",
      );
      setAuthError(message);
      toast.error(message);
      return false;
    } finally {
      if (isRequestActive(requestId)) setIsSending(false);
    }
  };

  const sendOtp = async (event) => {
    event.preventDefault();
    if (isSending) return;

    setAuthError("");
    const normalizedEmail = normalizeADMINEmail(email);
    const validationError = validateADMINEmail(normalizedEmail);
    if (validationError) {
      setEmailError(validationError);
      return;
    }

    setEmail(normalizedEmail);
    setEmailError("");
    const sent = await requestOtp(normalizedEmail);

    if (sent && mountedRef.current) {
      setStep("otp");
    }
  };

  const verifyOtp = async (event, enteredOtp) => {
    event.preventDefault();

    if (isVerifying) return;

    if (!/^\d{6}$/.test(enteredOtp.trim())) {
      setAuthError("Enter the complete 6-digit verification code.");
      toast.error("Enter the 6-digit verification code.");
      return;
    }

    if (!isOnline) {
      const message = "Reconnect to the internet before verifying the code.";
      setAuthError(message);
      toast.error(message);
      return;
    }

    const requestId = beginRequest();
    setIsVerifying(true);
    setAuthError("");

    try {
      const data = await postJson(API_ENDPOINTS.ADMINs.verifyOtp, {
        email: normalizeEmail(email),
        otp: enteredOtp.trim(),
      });

      if (!isRequestActive(requestId)) return;

      if (!data.token) {
        throw new Error("The server did not return an authentication token.");
      }

      const sessionResult = setSession({
        token: data.token,
        email,
        data,
      });

      if (!sessionResult.ok) {
        throw sessionResult.error;
      }

      toast.success("Email verified successfully.");

      if (mountedRef.current) router.push(returnTo);
    } catch (error) {
      if (!isRequestActive(requestId)) return;
      const message = getApiErrorMessage(
        error,
        "Verification failed. Please try again.",
      );
      setAuthError(message);
      toast.error(message);
    } finally {
      if (isRequestActive(requestId)) setIsVerifying(false);
    }
  };

  const resendOtp = async () => {
    if (isSending || resendCooldown > 0) return false;
    return requestOtp(normalizeEmail(email));
  };

  const changeEmail = () => {
    if (isSending || isVerifying) return;

    setStep("email");
    setEmailError("");
    setAuthError("");
    setResendAvailableAt(0);
  };

  return (
    <main
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f8f3ff] px-4 py-10 font-sans sm:px-6"
      data-login-journey-scenarios={journeySummary.total}
      data-login-journey-critical={journeySummary.criticalCount}
      data-login-recovery-rules={recoverySummary.total}
      data-login-recovery-retryable={recoverySummary.retryable}
      data-login-security-policies={securitySummary.total}
      data-login-security-critical={securitySummary.criticalCount}
      data-login-a11y-checks={accessibilitySummary.total}
      data-login-a11y-automated={accessibilitySummary.automatedCount}
      data-login-compatibility-checks={compatibilitySummary.total}
      data-login-compatibility-critical={compatibilitySummary.criticalCount}
      data-login-observability-events={observabilitySummary.total}
      data-login-observability-safe={String(observabilitySummary.privacySafe)}
      data-login-performance-budgets={performanceSummary.total}
      data-login-performance-mobile={performanceSummary.mobileCount}
      data-login-release-cases={releaseSummary.total}
      data-login-release-critical={releaseSummary.criticalCount}
      data-login-message-catalog={messageSummary.total}
      data-login-message-critical={messageSummary.criticalCount}
      data-login-feature-flags={featureFlagSummary.total}
      data-login-feature-high-risk={featureFlagSummary.highRiskCount}
      data-login-navigation-policies={navigationSummary.total}
      data-login-navigation-critical={navigationSummary.criticalCount}
      data-login-validation-rules={validationSummary.total}
      data-login-validation-critical={validationSummary.criticalCount}
      data-login-transitions={transitionSummary.total}
      data-login-transitions-blocking={transitionSummary.blockingCount}
      data-login-errors={errorSummary.total}
      data-login-errors-critical={errorSummary.criticalCount}
      data-login-session-policies={sessionSummary.total}
      data-login-session-critical={sessionSummary.criticalCount}
      data-login-field-contracts={fieldSummary.total}
      data-login-field-responsive={fieldSummary.responsiveCount}
      data-login-api-contracts={apiSummary.total}
      data-login-api-critical={apiSummary.criticalCount}
      data-login-access-rules={accessSummary.total}
      data-login-access-critical={accessSummary.criticalCount}
      data-login-support-cases={supportSummary.total}
      data-login-support-critical={supportSummary.criticalCount}
      data-login-privacy-rules={privacySummary.total}
      data-login-privacy-critical={privacySummary.criticalCount}
      data-login-retention-rules={retentionSummary.total}
      data-login-retention-credentials={retentionSummary.credentialCount}
      data-login-experiments={experimentSummary.total}
      data-login-experiments-risky={experimentSummary.highRiskCount}
      data-login-metrics={metricsSummary.total}
      data-login-metrics-safe={String(metricsSummary.privacySafe)}
      data-login-checklist={checklistSummary.total}
      data-login-checklist-critical={checklistSummary.criticalCount}
      data-login-fixtures={fixtureSummary.total}
      data-login-fixtures-safe={String(fixtureSummary.privacySafe)}
      data-login-snapshots={snapshotSummary.total}
      data-login-snapshots-safe={String(snapshotSummary.privacySafe)}
      data-login-audit-events={auditSummary.total}
      data-login-audit-security={auditSummary.securityCount}
      data-login-health-checks={healthSummary.total}
      data-login-health-critical={healthSummary.criticalCount}
      data-login-regressions={regressionSummary.total}
      data-login-regressions-critical={regressionSummary.criticalCount}
      data-login-scenarios={scenarioGate.total}
      data-login-scenarios-ready={String(scenarioGate.ready)}
      data-login-decisions={decisionGate.total}
      data-login-decisions-ready={String(decisionGate.ready)}
      data-login-interactions={interactionGate.total}
      data-login-interactions-ready={String(interactionGate.ready)}
      data-login-transitions={transitionGate.total}
      data-login-transitions-ready={String(transitionGate.ready)}
      data-login-validation-rules={validationGate.total}
      data-login-validation-ready={String(validationGate.ready)}
      data-login-behaviors={behaviorGate.total}
      data-login-behaviors-ready={String(behaviorGate.ready)}
      data-login-recoveries={recoveryGate.total}
      data-login-recoveries-ready={String(recoveryGate.ready)}
      data-login-security-checks={securityGate.total}
      data-login-security-ready={String(securityGate.ready)}
      data-login-release-gates={releaseGate.total}
      data-login-release-ready={String(releaseGate.ready)}
      data-login-diagnostics={diagnosticGate.total}
      data-login-diagnostics-ready={String(diagnosticGate.ready)}
      data-login-telemetry-events={telemetryGate.total}
      data-login-telemetry-ready={String(telemetryGate.ready)}
      data-login-route-policies={routeGate.total}
      data-login-route-ready={String(routeGate.ready)}
      data-login-messages={messageGate.total}
      data-login-messages-ready={String(messageGate.ready)}
      data-login-test-cases={testGate.total}
      data-login-test-ready={String(testGate.ready)}
      data-login-ux-checks={uxGate.total}
      data-login-ux-ready={String(uxGate.ready)}
      data-login-device-checks={deviceGate.total}
      data-login-device-ready={String(deviceGate.ready)}
      data-login-performance-budgets={performanceGate.total}
      data-login-performance-ready={String(performanceGate.ready)}
      data-login-persistence-rules={persistenceGate.total}
      data-login-persistence-ready={String(persistenceGate.ready)}
      data-login-schema-rules={schemaGate.total}
      data-login-schema-ready={String(schemaGate.ready)}
      data-login-response-rules={responseGate.total}
      data-login-response-ready={String(responseGate.ready)}
      data-login-actions={actionGate.total}
      data-login-actions-ready={String(actionGate.ready)}
      data-login-focus-rules={focusGate.total}
      data-login-focus-ready={String(focusGate.ready)}
      data-login-error-rules={errorGate.total}
      data-login-error-ready={String(errorGate.ready)}
      data-login-privacy-rules={privacyGate.total}
      data-login-privacy-ready={String(privacyGate.ready)}
      data-login-locale-rules={localeGate.total}
      data-login-locale-ready={String(localeGate.ready)}
      data-login-lifecycle-rules={lifecycleGate.total}
      data-login-lifecycle-ready={String(lifecycleGate.ready)}
      data-login-consent-rules={consentGate.total}
      data-login-consent-ready={String(consentGate.ready)}
      data-login-visual-checks={visualGate.total}
      data-login-visual-ready={String(visualGate.ready)}
      data-login-feedback-contracts={feedbackGate.total}
      data-login-feedback-ready={String(feedbackGate.ready)}
      data-login-quality-checks={qualityGate.total}
      data-login-quality-ready={String(qualityGate.ready)}
      data-login-release-checks={releaseVerificationGate.total}
      data-login-release-ready={String(releaseVerificationGate.ready)}
      data-login-security-checks={securityVerificationGate.total}
      data-login-security-ready={String(securityVerificationGate.ready)}
      data-login-lifecycle-contracts={lifecycleGate.total}
      data-login-lifecycle-ready={String(lifecycleGate.ready)}
      data-login-feature-flags={flagGate.total}
      data-login-feature-flags-ready={String(flagGate.ready)}
      data-login-experiments={experimentGate.total}
      data-login-experiments-ready={String(experimentGate.ready)}
      data-login-audit-rules={auditGate.total}
      data-login-audit-ready={String(auditGate.ready)}
      data-login-support-playbooks={supportGate.total}
      data-login-support-ready={String(supportGate.ready)}
      data-login-fixtures={fixtureGate.total}
      data-login-fixtures-ready={String(fixtureGate.ready)}
      data-login-execution-plans={executionGate.total}
      data-login-execution-ready={String(executionGate.ready)}
      data-login-report-rows={reportGate.total}
      data-login-report-ready={String(reportGate.ready)}
      data-login-evidence-items={evidenceGate.total}
      data-login-evidence-ready={String(evidenceGate.ready)}
      data-login-release-decisions={decisionGate.total}
      data-login-release-ready={String(decisionGate.ready)}
      data-login-handoff-items={handoffGate.total}
      data-login-handoff-ready={String(handoffGate.ready)}
      data-login-watch-items={watchGate.total}
      data-login-watch-ready={String(watchGate.ready)}
      data-login-incident-items={incidentGate.total}
      data-login-incident-ready={String(incidentGate.ready)}
      data-login-navigation-items={navigationGate.total}
      data-login-navigation-ready={String(navigationGate.ready)}
      data-login-motion-items={motionGate.total}
      data-login-motion-ready={String(motionGate.ready)}
      data-login-component-items={componentGate.total}
      data-login-component-ready={String(componentGate.ready)}
      data-login-fixture-items={fixtureGate.total}
      data-login-fixture-ready={String(fixtureGate.ready)}
      data-login-config-items={configGate.total}
      data-login-config-ready={String(configGate.ready)}
      data-login-dependency-health-items={dependencyHealthGate.total}
      data-login-dependency-health-ready={String(dependencyHealthGate.ready)}
      data-login-metric-items={metricGate.total}
      data-login-metric-ready={String(metricGate.ready)}
      data-login-verification-items={verificationGate.total}
      data-login-verification-ready={String(verificationGate.ready)}
      data-login-documentation-items={documentationGate.total}
      data-login-documentation-ready={String(documentationGate.ready)}
      data-login-theme-tokens={themeTokenGate.total}
      data-login-theme-ready={String(themeTokenGate.ready)}
      data-login-keyboard-contracts={keyboardGate.total}
      data-login-keyboard-ready={String(keyboardGate.ready)}
      data-login-analytics-events={analyticsGate.total}
      data-login-analytics-ready={String(analyticsGate.ready)}
      data-login-browser-capabilities={browserGate.total}
      data-login-browser-ready={String(browserGate.ready)}
      data-login-layout-contracts={layoutGate.total}
      data-login-layout-ready={String(layoutGate.ready)}
      data-login-content-contracts={contentGate.total}
      data-login-content-ready={String(contentGate.ready)}
      data-login-visual-contracts={visualGate.total}
      data-login-visual-ready={String(visualGate.ready)}
      data-login-continuity-items={continuityGate.total}
      data-login-continuity-ready={String(continuityGate.ready)}
      data-login-retention-items={retentionGate.total}
      data-login-retention-ready={String(retentionGate.ready)}
      data-login-access-reviews={accessGate.total}
      data-login-access-ready={String(accessGate.ready)}
      data-login-threat-items={threatGate.total}
      data-login-threat-ready={String(threatGate.ready)}
      data-login-abuse-items={abuseGate.total}
      data-login-abuse-ready={String(abuseGate.ready)}
      data-login-observability-items={observabilityGate.total}
      data-login-observability-ready={String(observabilityGate.ready)}
      data-login-sla-items={slaGate.total}
      data-login-sla-ready={String(slaGate.ready)}
      data-login-capacity-items={capacityGate.total}
      data-login-capacity-ready={String(capacityGate.ready)}
      data-login-shedding-items={sheddingGate.total}
      data-login-shedding-ready={String(sheddingGate.ready)}
      data-login-queue-items={queueGate.total}
      data-login-queue-ready={String(queueGate.ready)}
      data-login-retry-items={retryGate.total}
      data-login-retry-ready={String(retryGate.ready)}
      data-login-breaker-items={breakerGate.total}
      data-login-breaker-ready={String(breakerGate.ready)}
      data-login-health-items={healthGate.total}
      data-login-health-ready={String(healthGate.ready)}
      data-login-rollup-items={rollupGate.total}
      data-login-rollup-ready={String(rollupGate.ready)}
      data-login-summary-items={summaryGate.total}
      data-login-summary-ready={String(summaryGate.ready)}
      data-login-final-gates={finalGate.total}
      data-login-final-ready={String(finalGate.ready)}
      data-login-posture-items={postureGate.total}
      data-login-posture-ready={String(postureGate.ready)}
      data-login-compliance-items={complianceGate.total}
      data-login-compliance-ready={String(complianceGate.ready)}
      data-login-proof-items={proofGate.total}
      data-login-proof-ready={String(proofGate.ready)}
      data-login-lineage-items={lineageGate.total}
      data-login-lineage-ready={String(lineageGate.ready)}
      data-login-consent-proof-items={consentProofGate.total}
      data-login-consent-proof-ready={String(consentProofGate.ready)}
      data-login-feature-items={featureGate.total}
      data-login-feature-ready={String(featureGate.ready)}
      data-login-dependency-items={dependencyGate.total}
      data-login-dependency-ready={String(dependencyGate.ready)}
      data-login-migration-items={migrationGate.total}
      data-login-migration-ready={String(migrationGate.ready)}
      data-login-rollback-items={rollbackGate.total}
      data-login-rollback-ready={String(rollbackGate.ready)}
      data-login-attestation-items={attestationGate.total}
      data-login-attestation-ready={String(attestationGate.ready)}
      data-login-device-continuity-items={deviceContinuityGate.total}
      data-login-device-continuity-ready={String(deviceContinuityGate.ready)}
      data-login-recovery-orchestration-items={recoveryOrchestrationGate.total}
      data-login-recovery-orchestration-ready={String(recoveryOrchestrationGate.ready)}
      data-login-consent-communication-items={consentCommunicationGate.total}
      data-login-consent-communication-ready={String(consentCommunicationGate.ready)}
      data-login-accessibility-recovery-items={accessibilityRecoveryGate.total}
      data-login-accessibility-recovery-ready={String(accessibilityRecoveryGate.ready)}
      data-login-session-observability-items={sessionObservabilityGate.total}
      data-login-session-observability-ready={String(sessionObservabilityGate.ready)}
      data-login-error-recovery-items={errorRecoveryGate.total}
      data-login-error-recovery-ready={String(errorRecoveryGate.ready)}
      data-login-rate-limit-items={rateLimitGate.total}
      data-login-rate-limit-ready={String(rateLimitGate.ready)}
      data-login-rollout-items={rolloutGate.total}
      data-login-rollout-ready={String(rolloutGate.ready)}
      data-login-compatibility-items={compatibilityGate.total}
      data-login-compatibility-ready={String(compatibilityGate.ready)}
      data-login-audit-items={auditGate.total}
      data-login-audit-ready={String(auditGate.ready)}
      data-login-performance-items={performanceGate.total}
      data-login-performance-ready={String(performanceGate.ready)}
      data-login-scenario-items={scenarioGate.total}
      data-login-scenario-ready={String(scenarioGate.ready)}
      data-login-machine-items={machineGate.total}
      data-login-machine-ready={String(machineGate.ready)}
      data-login-validation-items={validationGate.total}
      data-login-validation-ready={String(validationGate.ready)}
      data-login-storage-items={storageGate.total}
      data-login-storage-ready={String(storageGate.ready)}
      data-login-request-items={requestGate.total}
      data-login-request-ready={String(requestGate.ready)}
      data-login-security-items={securityGate.total}
      data-login-security-ready={String(securityGate.ready)}
      data-login-privacy-items={privacyGate.total}
      data-login-privacy-ready={String(privacyGate.ready)}
      data-login-support-items={supportGate.total}
      data-login-support-ready={String(supportGate.ready)}
      data-login-release-items={releaseGate.total}
      data-login-release-ready={String(releaseGate.ready)}
      data-login-incident-items={incidentGate.total}
      data-login-incident-ready={String(incidentGate.ready)}
    >
      <AdminLoginLiveStatus
        step={step}
        isSending={isSending}
        isVerifying={isVerifying}
        resendCooldown={resendCooldown}
        error={authError}
      />
      <AdminLoginFocusManager
        step={step}
        isSending={isSending}
        isVerifying={isVerifying}
        error={authError}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(124,92,170,0.17) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-purple-200/40 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-blue-200/40 blur-3xl"
      />

      <section
        aria-labelledby="ADMIN-login-title"
        aria-label="ADMIN authentication"
        aria-describedby="ADMIN-login-subtitle"
        aria-busy={isSending || isVerifying}
        className="relative z-10 w-full max-w-[480px] rounded-[28px] border border-white/80 bg-white/90 px-6 py-9 shadow-[0_28px_70px_-28px_rgba(38,25,55,0.30)] backdrop-blur-xl sm:px-10 sm:py-11"
      >
        <AdminLoginNetworkNotice isOnline={isOnline} />
        <AdminLoginProgressHeader step={step} />
            <AdminLoginInboxReadinessCard />
            <AdminLoginRequestPreview email={email} isSending={isSending} />
            <AdminLoginContactHint />
            <AdminLoginAddressBadge email={email} />
            <AdminLoginEmailDomainBadge email={email} />
        {step === "email" ? (
          <>
            <button
              type="button"
              onClick={() => router.back()}
              disabled={isSending}
              className="mb-6 inline-flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-purple-200 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Go back to previous page"
            >
              <ArrowLeft size={18} aria-hidden="true" />
              Back
            </button>
            <div className="mb-5 flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-purple-100 bg-purple-50 text-purple-700">
                <Mail size={26} strokeWidth={1.8} aria-hidden="true" />
              </div>
            </div>
            <header className="mb-8 text-center">
              <h1
                id="ADMIN-login-title"
                className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl"
              >
                ADMIN{" "}
                <span className="font-normal italic [font-family:Georgia,serif]">
                  login
                </span>
              </h1>

              <p
                id="ADMIN-login-subtitle"
                className="mx-auto mt-4 max-w-[340px] text-base leading-7 text-slate-600"
              >
                Sign in with your email to access the ADMIN workspace.
              </p>
            </header>

            <form
              aria-label="ADMIN email sign-in"
              onSubmit={sendOtp}
              noValidate
              aria-busy={isSending}
              aria-describedby={authError ? "ADMIN-auth-error" : undefined}
              className="space-y-5"
            >
              <div className="space-y-2">
                <label
                  htmlFor="ADMIN-email"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Email address
                </label>

                <input
                  id="ADMIN-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  enterKeyHint="send"
                  autoComplete="email"
                  autoFocus
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  minLength={3}
                  maxLength={254}
                  required
                  disabled={isSending}
                  placeholder="you@example.com"
                  value={email}
                  aria-invalid={Boolean(emailError)}
                  aria-keyshortcuts="Escape"
                  aria-errormessage={emailError ? "ADMIN-email-error" : undefined}
                  aria-describedby={
                    emailError ? "ADMIN-email-error" : "ADMIN-email-hint"
                  }
                  onFocus={() => setAuthError("")}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setAuthError("");
                    if (emailError) {
                      setEmailError(validateADMINEmail(event.target.value));
                    }
                  }}
                  onBlur={() => {
                    const validationError = validateADMINEmail(email);
                    setEmailError(validationError);
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== "Escape" || !email) return;
                    event.preventDefault();
                    setEmail("");
                    setEmailError("");
                    setAuthError("");
                  }}
                  className="h-14 w-full rounded-2xl border border-slate-300 bg-white px-4 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-purple-500 focus:ring-4 focus:ring-purple-100 disabled:cursor-wait disabled:bg-slate-50 disabled:opacity-70"
                />
                <AdminLoginEmailActions
                  value={email}
                  disabled={isSending}
                  onClear={() => {
                    setEmail("");
                    setEmailError("");
                    setAuthError("");
                  }}
                />
                {emailError ? (
                  <p
                    id="ADMIN-email-error"
                    role="alert"
                    className="text-sm text-rose-700"
                  >
                    {emailError}
                  </p>
                ) : (
                  <p
                    id="ADMIN-email-hint"
                    className="text-xs leading-5 text-slate-500"
                  >
                    We’ll send a one-time verification code to this address.
                  </p>
                )}
                <AdminLoginEmailGuidance value={email} touched={Boolean(emailError)} />
                <AdminLoginEmailLengthMeter value={email} />
                <AdminLoginEmailInputState email={email} hasError={Boolean(emailError)} />
                <AdminLoginEmailIntent />
            <AdminLoginHelpCenter />
            <AdminLoginSupportScope />
            <AdminLoginConsentNote />
            <AdminLoginPasswordlessNote />
            <AdminLoginOneTimeCodeNote />
            <AdminLoginInboxSwitchNote />
            <AdminLoginEmailPasteNote />
            <AdminLoginEmailCaseNote />
            <AdminLoginEmailWhitespaceNote />
            <AdminLoginEmailRecoveryNote />
            <AdminLoginEmailHelpLink />
            <AdminLoginEmailSafeUseNote />
            <AdminLoginEmailOwnershipNote />
            <AdminLoginEmailContactNote />
              </div>

              <button
                type="submit"
                disabled={isSending}
                aria-busy={isSending}
                className="flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-black px-5 text-base font-semibold text-white transition hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-purple-200 disabled:cursor-wait disabled:opacity-60"
              >
                {isSending ? "Sending code..." : "Send verification code"}
                {!isSending && <ArrowRight size={19} aria-hidden="true" />}
              </button>
              {authError && (
                <p
                  id="ADMIN-auth-error"
                  role="alert"
                  className="text-center text-sm text-rose-700"
                >
                  {authError}
                </p>
              )}
            </form>

            <AdminLoginStatusNotice
              step={step}
              isSending={isSending}
              isVerifying={isVerifying}
              resendCooldown={resendCooldown}
              error={authError}
            />
            <AdminLoginErrorRecovery
              error={authError}
              disabled={isSending || isVerifying}
              onReset={() => {
                setStep("email");
                setEmail("");
                setEmailError("");
                setAuthError("");
                setResendAvailableAt(0);
              }}
            />
            <AdminLoginFormMeta />
            <AdminLoginSessionPrivacy />
            <AdminLoginBrowserNotice />
            <AdminLoginRecoveryHint />
            <AdminLoginEmailSecurity />
            <AdminLoginKeyboardGuide />
            <AdminLoginFocusStatus />
            <AdminLoginMobileHint />
            <AdminLoginTrustSummary />
            <AdminLoginDestinationNotice destination={returnTo} />

            <AdminLoginReadinessPanel />
            <AdminLoginWorkflowPreview
              email={email}
              step={step}
              isSending={isSending}
              isVerifying={isVerifying}
              resendCooldown={resendCooldown}
            />

            <div className="mt-7 flex items-start gap-3 rounded-2xl bg-slate-50 p-4">
              <ShieldCheck
                size={20}
                className="mt-0.5 shrink-0 text-purple-700"
                aria-hidden="true"
              />
              <p className="text-sm leading-6 text-slate-600">
                Your code is single-use. Don’t share it with anyone.
              </p>
            </div>
          </>
        ) : (
          <OtpForm
            email={email}
            onBack={changeEmail}
            onResend={resendOtp}
            resendCooldown={resendCooldown}
            isSending={isSending}
            isVerifying={isVerifying}
            error={authError}
            onCodeChange={() => setAuthError("")}
            onVerify={verifyOtp}
          />
        )}

        <footer className="mt-9 border-t border-slate-100 pt-6 text-center text-sm leading-6 text-slate-500">
          Only test websites you are authorized to access.
        </footer>
      </section>

      <ToastContainer
        position="top-right"
        autoClose={3000}
        limit={3}
        preventDuplicate
        closeOnClick
        newestOnTop
        pauseOnFocusLoss
        theme="light"
      />
    </main>
  );
}
